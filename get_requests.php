<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/request-code-helper.php';
if(isset($_GET['mission_link'])&&empty($_SESSION['user_id'])){http_response_code(401);echo json_encode(['success'=>false,'error'=>'ავტორიზაცია აუცილებელია']);exit;}
if(isset($_GET['mission_link'])&&((string)($_GET['feed']??'')!=='detail'||empty($_GET['id']))){http_response_code(422);echo json_encode(['success'=>false,'error'=>'მისიის ბმული არასწორია']);exit;}
imv_request_codes_ensure(maps_db());
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");

$feedMode = (string)($_GET['feed'] ?? '');
$feedEnabled = in_array($feedMode, ['map','list','mine','chat','detail'], true);
if ($feedEnabled) { require_once __DIR__ . '/incremental-feed.php'; header('Cache-Control: private, no-store'); }

$usersFile = get_data_dir() . '/users.json';
$users = [];
if (MapsStore::supports($usersFile)) {
    $users = json_decode(maps_read($usersFile), true) ?? [];
}

// Keep presence current without rewriting every account on each poll.
if(isset($_SESSION['user_id'])){foreach($users as &$u){if((string)$u['id']===(string)$_SESSION['user_id']&&time()-(int)($u['last_active']??0)>=10){$u['last_active']=time();$q=maps_db()->prepare("UPDATE users SET payload=JSON_SET(payload,'$.last_active',CAST(? AS UNSIGNED)) WHERE id=?");$q->execute([$u['last_active'],$u['id']]);break;}}unset($u);}
// Build maps of user properties by ID, Username, and Full Name
$userActiveMap = [];
$userAvatarMap = [];
$requesterNeedsMap = [];
$publicRequesterIdentityMap = [];
foreach ($users as $u) {
    $av = $u['avatar'] ?? '';
    $la = $u['last_active'] ?? 0;
    if (!empty($u['id'])) {
        $publicRequesterIdentityMap[$u['id']] = [
            'name' => $u['full_name'] ?? '',
            'avatar' => $av ?: '/images/default-avatar.svg'
        ];
        $userActiveMap[$u['id']] = $la;
        if (!empty($av)) $userAvatarMap[$u['id']] = $av;
        if (($u['role'] ?? 'requester') === 'requester') {
            $requesterNeedsMap[$u['id']] = [
                'disability_category' => $u['disability_category'] ?? '',
                'uses_wheelchair' => array_key_exists('uses_wheelchair', $u) ? (bool)$u['uses_wheelchair'] : (($u['disability_category'] ?? '') === 'wheelchair'),
                'wheelchair_sub_type' => $u['wheelchair_sub_type'] ?? '',
                'wheelchair_width' => $u['wheelchair_width'] ?? '',
                'wheelchair_length' => $u['wheelchair_length'] ?? '',
                'wheelchair_weight' => $u['wheelchair_weight'] ?? '',
                'wheelchair_max_ramp' => $u['wheelchair_max_ramp'] ?? '',
                'blind_sub_type' => $u['blind_sub_type'] ?? '',
                'other_disability_text' => $u['other_disability_text'] ?? '',
                'special_notes' => $u['special_notes'] ?? ''
            ];
        }
    }
    if (!empty($u['username'])) {
        $userActiveMap[$u['username']] = $la;
        if (!empty($av)) $userAvatarMap[$u['username']] = $av;
    }
    if (!empty($u['full_name'])) {
        if (!empty($av)) $userAvatarMap[$u['full_name']] = $av;
    }
}

$requestsFile = get_data_dir() . '/volunteer_requests.json';
if (!MapsStore::supports($requestsFile)) {
    echo json_encode([]);
    exit;
}



$feedTotal = 0; $feedCounts = []; $feedMore = false;
if ($feedEnabled) {
    $where = []; $params = []; $viewer = (string)($_SESSION['user_id'] ?? '');
    // Volunteer discovery includes open requests and only this volunteer's assigned missions.
    if (in_array($feedMode, ['map','list'], true) && ($_SESSION['role'] ?? '') === 'volunteer') {
        $where[] = "(r.status='pending' OR r.volunteer_id=?)";
        $params[] = $viewer;
    }
    if(in_array($feedMode,['map','list'],true))$where[]="NOT (r.status='pending' AND EXISTS (SELECT 1 FROM outing_guides og JOIN outing_members om ON om.plan_id=og.plan_id AND om.status='pending' WHERE og.request_id COLLATE utf8mb4_unicode_ci=r.id))";
    if ($feedMode === 'detail') { $where[] = 'r.id=?'; $params[] = (string)($_GET['id'] ?? ''); }
    if ($feedMode === 'mine' || $feedMode === 'chat') {
        $where[] = '(r.requester_id=? OR r.volunteer_id=?)'; $params[]=$viewer; $params[]=$viewer;
        if ($viewer === '') $where[] = '1=0';
        if ($feedMode === 'chat') $where[] = "r.status IN ('accepted','completed')";
    }
    if ($feedMode === 'map') {
        $bounds = array_map('floatval', explode(',', (string)($_GET['bbox'] ?? '')));
        if (count($bounds)!==4 || $bounds[0]<-180 || $bounds[2]>180 || $bounds[1]<-90 || $bounds[3]>90 || $bounds[0]>$bounds[2] || $bounds[1]>$bounds[3]) { http_response_code(422); echo json_encode(['success'=>false,'error'=>'Invalid bounds']); exit; }
        // Meeting coordinates are shown only to people allowed to see mission details.
        $role=(string)($_SESSION['role']??'');
        $access=$viewer===''?'0':($role==='admin'?'1':"r.requester_id=".maps_db()->quote($viewer).($role==='volunteer'?" OR (r.status='pending' OR r.volunteer_id=".maps_db()->quote($viewer).")":''));
        $meeting="(($access) AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.outing_id')),'')<>'' AND ABS(JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.start_lat'))+0)>0 AND ABS(JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.start_lat'))+0)<=90 AND ABS(JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.start_lng'))+0)>0 AND ABS(JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.start_lng'))+0)<=180)";
        $where[] = "(CASE WHEN $meeting THEN JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.start_lng'))+0 ELSE COALESCE(NULLIF(JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.lng'))+0,0),JSON_UNQUOTE(JSON_EXTRACT(p.payload,'$.lng'))+0) END) BETWEEN ? AND ?";
        $where[] = "(CASE WHEN $meeting THEN JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.start_lat'))+0 ELSE COALESCE(NULLIF(JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.lat'))+0,0),JSON_UNQUOTE(JSON_EXTRACT(p.payload,'$.lat'))+0) END) BETWEEN ? AND ?";
        array_push($params,$bounds[0],$bounds[2],$bounds[1],$bounds[3]);
    }
    $from = ' FROM volunteer_requests r LEFT JOIN places p ON p.id=r.place_id';
    $filter = $where ? ' WHERE '.implode(' AND ',$where) : '';
    $q=maps_db()->prepare('SELECT r.status,COUNT(*) n'.$from.$filter.' GROUP BY r.status');$q->execute($params);
    foreach($q->fetchAll(PDO::FETCH_ASSOC) as $c){$feedCounts[$c['status']]=(int)$c['n'];$feedTotal+=(int)$c['n'];}
    if ($feedMode==='mine' && !empty($_GET['status'])) { $where[]='r.status=?';$params[]=(string)$_GET['status'];$filter=' WHERE '.implode(' AND ',$where);$feedTotal=$feedCounts[(string)$_GET['status']]??0; }
    // A conversation is one pair, even when that pair has several missions.
    if ($feedMode==='chat') {
        $q=maps_db()->prepare('SELECT r.payload'.$from.$filter.' ORDER BY r.event_time DESC,r.id');$q->execute($params);
    } else {
        $limit=$feedMode==='map'?10000:($feedMode==='detail'?1:incremental_limit()+1);
        $q=maps_db()->prepare('SELECT r.payload'.$from.$filter.' ORDER BY r.event_time DESC,r.id LIMIT '.$limit);$q->execute($params);
    }
    $requests=array_map(static function($row){return json_decode($row['payload'],true)?:[];},$q->fetchAll(PDO::FETCH_ASSOC));
    if(!in_array($feedMode,['map','detail','chat'],true)&&count($requests)>incremental_limit()){$feedMore=true;array_pop($requests);}
} else { $requests = json_decode(maps_read($requestsFile), true) ?? []; }
if(isset($_GET['mission_link'])){
    $selected=$requests[0]??null;$viewer=(string)($_SESSION['user_id']??'');$allowed=$selected&&((string)($selected['requester_id']??'')===$viewer||(string)($selected['volunteer_id']??'')===$viewer||($_SESSION['role']??'')==='admin'||(($_SESSION['role']??'')==='volunteer'&&($selected['status']??'')==='pending'&&empty($selected['outing_waiting'])));
    $linkedOutingMember=false;
    if(!$allowed&&!empty($selected['outing_id'])){$q=maps_db()->prepare("SELECT 1 FROM outing_members WHERE plan_id=? AND user_id=? AND status='accepted'");$q->execute([$selected['outing_id'],$viewer]);$linkedOutingMember=(bool)$q->fetchColumn();$allowed=$linkedOutingMember;}
    if(!$allowed){http_response_code(403);echo json_encode(['success'=>false,'error'=>'ამ მისიაზე წვდომა არ გაქვთ']);exit;}
}


$chatFile = get_data_dir() . '/chat_messages.json';
$lastMessagesMap = [];
if ($feedMode !== 'map' && MapsStore::supports($chatFile)) {
    if ($feedEnabled) {
        $ids=array_column($requests,'id');$allMessages=[];
        if($ids){$marks=implode(',',array_fill(0,count($ids),'?'));$q=maps_db()->prepare('SELECT payload FROM chat_messages WHERE request_id IN ('.$marks.') ORDER BY sent_at,id');$q->execute($ids);$allMessages=array_map(static function($r){return json_decode($r['payload'],true)?:[];},$q->fetchAll(PDO::FETCH_ASSOC));}
    } else $allMessages = json_decode(maps_read($chatFile), true) ?? [];
    foreach ($allMessages as $msg) {
        if (isset($msg['request_id'])) {
            $lastMessagesMap[$msg['request_id']] = [
                "id" => $msg['id'] ?? '',
                "sender_id" => $msg['sender_id'] ?? '',
                "message" => $msg['message'] ?? '',
                "image_url" => $msg['image_url'] ?? '',
                "timestamp" => $msg['timestamp'] ?? 0
            ];
        }
    }
}

$chatReadMap = [];
if (isset($_SESSION['user_id'])) {
    try {
        $statement = maps_db()->prepare('SELECT request_id, message_id FROM chat_read_receipts WHERE user_id = ?');
        $statement->execute([(string)$_SESSION['user_id']]);
        foreach ($statement->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $chatReadMap[$row['request_id']] = $row['message_id'];
        }
    } catch (PDOException $exception) {
        if (($exception->errorInfo[1] ?? null) != 1146) {
            error_log('Chat read receipts: ' . $exception->getMessage());
        }
    }
}

$reviewsFile = get_data_dir() . '/volunteer_reviews.json';
$reviewsMap = [];
if ($feedMode !== 'map' && MapsStore::supports($reviewsFile)) {
    $reviewsList = json_decode(maps_read($reviewsFile), true) ?? [];
    foreach ($reviewsList as $rev) {
        if (!empty($rev['request_id'])) {
            $reviewsMap[$rev['request_id']] = $rev;
        }
    }
}


$placesFile = get_data_dir() . '/osm_places.json';
if (!MapsStore::supports($placesFile)) {
    $placesFile = __DIR__ . '/osm_places.json';
}
$placesMap = [];
if (MapsStore::supports($placesFile)) {
    if($feedEnabled){$ids=array_values(array_unique(array_filter(array_column($requests,'place_id'))));$rawPlaces=[];if($ids){$marks=implode(',',array_fill(0,count($ids),'?'));$q=maps_db()->prepare('SELECT payload FROM places WHERE id IN ('.$marks.')');$q->execute($ids);$rawPlaces=array_map(static function($row){return json_decode($row['payload'],true)?:[];},$q->fetchAll(PDO::FETCH_ASSOC));}}
    else $rawPlaces = json_decode(maps_read($placesFile), true) ?? [];
    foreach ($rawPlaces as $p) {
        if (!empty($p['id'])) {
            $placesMap[strval($p['id'])] = $p;
        }
    }
}

$sanitized = [];
foreach ($requests as $req) {
    $reqLat = floatval($req['lat'] ?? 0);
    $reqLng = floatval($req['lng'] ?? 0);
    $placeTitle = trim($req['place_title'] ?? '');
    if (($reqLat == 0 || $reqLng == 0 || empty($placeTitle)) && !empty($req['place_id']) && isset($placesMap[strval($req['place_id'])])) {
        $p = $placesMap[strval($req['place_id'])];
        if ($reqLat == 0) $reqLat = floatval($p['lat'] ?? 0);
        if ($reqLng == 0) $reqLng = floatval($p['lng'] ?? 0);
        if (empty($placeTitle)) {
            $placeTitle = $p['titleGE'] ?? ($p['titleEN'] ?? ($p['title'] ?? ''));
        }
    }
    $outingStopCount=!empty($req['outing_id'])&&is_array($req['outing_stops']??null)?count($req['outing_stops']):0;
    $isTour=false;
    foreach((array)($req['outing_stops']??[]) as $tourStop)if(is_array($tourStop)&&!empty($tourStop['tourism_id'])){$isTour=true;break;}
    if(!empty($req['outing_id']))$placeTitle=$outingStopCount>0?'თანხლება '.$outingStopCount.' ადგილზე':'თანხლების მოთხოვნა';
    $viewerId = $_SESSION['user_id'] ?? null;
    $viewerRole = $_SESSION['role'] ?? '';
    $isOwner = $viewerId !== null && ($req['requester_id'] ?? '') === $viewerId;
    $isAssignedVolunteer = $viewerId !== null && ($req['volunteer_id'] ?? '') === $viewerId;
    $canSeeRequestDetails = $isOwner || !empty($linkedOutingMember) || ($viewerId !== null && $viewerRole === 'admin') ||
        ($viewerId !== null && $viewerRole === 'volunteer' && (($req['status'] ?? '') === 'pending' || $isAssignedVolunteer));
    if($canSeeRequestDetails&&!empty($req['outing_id'])){
        $meetingLat=(float)($req['start_lat']??0);$meetingLng=(float)($req['start_lng']??0);
        if($meetingLat!=0&&$meetingLng!=0&&abs($meetingLat)<=90&&abs($meetingLng)<=180){$reqLat=$meetingLat;$reqLng=$meetingLng;}
    }
    $publicRequesterIdentity = $publicRequesterIdentityMap[$req['requester_id'] ?? ''] ?? null;
    $canSeeRequesterIdentity = $canSeeRequestDetails || ($viewerId !== null && $publicRequesterIdentity !== null);

    $meetingPoint = $req['meeting_point'] ?? ($req['pickup_address'] ?? '');
    $publicArea = 'საქართველო';
    foreach (['ბათუმ' => 'ბათუმი', 'ქუთაის' => 'ქუთაისი', 'რუსთავ' => 'რუსთავი', 'თელავ' => 'თელავი', 'გორი' => 'გორი', 'ზუგდიდ' => 'ზუგდიდი', 'ფოთ' => 'ფოთი', 'თბილის' => 'თბილისი', 'batumi' => 'Batumi', 'kutaisi' => 'Kutaisi', 'rustavi' => 'Rustavi', 'telavi' => 'Telavi', 'zugdidi' => 'Zugdidi', 'poti' => 'Poti', 'tbilisi' => 'Tbilisi'] as $cityPart => $cityName) {
        if (stripos($meetingPoint, $cityPart) !== false) {
            $publicArea = $cityName;
            break;
        }
    }
    $publicDate = preg_match('/\d{4}-\d{1,2}-\d{1,2}/', (string)($req['date_time'] ?? ''), $dateMatch) ? $dateMatch[0] : '';

    // Determine whether to reveal the PWD requester's phone number
    $showPhone = false;
    if (isset($_SESSION['user_id'])) {
        if ((isset($req['requester_id']) && $req['requester_id'] === $_SESSION['user_id']) || $_SESSION['role'] === 'admin') {
            $showPhone = true; // Owner or admin sees phone
        } elseif ($req['status'] === 'accepted' && isset($req['volunteer_id']) && $req['volunteer_id'] === $_SESSION['user_id']) {
            $showPhone = true; // Accepted volunteer sees phone
        }
    }
    
    $phone = $showPhone ? ($req['user_phone'] ?? '') : '';
    $showRequesterNeeds = isset($_SESSION['user_id']) && (
        ($req['requester_id'] ?? '') === $_SESSION['user_id'] ||
        ($_SESSION['role'] ?? '') === 'admin' ||
        (($req['status'] ?? '') === 'accepted' && ($req['volunteer_id'] ?? '') === $_SESSION['user_id'])
    );
    
    // Obfuscate requester name if needed (e.g. Giorgi K.)
    $nameParts = explode(' ', $req['user_name']);
    $firstName = $nameParts[0] ?? 'მომხმარებელი';
    $displayName = $firstName;
    if (count($nameParts) > 1) {
        $displayName .= ' ' . mb_substr($nameParts[1], 0, 1) . '.';
    }

    $reqId = $req['id'];
    $reqRating = intval($req['rating'] ?? ($reviewsMap[$reqId]['rating'] ?? 0));
    $reqComment = $req['review_comment'] ?? ($reviewsMap[$reqId]['comment'] ?? '');

    $sanitized[] = [
        "id" => $req['id'],
        "request_code" => $req['request_code'] ?? '',
        "mission_url" => '/?mission='.rawurlencode($req['id']),
        "requester_id" => $canSeeRequesterIdentity ? ($req['requester_id'] ?? '') : '',
        "requester_profile_public" => $viewerId !== null && $publicRequesterIdentity !== null,
        "place_id" => $req['place_id'],
        "place_title" => $placeTitle,
        "place_name" => $placeTitle,
        "user_name" => $canSeeRequesterIdentity ? (($publicRequesterIdentity['name'] ?? '') ?: $displayName) : 'მომხმარებელი',
        "user_phone" => $phone,
        "requester_profile_needs" => $showRequesterNeeds ? ($requesterNeedsMap[$req['requester_id'] ?? ''] ?? null) : null,
        "assistance_type" => $req['assistance_type'] ?? 'companion',
        "date_time" => $canSeeRequestDetails ? ($req['date_time'] ?? '') : $publicDate,
        "start_time" => $canSeeRequestDetails ? ($req['start_time'] ?? '') : '',
        "end_time" => $canSeeRequestDetails ? ($req['end_time'] ?? '') : '',
        "hours_calculated" => $canSeeRequestDetails ? ($req['hours_calculated'] ?? 1) : null,
        "meeting_point" => $canSeeRequestDetails ? $meetingPoint : $publicArea,
        "pickup_address" => $canSeeRequestDetails ? $meetingPoint : $publicArea,
        "outing_stop_count" => $outingStopCount,
        "outing_stops" => $canSeeRequestDetails ? array_values(array_map(static function($stop){return ['place_id'=>(int)($stop['place_id']??0)];},array_filter((array)($req['outing_stops']??[]),'is_array'))) : [],
        "is_outing" => !empty($req["outing_id"]),
        "is_tour" => $isTour,
        "outing_id" => $canSeeRequestDetails ? ($req["outing_id"] ?? "") : "",
        "outing_title" => $canSeeRequestDetails ? ($req["outing_title"] ?? "") : "",
        "comment" => $canSeeRequestDetails ? ($req['comment'] ?? '') : '',
        "contact_method" => $canSeeRequestDetails ? ($req['contact_method'] ?? '') : '',
        "communication_language" => $canSeeRequestDetails ? ($req['communication_language'] ?? '') : '',
        "wheelchair_type" => $canSeeRequestDetails ? ($req['wheelchair_type'] ?? '') : '',
        "adapted_vehicle" => $canSeeRequestDetails ? ($req['adapted_vehicle'] ?? '') : '',
        "assistance_animal" => $canSeeRequestDetails ? ($req['assistance_animal'] ?? '') : '',
        "sign_language" => $canSeeRequestDetails ? ($req['sign_language'] ?? '') : '',
        "time_flexibility" => $canSeeRequestDetails ? ($req['time_flexibility'] ?? '') : '',
        "urgency" => $canSeeRequestDetails ? ($req['urgency'] ?? '') : '',
        "chat_hidden" => !empty($req['chat_archived']) && empty($lastMessagesMap[$req['id']]),
        "status" => $req['status'],
        "timestamp" => $req['timestamp'],
        "lat" => $reqLat,
        "lng" => $reqLng,
        "start_lat" => $canSeeRequestDetails ? ($req['start_lat'] ?? 0) : 0,
        "start_lng" => $canSeeRequestDetails ? ($req['start_lng'] ?? 0) : 0,
        "volunteer_id" => $canSeeRequestDetails ? ($req['volunteer_id'] ?? '') : '',
        "volunteer_name" => $canSeeRequestDetails ? ($req['volunteer_name'] ?? '') : '',
        "volunteer_phone" => ($showPhone || (isset($_SESSION['user_id']) && isset($req['volunteer_id']) && $req['volunteer_id'] === $_SESSION['user_id'])) ? ($req['volunteer_phone'] ?? '') : '',
        "user_last_active" => $canSeeRequestDetails ? ($userActiveMap[$req['requester_id'] ?? ''] ?? 0) : 0,
        "volunteer_last_active" => $canSeeRequestDetails ? ($userActiveMap[$req['volunteer_id'] ?? ''] ?? 0) : 0,
        "last_message" => $canSeeRequestDetails ? ($lastMessagesMap[$req['id']] ?? null) : null,
        "last_read_message_id" => ($isOwner || $isAssignedVolunteer) ? ($chatReadMap[$req['id']] ?? '') : '',
        "user_avatar" => $canSeeRequesterIdentity ? (($publicRequesterIdentity['avatar'] ?? '') ?: ((!empty($req['requester_id']) && !empty($userAvatarMap[$req['requester_id']])) ? $userAvatarMap[$req['requester_id']] : ((!empty($req['user_name']) && !empty($userAvatarMap[$req['user_name']])) ? $userAvatarMap[$req['user_name']] : ($req['user_avatar'] ?? '')))) : '',
        "volunteer_avatar" => $canSeeRequestDetails ? ((!empty($req['volunteer_id']) && !empty($userAvatarMap[$req['volunteer_id']])) ? $userAvatarMap[$req['volunteer_id']] : ((!empty($req['volunteer_name']) && !empty($userAvatarMap[$req['volunteer_name']])) ? $userAvatarMap[$req['volunteer_name']] : ($req['volunteer_avatar'] ?? ''))) : '',
        "volunteer_confirmed_complete" => !empty($req['volunteer_confirmed_complete']),
        "volunteer_confirmed_meeting" => !empty($req['volunteer_confirmed_meeting']),
        "requester_confirmed_meeting" => !empty($req['requester_confirmed_meeting']),
        "requester_confirmed_complete" => !empty($req['requester_confirmed_complete']),
        "rating" => $reqRating,
        "review_comment" => $canSeeRequestDetails ? $reqComment : ''
    ];
}

if ($feedEnabled) {
    if ($feedMode === 'map') $sanitized = array_map(static function($r){return array_intersect_key($r,array_flip(['id','lat','lng','status','volunteer_id','place_title','is_outing','is_tour','outing_stop_count']))+['_compact'=>true];},$sanitized);
    if(in_array($feedMode,['map','list'],true))$where[]="NOT (r.status='pending' AND EXISTS (SELECT 1 FROM outing_guides og JOIN outing_members om ON om.plan_id=og.plan_id AND om.status='pending' WHERE og.request_id COLLATE utf8mb4_unicode_ci=r.id))";
    if ($feedMode === 'detail') { echo json_encode(['success'=>true,'request'=>$sanitized[0]??null],JSON_UNESCAPED_UNICODE);exit; }
    if ($feedMode === 'chat' && !empty($_SESSION['user_id'])) {
        require_once __DIR__.'/companion-chat-helper.php';$viewer=(string)$_SESSION['user_id'];$known=array_column($users,null,'id');
        $q=maps_db()->prepare("SELECT user_a,user_b FROM community_profile_friends WHERE (user_a=? OR user_b=?) AND status='accepted' AND blocked_a=0 AND blocked_b=0");$q->execute([$viewer,$viewer]);
        $last=maps_db()->prepare('SELECT payload FROM chat_messages WHERE request_id=? ORDER BY sent_at DESC,id DESC LIMIT 1');
        foreach($q->fetchAll(PDO::FETCH_ASSOC) as $pair){$other=(string)($pair['user_a']===$viewer?$pair['user_b']:$pair['user_a']);$u=$known[$other]??null;if(!$u)continue;$id=companion_chat_pair_id($viewer,$other);$last->execute([$id]);$payload=$last->fetchColumn();if(!$payload)continue;$message=json_decode($payload,true);$sanitized[]=['id'=>'friend:'.$other,'requester_id'=>$viewer,'volunteer_id'=>$other,'status'=>'accepted','user_name'=>$known[$viewer]['full_name']??'','volunteer_name'=>$u['full_name']??'','volunteer_avatar'=>$u['avatar']??'','volunteer_last_active'=>$u['last_active']??0,'place_title'=>'','last_message'=>$message,'last_read_message_id'=>$chatReadMap[$id]??'','timestamp'=>$message['timestamp']??0,'chat_hidden'=>false];}
    }
    if ($feedMode === 'chat') {
        $pairs=[];foreach($sanitized as $r){if($r['chat_hidden'])continue;$p=[$r['requester_id'],$r['volunteer_id']];sort($p,SORT_STRING);$k=implode('|',$p);if(!isset($pairs[$k])||($r['last_message']['timestamp']??$r['timestamp'])>($pairs[$k]['last_message']['timestamp']??$pairs[$k]['timestamp']))$pairs[$k]=$r;}
        $sanitized=array_values($pairs);
        usort($sanitized,static function($a,$b){return ($b['last_message']['timestamp']??$b['timestamp'])<=>($a['last_message']['timestamp']??$a['timestamp']);});
        $feedTotal=count($sanitized);$feedMore=$feedTotal>incremental_limit();$sanitized=array_slice($sanitized,0,incremental_limit());
    }
    $scope='requests:'.$feedMode.':'.(string)($_GET['bbox']??'').':'.(string)($_GET['status']??'');
    echo json_encode(incremental_feed($sanitized,$scope,['total'=>$feedTotal,'counts'=>$feedCounts,'has_more'=>$feedMore]),JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
} else { echo json_encode($sanitized, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT); }
