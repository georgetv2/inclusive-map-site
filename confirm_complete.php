<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/app/Support/FeatureGate.php';
maps_require_feature('companion');
require_once __DIR__ . '/session_helper.php';
header("Content-Type: application/json");
header("Access-Control-Allow-Headers: Content-Type");
if ($_SERVER['REQUEST_METHOD'] === 'POST' && !empty($_SERVER['HTTP_ORIGIN'])) {
    $originHost = parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST);
    $requestHost = explode(':', (string)($_SERVER['HTTP_HOST'] ?? ''))[0];
    if (!is_string($originHost) || !hash_equals(strtolower($requestHost), strtolower($originHost))) {
        http_response_code(403);
        echo json_encode(['error' => 'Forbidden origin']);
        exit;
    }
}
header("Access-Control-Allow-Methods: POST, OPTIONS");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

if (!isset($_SESSION['user_id'])) {
    echo json_encode(["success" => false, "error" => "ავტორიზაცია აუცილებელია (Unauthorized)"]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(["success" => false, "error" => "Method not allowed"]);
    exit;
}

$rawInput = file_get_contents("php://input");
$input = json_decode($rawInput, true);

$requestId = $input['request_id'] ?? '';
$action = $input['action'] ?? 'complete';

if (empty($requestId) || !in_array($action, ['start_meeting', 'complete'], true)) {
    echo json_encode(["success" => false, "error" => "მოთხოვნის ID სავალდებულოა (Request ID is required)"]);
    exit;
}

$requestsFile = get_data_dir() . '/volunteer_requests.json';
if (!MapsStore::supports($requestsFile)) {
    echo json_encode(["success" => false, "error" => "მოთხოვნა ვერ მოიძებნა (Requests database empty)"]);
    exit;
}

require_once __DIR__.'/volunteer-review-service.php';
try {
 $db=maps_db();$out=vr_transaction($db,function()use($db,$requestId,$action){
  $request=vr_request($db,(string)$requestId);$old=$request;$role=(string)($_SESSION['role']??'');$user=(string)$_SESSION['user_id'];
  if(!$request||!in_array($role,['requester','volunteer'],true)||(string)($request[$role==='volunteer'?'volunteer_id':'requester_id']??'')!==$user)throw new DomainException('წვდომა უარყოფილია');
  if(($request['status']??'')==='completed')return ['request'=>$request,'old'=>$old,'completed'=>true,'meeting_started'=>true];
  if(($request['status']??'')!=='accepted')throw new DomainException('ქმედება მხოლოდ მიღებული მოთხოვნისთვის არის შესაძლებელი');
  $result=(function()use(&$request,$old,$role,$action){
        $dateText = (string)($request['date_time'] ?? '');
        $startTime = (string)($request['start_time'] ?? '');
        $endTime = (string)($request['end_time'] ?? '');
        if (!preg_match('/^(\d{4}-\d{2}-\d{2})/', $dateText, $dateMatch) ||
            !preg_match('/^\d{2}:\d{2}$/', $startTime) ||
            !preg_match('/^\d{2}:\d{2}$/', $endTime)) {
            throw new DomainException('მოთხოვნის დრო არასწორად არის მითითებული');
        }
        $zone = new DateTimeZone('Asia/Tbilisi');
        $scheduledStart = DateTimeImmutable::createFromFormat('!Y-m-d H:i', $dateMatch[1] . ' ' . $startTime, $zone);
        $scheduledEnd = DateTimeImmutable::createFromFormat('!Y-m-d H:i', $dateMatch[1] . ' ' . $endTime, $zone);
        if (!$scheduledStart || !$scheduledEnd || $scheduledEnd <= $scheduledStart) {
            throw new DomainException('მოთხოვნის დრო არასწორად არის მითითებული');
        }
        $now = new DateTimeImmutable('now', $zone);
        if ($action === 'start_meeting') {
            if ($now < $scheduledStart->modify('-1 hour')) {
                throw new DomainException('შეხვედრის დადასტურება შესაძლებელი იქნება დანიშნულ დრომდე ერთი საათით ადრე');
            }
            $request[$role === 'volunteer' ? 'volunteer_confirmed_meeting' : 'requester_confirmed_meeting'] = true;
            $completed = false;
            $meetingStarted = !empty($request['volunteer_confirmed_meeting']) && !empty($request['requester_confirmed_meeting']);
            return ['request'=>$request,'old'=>$old,'completed'=>false,'meeting_started'=>$meetingStarted];
        }

        if ($now < $scheduledEnd) {
            throw new DomainException('დასრულება შესაძლებელი იქნება დანიშნული დროის შემდეგ');
        }
        $request[$role === 'volunteer' ? 'volunteer_confirmed_complete' : 'requester_confirmed_complete'] = true;

        $wasAlreadyCompleted = ($request['status'] === 'completed');
        $completed = $wasAlreadyCompleted || (!empty($request['volunteer_confirmed_complete']) && !empty($request['requester_confirmed_complete']));
        if ($completed) { $request['status'] = 'completed'; $request['completed_at'] = $request['completed_at'] ?? gmdate('c'); }
        

   return ['request'=>$request,'old'=>$old,'completed'=>$completed,'meeting_started'=>true];
  })();
  $request=$result['request'];
  if($result['completed']&&($old['status']??'')!=='completed'){
   $v=(string)($request['volunteer_id']??'');$hours=max(0.01,(float)($request['hours_calculated']??1));
   $q=$db->prepare("UPDATE users SET payload=JSON_SET(payload,'$.completed_missions',COALESCE(JSON_EXTRACT(payload,'$.completed_missions'),0)+1,'$.volunteer_hours',COALESCE(JSON_EXTRACT(payload,'$.volunteer_hours'),0)+?) WHERE id=?");$q->execute([$hours,$v]);
  }
  $q=$db->prepare('UPDATE volunteer_requests SET payload=?,status=? WHERE id=?');$q->execute([json_encode($request,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$request['status'],$requestId]);return $result;
 });
 $requests=[$out['request']];$i=0;$completed=$out['completed'];$meetingStarted=$out['meeting_started'];$role=$_SESSION['role'];
 try{require_once __DIR__.'/notification-center-helper.php';imv_notice_schema($db);imv_notice_request($db,$out['old'],$out['request']);}catch(Throwable $e){error_log('Mission completion notice failed');}
}catch(DomainException $e){http_response_code(422);echo json_encode(['success'=>false,'error'=>$e->getMessage()],JSON_UNESCAPED_UNICODE);exit;}
catch(Throwable $e){error_log('Mission completion: '.$e->getMessage());http_response_code(503);echo json_encode(['success'=>false,'error'=>'შენახვა ვერ მოხერხდა']);exit;}

if (!empty($completed)) { try { require_once __DIR__.'/volunteer-review-service.php'; vr_prompt(maps_db(),$requests[$i]); } catch(Throwable $e) { error_log('Review prompt: '.$e->getMessage()); } }
require_once __DIR__ . '/push_helper.php';
$recipientId = $role === 'volunteer' ? ($requests[$i]['requester_id'] ?? '') : ($requests[$i]['volunteer_id'] ?? '');
if ($recipientId !== '' && ($out['old']['status']??'')!=='completed') {
    if ($action === 'start_meeting') {
        $title = $meetingStarted ? 'შეხვედრა დაიწყო' : 'შეხვედრის დაწყების დადასტურება';
        $body = $meetingStarted ? 'ორივე მხარემ შეხვედრის დაწყება დაადასტურა.' : 'მეორე მხარე ელოდება თქვენს დადასტურებას.';
        $event = 'meeting_started';
    } else {
        $title = $completed ? 'მეგზურობა დასრულდა' : 'მეგზურობის დასრულების დადასტურება';
        $body = $completed
            ? ($role === 'volunteer' ? 'ორივე მხარემ დასრულება დაადასტურა. შეაფასეთ მეგზური და ობიექტი.' : 'ორივე მხარემ დასრულება დაადასტურა.')
            : 'მეორე მხარე ელოდება თქვენს დადასტურებას.';
        $event = $completed ? 'completed' : 'complete_pending';
    }
    maps_push_notify(['user_id' => $recipientId], $title, $body, $event, (string)$requestId);
}

echo json_encode(["success" => true, "completed" => $completed, "meeting_started" => $meetingStarted ?? true]);
