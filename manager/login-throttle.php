<?php
/** Limit administrator login guesses without storing credentials or raw IPs. */
function imv_manager_login_attempt(string $ip, string $user, string $password, string $hash, int $now, ?string $directory = null): string {
    $directory = $directory ?? sys_get_temp_dir().'/imv-manager-login-'.substr(hash('sha256', __DIR__),0,16);
    if (!is_dir($directory) && !@mkdir($directory,0700,true) && !is_dir($directory)) throw new RuntimeException('Login protection unavailable');
    $handle=@fopen($directory.'/'.hash('sha256',$ip).'.json','c+');
    if (!$handle) throw new RuntimeException('Login protection unavailable');
    try {
        if (!flock($handle,LOCK_EX)) throw new RuntimeException('Login protection unavailable');
        $state=json_decode((string)stream_get_contents($handle),true);
        if (!is_array($state) || $now-(int)($state['started']??0)>=900 || $now<(int)($state['started']??0)) $state=['started'=>$now,'attempts'=>0];
        if ((int)$state['attempts']>=10) return 'limited';
        $valid=$user==='admin' && $hash!=='' && password_verify($password,$hash);
        $state['attempts']=$valid?0:(int)$state['attempts']+1;
        $encoded=json_encode($state,JSON_THROW_ON_ERROR); rewind($handle);
        if (!ftruncate($handle,0) || fwrite($handle,$encoded)!==strlen($encoded) || !fflush($handle)) throw new RuntimeException('Login protection unavailable');
        return $valid?'valid':'invalid';
    } finally { flock($handle,LOCK_UN); fclose($handle); }
}
