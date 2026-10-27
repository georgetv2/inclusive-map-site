<?php
/** Bound bursts to the public AI proxy without storing prompts or raw IPs. */
function imv_ai_take_slot(string $ip, int $now, ?string $file = null): bool {
    if ($file === null) {
        $dir = sys_get_temp_dir() . '/imv-ai-quota-' . substr(hash('sha256', __DIR__), 0, 16);
        if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) throw new RuntimeException('AI quota unavailable');
        $file = $dir . '/quota.json';
    }
    $handle = @fopen($file, 'c+');
    if (!$handle) throw new RuntimeException('AI quota unavailable');
    try {
        if (!flock($handle, LOCK_EX)) throw new RuntimeException('AI quota unavailable');
        $minute = intdiv($now, 60);
        $quota = json_decode((string)stream_get_contents($handle), true);
        if (!is_array($quota) || ($quota['minute'] ?? null) !== $minute) $quota = ['minute'=>$minute, 'total'=>0, 'ips'=>[]];
        $key = hash('sha256', $ip);
        $count = (int)($quota['ips'][$key] ?? 0);
        if ($count >= 60 || (int)$quota['total'] >= 1000) return false;
        $quota['ips'][$key] = $count + 1; $quota['total'] = (int)$quota['total'] + 1;
        $encoded = json_encode($quota, JSON_THROW_ON_ERROR);
        rewind($handle);
        if (!ftruncate($handle, 0) || fwrite($handle, $encoded) !== strlen($encoded) || !fflush($handle)) throw new RuntimeException('AI quota unavailable');
        return true;
    } finally {
        flock($handle, LOCK_UN);
        fclose($handle);
    }
}
