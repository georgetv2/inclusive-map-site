<?php
require dirname(__DIR__,2).'/_bootstrap.php';
api_require_method('POST');
$body=api_read_json(maxBytes: 8192);
$username=is_string($body['username']??null)?trim($body['username']):'';
$password=$body['password']??'';
$deviceName=$body['device_name']??'mobile';
if($username===''||strlen($username)>254||!is_string($password)||$password===''||strlen($password)>1024||str_contains($password,"\0"))api_problem('credentials_required','Username and password are required.',422);
if(!is_string($deviceName)||strlen($deviceName)>255)api_problem('invalid_device_name','Device name must be text.',422);
require_once api_site_root() . '/security-controls.php';
try {
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    if (!maps_security_reserve_login_source($ip)) {
        maps_security_audit('login', 'mobile_api', 'rate_limited');
        header('Retry-After: 900');
        api_problem('rate_limited', 'Too many attempts. Try again later.', 429);
    }
    $user=api_find_user($username);
    $email=trim((string)($user['email']??''));
    if (!maps_security_reserve_login_account($email!==''?$email:$username)) {
        maps_security_audit('login', 'mobile_api', 'rate_limited');
        header('Retry-After: 900');
        api_problem('rate_limited', 'Too many attempts. Try again later.', 429);
    }
} catch (Throwable $error) {
    error_log('Mobile login quota unavailable');
    api_problem('login_unavailable', 'Please try again later.', 503);
}
$hash=is_array($user)?(string)($user['password_hash']??''):'';
if(!$user||$hash===''||!password_verify($password,$hash)){ maps_security_audit('login', 'mobile_api', 'invalid'); usleep(250000); api_problem('invalid_credentials','Invalid username or password.',401); }
$token=api_issue_token($user,$deviceName);
maps_security_audit('login', 'mobile_api', 'valid', (string)$user['id']);
api_response(['ok'=>true,'user'=>api_public_user($user),'auth'=>$token]);
