<?php
require dirname(__DIR__,2).'/_bootstrap.php';
api_require_method('POST');
$body=api_read_json();
$username=trim((string)($body['username']??''));
$password=(string)($body['password']??'');
if($username===''||$password==='')api_problem('credentials_required','Username and password are required.',422);
$user=api_find_user($username);
$hash=is_array($user)?(string)($user['password_hash']??''):'';
if(!$user||$hash===''||!password_verify($password,$hash)){ usleep(250000); api_problem('invalid_credentials','Invalid username or password.',401); }
$token=api_issue_token($user,(string)($body['device_name']??'mobile'));
api_response(['ok'=>true,'user'=>api_public_user($user),'auth'=>$token]);
