<?php
require_once dirname(__DIR__) . '/session_helper.php';
header('Cache-Control: private, no-store');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
if (empty($_SESSION['logged_in'])) { http_response_code(403); exit('Forbidden'); }
$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'HEAD'], true)) { header('Allow: GET, HEAD'); http_response_code(405); exit; }
require_once dirname(__DIR__) . '/app/Database/Connection.php';
require_once dirname(__DIR__) . '/image-storage.php';
$id = $_GET['id'] ?? '';
$field = $_GET['field'] ?? '';
if (!is_string($id) || !is_string($field) || !preg_match('/\Abiz_[a-f0-9]{24}\z/', $id)
    || !preg_match('/\A(?:venue_photo|evidence_(?:wheelchair|ramp|seating|toilet|parking))(?:_[bc])?\z/', $field)) {
    http_response_code(400); exit('Invalid file');
}
$query = MapsDatabaseConnection::get()->prepare('SELECT payload FROM place_requests WHERE id=? AND active=1');
$query->execute([$id]);
$request = json_decode((string)$query->fetchColumn(), true);
$attachment = $request['attachments'][$field] ?? [];
$filename = $attachment['filename'] ?? '';
if (!is_string($filename) || !preg_match('/\A' . $id . '_' . $field . '\.(?:jpg|png|webp)\z/', $filename)) {
    http_response_code(404); exit('Not found');
}
$storage = $attachment['storage'] ?? '';
if ($storage === 'r2-private') {
    try { header('Location: ' . imv_image_storage_private_url('business/' . $filename, $method), true, 302); }
    catch (Throwable $error) { error_log('Business request photo signing failed'); http_response_code(503); }
    exit;
}
if (!in_array($storage, ['', 'local-private'], true)) { http_response_code(404); exit('Not found'); }
$directory = realpath(dirname(__DIR__, 2) . '/business-request-uploads');
$candidate = $directory ? $directory . '/' . $filename : '';
if ($candidate === '' || is_link($candidate)) { http_response_code(404); exit('Not found'); }
$path = realpath($candidate);
if (!$path || strpos($path, $directory . DIRECTORY_SEPARATOR) !== 0 || !is_file($path)) { http_response_code(404); exit('Not found'); }
$mime = (new finfo(FILEINFO_MIME_TYPE))->file($path);
if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) { http_response_code(404); exit('Not found'); }
header('Content-Type: ' . $mime);
header('Content-Length: ' . filesize($path));
header('Content-Disposition: inline; filename="evidence.' . pathinfo($path, PATHINFO_EXTENSION) . '"');
if ($method === 'GET') readfile($path);
