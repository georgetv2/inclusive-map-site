<?php
require dirname(__DIR__,2).'/_bootstrap.php';
api_require_method('POST');
api_require_user();
api_revoke_current_token();
$secure=(isset($_SERVER['HTTPS'])&&$_SERVER['HTTPS']==='on')||(isset($_SERVER['HTTP_X_FORWARDED_PROTO'])&&$_SERVER['HTTP_X_FORWARDED_PROTO']==='https');
$domains=[];
if(isset($cookieDomain)&&is_string($cookieDomain)&&$cookieDomain!=='')$domains[]=$cookieDomain;
if(!empty($_SERVER['HTTP_HOST'])){$host=preg_replace('/:\d+$/','',(string)$_SERVER['HTTP_HOST']);$domains[]=$host;$domains[]='.'.ltrim($host,'.');}
$domains=array_unique(array_filter($domains));
setcookie('remember_user_id','',time()-3600,'/');
foreach($domains as $domain){setcookie('remember_user_id','',time()-3600,'/',$domain,$secure,true);setcookie('remember_user_id','',time()-3600,'/',$domain,false,true);}
$_SESSION=[];
if(ini_get('session.use_cookies')){$p=session_get_cookie_params();setcookie(session_name(),'',time()-42000,$p['path']?:'/',$p['domain']??'',$p['secure']??false,$p['httponly']??true);setcookie(session_name(),'',time()-42000,'/');}
@session_destroy();
api_response(['ok'=>true]);
