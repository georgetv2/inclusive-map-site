<?php
declare(strict_types=1);
require_once __DIR__.'/app/Database/Connection.php';

function imv_voice_usage_db(): PDO {
    static $ready=false;
    $db=MapsDatabaseConnection::get();
    if($ready)return $db;
    try{$db->query('SELECT quota_day FROM voice_daily_usage LIMIT 0');}
    catch(PDOException $e){if(($e->errorInfo[1]??0)!=1146)throw $e;
        $db->exec('CREATE TABLE IF NOT EXISTS voice_daily_usage (quota_day VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL, request_count INT NOT NULL, PRIMARY KEY(quota_day)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');}
    $check=$db->query("SELECT 1 FROM voice_daily_usage WHERE quota_day='__migration__'");
    if(!$check->fetchColumn()){
        $lock=$db->prepare('SELECT GET_LOCK(?,10)');$lock->execute(['imv_voice_usage_db_import']);
        if(!(bool)$lock->fetchColumn())throw new RuntimeException('Voice usage import is busy');
        try{
            $check=$db->query("SELECT 1 FROM voice_daily_usage WHERE quota_day='__migration__'");
            if(!$check->fetchColumn()){
                $file=dirname(__DIR__).'/.inclusive_map_voice/usage.json';
                $legacy=is_file($file)?json_decode((string)file_get_contents($file),true):[];
                if(!is_array($legacy))throw new RuntimeException('Invalid legacy voice usage');
                $db->beginTransaction();
                try{
                    if(preg_match('/^\d{4}-\d{2}-\d{2}$/D',(string)($legacy['day']??''))){
                        $insert=$db->prepare('INSERT INTO voice_daily_usage(quota_day,request_count) VALUES(?,?) ON DUPLICATE KEY UPDATE request_count=GREATEST(request_count,VALUES(request_count))');
                        $insert->execute([$legacy['day'],max(0,(int)($legacy['count']??0))]);
                    }
                    $db->exec("INSERT INTO voice_daily_usage(quota_day,request_count) VALUES('__migration__',0)");
                    $db->commit();
                }catch(Throwable $e){$db->rollBack();throw $e;}
            }
        }finally{$release=$db->prepare('SELECT RELEASE_LOCK(?)');$release->execute(['imv_voice_usage_db_import']);}
    }
    $ready=true;
    return $db;
}

function imv_voice_use_daily_slot(?string $day=null): bool {
    $db=imv_voice_usage_db();$day=$day??gmdate('Y-m-d');
    $db->beginTransaction();
    try{
        $seed=$db->prepare('INSERT INTO voice_daily_usage(quota_day,request_count) VALUES(?,0) ON DUPLICATE KEY UPDATE quota_day=quota_day');$seed->execute([$day]);
        $read=$db->prepare('SELECT request_count FROM voice_daily_usage WHERE quota_day=? FOR UPDATE');$read->execute([$day]);
        if((int)$read->fetchColumn()>=200){$db->rollBack();return false;}
        $update=$db->prepare('UPDATE voice_daily_usage SET request_count=request_count+1 WHERE quota_day=?');$update->execute([$day]);
        $db->commit();return true;
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
}
