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

$rawInput = file_get_contents("php://input");
$input = json_decode($rawInput, true);

if (!$input) {
    echo json_encode(["success" => false, "error" => "Invalid JSON input"]);
    exit;
}

$requestId = $input['request_id'] ?? '';

if (empty($requestId)) {
    echo json_encode(["success" => false, "error" => "Request ID is required"]);
    exit;
}

$db=maps_db();$error='';$targetRequest=[];
try {
    $db->beginTransaction();
    $find=$db->prepare('SELECT payload FROM volunteer_requests WHERE id=? FOR UPDATE');$find->execute([$requestId]);
    $raw=$find->fetchColumn();
    if($raw===false)$error='მოთხოვნა ვერ მოიძებნა (Request not found)';
    else {
        $targetRequest=json_decode($raw,true)?:[];
        if((string)($targetRequest['requester_id']??'')!==(string)$_SESSION['user_id']&&($_SESSION['role']??'')!=='admin')$error='ამ მოქმედების უფლება არ გაქვთ (Unauthorized)';
        else {$delete=$db->prepare('DELETE FROM volunteer_requests WHERE id=?');$delete->execute([$requestId]);}
    }
    if($error)$db->rollBack();else $db->commit();
}catch(Throwable $e){if($db->inTransaction())$db->rollBack();error_log('Request deletion failed: '.$e->getMessage());http_response_code(500);echo json_encode(['success'=>false,'error'=>'ბაზის განახლება ვერ მოხერხდა (Failed to update registry)']);exit;}
if($error){http_response_code($raw===false?404:403);echo json_encode(['success'=>false,'error'=>$error],JSON_UNESCAPED_UNICODE);exit;}
try{require_once __DIR__.'/notification-center-helper.php';imv_notice_schema($db);imv_notice_request($db,$targetRequest,array_replace($targetRequest,['status'=>'cancelled']));}catch(Throwable $e){error_log('Request deletion notification failed: '.$e->getMessage());}

if (!empty($targetRequest['volunteer_id'])) {
    require_once __DIR__ . '/push_helper.php';
    maps_push_notify(['user_id' => $targetRequest['volunteer_id']], 'მეგზურის მოთხოვნა გაუქმდა',
        'მოთხოვნის ავტორმა მეგზურის მოთხოვნა გააუქმა.', 'cancelled', (string)$requestId);
}

echo json_encode(["success" => true]);
