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

if (!isset($_SESSION['user_id']) || $_SESSION['role'] !== 'volunteer') {
    echo json_encode(["success" => false, "error" => "ავტორიზაცია აუცილებელია მოხალისისთვის (Volunteer authentication required)"]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(["success" => false, "error" => "Method not allowed"]);
    exit;
}

$input = maps_security_read_web_json(4096);
$requestId = $input['request_id'] ?? null;
if (!maps_security_mission_id($requestId)) {
    http_response_code(422);
    echo json_encode(["success" => false, "error" => "მიუთითეთ მისიის ID / A mission ID is required"], JSON_UNESCAPED_UNICODE);
    exit;
}
require_once __DIR__ . '/app/Support/VolunteerTraining.php';
require_once __DIR__ . '/mission-expiry.php';
try {
    if (!MapsVolunteerTraining::passed((string)$_SESSION['user_id'])) {
        http_response_code(403);
        echo json_encode(['success'=>false,'code'=>'training_required','training_url'=>'/volunteer-training.php','error'=>'დახმარების შეთავაზებამდე გაიარე მოხალისის საბაზისო კურსი. / Complete the volunteer course before offering help.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
} catch (Throwable $error) {
    http_response_code(503);echo json_encode(['success'=>false,'error'=>'კურსის სტატუსი ვერ გადამოწმდა. სცადე ხელახლა.']);exit;
}
// The volunteer's identity comes from the authenticated profile.
$personQuery = maps_db()->prepare('SELECT payload FROM users WHERE id=?');
$personQuery->execute([(string)$_SESSION['user_id']]);
$person = json_decode((string)$personQuery->fetchColumn(), true) ?: [];
$volunteerName = trim((string)($person['full_name'] ?? $person['username'] ?? ''));
$volunteerPhone = trim((string)($person['phone'] ?? ''));
if (array_key_exists('volunteer_phone', $input)) {
    $phone = is_string($input['volunteer_phone']) ? trim($input['volunteer_phone']) : '';
    if (strlen($phone) > 40 || !preg_match('/^\+?[0-9 ().-]+$/D', $phone)
        || !preg_match('/^\d{7,15}$/D', preg_replace('/\D/', '', $phone))) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'შეამოწმე საკონტაქტო ნომერი. / Check the contact phone number.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $volunteerPhone = $phone;
}

if ($volunteerName === '' || $volunteerPhone === '') {
    echo json_encode(["success" => false, "error" => "Volunteer Name and Phone are required"]);
    exit;
}

$waiting=maps_db()->prepare("SELECT 1 FROM outing_guides og JOIN outing_members om ON om.plan_id=og.plan_id AND om.status='pending' WHERE og.request_id COLLATE utf8mb4_unicode_ci=? LIMIT 1");$waiting->execute([$requestId]);if($waiting->fetchColumn()){http_response_code(409);echo json_encode(['success'=>false,'error'=>'მოთხოვნა მეგობრების პასუხს ელოდება.'],JSON_UNESCAPED_UNICODE);exit;}
$db=maps_db();$error='';$previousRequest=[];$request=[];
try {
    $db->beginTransaction();
    $find=$db->prepare('SELECT payload FROM volunteer_requests WHERE id=? FOR UPDATE');$find->execute([$requestId]);
    $raw=$find->fetchColumn();
    if($raw===false)$error='Request not found';
    else {
        $previousRequest=json_decode($raw,true)?:[];
        if(imv_unassigned_mission_expired($previousRequest, new DateTimeImmutable()))$error='მისიის დრო გავიდა (The scheduled time has passed)';
        elseif(($previousRequest['status']??'')!=='pending')$error='მოთხოვნა აღარ არის თავისუფალი (Request is no longer pending)';
        else {
            $waiting->execute([$requestId]);
            if($waiting->fetchColumn())$error='მოთხოვნა მეგობრების პასუხს ელოდება.';
            else {
                $request=$previousRequest;
                $request['status']='offered';
                $request['volunteer_id']=$_SESSION['user_id'];
                $request['volunteer_name']=$volunteerName;
                $request['volunteer_phone']=$volunteerPhone;
                $request['volunteer_avatar']=$_SESSION['avatar']??($request['volunteer_avatar']??'');
                $request['volunteer_age']=$_SESSION['age']??0;
                $save=$db->prepare("UPDATE volunteer_requests SET payload=?,volunteer_id=?,status='offered' WHERE id=?");
                $save->execute([json_encode($request,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$request['volunteer_id'],$requestId]);
            }
        }
    }
    if($error)$db->rollBack();else $db->commit();
}catch(Throwable $e){if($db->inTransaction())$db->rollBack();error_log('Request offer failed: '.$e->getMessage());http_response_code(500);echo json_encode(['success'=>false,'error'=>'Failed to update request status']);exit;}
if($error){http_response_code(409);echo json_encode(['success'=>false,'error'=>$error],JSON_UNESCAPED_UNICODE);exit;}
try{require_once __DIR__.'/notification-center-helper.php';imv_notice_schema($db);imv_notice_request($db,$previousRequest,$request);}catch(Throwable $e){error_log('Request offer notification failed: '.$e->getMessage());}

require_once __DIR__ . '/companion-chat-helper.php';
companion_chat_event($request, 'offered', $_SESSION['user_id']);
require_once __DIR__ . '/push_helper.php';
maps_push_notify(['user_id' => $request['requester_id']], 'მეგზურმა დახმარება შემოგთავაზათ',
    'გახსენით მოთხოვნა და დაადასტურეთ შეთავაზება.', 'offer', (string)$requestId);

// Send Offer Email to Requester
try {
    require_once __DIR__ . '/mail_helper.php';
    $requester = get_user_by_id($request['requester_id']);
    if ($requester && !empty($requester['email'])) {
        send_templated_email($requester['email'], 'offer_email', [
            'requester_name' => htmlspecialchars($requester['full_name']),
            'volunteer_name' => htmlspecialchars($volunteerName),
            'place_title' => htmlspecialchars($request['place_title']),
            'date_time' => htmlspecialchars($request['date_time'] ?? ''),
            'meeting_point' => htmlspecialchars($request['meeting_point'] ?? '')
        ]);
    }
} catch (Exception $e) {
    error_log("Failed to send offer email: " . $e->getMessage());
}

echo json_encode([
    "success" => true,
    "status" => "offered"
]);
