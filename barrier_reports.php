<?php
require_once __DIR__ . '/app/Support/BarrierReports.php';
require_once __DIR__ . '/image-storage.php';
if ($_SERVER['REQUEST_METHOD'] === 'POST' || ($_GET['scope'] ?? '') === 'mine') require_once __DIR__ . '/session_helper.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function barrier_json(int $code, array $body): void
{
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (($_GET['scope'] ?? '') === 'public') {
            $page = max(1, min(1000, (int)($_GET['page'] ?? 1)));
            $limit = 20;
            $db = barrier_reports_db();
            $total = (int)$db->query('SELECT COUNT(*) FROM barrier_reports')->fetchColumn();
            $query = $db->prepare('SELECT id,category,severity,address,description,latitude,longitude,photo_path,status,created_at,updated_at FROM barrier_reports ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?');
            $query->bindValue(1, $limit, PDO::PARAM_INT);
            $query->bindValue(2, ($page - 1) * $limit, PDO::PARAM_INT);
            $query->execute();
            barrier_json(200, ['success' => true, 'reports' => $query->fetchAll(), 'page' => $page, 'total' => $total, 'has_more' => $page * $limit < $total]);
        }
        if (($_GET['scope'] ?? '') === 'mine') {
            $ids = array_values(array_unique(array_filter(explode(',', (string)($_GET['ids'] ?? '')),
                static function ($id) { return (bool)preg_match('/^[a-f0-9]{32}$/', $id); })));
            $ids = array_slice($ids, 0, 30);
            $userId = substr((string)($_SESSION['user_id'] ?? ''), 0, 64);
            if ($userId === '' && !$ids) barrier_json(200, ['success' => true, 'reports' => []]);
            $where = [];
            $params = [];
            if ($userId !== '') { $where[] = 'reporter_user_id = ?'; $params[] = $userId; }
            if ($ids) { $where[] = 'id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')'; $params = array_merge($params, $ids); }
            $db = barrier_reports_db();
            $query = $db->prepare('SELECT id,category,severity,address,description,latitude,longitude,photo_path,status,moderator_note,created_at,updated_at FROM barrier_reports WHERE ' . implode(' OR ', $where) . ' ORDER BY created_at DESC,id DESC LIMIT 100');
            $query->execute($params);
            barrier_json(200, ['success' => true, 'reports' => $query->fetchAll()]);
        }
        $ids = array_values(array_unique(array_filter(explode(',', (string)($_GET['ids'] ?? '')),
            static function ($id) { return (bool)preg_match('/^[a-f0-9]{32}$/', $id); })));
        $ids = array_slice($ids, 0, 30);
        if (!$ids) barrier_json(200, ['success' => true, 'reports' => []]);
        $db = barrier_reports_db();
        $marks = implode(',', array_fill(0, count($ids), '?'));
        $query = $db->prepare("SELECT id,category,severity,address,description,latitude,longitude,photo_path,status,moderator_note,created_at,updated_at FROM barrier_reports WHERE id IN ($marks)");
        $query->execute($ids);
        barrier_json(200, ['success' => true, 'reports' => $query->fetchAll()]);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') barrier_json(405, ['success' => false, 'error' => 'Method not allowed']);

    $origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
    $host = strtolower(explode(':', (string)($_SERVER['HTTP_HOST'] ?? ''))[0]);
    if ($origin && strtolower((string)parse_url($origin, PHP_URL_HOST)) !== $host) {
        barrier_json(403, ['success' => false, 'error' => 'Forbidden origin']);
    }
    $contentLength = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($contentLength > 8 * 1024 * 1024) barrier_json(413, ['success' => false, 'error' => 'Photo is too large']);
    $raw = (string)file_get_contents('php://input');
    if (strlen($raw) > 8 * 1024 * 1024) barrier_json(413, ['success' => false, 'error' => 'Photo is too large']);
    $input = json_decode($raw, true);
    if (!is_array($input)) barrier_json(400, ['success' => false, 'error' => 'Invalid request']);

    $category = (string)($input['category'] ?? '');
    $severity = (string)($input['severity'] ?? '');
    $address = trim((string)($input['address'] ?? ''));
    $description = trim((string)($input['description'] ?? ''));
    $lat = filter_var($input['lat'] ?? null, FILTER_VALIDATE_FLOAT);
    $lng = filter_var($input['lng'] ?? null, FILTER_VALIDATE_FLOAT);
    if (!in_array($category, barrier_report_categories(), true) || !in_array($severity, ['critical', 'warning'], true)
        || $address === '' || mb_strlen($address) > 255 || mb_strlen($description) > 2000
        || $lat === false || $lng === false || $lat < -90 || $lat > 90 || $lng < -180 || $lng > 180) {
        barrier_json(422, ['success' => false, 'error' => 'Check the report fields and map location']);
    }
    $photo = (string)($input['photo'] ?? '');
    if (!preg_match('#^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$#', $photo, $match)) {
        barrier_json(422, ['success' => false, 'error' => 'A valid photo is required']);
    }
    $bytes = base64_decode($match[2], true);
    if ($bytes === false || strlen($bytes) < 100 || strlen($bytes) > 5 * 1024 * 1024) {
        barrier_json(422, ['success' => false, 'error' => 'Invalid photo size']);
    }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->buffer($bytes);
    $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    if (!isset($extensions[$mime])) barrier_json(422, ['success' => false, 'error' => 'Invalid photo format']);

    $db = barrier_reports_db();
    $reporterHash = hash('sha256', (string)($_SERVER['REMOTE_ADDR'] ?? '') . '|' . gmdate('Y-m-d'));
    $rate = $db->prepare('SELECT COUNT(*) FROM barrier_reports WHERE reporter_hash=? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)');
    $rate->execute([$reporterHash]);
    if ((int)$rate->fetchColumn() >= 5) barrier_json(429, ['success' => false, 'error' => 'Too many reports. Please try later.']);

    $directory = __DIR__ . '/uploads/barriers';
    if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) {
        barrier_json(500, ['success' => false, 'error' => 'Photo storage unavailable']);
    }
    $id = bin2hex(random_bytes(16));
    $relativePhoto = 'uploads/barriers/' . $id . '.' . $extensions[$mime];
    $photoPath = __DIR__ . '/' . $relativePhoto;
    if (imv_image_storage_config()) {
        $relativePhoto = imv_store_public_image($relativePhoto, $bytes);
        $photoPath = '';
    } elseif (file_put_contents($photoPath, $bytes, LOCK_EX) === false) {
        barrier_json(500, ['success' => false, 'error' => 'Photo storage unavailable']);
    }
    try {
        $insert = $db->prepare('INSERT INTO barrier_reports (id,category,severity,address,description,latitude,longitude,photo_path,reporter_hash,reporter_user_id) VALUES (?,?,?,?,?,?,?,?,?,?)');
        $insert->execute([$id, $category, $severity, $address, $description, $lat, $lng, $relativePhoto, $reporterHash, substr((string)($_SESSION['user_id'] ?? ''), 0, 64) ?: null]);
    } catch (Throwable $error) {
        @unlink($photoPath);
        throw $error;
    }
    barrier_json(201, ['success' => true, 'id' => $id, 'status' => 'pending']);
} catch (Throwable $error) {
    error_log('Barrier service: ' . $error->getMessage());
    barrier_json(500, ['success' => false, 'error' => 'Service unavailable']);
}
