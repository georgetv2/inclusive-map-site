<?php
declare(strict_types=1);
require_once __DIR__.'/db_bridge.php';
require_once __DIR__.'/security-controls.php';

// The original review records remain the source of truth. Auxiliary tables hold
// uniqueness, moderation and private feedback without deleting historical data.
function vr_schema(PDO $db): void {
    $db->exec("CREATE TABLE IF NOT EXISTS volunteer_review_state(review_id VARCHAR(128) PRIMARY KEY,request_id VARCHAR(128) NOT NULL,status VARCHAR(24) NOT NULL DEFAULT 'published',reason TEXT NOT NULL,INDEX request_idx(request_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $db->exec("CREATE TABLE IF NOT EXISTS volunteer_review_claims(request_id VARCHAR(128) PRIMARY KEY,review_id VARCHAR(128) NOT NULL UNIQUE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $db->exec("CREATE TABLE IF NOT EXISTS volunteer_review_cases(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,user_id VARCHAR(128) NOT NULL,request_id VARCHAR(128) NOT NULL,review_id VARCHAR(128) NOT NULL DEFAULT '',kind VARCHAR(24) NOT NULL,message TEXT NOT NULL,status VARCHAR(24) NOT NULL DEFAULT 'open',resolution TEXT NOT NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE KEY one_case(user_id,request_id,kind),INDEX state_idx(status,id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $db->exec("CREATE TABLE IF NOT EXISTS volunteer_review_audit(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,review_id VARCHAR(128) NOT NULL,actor VARCHAR(128) NOT NULL,action VARCHAR(32) NOT NULL,reason TEXT NOT NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,INDEX review_idx(review_id,id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $db->exec("CREATE TABLE IF NOT EXISTS volunteer_review_prompts(request_id VARCHAR(128) PRIMARY KEY,user_id VARCHAR(128) NOT NULL,first_at BIGINT NOT NULL,reminded_at BIGINT NULL,dismissed TINYINT NOT NULL DEFAULT 0,INDEX user_idx(user_id,dismissed)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
}
function vr_transaction(PDO $db,callable $fn) {
    $locks=[];
    try {
        foreach(['ih_store_users','ih_store_volunteer_requests','ih_store_volunteer_reviews'] as $name){$q=$db->prepare('SELECT GET_LOCK(?,10)');$q->execute([$name]);if(!$q->fetchColumn())throw new RuntimeException('busy');$locks[]=$name;}
        $db->beginTransaction();$result=$fn();$db->commit();return $result;
    } catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
    finally{foreach(array_reverse($locks) as $name){$q=$db->prepare('SELECT RELEASE_LOCK(?)');$q->execute([$name]);}}
}
function vr_request(PDO $db,string $id): array {$q=$db->prepare('SELECT payload FROM volunteer_requests WHERE id=?');$q->execute([$id]);return json_decode((string)$q->fetchColumn(),true)?:[];}
function vr_review(PDO $db,string $id): array {$q=$db->prepare('SELECT payload FROM volunteer_reviews WHERE id=?');$q->execute([$id]);return json_decode((string)$q->fetchColumn(),true)?:[];}
function vr_eligible(array $request,string $user,string $volunteer): bool {
    return ($request['status']??'')==='completed' && (string)($request['requester_id']??'')===$user && $user!=='' && $volunteer!=='' && $volunteer!==$user && (string)($request['volunteer_id']??'')===$volunteer;
}
function vr_write(PDO $db,array $row): void {
    $q=$db->prepare('INSERT INTO volunteer_reviews(id,payload,request_id,volunteer_id,requester_id,rating) VALUES(?,?,?,?,?,?)');
    $q->execute([$row['id'],json_encode($row,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR),$row['request_id'],$row['volunteer_id'],$row['requester_id'],$row['rating']]);
}
function vr_audit(PDO $db,string $id,string $actor,string $action,string $reason): void {$q=$db->prepare('INSERT INTO volunteer_review_audit(review_id,actor,action,reason) VALUES(?,?,?,?)');$q->execute([$id,$actor,$action,$reason]);}
function vr_cache(PDO $db,string $id): void {
    $q=$db->prepare("SELECT COUNT(*) count,ROUND(AVG(r.rating),1) average FROM volunteer_reviews r JOIN volunteer_review_state s ON s.review_id=r.id AND s.status='published' WHERE r.volunteer_id=?");$q->execute([$id]);$stats=$q->fetch(PDO::FETCH_ASSOC);
    $q=$db->prepare("UPDATE users SET payload=JSON_SET(payload,'$.rating',JSON_EXTRACT(?, '$'),'$.rating_count',JSON_EXTRACT(?, '$')) WHERE id=?");$q->execute([json_encode((float)($stats['average']??0)),json_encode((int)$stats['count']),$id]);
}
function vr_public(PDO $db,string $volunteer,int $page=1,string $sort='newest',int $limit=10): array {
    $page=max(1,min(10000,$page));$limit=max(1,min(30,$limit));
    $q=$db->prepare("SELECT r.rating,COUNT(*) n FROM volunteer_reviews r JOIN volunteer_review_state s ON s.review_id=r.id AND s.status='published' WHERE r.volunteer_id=? GROUP BY r.rating");$q->execute([$volunteer]);$distribution=[1=>0,2=>0,3=>0,4=>0,5=>0];$count=0;$sum=0;foreach($q as $r){$rating=(int)$r['rating'];if($rating<1||$rating>5)continue;$distribution[$rating]=(int)$r['n'];$count+=(int)$r['n'];$sum+=$rating*(int)$r['n'];}
    $order=$sort==='highest'?'r.rating DESC,r.id DESC':($sort==='lowest'?'r.rating ASC,r.id DESC':"COALESCE(JSON_EXTRACT(r.payload,'$.timestamp'),0) DESC,r.id DESC");
    $q=$db->prepare("SELECT r.payload FROM volunteer_reviews r JOIN volunteer_review_state s ON s.review_id=r.id AND s.status='published' WHERE r.volunteer_id=? ORDER BY $order LIMIT ? OFFSET ?");
    $q->bindValue(1,$volunteer);$q->bindValue(2,$limit,PDO::PARAM_INT);$q->bindValue(3,($page-1)*$limit,PDO::PARAM_INT);$q->execute();$reviews=[];
    foreach($q as $r){$p=json_decode($r['payload'],true)?:[];$stamp=(int)($p['timestamp']??0);if(!$stamp)$stamp=(int)strtotime($p['date_time']??$p['created_at']??$p['rated_at']??'');$reviews[]=['id'=>$p['id'],'rating'=>(int)$p['rating'],'comment'=>(string)($p['comment']??''),'timestamp'=>$stamp,'created_at'=>$stamp?gmdate('c',$stamp):null,'requester_name'=>'მომხმარებელი','requester_avatar'=>'','place_title'=>'','verified_mission'=>true,'criteria'=>$p['criteria']??[]];}
    return ['success'=>true,'reviews'=>$reviews,'average_rating'=>$count?round($sum/$count,1):null,'review_count'=>$count,'distribution'=>$distribution,'page'=>$page,'has_more'=>$page*$limit<$count,'sort'=>$sort];
}
function vr_submit(PDO $db,string $user,array $input): array {
    $requestId=$input['request_id']??null;$rating=$input['rating']??0;
    $requestedVolunteer=$input['volunteer_id']??'';
    if(!is_int($rating)||$rating<1||$rating>5||!maps_security_mission_id($requestId))throw new InvalidArgumentException('invalid_rating');
    if($requestedVolunteer!==''&&!maps_security_mission_id($requestedVolunteer))throw new InvalidArgumentException('not_eligible');
    if(isset($input['criteria'])&&!is_array($input['criteria']))throw new InvalidArgumentException('invalid_criteria');
    $comment=$input['comment']??'';if(!is_string($comment))throw new InvalidArgumentException('invalid_criteria');
    $comment=trim($comment);if(mb_strlen($comment)>2000)throw new InvalidArgumentException('comment_long');$criteria=[];
    foreach(['respect','communication','agreement','comfort'] as $key){$v=$input['criteria'][$key]??null;if($v!==null&&!in_array($v,['yes','partly','no','na'],true))throw new InvalidArgumentException('invalid_criteria');if($v!==null)$criteria[$key]=$v;}
    return vr_transaction($db,function()use($db,$user,$requestedVolunteer,$requestId,$rating,$comment,$criteria){
        $request=vr_request($db,$requestId);$volunteer=(string)($request['volunteer_id']??'');
        if(!vr_eligible($request,$user,$volunteer)||($requestedVolunteer!==''&&$requestedVolunteer!==$volunteer))throw new DomainException('not_eligible');
        $q=$db->prepare('SELECT review_id FROM volunteer_review_claims WHERE request_id=?');$q->execute([$requestId]);$existing=$q->fetchColumn();
        if($existing)return ['success'=>true,'already_saved'=>true,'review_id'=>$existing];
        if(!empty($request['rating']))throw new DomainException('needs_review');
        $id='rev_'.bin2hex(random_bytes(12));$now=time();$review=['id'=>$id,'request_id'=>$requestId,'volunteer_id'=>$volunteer,'requester_id'=>$user,'rating'=>$rating,'comment'=>$comment,'criteria'=>$criteria,'timestamp'=>$now,'date_time'=>gmdate('c',$now),'created_at'=>gmdate('c',$now),'version'=>2];
        vr_write($db,$review);$q=$db->prepare("INSERT INTO volunteer_review_state(review_id,request_id,status,reason) VALUES(?,?,'published','')");$q->execute([$id,$requestId]);$q=$db->prepare('INSERT INTO volunteer_review_claims(request_id,review_id) VALUES(?,?)');$q->execute([$requestId,$id]);
        $request['rating']=$rating;$request['review_comment']=$comment;$request['rated_at']=gmdate('c',$now);$q=$db->prepare('UPDATE volunteer_requests SET payload=? WHERE id=?');$q->execute([json_encode($request,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$requestId]);
        vr_audit($db,$id,$user,'created','Completed mission');vr_cache($db,$volunteer);
        $q=$db->prepare('UPDATE volunteer_review_prompts SET dismissed=1 WHERE request_id=?');$q->execute([$requestId]);
        return ['success'=>true,'already_saved'=>false,'review_id'=>$id];
    });
}
function vr_case(PDO $db,string $user,array $input): array {
    $id=$input['request_id']??'';$reviewId=$input['review_id']??'';$kind=$input['kind']??'report';$text=$input['message']??null;
    if(!is_string($text)||($id!==''&&!maps_security_mission_id($id))
        ||($reviewId!==''&&!maps_security_mission_id($reviewId))||($id===''&&$reviewId===''))throw new InvalidArgumentException('case_invalid');
    $text=trim($text);
    if(!in_array($kind,['report','appeal','feedback'],true)||mb_strlen($text)<5||mb_strlen($text)>2000)throw new InvalidArgumentException('case_invalid');
    return vr_transaction($db,function()use($db,$user,$id,$reviewId,$kind,$text){
        if($reviewId!==''){
            $review=vr_review($db,$reviewId);
            if(!$review||($id!==''&&$id!==($review['request_id']??''))||($kind==='appeal'&&$user!==($review['volunteer_id']??'')))throw new DomainException('not_eligible');
            $id=(string)$review['request_id'];
        }
        $request=vr_request($db,$id);$owner=(string)($request['requester_id']??'');$volunteer=(string)($request['volunteer_id']??'');$participant=false;
        if(!empty($request['outing_id'])){$q=$db->prepare("SELECT 1 FROM outing_members WHERE plan_id=? AND user_id=? AND status='accepted'");$q->execute([$request['outing_id'],$user]);$participant=(bool)$q->fetchColumn();}
        if($user===''||(!$participant&&$user!==$owner&&$user!==$volunteer)||($kind==='appeal'&&($user!==$volunteer||$reviewId===''))||($kind==='feedback'&&($request['status']??'')!=='completed'))throw new DomainException('not_eligible');
        $q=$db->prepare("INSERT IGNORE INTO volunteer_review_cases(user_id,request_id,review_id,kind,message,resolution) VALUES(?,?,?,?,?,'')");$q->execute([$user,$id,$reviewId,$kind,$text]);return ['success'=>true,'already_saved'=>$q->rowCount()===0];
    });
}
function vr_moderate(PDO $db,string $actor,string $id,string $status,string $reason): void {
    if(!in_array($status,['published','hidden','needs_review'],true)||mb_strlen(trim($reason))<5||mb_strlen($reason)>2000)throw new InvalidArgumentException('მიუთითეთ გადაწყვეტილების მიზეზი (5–2000 სიმბოლო).');
    vr_transaction($db,function()use($db,$actor,$id,$status,$reason){$review=vr_review($db,$id);if(!$review)throw new DomainException('შეფასება ვერ მოიძებნა.');$request=vr_request($db,(string)$review['request_id']);
        if($status==='published'){
            if(!vr_eligible($request,(string)$review['requester_id'],(string)$review['volunteer_id'])||(int)$review['rating']<1||(int)$review['rating']>5)throw new DomainException('შეფასება დასრულებულ შესაბამის მისიას არ უკავშირდება.');
            $q=$db->prepare("SELECT COUNT(*) FROM volunteer_review_state WHERE request_id=? AND status='published' AND review_id<>?");$q->execute([$review['request_id'],$id]);if($q->fetchColumn())throw new DomainException('ამ მისიაზე სხვა შეფასება უკვე გამოქვეყნებულია.');
            $q=$db->prepare('INSERT INTO volunteer_review_claims(request_id,review_id) VALUES(?,?) ON DUPLICATE KEY UPDATE review_id=VALUES(review_id)');$q->execute([$review['request_id'],$id]);
        }
        $q=$db->prepare('UPDATE volunteer_review_state SET status=?,reason=? WHERE review_id=?');$q->execute([$status,$reason,$id]);vr_audit($db,$id,$actor,$status,$reason);vr_cache($db,(string)$review['volunteer_id']);
    });
}
function vr_reconcile(PDO $db): array {
    return vr_transaction($db,function()use($db){$requests=[];foreach($db->query('SELECT id,payload FROM volunteer_requests') as $r)$requests[(string)$r['id']]=json_decode($r['payload'],true)?:[];$groups=[];$volunteers=[];$recovered=0;$quarantined=0;
        foreach($db->query('SELECT payload FROM volunteer_reviews') as $r){$p=json_decode($r['payload'],true)?:[];$groups[(string)($p['request_id']??'')][]=$p;}
        foreach($requests as $id=>$r){if(empty($r['rating'])||isset($groups[$id]))continue;$v=(string)($r['volunteer_id']??'');if(!vr_eligible($r,(string)($r['requester_id']??''),$v))continue;$rating=(int)$r['rating'];if($rating<1||$rating>5)continue;$stamp=(int)strtotime($r['rated_at']??'');$p=['id'=>'recovered_'.substr(hash('sha256',$id),0,32),'request_id'=>$id,'volunteer_id'=>$v,'requester_id'=>(string)$r['requester_id'],'rating'=>$rating,'comment'=>(string)($r['review_comment']??''),'timestamp'=>$stamp,'date_time'=>$stamp?gmdate('c',$stamp):'','recovered'=>true];vr_write($db,$p);$groups[$id]=[$p];$recovered++;vr_audit($db,$p['id'],'system','recovered','Recovered original mission rating without inventing a date');}
        foreach($groups as $requestId=>$group){foreach($group as $p){$id=(string)($p['id']??'');$v=(string)($p['volunteer_id']??'');$volunteers[$v]=true;$r=$requests[$requestId]??[];$valid=vr_eligible($r,(string)($p['requester_id']??''),$v)&&(int)($p['rating']??0)>=1&&(int)$p['rating']<=5;$mismatch=!empty($r['rating'])&&((int)$r['rating']!==(int)($p['rating']??0)||(string)($r['review_comment']??'')!==(string)($p['comment']??''));$status=$valid&&count($group)===1&&!$mismatch?'published':'needs_review';$reason=$status==='published'?'Legacy completed mission':'Legacy duplicate, mismatch or invalid mission';$q=$db->prepare('INSERT IGNORE INTO volunteer_review_state(review_id,request_id,status,reason) VALUES(?,?,?,?)');$q->execute([$id,$requestId,$status,$reason]);if($q->rowCount()){vr_audit($db,$id,'system','reconciled',$reason);if($status!=='published')$quarantined++;}$q=$db->prepare('INSERT IGNORE INTO volunteer_review_claims(request_id,review_id) VALUES(?,?)');$q->execute([$requestId,$id]);}}
        foreach(array_keys($volunteers) as $v)if($v!=='')vr_cache($db,$v);return ['recovered'=>$recovered,'quarantined'=>$quarantined,'missions'=>count($groups)];
    });
}
function vr_prompt(PDO $db,array $request): void {
    if(($request['status']??'')!=='completed'||!empty($request['rating']))return;
    $q=$db->prepare('SELECT 1 FROM volunteer_review_claims WHERE request_id=?');$q->execute([(string)$request['id']]);if($q->fetchColumn())return;
    require_once __DIR__.'/notification-center-helper.php';imv_notice_schema($db);
    $q=$db->prepare('INSERT IGNORE INTO volunteer_review_prompts(request_id,user_id,first_at) VALUES(?,?,?)');$q->execute([(string)$request['id'],(string)$request['requester_id'],time()]);
    if($q->rowCount())imv_notice_add($db,(string)$request['requester_id'],'review_prompt','შეაფასეთ მეგზური','შეფასება ნებაყოფლობითია.','mission',(string)$request['id'],'review_prompt:'.$request['id']);
}
function vr_remind(PDO $db,string $user): void {
    $q=$db->prepare("SELECT p.request_id FROM volunteer_review_prompts p LEFT JOIN volunteer_review_claims c ON c.request_id=p.request_id WHERE p.user_id=? AND p.dismissed=0 AND p.reminded_at IS NULL AND p.first_at<=? AND c.request_id IS NULL LIMIT 5");$q->execute([$user,time()-86400]);
    foreach($q->fetchAll(PDO::FETCH_COLUMN) as $id){$r=vr_request($db,$id);if(($r['status']??'')!=='completed'||!empty($r['rating']))continue;$u=$db->prepare('UPDATE volunteer_review_prompts SET reminded_at=? WHERE request_id=? AND reminded_at IS NULL AND dismissed=0');$u->execute([time(),$id]);if($u->rowCount())imv_notice_add($db,$user,'review_reminder','შეფასების შეხსენება','შეფასება ნებაყოფლობითია.','mission',$id,'review_reminder:'.$id);}
}
