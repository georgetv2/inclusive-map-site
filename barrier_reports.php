<?php
require_once __DIR__ . '/app/Support/BarrierReports.php';
require_once __DIR__ . '/image-storage.php';
require_once __DIR__ . '/chat-image-privacy.php';
require_once __DIR__ . '/security-controls.php';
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

function barrier_report_rows(PDOStatement $query): array
{
    $rows = $query->fetchAll();
    foreach ($rows as &$row) $row['photo_path'] = barrier_photo_url($row);
    return $rows;
}

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (($_GET['scope'] ?? '') === 'public') {
            $page = max(1, min(1000, (int)($_GET['page'] ?? 1)));
            $limit = 20;
            $db = barrier_reports_db();
            $published = "status IN ('verified','in_progress','resolved')";
            $total = (int)$db->query('SELECT COUNT(*) FROM barrier_reports WHERE ' . $published)->fetchColumn();
            $query = $db->prepare('SELECT id,category,severity,address,description,latitude,longitude,photo_path,status,created_at,updated_at FROM barrier_reports WHERE ' . $published . ' ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?');
            $query->bindValue(1, $limit, PDO::PARAM_INT);
            $query->bindValue(2, ($page - 1) * $limit, PDO::PARAM_INT);
            $query->execute();
            barrier_json(200, ['success' => true, 'reports' => barrier_report_rows($query), 'page' => $page, 'total' => $total, 'has_more' => $page * $limit < $total]);
        }
        if (($_GET['scope'] ?? '') === 'mine') {
            $userId = substr((string)($_SESSION['user_id'] ?? ''), 0, 64);
            $guestHash = barrier_guest_hash();
            if ($userId === '' && $guestHash === '') barrier_json(200, ['success' => true, 'reports' => []]);
            $where = [];
            $params = [];
            if ($userId !== '') { $where[] = 'reporter_user_id = ?'; $params[] = $userId; }
            if ($guestHash !== '') { $where[] = '(reporter_user_id IS NULL AND reporter_hash = ?)'; $params[] = $guestHash; }
            $db = barrier_reports_db();
            $query = $db->prepare('SELECT id,category,severity,address,description,latitude,longitude,photo_path,status,moderator_note,created_at,updated_at FROM barrier_reports WHERE ' . implode(' OR ', $where) . ' ORDER BY created_at DESC,id DESC LIMIT 100');
            $query->execute($params);
            barrier_json(200, ['success' => true, 'reports' => barrier_report_rows($query)]);
        }
        $ids = array_values(array_unique(array_filter(explode(',', (string)($_GET['ids'] ?? '')),
            static function ($id) { return (bool)preg_match('/^[a-f0-9]{32}$/', $id); })));
        $ids = array_slice($ids, 0, 30);
        if (!$ids) barrier_json(200, ['success' => true, 'reports' => []]);
        $db = barrier_reports_db();
        $marks = implode(',', array_fill(0, count($ids), '?'));
        $query = $db->prepare("SELECT id,category,severity,address,description,latitude,longitude,photo_path,status,created_at,updated_at FROM barrier_reports WHERE status IN ('verified','in_progress','resolved') AND id IN ($marks)");
        $query->execute($ids);
        barrier_json(200, ['success' => true, 'reports' => barrier_report_rows($query)]);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') barrier_json(405, ['success' => false, 'error' => 'Method not allowed']);

    $origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
    $https = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
    $scheme = $https ? 'https' : 'http';
    if (($origin !== '' && strtolower($origin) !== $scheme . '://' . strtolower($_SERVER['HTTP_HOST'] ?? ''))
        || ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') {
        barrier_json(403, ['success' => false, 'error' => 'Forbidden origin']);
    }
    if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '', 2)[0])) !== 'application/json') {
        barrier_json(415, ['success'=>false,'error'=>'JSON body required']);
    }
    $contentLength = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($contentLength > 8 * 1024 * 1024) barrier_json(413, ['success' => false, 'error' => 'Photo is too large']);
    if (!maps_security_reserve('barrier-report', [['ip:'.($_SERVER['REMOTE_ADDR'] ?? ''), 5, 3600], ['total', 180, 3600]])) {
        header('Retry-After: 3600');
        barrier_json(429, ['success'=>false,'error'=>'Too many reports. Please try later.']);
    }
    $raw = (string)file_get_contents('php://input', false, null, 0, 8 * 1024 * 1024 + 1);
    if (strlen($raw) > 8 * 1024 * 1024) barrier_json(413, ['success' => false, 'error' => 'Photo is too large']);
    $input = json_decode($raw, true, 16);
    if (!is_array($input)) barrier_json(400, ['success' => false, 'error' => 'Invalid request']);
    foreach (['category','severity','address','description','photo'] as $field) {
        if (isset($input[$field]) && !is_string($input[$field])) barrier_json(422, ['success'=>false,'error'=>'Invalid report fields']);
    }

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
    if (!preg_match('#\Adata:(image/(?:jpeg|png|webp));base64,#', $photo, $match)) {
        barrier_json(422, ['success' => false, 'error' => 'A valid photo is required']);
    }
    $bytes = base64_decode(substr($photo, strlen($match[0])), true);
    if (!$bytes || strlen($bytes) > 5 * 1024 * 1024) {
        barrier_json(422, ['success' => false, 'error' => 'Invalid photo size']);
    }
    $mime = $match[1];
    $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    $temporary = tmpfile();
    if (!$temporary) throw new RuntimeException('Temporary image storage unavailable');
    try {
        if (fwrite($temporary, $bytes) !== strlen($bytes)) throw new RuntimeException('Could not stage photo');
        $bytes = imv_chat_image_without_metadata(stream_get_meta_data($temporary)['uri'], $mime);
    } catch (InvalidArgumentException $error) {
        barrier_json(422, ['success'=>false,'error'=>'Invalid photo format or dimensions']);
    } finally {
        fclose($temporary);
    }

    $db = barrier_reports_db();
    $userId = substr((string)($_SESSION['user_id'] ?? ''), 0, 64);
    $guestKey = null;
    $reporterHash = $userId === '' ? barrier_guest_hash() : hash('sha256', 'barrier-account:' . $userId);
    if ($reporterHash === '') {
        $guestKey = bin2hex(random_bytes(32));
        $reporterHash = hash('sha256', 'barrier-receipt:' . $guestKey);
    }
    $id = bin2hex(random_bytes(16));
    $name = 'barrier_' . $id . '.' . $extensions[$mime];
    $key = 'uploads/barriers/' . $name;
    $uploaded = false;
    try {
        imv_image_storage_request('PUT', $key, $bytes, true);
        $uploaded = true;
        imv_private_image_metadata($name, ['key'=>$key, 'kind'=>'barrier', 'owner'=>'', 'created_at'=>gmdate('c')]);
        $insert = $db->prepare('INSERT INTO barrier_reports (id,category,severity,address,description,latitude,longitude,photo_path,reporter_hash,reporter_user_id) VALUES (?,?,?,?,?,?,?,?,?,?)');
        $insert->execute([$id, $category, $severity, $address, $description, $lat, $lng, '/private-image.php?file=' . $name, $reporterHash, $userId !== '' ? $userId : null]);
    } catch (Throwable $error) {
        if ($uploaded) {
            try {
                imv_image_storage_request('DELETE', $key, '', true);
                $registry = dirname(__DIR__) . '/.maps_private_images/' . hash('sha256', $name) . '.json';
                if (is_file($registry) && !@unlink($registry)) throw new RuntimeException('Photo registry cleanup failed');
            } catch (Throwable $cleanupError) { error_log('Unsubmitted barrier photo cleanup failed'); }
        }
        error_log('Barrier report storage failed');
        barrier_json(503, ['success'=>false, 'error'=>'Photo storage unavailable']);
    }
    if ($guestKey !== null) setcookie('barrier_receipt', $guestKey, [
        'expires'=>time() + 31536000, 'path'=>'/', 'secure'=>true, 'httponly'=>true, 'samesite'=>'Lax'
    ]);
    barrier_json(201, ['success' => true, 'id' => $id, 'status' => 'pending']);
} catch (Throwable $error) {
    error_log('Barrier service: ' . $error->getMessage());
    barrier_json(500, ['success' => false, 'error' => 'Service unavailable']);
}
