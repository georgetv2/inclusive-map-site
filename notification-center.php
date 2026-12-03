<?php
require_once __DIR__.'/session_helper.php';require_once __DIR__.'/db_bridge.php';require_once __DIR__.'/notification-center-helper.php';
header('Content-Type: application/json');header('Cache-Control: private, no-store');
$user=(string)($_SESSION['user_id']??'');if($user===''){http_response_code(401);echo json_encode(['success'=>false]);exit;}
maps_security_enforce_json_budget('web-notifications', 100, 3600, $user);
try{
    $db=maps_db();imv_notice_schema($db);if(($_SESSION['notice_recipients_cleaned_v1']??'')!==$user){imv_notice_cleanup($db,$user);$_SESSION['notice_recipients_cleaned_v1']=$user;}imv_notice_seed($db,$user);try{require_once __DIR__.'/volunteer-review-service.php';vr_remind($db,$user);}catch(Throwable $e){error_log('Review reminder: '.$e->getMessage());}if(empty($_SESSION['notification_csrf']))$_SESSION['notification_csrf']=bin2hex(random_bytes(24));
    if($_SERVER['REQUEST_METHOD']==='POST'){
        $origin=parse_url($_SERVER['HTTP_ORIGIN']??'',PHP_URL_HOST);if($origin&&strtolower($origin)!==strtolower(explode(':',$_SERVER['HTTP_HOST']??'')[0])){http_response_code(403);echo json_encode(['success'=>false]);exit;}
        $input=json_decode(file_get_contents('php://input'),true);if(!is_array($input)||!hash_equals($_SESSION['notification_csrf'],(string)($input['csrf']??''))){http_response_code(403);echo json_encode(['success'=>false]);exit;}
        if(($input['action']??'')==='read_all'){$q=$db->prepare('UPDATE imv_notifications SET is_read=1 WHERE user_id=?');$q->execute([$user]);}
        elseif(($input['action']??'')==='read'){$q=$db->prepare('UPDATE imv_notifications SET is_read=1 WHERE user_id=? AND id=?');$q->execute([$user,(int)($input['id']??0)]);}
        else {http_response_code(422);echo json_encode(['success'=>false]);exit;}
    }
    $q=$db->prepare("SELECT COUNT(*) FROM imv_notifications WHERE user_id=? AND is_read=0 AND event_type NOT IN ('baseline','message')");$q->execute([$user]);$unread=(int)$q->fetchColumn();
    $where="user_id=? AND event_type NOT IN ('baseline','message')";$args=[$user];if(($_GET['filter']??'')==='unread')$where.=' AND is_read=0';if(!empty($_GET['before'])){$where.=' AND id<?';$args[]=(int)$_GET['before'];}
    $q=$db->prepare('SELECT id,event_type,payload,is_read FROM imv_notifications WHERE '.$where.' ORDER BY id DESC LIMIT 31');$q->execute($args);$rows=$q->fetchAll(PDO::FETCH_ASSOC);$more=count($rows)>30;$rows=array_slice($rows,0,30);
    $items=array_map(static function($row){return ['id'=>(string)$row['id'],'type'=>$row['event_type'],'is_read'=>(bool)$row['is_read']]+(json_decode($row['payload'],true)?:[]);},$rows);
    $missionTypes = ['new_request','mission_offered','mission_accepted','mission_completed','mission_cancelled','mission_declined'];
    $targets = [];
    foreach ($items as $index => $item) {
        if (($item['target_kind'] ?? '') === 'mission' && in_array($item['type'], $missionTypes, true)
            && str_starts_with((string)($item['target_id'] ?? ''), 'outing_')) {
            $targets[(string)$item['target_id']][] = $index;
        }
    }
    if ($targets) {
        $marks = implode(',', array_fill(0, count($targets), '?'));
        $q = $db->prepare("SELECT id,payload FROM volunteer_requests WHERE id IN ($marks)");
        $q->execute(array_keys($targets));
        foreach ($q->fetchAll(PDO::FETCH_ASSOC) as $mission) {
            $request = json_decode($mission['payload'], true);
            if (!is_array($request)) continue;
            foreach ($targets[$mission['id']] as $index) $items[$index]['body'] = imv_notice_mission_body($request);
        }
    }
    echo json_encode(['success'=>true,'items'=>$items,'unread'=>$unread,'has_more'=>$more,'csrf'=>$_SESSION['notification_csrf']],JSON_UNESCAPED_UNICODE);
}catch(Throwable $e){error_log('Notification center: '.$e->getMessage());http_response_code(503);echo json_encode(['success'=>false,'error'=>'შეტყობინებები ვერ ჩაიტვირთა']);}
