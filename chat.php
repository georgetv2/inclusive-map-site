<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/companion-chat-helper.php';
require_once __DIR__ . '/image-storage.php';
header("Content-Type: application/json");
header('Cache-Control: private, no-store');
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
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

if (!isset($_SESSION['user_id'])) {
    echo json_encode(["success" => false, "error" => "ავტორიზაცია აუცილებელია (Unauthorized)"]);
    exit;
}
maps_security_enforce_json_budget('web-chat', 120, 3600, (string)($_SESSION['user_id'] ?? ''));
// A permanent private announcement thread; users cannot post or remove it.
$input = null;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $raw = file_get_contents('php://input', false, null, 0, 32769);
    if ($raw === false || strlen($raw) > 32768) {
        http_response_code(413);
        exit(json_encode(['success'=>false,'error'=>'Chat request is too large']));
    }
    $input = json_decode($raw, true);
    if (!is_array($input) || !is_string($input['request_id'] ?? '') || strlen($input['request_id'] ?? '') > 160
        || !is_string($input['message'] ?? '') || mb_strlen($input['message'] ?? '', 'UTF-8') > 2000
        || !is_string($input['image_url'] ?? '') || strlen($input['image_url'] ?? '') > 512) {
        http_response_code(422);
        exit(json_encode(['success'=>false,'error'=>'შეტყობინება უნდა შეიცავდეს მაქსიმუმ 2000 სიმბოლოს. / Use up to 2000 characters.'], JSON_UNESCAPED_UNICODE));
    }
}
if (($_GET['request_id']??($input['request_id']??''))==='administration') {
    if ($_SERVER['REQUEST_METHOD']!=='GET') {http_response_code(403);echo json_encode(['success'=>false,'error'=>'Administration announcements are read-only.']);exit;}
    require_once __DIR__.'/admin-chat-service.php';
    try{$messages=ac_messages(maps_db(),(string)$_SESSION['user_id'],($_GET['lang']??'')==='en'?'en':'ge');header('Cache-Control: private, no-store');if(!empty($_GET['delta'])){require_once __DIR__.'/incremental-feed.php';echo json_encode(incremental_feed($messages,'admin-thread:'.($_GET['lang']??'ge')),JSON_UNESCAPED_UNICODE);}else echo json_encode(['success'=>true,'messages'=>$messages],JSON_UNESCAPED_UNICODE);}catch(Throwable $e){error_log('Administration chat: '.$e->getMessage());http_response_code(503);echo json_encode(['success'=>false,'error'=>'Chat unavailable']);}exit;
}
if ($_SERVER['REQUEST_METHOD']==='GET' && isset($_GET['friend_list'])) {
    $viewer=(string)$_SESSION['user_id']; $friends=[];
    try {
        $q=maps_db()->prepare("SELECT user_a,user_b FROM community_profile_friends WHERE (user_a=? OR user_b=?) AND status='accepted' AND blocked_a=0 AND blocked_b=0");
        $q->execute([$viewer,$viewer]); $pairs=$q->fetchAll(PDO::FETCH_ASSOC);
        $users=MapsStore::readCollection('users'); $known=[];
        foreach($users as $u)$known[(string)$u['id']]=$u;
        $messages=MapsStore::readCollection('chat_messages'); $last=[];
        foreach($messages as $m)if(strpos((string)($m['request_id']??''),'dm:')===0)$last[$m['request_id']]=$m;
        $read=[];
        try { $q=maps_db()->prepare('SELECT request_id,message_id FROM chat_read_receipts WHERE user_id=?'); $q->execute([$viewer]); foreach($q->fetchAll(PDO::FETCH_ASSOC) as $r)$read[$r['request_id']]=$r['message_id']; } catch(PDOException $e) {}
        foreach($pairs as $pair) {
            $other=(string)($pair['user_a']===$viewer?$pair['user_b']:$pair['user_a']); $u=$known[$other]??null; if(!$u)continue;
            $id=companion_chat_pair_id($viewer,$other);
            if (!isset($last[$id])) continue;
            $friends[]=['id'=>'friend:'.$other,'requester_id'=>$viewer,'volunteer_id'=>$other,'status'=>'accepted','user_name'=>$known[$viewer]['full_name']??'','volunteer_name'=>$u['full_name']??'','volunteer_avatar'=>$u['avatar']??'','volunteer_last_active'=>$u['last_active']??0,'place_title'=>'','last_message'=>imv_chat_message_attachment($last[$id]),'last_read_message_id'=>$read[$id]??''];
        }
    } catch(PDOException $e) {}
    header('Cache-Control: private, no-store'); echo json_encode(['success'=>true,'chats'=>$friends]); exit;
}

$requestsFile = get_data_dir() . '/volunteer_requests.json';
if (!MapsStore::supports($requestsFile)) {
    echo json_encode(["success" => false, "error" => "ბაზა ცარიელია (No requests database)"]);
    exit;
}

$requests = MapsStore::readCollection('missions');
if ($_SERVER['REQUEST_METHOD']==='GET' && (isset($_GET['group_list']) || isset($_GET['group_for']))) {
    $viewer=(string)$_SESSION['user_id'];$groups=[];
    $messages=MapsStore::readCollection('chat_messages');$last=[];
    foreach ($messages as $message) if (strpos((string)($message['request_id']??''),'group:')===0) $last[$message['request_id']]=$message;
    $read=[];try{$q=maps_db()->prepare('SELECT request_id,message_id FROM chat_read_receipts WHERE user_id=?');$q->execute([$viewer]);foreach($q->fetchAll(PDO::FETCH_ASSOC) as $row)$read[$row['request_id']]=$row['message_id'];}catch(PDOException $e){}
    foreach ($requests as $request) {
        if (isset($_GET['group_for']) && (string)$request['id']!==(string)$_GET['group_for']) continue;
        $group=companion_outing_chat_group($request);
        if (!$group || !in_array($viewer,$group['participant_ids'],true)) continue;
        if (isset($last[$group['id']])) $last[$group['id']] = imv_chat_message_attachment($last[$group['id']]);
        $groups[]=['id'=>$group['id'],'group_request_id'=>$request['id'],'is_group_chat'=>true,'group_participants'=>$group['participant_names'],'requester_id'=>$request['requester_id'],'volunteer_id'=>$request['volunteer_id'],'user_name'=>'მისიის ჯგუფური ჩატი','volunteer_name'=>'მისიის ჯგუფური ჩატი','place_title'=>(string)($request['outing_title']??$request['place_title']??''),'status'=>$request['status'],'timestamp'=>$request['timestamp']??0,'last_message'=>$last[$group['id']]??null,'last_read_message_id'=>$read[$group['id']]??'','chat_hidden'=>false];
    }
    if(isset($_GET['group_list'])){require_once __DIR__.'/admin-chat-service.php';try{$groups[]=ac_chat(maps_db(),$viewer);}catch(Throwable $e){error_log('Administration chat list: '.$e->getMessage());}}
    header('Cache-Control: private, no-store');echo json_encode(['success'=>true,'chats'=>$groups,'group'=>isset($_GET['group_for'])?($groups[0]??null):null],JSON_UNESCAPED_UNICODE);exit;
}
if ($_SERVER['REQUEST_METHOD']==='POST' && ($input['action']??'')==='start_group') {
    $selected=null;foreach($requests as $request)if((string)$request['id']===(string)($input['request_id']??'')){$selected=$request;break;}
    if(!$selected||(string)$selected['requester_id']!==(string)$_SESSION['user_id']||($_SESSION['role']??'')!=='requester') {http_response_code(403);echo json_encode(['success'=>false,'error'=>'ჯგუფური ჩატის დაწყება მხოლოდ მისიის შემქმნელს შეუძლია.']);exit;}
    $group=companion_outing_chat_group($selected,false);
    if(($selected['status']??'')!=='accepted'||!$group){http_response_code(409);echo json_encode(['success'=>false,'error'=>'ჯგუფური ჩატი ხელმისაწვდომია ორივე მხარის დადასტურების შემდეგ.']);exit;}
    if(empty($selected['outing_group_chat_started'])){
        $q=maps_db()->prepare("UPDATE volunteer_requests SET payload=JSON_SET(payload,'$.outing_group_chat_started',true,
            '$.outing_group_chat_member_ids',CAST(? AS JSON)) WHERE id=? AND requester_id=? AND status='accepted'
            AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload,'$.outing_group_chat_started')), 'false') IN ('false','0','null','')");
        $q->execute([json_encode($group['participant_ids'], JSON_THROW_ON_ERROR),$selected['id'],$_SESSION['user_id']]);
        if(!$q->rowCount()){http_response_code(409);echo json_encode(['success'=>false,'error'=>'მისიის სტატუსი შეიცვალა. განაახლეთ გვერდი.']);exit;}
        require_once __DIR__.'/notification-center-helper.php';imv_notice_schema(maps_db());foreach($group['participant_ids'] as $recipient)if($recipient!==(string)$_SESSION['user_id'])imv_notice_add(maps_db(),$recipient,'group_started','მისიის ჯგუფური ჩატი გაიხსნა','შემქმნელმა ჯგუფური საუბარი დაიწყო.','chat',$group['id']);
        $event=$selected;$event['mission_id']=$selected['id'];$event['id']=$group['id'];companion_chat_event($event,'accepted',$_SESSION['user_id']);
        require_once __DIR__.'/push_helper.php';foreach($group['participant_ids'] as $recipient)if($recipient!==(string)$_SESSION['user_id'])maps_push_notify(['user_id'=>$recipient],'მისიის ჯგუფური ჩატი გაიხსნა','შემქმნელმა ჯგუფური საუბარი დაიწყო.','chat',$group['id']);
    }
    echo json_encode(['success'=>true,'group_chat_id'=>$group['id']]);exit;
}
$requestedChat = (string)($_GET['request_id'] ?? ($input['request_id'] ?? ''));
$outingGroup=[];
if (strpos($requestedChat,'group:')===0) {
    foreach ($requests as $request) if ((string)$request['id']===substr($requestedChat,6)) {$outingGroup=companion_outing_chat_group($request);break;}
    if (!$outingGroup || !in_array((string)$_SESSION['user_id'],$outingGroup['participant_ids'],true)) {http_response_code(403);echo json_encode(['success'=>false,'error'=>'წვდომა უარყოფილია']);exit;}
    $requests[]=['id'=>$requestedChat,'requester_id'=>(string)$_SESSION['user_id'],'volunteer_id'=>'','status'=>'accepted'];
}
$friendChat = null;
if (strpos($requestedChat,'friend:') === 0) {
    $friendChat = companion_friend_request(substr($requestedChat,7),(string)$_SESSION['user_id']);
    if (!$friendChat) { http_response_code(403); echo json_encode(['success'=>false,'error'=>'Friendship required']); exit; }
    $requests[] = $friendChat;
}

// Helper to check access
// A volunteer offer is not a confirmed mission yet; neither party can chat from it.
if (($_SESSION['role'] ?? '') !== 'admin') {
    foreach ($requests as $request) {
        if ((string)$request['id'] === $requestedChat && !in_array($request['status'] ?? '', ['accepted','confirmed','completed'], true)) {
            http_response_code(403);
            echo json_encode(['success'=>false,'error'=>'ჩატი ხელმისაწვდომი იქნება დადასტურების შემდეგ / Chat will be available after confirmation'], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }
}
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

    $conversationIds = companion_chat_request_ids($requests, $requestId);
    $chatFile = get_data_dir() . '/chat_messages.json';
    $messages = [];
    if (MapsStore::supports($chatFile)) {
        $usersFile = get_data_dir() . '/users.json';
        $userAvatarMap = [];
        if (MapsStore::supports($usersFile)) {
            $users = MapsStore::readCollection('users');
            foreach ($users as $u) {
                if (isset($u['id'])) {
                    $userAvatarMap[$u['id']] = $u['avatar'] ?? '';
                }
            }
        }
        
        $allMessages = MapsStore::readCollection('chat_messages');
        foreach ($allMessages as $msg) {
            if (in_array((string)$msg['request_id'], $conversationIds, true)) {
                if (($msg['kind'] ?? '') === 'companion_event') {
                    $matchesVolunteer = false;
                    foreach ($requests as $request) {
                        if (((string)$request['id'] === (string)$msg['request_id'] || ($outingGroup && (string)$request['id']===(string)$outingGroup['request_id'])) &&
                            (string)($request['volunteer_id'] ?? '') === (string)($msg['event_volunteer_id'] ?? '')) { $matchesVolunteer = true; break; }
                    }
                    if (!$matchesVolunteer) continue;
                    foreach($requests as $eventRequest)if((string)$eventRequest['id']===(string)$msg['request_id']){$msg['request_code']=$eventRequest['request_code']??($msg['request_code']??'');$msg['mission_id']=$msg['mission_id']??$eventRequest['id'];$msg['mission_url']='/?mission='.rawurlencode($msg['mission_id']);break;}
                }
                $senderId = $msg['sender_id'] ?? '';
                if (strpos((string)$msg['request_id'],'dm:') === 0 && $friendChat) $msg['request_id']=$requestedChat;
                $msg['sender_avatar'] = $userAvatarMap[$senderId] ?? '';
                if ($outingGroup && (string)$senderId === $outingGroup['volunteer_id']) {
                    $msg['sender_is_mission_guide'] = true;
                }
                $messages[] = imv_chat_message_attachment($msg);
            }
        }
    }

    usort($messages, function ($a, $b) { return (($a['timestamp'] ?? 0) <=> ($b['timestamp'] ?? 0)) ?: strcmp((string)$a['id'], (string)$b['id']); });
    if(!empty($_GET['delta'])){require_once __DIR__.'/incremental-feed.php';header('Cache-Control: private, no-store');$result=incremental_feed($messages,'chat-thread:'.$requestId);$result['group_participants']=$outingGroup['participant_names']??[];echo json_encode($result,JSON_UNESCAPED_UNICODE);}
    else echo json_encode(["success" => true, "messages" => $messages,'group_participants'=>$outingGroup['participant_names']??[]]);
    exit;

} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $requestId = $input['request_id'] ?? '';
    $messageText = trim($input['message'] ?? '');
    $attachment = $input['image_url'] ?? '';
    $imageUrl = imv_chat_attachment_url($attachment, (string)$_SESSION['user_id']);
    if ($attachment !== '' && $imageUrl === '') {
        http_response_code(422);
        echo json_encode(['success'=>false,'error'=>'ჩატში ფოტოს დასამატებლად ატვირთეთ ფაილი.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if (empty($requestId) || (empty($messageText) && empty($imageUrl))) {
        echo json_encode(["success" => false, "error" => "პარამეტრები არასრულია (Missing parameters)"]);
        exit;
    }

    $role = getRequestParticipantRole($requests, $requestId, $_SESSION['user_id']);
    if (!$role) {
        echo json_encode(["success" => false, "error" => "წვდომა უარყოფილია (Access denied)"]);
        exit;
    }

    $newMessage = [
        "id" => uniqid(),
        "request_id" => $friendChat ? companion_chat_pair_id($friendChat['requester_id'],$friendChat['volunteer_id']) : $requestId,
        "sender_id" => $_SESSION['user_id'],
        "sender_name" => $_SESSION['full_name'] ?? 'მომხმარებელი',
        "message" => $messageText,
        "image_url" => $imageUrl,
        "timestamp" => time()
    ];

    try {
        $save=maps_db()->prepare('INSERT INTO chat_messages(id,payload,request_id,sender_id,sent_at) VALUES(?,?,?,?,?)');
        $save->execute([$newMessage['id'],json_encode($newMessage,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$newMessage['request_id'],$newMessage['sender_id'],$newMessage['timestamp']]);
    } catch (Throwable $e) {
        error_log('Chat message save failed: '.$e->getMessage());
        http_response_code(500);
        echo json_encode(["success" => false, "error" => "შეტყობინება ვერ შეინახა"]);
        exit;
    }

    if ($outingGroup) {
        require_once __DIR__.'/push_helper.php';
        foreach ($outingGroup['participant_ids'] as $recipient) if ($recipient!==(string)$_SESSION['user_id']) maps_push_notify(['user_id'=>$recipient],'ახალი შეტყობინება მისიის ჯგუფში','გახსენით ჩატი ახალი შეტყობინების სანახავად.','chat',$requestedChat);
    }
    foreach ($requests as $request) {
        if (($request['id'] ?? '') !== $requestId) continue;
        $recipientId = $role === 'requester' ? ($request['volunteer_id'] ?? '') : ($request['requester_id'] ?? '');
        if ($recipientId !== '') {
            require_once __DIR__ . '/push_helper.php';
            maps_push_notify(['user_id' => $recipientId], 'ახალი შეტყობინება მეგზურის ჩატში',
                $imageUrl !== '' && $messageText === '' ? 'ფოტო გამოგიგზავნეს.' : 'გახსენით ჩატი ახალი შეტყობინების სანახავად.',
                'chat', (string)$requestId);
        }
        break;
    }

    if ($friendChat) $newMessage['request_id']=$requestId;
    echo json_encode(["success" => true, "message" => $newMessage]);
    exit;
}
