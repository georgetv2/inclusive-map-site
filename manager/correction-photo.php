<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/session_helper.php';
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
if (empty($_SESSION['logged_in'])) { http_response_code(403); exit; }

$id = $_GET['id'] ?? '';
if (!is_string($id) || !preg_match('/\A[a-f0-9]{32}\z/', $id)) { http_response_code(404); exit; }
require_once dirname(__DIR__) . '/app/Support/PlaceCorrections.php';
$query = place_corrections_db()->prepare('SELECT photo_path FROM place_corrections WHERE id=?');
$query->execute([$id]);
$path = (string)$query->fetchColumn();
if (!preg_match('#\A/uploads/place-corrections/' . $id . '\.(jpg|png|webp)\z#', $path, $match)) {
    http_response_code(404);
    exit;
}
$file = dirname(__DIR__) . $path;
if (!is_file($file) || is_link($file)) { http_response_code(404); exit; }
$mime = ['jpg'=>'image/jpeg', 'png'=>'image/png', 'webp'=>'image/webp'];
header('Content-Type: ' . $mime[$match[1]]);
readfile($file);
