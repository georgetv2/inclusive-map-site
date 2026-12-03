<?php
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/image-storage.php';
require_once __DIR__ . '/chat-image-privacy.php';
header('Content-Type: application/json');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo json_encode(['success'=>false,'error'=>'Method not allowed']); exit; }
if (empty($_SESSION['user_id'])) { http_response_code(401); echo json_encode(['success'=>false,'error'=>'Unauthorized']); exit; }
if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) { http_response_code(400); echo json_encode(['success'=>false,'error'=>'Image upload failed']); exit; }
$file=$_FILES['image'];
if (!is_string($file['tmp_name'] ?? null) || !is_uploaded_file($file['tmp_name'])) { http_response_code(400); echo json_encode(['success'=>false,'error'=>'Invalid upload']); exit; }
if ($file['size'] <= 0 || $file['size'] > 10*1024*1024) { http_response_code(413); echo json_encode(['success'=>false,'error'=>'Image file size exceeds 10MB limit']); exit; }
maps_security_enforce_json_budget('chat-image-upload', 20, 180, (string)$_SESSION['user_id']);
$finfo=finfo_open(FILEINFO_MIME_TYPE); $mime=finfo_file($finfo,$file['tmp_name']); finfo_close($finfo);
$extensions=['image/jpeg'=>'jpg','image/png'=>'png','image/gif'=>'gif','image/webp'=>'webp'];
if (!isset($extensions[$mime])) { http_response_code(415); echo json_encode(['success'=>false,'error'=>'Invalid image type']); exit; }
$filename='chat_'.bin2hex(random_bytes(12)).'.'.$extensions[$mime];
try {
    $body=imv_chat_image_without_metadata($file['tmp_name'], $mime);
    $url=imv_store_private_image($filename,'uploads/chat/'.$filename,$body,'chat',(string)$_SESSION['user_id']);
    echo json_encode(['success'=>true,'image_url'=>$url]);
} catch (InvalidArgumentException $error) {
    http_response_code(422);
    echo json_encode(['success'=>false,'error'=>'Photo could not be processed']);
} catch (Throwable $error) {
    http_response_code(503);
    echo json_encode(['success'=>false,'error'=>'Photo storage unavailable']);
}
