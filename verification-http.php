<?php
if(empty($_SESSION['verify_csrf']))$_SESSION['verify_csrf']=bin2hex(random_bytes(32));
function iv_db(): PDO {$db=MapsDatabaseConnection::get();iv_schema($db);iv_new_place_schema($db);return $db;}
function iv_current(): ?array {$id=(string)($_SESSION['user_id']??'');return $id!==''?iv_user(iv_db(),$id):null;}
function iv_reply(array $data,int $status=200): never {http_response_code($status);header('Content-Type: application/json; charset=utf-8');echo iv_json($data);exit;}
function iv_input_submission_id($value): string {
    if (!is_string($value) || !preg_match('/\A[a-f0-9]{32}\z/', $value)) throw new InvalidArgumentException('invalid_submission');
    return $value;
}
function iv_csrf(): void {
    $origin=(string)($_SERVER['HTTP_ORIGIN']??'');$host=strtolower((string)($_SERVER['HTTP_HOST']??''));
    $expected=(!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off'?'https':'http').'://'.$host;
    if(($origin!==''&&strtolower($origin)!==$expected)||!hash_equals((string)$_SESSION['verify_csrf'],(string)($_SERVER['HTTP_X_CSRF_TOKEN']??'')))iv_reply(['error'=>'forbidden'],403);
}

function iv_activity_source(bool $programme=false): string {
    return !defined('IV_SITE_CONTEXT') || (defined('IV_MOBILE_CONTEXT') && $programme)
        ? 'verify'
        : 'community';
}
