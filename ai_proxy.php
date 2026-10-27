<?php
header('Content-Type: application/json; charset=utf-8');header('X-Content-Type-Options: nosniff');
if($_SERVER['REQUEST_METHOD']!=='POST'){http_response_code(405);echo '{"error":"method"}';exit;}
if(!empty($_SERVER['HTTP_ORIGIN'])&&parse_url($_SERVER['HTTP_ORIGIN'],PHP_URL_HOST)!==explode(':',$_SERVER['HTTP_HOST']??'')[0]){http_response_code(403);echo '{"error":"origin"}';exit;}
$raw=file_get_contents('php://input');if(strlen($raw)>8*1024*1024||json_decode($raw,true)===null){http_response_code(400);echo '{"error":"payload"}';exit;}
$configPath=__DIR__.'/.maps_ai.php';if(!is_file($configPath))$configPath=dirname(__DIR__).'/.maps_ai.php';
if(!is_file($configPath)){http_response_code(503);echo '{"error":"AI configuration unavailable"}';exit;}
$c=require $configPath;if(!is_array($c)||empty($c['gemini_key'])){http_response_code(503);echo '{"error":"AI configuration unavailable"}';exit;}
require_once __DIR__.'/ai-rate-limit.php';
try{if(!imv_ai_take_slot((string)($_SERVER['REMOTE_ADDR']??'unknown'),time())){http_response_code(429);header('Retry-After: 60');echo '{"error":"rate_limit"}';exit;}}catch(Throwable $e){error_log('AI quota: '.$e->getMessage());http_response_code(503);echo '{"error":"AI temporarily unavailable"}';exit;}
$url='https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key='.rawurlencode($c['gemini_key']);
$ch=curl_init($url);curl_setopt_array($ch,[CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>$raw,CURLOPT_HTTPHEADER=>['Content-Type: application/json'],CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>10,CURLOPT_TIMEOUT=>45]);$out=curl_exec($ch);$status=(int)curl_getinfo($ch,CURLINFO_RESPONSE_CODE);if($out===false){http_response_code(502);echo '{"error":"upstream"}';}else{http_response_code($status?:502);echo $out;}curl_close($ch);
