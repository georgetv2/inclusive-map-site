<?php
// Profile activity is stored separately from account and authentication data.
function profile_social_schema(PDO $db): void {
    $db->exec("CREATE TABLE IF NOT EXISTS community_profile_data (user_id VARCHAR(128) PRIMARY KEY, payload LONGTEXT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS community_profile_friends (
        user_a VARCHAR(128) NOT NULL, user_b VARCHAR(128) NOT NULL, requester_id VARCHAR(128) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending', blocked_a TINYINT NOT NULL DEFAULT 0, blocked_b TINYINT NOT NULL DEFAULT 0,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY(user_a,user_b), INDEX idx_friend_b(user_b)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}
function profile_social_default(): array {
    return ['visits' => [], 'collections' => [], 'visibility' => ['visits' => true, 'reviews' => true, 'friends' => true]];
}
function profile_social_state(PDO $db, string $id): array {
    $q = $db->prepare('SELECT payload FROM community_profile_data WHERE user_id = ?'); $q->execute([$id]);
    $state = json_decode((string)($q->fetchColumn() ?: '{}'), true) ?: [];
    $state = array_replace(profile_social_default(), $state);
    // Friends and visits are public programme activity; retain collection-level privacy.
    $state['visibility'] = profile_social_default()['visibility'];
    return $state;
}
function profile_social_error(string $message, int $status = 422): void {
    http_response_code($status); echo json_encode(['success' => false, 'error' => $message]); exit;
}
function profile_social_read_activity(): array {
    $origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin !== '' && strtolower((string)parse_url($origin, PHP_URL_HOST)) !== strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0])) profile_social_error('Forbidden origin', 403);
    maps_security_enforce_json_budget('profile-activity-write', 30, 1200, (string)$_SESSION['user_id']);
    $input = maps_security_read_web_json(65536);
    if (!is_string($input['csrf'] ?? null) || empty($_SESSION['profile_social_csrf']) || !hash_equals($_SESSION['profile_social_csrf'], $input['csrf'])) {
        profile_social_error('Please refresh and try again', 403);
    }
    return $input;
}
function profile_social_post(PDO $db, array $users, ?array $input = null): void {
    $actor = (string)($_SESSION['user_id'] ?? '');
    if ($actor === '') profile_social_error('Authentication required', 401);
    $known = array_column($users, null, 'id');
    if (!isset($known[$actor])) profile_social_error('Authentication required', 401);
    $input ??= profile_social_read_activity();
    profile_social_schema($db);
    require_once __DIR__.'/notification-center-helper.php';imv_notice_schema($db);
    $action = $input['action'] ?? '';
    if (in_array($action, ['friend_request','friend_accept','friend_decline','friend_remove','friend_block','friend_unblock'], true)) {
        $target = $input['target'] ?? null;
        if (!is_string($target) || strlen($target) > 128 || $target === $actor || !isset($known[$target])) profile_social_error('Invalid member');
        $pair = [$actor, $target]; sort($pair, SORT_STRING); [$a, $b] = $pair;
        $db->beginTransaction();
        try {
            $insert = $db->prepare("INSERT IGNORE INTO community_profile_friends(user_a,user_b,requester_id,status) VALUES(?,?,?,'none')"); $insert->execute([$a,$b,$actor]);
            $q = $db->prepare('SELECT * FROM community_profile_friends WHERE user_a=? AND user_b=? FOR UPDATE'); $q->execute([$a,$b]); $row = $q->fetch();
            $blocked = $row['blocked_a'] || $row['blocked_b'];
            $status = $row['status']; $requester = $row['requester_id'];
            $previousFriendStatus=$status;
            $ba = (int)$row['blocked_a']; $bb = (int)$row['blocked_b'];
            if ($action === 'friend_request') {
                if ($blocked) throw new RuntimeException('Member unavailable');
                if ($status === 'none') { $status = 'pending'; $requester = $actor; }
            } elseif ($action === 'friend_accept') {
                if ($blocked || $status !== 'pending' || $requester === $actor) throw new RuntimeException('Request unavailable');
                $status = 'accepted';
            } elseif ($action === 'friend_decline' || $action === 'friend_remove') {
                $status = 'none';
            } elseif ($action === 'friend_block') {
                if ($actor === $a) $ba = 1; else $bb = 1;
                $status = 'none';
            } elseif ($action === 'friend_unblock') {
                if ($actor === $a) $ba = 0; else $bb = 0;
            }
            $q = $db->prepare('UPDATE community_profile_friends SET status=?,requester_id=?,blocked_a=?,blocked_b=? WHERE user_a=? AND user_b=?'); $q->execute([$status,$requester,$ba,$bb,$a,$b]);
            $db->commit();
            if($previousFriendStatus!==$status&&in_array($action,['friend_request','friend_accept','friend_decline','friend_remove'],true)){
                $titles=['friend_request'=>'მეგობრობის მოთხოვნა','friend_accept'=>'მეგობრობის მოთხოვნა დადასტურდა','friend_decline'=>'მეგობრობის მოთხოვნაზე უარი','friend_remove'=>'მეგობრობის სტატუსი შეიცვალა'];
                imv_notice_add($db,$target,$action,$titles[$action],($known[$actor]['full_name']??'მომხმარებელი'),'profile',$actor);
            }
        } catch (Throwable $e) { if ($db->inTransaction()) $db->rollBack(); profile_social_error('Request unavailable', 409); }
    } else {
        $allowed = ['visit_add','visit_remove','visibility','collection_save','collection_remove'];
        if (!in_array($action, $allowed, true)) profile_social_error('Unknown action');
        $db->beginTransaction();
        try {
            $q = $db->prepare('INSERT IGNORE INTO community_profile_data(user_id,payload) VALUES(?,?)'); $q->execute([$actor,json_encode(profile_social_default())]);
            $q = $db->prepare('SELECT payload FROM community_profile_data WHERE user_id=? FOR UPDATE'); $q->execute([$actor]);
            $state = array_replace(profile_social_default(), json_decode($q->fetchColumn(), true) ?: []);
            if ($action === 'visibility') {
                $key = $input['section'] ?? '';
                if (!is_string($key) || !array_key_exists($key, $state['visibility']) || !is_bool($input['public'] ?? null)) throw new DomainException('Invalid visibility');
                // Older app versions may still send this preference; public activity cannot be hidden.
                $state['visibility'] = profile_social_default()['visibility'];
            } elseif ($action === 'visit_add' || $action === 'visit_remove') {
                $id = profile_social_place_id($input['place_id'] ?? null);
                if (!$id) throw new DomainException('Invalid place');
                if ($action === 'visit_add') {
                    $q = $db->prepare('SELECT id FROM places WHERE id=? AND active=1'); $q->execute([(string)$id]);
                    if (!$q->fetchColumn()) throw new DomainException('Unknown place');
                    if (count($state['visits']) >= 500 && !isset($state['visits'][(string)$id])) throw new DomainException('Visit limit reached');
                    $state['visits'][(string)$id] = date('Y-m-d');
                } else unset($state['visits'][(string)$id]);
            } else {
                $id = $input['collection_id'] ?? '';
                if (!is_string($id) || strlen($id) > 128 || ($action === 'collection_remove' && $id === '')) throw new DomainException('Invalid collection');
                if ($action === 'collection_remove') unset($state['collections'][$id]);
                else {
                    $title = is_string($input['title'] ?? null) ? trim($input['title']) : '';
                    if ($title === '' || strlen($title) > 280 || !is_bool($input['public'] ?? null)) throw new DomainException('Invalid collection');
                    $ids = $input['place_ids'] ?? [];
                    if (!is_array($ids) || count($ids) > 50) throw new DomainException('Maximum 50 places');
                    $ids = array_map('profile_social_place_id', $ids);
                    if (in_array(false, $ids, true)) throw new DomainException('Invalid place');
                    $ids = array_values(array_unique($ids));
                    if ($ids) {
                        $marks = implode(',', array_fill(0,count($ids),'?')); $q = $db->prepare("SELECT id FROM places WHERE active=1 AND id IN ($marks)"); $q->execute($ids);
                        if (count($q->fetchAll()) !== count($ids)) throw new DomainException('Unknown place');
                    }
                    if ($id === '') { if (count($state['collections']) >= 20) throw new DomainException('Collection limit reached'); $id = bin2hex(random_bytes(8)); }
                    elseif (!isset($state['collections'][$id])) throw new DomainException('Collection unavailable');
                    $state['collections'][$id] = ['id'=>$id,'title'=>$title,'public'=>$input['public'],'place_ids'=>$ids];
                }
            }
            $q = $db->prepare('UPDATE community_profile_data SET payload=? WHERE user_id=?'); $q->execute([json_encode($state,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$actor]);
            $db->commit();
        } catch (DomainException $error) {
            if ($db->inTransaction()) $db->rollBack();
            profile_social_error($error->getMessage());
        } catch (Throwable $error) {
            if ($db->inTransaction()) $db->rollBack();
            error_log('Profile activity save: ' . $error->getMessage());
            profile_social_error('Could not save', 503);
        }
    }
    echo json_encode(['success'=>true]); exit;
}
function profile_social_place_id($value): int|false {
    if (!is_string($value) && !is_int($value)) return false;
    return filter_var($value, FILTER_VALIDATE_INT, ['options'=>['min_range'=>1]]);
}
function profile_social_places(PDO $db, array $ids): array {
    $ids = array_values(array_unique(array_map('intval',$ids))); if (!$ids) return [];
    $marks = implode(',',array_fill(0,count($ids),'?'));
    $q = $db->prepare("SELECT id,payload FROM places WHERE active=1 AND id IN ($marks)"); $q->execute($ids); $result=[];
    foreach ($q->fetchAll() as $row) {
        $p=json_decode($row['payload'],true) ?: [];
        $result[(string)$row['id']]=['id'=>(int)$row['id'],'titleGE'=>$p['titleGE']??'','titleEN'=>$p['titleEN']??'','addressGE'=>$p['addressGE']??'','addressEN'=>$p['addressEN']??'','photo'=>$p['venuePhotoUrl']??$p['photo']??$p['image']??''];
    }
    // Prefer the same approved venue evidence used by the place gallery.
    require_once __DIR__.'/place-photo-storage.php';
    $q=$db->prepare("SELECT place_id,payload FROM place_photos WHERE status='approved' AND place_id IN ($marks)");$q->execute($ids);$evidence=[];
    foreach($q as $row){$record=json_decode($row['payload'],true);if(!is_array($record))continue;$evidence[(string)$row['place_id']][]=$record;}
    foreach($result as $id=>&$place){$records=$evidence[(string)$id]??[];usort($records,static fn($a,$b)=>(!empty($b['is_cover'])<=>!empty($a['is_cover']))?:((($b['category']??'')==='place')<=>(($a['category']??'')==='place')));$candidates=[];foreach(array_slice($records,0,4)as $record){$public=place_photo_public_record($record);$candidates[]=$public['thumb'];$candidates[]=$public['full'];}if($place['photo']!=='')$candidates[]=$place['photo'];$place['photoFallbacks']=array_values(array_unique($candidates));$place['photo']=$place['photoFallbacks'][0]??'';}unset($place);
    return $result;
}
function profile_social_snapshot(PDO $db, string $owner, string $viewer, array $users): array {
    profile_social_schema($db); $own=$owner===$viewer; $state=profile_social_state($db,$owner); $known=array_column($users,null,'id');
    $visits=($own || !empty($state['visibility']['visits'])) ? $state['visits'] : [];
    $collections=array_values(array_filter($state['collections'],function($c)use($own){return $own || !empty($c['public']);}));
    $reviews=[]; $photos=[];
    if ($own || !empty($state['visibility']['reviews'])) {
        $jsonPath='$.' . json_encode($owner);
        $q=$db->prepare('SELECT place_id,JSON_EXTRACT(payload,?) AS review FROM place_reviews WHERE JSON_EXTRACT(payload,?) IS NOT NULL'); $q->execute([$jsonPath,$jsonPath]);
        foreach($q->fetchAll() as $r) $reviews[]=['place_id'=>(int)$r['place_id'],'choices'=>json_decode($r['review'],true) ?: []];
        require_once __DIR__ . '/place-photo-storage.php';
        $q=$db->prepare("SELECT payload FROM place_photos WHERE JSON_UNQUOTE(JSON_EXTRACT(payload,'$.user_id'))=? AND JSON_UNQUOTE(JSON_EXTRACT(payload,'$.status'))='approved' LIMIT 30"); $q->execute([$owner]);
        foreach($q->fetchAll() as $row) { $record=json_decode($row['payload'],true); if(is_array($record))$photos[]=place_photo_public_record($record); }
    }
    $ids=array_keys($visits); foreach($collections as $c) $ids=array_merge($ids,$c['place_ids']); foreach($reviews as $r)$ids[]=$r['place_id'];
    $places=profile_social_places($db,$ids);
    $friends=[]; $requests=[]; $blocked=[]; $relation='none';
    $q=$db->prepare('SELECT * FROM community_profile_friends WHERE user_a=? OR user_b=?'); $q->execute([$owner,$owner]);
    foreach($q->fetchAll() as $r) {
        $other=$r['user_a']===$owner?$r['user_b']:$r['user_a']; $u=$known[$other]??null; if(!$u)continue;
        $public=true;
        $code=($u['role']??'')==='volunteer'?'v/':'u/'; $code.=!empty($u['user_code'])?$u['user_code']:$u['id'];
        $person=['id'=>$other,'name'=>$u['full_name']??'','avatar'=>!empty($u['avatar'])?$u['avatar']:'/images/default-avatar.svg','code'=>$code,'is_public'=>$public];
        $myBlock=$r['user_a']===$owner?(bool)$r['blocked_a']:(bool)$r['blocked_b'];
        if($other===$viewer) $relation=($r['blocked_a']||$r['blocked_b'])?'blocked':($r['status']==='pending'?($r['requester_id']===$viewer?'outgoing':'incoming'):$r['status']);
        if($r['blocked_a']||$r['blocked_b']) { if($own&&$myBlock)$blocked[]=$person; continue; }
        if($r['status']==='accepted'&&($own||(!empty($state['visibility']['friends'])&&$public)))$friends[]=$person;
        if($own&&$r['status']==='pending') { $person['direction']=$r['requester_id']===$owner?'outgoing':'incoming'; $requests[]=$person; }
    }
    return ['visits'=>$visits,'collections'=>$collections,'place_reviews'=>$reviews,'photos'=>$photos,'places'=>$places,'friends'=>$friends,'requests'=>$requests,'blocked'=>$blocked,'relationship'=>$relation,'visibility'=>$own?$state['visibility']:null];
}
