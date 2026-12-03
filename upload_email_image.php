<?php
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/image-storage.php';
require_once __DIR__ . '/chat-image-privacy.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function email_upload_error($status, $message) {
    http_response_code($status);
    echo json_encode(['error' => $message]);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') email_upload_error(405, 'Method not allowed');
if (empty($_SESSION['logged_in'])) email_upload_error(403, 'Forbidden');
if (empty($_FILES)) email_upload_error(400, 'No file uploaded');
$file = current($_FILES);
if (!is_array($file) || !isset($file['error'], $file['tmp_name'], $file['size'])) email_upload_error(400, 'Invalid upload');
if ($file['error'] !== UPLOAD_ERR_OK) email_upload_error(400, 'Upload failed');
if ($file['size'] < 1 || $file['size'] > 5 * 1024 * 1024) email_upload_error(400, 'File is too large');
if (!is_string($file['tmp_name']) || !is_uploaded_file($file['tmp_name'])) email_upload_error(400, 'Invalid upload');
$budgetStatus = maps_security_public_budget('email-image-upload', 30, 90);
if ($budgetStatus) email_upload_error($budgetStatus, $budgetStatus === 429 ? 'Too many uploads' : 'Photo storage unavailable');
$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file($file['tmp_name']);
$allowed = ['image/jpeg'=>'jpg','image/png'=>'png','image/gif'=>'gif','image/webp'=>'webp'];
if (!isset($allowed[$mime])) email_upload_error(400, 'Unsupported image type');
try { $body = imv_chat_image_without_metadata($file['tmp_name'], $mime); }
catch (InvalidArgumentException $error) { email_upload_error(422, 'Invalid image content or dimensions'); }
catch (Throwable $error) { email_upload_error(503, 'Image processing unavailable'); }
$name = bin2hex(random_bytes(16)) . '.' . $allowed[$mime];
if (imv_image_storage_config()) {
    try { echo json_encode(['location'=>imv_store_public_image('uploads/email_images/'.$name,$body)]); }
    catch (Throwable $error) { email_upload_error(503, 'Photo storage unavailable'); }
    exit;
}
$folder = __DIR__ . '/uploads/email_images';
if (!is_dir($folder) && !@mkdir($folder, 0755, true) && !is_dir($folder)) email_upload_error(500, 'Upload directory unavailable');
$destination = $folder . '/' . $name;
if (file_put_contents($destination, $body, LOCK_EX) !== strlen($body)) {
    if (is_file($destination)) @unlink($destination);
    email_upload_error(500, 'Could not save upload');
}
@chmod($destination, 0644);
echo json_encode(['location'=>'https://inclusivemap.app/uploads/email_images/' . $name]);
