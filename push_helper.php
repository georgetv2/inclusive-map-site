<?php
require_once __DIR__ . '/app/Database/Connection.php';
// Mobile push credentials remain outside the public site; device tokens live in the database.
function maps_push_storage_path(string $name): string {
    return dirname(__DIR__) . '/' . $name;
}

function maps_push_db(): PDO {
    static $ready = false;
    $db = MapsDatabaseConnection::get();
    if ($ready) return $db;
    try {
        $db->query('SELECT token_hash FROM push_device_tokens LIMIT 0');
    } catch (PDOException $error) {
        if (($error->errorInfo[1] ?? 0) != 1146) throw $error;
        $db->exec('CREATE TABLE IF NOT EXISTS push_device_tokens (token_hash VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL, user_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL, role VARCHAR(32) NOT NULL, token TEXT NOT NULL, updated_at BIGINT NOT NULL, PRIMARY KEY(token_hash), KEY push_user_id(user_id), KEY push_role(role)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
    }
    $check = $db->query("SELECT 1 FROM push_device_tokens WHERE token_hash='__migration__'");
    if (!$check->fetchColumn()) {
        $lock = $db->prepare('SELECT GET_LOCK(?,10)');
        $lock->execute(['imv_push_tokens_db_import']);
        if (!(bool)$lock->fetchColumn()) throw new RuntimeException('Push token import is busy');
        try {
            $check = $db->query("SELECT 1 FROM push_device_tokens WHERE token_hash='__migration__'");
            if (!$check->fetchColumn()) {
                $path = maps_push_storage_path('.inclusive_map_push_tokens.json');
                $legacy = is_file($path) ? json_decode((string)file_get_contents($path), true) : [];
                if (!is_array($legacy)) throw new RuntimeException('Invalid legacy push tokens');
                $db->beginTransaction();
                try {
                    $insert = $db->prepare('INSERT INTO push_device_tokens(token_hash,user_id,role,token,updated_at) VALUES(?,?,?,?,?) ON DUPLICATE KEY UPDATE token_hash=token_hash');
                    foreach ($legacy as $row) if (is_array($row) && !empty($row['token']) && !empty($row['user_id'])) {
                        $insert->execute([hash('sha256', (string)$row['token']), (string)$row['user_id'], (string)($row['role'] ?? 'requester'), (string)$row['token'], (int)($row['updated_at'] ?? time())]);
                    }
                    $insert->execute(['__migration__', '__migration__', '', '', time()]);
                    $db->commit();
                } catch (Throwable $error) {
                    $db->rollBack();
                    throw $error;
                }
            }
        } finally {
            $release = $db->prepare('SELECT RELEASE_LOCK(?)');
            $release->execute(['imv_push_tokens_db_import']);
        }
    }
    $ready = true;
    return $db;
}

function maps_push_tokens(): array {
    try {
        return maps_push_db()->query("SELECT user_id,role,token,updated_at FROM push_device_tokens WHERE token_hash<>'__migration__'")->fetchAll(PDO::FETCH_ASSOC);
    } catch (Throwable $error) {
        error_log('Push token read: ' . $error->getMessage());
        return [];
    }
}

function maps_push_change_token(string $userId, string $role, string $token, bool $remove): bool {
    try {
        $db = maps_push_db();
        $hash = hash('sha256', $token);
        if ($remove) {
            $query = $db->prepare('DELETE FROM push_device_tokens WHERE token_hash=? AND user_id=?');
            $query->execute([$hash, $userId]);
        } else {
            // A device token belongs to one account, including after account switching.
            $query = $db->prepare('INSERT INTO push_device_tokens(token_hash,user_id,role,token,updated_at) VALUES(?,?,?,?,?) ON DUPLICATE KEY UPDATE user_id=VALUES(user_id),role=VALUES(role),token=VALUES(token),updated_at=VALUES(updated_at)');
            $query->execute([$hash, $userId, $role, $token, time()]);
        }
        return true;
    } catch (Throwable $error) {
        error_log('Push token update: ' . $error->getMessage());
        return false;
    }
}

function maps_push_current_registration(PDOStatement $lookup, array $target): ?int {
    $lookup->execute([hash('sha256', $target['token']), $target['user_id'], $target['role']]);
    $updatedAt = $lookup->fetchColumn();
    return $updatedAt === false ? null : (int)$updatedAt;
}

function maps_push_is_unregistered(int $status, string $response): bool {
    if ($status !== 404) return false;
    $data = json_decode($response, true, 16);
    foreach ((array)($data['error']['details'] ?? []) as $detail) {
        if (($detail['@type'] ?? null) === 'type.googleapis.com/google.firebase.fcm.v1.FcmError' &&
            ($detail['errorCode'] ?? null) === 'UNREGISTERED') return true;
    }
    return false;
}

function maps_push_access_token(array $credentials): ?string {
    if (empty($credentials['client_email']) || empty($credentials['private_key'])) return null;
    $now = time();
    $encode = static function (array $value): string {
        return rtrim(strtr(base64_encode(json_encode($value, JSON_UNESCAPED_SLASHES)), '+/', '-_'), '=');
    };
    $jwt = $encode(['alg' => 'RS256', 'typ' => 'JWT']) . '.' . $encode([
        'iss' => $credentials['client_email'],
        'scope' => 'https://www.googleapis.com/auth/firebase.messaging',
        'aud' => 'https://oauth2.googleapis.com/token',
        'iat' => $now,
        'exp' => $now + 3600
    ]);
    if (!openssl_sign($jwt, $signature, $credentials['private_key'], OPENSSL_ALGO_SHA256)) return null;
    $jwt .= '.' . rtrim(strtr(base64_encode($signature), '+/', '-_'), '=');
    $curl = curl_init('https://oauth2.googleapis.com/token');
    curl_setopt_array($curl, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => http_build_query([
        'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer', 'assertion' => $jwt
    ]), CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8]);
    $result = curl_exec($curl);
    $status = curl_getinfo($curl, CURLINFO_HTTP_CODE);
    curl_close($curl);
    if ($status !== 200) return null;
    $body = json_decode((string)$result, true);
    return is_array($body) ? ($body['access_token'] ?? null) : null;
}

function maps_push_send(array $targets, string $title, string $body, string $event, string $requestId): bool {
    if (!$targets || !function_exists('curl_init') || !function_exists('openssl_sign')) return false;
    $path = maps_push_storage_path('.inclusive_map_firebase_service_account.json');
    if (!is_file($path)) return false;
    $credentials = json_decode((string)file_get_contents($path), true);
    if (!is_array($credentials) || empty($credentials['project_id'])) return false;
    $accessToken = maps_push_access_token($credentials);
    if (!$accessToken) { error_log('Inclusive Map push: OAuth token unavailable'); return false; }
    $url = 'https://fcm.googleapis.com/v1/projects/' . rawurlencode($credentials['project_id']) . '/messages:send';
    $sent = false;
    try {
        $db = maps_push_db();
        $lookup = $db->prepare('SELECT updated_at FROM push_device_tokens WHERE token_hash=? AND user_id=? AND role=?');
        $prune = $db->prepare('DELETE FROM push_device_tokens WHERE token_hash=? AND user_id=? AND role=? AND updated_at=?');
    } catch (Throwable $error) {
        error_log('Inclusive Map push: device registry unavailable');
        return false;
    }
    foreach ($targets as $row) {
        // A queued notification may outlive logout, erasure or a device account switch.
        try {
            $registeredAt = maps_push_current_registration($lookup, $row);
        } catch (Throwable $error) {
            error_log('Inclusive Map push: device registration lookup failed');
            break;
        }
        if ($registeredAt === null) continue;
        $payload = ['message' => [
            'token' => $row['token'],
            'notification' => ['title' => $title, 'body' => $body],
            'data' => ['event' => $event, 'request_id' => $requestId, 'recipient_id' => (string)$row['user_id']],
            'android' => ['priority' => 'high', 'notification' => ['visibility' => 'PRIVATE']]
        ]];
        $curl = curl_init($url);
        curl_setopt_array($curl, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $accessToken, 'Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 5]);
        $response = curl_exec($curl);
        $status = curl_getinfo($curl, CURLINFO_HTTP_CODE);
        curl_close($curl);
        if ($status >= 200 && $status < 300) {
            $sent = true;
        } elseif (maps_push_is_unregistered($status, (string)$response)) {
            try {
                $prune->execute([hash('sha256', $row['token']), $row['user_id'], $row['role'], $registeredAt]);
            } catch (Throwable $error) {
                error_log('Inclusive Map push: expired registration cleanup failed');
            }
        } else {
            error_log('Inclusive Map push failed: HTTP ' . $status);
        }
    }
    return $sent;
}

function maps_push_notify(array $selector, string $title, string $body, string $event, string $requestId): void {
    $targets = array_values(array_filter(maps_push_tokens(), static function ($row) use ($selector) {
        if (!is_array($row) || empty($row['token'])) return false;
        if (isset($selector['user_id'])) return (string)($row['user_id'] ?? '') === (string)$selector['user_id'];
        return ($row['role'] ?? '') === 'volunteer' && (string)($row['user_id'] ?? '') !== (string)($selector['exclude_user_id'] ?? '');
    }));
    if (!$targets) return;
    register_shutdown_function(static function () use ($targets, $title, $body, $event, $requestId) {
        if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
        maps_push_send($targets, $title, $body, $event, $requestId);
    });
}
