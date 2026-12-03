<?php
declare(strict_types=1);
$apiRoot = dirname(__DIR__, 2);
$root = $apiRoot;
require_once $apiRoot . '/session_helper.php';
require_once $apiRoot . '/app/Data/MapsStore.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
function api_response(array $data, int $status = 200): never { http_response_code($status); echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function api_problem(string $code, string $message, int $status = 400, array $extra = []): never { api_response(array_merge(['ok'=>false,'error'=>['code'=>$code,'message'=>$message]], $extra), $status); }
function api_require_method(string|array $methods): void {
    $allowed = (array)$methods;
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if (!in_array($method, $allowed, true)) {
        header('Allow: ' . implode(', ', $allowed));
        api_problem('method_not_allowed', 'Method not allowed.', 405);
    }
    $reading = $method === 'GET';
    if (!$reading && $method !== 'HEAD') {
        $origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
        $fetchSite = (string)($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '');
        $host = (string)($_SERVER['HTTP_HOST'] ?? '');
        $local = in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)
            && preg_match('/\A(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]+)?\z/i', $host);
        $expectedOrigin = ($local ? 'http://' : 'https://') . $host;
        if (in_array($fetchSite, ['cross-site', 'same-site'], true) ||
            ($origin !== '' && ($host === '' || strcasecmp($origin, $expectedOrigin) !== 0))) {
            api_problem('forbidden_origin', 'Forbidden origin.', 403);
        }
    }
    $quota = maps_security_public_budget($reading ? 'mobile-api-read' : 'mobile-api-write',
        $reading ? 180 : 90, $reading ? 3600 : 1800);
    if ($quota === 429) api_problem('rate_limited', 'Too many requests. Try again later.', 429);
    if ($quota) api_problem('quota_unavailable', 'Please try again later.', 503);
}
function api_read_json(?string $filename = null, int $maxBytes = 32768): array {
    if ($filename !== null) return MapsStore::read($filename);
    $raw = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
    if ($raw === false) return [];
    if (strlen($raw) > $maxBytes) api_problem('payload_too_large', 'Request is too large.', 413);
    if (trim($raw) === '') return [];
    $data = json_decode($raw, true);
    if (!is_array($data)) api_problem('invalid_json', 'Invalid JSON body.', 400);
    return $data;
}
function api_site_root(): string { return dirname(__DIR__,2); }
function api_users(): array { return MapsStore::read('users.json'); }
function api_public_user(array $user): array { return ['id'=>(string)($user['id']??''),'user_id'=>(string)($user['id']??''),'username'=>(string)($user['username']??''),'full_name'=>(string)($user['full_name']??$user['username']??''),'role'=>(string)($user['role']??''),'avatar'=>$user['avatar']??null,'phone'=>$user['phone']??null,'email'=>$user['email']??null,'age'=>$user['age']??null,'bio'=>$user['bio']??null]; }
function api_bearer_token(): ?string {
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($header === '' && function_exists('getallheaders')) {
        $headers = getallheaders();
        $header = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    }
    if ($header === '') return null;
    if (!preg_match('/\ABearer[ \t]+([A-Za-z0-9_-]{43})\z/i', trim((string)$header), $match)) {
        api_problem('unauthorized', 'Invalid authorization header.', 401);
    }
    return $match[1];
}
function api_find_user(string $idOrUsername, bool $idOnly = false): ?array { foreach(api_users() as $user){ if(!is_array($user))continue; if((string)($user['id']??'')===$idOrUsername||(!$idOnly&&(strcasecmp((string)($user['username']??''),$idOrUsername)===0||((string)($user['email']??'')!==''&&strcasecmp((string)$user['email'],$idOrUsername)===0))))return $user; } return null; }
function api_current_user(): ?array {
    $bearer = api_bearer_token();
    if ($bearer) {
        $hash = hash('sha256', $bearer);
        $db = MapsDatabaseConnection::get();
        $now = time();
        try {
            $lookup = $db->prepare('SELECT t.payload AS token, u.payload AS account FROM api_tokens t JOIN users u ON u.id=t.user_id WHERE t.token_hash=? AND t.expires_at>?');
            $lookup->execute([$hash, $now]);
            $row = $lookup->fetch();
            if (!$row) return null;
            $token = json_decode($row['token'], true, 16, JSON_THROW_ON_ERROR);
            $user = json_decode($row['account'], true, 64, JSON_THROW_ON_ERROR);
            if (!is_array($token) || !is_array($user) ||
                maps_security_session_is_idle($token['last_used_at'] ?? $token['created_at'] ?? null, $now) ||
                (float)($user['password_changed_at'] ?? 0) >= (float)($token['created_at'] ?? 0)) return null;
            $touch = $db->prepare("UPDATE api_tokens SET payload=JSON_SET(payload,'$.last_used_at',CAST(? AS UNSIGNED)) WHERE token_hash=? AND expires_at>?");
            $touch->execute([$now, $hash, $now]);
        } catch (Throwable $error) {
            error_log('Mobile token verification failed');
            api_problem('token_store_unavailable','Authentication service is unavailable.',503);
        }
        $public = api_public_user($user);
        $public['auth_source'] = 'token';
        return $public;
    }
    $id = (string)($_SESSION['user_id'] ?? '');
    if ($id === '') return null;
    $user = api_find_user($id, true);
    if (!$user) return null;
    $public = api_public_user($user);
    $public['auth_source'] = 'session';
    return $public;
}
function api_require_user(?array $roles=null): array { $user=api_current_user(); if(!$user)api_problem('unauthorized','Authentication required.',401); if($roles!==null&&!in_array((string)$user['role'],$roles,true))api_problem('forbidden','You do not have permission for this action.',403); return $user; }
function api_issue_token(array $user, string $deviceName = 'mobile'): array {
    $plain = rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
    $expires = time() + 60 * 60 * 24 * 30;
    $db = MapsDatabaseConnection::get();
    try {
        $cleanup = $db->prepare('DELETE FROM api_tokens WHERE expires_at<=? ORDER BY expires_at LIMIT 100');
        $cleanup->execute([time()]);
        $db->beginTransaction();
        $lookup = $db->prepare('SELECT payload FROM users WHERE id=? FOR UPDATE');
        $lookup->execute([(string)$user['id']]);
        $fresh = json_decode((string)$lookup->fetchColumn(), true);
        if (!$fresh || !hash_equals((string)($fresh['password_hash'] ?? ''), (string)($user['password_hash'] ?? '')) ||
            (float)($fresh['password_changed_at'] ?? 0) !== (float)($user['password_changed_at'] ?? 0)) {
            $db->rollBack();
            api_problem('credentials_changed', 'Please sign in again.', 401);
        }
        $token = ['id' => bin2hex(random_bytes(8)), 'token_hash' => hash('sha256', $plain),
            'user_id' => (string)$user['id'], 'device_name' => mb_strcut(trim($deviceName) ?: 'mobile', 0, 80, 'UTF-8'),
            'created_at' => microtime(true), 'last_used_at' => time(), 'expires_at' => $expires];
        $insert = $db->prepare('INSERT INTO api_tokens(id,token_hash,user_id,expires_at,payload) VALUES(?,?,?,?,?)');
        $insert->execute([$token['id'], $token['token_hash'], $token['user_id'], $expires, json_encode($token, JSON_THROW_ON_ERROR)]);
        $db->commit();
    } catch (Throwable $error) {
        if ($db->inTransaction()) $db->rollBack();
        error_log('Mobile token issuance failed');
        api_problem('token_store_unavailable','Authentication service is unavailable.',503);
    }
    return ['access_token' => $plain, 'token_type' => 'Bearer', 'expires_at' => gmdate('c', $expires)];
}
function api_revoke_current_token(): void {
    $plain = api_bearer_token();
    if ($plain === null) return;
    try {
        $delete = MapsDatabaseConnection::get()->prepare('DELETE FROM api_tokens WHERE token_hash=?');
        $delete->execute([hash('sha256', $plain)]);
    } catch (Throwable $error) {
        error_log('Mobile token revocation failed');
        api_problem('token_store_unavailable','Authentication service is unavailable.',503);
    }
}
