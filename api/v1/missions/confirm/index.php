<?php
require dirname(__DIR__,2).'/_bootstrap.php';
require_once dirname(__DIR__,4).'/mission-expiry.php';
api_require_method('POST');
$user=api_require_user(['requester']);
$body=api_read_json(maxBytes: 4096);
$requestId=is_string($body['request_id']??null)?trim($body['request_id']):'';
if(!maps_security_mission_id($requestId))api_problem('request_id_required','A valid request ID is required.',422);
try {
 $db=MapsDatabaseConnection::get();$db->beginTransaction();
 $q=$db->prepare('SELECT payload FROM volunteer_requests WHERE id=? FOR UPDATE');$q->execute([$requestId]);$raw=$q->fetchColumn();
 if($raw===false)$out=['status'=>'not_found'];
 else {
  $previous=json_decode($raw,true)?:[];$item=$previous;
  if((string)($item['requester_id']??'')!==(string)$user['id'])$out=['status'=>'forbidden'];
  elseif((string)($item['status']??'')==='accepted')$out=['status'=>'ok','item'=>$item,'changed'=>false];
  elseif((string)($item['status']??'')!=='offered'||imv_unassigned_mission_expired($item,new DateTimeImmutable()))$out=['status'=>'invalid'];
  else {
   $item['status']='accepted';$item['accepted_at']=time();
   $q=$db->prepare("UPDATE volunteer_requests SET payload=?,status='accepted' WHERE id=?");
   $q->execute([json_encode($item,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$requestId]);
   $out=['status'=>'ok','item'=>$item,'changed'=>true];
  }
 }
 $db->commit();
}catch(Throwable $e){if(isset($db)&&$db->inTransaction())$db->rollBack();error_log('API mission confirm: '.$e->getMessage());api_problem('store_unavailable','Requests are unavailable.',503);}
if($out['status']==='not_found')api_problem('mission_not_found','Request not found.',404);
if($out['status']==='forbidden')api_problem('forbidden','This request does not belong to you.',403);
if($out['status']==='invalid')api_problem('invalid_state','Only an offered request can be confirmed.',409);
$result=$out['item'];
$sharesPhone = ($result['contact_method'] ?? 'call') !== 'chat';
$emailSent=false;
if(!empty($out['changed'])){
 try{require_once dirname(__DIR__,4).'/notification-center-helper.php';imv_notice_schema($db);imv_notice_request($db,$previous,$result);}catch(Throwable $e){error_log('API mission confirm notification: '.$e->getMessage());}
 try{
  require_once dirname(__DIR__,4).'/mail_helper.php';
  $volunteer=api_find_user((string)($result['volunteer_id']??''));
  if($volunteer&&!empty($volunteer['email'])){
   $emailSent=send_templated_email($volunteer['email'],'confirm_email',[
   'volunteer_name'=>htmlspecialchars((string)($volunteer['full_name']??''),ENT_QUOTES,'UTF-8'),
   'requester_name'=>htmlspecialchars((string)($result['user_name']??''),ENT_QUOTES,'UTF-8'),
   'place_title'=>htmlspecialchars((string)($result['place_title']??''),ENT_QUOTES,'UTF-8'),
   'date_time'=>htmlspecialchars((string)($result['date_time']??''),ENT_QUOTES,'UTF-8'),
   'meeting_point'=>htmlspecialchars((string)($result['meeting_point']??''),ENT_QUOTES,'UTF-8'),
   'requester_phone'=>$sharesPhone ? htmlspecialchars((string)($result['user_phone']??''),ENT_QUOTES,'UTF-8') : ''
   ]);
   if(!$emailSent)error_log('API mission confirmation email failed: '.$requestId);
  }
 }catch(Throwable $e){error_log('API mission confirmation email error: '.$e->getMessage());}
}
api_response(['ok'=>true,'notification_sent'=>$emailSent,'mission'=>['id'=>$requestId,'status'=>'accepted','volunteer_id'=>(string)($result['volunteer_id']??''),'volunteer_name'=>(string)($result['volunteer_name']??''),'volunteer_phone'=>$sharesPhone ? (string)($result['volunteer_phone']??'') : '']]);
