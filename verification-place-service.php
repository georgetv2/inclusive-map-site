<?php
declare(strict_types=1);
require_once __DIR__.'/verification-service.php';
require_once __DIR__.'/security-controls.php';
function iv_new_place_schema(PDO $db): void {
    $db->exec("CREATE TABLE IF NOT EXISTS verification_new_places (id CHAR(32) PRIMARY KEY,user_id VARCHAR(100) NOT NULL,status VARCHAR(24) NOT NULL DEFAULT 'pending',payload LONGTEXT NOT NULL,place_id VARCHAR(64) NULL,created_at DATETIME NOT NULL,updated_at DATETIME NOT NULL,INDEX owner_status(user_id,status),INDEX moderation(status,created_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}
function iv_new_place_input(array $body,array $categories): array {
    $title=$body['title']??'';$address=$body['address']??'';$category=$body['category']??'';
    if(!is_string($title)||!is_string($address)||!is_string($category)||!is_array($body['contact']??[]))throw new InvalidArgumentException('invalid_place_details');
    $title=trim($title);$address=trim($address);
    if(mb_strlen($title)<2||mb_strlen($title)>150||mb_strlen($address)<2||mb_strlen($address)>250)throw new InvalidArgumentException('invalid_place_details');
    $allowed=array_column(array_filter($categories,static fn($c)=>!in_array((string)$c['id'],['parking','barrier'],true)),'id');
    if(!in_array($category,$allowed,true))throw new InvalidArgumentException('invalid_category');
    $lat=$body['lat']??null;$lng=$body['lng']??null;
    if(!is_numeric($lat)||!is_numeric($lng)||!is_finite((float)$lat)||!is_finite((float)$lng)||abs((float)$lat)>85.051129||abs((float)$lng)>180)throw new InvalidArgumentException('invalid_location');
    $contact=[];foreach(['phone'=>60,'email'=>254,'website'=>500]as $key=>$limit){$value=$body['contact'][$key]??'';if(!is_string($value)||mb_strlen($value)>$limit)throw new InvalidArgumentException('invalid_contact');$contact[$key]=trim($value);}
    if($contact['phone']!==''&&(!preg_match('/^[+0-9().\s-]+$/',$contact['phone'])||strlen(preg_replace('/\D/','',$contact['phone']))<5||strlen(preg_replace('/\D/','',$contact['phone']))>20))throw new InvalidArgumentException('invalid_contact');
    if($contact['email']!==''&&!filter_var($contact['email'],FILTER_VALIDATE_EMAIL))throw new InvalidArgumentException('invalid_contact');
    $contact['website'] = maps_security_external_site_url($contact['website'], true, 508);
    if ($contact['website'] === null) throw new InvalidArgumentException('invalid_contact');
    return ['title'=>$title,'address'=>$address,'category'=>$category,'lat'=>(float)$lat,'lng'=>(float)$lng,'language'=>($body['language']??'ka')==='en'?'en':'ka','contact'=>$contact];
}
function iv_new_place_create(PDO $db,string $user,array $body,array $categories,bool $draft=false): array {
    $id=(string)($body['id']??'');if(!preg_match('/^[a-f0-9]{32}$/',$id))throw new InvalidArgumentException('invalid_submission');
    $data=iv_new_place_input($body,$categories);$data['sections']=iv_visible_answers((array)($body['sections']??[]),iv_visible_sections($data,$categories));$data['place_title']=$data['title'];$data['_version']=1;$lock='iv_new_'.substr(hash('sha256',$user),0,32);$q=$db->prepare('SELECT GET_LOCK(?,10)');$q->execute([$lock]);if(!$q->fetchColumn())throw new RuntimeException('busy');
    try{
        $q=$db->prepare('SELECT id,user_id,status,place_id,created_at,updated_at,payload FROM verification_new_places WHERE id=?');$q->execute([$id]);$existing=$q->fetch();
        if($existing){if((string)$existing['user_id']!==$user)throw new DomainException('submission_not_found');return $existing;}
        $q=$db->prepare('SELECT id FROM place_verifications WHERE id=?');$q->execute([$id]);if($q->fetchColumn())throw new DomainException('invalid_submission');
        $q=$db->prepare("SELECT id FROM verification_new_places WHERE user_id=? AND status='pending' AND JSON_UNQUOTE(JSON_EXTRACT(payload,'$.title'))=? AND ABS(CAST(JSON_UNQUOTE(JSON_EXTRACT(payload,'$.lat')) AS DECIMAL(12,7))-?)<0.0003 AND ABS(CAST(JSON_UNQUOTE(JSON_EXTRACT(payload,'$.lng')) AS DECIMAL(12,7))-?)<0.0003 LIMIT 1");$q->execute([$user,$data['title'],$data['lat'],$data['lng']]);if($q->fetchColumn())throw new DomainException('duplicate_place_request');
        $db->prepare('INSERT INTO verification_new_places(id,user_id,status,payload,created_at,updated_at) VALUES(?,?,?,?,UTC_TIMESTAMP(),UTC_TIMESTAMP())')->execute([$id,$user,$draft?'draft':'pending',iv_json($data)]);
        return ['id'=>$id,'status'=>$draft?'draft':'pending','place_id'=>null,'payload'=>iv_json($data)];
    }finally{$q=$db->prepare('SELECT RELEASE_LOCK(?)');$q->execute([$lock]);}
}
function iv_new_place_moderate(PDO $db,string $id,string $decision,string $actor,array $selected=[],array $photoIds=[],string $coverPhotoId=''): ?string {
    if(!preg_match('/^[a-f0-9]{32}$/',$id)||!in_array($decision,['approved','rejected'],true))throw new InvalidArgumentException('invalid_decision');
    $locks=[];$published=[];$pendingCopies=[];
    try{
        foreach(['ih_edit_places','ih_store_places','ih_store_place_photos','iv_upload_'.$id]as $lock){$q=$db->prepare('SELECT GET_LOCK(?,10)');$q->execute([$lock]);if(!$q->fetchColumn())throw new RuntimeException('busy');$locks[]=$lock;}
        $db->beginTransaction();$q=$db->prepare('SELECT * FROM verification_new_places WHERE id=? FOR UPDATE');$q->execute([$id]);$row=$q->fetch();if(!$row||$row['status']!=='pending')throw new DomainException('submission_locked');
        $data=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);$placeId=null;
        if($decision==='approved'){
            $input=iv_new_place_input($data,MapsStore::read('categories.json'));
            $q=$db->prepare("SELECT id FROM places WHERE active=1 AND JSON_UNQUOTE(JSON_EXTRACT(payload,'$.titleGE'))=? AND ABS(lat-?)<0.0003 AND ABS(lng-?)<0.0003 LIMIT 1");$q->execute([$input['title'],$input['lat'],$input['lng']]);if($q->fetchColumn())throw new DomainException('duplicate_existing_place');
            $placeId=(string)((int)$db->query('SELECT COALESCE(MAX(CAST(id AS UNSIGNED)),0) FROM places')->fetchColumn()+1);
            $place=['id'=>(int)$placeId,'titleGE'=>$input['title'],'titleEN'=>$input['language']==='en'?$input['title']:'','addressGE'=>$input['address'],'addressEN'=>$input['language']==='en'?$input['address']:'','category'=>$input['category'],'lat'=>$input['lat'],'lng'=>$input['lng'],'features'=>[],'verified'=>false,'details'=>[],'source'=>'verify','googleMapsLink'=>'https://www.google.com/maps/search/?api=1&query='.$input['lat'].','.$input['lng']];
            $allowed=array_merge(array_merge(...array_values(iv_fields())),array_map(static fn($key)=>'comment:'.$key,array_keys(iv_fields())),['contact:phone','contact:email','contact:website']);foreach($selected as $field)if(!in_array($field,$allowed,true))throw new InvalidArgumentException('invalid_field');
            if(!empty($data['sections']))$place=iv_apply($place,iv_answers($data['sections']),$selected,$data['language']??'ka',(new DateTimeImmutable('now',new DateTimeZone('Asia/Tbilisi')))->format('Y-m-d'));
            foreach(['phone','email','website']as $key)if(in_array('contact:'.$key,$selected,true)&&$input['contact'][$key]!=='')$place[$key]=$input['contact'][$key];
            $byId=[];foreach(iv_photos($db,$id)as $photo)$byId[$photo['id']]=$photo;if($coverPhotoId!==''){if(!isset($byId[$coverPhotoId])||$byId[$coverPhotoId]['category']!=='place'||$byId[$coverPhotoId]['status']!=='verification_pending')throw new InvalidArgumentException('invalid_cover_photo');$photoIds=array_values(array_unique(array_merge($photoIds,[$coverPhotoId])));}
            foreach($photoIds as $photoId){
                if(!isset($byId[$photoId])||$byId[$photoId]['status']!=='verification_pending')throw new InvalidArgumentException('invalid_photo');
                $photo=$byId[$photoId];
                if(!place_photo_r2_config())throw new RuntimeException('Cloudflare photo storage unavailable');
                $photo['place_id']=(int)$placeId;
                $photo['is_cover']=$photoId===$coverPhotoId;
                $published[]=[$photoId,$photo['extension']];
                $pendingCopies[]=$photo;
                place_photo_publish_to_r2($photo,place_photo_pending_dir());
                $photo['status']='approved';
                $photo['approved_at']=gmdate('c');
                $db->prepare('UPDATE place_photos SET place_id=?,status=?,payload=? WHERE id=?')->execute([$placeId,'approved',iv_json($photo),$photoId]);
            }
            $db->prepare('INSERT INTO places(id,payload,category,lat,lng,verified,active) VALUES(?,?,?,?,?,0,1)')->execute([$placeId,iv_json($place),$input['category'],$input['lat'],$input['lng']]);
        }
        $data['moderation']=['actor'=>$actor,'at'=>gmdate('c'),'fields'=>$selected,'photos'=>$photoIds];$db->prepare('UPDATE verification_new_places SET status=?,place_id=?,payload=?,updated_at=UTC_TIMESTAMP() WHERE id=?')->execute([$decision,$placeId,iv_json($data),$id]);$db->commit();
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();foreach($published as [$photoId,$extension])foreach(['full','thumb']as $variant){try{place_photo_r2_request('DELETE',$photoId.'-'.$variant.'.'.$extension);}catch(Throwable $cleanup){error_log('New place photo cleanup failed');}}throw $e;}finally{foreach(array_reverse($locks)as $lock){$q=$db->prepare('SELECT RELEASE_LOCK(?)');$q->execute([$lock]);}}
    place_photo_remove_pending_r2_copies($pendingCopies);
    return $placeId;
}

function iv_new_place_submission(PDO $db,string $id,string $user,bool $lock=false): array {
    $q=$db->prepare('SELECT * FROM verification_new_places WHERE id=? AND user_id=?'.($lock?' FOR UPDATE':''));$q->execute([$id,$user]);$row=$q->fetch();if(!$row)throw new DomainException('submission_not_found');
    $row['data']=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);unset($row['payload']);$row['data']['sections']=iv_answers((array)($row['data']['sections']??[]));$row['data']['place_title']=$row['data']['title'];$row['version']=(int)($row['data']['_version']??1);$row['kind']='new_place';$row['visibleAccess']=iv_visible_sections($row['data']);return $row;
}
function iv_new_place_save(PDO $db,string $user,array $body,string $action='save'): array {
    $id=(string)($body['id']??'');if(!preg_match('/^[a-f0-9]{32}$/',$id))throw new InvalidArgumentException('invalid_submission');$q=$db->prepare('SELECT GET_LOCK(?,10)');$q->execute(['iv_upload_'.$id]);if(!$q->fetchColumn())throw new RuntimeException('busy');
    try{$db->beginTransaction();$row=iv_new_place_submission($db,$id,$user,true);if((int)($body['version']??0)!==$row['version'])throw new DomainException('version_conflict');
        $data=$row['data'];$status=$row['status'];
        if($action==='restore'){if($status!=='cancelled')throw new DomainException('submission_locked');$status='draft';}
        else{if($status!=='draft')throw new DomainException('submission_locked');if($action==='cancel')$status='cancelled';else{
            if(isset($body['place']))$data=array_replace($data,iv_new_place_input((array)$body['place'],MapsStore::read('categories.json')));
            if(isset($body['sections'])||$action==='submit'){
                $enabled = iv_visible_sections($data);
                $data['sections'] = iv_visible_answers((array)($body['sections'] ?? $data['sections']), $enabled,
                    $action === 'submit' ? [] : $data['sections']);
            }
            if($action==='submit'){if(($body['rights_confirmed']??null)!==true)throw new InvalidArgumentException('check_and_confirm');$status='pending';$data['submitted_at']=gmdate('c');}
        }}
        $data['_version']=$row['version']+1;$data['place_title']=$data['title'];$db->prepare('UPDATE verification_new_places SET status=?,payload=?,updated_at=UTC_TIMESTAMP() WHERE id=?')->execute([$status,iv_json($data),$id]);$db->commit();return iv_new_place_submission($db,$id,$user);
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}finally{$q=$db->prepare('SELECT RELEASE_LOCK(?)');$q->execute(['iv_upload_'.$id]);}
}
