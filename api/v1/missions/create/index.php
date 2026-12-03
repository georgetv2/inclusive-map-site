<?php
require dirname(__DIR__,2).'/_bootstrap.php';
api_require_method('POST');
$user=api_require_user(['requester']);
$body=api_read_json(maxBytes: 32768);
$textLimits = ['place_title'=>250, 'date_time'=>64, 'meeting_point'=>500, 'assistance_type'=>64,
    'comment'=>1000, 'start_time'=>64, 'end_time'=>64];
foreach ($textLimits as $field => $limit) {
    if (!isset($body[$field])) continue;
    if (!is_string($body[$field])) api_problem('invalid_field', 'Expected a text field.', 422, ['field'=>$field]);
    if (mb_strlen(trim($body[$field]), 'UTF-8') > $limit) {
        $code = $field === 'comment' ? 'comment_too_long' : 'field_too_long';
        api_problem($code, 'Text is too long.', 422, ['field'=>$field,'limit'=>$limit]);
    }
}
if (!is_string($body['place_id'] ?? '') && !is_int($body['place_id'] ?? '')) {
    api_problem('place_not_found', 'Choose a place from the map.', 422);
}
$placeId=trim((string)($body['place_id']??''));$placeTitle=trim((string)($body['place_title']??''));
$dateTime=trim((string)($body['date_time']??''));$meeting=trim((string)($body['meeting_point']??''));
$type=trim((string)($body['assistance_type']??'social'));$comment=trim((string)($body['comment']??''));
foreach (['start_lat'=>90, 'start_lng'=>180] as $field => $limit) {
    $value = $body[$field] ?? 0;
    if (!is_numeric($value) || !is_finite((float)$value) || abs((float)$value) > $limit) {
        api_problem('invalid_coordinates', 'Invalid meeting coordinates.', 422, ['field'=>$field]);
    }
}
$startLat=(float)($body['start_lat']??0);$startLng=(float)($body['start_lng']??0);
if($placeId===''||$placeTitle===''||$dateTime===''||$meeting==='')api_problem('missing_fields','Place, date, time and meeting point are required.',422);
if(!ctype_digit($placeId)||(int)$placeId<1)api_problem('place_not_found','Choose a place from the map.',422);
$placeQuery=MapsDatabaseConnection::get()->prepare('SELECT category,payload FROM places WHERE id=? AND active=1');
$placeQuery->execute([$placeId]);$placeRow=$placeQuery->fetch(PDO::FETCH_ASSOC);
if(!$placeRow)api_problem('place_not_found','This place is no longer available.',404);
$place=json_decode($placeRow['payload'],true)?:[];
if($placeRow['category']==='parking'||($place['category']??'')==='parking'||($place['companionEnabled']??true)===false)api_problem('companion_unavailable','Companion requests are not available for this place.',422);
$placeTitle=trim((string)($place['titleGE']??$place['titleEN']??$placeTitle));
$lat=(float)($place['lat']??0);$lng=(float)($place['lng']??0);
if(trim((string)($user['phone']??''))==='')api_problem('profile_phone_required','Add a phone number to your profile first.',422);
if(!in_array($type,['wheelchair','visual','social','mobility','other'],true))$type='other';
$when=strtotime($dateTime);if($when===false)api_problem('invalid_date','Invalid date and time.',422);
$startTime=trim((string)($body['start_time']??date('H:i',$when)));
$endTime=trim((string)($body['end_time']??date('H:i',$when+3600)));
if(!preg_match('/^([01]\d|2[0-3]):[0-5]\d$/',$startTime)||!preg_match('/^([01]\d|2[0-3]):[0-5]\d$/',$endTime)||$endTime<=$startTime)api_problem('invalid_time_range','End time must be after start time on the same day.',422);
$hoursCalculated=round((strtotime($endTime)-strtotime($startTime))/3600,1);
$item=['id'=>'req_'.time().'_'.substr(bin2hex(random_bytes(5)),0,8),'requester_id'=>(string)$user['id'],'place_id'=>$placeId,'place_title'=>$placeTitle,'user_name'=>(string)$user['full_name'],'user_phone'=>(string)$user['phone'],'assistance_type'=>$type,'date_time'=>date('Y-m-d H:i',$when),'start_time'=>$startTime,'end_time'=>$endTime,'hours_calculated'=>$hoursCalculated,'meeting_point'=>$meeting,'status'=>'pending','timestamp'=>time(),'lat'=>$lat,'lng'=>$lng,'start_lat'=>$startLat,'start_lng'=>$startLng,'comment'=>$comment];
require_once dirname(__DIR__,4).'/request-code-helper.php';
$db=MapsDatabaseConnection::get();$locked=false;$saveError=null;
try {
 imv_request_code_lock($db);$locked=true;
 $item['request_code']=imv_request_code_new($db);
 $save=$db->prepare('INSERT INTO volunteer_requests(id,payload,requester_id,volunteer_id,place_id,status,event_time) VALUES(?,?,?,?,?,?,?)');
 $save->execute([$item['id'],json_encode($item,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$item['requester_id'],'',$placeId,'pending',$item['date_time']]);
}catch(Throwable $e){$saveError=$e;error_log('API mission create: '.$e->getMessage());}
finally{if($locked)imv_request_code_unlock($db);}
if($saveError)api_problem('store_unavailable','Requests are unavailable.',503);
try{require_once dirname(__DIR__,4).'/notification-center-helper.php';imv_notice_schema($db);imv_notice_request($db,[],$item);}catch(Throwable $e){error_log('API mission create notification: '.$e->getMessage());}
api_response(['ok'=>true,'mission'=>['id'=>$item['id'],'status'=>'pending','place_title'=>$item['place_title'],'scheduled_at'=>$item['date_time'],'meeting_point'=>$item['meeting_point']]],201);
