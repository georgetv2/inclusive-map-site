<?php
declare(strict_types=1);

function imv_manager_password_hash(): string {
    $hash = @file_get_contents(dirname(__DIR__, 2) . '/.maps_manager_password_hash');
    return is_string($hash) ? trim($hash) : '';
}

function imv_manager_session_begin(string $passwordHash, int $now): void {
    $_SESSION['logged_in'] = true;
    $_SESSION['manager_signed_in_at'] = $now;
    $_SESSION['manager_active_at'] = $now;
    $_SESSION['manager_credential'] = hash('sha256', $passwordHash);
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

function imv_manager_session_check(int $now, bool $managerPage): void {
    $started = $_SESSION['manager_signed_in_at'] ?? null;
    $active = $_SESSION['manager_active_at'] ?? null;
    $credential = $_SESSION['manager_credential'] ?? '';
    $currentHash = imv_manager_password_hash();
    if (!is_int($started) || !is_int($active) || $started > $active || $active > $now
        || $now - $started >= 8 * 3600 || $now - $active >= 30 * 60
        || $currentHash === '' || !is_string($credential)
        || !hash_equals(hash('sha256', $currentHash), $credential)) {
        unset($_SESSION['logged_in'], $_SESSION['manager_signed_in_at'], $_SESSION['manager_active_at'],
            $_SESSION['manager_credential'], $_SESSION['csrf_token']);
        return;
    }
    if ($managerPage) $_SESSION['manager_active_at'] = $now;
}
