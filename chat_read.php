<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/companion-chat-helper.php';
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit;
}

if (!empty($_SERVER['HTTP_ORIGIN'])) {
    $originHost = parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST);
    $requestHost = explode(':', (string)($_SERVER['HTTP_HOST'] ?? ''))[0];
    if (!is_string($originHost) || !hash_equals(strtolower($requestHost), strtolower($originHost))) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Forbidden origin']);
        exit;
    }
}

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Unauthorized']);
    exit;
}

maps_security_enforce_json_budget('web-chat-read', 90, 2400, (string)$_SESSION['user_id']);

$input = maps_security_read_web_json(4096);
$requestId = $input['request_id'] ?? null;
$messageId = $input['message_id'] ?? null;
if (!maps_security_mission_id($requestId) || !is_string($messageId) || $messageId === '' || strlen($messageId) > 64) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid request']);
    exit;
}

$userId = (string)$_SESSION['user_id'];
$requests = json_decode(maps_read(get_data_dir() . '/volunteer_requests.json'), true) ?? [];
$participant = false;
if (strpos($requestId,'group:')===0) {
    foreach ($requests as $request) if ((string)$request['id']===substr($requestId,6)) {
        $group=companion_outing_chat_group($request);$participant=$group&&in_array($userId,$group['participant_ids'],true);break;
    }
}
if (strpos($requestId,'friend:')===0) {
    $friend=companion_friend_request(substr($requestId,7),$userId);
    if ($friend) { $participant=true; $requestId=companion_chat_pair_id($userId,substr($requestId,7)); }
}
foreach ($requests as $request) {
    if (strpos($requestId,'dm:')===0 && !empty($request['volunteer_id']) &&
        ((string)($request['requester_id']??'')===$userId || (string)$request['volunteer_id']===$userId) &&
        companion_chat_pair_id($request['requester_id'],$request['volunteer_id'])===$requestId) { $participant=true; break; }
    if ((string)($request['id'] ?? '') === $requestId &&
        ((string)($request['requester_id'] ?? '') === $userId || (string)($request['volunteer_id'] ?? '') === $userId)) {
        $participant = true;
        break;
    }
}
if($requestId==='administration') {require_once __DIR__.'/admin-chat-service.php';$participant=ac_can_read(maps_db(),$userId,$messageId);}
if (!$participant) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Access denied']);
    exit;
}

$messages = $requestId==='administration'?[]:(json_decode(maps_read(get_data_dir() . '/chat_messages.json'), true) ?? []);
$messageFound = $requestId==='administration' && $participant;
$messageTimes = [];
foreach ($messages as $message) {
    if ((string)($message['request_id'] ?? '') === $requestId) {
        $messageTimes[(string)($message['id'] ?? '')] = (int)($message['timestamp'] ?? 0);
    }
    if ((string)($message['request_id'] ?? '') === $requestId && (string)($message['id'] ?? '') === $messageId) {
        $messageFound = true;
    }
}
if (!$messageFound) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Message not found']);
    exit;
}

try {
    $pdo = maps_db();
    $sql = 'INSERT INTO chat_read_receipts (user_id, request_id, message_id) VALUES (?, ?, ?) '
        . 'ON DUPLICATE KEY UPDATE message_id = message_id';
    try {
        $statement = $pdo->prepare($sql);
        $statement->execute([$userId, $requestId, $messageId]);
    } catch (PDOException $exception) {
        if (($exception->errorInfo[1] ?? null) != 1146) throw $exception;
        $pdo->exec('CREATE TABLE IF NOT EXISTS chat_read_receipts ('
            . 'user_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,'
            . 'request_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,'
            . 'message_id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,'
            . 'updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,'
            . 'PRIMARY KEY (user_id, request_id)'
            . ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
        $statement = $pdo->prepare($sql);
        $statement->execute([$userId, $requestId, $messageId]);
    }
    $pdo->beginTransaction();
    $statement = $pdo->prepare('SELECT message_id FROM chat_read_receipts WHERE user_id = ? AND request_id = ? FOR UPDATE');
    $statement->execute([$userId, $requestId]);
    $savedId = (string)$statement->fetchColumn();
    $candidateTime = $messageTimes[$messageId] ?? 0;
    $savedTime = $messageTimes[$savedId] ?? 0;
    $isLater = $requestId === 'administration'
        ? (ctype_digit($messageId) && (!ctype_digit($savedId) || (int)$messageId > (int)$savedId))
        : ($candidateTime > $savedTime ||
            ($candidateTime === $savedTime && strcmp($messageId, $savedId) > 0));
    if ($messageId !== $savedId && $isLater) {
        $update = $pdo->prepare('UPDATE chat_read_receipts SET message_id = ? WHERE user_id = ? AND request_id = ?');
        $update->execute([$messageId, $userId, $requestId]);
        $savedId = $messageId;
    }
    $pdo->commit();
    echo json_encode(['success' => true, 'message_id' => $savedId]);
} catch (Throwable $exception) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log('Chat read receipt: ' . $exception->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Read status could not be saved']);
}
