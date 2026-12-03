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

if (!isset($_SESSION['user_id']) || $_SESSION['role'] !== 'requester') {
    echo json_encode(["success" => false, "error" => "ავტორიზაცია აუცილებელია (Unauthorized)"]);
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
    echo json_encode(["success" => false, "error" => "მოთხოვნის ID სავალდებულოა (Request ID is required)"]);
    exit;
}

$db=maps_db();$error='';$previousRequest=[];$request=[];$previousVolunteerId='';
try {
    $db->beginTransaction();
    $find=$db->prepare('SELECT payload FROM volunteer_requests WHERE id=? FOR UPDATE');$find->execute([$requestId]);
    $raw=$find->fetchColumn();
    if($raw===false)$error='მოთხოვნა ვერ მოიძებნა (Request not found)';
    else {
        $previousRequest=json_decode($raw,true)?:[];
        if((string)($previousRequest['requester_id']??'')!==(string)$_SESSION['user_id'])$error='წვდომა უარყოფილია (Access denied)';
        elseif(($previousRequest['status']??'')!=='offered')$error='შეუძლებელია ამ სტატუსის უარყოფა (Request is not in offered state)';
        else {
            $previousVolunteerId=$previousRequest['volunteer_id']??'';
            $request=$previousRequest;$request['status']='pending';
            $request['volunteer_id']='';$request['volunteer_name']='';$request['volunteer_phone']='';$request['volunteer_age']=0;
            $save=$db->prepare("UPDATE volunteer_requests SET payload=?,volunteer_id='',status='pending' WHERE id=?");
            $save->execute([json_encode($request,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$requestId]);
        }
    }
    if($error)$db->rollBack();else $db->commit();
}catch(Throwable $e){if($db->inTransaction())$db->rollBack();error_log('Offer decline failed: '.$e->getMessage());http_response_code(500);echo json_encode(['success'=>false,'error'=>'შენახვა ვერ მოხერხდა (Failed to save updates)']);exit;}
if($error){http_response_code(409);echo json_encode(['success'=>false,'error'=>$error],JSON_UNESCAPED_UNICODE);exit;}
try{require_once __DIR__.'/notification-center-helper.php';imv_notice_schema($db);imv_notice_request($db,$previousRequest,$request);}catch(Throwable $e){error_log('Offer decline notification failed: '.$e->getMessage());}

require_once __DIR__ . '/push_helper.php';
if ($previousVolunteerId !== '') maps_push_notify(['user_id' => $previousVolunteerId], 'შეთავაზება არ დადასტურდა',
    'მოთხოვნის ავტორმა თქვენი შეთავაზება არ აირჩია.', 'declined', (string)$requestId);

echo json_encode(["success" => true]);
