<?php
declare(strict_types=1);
require_once __DIR__ . '/email-verification.php';

function maps_profile_email_issue(array $user, string $email, ?callable $send = null): array {
    imv_ev_rate('profile-email:' . (string)$user['id'], 3);
    imv_ev_rate('profile-email-ip:' . (string)($_SERVER['REMOTE_ADDR'] ?? ''), 10);
    $token = bin2hex(random_bytes(32));
    $pending = ['email' => $email, 'token_hash' => hash('sha256', $token), 'expires' => time() + 1800];
    if ($send === null) {
        $send = static function (string $email, string $token): bool {
            require_once __DIR__ . '/mail_helper.php';
            $url = 'https://inclusivemap.app/confirm-email-change.php?mode=confirm#token=' . rawurlencode($token);
            $body = '<p>ელფოსტის შეცვლა დაადასტურეთ ქვემოთ მოცემული ბმულით. ბმული მოქმედებს 30 წუთი.</p>'
                . '<p>Confirm your new email address using this link. The link expires in 30 minutes.</p>'
                . '<p><a href="' . htmlspecialchars($url, ENT_QUOTES, 'UTF-8') . '">ელფოსტის დადასტურება / Confirm email</a></p>';
            return send_system_email($email, 'Inclusive Map — Confirm your new email', maps_email_layout('ელფოსტის შეცვლა / Change email', $body));
        };
    }
    if (!$send($email, $token)) throw new RuntimeException('Verification email could not be sent');
    return $pending;
}

function maps_profile_email_confirm(string $token): array {
    $db = maps_db();
    $lock = $db->prepare('SELECT GET_LOCK(?,10)');
    $lock->execute(['ih_store_users']);
    if (!$lock->fetchColumn()) throw new RuntimeException('Account update unavailable');
    try {
        $db->beginTransaction();
        $query = $db->prepare("SELECT id,payload FROM users WHERE JSON_UNQUOTE(JSON_EXTRACT(payload,'$.pending_email_change.token_hash'))=? FOR UPDATE");
        $query->execute([hash('sha256', $token)]);
        $row = $query->fetch(PDO::FETCH_ASSOC);
        $user = $row ? json_decode($row['payload'], true) : null;
        $pending = $user['pending_email_change'] ?? [];
        if (!$user || (int)($pending['expires'] ?? 0) <= time() || !hash_equals((string)($pending['token_hash'] ?? ''), hash('sha256', $token))) throw new DomainException('ბმული არასწორია ან ვადაგასულია. / The link is invalid or expired.');
        $email = (string)$pending['email'];
        $query = $db->prepare("SELECT id FROM users WHERE id<>? AND LOWER(TRIM(JSON_UNQUOTE(JSON_EXTRACT(payload,'$.email'))))=? LIMIT 1");
        $query->execute([$row['id'], $email]);
        if ($query->fetchColumn()) throw new DomainException('ეს ელფოსტა უკვე დაკავებულია. / Email address is already in use.');
        $oldEmail = (string)($user['email'] ?? '');
        if (strcasecmp((string)($user['username'] ?? ''), $oldEmail) === 0) $user['username'] = $email;
        $user['email'] = $email;
        $user['email_verified_at'] = gmdate('c');
        $user['password_changed_at'] = microtime(true);
        unset($user['pending_email_change']);
        $query = $db->prepare('UPDATE users SET payload=?,username=? WHERE id=?');
        $query->execute([json_encode($user, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), $user['username'], $row['id']]);
        try {
            $query = $db->prepare('UPDATE password_reset_tokens SET used_at=? WHERE user_id=? AND used_at IS NULL');
            $query->execute([time(), $row['id']]);
        } catch (PDOException $error) { if (($error->errorInfo[1] ?? 0) != 1146) throw $error; }
        $db->commit();
        return ['old_email' => $oldEmail, 'user_id' => (string)$row['id']];
    } catch (Throwable $error) {
        if ($db->inTransaction()) $db->rollBack();
        throw $error;
    } finally {
        $release = $db->prepare('SELECT RELEASE_LOCK(?)');
        $release->execute(['ih_store_users']);
    }
}
