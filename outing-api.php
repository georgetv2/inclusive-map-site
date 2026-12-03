<?php
declare(strict_types=1);
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/app/Data/MapsStore.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function outing_reply(array $data, int $status = 200): void { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function outing_text($value, ?int $limit = null): string {
    if (!is_string($value)) outing_reply(['ok'=>false,'error'=>'ტექსტის ფორმატი არასწორია.'],422);
    return mb_substr(trim(preg_replace('/[\x00-\x1f\x7f]/u', ' ', $value) ?? ''), 0, $limit, 'UTF-8');
}
function outing_integer($value): ?int {
    if (!is_int($value) && !is_string($value)) return null;
    $number = filter_var($value, FILTER_VALIDATE_INT);
    return $number === false ? null : $number;
}
if (($quota = maps_security_public_budget('outing-api', 90, 1800))) {
    outing_reply(['ok'=>false,'error'=>$quota === 429 ? 'rate_limited' : 'unavailable'], $quota);
}
try {
    $db = MapsDatabaseConnection::get();
    require_once __DIR__.'/notification-center-helper.php';imv_notice_schema($db);
    // Persistent, private plans need their own small table; no existing records are changed.
    $db->exec("CREATE TABLE IF NOT EXISTS outing_plans (
        id VARCHAR(32) PRIMARY KEY, owner_id VARCHAR(128) NOT NULL,
        title VARCHAR(140) NOT NULL, notes TEXT NOT NULL, visit_date VARCHAR(10) NOT NULL DEFAULT '',
        needs_json TEXT NOT NULL, stops_json TEXT NOT NULL, is_template TINYINT NOT NULL DEFAULT 0,
        published TINYINT NOT NULL DEFAULT 0, share_token VARCHAR(48) NULL UNIQUE,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_owner(owner_id), INDEX idx_template(is_template,published)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    require_once __DIR__.'/outing-support.php';outing_group_schema($db);require_once __DIR__.'/profile-social.php';profile_social_schema($db);
    $user = (string)($_SESSION['user_id'] ?? '');
    $admin = !empty($_SESSION['logged_in']);
    if (empty($_SESSION['outing_csrf'])) $_SESSION['outing_csrf'] = bin2hex(random_bytes(24));
    $csrf = (string)$_SESSION['outing_csrf'];
    $method = $_SERVER['REQUEST_METHOD'];
    if ($method === 'POST') {
        $input = maps_security_read_web_json(65536, 'ok');
        if (!is_string($input['csrf'] ?? null) || !hash_equals($csrf, $input['csrf'])) outing_reply(['ok'=>false,'error'=>'განაახლე გვერდი და სცადე ხელახლა.'],403);
        if (!$admin && $user === '') outing_reply(['ok'=>false,'code'=>'login','error'=>'გეგმის შესანახად გაიარე ავტორიზაცია.'],401);
        $action = $input['action'] ?? 'save';
        $id = $input['id'] ?? '';
        if (!in_array($action, ['save','respond','guide','guide_cancel','delete','share'], true)
            || !is_string($id) || ($id === '' ? $action !== 'save' : !preg_match('/\A[a-f0-9]{32}\z/', $id))) {
            outing_reply(['ok'=>false,'error'=>'გეგმის კოდი ან ქმედება არასწორია.'],422);
        }
    } elseif ($method === 'GET') {
        $lookup = $_GET['share'] ?? $_GET['id'] ?? null;
        if ($lookup !== null && (!is_string($lookup) || !preg_match(isset($_GET['share']) ? '/\A[a-f0-9]{48}\z/' : '/\A[a-f0-9]{32}\z/', $lookup))) {
            outing_reply(['ok'=>false,'error'=>'გეგმა ვერ მოიძებნა.'],404);
        }
    } else {
        header('Allow: GET, POST');
        outing_reply(['ok'=>false,'error'=>'მეთოდი მიუწვდომელია.'],405);
    }
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['account'])) outing_reply(['ok'=>true,'signed_in'=>$user !== '' || $admin]);
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['inbox'])) {$q=$db->prepare("SELECT COUNT(*) FROM outing_members WHERE user_id=? AND status='pending'");$q->execute([$user?:'__guest__']);outing_reply(['ok'=>true,'count'=>(int)$q->fetchColumn()]);}
    $rows = MapsStore::read(__DIR__ . '/osm_places.json');
    require_once __DIR__.'/tourism-support.php';
    $tourismByMainId=[];
    foreach(imv_tourism_main_links() as $tourismId=>$mainPlace)$tourismByMainId[(string)$mainPlace['id']]=$tourismId;
    foreach($rows as &$row)if(isset($tourismByMainId[(string)$row['id']]))$row['tourism_id']=$tourismByMainId[(string)$row['id']];
    unset($row);
    $tourismExistingIds = array_column($rows,null,'id');
    foreach (imv_tourism_outing_places() as $touristPlace) {
        if (isset($tourismExistingIds[$touristPlace['id']])) {
            $existingPlace=$tourismExistingIds[$touristPlace['id']];
            if (($existingPlace['category']??'')==='tourism'&&($existingPlace['tourism_id']??'')===$touristPlace['tourism_id']) continue;
            throw new RuntimeException('Place identifier collision');
        }
        $rows[] = $touristPlace;
    }
    $fields = array_flip(['id','titleGE','titleEN','category','city','addressGE','addressEN','features','verified','venuePhotoUrl','lat','lng','accessibilityCheckedAt','tourism_id','main_place_id']);
    $catalog = []; $ids = [];
    foreach ($rows as $row) { $catalog[] = array_intersect_key($row, $fields); $ids[(string)$row['id']] = true; }
    $pack = static function(array $row) use($db,$user,$admin):array{return outing_group_read($db,$row,$user,$admin,isset($_GET['share'])||(!$admin&&!empty($row['is_template'])));};
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (isset($_GET['catalog'])) {$p=$user!==''?outing_person($db,$user):[];outing_reply(['ok'=>true,'places'=>$catalog,'csrf'=>$csrf,'signed_in'=>$user !== '', 'admin'=>$admin,'profile'=>array_intersect_key($p,array_flip(['role','uses_wheelchair','disability_category']))]);}
        if(isset($_GET['contacts'])){
            if($user===''&&!$admin)outing_reply(['ok'=>false,'error'=>'ავტორიზაცია აუცილებელია.'],401);
            $term=outing_text($_GET['q']??'',80);$like='%'.str_replace(['!','%','_'],['!!','!%','!_'],$term).'%';
            if(mb_strlen($term)>=2){$q=$db->prepare("SELECT id,payload FROM users WHERE role='requester' AND (username LIKE ? ESCAPE '!' OR JSON_UNQUOTE(JSON_EXTRACT(payload,'$.full_name')) LIKE ? ESCAPE '!') AND id<>? ORDER BY username LIMIT 60");$q->execute([$like,$like,$user]);}
            else{$q=$db->prepare("SELECT u.id,u.payload FROM users u JOIN community_profile_friends f ON (f.user_a COLLATE utf8mb4_unicode_ci=u.id OR f.user_b COLLATE utf8mb4_unicode_ci=u.id) WHERE u.role='requester' AND (f.user_a=? OR f.user_b=?) AND u.id<>? AND f.status='accepted' AND f.blocked_a=0 AND f.blocked_b=0 LIMIT 60");$q->execute([$user,$user,$user]);}
            $contacts=$q->fetchAll();$friendQuery=$db->prepare("SELECT user_a,user_b FROM community_profile_friends WHERE (user_a=? OR user_b=?) AND status='accepted' AND blocked_a=0 AND blocked_b=0");$friendQuery->execute([$user,$user]);$friendIds=[];foreach($friendQuery->fetchAll() as $friend)$friendIds[(string)($friend['user_a']===$user?$friend['user_b']:$friend['user_a'])]=true;
            $people=[];foreach($contacts as $r){if(!outing_invitable($db,$user,$r['id'],$admin))continue;$p=json_decode($r['payload'],true)?:[];$people[]=['id'=>$r['id'],'name'=>$p['full_name']??$p['username']??'მომხმარებელი','is_friend'=>isset($friendIds[(string)$r['id']])];}outing_reply(['ok'=>true,'people'=>$people,'csrf'=>$csrf]);
        }
        if (isset($_GET['id']) || isset($_GET['share'])) {
            $q=$db->prepare(isset($_GET['share']) ? 'SELECT * FROM outing_plans WHERE share_token=?' : 'SELECT * FROM outing_plans WHERE id=?');
            $q->execute([$lookup]);
            $row=$q->fetch();
            $member=$row&&!outing_blocked($db,$row['owner_id'],$user)?outing_member($db,$row['id'],$user):'';$guide=$row?outing_guide($db,$row['id']):[];$assigned=$user!==''&&($guide['volunteer_id']??'')===$user&&in_array($guide['status']??'',['offered','accepted','completed'],true);
            if (!$row || (!isset($_GET['share']) && !$admin && $row['owner_id'] !== $user && !($row['is_template'] && $row['published']) && !in_array($member,['pending','accepted'],true) && !$assigned)) outing_reply(['ok'=>false,'error'=>'გეგმა ვერ მოიძებნა.'],404);
            // Shared links expose the itinerary only, never profile details or access controls.
            $plan=$pack($row); if(isset($_GET['share'])) unset($plan['share_token']);
            outing_reply(['ok'=>true,'plan'=>$plan,'csrf'=>$csrf]);
        }
        $mode=$_GET['mode']??'templates';
        if (!is_string($mode)) outing_reply(['ok'=>false,'error'=>'მოთხოვნის ფორმატი არასწორია.'],422);
        if($mode==='invitations'){ $q=$db->prepare("SELECT p.* FROM outing_plans p JOIN outing_members m ON m.plan_id COLLATE utf8mb4_unicode_ci=p.id WHERE m.user_id=? AND m.status IN ('pending','accepted') ORDER BY m.updated_at DESC LIMIT 100");$q->execute([$user?:'__guest__']);outing_reply(['ok'=>true,'plans'=>array_map($pack,array_values(array_filter($q->fetchAll(),static function($p)use($db,$user){return !outing_blocked($db,$p['owner_id'],$user);}))), 'csrf'=>$csrf]); }
        if ($mode==='admin') { if(!$admin) outing_reply(['ok'=>false,'error'=>'წვდომა შეზღუდულია.'],403); $q=$db->query('SELECT * FROM outing_plans ORDER BY updated_at DESC LIMIT 500'); }
        elseif ($mode==='mine') { $q=$db->prepare('SELECT * FROM outing_plans WHERE owner_id=? AND is_template=0 ORDER BY updated_at DESC LIMIT 100'); $q->execute([$user ?: '__guest__']); }
        else { $q=$db->query('SELECT * FROM outing_plans WHERE is_template=1 AND published=1 ORDER BY updated_at DESC LIMIT 100'); }
        outing_reply(['ok'=>true,'plans'=>array_map($pack,$q->fetchAll()),'csrf'=>$csrf]);
    }
    $existing=null;
    if($id!=='') { $q=$db->prepare('SELECT * FROM outing_plans WHERE id=?');$q->execute([$id]);$existing=$q->fetch();if(!$existing||($action!=='respond'&&!$admin&&($existing['owner_id']!==$user||$existing['is_template']))) outing_reply(['ok'=>false,'error'=>'ამ გეგმის შეცვლა არ შეგიძლია.'],403); }
    if($action==='respond'){
        $status=$input['status']??'';if($status==='accepted'&&outing_blocked($db,$existing['owner_id']??'',$user))outing_reply(['ok'=>false,'error'=>'მოწვევა მიუწვდომელია.'],403);if(!in_array($status,['accepted','declined'],true))outing_reply(['ok'=>false,'error'=>'პასუხი არასწორია.'],422);
        $previousStatus=outing_member($db,$id,$user);
        $q=$db->prepare("UPDATE outing_members SET status=? WHERE plan_id=? AND user_id=? AND status IN ('pending','accepted')");$q->execute([$status,$id,$user]);if(!$q->rowCount()&&outing_member($db,$id,$user)!==$status)outing_reply(['ok'=>false,'error'=>'მოწვევა აღარ არის აქტიური.'],403);
        if($previousStatus!==$status){$person=outing_person($db,$user);imv_notice_add($db,$existing['owner_id'],'outing_'.$status,$status==='accepted'?'მეგობარმა მოწვევა დაადასტურა':'მეგობარმა მოწვევაზე უარი თქვა',($person['full_name']??'მეგობარი').' · '.$existing['title'],'outing',$id);}
        if($status==='accepted'&&$previousStatus!=='accepted'&&!defined('OUTING_TEST_MODE')){
            try{require_once __DIR__.'/push_helper.php';$guide=outing_guide($db,$id);maps_push_notify(['user_id'=>$existing['owner_id']],'მეგობარმა მოწვევა დაადასტურა','დეტალების სანახავად გახსენით აპი.','outing_accepted',$guide['id']??$id);}catch(Throwable $e){error_log('Outing confirmation notification delivery failed');}
        }
        if(!outing_waiting_for_members($db,$id)){
            $guide=outing_guide($db,$id);
            if(($guide['status']??'')==='pending'){
                $release=$db->prepare("UPDATE volunteer_requests SET payload=JSON_SET(payload,'$.outing_waiting',false) WHERE id=? AND JSON_EXTRACT(payload,'$.outing_waiting')=true");$release->execute([$guide['id']]);
                if($release->rowCount()){$q=$db->prepare('SELECT payload FROM volunteer_requests WHERE id=?');$q->execute([$guide['id']]);$releasedRequest=json_decode((string)$q->fetchColumn(),true)?:[];imv_notice_new_request($db,$releasedRequest);imv_notice_add($db,$existing['owner_id'],'mission_ready','მისია მოხალისეებისთვის ხელმისაწვდომია',($releasedRequest['request_code']??'').' · '.$existing['title'],'mission',$guide['id']);}
                if($release->rowCount()&&!defined('OUTING_TEST_MODE')){try{require_once __DIR__.'/push_helper.php';maps_push_notify(['exclude_user_id'=>$existing['owner_id']],'ახალი მეგზურის მოთხოვნა','თანხლება რამდენიმე ადგილზე','new_request',$guide['id']);}catch(Throwable $e){error_log('Outing notification delivery failed');}}
            }
        }
        outing_reply(['ok'=>true]);
    }
    if($action==='guide'){if(!$existing||$existing['is_template']||$existing['owner_id']!==$user)outing_reply(['ok'=>false,'error'=>'მეგზურის მოთხოვნა შეუძლია გასვლის ორგანიზატორს.'],403);$byId=array_column($rows,null,'id');outing_reply(['ok'=>true,'guide'=>outing_create_guide($db,$existing,$user,$byId)]);}
    if($action==='guide_cancel'){
        $g=outing_guide($db,$id);$q=$db->prepare("DELETE FROM volunteer_requests WHERE id=? AND requester_id=? AND status='pending'");$q->execute([$g['id']??'',$user]);if(!$q->rowCount())outing_reply(['ok'=>false,'error'=>'შეთანხმებული მისია მართე ჩემი მისიების განყოფილებიდან.'],409);outing_reply(['ok'=>true]);
    }
    if($action==='delete') {
        if(!$existing) outing_reply(['ok'=>false,'error'=>'გეგმა ვერ მოიძებნა.'],404);
        $guide=outing_guide($db,$id);if(in_array($guide['status']??'',['pending','offered','accepted'],true))outing_reply(['ok'=>false,'error'=>'ჯერ დაასრულე ან გააუქმე მეგზურის აქტიური მოთხოვნა.'],409);
        $db->beginTransaction();foreach(['outing_members','outing_logistics','outing_guides'] as $table){$q=$db->prepare('DELETE FROM '.$table.' WHERE plan_id=?');$q->execute([$id]);}
        $q=$db->prepare('DELETE FROM outing_plans WHERE id=?');$q->execute([$id]);$db->commit();outing_reply(['ok'=>true]);
    }
    if($action==='share') {
        if(!$existing||$existing['is_template']) outing_reply(['ok'=>false,'error'=>'ჯერ შეინახე პირადი გეგმა.'],422);
        if (!is_bool($input['enabled'] ?? null)) outing_reply(['ok'=>false,'error'=>'გაზიარების პარამეტრი არასწორია.'],422);
        $token=$input['enabled']?($existing['share_token']?:bin2hex(random_bytes(24))):null;
        $q=$db->prepare('UPDATE outing_plans SET share_token=? WHERE id=?');$q->execute([$token,$id]);outing_reply(['ok'=>true,'share_token'=>$token]);
    }
    if($action!=='save') outing_reply(['ok'=>false,'error'=>'ქმედება მიუწვდომელია.'],422);
    $title=outing_text($input['title']??'',140);$notes=outing_text($input['notes']??'',2000);$date=outing_text($input['visit_date']??'');
    if($date!=='' && (!preg_match('/^\d{4}-\d{2}-\d{2}$/',$date)||!checkdate((int)substr($date,5,2),(int)substr($date,8,2),(int)substr($date,0,4)))) outing_reply(['ok'=>false,'error'=>'თარიღი არასწორია.'],422);
    $stops=[];$seen=[];$raw=$input['stops']??[];
    if (isset($input['details']) && !is_array($input['details'])) outing_reply(['ok'=>false,'error'=>'გეგმის დეტალები არასწორია.'],422);
    $stopLimit=isset($input['details']['tourism'])?count($ids):12;
    if(!is_array($raw)||count($raw)<1||count($raw)>$stopLimit||$title==='') outing_reply(['ok'=>false,'error'=>'მიუთითე სათაური და აირჩიე 1-დან '.$stopLimit.'-მდე ადგილი.'],422);
    foreach($raw as $stop) {
        $pid=is_array($stop)?outing_integer($stop['place_id']??null):null;
        if($pid===null||!isset($ids[$pid])||isset($seen[$pid])) outing_reply(['ok'=>false,'error'=>'ადგილი მიუწვდომელია ან მეორდება.'],422);
        $seen[$pid]=true;
        $time=outing_text($stop['time']??'');if($time!==''&&!preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d\z/',$time)) outing_reply(['ok'=>false,'error'=>'დრო არასწორია.'],422);
        $minutes=outing_integer($stop['minutes']??30);if(!in_array($minutes,[10,20,30,40,50,60,90,120],true))outing_reply(['ok'=>false,'error'=>'გაჩერების ხანგრძლივობა არასწორია.'],422);
        $stops[]=['place_id'=>(int)$pid,'minutes'=>$minutes,'time'=>$time,'note'=>outing_text($stop['note']??'',300)];
    }
    $needs=$input['needs']??[];
    $validNeeds=['wheelchair','toilet','parking','visually_impaired','hearing_impaired'];
    if(!is_array($needs)||count($needs)>count($validNeeds)) outing_reply(['ok'=>false,'error'=>'საჭიროებების ფორმატი არასწორია.'],422);
    foreach($needs as $need) if(!in_array($need,$validNeeds,true)) outing_reply(['ok'=>false,'error'=>'საჭიროებების ფორმატი არასწორია.'],422);
    $needs=array_values(array_unique($needs));
    $details=outing_detail_values($input);$memberIds=null;
    if(!empty($details['tourism']['parentTourId'])){
        $parent=$db->prepare('SELECT owner_id FROM outing_plans WHERE id=? AND is_template=0');
        $parent->execute([$details['tourism']['parentTourId']]);
        if($parent->fetchColumn()!==($user?:'manager')||$details['tourism']['parentTourId']===$id)outing_reply(['ok'=>false,'error'=>'მშობელი ტური მიუწვდომელია.'],422);
    }
    if(isset($input['invitee_ids'])){
        $invitees=$input['invitee_ids'];
        if(!is_array($invitees)||count($invitees)>20) outing_reply(['ok'=>false,'error'=>'მაქსიმუმ 20 მონაწილე შეგიძლია მოიწვიო.'],422);
        foreach($invitees as $target) if(!maps_security_mission_id($target)||!outing_invitable($db,$user,$target,$admin)) outing_reply(['ok'=>false,'error'=>'ერთ-ერთი მომხმარებლის მოწვევა მიუწვდომელია.'],422);
        $memberIds=array_values(array_unique($invitees));
    }
    if($existing){$g=outing_guide($db,$id);if(in_array($g['status']??'',['pending','offered','accepted'],true)&&$g['plan_hash']!==outing_plan_hash($stops,$needs,$date,$details))outing_reply(['ok'=>false,'error'=>'მეგზურის მოთხოვნა აქტიურია. გეგმის შესაცვლელად ჯერ გააუქმე ან დაასრულე მოთხოვნა.'],409);}
    if ($admin && ((!is_bool($input['is_template'] ?? false)) || !is_bool($input['published'] ?? false))) {
        outing_reply(['ok'=>false,'error'=>'გამოქვეყნების პარამეტრი არასწორია.'],422);
    }
    $template=$admin&&!empty($input['is_template']);$published=$template&&!empty($input['published']);
    if(!$existing) { $id=bin2hex(random_bytes(16));$q=$db->prepare('INSERT INTO outing_plans(id,owner_id,title,notes,visit_date,needs_json,stops_json,is_template,published) VALUES(?,?,?,?,?,?,?,?,?)');$args=[$id,$user?:'manager',$title,$notes,$date,json_encode($needs),json_encode($stops),$template?1:0,$published?1:0]; }
    else { $q=$db->prepare('UPDATE outing_plans SET title=?,notes=?,visit_date=?,needs_json=?,stops_json=?,is_template=?,published=?,share_token=IF(?=1,NULL,share_token) WHERE id=?');$args=[$title,$notes,$date,json_encode($needs),json_encode($stops),$template?1:0,$published?1:0,$template?1:0,$id]; }
    $db->beginTransaction();if($existing){$lock=$db->prepare('SELECT id FROM outing_plans WHERE id=? FOR UPDATE');$lock->execute([$id]);$g=outing_guide($db,$id);if(in_array($g['status']??'',['pending','offered','accepted'],true)&&$g['plan_hash']!==outing_plan_hash($stops,$needs,$date,$details)){$db->rollBack();outing_reply(['ok'=>false,'error'=>'მეგზურის მოთხოვნა აქტიურია. ჯერ გააუქმე ან დაასრულე მოთხოვნა.'],409);}}$q->execute($args);
    $q=$db->prepare('INSERT INTO outing_logistics(plan_id,payload) VALUES(?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload)');$q->execute([$id,json_encode($details,JSON_UNESCAPED_UNICODE)]);
    $newInvitees=[];
    if($memberIds!==null&&!$template){$q=$db->prepare('SELECT user_id,status FROM outing_members WHERE plan_id=?');$q->execute([$id]);$oldInvitees=$q->fetchAll();foreach($oldInvitees as $member){if(!in_array($member['user_id'],$memberIds,true)&&$member['status']!=='declined'){$u=$db->prepare("UPDATE outing_members SET status='withdrawn' WHERE plan_id=? AND user_id=?");$u->execute([$id,$member['user_id']]);}}
        foreach($memberIds as $target){$alreadyInvited=false;foreach($oldInvitees as $oldMember)if($oldMember['user_id']===$target&&in_array($oldMember['status'],['pending','accepted'],true))$alreadyInvited=true;if(!$alreadyInvited)$newInvitees[]=$target;$q=$db->prepare("INSERT INTO outing_members(plan_id,user_id,status) VALUES(?,?,'pending') ON DUPLICATE KEY UPDATE status=IF(status IN ('accepted','pending'),status,'pending')");$q->execute([$id,$target]);}}
    $db->commit();foreach($newInvitees as $target)imv_notice_add($db,$target,'outing_invite','ერთად გასვლის მოწვევა',$title,'outing',$id);$q=$db->prepare('SELECT * FROM outing_plans WHERE id=?');$q->execute([$id]);outing_reply(['ok'=>true,'id'=>$id,'plan'=>$pack($q->fetch())]);
} catch(Throwable $e) { if(isset($db)&&$db->inTransaction())$db->rollBack();error_log('Outing planner: '.$e->getMessage()); outing_reply(['ok'=>false,'error'=>'გეგმის ჩატვირთვა ვერ მოხერხდა. სცადე ხელახლა.'],503); }
