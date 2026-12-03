<?php
declare(strict_types=1);
define('IV_SITE_CONTEXT',true);
$mainRoot=__DIR__;
require_once __DIR__.'/session_helper.php';
require_once __DIR__.'/verification-service.php';
require_once __DIR__.'/verification-place-service.php';
require_once __DIR__.'/verification-http.php';
header('Cache-Control: private, no-store');header('X-Content-Type-Options: nosniff');header('Referrer-Policy: no-referrer');
