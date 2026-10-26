<?php
require_once dirname(__DIR__, 2) . '/db_bridge.php';
require_once dirname(__DIR__, 2) . '/session_helper.php';
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

if (!isset($_SESSION['user_id'])) {
    echo json_encode(["success" => false, "error" => "ავტორიზაცია აუცილებელია (Unauthorized)"]);
    exit;
}

$requestsFile = get_data_dir() . '/volunteer_requests.json';
if (!MapsStore::supports($requestsFile)) {
    echo json_encode(["success" => false, "error" => "ბაზა ცარიელია (No requests database)"]);
    exit;
}

$requests = json_decode(maps_read($requestsFile), true) ?? [];

// Helper to check access
function getRequestParticipantRole($requests, $requestId, $userId) {
    foreach ($requests as $req) {
        if ($req['id'] === $requestId) {
            if (($req['requester_id'] ?? '') === $userId) {
                return 'requester';
            }
            if (($req['volunteer_id'] ?? '') === $userId) {
                return 'volunteer';
            }
        }
    }
    return null;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $requestId = $_GET['request_id'] ?? '';
    if (empty($requestId)) {
        echo json_encode(["success" => false, "error" => "მოთხოვნის ID სავალდებულოა (Request ID is required)"]);
        exit;
    }

    $role = getRequestParticipantRole($requests, $requestId, $_SESSION['user_id']);
    if (!$role && $_SESSION['role'] !== 'admin') {
        echo json_encode(["success" => false, "error" => "წვდომა უარყოფილია (Access denied)"]);
        exit;
    }

    $chatFile = get_data_dir() . '/chat_messages.json';
    $messages = [];
    if (MapsStore::supports($chatFile)) {
        $usersFile = get_data_dir() . '/users.json';
        $userAvatarMap = [];
        if (MapsStore::supports($usersFile)) {
            $users = json_decode(maps_read($usersFile), true) ?? [];
            foreach ($users as $u) {
                if (isset($u['id'])) {
                    $userAvatarMap[$u['id']] = $u['avatar'] ?? '';
                }
            }
        }
        
        $allMessages = json_decode(maps_read($chatFile), true) ?? [];
        foreach ($allMessages as $msg) {
            if ($msg['request_id'] === $requestId) {
                $senderId = $msg['sender_id'] ?? '';
                $msg['sender_avatar'] = $userAvatarMap[$senderId] ?? '';
                $messages[] = $msg;
            }
        }
    }

    echo json_encode(["success" => true, "messages" => $messages]);
    exit;

} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $rawInput = file_get_contents("php://input");
    $input = json_decode($rawInput, true);

    $requestId = $input['request_id'] ?? '';
    $messageText = trim($input['message'] ?? '');
    $imageUrl = trim($input['image_url'] ?? '');

    if (empty($requestId) || (empty($messageText) && empty($imageUrl))) {
        echo json_encode(["success" => false, "error" => "პარამეტრები არასრულია (Missing parameters)"]);
        exit;
    }

    $role = getRequestParticipantRole($requests, $requestId, $_SESSION['user_id']);
    if (!$role) {
        echo json_encode(["success" => false, "error" => "წვდომა უარყოფილია (Access denied)"]);
        exit;
    }

    $chatFile = __DIR__ . '/chat_messages.json';
    $allMessages = [];
    if (MapsStore::supports($chatFile)) {
        $allMessages = json_decode(maps_read($chatFile), true) ?? [];
    }

    $newMessage = [
        "id" => uniqid(),
        "request_id" => $requestId,
        "sender_id" => $_SESSION['user_id'],
        "sender_name" => $_SESSION['full_name'] ?? 'მომხმარებელი',
        "message" => $messageText,
        "image_url" => $imageUrl,
        "timestamp" => time()
    ];

    $allMessages[] = $newMessage;
    maps_write($chatFile, json_encode($allMessages, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));

    echo json_encode(["success" => true, "message" => $newMessage]);
    exit;
}
