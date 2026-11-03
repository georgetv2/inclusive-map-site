<?php
require_once dirname(__DIR__) . '/session_helper.php';
if (empty($_SESSION['logged_in'])) { http_response_code(403); exit('Forbidden'); }
require_once dirname(__DIR__) . '/app/Data/MapsStore.php';
require_once dirname(__DIR__) . '/image-storage.php';
$id = (string)($_GET['id'] ?? '');
$field = (string)($_GET['field'] ?? '');
if (!preg_match('/^biz_[a-f0-9]{24}$/', $id) || !preg_match('/^(venue_photo|evidence_(wheelchair|ramp|seating|toilet|parking))(?:_[bc])?$/', $field)) { http_response_code(400); exit('Invalid file'); }
$filename = '';
$storage = '';
foreach (MapsStore::read('place_requests.json') as $request) {
    if (($request['id'] ?? '') === $id) { $filename = (string)($request['attachments'][$field]['filename'] ?? ''); $storage = (string)($request['attachments'][$field]['storage'] ?? ''); break; }
}
if ($filename === '' || basename($filename) !== $filename || strpos($filename, $id . '_' . $field . '.') !== 0) { http_response_code(404); exit('Not found'); }
if ($storage === 'r2-private') {
    header('Cache-Control: private, no-store'); header('Referrer-Policy: no-referrer');
    header('Location: ' . imv_image_storage_private_url('business/' . $filename), true, 302); exit;
}
$directory = realpath(dirname(__DIR__, 2) . '/business-request-uploads');
$path = $directory ? realpath($directory . '/' . $filename) : false;
if (!$path || strpos($path, $directory . DIRECTORY_SEPARATOR) !== 0 || !is_file($path)) { http_response_code(404); exit('Not found'); }
$mime = (new finfo(FILEINFO_MIME_TYPE))->file($path);
if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) { http_response_code(404); exit('Not found'); }
header('Content-Type: ' . $mime);
header('Content-Length: ' . filesize($path));
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header('Content-Disposition: inline; filename="evidence.' . pathinfo($path, PATHINFO_EXTENSION) . '"');
readfile($path);
