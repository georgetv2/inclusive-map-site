<?php
function imv_request_code_lock(PDO $db): void {
    $q=$db->prepare("SELECT GET_LOCK('inclusive_map_request_codes',10)");$q->execute();
    if ((int)$q->fetchColumn()!==1) throw new RuntimeException('Request code allocation is busy');
}
function imv_request_code_unlock(PDO $db): void {
    $db->query("SELECT RELEASE_LOCK('inclusive_map_request_codes')");
}
// Call under the allocation lock. Preserve existing codes and fill older requests.
function imv_request_code_pool(PDO $db): array {
    $rows=$db->query("SELECT id,JSON_UNQUOTE(JSON_EXTRACT(payload,'$.request_code')) AS code FROM volunteer_requests FOR UPDATE")->fetchAll(PDO::FETCH_ASSOC);
    $used=[];foreach($rows as $row)if(preg_match('/^IMV14(\d{4})$/',(string)$row['code'],$m))$used[(int)$m[1]]=true;
    $available=array_values(array_diff(range(0,9999),array_keys($used)));
    $update=$db->prepare("UPDATE volunteer_requests SET payload=JSON_SET(payload,'$.request_code',?) WHERE id=? AND JSON_EXTRACT(payload,'$.request_code') IS NULL");
    foreach($rows as $row)if($row['code']===null){
        if(!$available)throw new RuntimeException('All four-digit request codes are allocated');
        $index=random_int(0,count($available)-1);$code='IMV14'.str_pad((string)$available[$index],4,'0',STR_PAD_LEFT);array_splice($available,$index,1);$update->execute([$code,$row['id']]);
    }
    return $available;
}
function imv_request_code_new(PDO $db): string {
    $pool=imv_request_code_pool($db);if(!$pool)throw new RuntimeException('All four-digit request codes are allocated');
    return 'IMV14'.str_pad((string)$pool[random_int(0,count($pool)-1)],4,'0',STR_PAD_LEFT);
}
function imv_request_codes_ensure(PDO $db): void {
    if(!$db->query("SELECT 1 FROM volunteer_requests WHERE JSON_EXTRACT(payload,'$.request_code') IS NULL LIMIT 1")->fetchColumn())return;
    imv_request_code_lock($db);try{imv_request_code_pool($db);}finally{imv_request_code_unlock($db);}
}
