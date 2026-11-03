<?php
declare(strict_types=1);
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/image-storage.php';
require_once __DIR__ . '/private-image-access.php';
header('Cache-Control: private, no-store');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
if(!in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'],true)){http_response_code(405);exit;}
try{
    $name=(string)($_GET['file']??'');$metadata=imv_private_image_metadata($name);
    if(!$metadata){http_response_code(404);exit;}
    $viewer=(string)($_SESSION['user_id']??'');$admin=!empty($_SESSION['logged_in']);
    if(!imv_private_image_allowed(maps_db(),$metadata,$name,$viewer,$admin)){http_response_code($viewer===''&&!$admin?401:403);exit;}
    header('Location: '.imv_image_storage_private_url($metadata['key'],$_SERVER['REQUEST_METHOD']), true, 302);
}catch(Throwable $error){error_log('Private image: '.$error->getMessage());http_response_code(503);}
