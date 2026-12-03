<?php
declare(strict_types=1);
require_once __DIR__.'/db_bridge.php';
require_once __DIR__.'/session_helper.php';
require_once __DIR__.'/app/Support/FeatureGate.php';
require_once __DIR__.'/mission-cancellation.php';
header('Content-Type: application/json; charset=utf-8');header('Cache-Control: no-store');header('X-Content-Type-Options: nosniff');
function imv_cancel_reply(array $data,int $status=200): void {http_response_code($status);echo json_encode($data,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);exit;}
$user=(string)($_SESSION['user_id']??'');if($user==='')imv_cancel_reply(['success'=>false,'error'=>'unauthorized'],401);
maps_require_feature('companion');
$method=$_SERVER['REQUEST_METHOD']??'GET';
if($method==='GET'&&($_GET['action']??'')==='token'){
    if(empty($_SESSION['mission_cancel_csrf']))$_SESSION['mission_cancel_csrf']=bin2hex(random_bytes(32));
    imv_cancel_reply(['success'=>true,'csrf'=>$_SESSION['mission_cancel_csrf']]);
}
if($method!=='POST'){header('Allow: POST');imv_cancel_reply(['success'=>false,'error'=>'method_not_allowed'],405);}
if(!empty($_SERVER['HTTP_ORIGIN'])){
    $origin=parse_url((string)$_SERVER['HTTP_ORIGIN']);$host=strtolower((string)($_SERVER['HTTP_HOST']??''));
    $originHost=strtolower((string)($origin['host']??'')).(isset($origin['port'])?':'.$origin['port']:'');
    $scheme=!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off'?'https':'http';
    if(($origin['scheme']??'')!==$scheme||$host!==$originHost)imv_cancel_reply(['success'=>false,'error'=>'forbidden'],403);
}
$input=maps_security_read_web_json(4096);
if(!is_array($input)||!is_string($input['csrf']??null)||empty($_SESSION['mission_cancel_csrf'])||!hash_equals($_SESSION['mission_cancel_csrf'],$input['csrf']))imv_cancel_reply(['success'=>false,'error'=>'forbidden'],403);
$id=$input['request_id']??null;$expected=$input['status']??'';
$action=$input['action']??'cancel';
if (!in_array($action, ['cancel','withdraw_offer'], true)) imv_cancel_reply(['success'=>false,'error'=>'invalid_action'],422);
$withdraw=$action==='withdraw_offer';
if(!maps_security_mission_id($id)||!is_string($expected)||strlen($expected)>32||($input['confirm']??false)!==true)imv_cancel_reply(['success'=>false,'error'=>'confirmation_required'],422);
$db=maps_db();
try{
    require_once __DIR__.'/notification-center-helper.php';imv_notice_schema($db);
    $db->beginTransaction();$q=$db->prepare('SELECT payload FROM volunteer_requests WHERE id=? FOR UPDATE');$q->execute([$id]);$raw=$q->fetchColumn();
    if($raw===false){$db->rollBack();imv_cancel_reply(['success'=>false,'error'=>'not_found'],404);}
    $old=json_decode($raw,true)?:[];
    $request=$withdraw ? imv_mission_withdraw_offer($old,$user,$expected) : imv_mission_cancel_transition($old,$user,$expected,time());
    if ($withdraw) {
        $q=$db->prepare("UPDATE volunteer_requests SET status='pending',volunteer_id='',payload=? WHERE id=?");
    } else {
        $q=$db->prepare("UPDATE volunteer_requests SET status='cancelled',payload=? WHERE id=?");
    }
    $q->execute([json_encode($request,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$id]);
    imv_notice_request($db,$old,$request);
    if ($withdraw) {
        imv_notice_add($db,(string)$request['requester_id'],'mission_offer_withdrawn',
            'მოხალისემ შეთავაზება მოხსნა',imv_notice_mission_body($request),'mission',$id);
    }
    $db->commit();
}catch(DomainException $error){if($db->inTransaction())$db->rollBack();imv_cancel_reply(['success'=>false,'error'=>$error->getMessage()],$error->getMessage()==='forbidden'?403:409);}
catch(Throwable $error){if($db->inTransaction())$db->rollBack();error_log('Mission cancellation failed');imv_cancel_reply(['success'=>false,'error'=>'temporarily_unavailable'],503);}
try {
    require_once __DIR__.'/push_helper.php';
    $target=(string)($request['requester_id']===$user?($request['volunteer_id']??''):$request['requester_id']);
    if ($target !== '') {
        maps_push_notify(['user_id'=>$target],
            $withdraw ? 'მოხალისემ შეთავაზება მოხსნა' : 'მისია გაუქმებულია',
            $withdraw ? 'შენი მოთხოვნა ისევ მეგზურის მოლოდინშია.' : 'მეორე მონაწილემ მისია გააუქმა. დეტალები განაცხადში ნახეთ.',
            $withdraw ? 'offer_withdrawn' : 'cancelled', $id);
    }
} catch (Throwable $error) { error_log('Mission cancellation push failed'); }
imv_cancel_reply(['success'=>true,'status'=>$request['status']]);
