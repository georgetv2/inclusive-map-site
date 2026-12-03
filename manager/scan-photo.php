<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/session_helper.php';
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');

if (empty($_SESSION['logged_in'])) { http_response_code(403); exit; }
$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'HEAD'], true)) {
    header('Allow: GET, HEAD');
    http_response_code(405);
    exit;
}
$id = $_GET['id'] ?? '';
if (!is_string($id) || !preg_match('/\A[a-f0-9]{13,32}\z/', $id)) { http_response_code(404); exit; }
require_once dirname(__DIR__) . '/db_bridge.php';
require_once dirname(__DIR__) . '/scan-photo-storage.php';
$query = maps_db()->prepare('SELECT payload FROM ai_scans WHERE id=? AND active=1');
$query->execute([$id]);
$report = json_decode((string)$query->fetchColumn(), true);
$file = imv_scan_legacy_path((string)($report['photo'] ?? ''));
if ($file === null || !is_file($file) || is_link($file)) { http_response_code(404); exit; }
$mime = @getimagesize($file)['mime'] ?? '';
if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) { http_response_code(404); exit; }
header('Content-Type: ' . $mime);
if ($method === 'GET') readfile($file);
