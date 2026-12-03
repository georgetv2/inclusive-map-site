<?php
declare(strict_types=1);
require_once __DIR__.'/verification-service.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
$id=(string)($_GET['id']??'');
if(!preg_match('/^[0-9]{1,20}$/',$id)){http_response_code(400);echo '{"error":"invalid_place"}';exit;}
try{echo iv_json(['place'=>iv_place(MapsDatabaseConnection::get(),$id)]);}
catch(DomainException $error){http_response_code(404);echo '{"error":"not_found"}';}
catch(Throwable $error){http_response_code(503);echo '{"error":"temporarily_unavailable"}';}
