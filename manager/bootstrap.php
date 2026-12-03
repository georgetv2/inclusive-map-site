<?php
require_once dirname(__DIR__) . '/session_helper.php';
require_once __DIR__ . '/session-policy.php';
require_once __DIR__ . '/db_bridge.php';
require_once dirname(__DIR__) . '/place-photo-storage.php';
require_once dirname(__DIR__) . '/document-access.php';
require_once dirname(__DIR__) . '/app/Support/VenueAccessVisibility.php';
if (empty($_SESSION['csrf_token'])) { $_SESSION['csrf_token'] = bin2hex(random_bytes(32)); }
header('X-Frame-Options: SAMEORIGIN');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('Cache-Control: private, no-store');
$post = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST';
if (empty($_SESSION['logged_in']) && (isset($_GET['action']) || isset($_POST['action']) || ($post && !isset($_POST['login'])))) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Forbidden');
}


$manager_backup_features_disabled = ['download_full_site_zip','restore_full_site_zip','download_backup','restore_backup'];
$requested_backup_action = (string)($_REQUEST['action'] ?? '');
if (in_array($requested_backup_action, $manager_backup_features_disabled, true)) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Not Found');
}
define('DB_PATH', '../osm_places.json');
define('CATS_PATH', '../categories.json');
define('CONFIG_PATH', '../site_config.json');
define('SCANS_PATH', '../ai_scans.json');
define('REQUESTS_PATH', '../volunteer_requests.json');
define('USERS_PATH', '../users.json');
define('REVIEWS_PATH', '../volunteer_reviews.json');
define('TEMPLATES_PATH', '../email_templates.json');
define('CHATS_PATH', '../chat_messages.json');
define('PLACE_REQUESTS_PATH', '../place_requests.json');
define('B2B_COMPANIES_PATH', '../b2b_companies.json');

// Helper to save JSON data
function save_json($path, $data) {
    return manager_save_json($path, $data);
}

// Handle logout
if (isset($_GET['action']) && $_GET['action'] == 'logout') {
    if (!empty($_SESSION['logged_in'])) maps_security_audit('logout', 'manager', 'completed', 'admin');
    session_destroy();
    header('Location: index.php');
    exit;
}

// Handle login submission
$error = '';
if (isset($_POST['login'])) {
    $adminPasswordHash = imv_manager_password_hash();
    $user = $_POST['username'] ?? '';
    $pass = $_POST['password'] ?? '';
    require_once __DIR__.'/login-throttle.php';
    try { $loginResult=imv_manager_login_attempt((string)($_SERVER['REMOTE_ADDR']??'unknown'),is_string($user)?$user:'',is_string($pass)?$pass:'',$adminPasswordHash,time()); }
    catch (Throwable $e) { error_log('Manager login protection: '.$e->getMessage()); $loginResult='unavailable'; }
    maps_security_audit('login', 'manager', $loginResult, $loginResult === 'valid' ? 'admin' : '');
    if ($loginResult === 'valid') {
        session_regenerate_id(true);
        imv_manager_session_begin($adminPasswordHash, time());
        header('Location: index.php');
        exit;
    } elseif ($loginResult === 'limited') {
        http_response_code(429); header('Retry-After: 900');
        $error = 'მცდელობების ლიმიტი ამოიწურა. სცადეთ 15 წუთში.';
    } elseif ($loginResult === 'unavailable') {
        http_response_code(503);
        $error = 'შესვლა დროებით მიუწვდომელია. სცადეთ მოგვიანებით.';
    } else {
        $error = 'არასწორი მომხმარებელი ან პაროლი!';
    }
}

// If not logged in, render login panel
if (!isset($_SESSION['logged_in']) || !$_SESSION['logged_in']) {
    ?>
    <!DOCTYPE html>
    <html lang="ka">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>შესვლა | Inclusive Map-ის ადმინისტრაცია</title>
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700&display=swap" rel="stylesheet">
        <style>
            :root {
                --bg: #f8fafc;
                --card-bg: #ffffff;
                --primary: #2563eb;
                --primary-hover: #1d4ed8;
                --text: #0f172a;
                --text-muted: #64748b;
                --border: #e2e8f0;
            }
            * {
                box-sizing: border-box;
                margin: 0;
                padding: 0;
                font-family: 'Outfit', sans-serif;
            }
            body {
                background: #f1f5f9;
                color: var(--text);
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
            }
            .login-card {
                background: var(--card-bg);
                border: 1px solid var(--border);
                border-radius: 16px;
                padding: 30px;
                width: 100%;
                max-width: 400px;
                box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08);
                text-align: center;
            }
            .logo-title {
                font-size: 1.6rem;
                font-weight: 700;
                margin-bottom: 6px;
                color: var(--text);
                letter-spacing: -0.5px;
            }
            .logo-sub {
                color: var(--text-muted);
                font-size: 0.85rem;
                margin-bottom: 25px;
            }
            .form-group {
                text-align: left;
                margin-bottom: 16px;
            }
            label {
                display: block;
                font-size: 0.75rem;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                margin-bottom: 6px;
                color: var(--text-muted);
            }
            input {
                width: 100%;
                background: #ffffff;
                border: 1px solid var(--border);
                border-radius: 8px;
                padding: 10px 14px;
                color: var(--text);
                font-size: 0.9rem;
                outline: none;
                transition: border-color 0.2s, box-shadow 0.2s;
            }
            input:focus {
                border-color: var(--primary);
                box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
            }
            .btn-login {
                width: 100%;
                background: var(--primary);
                color: white;
                border: none;
                border-radius: 8px;
                padding: 12px;
                font-size: 0.95rem;
                font-weight: 700;
                cursor: pointer;
                transition: background 0.2s, transform 0.1s;
                margin-top: 5px;
            }
            .btn-login:hover {
                background: var(--primary-hover);
            }
            .btn-login:active {
                transform: scale(0.98);
            }
            .error-banner {
                background: #fef2f2;
                border: 1px solid #fee2e2;
                color: #ef4444;
                font-size: 0.8rem;
                padding: 8px;
                border-radius: 6px;
                margin-bottom: 16px;
                text-align: center;
            }
        </style>
    </head>
    <body>
        <main class="login-card">
            <h1 class="logo-title">Inclusive Map</h1>
            <p class="logo-sub">ადმინისტრაციის პანელი</p>
            
            <?php if ($error): ?>
                <div class="error-banner"><?= htmlspecialchars($error) ?></div>
            <?php endif; ?>

            <form method="POST">
                <div class="form-group">
                    <label for="manager-username">მომხმარებელი</label>
                    <input id="manager-username" type="text" name="username" required autocomplete="username">
                </div>
                <div class="form-group">
                    <label for="manager-password">პაროლი</label>
                    <input id="manager-password" type="password" name="password" required autocomplete="current-password">
                </div>
                <button type="submit" name="login" class="btn-login">შესვლა</button>
            </form>
            <a href="/" style="display:inline-block;margin-top:18px;color:var(--primary);font-size:0.9rem;text-decoration:none;">← საიტზე დაბრუნება</a>
        </main>
    
</body>
    </html>
    <?php
    exit;
}

if ($post) {
    $postedCsrf = $_POST['csrf_token'] ?? '';
    if (!is_string($postedCsrf) || !hash_equals($_SESSION['csrf_token'], $postedCsrf)) {
        maps_security_audit('admin_action', 'manager', 'invalid_csrf', 'admin');
        http_response_code(403);
        header('Content-Type: text/plain; charset=utf-8');
        exit('Invalid request token');
    }
    maps_security_audit('admin_action', 'manager', 'authorized', 'admin', maps_security_manager_operation($_POST));
}

// Access and CSRF checks must finish before private records are loaded.
$places = manager_read_json(DB_PATH);
$categories = manager_read_json(CATS_PATH);
$site_config = manager_read_json(CONFIG_PATH);
$scans = manager_read_json(SCANS_PATH);
$volunteer_requests = manager_read_json(REQUESTS_PATH);
$users = manager_read_json(USERS_PATH);
$reviews = manager_read_json(REVIEWS_PATH);
$chats = manager_read_json(CHATS_PATH);
$place_requests = manager_read_json(PLACE_REQUESTS_PATH);
require_once __DIR__ . '/../mail_helper.php';
maps_sync_email_templates();
$templates = manager_read_json(TEMPLATES_PATH);

require __DIR__ . '/actions.php';
if (($_GET['tab'] ?? '') === 'tourism' || isset($_POST['tourism_action'])) require __DIR__ . '/tourism-admin.php';
$placePhotos = place_photo_records();

// Search & Filter places
$search = is_string($_GET['search'] ?? null) ? trim($_GET['search']) : '';
$category_filter = is_string($_GET['cat'] ?? null) ? $_GET['cat'] : '';
$verified_filter = is_string($_GET['ver'] ?? null) ? $_GET['ver'] : '';
$brand_counts = [];
$brand_names = [];
foreach ($places as $place) {
    $brand_name = trim((string)($place['titleEN'] ?? ''));
    if ($brand_name === '') continue;
    $brand_counts[$brand_name] = ($brand_counts[$brand_name] ?? 0) + 1;
    $brand_names[$brand_name] = (string)($place['titleGE'] ?? $brand_name);
}
// Repeated names represent chains in the current place data (there is no separate brand field).
$brand_options = array_filter($brand_counts, static function($count) { return $count > 1; });
arsort($brand_options);
$requested_brands = $_GET['brands'] ?? [];
$requested_brands = is_array($requested_brands) ? $requested_brands : [];
$selected_brands = array_values(array_unique(array_filter($requested_brands, static function($brand) use ($brand_options) {
    return is_string($brand) && isset($brand_options[$brand]);
})));
$feature_labels = ['wheelchair' => 'ეტლით მისადგომი', 'ramp' => 'პანდუსი', 'seating' => 'მისადგომი დასაჯდომი', 'toilet' => 'სველი წერტილი', 'parking' => 'პარკინგი', 'braille' => 'ბრაილი'];
$requested_features = $_GET['features'] ?? [];
$requested_features = is_array($requested_features) ? $requested_features : [];
$selected_features = array_values(array_unique(array_filter($requested_features, static function($feature) use ($feature_labels) {
    return is_string($feature) && isset($feature_labels[$feature]);
})));

$filtered_places = $places;

if ($search !== '') {
    $search_lower = mb_strtolower($search, 'utf-8');
    $filtered_places = array_filter($filtered_places, function($p) use ($search_lower) {
        $title_ge = mb_strtolower($p['titleGE'] ?? '', 'utf-8');
        $title_en = mb_strtolower($p['titleEN'] ?? '', 'utf-8');
        $addr_ge = mb_strtolower($p['addressGE'] ?? '', 'utf-8');
        $addr_en = mb_strtolower($p['addressEN'] ?? '', 'utf-8');
        return (strpos($title_ge, $search_lower) !== false) ||
               (strpos($title_en, $search_lower) !== false) ||
               (strpos($addr_ge, $search_lower) !== false) ||
               (strpos($addr_en, $search_lower) !== false);
    });
}

if ($category_filter !== '') {
    $filtered_places = array_filter($filtered_places, function($p) use ($category_filter) {
        return ($p['category'] ?? '') === $category_filter;
    });
}

if ($selected_brands) {
    $filtered_places = array_filter($filtered_places, static function($p) use ($selected_brands) {
        return in_array(trim((string)($p['titleEN'] ?? '')), $selected_brands, true);
    });
}

if ($selected_features) {
    $filtered_places = array_filter($filtered_places, static function($p) use ($selected_features) {
        return !array_diff($selected_features, is_array($p['features'] ?? null) ? $p['features'] : []);
    });
}

if ($verified_filter !== '') {
    $filtered_places = array_filter($filtered_places, function($p) use ($verified_filter) {
        $is_verified = $p['verified'] ?? false;
        return $verified_filter === '1' ? $is_verified : !$is_verified;
    });
}

// Pagination setup
$total_filtered = count($filtered_places);
$page = isset($_GET['page']) && is_scalar($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
$per_page = 30;
$total_pages = (int)ceil($total_filtered / $per_page);
$page = max(1, min($page, max(1, $total_pages)));
$offset = ($page - 1) * $per_page;

$place_filter_query = ['tab' => 'places', 'search' => $search, 'cat' => $category_filter, 'ver' => $verified_filter, 'brands' => $selected_brands, 'features' => $selected_features];

$paginated_places = array_slice($filtered_places, $offset, $per_page);

// Active Tab
$active_tab = $_GET['tab'] ?? 'places';
if (in_array($active_tab, ['agreement', 'b2b_companies'], true)) $active_tab = 'places';
