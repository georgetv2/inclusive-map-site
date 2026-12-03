<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/request-code-helper.php';
require_once __DIR__ . '/mission-display-title.php';
require_once __DIR__ . '/mission-expiry.php';
require_once __DIR__ . '/image-storage.php';
header("Content-Type: application/json");
header('Cache-Control: private, no-store');

maps_security_enforce_json_budget('web-mission-feed', 120, 3600, (string)($_SESSION['user_id'] ?? ''));
$feedMode = (string)($_GET['feed'] ?? '');
if (($feedMode === 'detail' || isset($_GET['mission_link'])) && empty($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['success'=>false,'error'=>'ავტორიზაცია აუცილებელია']);
    exit;
}
if(isset($_GET['mission_link'])&&((string)($_GET['feed']??'')!=='detail'||empty($_GET['id']))){http_response_code(422);echo json_encode(['success'=>false,'error'=>'მისიის ბმული არასწორია']);exit;}
imv_request_codes_ensure(maps_db());
if ($feedMode !== 'chat') imv_archive_unassigned_missions(maps_db());

$feedEnabled = in_array($feedMode, ['map','list','mine','chat','detail'], true);
if ($feedEnabled) { require_once __DIR__ . '/incremental-feed.php'; }

$usersFile = get_data_dir() . '/users.json';
$users = [];
if (MapsStore::supports($usersFile)) {
    $users = MapsStore::readCollection('users');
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
    if (in_array($feedMode, ['map','list'], true)) $where[] = "r.status <> 'expired_unassigned'";
    if ($feedMode === 'detail') { $where[] = 'r.id=?'; $params[] = (string)($_GET['id'] ?? ''); }
    if ($feedMode === 'mine' || $feedMode === 'chat') {
        $where[] = '(r.requester_id=? OR r.volunteer_id=?)'; $params[]=$viewer; $params[]=$viewer;
        if ($viewer === '') $where[] = '1=0';
        if ($feedMode === 'chat') $where[] = "r.status IN ('accepted','completed')";
        if ($feedMode === 'mine') { $where[] = "(r.status <> 'expired_unassigned' OR r.requester_id=?)"; $params[] = $viewer; }
    }
    if ($feedMode === 'map') {
        $bounds = array_map('floatval', explode(',', (string)($_GET['bbox'] ?? '')));
        if (count($bounds)!==4 || $bounds[0]<-180 || $bounds[2]>180 || $bounds[1]<-90 || $bounds[3]>90 || $bounds[0]>$bounds[2] || $bounds[1]>$bounds[3]) { http_response_code(422); echo json_encode(['success'=>false,'error'=>'Invalid bounds']); exit; }
        // Meeting coordinates are shown only to people allowed to see mission details.
        $role=(string)($_SESSION['role']??'');
        $accessValues = [];
        $access = '0';
        if ($viewer !== '') {
            $access = $role === 'admin' ? '1' : 'r.requester_id=?';
            if ($role !== 'admin') $accessValues[] = $viewer;
            if ($role === 'volunteer') {
                $access .= " OR (r.status IN ('accepted','confirmed','in_progress','completed') AND r.volunteer_id=?)";
                $accessValues[] = $viewer;
            }
        }
        $meeting="(($access) AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.outing_id')),'')<>'' AND ABS(JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.start_lat'))+0)>0 AND ABS(JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.start_lat'))+0)<=90 AND ABS(JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.start_lng'))+0)>0 AND ABS(JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.start_lng'))+0)<=180)";
        $where[] = "(CASE WHEN $meeting THEN JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.start_lng'))+0 ELSE COALESCE(NULLIF(JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.lng'))+0,0),JSON_UNQUOTE(JSON_EXTRACT(p.payload,'$.lng'))+0) END) BETWEEN ? AND ?";
        $where[] = "(CASE WHEN $meeting THEN JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.start_lat'))+0 ELSE COALESCE(NULLIF(JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.lat'))+0,0),JSON_UNQUOTE(JSON_EXTRACT(p.payload,'$.lat'))+0) END) BETWEEN ? AND ?";
        $params = array_merge($params, $accessValues, [$bounds[0],$bounds[2]],
            $accessValues, [$bounds[1],$bounds[3]]);
    }
    $from = ' FROM volunteer_requests r LEFT JOIN places p ON p.id=r.place_id';
    $filter = $where ? ' WHERE '.implode(' AND ',$where) : '';
    $timeline = $feedMode === 'mine' && ($_GET['timeline'] ?? '') === '1';
    $confirmed = "r.status IN ('accepted','confirmed')";
    $date = "LEFT(JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.date_time')),10)";
    $past = "$date REGEXP '^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$' AND $date < "
        . maps_db()->quote((new DateTimeImmutable('today', new DateTimeZone('Asia/Tbilisi')))->format('Y-m-d'));
    $bucket = $timeline
        ? "CASE WHEN $confirmed AND ($past) THEN 'past' WHEN $confirmed THEN 'accepted' ELSE r.status END"
        : 'r.status';
    $q=maps_db()->prepare('SELECT '.$bucket.' AS mission_bucket,COUNT(*) n'.$from.$filter.' GROUP BY mission_bucket');$q->execute($params);
    foreach($q->fetchAll(PDO::FETCH_ASSOC) as $c){$key=$c['mission_bucket']===IMV_MISSION_EXPIRED?'completed':$c['mission_bucket'];$feedCounts[$key]=($feedCounts[$key]??0)+(int)$c['n'];$feedTotal+=(int)$c['n'];}
    if ($feedMode==='mine' && !empty($_GET['status'])) {
        $status = (string)$_GET['status'];
        if ($status === 'completed') $where[] = "r.status IN ('completed','expired_unassigned')";
        elseif ($timeline && in_array($status, ['accepted','past'], true)) { $where[] = "$bucket=?"; $params[] = $status; }
        else { $where[] = 'r.status=?'; $params[] = $status; }
        $filter = ' WHERE '.implode(' AND ',$where);
        $feedTotal = $feedCounts[$status] ?? 0;
    }
    // A conversation is one pair, even when that pair has several missions.
    if ($feedMode==='chat') {
        $q=maps_db()->prepare('SELECT r.payload'.$from.$filter.' ORDER BY r.event_time DESC,r.id');$q->execute($params);
    } else {
        $limit=$feedMode==='map'?10000:($feedMode==='detail'?1:incremental_limit()+1);
        $order = 'r.event_time DESC,r.id'; $rowParams = $params;
        // A notification may refer to an older mission. Prioritize it within the
        // existing owner/status filter without exposing anyone else's requests.
        if ($feedMode === 'mine' && !empty($_GET['focus'])) {
            $order = '(r.id=?) DESC,'.$order; $rowParams[] = (string)$_GET['focus'];
        }
        $q = maps_db()->prepare('SELECT r.payload'.$from.$filter.' ORDER BY '.$order.' LIMIT ?');
        foreach ($rowParams as $index => $value) $q->bindValue($index + 1, $value);
        $q->bindValue(count($rowParams) + 1, $limit, PDO::PARAM_INT);
        $q->execute();
    }
    $requests=array_map(static function($row){return json_decode($row['payload'],true)?:[];},$q->fetchAll(PDO::FETCH_ASSOC));
    if ($feedMode === 'chat') {
        // The group inbox supplies started outings separately. Drop them before
        // choosing a representative for each private pair.
        $requests = array_values(array_filter($requests, static function ($request) {
            return empty($request['outing_group_chat_started']) ||
                empty($request['outing_id']) ||
                empty($request['volunteer_id']) ||
                !in_array($request['status'] ?? '', ['accepted', 'completed'], true);
        }));
    }
    if(!in_array($feedMode,['map','detail','chat'],true)&&count($requests)>incremental_limit()){$feedMore=true;array_pop($requests);}
} else { $requests = MapsStore::readCollection('missions'); }
$linkedOutingMember = false;
if ($feedMode === 'detail') {
    $selected = $requests[0] ?? null;
    $viewer = (string)($_SESSION['user_id'] ?? '');
    $role = $_SESSION['role'] ?? '';
    $allowed = $selected && $viewer !== '' && (
        ($selected['requester_id'] ?? '') === $viewer || (($selected['status'] ?? '') !== IMV_MISSION_EXPIRED && ($selected['volunteer_id'] ?? '') === $viewer) || $role === 'admin'
    );
    if (!$allowed && $viewer !== '' && !empty($selected['outing_id'])) {
        $q = maps_db()->prepare("SELECT 1 FROM outing_members WHERE plan_id=? AND user_id=? AND status='accepted'");
        $q->execute([$selected['outing_id'], $viewer]);
        $linkedOutingMember = $allowed = (bool)$q->fetchColumn();
    }
    if (!$allowed && $viewer !== '' && $role === 'volunteer' && ($selected['status'] ?? '') === 'pending') {
        $q = maps_db()->prepare("SELECT 1 FROM outing_guides og JOIN outing_members om ON om.plan_id=og.plan_id AND om.status='pending' WHERE og.request_id=? LIMIT 1");
        $q->execute([$selected['id']]);
        $allowed = !$q->fetchColumn();
    }
    if (!$allowed) {
        http_response_code(403);
        echo json_encode(['success'=>false,'error'=>'ამ მისიაზე წვდომა არ გაქვთ']);
        exit;
    }
}


$chatFile = get_data_dir() . '/chat_messages.json';
$lastMessagesMap = [];
if ($feedMode !== 'map' && MapsStore::supports($chatFile)) {
    if ($feedEnabled) {
        $ids=array_column($requests,'id');$allMessages=[];
        if($ids){$marks=implode(',',array_fill(0,count($ids),'?'));$q=maps_db()->prepare('SELECT payload FROM chat_messages WHERE request_id IN ('.$marks.') ORDER BY sent_at,id');$q->execute($ids);$allMessages=array_map(static function($r){return json_decode($r['payload'],true)?:[];},$q->fetchAll(PDO::FETCH_ASSOC));}
    } else $allMessages = MapsStore::readCollection('chat_messages');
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

$reviewsMap = [];
if ($feedMode !== 'map' && !empty($_SESSION['user_id'])) {
    $reviewsList = MapsStore::readCollection('volunteer_reviews');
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

$outingCompanions = [];
$outingIds = array_values(array_unique(array_filter(array_column($requests, 'outing_id'))));
foreach (array_chunk($outingIds, 500) as $batch) {
    $marks = implode(',', array_fill(0, count($batch), '?'));
    $query = maps_db()->prepare("SELECT plan_id,user_id,status FROM outing_members WHERE plan_id IN ($marks) AND status IN ('pending','accepted') ORDER BY updated_at,user_id");
    $query->execute($batch);
    foreach ($query->fetchAll(PDO::FETCH_ASSOC) as $member) $outingCompanions[$member['plan_id']][] = $member;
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
    $outingStops = is_array($req['outing_stops'] ?? null) ? array_values($req['outing_stops']) : [];
    $outingStopCount = !empty($req['outing_id']) ? count($outingStops) : 0;
    $isTour = imv_mission_is_tour($outingStops);
    if ($outingStopCount === 1) {
        $stop = $outingStops[0];
        $venue = $placesMap[(string)($stop['place_id'] ?? $req['place_id'] ?? '')] ?? [];
        $placeTitle = $venue['titleGE'] ?? $venue['titleEN'] ?? $venue['title'] ?? $placeTitle;
    }
    $placeTitle = imv_mission_display_title($req, $placeTitle);
    $placeTitleEn = $outingStopCount <= 1
        ? trim((string)($placesMap[(string)($outingStops[0]['place_id'] ?? $req['place_id'] ?? '')]['titleEN'] ?? ''))
        : '';
    if ($isTour && $placeTitleEn !== '') $placeTitleEn = 'Tour · '.$placeTitleEn;
    $viewerId = $_SESSION['user_id'] ?? null;
    $viewerRole = $_SESSION['role'] ?? '';
    $isOwner = $viewerId !== null && ($req['requester_id'] ?? '') === $viewerId;
    $expiredUnassigned = ($req['status'] ?? '') === IMV_MISSION_EXPIRED;
    if ($expiredUnassigned) {
        if (!$isOwner && !$linkedOutingMember && $viewerRole !== 'admin') continue;
        unset($req['volunteer_id'], $req['volunteer_name'], $req['volunteer_phone']);
    }
    $isAssignedVolunteer = $viewerId !== null && ($req['volunteer_id'] ?? '') === $viewerId;
    if (!$feedEnabled && !$isOwner && $viewerRole !== 'admin' && ($req['status'] ?? '') === 'pending') {
        $members = $outingCompanions[$req['outing_id'] ?? ''] ?? [];
        if (in_array('pending', array_column($members, 'status'), true)) continue;
    }
    $isConfirmedVolunteer = $viewerRole === 'volunteer' && $isAssignedVolunteer &&
        in_array($req['status'] ?? '', ['accepted', 'confirmed', 'in_progress', 'completed'], true);
    $canSeeRequestDetails = $isOwner || $linkedOutingMember || ($viewerId !== null && $viewerRole === 'admin') || $isConfirmedVolunteer;
    $canSeeOutingStops = $canSeeRequestDetails || ($viewerRole === 'volunteer' && (
        ($req['status'] ?? '') === 'pending' || ($isAssignedVolunteer && ($req['status'] ?? '') === 'offered')
    ));
    $canSeeChat = $viewerId !== null && ($viewerRole === 'admin' || (
        ($isOwner || $isAssignedVolunteer) && in_array($req['status'] ?? '', ['accepted', 'confirmed', 'completed'], true)
    ));
    $companions = $canSeeOutingStops ? ($outingCompanions[$req['outing_id'] ?? ''] ?? []) : [];
    $companionNames = [];
    foreach ($companions as $member) {
        if (!$canSeeRequestDetails || (!$isOwner && $member['status'] !== 'accepted')) continue;
        $name = trim((string)($publicRequesterIdentityMap[$member['user_id']]['name'] ?? ''));
        if ($name !== '') $companionNames[] = $name;
    }
    if($canSeeRequestDetails&&!empty($req['outing_id'])){
        $meetingLat=(float)($req['start_lat']??0);$meetingLng=(float)($req['start_lng']??0);
        if($meetingLat!=0&&$meetingLng!=0&&abs($meetingLat)<=90&&abs($meetingLng)<=180){$reqLat=$meetingLat;$reqLng=$meetingLng;}
    }
    $outingNote='';
    if($feedMode==='detail'&&$canSeeRequestDetails&&!empty($req['outing_id'])){
        $noteQuery=maps_db()->prepare('SELECT payload FROM outing_logistics WHERE plan_id=?');$noteQuery->execute([(string)$req['outing_id']]);
        $logistics=json_decode((string)$noteQuery->fetchColumn(),true)?:[];$outingNote=(string)($logistics['guide_note']??'');
    }
    $publicRequesterIdentity = $publicRequesterIdentityMap[$req['requester_id'] ?? ''] ?? null;
    $canSeeRequesterIdentity = $canSeeRequestDetails || ($publicRequesterIdentity !== null && $viewerRole === 'volunteer' && (
        ($req['status'] ?? '') === 'pending' || ($isAssignedVolunteer && ($req['status'] ?? '') === 'offered')
    ));

    $meetingPoint = $req['meeting_point'] ?? ($req['pickup_address'] ?? '');
    $publicArea = 'საქართველო';
    foreach (['ბათუმ' => 'ბათუმი', 'ქუთაის' => 'ქუთაისი', 'რუსთავ' => 'რუსთავი', 'თელავ' => 'თელავი', 'გორი' => 'გორი', 'ზუგდიდ' => 'ზუგდიდი', 'ფოთ' => 'ფოთი', 'თბილის' => 'თბილისი', 'batumi' => 'Batumi', 'kutaisi' => 'Kutaisi', 'rustavi' => 'Rustavi', 'telavi' => 'Telavi', 'zugdidi' => 'Zugdidi', 'poti' => 'Poti', 'tbilisi' => 'Tbilisi'] as $cityPart => $cityName) {
        if (stripos($meetingPoint, $cityPart) !== false) {
            $publicArea = $cityName;
            break;
        }
    }
    // Only recognize complete, predefined public landmark labels in the public feed.
    $publicLandmarks = [
        'rustaveli' => 'Rustaveli',
        'რუსთაველი' => 'რუსთაველი',
        'tbilisi central' => 'Tbilisi Central',
        'თბილისი ცენტრალი' => 'თბილისი ცენტრალი',
    ];
    $publicArea = $publicLandmarks[mb_strtolower(trim($meetingPoint), 'UTF-8')] ?? $publicArea;
    $publicDate = preg_match('/\d{4}-\d{1,2}-\d{1,2}/', (string)($req['date_time'] ?? ''), $dateMatch) ? $dateMatch[0] : '';

    // Determine whether to reveal the PWD requester's phone number
    $sharesPhone = ($req['contact_method'] ?? 'call') !== 'chat';
    $showPhone = false;
    if (isset($_SESSION['user_id'])) {
        if ((isset($req['requester_id']) && $req['requester_id'] === $_SESSION['user_id']) || $_SESSION['role'] === 'admin') {
            $showPhone = true; // Owner or admin sees phone
        } elseif ($sharesPhone && $req['status'] === 'accepted' && isset($req['volunteer_id']) && $req['volunteer_id'] === $_SESSION['user_id']) {
            $showPhone = true; // Accepted volunteer sees phone
        }
    }
    
    $phone = $showPhone ? ($req['user_phone'] ?? '') : '';
    $viewerId = (string)($_SESSION['user_id'] ?? '');
    $showVolunteerPhone = $viewerId !== '' && (
        ($_SESSION['role'] ?? '') === 'admin' ||
        (string)($req['volunteer_id'] ?? '') === $viewerId ||
        ($sharesPhone && (string)($req['requester_id'] ?? '') === $viewerId &&
            in_array($req['status'] ?? '', ['accepted', 'completed'], true))
    );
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
    // The public review is anonymous; the mission must not link it to its author.
    $canSeeOwnRating = $isOwner || ($viewerId !== '' && $viewerRole === 'admin');
    $reqRating = $canSeeOwnRating ? max(0, min(5, (int)($req['rating'] ?? ($reviewsMap[$reqId]['rating'] ?? 0)))) : 0;
    $reqComment = $canSeeOwnRating ? ($req['review_comment'] ?? ($reviewsMap[$reqId]['comment'] ?? '')) : '';

    $sanitized[] = [
        "id" => $req['id'],
        "request_code" => $req['request_code'] ?? '',
        "mission_url" => '/?mission='.rawurlencode($req['id']),
        "requester_id" => $canSeeRequesterIdentity ? ($req['requester_id'] ?? '') : '',
        "requester_profile_public" => $canSeeRequesterIdentity && $publicRequesterIdentity !== null,
        "place_id" => $req['place_id'],
        "place_title" => $placeTitle,
        "place_title_en" => $placeTitleEn,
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
        "outing_stops" => $canSeeOutingStops ? array_values(array_map(static function($stop) use ($canSeeRequestDetails){return ['place_id'=>(int)($stop['place_id']??0)]+($canSeeRequestDetails&&isset($stop['minutes'])?['minutes'=>max(0,min(1440,(int)$stop['minutes']))]:[]);},array_filter((array)($req['outing_stops']??[]),'is_array'))) : [],
        "is_outing" => !empty($req["outing_id"]),
        "with_friends" => $companions !== [],
        "companion_names" => $companionNames,
        "is_tour" => $isTour,
        "outing_id" => $canSeeRequestDetails ? ($req["outing_id"] ?? "") : "",
        "outing_note" => $outingNote,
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
        "status" => $expiredUnassigned ? 'completed' : $req['status'],
        "completion_reason" => $expiredUnassigned ? 'no_volunteer' : null,
        "timestamp" => $req['timestamp'],
        "lat" => $reqLat,
        "lng" => $reqLng,
        "start_lat" => $canSeeRequestDetails ? ($req['start_lat'] ?? 0) : 0,
        "start_lng" => $canSeeRequestDetails ? ($req['start_lng'] ?? 0) : 0,
        "volunteer_id" => ($canSeeRequestDetails || $isAssignedVolunteer) ? ($req['volunteer_id'] ?? '') : '',
        "volunteer_name" => $canSeeRequestDetails ? ($req['volunteer_name'] ?? '') : '',
        "volunteer_phone" => $showVolunteerPhone ? ($req['volunteer_phone'] ?? '') : '',
        "user_last_active" => $canSeeRequestDetails ? ($userActiveMap[$req['requester_id'] ?? ''] ?? 0) : 0,
        "volunteer_last_active" => $canSeeRequestDetails ? ($userActiveMap[$req['volunteer_id'] ?? ''] ?? 0) : 0,
        "last_message" => $canSeeChat && isset($lastMessagesMap[$req['id']]) ? imv_chat_message_attachment($lastMessagesMap[$req['id']]) : null,
        "last_read_message_id" => $canSeeChat ? ($chatReadMap[$req['id']] ?? '') : '',
        "user_avatar" => $canSeeRequesterIdentity ? (($publicRequesterIdentity['avatar'] ?? '') ?: ((!empty($req['requester_id']) && !empty($userAvatarMap[$req['requester_id']])) ? $userAvatarMap[$req['requester_id']] : ((!empty($req['user_name']) && !empty($userAvatarMap[$req['user_name']])) ? $userAvatarMap[$req['user_name']] : ($req['user_avatar'] ?? '')))) : '',
        "volunteer_avatar" => $canSeeRequestDetails ? ((!empty($req['volunteer_id']) && !empty($userAvatarMap[$req['volunteer_id']])) ? $userAvatarMap[$req['volunteer_id']] : ((!empty($req['volunteer_name']) && !empty($userAvatarMap[$req['volunteer_name']])) ? $userAvatarMap[$req['volunteer_name']] : ($req['volunteer_avatar'] ?? ''))) : '',
        "volunteer_confirmed_complete" => $canSeeRequestDetails && !empty($req['volunteer_confirmed_complete']),
        "volunteer_confirmed_meeting" => $canSeeRequestDetails && !empty($req['volunteer_confirmed_meeting']),
        "requester_confirmed_meeting" => $canSeeRequestDetails && !empty($req['requester_confirmed_meeting']),
        "requester_confirmed_complete" => $canSeeRequestDetails && !empty($req['requester_confirmed_complete']),
        "rating" => $reqRating,
        "review_comment" => $reqComment
    ];
}

if ($feedEnabled) {
    if ($feedMode === 'map') $sanitized = array_map(static function($r){return array_intersect_key($r,array_flip(['id','lat','lng','status','volunteer_id','place_title','is_outing','is_tour','outing_stop_count','with_friends','companion_names']))+['_compact'=>true];},$sanitized);
    if ($feedMode === 'detail') { echo json_encode(['success'=>true,'request'=>$sanitized[0]??null],JSON_UNESCAPED_UNICODE);exit; }
    if ($feedMode === 'chat' && !empty($_SESSION['user_id'])) {
        require_once __DIR__.'/companion-chat-helper.php';$viewer=(string)$_SESSION['user_id'];$known=array_column($users,null,'id');
        $q=maps_db()->prepare("SELECT user_a,user_b FROM community_profile_friends WHERE (user_a=? OR user_b=?) AND status='accepted' AND blocked_a=0 AND blocked_b=0");$q->execute([$viewer,$viewer]);
        $last=maps_db()->prepare('SELECT payload FROM chat_messages WHERE request_id=? ORDER BY sent_at DESC,id DESC LIMIT 1');
        foreach($q->fetchAll(PDO::FETCH_ASSOC) as $pair){$other=(string)($pair['user_a']===$viewer?$pair['user_b']:$pair['user_a']);$u=$known[$other]??null;if(!$u)continue;$id=companion_chat_pair_id($viewer,$other);$last->execute([$id]);$payload=$last->fetchColumn();if(!$payload)continue;$message=imv_chat_message_attachment(json_decode($payload,true)??[]);$sanitized[]=['id'=>'friend:'.$other,'requester_id'=>$viewer,'volunteer_id'=>$other,'status'=>'accepted','user_name'=>$known[$viewer]['full_name']??'','volunteer_name'=>$u['full_name']??'','volunteer_avatar'=>$u['avatar']??'','volunteer_last_active'=>$u['last_active']??0,'place_title'=>'','last_message'=>$message,'last_read_message_id'=>$chatReadMap[$id]??'','timestamp'=>$message['timestamp']??0,'chat_hidden'=>false];}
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
