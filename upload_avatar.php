<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/image-storage.php';
require_once __DIR__ . '/chat-image-privacy.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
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
if (!is_string($file['tmp_name'] ?? null) || !is_uploaded_file($file['tmp_name'])) { http_response_code(400); echo json_encode(['success'=>false,'error'=>'Invalid upload']); exit; }
if ($file['size'] <= 0 || $file['size'] > 5*1024*1024) { http_response_code(413); echo json_encode(['success'=>false,'error'=>'Image file size exceeds 5MB limit']); exit; }
maps_security_enforce_json_budget('avatar-upload', 6, 90, (string)$_SESSION['user_id']);
$finfo=finfo_open(FILEINFO_MIME_TYPE); $mime=finfo_file($finfo,$file['tmp_name']); finfo_close($finfo);
$extensions=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'];
if (!isset($extensions[$mime])) { http_response_code(415); echo json_encode(['success'=>false,'error'=>'Invalid image type']); exit; }
try {
    $body = imv_chat_image_without_metadata($file['tmp_name'], $mime);
} catch (InvalidArgumentException $error) {
    http_response_code(422); echo json_encode(['success'=>false,'error'=>'Invalid image content or dimensions']); exit;
} catch (Throwable $error) {
    http_response_code(503); echo json_encode(['success'=>false,'error'=>'Image processing unavailable']); exit;
}
$filename = 'avatar_' . bin2hex(random_bytes(16)) . '.' . $extensions[$mime];
$key = 'uploads/avatars/' . $filename;
$uploadDir = get_data_dir() . '/uploads/avatars';
$target = $uploadDir . '/' . $filename;
$useR2 = imv_image_storage_config() !== null;
$db = null;
try {
    if ($useR2) {
        $avatarUrl = imv_store_public_image($key, $body);
    } else {
        if (!is_dir($uploadDir) && !@mkdir($uploadDir, 0755, true) && !is_dir($uploadDir)) {
            throw new RuntimeException('Avatar directory unavailable');
        }
        if (file_put_contents($target, $body, LOCK_EX) !== strlen($body)) throw new RuntimeException('Avatar file unavailable');
        $avatarUrl = '/' . $key;
    }
    $db = maps_db();
    $db->beginTransaction();
    $userId = (string)$_SESSION['user_id'];
    $q = $db->prepare('SELECT payload FROM users WHERE id=? FOR UPDATE');
    $q->execute([$userId]);
    $profile = json_decode((string)$q->fetchColumn(), true, 512, JSON_THROW_ON_ERROR);
    $history = is_array($profile['previous_avatar_uploads'] ?? null) ? $profile['previous_avatar_uploads'] : [];
    $previous = imv_owned_avatar_object($profile['avatar'] ?? null);
    if ($previous !== null && !in_array($previous, $history, true)) $history[] = $previous;
    $update = $db->prepare("UPDATE users SET payload=JSON_SET(payload, '$.avatar', ?, '$.previous_avatar_uploads', CAST(? AS JSON)) WHERE id=?");
    $update->execute([$avatarUrl, json_encode($history, JSON_THROW_ON_ERROR), $userId]);
    if ($update->rowCount() !== 1) throw new RuntimeException('Avatar profile update failed');
    $db->commit();
} catch (Throwable $error) {
    if ($db?->inTransaction()) $db->rollBack();
    try {
        if ($useR2) imv_image_storage_request('DELETE', $key);
        elseif (is_file($target) && !@unlink($target)) throw new RuntimeException('Avatar cleanup failed');
    } catch (Throwable $cleanupError) { error_log('Unlinked avatar cleanup failed'); }
    http_response_code(503); echo json_encode(['success'=>false,'error'=>'Avatar storage unavailable']); exit;
}
$_SESSION['avatar']=$avatarUrl; echo json_encode(['success'=>true,'avatar_url'=>$avatarUrl]);
