<?php
// Login identifiers are registered email addresses; usernames are never matched.
function imv_auth_email_user(array $users, string $email, string $password): ?array {
    $email = strtolower(trim($email));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) return null;
    $found = null;
    foreach ($users as $user) {
        if (strtolower(trim((string)($user['email'] ?? ''))) !== $email
            || !password_verify($password, (string)($user['password_hash'] ?? ''))) continue;
        // Legacy duplicate emails with identical passwords cannot select an arbitrary account.
        if ($found !== null) return null;
        $found = $user;
    }
    return $found;
}
