<?php
$host = $_SERVER['HTTP_HOST'] ?? '';
$cookieDomain = '';

// Check if the request is on the production domain
if (strpos($host, 'inclusivehub.ge') !== false) {
    $cookieDomain = '.inclusivehub.ge';
}

if (session_status() === PHP_SESSION_NONE) {
    // Use a host-only cookie on inclusivemap.app and a shared cookie on inclusivehub.ge.
    $cookieParams = [
        'lifetime' => 0,
        'path' => '/',
        'secure' => true,
        'httponly' => true,
        'samesite' => 'Lax'
    ];
    if ($cookieDomain !== '') $cookieParams['domain'] = $cookieDomain;
    session_set_cookie_params($cookieParams);
    session_start();
}

// 24-Hour Inactivity Session Timeout (86400 seconds)
if (isset($_SESSION['user_id'])) {
    require_once __DIR__ . '/app/Database/Connection.php';
    $sessionUserQuery = MapsDatabaseConnection::get()->prepare('SELECT payload FROM users WHERE id = ?');
    $sessionUserQuery->execute([(string)$_SESSION['user_id']]);
    $sessionUserPayload = json_decode((string)$sessionUserQuery->fetchColumn(), true);
    $sessionUserExists = is_array($sessionUserPayload);
    $passwordSessionExpired = $sessionUserExists && (float)($sessionUserPayload['password_changed_at'] ?? 0) > (float)($_SESSION['auth_time'] ?? 0);
    if (!$sessionUserExists || $passwordSessionExpired || (isset($_SESSION['last_active_timestamp']) && (time() - intval($_SESSION['last_active_timestamp']) > 86400))) {
        // Session expired due to inactivity
        $_SESSION = array();
        if (ini_get("session.use_cookies")) {
            $params = session_get_cookie_params();
            $expiredCookie = [
                'expires' => time() - 42000,
                'path' => $params['path'],
                'secure' => $params['secure'],
                'httponly' => $params['httponly'],
                'samesite' => $params['samesite'] ?? 'Lax'
            ];
            if (!empty($params['domain'])) $expiredCookie['domain'] = $params['domain'];
            setcookie(session_name(), '', $expiredCookie);
        }
        @session_destroy();
        session_id('');
        session_start();
    } else {
        $_SESSION['last_active_timestamp'] = time();
    }
}

/**
 * Shared data directory resolution
 */
function get_data_dir() {
    $dir = __DIR__;
    if (strpos($dir, 'public_html' . DIRECTORY_SEPARATOR . 'maps') !== false || strpos($dir, 'public_html/maps') !== false) {
        $subdomainPath = realpath($dir . '/../../maps.inclusivehub.ge');
        if ($subdomainPath && is_dir($subdomainPath)) {
            return $subdomainPath;
        }
    }
    return $dir;
}
