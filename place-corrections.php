<?php
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/app/Support/PlaceCorrections.php';
require_once __DIR__ . '/image-storage.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');

function correction_response(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

try {
    $method = $_SERVER['REQUEST_METHOD'];
    if (!in_array($method, ['GET', 'POST'], true)) correction_response(405, ['success' => false, 'error' => 'method']);
    $user = (string)($_SESSION['user_id'] ?? '');
    if ($user === '') correction_response(401, ['success' => false, 'error' => 'login']);
    $db = MapsDatabaseConnection::get();
    $check = $db->prepare('SELECT id FROM users WHERE id=?');
    $check->execute([$user]);
    if (!$check->fetchColumn()) correction_response(401, ['success' => false, 'error' => 'login']);
    if (empty($_SESSION['place_correction_csrf'])) $_SESSION['place_correction_csrf'] = bin2hex(random_bytes(24));
    if ($method === 'GET') correction_response(200, ['success' => true, 'csrf' => $_SESSION['place_correction_csrf']]);
    if (!hash_equals($_SESSION['place_correction_csrf'], (string)($_POST['csrf'] ?? ''))) correction_response(403, ['success' => false, 'error' => 'csrf']);
    $origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin !== '' && strtolower((string)parse_url($origin, PHP_URL_HOST)) !== strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0])) correction_response(403, ['success' => false, 'error' => 'csrf']);
    $placeId = filter_var($_POST['place_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    $category = (string)($_POST['category'] ?? '');
    $description = trim((string)($_POST['description'] ?? ''));
    if (!$placeId || !isset(place_correction_categories()[$category]) || mb_strlen($description) < 10 || mb_strlen($description) > 3000) correction_response(422, ['success' => false, 'error' => 'fields']);
    $q = $db->prepare('SELECT payload FROM places WHERE id=? AND active=1');
    $q->execute([$placeId]);
    $payload = $q->fetchColumn();
    if ($payload === false) correction_response(404, ['success' => false, 'error' => 'place']);
    $place = json_decode($payload, true) ?: [];
    $title = mb_substr((string)($place['titleGE'] ?? $place['titleEN'] ?? ('ობიექტი #' . $placeId)), 0, 255);
    $db = place_corrections_db();
    $q = $db->prepare('SELECT COUNT(*) FROM place_corrections WHERE reporter_user_id=? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)');
    $q->execute([$user]);
    if ((int)$q->fetchColumn() >= 5) correction_response(429, ['success' => false, 'error' => 'rate']);
    $id = bin2hex(random_bytes(16));
    $photo = '';
    if (isset($_FILES['photo']) && $_FILES['photo']['error'] !== UPLOAD_ERR_NO_FILE) {
        $file = $_FILES['photo'];
        if ($file['error'] !== UPLOAD_ERR_OK || $file['size'] < 100 || $file['size'] > 5 * 1024 * 1024) correction_response(422, ['success' => false, 'error' => 'photo']);
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
        $extension = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'][$mime] ?? null;
        $size = @getimagesize($file['tmp_name']);
        if (!$extension || !$size || $size[0] > 12000 || $size[1] > 12000) correction_response(422, ['success' => false, 'error' => 'photo']);
        $directory = __DIR__ . '/uploads/place-corrections';
        if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) throw new RuntimeException('Photo storage unavailable');
        $photo = '/uploads/place-corrections/' . $id . '.' . $extension;
        if (imv_image_storage_config(true)) {
            $name = 'correction_' . $id . '.' . $extension;
            $photo = imv_store_private_image($name, 'uploads/place-corrections/' . $id . '.' . $extension, (string)file_get_contents($file['tmp_name']), 'correction', $user);
        } elseif (!move_uploaded_file($file['tmp_name'], __DIR__ . $photo)) throw new RuntimeException('Photo upload failed');
    }
    $q = $db->prepare('INSERT INTO place_corrections (id,place_id,place_title,reporter_user_id,category,description,photo_path) VALUES (?,?,?,?,?,?,?)');
    $q->execute([$id, $placeId, $title, $user, $category, $description, $photo]);
    correction_response(201, ['success' => true]);
} catch (Throwable $error) {
    error_log('Place correction: ' . $error->getMessage());
    correction_response(500, ['success' => false, 'error' => 'server']);
}
