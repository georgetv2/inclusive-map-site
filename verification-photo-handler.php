<?php
declare(strict_types=1);

if (!function_exists('place_photo_public_record')) { http_response_code(404); exit; }

header('Cache-Control: private, no-store');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'HEAD'], true)) {
    header('Allow: GET, HEAD');
    http_response_code(405);
    exit;
}

$admin = !empty($_SESSION['logged_in']);
$user = $admin ? null : iv_current();
if (!$admin && !$user) { http_response_code(403); exit; }

$id = $_GET['id'] ?? '';
if (!is_string($id) || !preg_match('/\A[a-f0-9]{32}\z/', $id)) { http_response_code(404); exit; }

try {
    $sql = 'SELECT payload FROM place_photos WHERE id = ?';
    if (!$admin) $sql .= " AND JSON_UNQUOTE(JSON_EXTRACT(payload,'$.user_id'))=?";
    $query = MapsDatabaseConnection::get()->prepare($sql);
    $query->execute($admin ? [$id] : [$id, (string)$user['id']]);
    $photo = json_decode((string)$query->fetchColumn(), true);
    $status = $photo['status'] ?? '';
    $extension = $photo['extension'] ?? '';
    if (($photo['id'] ?? '') !== $id || empty($photo['verification_id'])
        || !in_array($status, ['approved', 'verification_pending'], true)
        || !in_array($extension, ['webp', 'jpg'], true)) {
        http_response_code(404);
        exit;
    }

    if ($status === 'approved') {
        $url = place_photo_public_record($photo)['full'];
        if (str_starts_with($url, 'uploads/')) $url = 'https://inclusivemap.app/' . $url;
    } else {
        if (($photo['pending_storage'] ?? '') !== 'r2-private') { http_response_code(404); exit; }
        $variant = ($_GET['size'] ?? '') === 'full' ? 'full' : 'thumb';
        $key = 'pending/place-photos/' . $id . '-' . $variant . '.' . $extension;
        $url = imv_image_storage_private_url($key, $method);
    }

    header('Location: ' . $url, true, 302);
} catch (Throwable $error) {
    error_log('Verification photo service unavailable');
    http_response_code(503);
}
