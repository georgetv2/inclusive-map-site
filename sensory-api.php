<?php
declare(strict_types=1);
require_once __DIR__.'/session_helper.php';
require_once __DIR__.'/app/Database/Connection.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
function sensory_reply(array $body,int $status=200): void {http_response_code($status);echo json_encode($body,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);exit;}
function sensory_db(): PDO {
    $db=MapsDatabaseConnection::get();
    try{$db->query('SELECT place_key FROM sensory_samples LIMIT 0');}
    catch(PDOException $e){if(($e->errorInfo[1]??0)!==1146)throw $e;
        $db->exec('CREATE TABLE IF NOT EXISTS sensory_samples (place_key VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,user_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,payload LONGTEXT NOT NULL,updated_at BIGINT NOT NULL,PRIMARY KEY(place_key,user_id),KEY sensory_updated_at(updated_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');}
    try{$db->query('SELECT user_id FROM sensory_rate_limits LIMIT 0');}
    catch(PDOException $e){if(($e->errorInfo[1]??0)!==1146)throw $e;
        $db->exec('CREATE TABLE IF NOT EXISTS sensory_rate_limits (user_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,window_start BIGINT NOT NULL,request_count INT NOT NULL,PRIMARY KEY(user_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');}
    $check=$db->query("SELECT 1 FROM sensory_rate_limits WHERE user_id='__migration__'");
    if($check->fetchColumn())return $db;
    $lock=$db->prepare('SELECT GET_LOCK(?,10)');$lock->execute(['imv_sensory_db_import']);
    if(!(bool)$lock->fetchColumn())throw new RuntimeException('Sensory import is busy');
    try{
        $check=$db->query("SELECT 1 FROM sensory_rate_limits WHERE user_id='__migration__'");
        if(!$check->fetchColumn()){
            $file=dirname(__DIR__).'/.inclusive_map_sensory.json';
            $legacy=is_file($file)?json_decode((string)file_get_contents($file),true):[];
            if(!is_array($legacy))throw new RuntimeException('Invalid legacy sensory data');
            $db->beginTransaction();
            try{
                $insert=$db->prepare('INSERT INTO sensory_samples(place_key,user_id,payload,updated_at) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE place_key=place_key');
                foreach($legacy as $place=>$users)if(is_array($users))foreach($users as $user=>$entry)if(is_array($entry)){
                    $insert->execute([(string)$place,(string)$user,json_encode($entry,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),(int)strtotime((string)($entry['updated']??''))]);
                }
                $db->exec("INSERT INTO sensory_rate_limits(user_id,window_start,request_count) VALUES('__migration__',0,0)");
                $db->commit();
            }catch(Throwable $e){$db->rollBack();throw $e;}
        }
    }finally{$release=$db->prepare('SELECT RELEASE_LOCK(?)');$release->execute(['imv_sensory_db_import']);}
    return $db;
}
function sensory_data(PDO $db): array {
    $data=[];$q=$db->prepare('SELECT place_key,user_id,payload FROM sensory_samples WHERE updated_at>=?');$q->execute([time()-90*86400]);
    foreach($q->fetchAll(PDO::FETCH_ASSOC) as $row)$data[$row['place_key']][$row['user_id']]=json_decode($row['payload'],true)?:[];
    return $data;
}
function sensory_valid(array $input): array {
    $out=[];
    $method=($input['method']??'manual');
    if(!in_array($method,['manual','microphone'],true))throw new InvalidArgumentException('method');
    if($method==='microphone'){
        if(!is_numeric($input['signal']??null)||!is_finite((float)$input['signal'])||$input['signal']< -100||$input['signal']>0)throw new InvalidArgumentException('signal');
        // Uncalibrated digital-amplitude buckets, never dB SPL or professional acoustic classes.
        $input['noise']=$input['signal']< -45?'quiet':($input['signal']< -25?'moderate':'loud');
        $input['setting']='unspecified';
        foreach(['light','crowd','music','retreat'] as $key)$input[$key]=null;
    }
    if($method==='manual'&&($input['setting']??'')==='unspecified')throw new InvalidArgumentException('setting');
    $now=new DateTimeImmutable('now',new DateTimeZone('Asia/Tbilisi'));$hour=(int)$now->format('G');
    $input['day']=(int)$now->format('N')>=6?'weekend':'weekday';
    $input['period']=$hour<6||$hour>=23?'night':($hour<12?'morning':($hour<18?'afternoon':'evening'));
    foreach(['noise'=>['quiet','moderate','loud'],'light'=>['soft','bright','flashing'],'crowd'=>['low','medium','high'],'music'=>['none','background','loud'],'retreat'=>['yes','no'],'setting'=>['inside','outside','unspecified'],'period'=>['morning','afternoon','evening','night'],'day'=>['weekday','weekend']] as $key=>$allowed){
        $v=$input[$key]??null;if($v!==null&&!in_array($v,$allowed,true))throw new InvalidArgumentException($key);$out[$key]=$v;
    }
    foreach(['setting','period','day'] as $key)if(!$out[$key])throw new InvalidArgumentException($key);
    if(!$out['noise']&&!$out['light']&&!$out['crowd']&&!$out['music']&&!$out['retreat'])throw new InvalidArgumentException('empty');
    // This is digital signal level, not sound-pressure dB or a comparable device-independent measurement.
    $signal=$input['signal']??null;
    if($signal!==null&&(!is_numeric($signal)||!is_finite((float)$signal)||$signal>6||$signal< -160))throw new InvalidArgumentException('signal');
    $out['signal']=$signal===null?null:round((float)$signal,1);$out['method']=$method;$out['updated']=gmdate('c');return $out;
}
if(empty($_SESSION['sensory_csrf']))$_SESSION['sensory_csrf']=bin2hex(random_bytes(24));
maps_security_enforce_json_budget('web-sensory', 90, 2400, (string)($_SESSION['user_id'] ?? ''));
$method=$_SERVER['REQUEST_METHOD']??'GET';
if($method==='POST'){
    if(empty($_SESSION['user_id']))sensory_reply(['error'=>'sign_in'],401);
    $origin=parse_url($_SERVER['HTTP_ORIGIN']??'',PHP_URL_HOST);
    if($origin&&strtolower($origin)!==strtolower(explode(':',$_SERVER['HTTP_HOST']??'')[0]))sensory_reply(['error'=>'origin'],403);
    if((int)($_SERVER['CONTENT_LENGTH']??0)>4096)sensory_reply(['error'=>'size'],413);
    $input=json_decode((string)file_get_contents('php://input',false,null,0,4097),true);
    if(!is_array($input)||!is_string($input['csrf']??null)||!hash_equals($_SESSION['sensory_csrf'],$input['csrf']))sensory_reply(['error'=>'csrf'],403);
    $id=filter_var($input['place_id']??null,FILTER_VALIDATE_INT,['options'=>['min_range'=>1]]);
    $geo=null;
    if(!$id){
        $lat=$input['lat']??null;$lng=$input['lng']??null;
        if(!is_numeric($lat)||!is_numeric($lng)||!is_finite((float)$lat)||!is_finite((float)$lng)||$lat<40||$lat>44||$lng<39||$lng>47||(($input['setting']??'')!=='outside'&&($input['method']??'')!=='microphone'))sensory_reply(['error'=>'location'],400);
        $geo=['lat'=>round((float)$lat,3),'lng'=>round((float)$lng,3)];$id='geo:'.$geo['lat'].':'.$geo['lng'];
    }else{
        require_once __DIR__.'/app/Database/Connection.php';
        try{$q=MapsDatabaseConnection::get()->prepare('SELECT id FROM places WHERE id=? AND active=1');$q->execute([$id]);if(!$q->fetchColumn())sensory_reply(['error'=>'place'],404);}catch(Throwable $e){sensory_reply(['error'=>'unavailable'],503);}
    }
    $remove=($input['action']??'')==='delete';
    try{$entry=$remove?null:sensory_valid($input);}catch(InvalidArgumentException $e){sensory_reply(['error'=>'invalid_'.$e->getMessage()],400);}
    try{
        $db=sensory_db();$user=(string)$_SESSION['user_id'];$now=time();$db->beginTransaction();
        $seed=$db->prepare('INSERT INTO sensory_rate_limits(user_id,window_start,request_count) VALUES(?,?,0) ON DUPLICATE KEY UPDATE user_id=user_id');$seed->execute([$user,$now]);
        $rate=$db->prepare('SELECT window_start,request_count FROM sensory_rate_limits WHERE user_id=? FOR UPDATE');$rate->execute([$user]);$limit=$rate->fetch(PDO::FETCH_ASSOC);
        $start=(int)$limit['window_start'];$count=$start<$now-900?0:(int)$limit['request_count'];
        if($count>=30){$db->rollBack();sensory_reply(['error'=>'rate_limited'],429);}
        $update=$db->prepare('UPDATE sensory_rate_limits SET window_start=?,request_count=? WHERE user_id=?');$update->execute([$count===0?$now:$start,$count+1,$user]);
        if($remove){$save=$db->prepare('DELETE FROM sensory_samples WHERE place_key=? AND user_id=?');$save->execute([(string)$id,$user]);}
        else{if($geo)$entry['location']=$geo;$save=$db->prepare('INSERT INTO sensory_samples(place_key,user_id,payload,updated_at) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload),updated_at=VALUES(updated_at)');$save->execute([(string)$id,$user,json_encode($entry,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$now]);}
        $db->commit();sensory_reply(['ok'=>true]);
    }catch(Throwable $e){if(isset($db)&&$db->inTransaction())$db->rollBack();error_log('Sensory save: '.$e->getMessage());sensory_reply(['error'=>'storage'],503);}
}
if($method!=='GET')sensory_reply(['error'=>'method'],405);
try{$data=sensory_data(sensory_db());}catch(Throwable $e){error_log('Sensory read: '.$e->getMessage());sensory_reply(['error'=>'storage'],503);}
$summaries=[];$locations=[];$mineLocations=[];$mine=null;$requested=(string)($_GET['place_id']??'');
foreach($data as $id=>$reviews){
    $groups=[];$last=null;
    foreach($reviews as $review){if(!is_array($review)||strtotime($review['updated']??'')<time()-90*86400)continue;
        $method=$review['method']??'manual';
        $group=implode(':',[$review['setting'],$review['day'],$review['period'],$method]);
        if(!isset($groups[$group]))$groups[$group]=['setting'=>$review['setting'],'day'=>$review['day'],'period'=>$review['period'],'method'=>$method,'count'=>0,'values'=>[],'updated'=>''];
        $g=&$groups[$group];$g['count']++;$g['updated']=max($g['updated'],$review['updated']);
        foreach(['noise','light','crowd','music','retreat'] as $key)if($review[$key]!==null)$g['values'][$key][$review[$key]]=($g['values'][$key][$review[$key]]??0)+1;
        unset($g);
    }
    if($groups){$summaries[$id]=array_values($groups);if(strpos((string)$id,'geo:')===0){$parts=explode(':',(string)$id);$locations[$id]=['lat'=>(float)$parts[1],'lng'=>(float)$parts[2]];}}
    if($requested===(string)$id&&!empty($_SESSION['user_id']))$mine=$reviews[(string)$_SESSION['user_id']]??null;
    if(strpos((string)$id,'geo:')===0&&!empty($_SESSION['user_id'])&&isset($reviews[(string)$_SESSION['user_id']])){$own=$reviews[(string)$_SESSION['user_id']];$mineLocations[]=['location'=>$own['location'],'updated'=>$own['updated']];}
}
sensory_reply(['ok'=>true,'places'=>$summaries,'locations'=>$locations,'mine'=>$mine,'mine_locations'=>$mineLocations,'csrf'=>$_SESSION['sensory_csrf'],'signed_in'=>!empty($_SESSION['user_id']),'retention_days'=>90]);
