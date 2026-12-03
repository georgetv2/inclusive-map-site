<?php
declare(strict_types=1);

const IMV_SESSION_IDLE_SECONDS = 86400;

function maps_security_read_web_json(int $maxBytes, string $resultKey = 'success'): ?array {
    $raw = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
    if ($raw !== false && strlen($raw) > $maxBytes) {
        http_response_code(413);
        exit(json_encode([$resultKey => false, 'error' => 'Request body is too large.']));
    }
    $input = $raw === false ? null : json_decode($raw, true, 32);
    return is_array($input) ? $input : null;
}

function maps_security_mission_id($value): bool {
    return is_string($value) && $value !== '' && strlen($value) <= 128;
}

function maps_security_audit(string $event, string $source, string $result, string $actor = '', string $operation = ''): void {
    $entry = ['at' => gmdate('c'), 'event' => $event, 'source' => $source, 'result' => $result];
    foreach (['actor' => $actor, 'operation' => $operation] as $field => $value) {
        if ($value !== '' && preg_match('/\A[a-zA-Z0-9_-]{1,128}\z/', $value)) $entry[$field] = $value;
    }
    error_log('IMV audit ' . json_encode($entry, JSON_UNESCAPED_SLASHES));
}

function maps_security_manager_operation(array $form): string {
    foreach (['entity_action', 'mc_action', 'tourism_action', 'ac_action', 'vr_action',
        'verification_decision', 'new_place_decision'] as $field) {
        $value = $form[$field] ?? '';
        if (is_string($value) && preg_match('/\A[a-z_]{1,48}\z/', $value)) return $field . '_' . $value;
    }
    foreach (['save_place','delete_id','delete_scan_id','delete_request_id','save_volunteer_request',
        'approve_place_request_id','update_barrier_id','place_photo_action','toggle_verified_id',
        'save_translations','save_ai_content','correction_id','send_email_template','save_site_settings'] as $field) {
        if (array_key_exists($field, $form)) return $field;
    }
    return 'manager_post';
}

/** Claims are checked only after Google verifies the signature through its HTTPS endpoint. */
function maps_security_google_claims_valid(array $claims, string $clientId, int $now): bool {
    $issued = filter_var($claims['iat'] ?? null, FILTER_VALIDATE_INT);
    $expires = filter_var($claims['exp'] ?? null, FILTER_VALIDATE_INT);
    return ($claims['aud'] ?? '') === $clientId
        && in_array($claims['iss'] ?? '', ['accounts.google.com', 'https://accounts.google.com'], true)
        && $issued !== false && $issued <= $now + 60
        && $expires !== false && $expires > $now && $expires > $issued && $expires - $issued <= 3660
        && is_string($claims['sub'] ?? null) && preg_match('/\A[a-zA-Z0-9_-]{1,255}\z/', $claims['sub']) === 1
        && filter_var($claims['email'] ?? '', FILTER_VALIDATE_EMAIL) !== false
        && in_array($claims['email_verified'] ?? false, [true, 'true', '1', 1], true);
}

function maps_security_google_authoritative(array $claims): bool {
    return str_ends_with(strtolower($claims['email']), '@gmail.com')
        || (is_string($claims['hd'] ?? null) && $claims['hd'] !== '');
}

/** Return an account only for a matching subject or a verified, unlinked email. */
function maps_security_google_account(array $users, array $claims): array {
    $email = strtolower($claims['email']);
    $emailMatches = [];
    $subjectMatches = [];
    foreach ($users as $index => $user) {
        if (($user['google_id'] ?? '') === $claims['sub']) $subjectMatches[] = $index;
        if (strtolower(trim($user['email'] ?? '')) === $email) $emailMatches[] = $index;
    }
    if (count($subjectMatches) === 1) return ['index' => $subjectMatches[0], 'blocked' => false];
    $authoritative = maps_security_google_authoritative($claims);
    if ($subjectMatches || count($emailMatches) > 1 || !$authoritative) return ['index' => null, 'blocked' => true];
    if (!$emailMatches) return ['index' => null, 'blocked' => false];
    $index = $emailMatches[0];
    $user = $users[$index];
    if (!empty($user['google_id']) || empty($user['email_verified_at'])) return ['index' => null, 'blocked' => true];
    return ['index' => $index, 'blocked' => false];
}

function maps_security_session_is_idle($timestamp, int $now): bool {
    return !is_numeric($timestamp) || (int)$timestamp <= 0 || (int)$timestamp > $now
        || $now - (int)$timestamp >= IMV_SESSION_IDLE_SECONDS;
}

/** Reserve all limits together so concurrent requests cannot exceed a quota. */
function maps_security_reserve(string $bucket, array $limits, ?int $now = null, ?string $file = null): bool {
    $now = $now ?? time();
    if ($file === null) {
        $directory = sys_get_temp_dir() . '/imv-security-' . substr(hash('sha256', __DIR__), 0, 16);
        if (!is_dir($directory) && !@mkdir($directory, 0700, true) && !is_dir($directory)) throw new RuntimeException('Security quota unavailable');
        $file = $directory . '/' . hash('sha256', $bucket) . '.json';
    }
    $handle = @fopen($file, 'c+');
    if (!$handle) throw new RuntimeException('Security quota unavailable');
    try {
        if (!flock($handle, LOCK_EX)) throw new RuntimeException('Security quota unavailable');
        $contents = stream_get_contents($handle);
        if ($contents === false) throw new RuntimeException('Security quota unavailable');
        $records = $contents === '' ? [] : json_decode($contents, true);
        if (!is_array($records)) throw new RuntimeException('Security quota unavailable');
        foreach ($records as $key => $record) if ((int)($record['until'] ?? 0) <= $now) unset($records[$key]);
        foreach ($limits as [$identity, $maximum, $window]) {
            $key = hash('sha256', $identity . '|' . $window);
            if ((int)($records[$key]['count'] ?? 0) >= $maximum) return false;
        }
        foreach ($limits as [$identity, $maximum, $window]) {
            $key = hash('sha256', $identity . '|' . $window);
            $record = $records[$key] ?? ['until' => $now + $window, 'count' => 0];
            $record['count']++;
            $records[$key] = $record;
        }
        $encoded = json_encode($records, JSON_THROW_ON_ERROR);
        rewind($handle);
        if (!ftruncate($handle, 0) || fwrite($handle, $encoded) !== strlen($encoded) || !fflush($handle)) throw new RuntimeException('Security quota unavailable');
        return true;
    } finally {
        flock($handle, LOCK_UN);
        fclose($handle);
    }
}

/** Return an HTTP denial status, or zero when the request is within its budget. */
function maps_security_public_budget(string $bucket, int $perSource, int $global, int $window = 60, string $account = ''): int {
    $identity = $account !== '' ? 'user:' . $account : 'ip:' . (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    try {
        if (maps_security_reserve($bucket, [[$identity, $perSource, $window], ['total', $global, $window]])) return 0;
    } catch (Throwable $error) {
        error_log('Request quota unavailable: ' . $bucket);
        return 503;
    }
    header('Retry-After: ' . $window);
    return 429;
}

function maps_security_enforce_json_budget(string $bucket, int $perSource, int $global, string $account = ''): void {
    $status = maps_security_public_budget($bucket, $perSource, $global, 60, $account);
    if ($status === 0) return;
    http_response_code($status);
    header('Cache-Control: private, no-store');
    echo json_encode(['success'=>false,'error'=>$status === 429 ? 'rate_limited' : 'unavailable']);
    exit;
}

/** Accept only Google Maps destinations for the business application field. */
function maps_security_google_maps_link(mixed $value): ?string {
    if (!is_string($value)) return null;
    $url = trim($value);
    if ($url === '') return '';
    if (strlen($url) > 1000 || str_contains($url, '\\') || !filter_var($url, FILTER_VALIDATE_URL)) return null;
    $parts = parse_url($url);
    if (!$parts || !in_array(strtolower($parts['scheme'] ?? ''), ['https','http'], true)
        || isset($parts['user']) || isset($parts['pass']) || isset($parts['port'])) return null;

    $host = strtolower($parts['host'] ?? '');
    $path = rawurldecode($parts['path'] ?? '/');
    if (str_contains($path, '\\') || preg_match('#(?:^|/)\.{1,2}(?:/|$)|[\x00-\x1f\x7f]#', $path)) return null;
    $allowed = match ($host) {
        'google.com', 'www.google.com', 'google.ge', 'www.google.ge' => (bool)preg_match('#^/maps(?:/|$)#', $path),
        'maps.google.com', 'maps.google.ge' => $path === '/' || (bool)preg_match('#^/maps(?:/|$)#', $path),
        'maps.app.goo.gl' => (bool)preg_match('#^/[A-Za-z0-9_-]+/?$#D', $path),
        'goo.gl' => (bool)preg_match('#^/maps/[A-Za-z0-9_-]+/?$#D', $path),
        default => false,
    };
    return $allowed ? 'https://' . substr($url, strpos($url, '://') + 3) : null;
}

/** External links are displayed to the user and are never fetched by this policy. */
function maps_security_external_site_url(string $value, bool $allowBareHost = false, int $maxLength = 2048): ?string {
    $url = trim($value);
    if ($url === '') return '';
    if ($allowBareHost && !preg_match('#^https?://#i', $url)) $url = 'https://' . $url;
    if (strlen($url) > $maxLength || str_contains($url, '\\') || preg_match('/[\x00-\x20\x7f]/', $url)
        || !filter_var($url, FILTER_VALIDATE_URL)) return null;

    $parts = parse_url($url);
    if (!$parts || isset($parts['user']) || isset($parts['pass'])) return null;
    $scheme = strtolower($parts['scheme'] ?? '');
    if (!in_array($scheme, ['https','http'], true)) return null;
    if (isset($parts['port']) && $parts['port'] !== ($scheme === 'https' ? 443 : 80)) return null;

    $host = strtolower(rtrim($parts['host'] ?? '', '.'));
    if (!filter_var($host, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME)
        || !preg_match('/\.[a-z][a-z0-9-]*$/D', $host)
        || preg_match('/\.(?:local|localhost|internal|home|lan)$/D', $host)) return null;
    return $url;
}

function maps_security_password_valid(string $password): bool {
    return mb_strlen($password) >= 10 && strlen($password) <= 1024;
}

function maps_security_reserve_login_source(string $ip): bool {
    return maps_security_reserve('password-login-source', [['ip:' . $ip, 30, 900], ['total', 600, 900]]);
}

function maps_security_reserve_login_account(string $identifier): bool {
    return maps_security_reserve('password-login-account', [['account:' . strtolower(trim($identifier)), 10, 900]]);
}

function maps_security_prune_password_resets(PDO $db, int $now): void {
    try {
        $delete = $db->prepare('DELETE FROM password_reset_tokens WHERE created_at <= ? AND expires_at <= ? LIMIT 1000');
        $delete->execute([$now - 86400, $now]);
    } catch (PDOException $error) {
        // Installations that have never requested a reset may not have this table.
        if ((int)($error->errorInfo[1] ?? 0) !== 1146) throw $error;
    }
}
