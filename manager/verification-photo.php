<?php
require_once dirname(__DIR__) . '/session_helper.php';
if (empty($_SESSION['logged_in'])) { http_response_code(403); exit; }
require_once dirname(__DIR__) . '/verification-service.php';
require dirname(__DIR__) . '/verification-photo-handler.php';
