<?php
declare(strict_types=1);
require_once __DIR__.'/app/Data/MapsStore.php';
require_once __DIR__.'/place-photo-storage.php';
require_once __DIR__.'/app/Support/VenueAccessVisibility.php';

function iv_schema(PDO $db): void {
    static $ready=false;if($ready)return;
    $db->exec("CREATE TABLE IF NOT EXISTS place_verifications (id CHAR(32) PRIMARY KEY,user_id VARCHAR(100) NOT NULL,place_id VARCHAR(64) NOT NULL,status VARCHAR(24) NOT NULL DEFAULT 'draft',version INT NOT NULL DEFAULT 1,payload LONGTEXT NOT NULL,created_at DATETIME NOT NULL,updated_at DATETIME NOT NULL,INDEX owner_status(user_id,status),INDEX queue_status(status,updated_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS verification_auth_codes (code_hash CHAR(64) PRIMARY KEY,user_id VARCHAR(100) NOT NULL,state_hash CHAR(64) NOT NULL,credential_hash CHAR(64) NOT NULL,expires_at BIGINT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS verification_audit (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,submission_id CHAR(32) NOT NULL,actor VARCHAR(120) NOT NULL,action VARCHAR(30) NOT NULL,payload LONGTEXT NOT NULL,created_at DATETIME NOT NULL,INDEX submission(submission_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");$ready=true;
}
function iv_fields(): array {return ['entrance'=>['step_free','ramp'],'interior'=>['interior'],'restroom'=>['restroom'],'parking'=>['parking_exists','parking']];}
function iv_json(array $value): string {return json_encode($value,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);}
function iv_place(PDO $db,string $id,bool $lock=false): array {
    $q=$db->prepare('SELECT payload FROM places WHERE id=? AND active=1'.($lock?' FOR UPDATE':''));$q->execute([$id]);$p=json_decode((string)$q->fetchColumn(),true);if(!is_array($p))throw new DomainException('place_not_found');return $p;
}
function iv_checkable(array $place): bool {return ($place['category']??'')!=='parking';}
function iv_require_checkable(array $place): array {if(!iv_checkable($place))throw new DomainException('place_not_checkable');return $place;}
function iv_visible_sections(array $place, ?array $categories = null): array {
    $categories ??= MapsStore::read('categories.json');
    return MapsVenueAccessVisibility::forPlace($place, array_column($categories, null, 'id'));
}
function iv_scoped_sections(array $enabled, string $section): array {
    return $section === '' ? $enabled : array_values(array_intersect($enabled, [$section]));
}
function iv_visible_answers(array $input, array $enabled, array $previous = []): array {
    $enabled = array_fill_keys($enabled, true);
    return array_replace(
        iv_answers([]),
        array_diff_key($previous, $enabled),
        array_intersect_key(iv_answers(array_intersect_key($input, $enabled)), $enabled)
    );
}
function iv_user(PDO $db,string $id): ?array {$q=$db->prepare('SELECT payload FROM users WHERE id=?');$q->execute([$id]);$u=json_decode((string)$q->fetchColumn(),true);return is_array($u)?$u:null;}
function iv_open_submission_id(PDO $db, string $user, string $place, string $section, string $source): ?string {
    $q=$db->prepare("SELECT id FROM place_verifications WHERE user_id=? AND place_id=? AND status IN ('draft','changes_requested','pending') AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload,'$.section')),'')=? AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload,'$.source')),'verify')=? ORDER BY updated_at DESC,id DESC LIMIT 1");
    $q->execute([$user,$place,$section,$source]);
    $id=$q->fetchColumn();
    return $id === false ? null : (string)$id;
}
function iv_submission(PDO $db,string $id,?string $owner=null,bool $lock=false): array {
    $q=$db->prepare('SELECT * FROM place_verifications WHERE id=?'.($owner!==null?' AND user_id=?':'').($lock?' FOR UPDATE':''));$q->execute($owner!==null?[$id,$owner]:[$id]);$row=$q->fetch();if(!$row)throw new DomainException('submission_not_found');$row['data']=json_decode($row['payload'],true,512,JSON_THROW_ON_ERROR);unset($row['payload']);return $row;
}
function iv_answers(array $input): array {
    $result=[];foreach(iv_fields() as $section=>$fields){$value=$input[$section]??[];if(!is_array($value)||!is_array($value['answers']??[]))throw new InvalidArgumentException('invalid_answers');$answers=array_fill_keys($fields,null);
        foreach($fields as $key){$answer=$value['answers'][$key]??null;if($answer!==null&&!in_array($answer,['yes','no','unknown','na'],true))throw new InvalidArgumentException('invalid_answer');if($answer!==null)$answers[$key]=$answer;}
        $comment=$value['comment']??'';if(!is_string($comment)||mb_strlen($comment)>700)throw new InvalidArgumentException('comment_too_long');
        $result[$section]=['answers'=>$answers,'comment'=>trim($comment)];
    }return $result;
}
function iv_photos(PDO $db,string $id): array {
    $q=$db->prepare("SELECT payload FROM place_photos WHERE JSON_UNQUOTE(JSON_EXTRACT(payload,'$.verification_id'))=?");$q->execute([$id]);return array_map(static fn($v)=>json_decode($v,true,512,JSON_THROW_ON_ERROR),$q->fetchAll(PDO::FETCH_COLUMN));
}
function iv_audit(PDO $db,string $id,string $actor,string $action,array $data=[]): void {$db->prepare('INSERT INTO verification_audit(submission_id,actor,action,payload,created_at) VALUES(?,?,?,?,UTC_TIMESTAMP())')->execute([$id,$actor,$action,iv_json($data)]);}
function iv_save(PDO $db,string $user,array $body,bool $submit=false): array {
    $id=(string)($body['id']??'');if(!preg_match('/^[a-f0-9]{32}$/',$id))throw new InvalidArgumentException('invalid_submission');
    $language=($body['language']??'ka')==='en'?'en':'ka';
    $lock=$db->prepare('SELECT GET_LOCK(?,10)');$lock->execute(['iv_upload_'.$id]);if(!$lock->fetchColumn())throw new RuntimeException('busy');
    $db->beginTransaction();try{
        $row=iv_submission($db,$id,$user,true);$place=iv_require_checkable(iv_place($db,$row['place_id']));if(!in_array($row['status'],['draft','changes_requested'],true))throw new DomainException('submission_locked');
        if((int)($body['version']??0)!==(int)$row['version'])throw new DomainException('version_conflict');
        $enabled = iv_scoped_sections(iv_visible_sections($place), (string)($row['data']['section'] ?? ''));
        if (!$enabled) throw new DomainException('no_access_checks');
        $sections = iv_visible_answers((array)($body['sections'] ?? []), $enabled, $submit ? [] : ($row['data']['sections'] ?? []));
        $count=0;foreach($enabled as $section)foreach($sections[$section]['answers']as $answer)if(in_array($answer,['yes','no','na'],true))$count++;
        if($submit&&($count===0||($body['rights_confirmed']??null)!==true))throw new InvalidArgumentException('check_and_confirm');
        $data=array_replace($row['data'],['sections'=>$sections,'language'=>$language]);if($submit)$data['submitted_at']=gmdate('c');
        $status=$submit?'pending':$row['status'];$db->prepare('UPDATE place_verifications SET payload=?,status=?,version=version+1,updated_at=UTC_TIMESTAMP() WHERE id=?')->execute([iv_json($data),$status,$id]);
        if($submit)iv_audit($db,$id,$user,'submitted');$db->commit();return iv_submission($db,$id,$user)+['visibleAccess'=>$enabled];
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}finally{$lock=$db->prepare('SELECT RELEASE_LOCK(?)');$lock->execute(['iv_upload_'.$id]);}
}
// Cancellation preserves the draft and private photos so it can be restored.
function iv_cancel(PDO $db,string $user,array $body,bool $restore=false): array {
    $id=(string)($body['id']??'');if(!preg_match('/^[a-f0-9]{32}$/',$id))throw new InvalidArgumentException('invalid_submission');
    $lock=$db->prepare('SELECT GET_LOCK(?,10)');$lock->execute(['iv_upload_'.$id]);if(!$lock->fetchColumn())throw new RuntimeException('busy');
    try{$db->beginTransaction();$row=iv_submission($db,$id,$user,true);
        if((int)($body['version']??0)!==(int)$row['version'])throw new DomainException('version_conflict');
        if($restore?$row['status']!=='cancelled':!in_array($row['status'],['draft','changes_requested'],true))throw new DomainException('submission_locked');
        $data=$row['data'];$status='cancelled';
        if($restore){$status=($data['cancellation']['previous_status']??'')==='changes_requested'?'changes_requested':'draft';unset($data['cancellation']);}
        else{$data['cancellation']=['previous_status'=>$row['status'],'at'=>gmdate('c')];}
        $db->prepare('UPDATE place_verifications SET status=?,payload=?,version=version+1,updated_at=UTC_TIMESTAMP() WHERE id=?')->execute([$status,iv_json($data),$id]);
        iv_audit($db,$id,$user,$restore?'restored':'cancelled');$db->commit();return iv_submission($db,$id,$user);
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}finally{$q=$db->prepare('SELECT RELEASE_LOCK(?)');$q->execute(['iv_upload_'.$id]);}
}
function iv_apply(array $place,array $sections,array $selected,string $language,string $date): array {
    $all=array_merge(...array_values(iv_fields()));$features=(array)($place['features']??[]);$lang=$language==='en'?'EN':'GE';
    $labels=['step_free'=>['უსაფეხურო შესასვლელი','Step-free entrance'],'ramp'=>['პანდუსი','Ramp'],'interior'=>['ეტლით გადაადგილება შიდა სივრცეში','Wheelchair circulation indoors'],'restroom'=>['ადაპტირებული საპირფარეშო','Accessible restroom'],'parking_exists'=>['საკუთარი პარკინგი','On-site parking'],'parking'=>['ადაპტირებული პარკინგი','Accessible parking']];
    foreach(iv_fields()as $section=>$fields){$lines=[];$changed=false;foreach($fields as $field){if(!in_array($field,$selected,true))continue;$answer=$sections[$section]['answers'][$field]??'unknown';if(!in_array($answer,['yes','no','na'],true))continue;
        $changed=true;
        $place['verificationChecks'][$field]=['answer'=>$answer,'checkedAt'=>$date];$yes=$answer==='yes';
        $access=['step_free'=>'entrance','restroom'=>'restroom','parking'=>'parking'][$field]??null;if($access!==null)$place['googleAccessibility'][$access]=$answer==='na'?null:$yes;
        $profile=['step_free'=>'entrance','ramp'=>'ramp','restroom'=>'toilet','parking'=>'parking'][$field]??null;if($profile!==null)$place['accessProfile'][$profile]=$yes?'yes':'no';
        $feature=['step_free'=>'wheelchair','ramp'=>'ramp','restroom'=>'toilet','parking'=>'parking'][$field]??null;
        if($feature!==null){$features=array_values(array_diff($features,[$feature]));if($yes)$features[]=$feature;}
        $lines[]=$labels[$field][$lang==='EN'?1:0].': '.($lang==='EN'?['yes'=>'Yes','no'=>'No','na'=>'Not applicable']:['yes'=>'კი','no'=>'არა','na'=>'არ აქვს'])[$answer];
    }
    $comment=trim((string)($sections[$section]['comment']??''));if($comment!==''&&in_array('comment:'.$section,$selected,true)){$lines[]=$comment;$place['details'][$section.'Comment'.$lang]=$comment;}
    if($changed){
        // Rebuild BOTH languages from all current answers, including fields not
        // selected in this submission. Comments remain in the approved evidence.
        foreach(['GE','EN'] as $locale){$current=[];foreach($fields as $field){$answer=$place['verificationChecks'][$field]['answer']??'unknown';if(!in_array($answer,['yes','no','na'],true))continue;$current[]=$labels[$field][$locale==='EN'?1:0].': '.($locale==='EN'?['yes'=>'Yes','no'=>'No','na'=>'Not applicable']:['yes'=>'კი','no'=>'არა','na'=>'არ აქვს'])[$answer];}if(!empty($place['details'][$section.'Comment'.$locale]))$current[]=$place['details'][$section.'Comment'.$locale];$place['details'][$section.$locale]=implode("\n",$current);}
        $place['details']['checkedAt']=$date;
    }elseif($lines){$place['details'][$section.$lang]=implode("\n",$lines);$place['details']['checkedAt']=$date;}}
    $place['features']=array_values(array_unique($features));return $place;
}

/** Publish the selected evidence and place fields together; no volunteer can call this path. */
function iv_moderate(PDO $db,string $id,int $version,string $actor,string $decision,array $selected,array $photoIds,string $reason): void {
    if(!in_array($decision,['approved','changes_requested','rejected'],true))throw new InvalidArgumentException('invalid_decision');
    if(mb_strlen($reason)>1000||($decision!=='approved'&&mb_strlen(trim($reason))<3))throw new InvalidArgumentException('reason_required');
    $allowed=array_merge(array_merge(...array_values(iv_fields())),array_map(static fn($key)=>'comment:'.$key,array_keys(iv_fields())));
    foreach($selected as $field)if(!in_array($field,$allowed,true))throw new InvalidArgumentException('invalid_field');
    $lock=$db->query("SELECT GET_LOCK('ih_store_place_photos',10)")->fetchColumn();if(!$lock)throw new RuntimeException('busy');
    $published=[];
    $pendingCopies=[];
    try{$db->beginTransaction();$row=iv_submission($db,$id,null,true);if($row['status']!=='pending'||(int)$row['version']!==$version)throw new DomainException('version_conflict');
        $place=iv_require_checkable(iv_place($db,$row['place_id'],true));$photos=iv_photos($db,$id);$byId=[];foreach($photos as $photo)$byId[$photo['id']]=$photo;
        foreach($photoIds as $photoId)if(!isset($byId[$photoId])||($byId[$photoId]['status']??'')!=='verification_pending')throw new InvalidArgumentException('invalid_photo');
        if($decision==='approved'&&!$selected&&!$photoIds)throw new InvalidArgumentException('nothing_selected');
        if($decision==='approved'){
            foreach($photoIds as $photoId){
                $photo=$byId[$photoId];
                if(!place_photo_r2_config())throw new RuntimeException('Cloudflare photo storage unavailable');
                $published[]=[$photoId,$photo['extension']];
                $pendingCopies[]=$photo;
                place_photo_publish_to_r2($photo,place_photo_pending_dir());
                $photo['status']='approved';
                $photo['approved_at']=gmdate('c');
                $db->prepare('UPDATE place_photos SET status=?,payload=? WHERE id=?')->execute(['approved',iv_json($photo),$photoId]);
            }
            $before=$place;$place=iv_apply($place,$row['data']['sections'],$selected,$row['data']['language']??'ka',(new DateTimeImmutable('now',new DateTimeZone('Asia/Tbilisi')))->format('Y-m-d'));
            $db->prepare('UPDATE places SET payload=? WHERE id=? AND active=1')->execute([iv_json($place),$row['place_id']]);
            iv_audit($db,$id,$actor,'published',['before'=>$before,'after'=>$place,'fields'=>$selected,'photos'=>$photoIds]);
        }
        $data=array_replace($row['data'],['moderation'=>['reason'=>trim($reason),'fields'=>$selected,'photos'=>$photoIds,'at'=>gmdate('c')]]);
        $db->prepare('UPDATE place_verifications SET status=?,version=version+1,payload=?,updated_at=UTC_TIMESTAMP() WHERE id=?')->execute([$decision,iv_json($data),$id]);iv_audit($db,$id,$actor,$decision,['reason'=>$reason]);$db->commit();
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();foreach($published as [$photoId,$extension])foreach(['full','thumb']as $variant){try{place_photo_r2_request('DELETE',$photoId.'-'.$variant.'.'.$extension);}catch(Throwable $cleanup){error_log('Verification public-copy cleanup failed');}}throw $e;}finally{$db->query("SELECT RELEASE_LOCK('ih_store_place_photos')");}
    place_photo_remove_pending_r2_copies($pendingCopies);
}
