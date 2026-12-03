<?php
require_once __DIR__ . '/security-controls.php';
$host = $_SERVER['HTTP_HOST'] ?? '';
$cookieDomain = '';

function imv_end_session(string $cookieDomain): void {
    $expired = [
        'expires' => time() - 3600,
        'path' => '/',
        'secure' => true,
        'httponly' => true,
        'samesite' => 'Lax',
    ];
    $host = strtolower((string)parse_url('https://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST));
    $domains = array_unique(['', $cookieDomain, $host]);
    foreach ($domains as $domain) {
        if ($domain !== '' && !preg_match('/\A\.?[a-z0-9-]+(?:\.[a-z0-9-]+)+\z/', $domain)) continue;
        setcookie('remember_user_id', '', $expired + ['domain' => $domain]);
    }
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', array_replace($expired, [
            'path' => $params['path'] ?: '/',
            'domain' => $params['domain'],
        ]));
        if ($params['domain'] !== '' || ($params['path'] !== '/' && $params['path'] !== '')) {
            setcookie(session_name(), '', $expired);
        }
    }
    if (session_status() === PHP_SESSION_ACTIVE) session_destroy();
}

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

if (!empty($_SESSION['logged_in'])) {
    require_once __DIR__ . '/manager/session-policy.php';
    $script = str_replace('\\', '/', (string)($_SERVER['SCRIPT_FILENAME'] ?? ''));
    $managerRoot = str_replace('\\', '/', __DIR__) . '/manager/';
    imv_manager_session_check(time(), str_starts_with($script, $managerRoot));
}

if (isset($_SESSION['user_id'])) {
    require_once __DIR__ . '/app/Database/Connection.php';
    $sessionUserQuery = MapsDatabaseConnection::get()->prepare('SELECT payload FROM users WHERE id = ?');
    $sessionUserQuery->execute([(string)$_SESSION['user_id']]);
    $sessionUserPayload = json_decode((string)$sessionUserQuery->fetchColumn(), true);
    $sessionUserExists = is_array($sessionUserPayload);
    $passwordSessionExpired = $sessionUserExists && (float)($sessionUserPayload['password_changed_at'] ?? 0) > (float)($_SESSION['auth_time'] ?? 0);
    $now = time();
    if (!$sessionUserExists || $passwordSessionExpired
        || maps_security_session_is_idle($_SESSION['last_active_timestamp'] ?? $_SESSION['auth_time'] ?? null, $now)) {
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
        $_SESSION['last_active_timestamp'] = $now;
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
