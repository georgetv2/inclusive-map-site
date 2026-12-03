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

$uploadedPhoto = null;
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
        if ($file['error'] !== UPLOAD_ERR_OK || $file['size'] < 100 || $file['size'] > 5 * 1024 * 1024 || !is_uploaded_file($file['tmp_name'])) correction_response(422, ['success' => false, 'error' => 'photo']);
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
        $extension = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'][$mime] ?? null;
        $size = @getimagesize($file['tmp_name']);
        if (!$extension || !$size || $size[0] > 12000 || $size[1] > 12000) correction_response(422, ['success' => false, 'error' => 'photo']);
        if (!imv_image_storage_config(true)) correction_response(503, ['success' => false, 'error' => 'photo_storage']);
        require_once __DIR__ . '/chat-image-privacy.php';
        try {
            $content = imv_chat_image_without_metadata($file['tmp_name'], $mime);
        } catch (InvalidArgumentException $error) {
            correction_response(422, ['success' => false, 'error' => 'photo']);
        }
        $name = 'correction_' . $id . '.' . $extension;
        $key = 'uploads/place-corrections/' . $id . '.' . $extension;
        $photo = imv_store_private_image($name, $key, $content, 'correction', $user);
        $uploadedPhoto = [$name, $key];
    }
    $db->beginTransaction();
    $check = $db->prepare('SELECT id FROM users WHERE id=? FOR UPDATE');
    $check->execute([$user]);
    if (!$check->fetchColumn()) throw new DomainException('Correction reporter no longer exists');
    $q = $db->prepare('INSERT INTO place_corrections (id,place_id,place_title,reporter_user_id,category,description,photo_path) VALUES (?,?,?,?,?,?,?)');
    $q->execute([$id, $placeId, $title, $user, $category, $description, $photo]);
    $db->commit();
    correction_response(201, ['success' => true]);
} catch (Throwable $error) {
    if (isset($db) && $db->inTransaction()) $db->rollBack();
    if ($uploadedPhoto !== null) {
        [$name, $key] = $uploadedPhoto;
        try {
            imv_image_storage_request('DELETE', $key, '', true);
            $registry = dirname(__DIR__) . '/.maps_private_images/' . hash('sha256', $name) . '.json';
            if (is_file($registry)) unlink($registry);
        } catch (Throwable $cleanupError) {
            error_log('Unsubmitted correction photo cleanup incomplete');
        }
    }
    error_log('Place correction: ' . $error->getMessage());
    correction_response(500, ['success' => false, 'error' => 'server']);
}
