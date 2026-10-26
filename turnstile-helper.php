<?php
// Keys live above public_html, never in frontend code or public configuration.
function imv_turnstile_config(): array {
    static $config;
    if ($config === null) {
        $file = dirname(__DIR__) . '/.inclusive_map_turnstile.php';
        $stored = is_file($file) ? require $file : [];
        $config = [
            'site_key' => trim((string)($stored['site_key'] ?? getenv('TURNSTILE_SITE_KEY') ?: '')),
            'secret_key' => trim((string)($stored['secret_key'] ?? getenv('TURNSTILE_SECRET_KEY') ?: '')),
        ];
    }
    return $config;
}

function imv_turnstile_result_valid(array $result, string $action): bool {
    return ($result['success'] ?? false) === true
        && in_array(strtolower((string)($result['hostname'] ?? '')), ['inclusivemap.app', 'www.inclusivemap.app'], true)
        && ($result['action'] ?? '') === $action;
}

function imv_turnstile_verify($token, string $action): bool {
    $config = imv_turnstile_config();
    if ($config['site_key'] === '' || $config['secret_key'] === '' || !is_string($token) || $token === '' || strlen($token) > 2048) return false;
    $ch = curl_init('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    curl_setopt_array($ch, [
        CURLOPT_POST => true, CURLOPT_POSTFIELDS => http_build_query(['secret' => $config['secret_key'], 'response' => $token]),
        CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 12,
        CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_HTTPHEADER => ['Content-Type: application/x-www-form-urlencoded'],
    ]);
    $body = curl_exec($ch); $status = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    $result = is_string($body) ? json_decode($body, true) : null;
    return $status === 200 && is_array($result) && imv_turnstile_result_valid($result, $action);
}
