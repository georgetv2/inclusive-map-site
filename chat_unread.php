<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/companion-chat-helper.php';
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
    $group=companion_outing_chat_group($req);
    if ($group && in_array((string)$_SESSION['user_id'],$group['participant_ids'],true)) $myAcceptedRequestIds[]=$group['id'];
    if ($req['status'] === 'accepted') {
        if (($req['requester_id'] ?? '') === $_SESSION['user_id'] || ($req['volunteer_id'] ?? '') === $_SESSION['user_id']) {
            $myAcceptedRequestIds[] = $req['id'];
        }
    }
}

$chatFile = get_data_dir() . '/chat_messages.json';
$newMessages = [];
$readMessages=[];try{$q=maps_db()->prepare('SELECT request_id,message_id FROM chat_read_receipts WHERE user_id=?');$q->execute([(string)$_SESSION['user_id']]);foreach($q->fetchAll(PDO::FETCH_ASSOC) as $receipt)$readMessages[$receipt['request_id']]=$receipt['message_id'];}catch(PDOException $e){}

if (MapsStore::supports($chatFile) && !empty($myAcceptedRequestIds)) {
    $allMessages = json_decode(maps_read($chatFile), true) ?? [];
    $messageTimes=[];
    foreach ($allMessages as $message) $messageTimes[(string)($message['request_id']??'')][(string)($message['id']??'')]=(int)($message['timestamp']??0);
    foreach ($allMessages as $msg) {
        $reqId = $msg['request_id'];
        if (in_array($reqId, $myAcceptedRequestIds)) {
            // Check if sender is NOT me
            if ($msg['sender_id'] !== $_SESSION['user_id']) {
                $lastTime = $lastTimestamps[$reqId] ?? 0;
                $readId=(string)($readMessages[$reqId]??'');
                $readTime=$messageTimes[$reqId][$readId]??0;
                $messageTime=(int)($msg['timestamp']??0);
                $afterRead = $readId !== ''
                    ? ($messageTime > $readTime ||
                        ($messageTime === $readTime && strcmp((string)($msg['id']??''),$readId)>0))
                    : $messageTime > $lastTime;
                if ($afterRead) {
                    $newMessages[] = $msg;
                }
            }
        }
    }
}

echo json_encode(["success" => true, "new_messages" => $newMessages]);
