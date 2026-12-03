<?php
require dirname(__DIR__).'/_bootstrap.php';
require_once api_site_root().'/image-storage.php';
$user=api_require_user();
api_require_method(['GET','POST']);
$body=$_SERVER['REQUEST_METHOD']==='GET'?$_GET:api_read_json(maxBytes: 32768);
$requestValue=$body['request_id']??'';
if(!is_string($requestValue)||strlen($requestValue)>128)api_problem('invalid_request_id','Invalid request ID.',422);
$requestId=trim($requestValue);
if($requestId==='')api_problem('request_id_required','Request ID is required.',422);
$requests=api_read_json('volunteer_requests.json');$mission=null;
foreach($requests as $item){if((string)($item['id']??'')===$requestId){$mission=$item;break;}}
if(!$mission)api_problem('mission_not_found','Request not found.',404);
$isRequester=(string)($mission['requester_id']??'')===(string)$user['id'];
$isVolunteer=(string)($mission['volunteer_id']??'')===(string)$user['id'];
if(!$isRequester&&!$isVolunteer&&(string)$user['role']!=='admin')api_problem('forbidden','You are not a participant in this request.',403);
if ((string)$user['role'] !== 'admin' && !in_array($mission['status'] ?? '', ['accepted', 'confirmed', 'in_progress', 'completed'], true)) {
    api_problem('confirmation_required', 'Chat is available after confirmation.', 403);
}
$chatFile=api_site_root().'/chat_messages.json';
if($_SERVER['REQUEST_METHOD']==='GET'){
 $all=MapsStore::read($chatFile);
 $avatars=[];foreach(api_users() as $u){if(is_array($u))$avatars[(string)($u['id']??'')]=$u['avatar']??null;}
 $messages=[];foreach($all as $msg){if((string)($msg['request_id']??'')!==$requestId)continue;$msg=imv_chat_message_attachment($msg);$sender=(string)($msg['sender_id']??'');$messages[]=['id'=>(string)($msg['id']??''),'request_id'=>$requestId,'sender_id'=>$sender,'sender_name'=>(string)($msg['sender_name']??'მომხმარებელი'),'sender_avatar'=>$avatars[$sender]??null,'message'=>(string)($msg['message']??''),'image_url'=>$msg['image_url']??null,'timestamp'=>(int)($msg['timestamp']??0),'mine'=>$sender===(string)$user['id']];}
 usort($messages,fn($a,$b)=>($a['timestamp']<=>$b['timestamp'])?:strcmp($a['id'],$b['id']));api_response(['ok'=>true,'messages'=>$messages,'total'=>count($messages)]);
}
if(($body['action']??'')==='read'){
 $messageId=$body['message_id']??'';
 if(!is_string($messageId))api_problem('message_id_required','Message ID is required.',422);
 $messageId=trim($messageId);
 if($messageId===''||strlen($messageId)>64)api_problem('message_id_required','Message ID is required.',422);
 try{
  $db=MapsDatabaseConnection::get();
  $message=$db->prepare('SELECT sent_at FROM chat_messages WHERE request_id=? AND id=?');
  $message->execute([$requestId,$messageId]);$candidateTime=$message->fetchColumn();
  if($candidateTime===false)api_problem('message_not_found','Message not found.',404);
  $insert=$db->prepare('INSERT INTO chat_read_receipts(user_id,request_id,message_id) VALUES(?,?,?) ON DUPLICATE KEY UPDATE message_id=message_id');
  try{$insert->execute([(string)$user['id'],$requestId,$messageId]);}
  catch(PDOException $error){if(($error->errorInfo[1]??0)!=1146)throw $error;
   $db->exec('CREATE TABLE IF NOT EXISTS chat_read_receipts (user_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,request_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,message_id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,PRIMARY KEY(user_id,request_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
   $insert->execute([(string)$user['id'],$requestId,$messageId]);
  }
  $db->beginTransaction();
  $read=$db->prepare('SELECT message_id FROM chat_read_receipts WHERE user_id=? AND request_id=? FOR UPDATE');$read->execute([(string)$user['id'],$requestId]);$savedId=(string)$read->fetchColumn();
  $message->execute([$requestId,$savedId]);$savedTime=$message->fetchColumn();
  if($savedTime===false||(int)$candidateTime>(int)$savedTime||((int)$candidateTime===(int)$savedTime&&strcmp($messageId,$savedId)>0)){
   $update=$db->prepare('UPDATE chat_read_receipts SET message_id=? WHERE user_id=? AND request_id=?');$update->execute([$messageId,(string)$user['id'],$requestId]);$savedId=$messageId;
  }
  $db->commit();api_response(['ok'=>true,'message_id'=>$savedId]);
 }catch(Throwable $error){if(isset($db)&&$db->inTransaction())$db->rollBack();error_log('API chat read: '.$error->getMessage());api_problem('chat_unavailable','Chat is unavailable.',503);}
}
$text=$body['message']??'';$attachment=$body['image_url']??'';
if(!is_string($text))api_problem('invalid_message','Expected a text message.',422);
if(mb_strlen($text,'UTF-8')>2000)api_problem('message_too_long','Message is too long.',422);
if(!is_string($attachment)||strlen($attachment)>512)api_problem('invalid_image_url','Upload a photo to attach it to the chat.',422);
$text=trim($text);
$image=imv_chat_attachment_url($attachment,(string)$user['id']);
if($attachment!==''&&$image==='')api_problem('invalid_image_url','Upload a photo to attach it to the chat.',422);
if($text===''&&$image==='')api_problem('message_required','Message or image is required.',422);
$new=['id'=>'msg_'.bin2hex(random_bytes(8)),'request_id'=>$requestId,'sender_id'=>(string)$user['id'],'sender_name'=>(string)$user['full_name'],'message'=>$text,'image_url'=>$image,'timestamp'=>time()];
try{
 $q=MapsDatabaseConnection::get()->prepare('INSERT INTO chat_messages(id,payload,request_id,sender_id,sent_at) VALUES(?,?,?,?,?)');
 $q->execute([$new['id'],json_encode($new,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$requestId,$new['sender_id'],$new['timestamp']]);
}catch(Throwable $e){error_log('API chat append: '.$e->getMessage());api_problem('chat_unavailable','Chat is unavailable.',503);}
$new['mine']=true;api_response(['ok'=>true,'message'=>$new],201);
