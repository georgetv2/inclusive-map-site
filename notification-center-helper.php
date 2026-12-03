<?php
require_once __DIR__.'/mission-display-title.php';

function imv_notice_mission_body(array $request): string {
    $place = imv_mission_display_title($request, (string)($request['place_title'] ?? ''));
    return implode(' · ', array_filter([(string)($request['request_code'] ?? ''), $place], 'strlen'));
}
function imv_notice_schema(PDO $db): void {
    static $ready=false;if($ready)return;
    $db->exec("CREATE TABLE IF NOT EXISTS imv_notifications(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,user_id VARCHAR(128) NOT NULL,event_key VARCHAR(160) NOT NULL,event_type VARCHAR(40) NOT NULL,payload TEXT NOT NULL,is_read TINYINT NOT NULL DEFAULT 0,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE KEY user_event(user_id,event_key),INDEX user_unread(user_id,is_read,id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");$ready=true;
}
function imv_notice_add(PDO $db,string $user,string $type,string $title,string $body,string $targetKind='',string $targetId='',string $key=''): void {
    if($user==='')return;
    $payload=['title'=>$title,'body'=>$body,'target_kind'=>$targetKind,'target_id'=>$targetId,'timestamp'=>time()];
    $q=$db->prepare('INSERT IGNORE INTO imv_notifications(user_id,event_key,event_type,payload,is_read) VALUES(?,?,?,?,?)');$q->execute([$user,$key?:bin2hex(random_bytes(16)),$type,json_encode($payload,JSON_UNESCAPED_UNICODE),$type==='baseline'?1:0]);
}
function imv_notice_request(PDO $db,array $old,array $request): void {
    $before=$old['status']??'';$status=$request['status']??'cancelled';
    if($before===$status&&($old['volunteer_id']??'')===($request['volunteer_id']??''))return;
    $id=(string)$request['id'];$body=imv_notice_mission_body($request);
    $requester=(string)($request['requester_id']??'');$volunteer=(string)($request['volunteer_id']??'');
    $actor=(string)($_SESSION['user_id']??'');
    if($status==='pending'){
        $previousVolunteer=(string)($old['volunteer_id']??'');
        if($before==='offered'&&$previousVolunteer!==''&&$previousVolunteer!==$actor)imv_notice_add($db,$previousVolunteer,'mission_declined','შეთავაზება არ დადასტურდა',$body,'mission',$id);
        if(empty($request['outing_waiting']))imv_notice_new_request($db,$request,$before==='offered'?$previousVolunteer:'');
        return;
    }
    if($status==='offered'){$targets=[$requester];$title='მეგზურმა დახმარება შემოგთავაზათ';}
    elseif($status==='accepted'){$targets=[$volunteer];$title='მეგზურის დახმარება დადასტურდა';}
    elseif($status==='completed'){$targets=[$requester,$volunteer];$title='მისია დასრულებულია';}
    elseif($status==='cancelled'){$targets=[$requester,$volunteer];$title='მისია გაუქმებულია';}
    else return;
    foreach(array_unique($targets) as $target)if($target!==''&&$target!==$actor)imv_notice_add($db,$target,'mission_'.$status,$title,$body,'mission',$id);
}
function imv_notice_new_request(PDO $db,array $request,string $excludeUser=''): void {
    $q=$db->query("SELECT id FROM users WHERE JSON_UNQUOTE(JSON_EXTRACT(payload,'$.role'))='volunteer'");
    $body = imv_notice_mission_body($request);
    foreach($q->fetchAll(PDO::FETCH_COLUMN) as $user)if((string)$user!==(string)($request['requester_id']??'')&&(string)$user!==$excludeUser)imv_notice_add($db,(string)$user,'new_request','ახალი მეგზურის მოთხოვნა',$body,'mission',(string)$request['id']);
}
function imv_notice_message(PDO $db,array $message): void {
    // Chat messages use the separate chat unread indicators.
}
function imv_notice_cleanup(PDO $db,string $user): void {
    $q=$db->prepare("SELECT id,event_key,event_type,payload FROM imv_notifications WHERE user_id=? AND (event_key LIKE 'seed:mission:%' OR event_type IN ('mission_offered','mission_accepted','mission_pending'))");$q->execute([$user]);
    $mission=$db->prepare('SELECT requester_id,volunteer_id FROM volunteer_requests WHERE id=?');
    $delete=$db->prepare('DELETE FROM imv_notifications WHERE id=? AND user_id=?');
    foreach($q->fetchAll(PDO::FETCH_ASSOC) as $notice){
        $remove=strpos($notice['event_key'],'seed:mission:')===0||$notice['event_type']==='mission_pending';
        if(!$remove){
            $payload=json_decode($notice['payload'],true)?:[];$mission->execute([(string)($payload['target_id']??'')]);$request=$mission->fetch(PDO::FETCH_ASSOC);
            if(!$request)$remove=true;
            else{
                if($notice['event_type']==='mission_offered')$remove=$user!==(string)$request['requester_id'];
                elseif($notice['event_type']==='mission_accepted')$remove=$user!==(string)$request['volunteer_id'];
            }
        }
        if($remove)$delete->execute([$notice['id'],$user]);
    }
}
function imv_notice_seed(PDO $db,string $user): void {
    $q=$db->prepare('SELECT 1 FROM imv_notifications WHERE user_id=? LIMIT 1');$q->execute([$user]);if($q->fetchColumn())return;
    $q=$db->prepare("SELECT user_a,user_b,requester_id,status FROM community_profile_friends WHERE (user_a=? OR user_b=?) AND status IN ('pending','accepted') AND blocked_a=0 AND blocked_b=0");$q->execute([$user,$user]);
    foreach($q->fetchAll(PDO::FETCH_ASSOC) as $friend){$other=$friend['user_a']===$user?$friend['user_b']:$friend['user_a'];if($friend['status']==='pending'&&$friend['requester_id']!==$user)imv_notice_add($db,$user,'friend_request','მეგობრობის მოთხოვნა','თქვენთან დამეგობრება სურთ.','profile',$other,'seed:friend:'.$other);}
    $q=$db->prepare("SELECT p.id,p.title,m.status,p.owner_id FROM outing_plans p JOIN outing_members m ON m.plan_id=p.id COLLATE utf8mb4_unicode_ci WHERE m.user_id=? AND m.status='pending'");$q->execute([$user]);foreach($q->fetchAll(PDO::FETCH_ASSOC) as $invite)imv_notice_add($db,$user,'outing_invite','ერთად გასვლის მოწვევა',$invite['title'],'outing',$invite['id'],'seed:outing:'.$invite['id']);
    imv_notice_add($db,$user,'baseline','','','','','baseline');
}
