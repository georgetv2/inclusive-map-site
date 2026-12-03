<?php
declare(strict_types=1);

/** Return a rejection before any account data is changed. Native clients omit Origin. */
function imv_account_deletion_error(array $server, array $session, array $input, ?array $user, float $now): ?string {
    if (($server['REQUEST_METHOD'] ?? '') !== 'POST') return 'method_not_allowed';
    if (!$user || empty($session['user_id'])) return 'unauthorized';
    return imv_account_deletion_request_error($server, $session, $input, $now);
}

function imv_account_deletion_request_error(array $server, array $session, array $input, float $now): ?string {
    $origin = (string)($server['HTTP_ORIGIN'] ?? '');
    $expected = (!empty($server['HTTPS']) && $server['HTTPS'] !== 'off' ? 'https' : 'http').'://'.strtolower((string)($server['HTTP_HOST'] ?? ''));
    if ($origin !== '' && strtolower($origin) !== $expected) return 'forbidden';
    $token = $session['account_delete_csrf'] ?? '';
    if (!is_string($token) || $token === '' || !is_string($input['csrf'] ?? null) || !hash_equals($token, $input['csrf'])) return 'forbidden';
    if (($input['confirm'] ?? false) !== true) return 'confirmation_required';
    $authTime = (float)($session['auth_time'] ?? 0);
    if ($authTime <= 0 || $authTime > $now || $now - $authTime > 600) return 'reauthentication_required';
    return null;
}
