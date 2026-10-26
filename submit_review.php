<?php
require_once __DIR__.'/session_helper.php';
require_once __DIR__.'/volunteer-review-service.php';
header('Content-Type: application/json; charset=utf-8');header('Cache-Control: private, no-store');
$user=(string)($_SESSION['user_id']??'');$en=($_GET['lang']??'')==='en';
$messages=['invalid_rating'=>['აირჩიეთ 1–5 ვარსკვლავი.','Select 1–5 stars.'],'comment_long'=>['კომენტარი მაქსიმუმ 2000 სიმბოლოა.','Comments may contain up to 2000 characters.'],'invalid_criteria'=>['პასუხი არასწორია.','Invalid answer.'],'not_eligible'=>['ამ მისიის შეფასება ან მოქმედება შეუძლებელია.','You cannot perform this action for this mission.'],'needs_review'=>['ეს შეფასება განხილვას საჭიროებს.','This review requires administrator review.'],'case_invalid'=>['დაწერეთ 5–2000 სიმბოლო.','Enter 5–2000 characters.']];
try{
    if($user===''){http_response_code(401);throw new DomainException('not_eligible');}
    if($_SERVER['REQUEST_METHOD']!=='POST'){http_response_code(405);throw new DomainException('not_eligible');}
    $origin=parse_url($_SERVER['HTTP_ORIGIN']??'',PHP_URL_HOST);if($origin&&strtolower($origin)!==strtolower(explode(':',$_SERVER['HTTP_HOST']??'')[0])){http_response_code(403);throw new DomainException('not_eligible');}
    $input=json_decode(file_get_contents('php://input'),true);if(!is_array($input)||!hash_equals((string)($_SESSION['volunteer_review_csrf']??''),(string)($input['csrf']??''))||empty($_SESSION['volunteer_review_csrf'])){http_response_code(403);throw new DomainException('not_eligible');}
    $db=maps_db();$action=$input['action']??'rate';
    if($action==='case')$result=vr_case($db,$user,$input);
    elseif($action==='dismiss'){$q=$db->prepare('UPDATE volunteer_review_prompts SET dismissed=1 WHERE request_id=? AND user_id=?');$q->execute([(string)($input['request_id']??''),$user]);$result=['success'=>true];}
    elseif($action==='rate'){$result=vr_submit($db,$user,$input);if(empty($result['already_saved'])){try{require_once __DIR__.'/notification-center-helper.php';imv_notice_schema($db);$r=vr_request($db,(string)$input['request_id']);imv_notice_add($db,(string)$r['volunteer_id'],'volunteer_review','ახალი შეფასება','თქვენი დასრულებული მეგზურობა შეფასდა.','profile',(string)$r['volunteer_id'],'volunteer_review:'.$result['review_id']);}catch(Throwable $e){error_log('Volunteer review notice failed');}}}
    else throw new InvalidArgumentException('not_eligible');
    echo json_encode($result,JSON_UNESCAPED_UNICODE);
}catch(InvalidArgumentException|DomainException $e){if(http_response_code()<400)http_response_code(422);echo json_encode(['success'=>false,'error'=>($messages[$e->getMessage()]??['ქმედება ვერ შესრულდა.','Action could not be completed.'])[$en?1:0]],JSON_UNESCAPED_UNICODE);}
catch(Throwable $e){error_log('Volunteer review: '.$e->getMessage());http_response_code(503);echo json_encode(['success'=>false,'error'=>$en?'Please try again.':'სცადეთ ხელახლა.'],JSON_UNESCAPED_UNICODE);}
