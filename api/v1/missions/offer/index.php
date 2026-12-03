<?php
require dirname(__DIR__,2).'/_bootstrap.php';
api_require_method('POST');
$user=api_require_user(['volunteer']);
$body=api_read_json(maxBytes: 4096);
$requestId=is_string($body['request_id']??null)?trim($body['request_id']):'';
if(!maps_security_mission_id($requestId))api_problem('request_id_required','A valid request ID is required.',422);
require_once dirname(__DIR__,4).'/app/Support/VolunteerTraining.php';
require_once dirname(__DIR__,4).'/mission-expiry.php';
try {$trainingPassed=MapsVolunteerTraining::passed((string)$user['id']);}
catch(Throwable $e){api_problem('training_unavailable','Course status could not be checked. Please try again.',503);}
if(!$trainingPassed)api_problem('training_required','Complete the volunteer course before offering help.',403,['training_url'=>'/volunteer-training.php']);
if(trim((string)($user['phone']??''))==='')api_problem('profile_phone_required','Add a phone number to your profile first.',422);
try {
 $db=MapsDatabaseConnection::get();$db->beginTransaction();
 $q=$db->prepare('SELECT payload FROM volunteer_requests WHERE id=? FOR UPDATE');$q->execute([$requestId]);$raw=$q->fetchColumn();
 if($raw===false)$out=['status'=>'not_found'];
 else {
  $previous=json_decode($raw,true)?:[];$item=$previous;
  $status=(string)($item['status']??'pending');$owner=(string)($item['volunteer_id']??'');
  if(imv_unassigned_mission_expired($item, new DateTimeImmutable()))$out=['status'=>'unavailable'];
  elseif($status==='offered'&&$owner===(string)$user['id'])$out=['status'=>'ok','item'=>$item,'changed'=>false];
  elseif($status!=='pending')$out=['status'=>'unavailable'];
  else {
   $waiting=$db->prepare("SELECT 1 FROM outing_guides og JOIN outing_members om ON om.plan_id=og.plan_id AND om.status='pending' WHERE og.request_id COLLATE utf8mb4_unicode_ci=? LIMIT 1");$waiting->execute([$requestId]);
   if($waiting->fetchColumn())$out=['status'=>'unavailable'];
   else {
    $item['status']='offered';$item['volunteer_id']=(string)$user['id'];
    $item['volunteer_name']=(string)$user['full_name'];$item['volunteer_phone']=(string)$user['phone'];
    $item['volunteer_age']=(int)($user['age']??0);$item['offered_at']=time();
    $q=$db->prepare("UPDATE volunteer_requests SET payload=?,volunteer_id=?,status='offered' WHERE id=?");
    $q->execute([json_encode($item,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$item['volunteer_id'],$requestId]);
    $out=['status'=>'ok','item'=>$item,'changed'=>true];
   }
  }
 }
 $db->commit();
}catch(Throwable $e){if(isset($db)&&$db->inTransaction())$db->rollBack();error_log('API mission offer: '.$e->getMessage());api_problem('store_unavailable','Requests are unavailable.',503);}
if($out['status']==='not_found')api_problem('mission_not_found','Request not found.',404);
if($out['status']==='unavailable')api_problem('mission_unavailable','This request is no longer available.',409);
$result=$out['item'];
$emailSent=false;
if(!empty($out['changed'])){
 try{require_once dirname(__DIR__,4).'/notification-center-helper.php';imv_notice_schema($db);imv_notice_request($db,$previous,$result);}catch(Throwable $e){error_log('API mission offer notification: '.$e->getMessage());}
 try{
  require_once dirname(__DIR__,4).'/mail_helper.php';
  $requester=api_find_user((string)($result['requester_id']??''));
  if($requester&&!empty($requester['email'])){
   $emailSent=send_templated_email($requester['email'],'offer_email',[
   'requester_name'=>htmlspecialchars((string)($requester['full_name']??''),ENT_QUOTES,'UTF-8'),
   'volunteer_name'=>htmlspecialchars((string)($user['full_name']??''),ENT_QUOTES,'UTF-8'),
   'place_title'=>htmlspecialchars((string)($result['place_title']??''),ENT_QUOTES,'UTF-8'),
   'date_time'=>htmlspecialchars((string)($result['date_time']??''),ENT_QUOTES,'UTF-8'),
   'meeting_point'=>htmlspecialchars((string)($result['meeting_point']??''),ENT_QUOTES,'UTF-8')
   ]);
   if(!$emailSent)error_log('API mission offer email failed: '.$requestId);
  }
 }catch(Throwable $e){error_log('API mission offer email error: '.$e->getMessage());}
}
api_response(['ok'=>true,'notification_sent'=>$emailSent,'mission'=>['id'=>$requestId,'status'=>'offered','requester_display_name'=>preg_split('/\s+/u',trim((string)($result['user_name']??'მომხმარებელი')))[0]??'მომხმარებელი']]);
