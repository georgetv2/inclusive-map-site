<?php
require_once dirname(__DIR__, 2) . '/db_bridge.php';
require_once dirname(__DIR__, 2) . '/session_helper.php';
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, OPTIONS");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

if (!isset($_SESSION['user_id'])) {
    echo json_encode(["success" => false, "error" => "Unauthorized"]);
    exit;
}

$rawInput = file_get_contents("php://input");
$input = json_decode($rawInput, true);

$lastTimestamps = $input['last_timestamps'] ?? []; // key: request_id, value: timestamp

$requestsFile = get_data_dir() . '/volunteer_requests.json';
if (!MapsStore::supports($requestsFile)) {
    echo json_encode(["success" => true, "new_messages" => []]);
    exit;
}

$requests = json_decode(maps_read($requestsFile), true) ?? [];
$myAcceptedRequestIds = [];

foreach ($requests as $req) {
    if ($req['status'] === 'accepted' || $req['status'] === 'offered') {
        if (($req['requester_id'] ?? '') === $_SESSION['user_id'] || ($req['volunteer_id'] ?? '') === $_SESSION['user_id']) {
            $myAcceptedRequestIds[] = $req['id'];
        }
    }
}

$chatFile = get_data_dir() . '/chat_messages.json';
$newMessages = [];

if (MapsStore::supports($chatFile) && !empty($myAcceptedRequestIds)) {
    $allMessages = json_decode(maps_read($chatFile), true) ?? [];
    foreach ($allMessages as $msg) {
        $reqId = $msg['request_id'];
        if (in_array($reqId, $myAcceptedRequestIds)) {
            // Check if sender is NOT me
            if ($msg['sender_id'] !== $_SESSION['user_id']) {
                $lastTime = $lastTimestamps[$reqId] ?? 0;
                if ($msg['timestamp'] > $lastTime) {
                    $newMessages[] = $msg;
                }
            }
        }
    }
}

echo json_encode(["success" => true, "new_messages" => $newMessages]);
