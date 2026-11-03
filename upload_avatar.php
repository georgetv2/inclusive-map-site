<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/image-storage.php';
header('Content-Type: application/json');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo json_encode(['success'=>false,'error'=>'Method not allowed']); exit; }
if (empty($_SESSION['user_id'])) { http_response_code(401); echo json_encode(['success'=>false,'error'=>'Unauthorized']); exit; }
if (!isset($_FILES['avatar'])) { http_response_code(413); echo json_encode(['success'=>false,'error'=>'Photo exceeds the server upload limit']); exit; }
if ($_FILES['avatar']['error'] !== UPLOAD_ERR_OK) {
    $tooLarge = in_array($_FILES['avatar']['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true);
    http_response_code($tooLarge ? 413 : 400);
    echo json_encode(['success'=>false,'error'=>$tooLarge ? 'Photo exceeds the server upload limit' : 'Avatar upload failed (code '.(int)$_FILES['avatar']['error'].')']);
    exit;
}
$file=$_FILES['avatar'];
if ($file['size'] <= 0 || $file['size'] > 5*1024*1024) { http_response_code(413); echo json_encode(['success'=>false,'error'=>'Image file size exceeds 5MB limit']); exit; }
$finfo=finfo_open(FILEINFO_MIME_TYPE); $mime=finfo_file($finfo,$file['tmp_name']); finfo_close($finfo);
$extensions=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'];
if (!isset($extensions[$mime])) { http_response_code(415); echo json_encode(['success'=>false,'error'=>'Invalid image type']); exit; }
$dataDir=get_data_dir(); $uploadDir=$dataDir.'/uploads/avatars';
if (!is_dir($uploadDir) && !mkdir($uploadDir,0755,true)) { http_response_code(500); echo json_encode(['success'=>false,'error'=>'Upload directory unavailable']); exit; }
$filename='avatar_'.preg_replace('/[^a-zA-Z0-9_-]/','',(string)$_SESSION['user_id']).'_'.bin2hex(random_bytes(8)).'.'.$extensions[$mime];
$target=$uploadDir.'/'.$filename;
if (imv_image_storage_config()) {
    try { $avatarUrl=imv_store_public_image('uploads/avatars/'.$filename,(string)file_get_contents($file['tmp_name'])); }
    catch (Throwable $error) { http_response_code(503); echo json_encode(['success'=>false,'error'=>'Photo storage unavailable']); exit; }
} else {
    if (!move_uploaded_file($file['tmp_name'],$target)) { http_response_code(500); echo json_encode(['success'=>false,'error'=>'Failed to save uploaded avatar']); exit; }
    $avatarUrl='/uploads/avatars/'.$filename;
}
$usersFile=$dataDir.'/users.json';
if (MapsStore::supports($usersFile)) { $users=json_decode(maps_read($usersFile),true)??[]; foreach($users as &$u){if(($u['id']??null)===$_SESSION['user_id']){$u['avatar']=$avatarUrl;break;}} unset($u); maps_write($usersFile,json_encode($users,JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT),LOCK_EX); }
$_SESSION['avatar']=$avatarUrl; echo json_encode(['success'=>true,'avatar_url'=>$avatarUrl]);
