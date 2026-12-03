<?php
require_once __DIR__.'/session_helper.php';require_once __DIR__.'/volunteer-review-service.php';
header('Content-Type: application/json; charset=utf-8');header('Cache-Control: private, no-store');
try{
 $id=$_GET['volunteer_id']??'';$page=$_GET['page']??'1';$sort=$_GET['sort']??'newest';
 if(($id!==''&&!maps_security_mission_id($id))||!is_string($page)||!preg_match('/\A[0-9]{1,8}\z/',$page)
     ||!in_array($sort,['newest','highest','lowest'],true)){
     http_response_code(422);echo json_encode(['success'=>false]);exit;
 }
 if(empty($_SESSION['volunteer_review_csrf']))$_SESSION['volunteer_review_csrf']=bin2hex(random_bytes(24));
 $result=$id!==''?vr_public(maps_db(),$id,(int)$page,$sort):['success'=>true];
 if(!empty($_SESSION['user_id'])){$result['csrf']=$_SESSION['volunteer_review_csrf'];$result['can_appeal']=$id!==''&&$id===(string)$_SESSION['user_id'];$q=maps_db()->prepare("SELECT id,request_id,review_id,kind,message,status,resolution,created_at FROM volunteer_review_cases WHERE user_id=? ORDER BY id DESC LIMIT 30");$q->execute([(string)$_SESSION['user_id']]);$result['my_cases']=$q->fetchAll(PDO::FETCH_ASSOC);}
 echo json_encode($result,JSON_UNESCAPED_UNICODE);
}catch(Throwable $e){error_log('Read volunteer reviews: '.$e->getMessage());http_response_code(503);echo json_encode(['success'=>false]);}
