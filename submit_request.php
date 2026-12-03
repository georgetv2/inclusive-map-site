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
    echo json_encode(["success" => false, "error" => "ავტორიზაცია აუცილებელია (Authentication required)"]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(["success" => false, "error" => "Method not allowed"]);
    exit;
}

$rawInput = file_get_contents('php://input', false, null, 0, 32769);
if ($rawInput === false || strlen($rawInput) > 32768) {
    http_response_code(413);
    exit(json_encode(['success'=>false,'error'=>'Mission request is too large']));
}
$input = json_decode($rawInput, true);

if (!is_array($input) || !$input) {
    echo json_encode(["success" => false, "error" => "Invalid JSON input"]);
    exit;
}

$textLimits = [
    'place_title'=>250, 'user_name'=>160, 'user_phone'=>64, 'meeting_point'=>500, 'comment'=>2000,
    'date_time'=>64, 'start_time'=>64, 'end_time'=>64,
    'assistance_type'=>64, 'contact_method'=>32, 'communication_language'=>64, 'wheelchair_type'=>64,
    'adapted_vehicle'=>16, 'assistance_animal'=>16, 'sign_language'=>32, 'time_flexibility'=>32, 'urgency'=>32,
];
foreach ($textLimits as $field => $limit) {
    if (!isset($input[$field])) continue;
    if (!is_string($input[$field]) || mb_strlen($input[$field], 'UTF-8') > $limit) {
        http_response_code(422);
        exit(json_encode(['success'=>false,'error'=>'Invalid or too long mission field','field'=>$field,'limit'=>$limit]));
    }
}

$placeId = intval($input['place_id'] ?? 0);
if($placeId>0){
    $parkingGuard=maps_db()->prepare('SELECT category,payload FROM places WHERE id=? AND active=1');$parkingGuard->execute([(string)$placeId]);$guardedPlace=$parkingGuard->fetch(PDO::FETCH_ASSOC);
    $guardedPayload=$guardedPlace?json_decode($guardedPlace['payload'],true):[];
    if($guardedPlace&&($guardedPlace['category']==='parking'||($guardedPayload['category']??'')==='parking'||($guardedPayload['companionEnabled']??true)===false)){
        http_response_code(422);echo json_encode(['success'=>false,'error'=>'Companion requests are not available for parking areas.'],JSON_UNESCAPED_UNICODE);exit;
    }
}
$placeTitle = $input['place_title'] ?? '';
$userName = $input['user_name'] ?? '';
$userPhone = $input['user_phone'] ?? '';
$assistanceType = $input['assistance_type'] ?? 'social';
$dateTime = $input['date_time'] ?? '';
$meetingPoint = $input['meeting_point'] ?? '';
$comment = trim($input['comment'] ?? '');
$contactMethod = trim($input['contact_method'] ?? 'call');
$communicationLanguage = trim($input['communication_language'] ?? 'ka');
$wheelchairType = trim($input['wheelchair_type'] ?? 'none');
$adaptedVehicle = ($input['adapted_vehicle'] ?? 'no') === 'yes' ? 'yes' : 'no';
$assistanceAnimal = ($input['assistance_animal'] ?? 'no') === 'yes' ? 'yes' : 'no';
$signLanguage = trim($input['sign_language'] ?? 'no');
$timeFlexibility = trim($input['time_flexibility'] ?? 'fixed');
$urgency = trim($input['urgency'] ?? 'normal');
$lat = floatval($input['lat'] ?? 0);
$lng = floatval($input['lng'] ?? 0);
$startLat = floatval($input['start_lat'] ?? 0);
$startLng = floatval($input['start_lng'] ?? 0);

if (($lat == 0 || $lng == 0 || empty($placeTitle)) && $placeId > 0) {
    $placesFile = get_data_dir() . '/osm_places.json';
    if (!MapsStore::supports($placesFile)) {
        $placesFile = __DIR__ . '/osm_places.json';
    }
    if (MapsStore::supports($placesFile)) {
        $allPlaces = json_decode(maps_read($placesFile), true) ?? [];
        foreach ($allPlaces as $p) {
            if (isset($p['id']) && (string)$p['id'] === (string)$placeId) {
                if ($lat == 0) $lat = floatval($p['lat'] ?? 0);
                if ($lng == 0) $lng = floatval($p['lng'] ?? 0);
                if (empty($placeTitle)) {
                    $placeTitle = $p['titleGE'] ?? ($p['titleEN'] ?? ($p['title'] ?? ''));
                }
                break;
            }
        }
    }
}

if (empty($userName) || empty($userPhone) || empty($dateTime)) {
    echo json_encode(["success" => false, "error" => "Name, Phone and Date/Time are required"]);
    exit;
}

$startTime = trim($input['start_time'] ?? '');
$endTime = trim($input['end_time'] ?? '');
$hoursCalculated = floatval($input['hours_calculated'] ?? 0);

if ($hoursCalculated <= 0 && !empty($startTime) && !empty($endTime)) {
    $t1 = strtotime($startTime);
    $t2 = strtotime($endTime);
    if ($t2 > $t1) {
        $hoursCalculated = round(($t2 - $t1) / 3600, 1);
    }
}
if ($hoursCalculated <= 0) {
    $hoursCalculated = 1.0;
}

require_once __DIR__.'/request-code-helper.php';
$codeDb=maps_db();imv_request_code_lock($codeDb);
try{
$requestCode=imv_request_code_new($codeDb);
$newRequest = [
    "id" => uniqid(),
    "request_code" => $requestCode,
    "requester_id" => $_SESSION['user_id'],
    "place_id" => $placeId,
    "place_title" => $placeTitle,
    "user_name" => $userName,
    "user_phone" => $userPhone,
    "assistance_type" => $assistanceType,
    "date_time" => $dateTime,
    "start_time" => $startTime,
    "end_time" => $endTime,
    "hours_calculated" => $hoursCalculated,
    "meeting_point" => $meetingPoint,
    "comment" => $comment,
    "contact_method" => $contactMethod,
    "communication_language" => $communicationLanguage,
    "wheelchair_type" => $wheelchairType,
    "adapted_vehicle" => $adaptedVehicle,
    "assistance_animal" => $assistanceAnimal,
    "sign_language" => $signLanguage,
    "time_flexibility" => $timeFlexibility,
    "urgency" => $urgency,
    "status" => "pending",
    "volunteer_name" => "",
    "volunteer_phone" => "",
    "timestamp" => time(),
    "lat" => $lat,
    "lng" => $lng,
    "start_lat" => $startLat,
    "start_lng" => $startLng
];

$save=$codeDb->prepare('INSERT INTO volunteer_requests(id,payload,requester_id,volunteer_id,place_id,status,event_time) VALUES(?,?,?,?,?,?,?)');
$save->execute([$newRequest['id'],json_encode($newRequest,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$newRequest['requester_id'],'',$placeId,$newRequest['status'],$dateTime]);
}catch(Throwable $e){
    error_log('Request save failed: '.$e->getMessage());
    http_response_code(500);echo json_encode(['success'=>false,'error'=>'Failed to save request']);exit;
}finally{imv_request_code_unlock($codeDb);}
try{require_once __DIR__.'/notification-center-helper.php';imv_notice_schema($codeDb);imv_notice_request($codeDb,[],$newRequest);}catch(Throwable $e){error_log('Request notification failed: '.$e->getMessage());}
require_once __DIR__ . '/push_helper.php';
maps_push_notify(['exclude_user_id' => $_SESSION['user_id']], 'ახალი მეგზურის მოთხოვნა',
    'დეტალების სანახავად გახსენით აპი.', 'new_request', (string)$newRequest['id']);

echo json_encode(["success" => true, "id" => $newRequest['id']]);
