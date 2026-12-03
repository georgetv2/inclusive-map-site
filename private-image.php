<?php
declare(strict_types=1);
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/image-storage.php';
header('Cache-Control: private, no-store');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
if (!in_array($_SERVER['REQUEST_METHOD'], ['GET', 'HEAD'], true)) {
    header('Allow: GET, HEAD');
    http_response_code(405);
    exit;
}
$name = $_GET['file'] ?? null;
if (!imv_private_image_name_valid($name)) {
    http_response_code(404);
    exit;
}
$viewer = (string)($_SESSION['user_id'] ?? '');
$admin = !empty($_SESSION['logged_in']);
if ($viewer === '' && !$admin) {
    http_response_code(401);
    exit;
}
try{
    $metadata = imv_private_image_metadata($name);
    $legacyFile = null;
    if (!$metadata && preg_match('/\Aadmin_([a-f0-9]{32}\.(?:jpg|png|webp|gif))\z/', $name, $match)) {
        $candidate = __DIR__ . '/uploads/admin-chat/' . $match[1];
        if (is_file($candidate) && !is_link($candidate)) {
            $legacyFile = $candidate;
            $metadata = ['kind'=>'admin-chat'];
        }
    }
    if(!$metadata){http_response_code(404);exit;}
    require_once __DIR__ . '/db_bridge.php';
    require_once __DIR__ . '/private-image-access.php';
    if(!imv_private_image_allowed(maps_db(),$metadata,$name,$viewer,$admin)){http_response_code(403);exit;}
    if ($legacyFile !== null) {
        $mime = @getimagesize($legacyFile)['mime'] ?? '';
        if (!in_array($mime, ['image/jpeg','image/png','image/webp','image/gif'], true)) { http_response_code(404); exit; }
        header('Content-Type: ' . $mime);
        if ($_SERVER['REQUEST_METHOD'] === 'GET') readfile($legacyFile);
        exit;
    }
    header('Location: '.imv_image_storage_private_url($metadata['key'],$_SERVER['REQUEST_METHOD']), true, 302);
}catch(Throwable $error){error_log('Private image: '.$error->getMessage());http_response_code(503);}
