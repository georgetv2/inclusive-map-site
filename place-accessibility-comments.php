<?php
require_once __DIR__.'/verification-service.php';
header('Content-Type: application/json; charset=utf-8');header('Cache-Control: public, max-age=30');header('X-Content-Type-Options: nosniff');
try{
 $id=(string)($_GET['place_id']??'');if(!preg_match('/^[0-9]{1,20}$/',$id))throw new InvalidArgumentException('invalid_place');
 $db=MapsDatabaseConnection::get();iv_schema($db);iv_require_checkable(iv_place($db,$id));$page=max(0,min(10000,(int)($_GET['page']??0)));
 $clauses=[];foreach(array_keys(iv_fields())as $section)$clauses[]="(JSON_CONTAINS(JSON_EXTRACT(v.payload,'$.moderation.fields'),JSON_QUOTE('comment:".$section."')) AND LENGTH(TRIM(JSON_UNQUOTE(JSON_EXTRACT(v.payload,'$.sections.".$section.".comment'))))>0)";
 $q=$db->prepare("SELECT v.id,v.user_id,v.payload,v.updated_at,u.payload AS person FROM place_verifications v LEFT JOIN users u ON u.id COLLATE utf8mb4_unicode_ci=v.user_id COLLATE utf8mb4_unicode_ci WHERE v.place_id=? AND v.status='approved' AND (".implode(' OR ',$clauses).") ORDER BY v.updated_at DESC,v.id DESC LIMIT 21 OFFSET ?");$q->bindValue(1,$id);$q->bindValue(2,$page*20,PDO::PARAM_INT);$q->execute();$rows=$q->fetchAll();$more=count($rows)>20;$comments=[];
 foreach(array_slice($rows,0,20)as $row){$data=json_decode($row['payload'],true)?:[];$person=json_decode($row['person']??'',true)?:[];foreach(array_keys(iv_fields())as $section){$text=trim((string)($data['sections'][$section]['comment']??''));if($text===''||!in_array('comment:'.$section,$data['moderation']['fields']??[],true))continue;$comments[]=['id'=>$row['id'].':'.$section,'section'=>$section,'text'=>$text,'author'=>$person['full_name']??$person['username']??'','date'=>substr($row['updated_at'],0,10),'language'=>$data['language']??'ka'];}}
 echo iv_json(['comments'=>$comments,'more'=>$more]);
}catch(Throwable $e){error_log('Public accessibility comments: '.$e->getMessage());http_response_code($e instanceof InvalidArgumentException?422:404);echo '{"comments":[],"more":false}';}
