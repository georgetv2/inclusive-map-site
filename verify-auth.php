<?php
declare(strict_types=1);
require __DIR__.'/session_helper.php';require __DIR__.'/verification-service.php';
header('Cache-Control: private, no-store');header('Referrer-Policy: no-referrer');header('X-Content-Type-Options: nosniff');
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
 header('Allow: GET');http_response_code(405);exit('Method not allowed.');
}
$state=$_GET['state']??$_SESSION['verify_auth_state']??'';
if(!is_string($state)||!preg_match('/\A[a-f0-9]{64}\z/',$state)){http_response_code(400);exit('Invalid sign-in request.');}
if(isset($_GET['embed'])){
 require_once __DIR__.'/turnstile-helper.php';$config=imv_turnstile_config();
 header_remove('X-Frame-Options');header('Content-Type: text/html; charset=utf-8');
 header("Content-Security-Policy: default-src 'none'; script-src 'self' https://challenges.cloudflare.com; style-src 'unsafe-inline'; connect-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; img-src 'self' data:; frame-ancestors https://verify.inclusivemap.app; base-uri 'none'; form-action 'none'");
 $mode=($_GET['mode']??'')==='login'?'login':'check';
 ?><!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;min-width:0;background:transparent}#security-check{min-height:1px}</style><body data-state="<?= htmlspecialchars($state,ENT_QUOTES,'UTF-8') ?>" data-sitekey="<?= htmlspecialchars($config['site_key'],ENT_QUOTES,'UTF-8') ?>" data-mode="<?= $mode ?>"><div id="security-check"></div><script src="/assets/js/verify-session-bridge.js?v=<?= substr(hash_file('sha256',__DIR__.'/assets/js/verify-session-bridge.js'),0,12) ?>" defer></script></body></html><?php exit;
}
if(!isset($_GET['embed_status'])){$_SESSION['verify_auth_state']=$state;if(isset($_GET['popup']))$_SESSION['verify_auth_popup']=true;}
$userId=(string)($_SESSION['user_id']??'');
$db=$userId!==''?MapsDatabaseConnection::get():null;
$user=$db?iv_user($db,$userId):null;
if(!$user){if(isset($_GET['status'])){header('Content-Type: application/json');echo '{"ready":false}';exit;}header('Location: /?verify_login=1');exit;}
$quota=maps_security_public_budget('verify-code-issue',12,1200,60,$userId);
if($quota){header('Content-Type: application/json');http_response_code($quota);echo '{"ready":false,"error":"code_unavailable"}';exit;}
iv_schema($db);
$code=bin2hex(random_bytes(32));$db->prepare('DELETE FROM verification_auth_codes WHERE expires_at<?')->execute([time()]);
$db->prepare('INSERT INTO verification_auth_codes VALUES(?,?,?,?,?)')->execute([hash('sha256',$code),(string)$user['id'],hash('sha256',$state),hash('sha256',(string)($user['password_hash']??'')),time()+60]);
$popup=!isset($_GET['embed_status'])&&!empty($_SESSION['verify_auth_popup']);if(!isset($_GET['embed_status']))unset($_SESSION['verify_auth_state'],$_SESSION['verify_auth_popup']);$url='https://verify.inclusivemap.app/auth.php?code='.$code.'&state='.$state.($popup?'&popup=1':'');
if(isset($_GET['status'])){header('Content-Type: application/json');echo json_encode(['ready'=>true,'url'=>$url]);exit;}
header('Location: '.$url);exit;
