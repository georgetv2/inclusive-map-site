<?php
$method=$_SERVER['REQUEST_METHOD'];$action=$_GET['action']??'';
if(!is_string($action)||strlen($action)>32)iv_reply(['error'=>'not_found'],404);
if(defined('IV_SITE_CONTEXT')&&!in_array($action,['boot','place','mine','submission','start','save','submit','cancel','restore','upload','remove-photo'],true)&&!(defined('IV_MOBILE_CONTEXT')&&in_array($action,['new-place-start','new-place-submission','new-place-save','new-place-submit','new-place-cancel','new-place-restore','address'],true)))iv_reply(['error'=>'not_found'],404);
try{
 $db=iv_db();$user=iv_current();
 if($method==='GET'){
  if($action==='boot'){
   if(defined('IV_SITE_CONTEXT'))iv_reply(['user'=>$user?['id'=>(string)$user['id'],'name'=>$user['full_name']??$user['username']??'']:null,'csrf'=>$_SESSION['verify_csrf'],'places'=>[],'categories'=>defined('IV_MOBILE_CONTEXT')&&$user?MapsStore::read('categories.json'):[],'mapToken'=>'']);
   if(!$user)iv_reply(['user'=>null,'csrf'=>$_SESSION['verify_csrf'],'places'=>[],'categories'=>[],'mapToken'=>'']);
   $places=[];foreach(MapsStore::read('osm_places.json')as $p){if(!iv_checkable($p))continue;$lat=(float)($p['lat']??0);$lng=(float)($p['lng']??0);if(!$lat||!$lng)continue;$places[]=['id'=>(string)$p['id'],'titleGE'=>$p['titleGE']??'','titleEN'=>$p['titleEN']??'','addressGE'=>$p['addressGE']??'','addressEN'=>$p['addressEN']??'','category'=>$p['category']??'','lat'=>$lat,'lng'=>$lng];}
   $mapScript=(string)file_get_contents($mainRoot.'/js/map.js');preg_match("/mapboxgl\\.accessToken\\s*=\\s*'([^']+)'/",$mapScript,$match);
   iv_reply(['user'=>$user?['id'=>(string)$user['id'],'name'=>$user['full_name']??$user['username']??'']:null,'csrf'=>$_SESSION['verify_csrf'],'places'=>$places,'categories'=>MapsStore::read('categories.json'),'mapToken'=>$match[1]??'']);
  }
  if($action==='place'){
   if(!$user)iv_reply(['error'=>'unauthorized'],401);
   $place = iv_require_checkable(iv_place($db, (string)($_GET['id'] ?? '')));
   $place['visibleAccess'] = iv_visible_sections($place);
   iv_reply(['place'=>$place]);
  }
  if(!$user)iv_reply(['error'=>'unauthorized'],401);
  if($action==='check'){
   $place=iv_require_checkable(iv_place($db,(string)($_GET['id']??'')));
   $enabled=iv_visible_sections($place);
   if(!$enabled)throw new DomainException('no_access_checks');
   $id=iv_open_submission_id($db,(string)$user['id'],(string)$place['id'],'',iv_activity_source(false));
   iv_reply(['submissionId'=>$id,'visibleAccess'=>$enabled]);
  }
  if($action==='address'&&defined('IV_MOBILE_CONTEXT')){
   require_once $mainRoot.'/security-controls.php';
   if(!maps_security_reserve('verification-address',[['user:'.$user['id'],60,3600]]))iv_reply(['error'=>'rate_limited'],429);
   $lat=filter_var($_GET['lat']??null,FILTER_VALIDATE_FLOAT);
   $lng=filter_var($_GET['lng']??null,FILTER_VALIDATE_FLOAT);
   if($lat===false||$lng===false||abs($lat)>85.051129||abs($lng)>180)throw new InvalidArgumentException('invalid_location');
   preg_match("/mapboxgl\\.accessToken\\s*=\\s*'([^']+)'/",(string)file_get_contents($mainRoot.'/js/map.js'),$match);
   if(empty($match[1]))iv_reply(['address'=>'']);
   $url='https://api.mapbox.com/search/geocode/v6/reverse?'.http_build_query(['latitude'=>$lat,'longitude'=>$lng,'language'=>($_GET['language']??'')==='en'?'en':'ka','types'=>'address','permanent'=>'true','access_token'=>$match[1]]);
   $request=curl_init($url);curl_setopt_array($request,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT=>8]);
   $body=curl_exec($request);
   $data=is_string($body)?json_decode($body,true):null;
   iv_reply(['address'=>(string)($data['features'][0]['properties']['full_address']??'')]);
  }
  if ($action === 'mine') {
   $source = iv_activity_source(($_GET['programme'] ?? '') === '1');
   $pageSize=max(1,min(80,(int)($_GET['limit']??80)));
   $pageOffset=max(0,min(100000,(int)($_GET['offset']??0)));
   // Opening the form reserves a draft for autosave and photo uploads. Only show it once it contains input.
   $q = $db->prepare("SELECT v.id,v.place_id,v.status,v.version,v.created_at,v.updated_at,v.payload,
     JSON_UNQUOTE(JSON_EXTRACT(p.payload,'$.titleGE')) AS titleGE,
     JSON_UNQUOTE(JSON_EXTRACT(p.payload,'$.titleEN')) AS titleEN
     FROM place_verifications v INNER JOIN places p ON BINARY p.id=BINARY v.place_id AND p.active=1
     WHERE v.user_id=? AND COALESCE(p.category,'')<>'parking'
     AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(v.payload,'$.source')),'verify')=?
     AND (?='verify' OR v.status IN ('pending','approved','rejected','changes_requested'))
     AND (
       v.status NOT IN ('draft','cancelled')
       OR JSON_SEARCH(v.payload,'one','%', '', '$.sections.*.answers.*') IS NOT NULL
       OR COALESCE(TRIM(JSON_UNQUOTE(JSON_EXTRACT(v.payload,'$.sections.entrance.comment'))),'')<>''
       OR COALESCE(TRIM(JSON_UNQUOTE(JSON_EXTRACT(v.payload,'$.sections.interior.comment'))),'')<>''
       OR COALESCE(TRIM(JSON_UNQUOTE(JSON_EXTRACT(v.payload,'$.sections.restroom.comment'))),'')<>''
       OR COALESCE(TRIM(JSON_UNQUOTE(JSON_EXTRACT(v.payload,'$.sections.parking.comment'))),'')<>''
       OR EXISTS (
         SELECT 1 FROM place_photos photo
         WHERE photo.place_id=CAST(p.id AS UNSIGNED) AND photo.status='verification_pending'
         AND JSON_UNQUOTE(JSON_EXTRACT(photo.payload,'$.verification_id'))=v.id
       )
     )
     ORDER BY v.updated_at DESC,v.id DESC LIMIT ? OFFSET ?");
   $q->bindValue(1, (string)$user['id']);
   $q->bindValue(2, $source);
   $q->bindValue(3, $source);
   $q->bindValue(4, $pageSize + 1, PDO::PARAM_INT);
   $q->bindValue(5, $pageOffset, PDO::PARAM_INT);
   $q->execute();
   $rows=[];$hasMore=false;
   foreach($q as $row){
    if(count($rows)===$pageSize){$hasMore=true;break;}
    $data=json_decode($row['payload'],true)?:[];
    unset($row['payload']);
    $row['title']=$data['place_title']??$row['place_id'];
    $row['reason']=$data['moderation']['reason']??'';
    $row['section']=$data['section']??'';
    $row['source']=$source;
    $row['submitted_at']=$data['submitted_at']??($row['status']==='draft'?null:$row['created_at']);
    $rows[]=$row;
   }
   $newPlaces=[];$newPlacesHasMore=false;
   if($source==='verify'){
    $q=$db->prepare('SELECT id,status,place_id,payload,created_at,updated_at FROM verification_new_places WHERE user_id=? ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?');
    $q->bindValue(1, (string)$user['id']);
    $q->bindValue(2, $pageSize + 1, PDO::PARAM_INT);
    $q->bindValue(3, $pageOffset, PDO::PARAM_INT);
    $q->execute();
    foreach($q as $proposal){if(count($newPlaces)===$pageSize){$newPlacesHasMore=true;break;}$proposal['data']=json_decode($proposal['payload'],true);unset($proposal['payload']);$newPlaces[]=$proposal;}
   }
   iv_reply(['submissions'=>$rows,'newPlaces'=>$newPlaces,'hasMore'=>$hasMore,'nextOffset'=>$pageOffset+count($rows),'newPlacesHasMore'=>$newPlacesHasMore]);
  }
  if(in_array($action,['submission','new-place-submission'],true)){
   $id=iv_input_submission_id($_GET['id']??null);$uid=(string)$user['id'];
   if($action==='new-place-submission')$row=iv_new_place_submission($db,$id,$uid);
   else{
    $row=iv_submission($db,$id,$uid);
    if(($row['data']['source']??'verify')!==iv_activity_source(($_GET['programme']??'')==='1'))throw new DomainException('submission_not_found');
    $place = iv_require_checkable(iv_place($db, $row['place_id']));
    $row['visibleAccess'] = iv_scoped_sections(iv_visible_sections($place), (string)($row['data']['section'] ?? ''));
   }
   $row['photos']=array_map(static fn($p)=>['id'=>$p['id'],'category'=>$p['category'],'status'=>$p['status'],'url'=>(defined('IV_SITE_CONTEXT')?'/accessibility-contribution-photo.php?id=':'photo.php?id=').$p['id']],iv_photos($db,$row['id']));
   iv_reply(['submission'=>$row]);
  }
  iv_reply(['error'=>'not_found'],404);
 }
 if($method!=='POST')iv_reply(['error'=>'method_not_allowed'],405);
 iv_csrf();if(!$user)iv_reply(['error'=>'unauthorized'],401);
 require_once $mainRoot.'/security-controls.php';
 if(!maps_security_reserve('verification-write',[['user:'.$user['id'],240,3600],['ip:'.($_SERVER['REMOTE_ADDR']??''),600,3600]]))iv_reply(['error'=>'rate_limited'],429);
 if($action==='logout'){unset($_SESSION['user_id'],$_SESSION['auth_time']);session_regenerate_id(true);iv_reply(['ok'=>true]);}
 if($action==='upload'){
  $id=iv_input_submission_id($_POST['id']??null);$category=$_POST['category']??'';
  if(!is_string($category)||(!isset(iv_fields()[$category])&&!($category==='place'&&($_POST['kind']??'')==='new_place')))throw new InvalidArgumentException('invalid_category');
  $q=$db->prepare('SELECT GET_LOCK(?,10)');$q->execute(['iv_upload_'.$id]);if(!$q->fetchColumn())throw new RuntimeException('busy');
  try{$newPlace=($_POST['kind']??'')==='new_place';$row=$newPlace?iv_new_place_submission($db,$id,(string)$user['id']):iv_submission($db,$id,(string)$user['id']);if(!$newPlace&&($row['data']['source']??'verify')!==iv_activity_source(($_POST['programme']??'')==='1'))throw new DomainException('submission_not_found');if(!$newPlace&&!empty($row['data']['section'])&&$row['data']['section']!==$category)throw new InvalidArgumentException('invalid_category');if(!$newPlace)$place=iv_require_checkable(iv_place($db,$row['place_id']));if(!in_array($row['status'],['draft','changes_requested'],true))throw new DomainException('submission_locked');
   $enabled = $newPlace ? $row['visibleAccess'] : iv_visible_sections($place);
   if (!($newPlace && $category === 'place') && !in_array($category, $enabled, true)) {
    throw new DomainException('no_access_checks');
   }
   $photos=iv_photos($db,$id);$count=count(array_filter($photos,static fn($p)=>$p['category']===$category&&$p['status']==='verification_pending'));
   if($count>=6)throw new InvalidArgumentException('photo_limit');
   if(!imv_image_storage_config(true))throw new RuntimeException('Cloudflare private storage unavailable');
   $record=place_photo_save_upload($_FILES['photo']??[],(int)$row['place_id'],$category,(string)$user['id'],false,false,$id);
  }finally{$q=$db->prepare('SELECT RELEASE_LOCK(?)');$q->execute(['iv_upload_'.$id]);}
  iv_reply(['photo'=>['id'=>$record['id'],'category'=>$category,'status'=>$record['status'],'url'=>(defined('IV_SITE_CONTEXT')?'/accessibility-contribution-photo.php?id=':'photo.php?id=').$record['id']]],201);
 }
 $raw=(string)file_get_contents('php://input',false,null,0,20001);if(strlen($raw)>20000)iv_reply(['error'=>'too_large'],413);
 $body=json_decode($raw,true,32,JSON_THROW_ON_ERROR);if(!is_array($body))throw new InvalidArgumentException('invalid_body');
 if(in_array($action,['new-place','new-place-start','new-place-save','new-place-submit','new-place-cancel','new-place-restore','save','submit','cancel','restore','remove-photo'],true)){
  $body['id']=iv_input_submission_id($body['id']??null);
 }
 if(isset($body['sections'])&&!is_array($body['sections']))throw new InvalidArgumentException('invalid_answers');
 if($action==='remove-photo')$body['photo_id']=iv_input_submission_id($body['photo_id']??null);
 if(in_array($action,['new-place','new-place-start'],true)){if(!maps_security_reserve('verification-new-place',[['user:'.$user['id'],20,86400],['ip:'.($_SERVER['REMOTE_ADDR']??''),40,86400]]))iv_reply(['error'=>'rate_limited'],429);$proposal=iv_new_place_create($db,(string)$user['id'],$body,MapsStore::read('categories.json'),$action==='new-place-start');if($action==='new-place-start')iv_reply(['submission'=>iv_new_place_submission($db,$proposal['id'],(string)$user['id'])],201);iv_reply(['request'=>['id'=>$proposal['id'],'status'=>$proposal['status']]],201);}
 if(in_array($action,['new-place-save','new-place-submit','new-place-cancel','new-place-restore'],true))iv_reply(['submission'=>iv_new_place_save($db,(string)$user['id'],$body,substr($action,10))]);
 if(in_array($action,['save','submit','cancel','restore','remove-photo'],true)&&!($action==='remove-photo'&&($body['kind']??'')==='new_place')){
  $row=iv_submission($db,(string)($body['id']??''),(string)$user['id']);
  if(($row['data']['source']??'verify')!==iv_activity_source(($body['programme']??false)===true))throw new DomainException('submission_not_found');
 }
 if(in_array($action,['cancel','restore'],true))iv_reply(['submission'=>iv_cancel($db,(string)$user['id'],$body,$action==='restore')]);
 if($action==='remove-photo'){
  $removeId=(string)($body['id']??'');$q=$db->prepare('SELECT GET_LOCK(?,10)');$q->execute(['iv_upload_'.$removeId]);if(!$q->fetchColumn())throw new RuntimeException('busy');
  try{$row=($body['kind']??'')==='new_place'?iv_new_place_submission($db,$removeId,(string)$user['id']):iv_submission($db,$removeId,(string)$user['id']);if(!in_array($row['status'],['draft','changes_requested'],true))throw new DomainException('submission_locked');
  $found=false;place_photo_update(function(&$records)use($row,$body,&$found){foreach($records as &$photo){if(($photo['id']??'')===(string)($body['photo_id']??'')&&($photo['verification_id']??'')===$row['id']&&($photo['status']??'')==='verification_pending'){$photo['status']='verification_removed';$found=true;break;}}});
  if(!$found)throw new DomainException('photo_not_found');
  }finally{$q=$db->prepare('SELECT RELEASE_LOCK(?)');$q->execute(['iv_upload_'.$removeId]);}iv_reply(['ok'=>true]);
 }
 if($action==='start'){
  $place=iv_require_checkable(iv_place($db,(string)($body['place_id']??'')));$uid=(string)$user['id'];$lock='iv_start_'.substr(hash('sha256',$uid),0,32);$q=$db->prepare('SELECT GET_LOCK(?,10)');$q->execute([$lock]);if(!$q->fetchColumn())throw new RuntimeException('busy');
  try{
   $section=defined('IV_SITE_CONTEXT')?(string)($body['section']??''):'';
   if($section!==''&&!isset(iv_fields()[$section]))throw new InvalidArgumentException('invalid_category');
   $enabled = iv_scoped_sections(iv_visible_sections($place), $section);
   if (!$enabled) throw new DomainException('no_access_checks');
   $source=iv_activity_source(($body['programme']??false)===true);
   $id=iv_open_submission_id($db,$uid,(string)$place['id'],$section,$source);
   if(!$id){$id=bin2hex(random_bytes(16));$data=['source'=>$source,'section'=>$section,'sections'=>iv_answers([]),'language'=>($body['language']??'ka')==='en'?'en':'ka','place_title'=>$place['titleGE']??$place['titleEN']??''];$db->prepare("INSERT INTO place_verifications(id,user_id,place_id,payload,created_at,updated_at) VALUES(?,?,?,?,UTC_TIMESTAMP(),UTC_TIMESTAMP())")->execute([$id,$uid,(string)$place['id'],iv_json($data)]);}
   $submission=iv_submission($db,(string)$id,$uid);
  }finally{$q=$db->prepare('SELECT RELEASE_LOCK(?)');$q->execute([$lock]);}
  iv_reply(['submission'=>$submission+['visibleAccess'=>$enabled]]);
 }
 if(in_array($action,['save','submit'],true))iv_reply(['submission'=>iv_save($db,(string)$user['id'],$body,$action==='submit')]);
 iv_reply(['error'=>'not_found'],404);
}catch(InvalidArgumentException|JsonException $e){iv_reply(['error'=>$e instanceof JsonException?'invalid_body':$e->getMessage()],422);}
catch(DomainException $e){iv_reply(['error'=>$e->getMessage()],409);}
catch(Throwable $e){error_log('Verification: '.$e->getMessage());iv_reply(['error'=>'temporarily_unavailable'],503);}
