<?php
declare(strict_types=1);
require dirname(__DIR__).'/_bootstrap.php';
require_once api_site_root().'/place-review-service.php';
header('Cache-Control: private, no-store');
api_require_method(['GET','POST','DELETE']);$method=$_SERVER['REQUEST_METHOD'];$db=MapsDatabaseConnection::get();
if(empty($_SESSION['place_review_csrf']))$_SESSION['place_review_csrf']=bin2hex(random_bytes(24));
$viewerId=(string)($_SESSION['user_id']??'');$placeId=0;
if($method==='GET'&&api_bearer_token()){$viewer=api_require_user();$viewerId=(string)$viewer['id'];}
if($method!=='GET'){
 $origin=(string)($_SERVER['HTTP_ORIGIN']??'');if($origin!==''&&strtolower((string)parse_url($origin,PHP_URL_HOST))!==strtolower(explode(':',$_SERVER['HTTP_HOST']??'')[0]))api_problem('forbidden_origin','Forbidden origin.',403);
 if(stripos((string)($_SERVER['CONTENT_TYPE']??''),'application/json')!==0)api_problem('invalid_content_type','JSON content type required.',415);
 $user=api_require_user();$viewerId=(string)$user['id'];$body=api_read_json(null, 8192);
 if(($user['auth_source']??'session')!=='token'&&(!is_string($body['csrf']??null)||!hash_equals($_SESSION['place_review_csrf'],$body['csrf'])))api_problem('invalid_csrf','Reload the form and try again.',403);
 $placeId=filter_var($body['place_id']??null,FILTER_VALIDATE_INT,['options'=>['min_range'=>1]]);if(!is_int($placeId))api_problem('invalid_review','Invalid place.',422);
}elseif(isset($_GET['place_id'])){$placeId=filter_var($_GET['place_id'],FILTER_VALIDATE_INT,['options'=>['min_range'=>1]]);if(!is_int($placeId))api_problem('invalid_review','Invalid place.',422);}
try{
 if($placeId){
  $q=$db->prepare('SELECT category FROM places WHERE id=? AND active=1');$q->execute([$placeId]);$category=$q->fetchColumn();
  if($category===false){require_once api_site_root().'/tourism-support.php';foreach(imv_tourism_catalogue()['places'] as $tourPlace){if(imv_tourism_outing_id($tourPlace['id'])===$placeId){$category='tourism';break;}}}
  if($category===false)api_problem('unknown_place','Place not found.',404);
  if($method!=='GET'){
   $choices=null;if($method==='POST'){if(!is_array($body['choices']??null))api_problem('invalid_review','Invalid review.',422);try{$choices=imv_place_review_choices($body['choices'],(string)$category);}catch(InvalidArgumentException $e){api_problem($e->getMessage(),$e->getMessage()==='empty_review'?'Answer at least one question you observed.':'Invalid answer for this place.',422);}}
   try{$saved=imv_place_review_save($db,$placeId,$viewerId,$choices);}
   catch(DomainException $error){api_problem('user_missing','Account unavailable.',401);}
   $reviews=$saved['reviews'];$mine=$saved['my_review'];
  }else{$q=$db->prepare('SELECT payload FROM place_reviews WHERE place_id=?');$q->execute([$placeId]);$reviews=json_decode((string)$q->fetchColumn(),true)?:[];$mine=$viewerId!==''?($reviews[$viewerId]??null):null;}
  $response=['ok'=>true,'place_id'=>$placeId,'summary'=>imv_place_review_summary($reviews,(string)$category),'my_review'=>$mine,'criteria'=>imv_place_review_criteria((string)$category)];
 }else{
  $categories=[];foreach($db->query('SELECT id,category FROM places WHERE active=1') as $place)$categories[(string)$place['id']]=(string)$place['category'];
  require_once api_site_root().'/tourism-support.php';foreach(imv_tourism_catalogue()['places'] as $tourPlace)$categories[(string)imv_tourism_outing_id($tourPlace['id'])]='tourism';$summaries=[];$mine=[];
  foreach($db->query('SELECT place_id,payload FROM place_reviews') as $row){$id=(string)$row['place_id'];if(!isset($categories[$id]))continue;$reviews=json_decode($row['payload'],true)?:[];$summaries[$id]=imv_place_review_summary($reviews,$categories[$id]);if($viewerId!==''&&isset($reviews[$viewerId]))$mine[$id]=$reviews[$viewerId];}
  $response=['ok'=>true,'places'=>$summaries,'my_reviews'=>$mine];
 }
 if($viewerId!=='')$response['csrf']=$_SESSION['place_review_csrf'];api_response($response);
}catch(Throwable $e){error_log('Place reviews: '.$e->getMessage());api_problem('review_unavailable','Reviews could not be loaded or saved.',503);}
