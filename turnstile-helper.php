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
    if (!is_string($token) || $token === '' || strlen($token) > 2048) return false;
    if ($config['site_key'] === '' || $config['secret_key'] === '') {
        error_log('Turnstile Siteverify: missing configuration');
        return false;
    }
    $ch = curl_init('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    curl_setopt_array($ch, [
        CURLOPT_POST => true, CURLOPT_POSTFIELDS => http_build_query(['secret' => $config['secret_key'], 'response' => $token]),
        CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 12,
        CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_HTTPHEADER => ['Content-Type: application/x-www-form-urlencoded'],
    ]);
    $body = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_errno($ch);
    curl_close($ch);
    $result = is_string($body) ? json_decode($body, true) : null;
    if ($status !== 200 || !is_array($result)) {
        error_log(sprintf('Turnstile Siteverify unavailable: HTTP %d, cURL %d', $status, $curlError));
        return false;
    }
    if (imv_turnstile_result_valid($result, $action)) return true;
    $providerErrors = array_intersect(
        ['missing-input-secret', 'invalid-input-secret', 'missing-input-response', 'invalid-input-response', 'bad-request', 'timeout-or-duplicate', 'internal-error'],
        is_array($result['error-codes'] ?? null) ? array_filter($result['error-codes'], 'is_string') : []
    );
    $reason = ($result['success'] ?? false) === true ? 'unexpected hostname or action' : (implode(', ', $providerErrors) ?: 'unspecified rejection');
    error_log('Turnstile Siteverify rejected: ' . $reason);
    return false;
}
