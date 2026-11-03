<?php
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/image-storage.php';
header('Content-Type: application/json');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo json_encode(['success'=>false,'error'=>'Method not allowed']); exit; }
if (empty($_SESSION['user_id'])) { http_response_code(401); echo json_encode(['success'=>false,'error'=>'Unauthorized']); exit; }
if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) { http_response_code(400); echo json_encode(['success'=>false,'error'=>'Image upload failed']); exit; }
$file=$_FILES['image'];
if ($file['size'] <= 0 || $file['size'] > 10*1024*1024) { http_response_code(413); echo json_encode(['success'=>false,'error'=>'Image file size exceeds 10MB limit']); exit; }
$finfo=finfo_open(FILEINFO_MIME_TYPE); $mime=finfo_file($finfo,$file['tmp_name']); finfo_close($finfo);
$extensions=['image/jpeg'=>'jpg','image/png'=>'png','image/gif'=>'gif','image/webp'=>'webp'];
if (!isset($extensions[$mime])) { http_response_code(415); echo json_encode(['success'=>false,'error'=>'Invalid image type']); exit; }
$uploadDir=__DIR__.'/uploads/chat';
if (!is_dir($uploadDir) && !mkdir($uploadDir,0755,true)) { http_response_code(500); echo json_encode(['success'=>false,'error'=>'Upload directory unavailable']); exit; }
$filename='chat_'.bin2hex(random_bytes(12)).'.'.$extensions[$mime];
if (imv_image_storage_config(true)) {
    try { $url=imv_store_private_image($filename,'uploads/chat/'.$filename,(string)file_get_contents($file['tmp_name']),'chat',(string)$_SESSION['user_id']); echo json_encode(['success'=>true,'image_url'=>$url]); }
    catch (Throwable $error) { http_response_code(503); echo json_encode(['success'=>false,'error'=>'Photo storage unavailable']); }
    exit;
}
if (!move_uploaded_file($file['tmp_name'],$uploadDir.'/'.$filename)) { http_response_code(500); echo json_encode(['success'=>false,'error'=>'Failed to save uploaded image']); exit; }
echo json_encode(['success'=>true,'image_url'=>'/uploads/chat/'.$filename]);
