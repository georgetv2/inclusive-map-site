<?php
declare(strict_types=1);
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/app/Support/BarrierReports.php';
require_once __DIR__ . '/image-storage.php';

header('Cache-Control: private, no-store');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'HEAD'], true)) { header('Allow: GET, HEAD'); http_response_code(405); exit; }
$id = $_GET['id'] ?? '';
if (!is_string($id) || !preg_match('/\A[a-f0-9]{32}\z/', $id)) { http_response_code(404); exit; }

try {
    $query = barrier_reports_db()->prepare('SELECT photo_path,status,reporter_user_id,reporter_hash FROM barrier_reports WHERE id=?');
    $query->execute([$id]);
    $report = $query->fetch();
    if (!$report) { http_response_code(404); exit; }
    $guestHash = barrier_guest_hash();
    $userId = (string)($_SESSION['user_id'] ?? '');
    $owns = $report['reporter_user_id'] !== null
        ? $userId !== '' && hash_equals($report['reporter_user_id'], $userId)
        : $guestHash !== '' && hash_equals($report['reporter_hash'], $guestHash);
    if (!$owns && empty($_SESSION['logged_in']) && !in_array($report['status'], BARRIER_PUBLIC_STATUSES, true)) {
        http_response_code(404);
        exit;
    }
    $path = $report['photo_path'];
    $name = barrier_report_photo_name($path, $id);
    $legacy = preg_match('#\A(?:(https://images\.inclusivemap\.app)?/)?(uploads/barriers/' . $id . '\.(jpg|png|webp))\z#', $path, $match);
    $legacyRemote = $legacy && !empty($match[1]);
    if ($legacy) $name = 'barrier_' . $id . '.' . $match[3];
    if ($name !== null) {
        $metadata = imv_private_image_metadata($name);
        $key = 'uploads/barriers/' . $name;
        if (($metadata['kind'] ?? '') === 'barrier' && ($metadata['key'] ?? '') === $key) {
            header('Location: ' . imv_image_storage_private_url($key, $method), true, 302);
            exit;
        }
        if (!$legacy || $metadata !== null) {
            http_response_code(404);
            exit;
        }
    }
    // Historical reports used either the local uploads directory or the public bucket.
    if (!$legacy) {
        http_response_code(404);
        exit;
    }
    if ($legacyRemote) {
        $body = imv_image_storage_request('GET', $match[2]);
    } else {
        $file = __DIR__ . '/' . $match[2];
        if (!is_file($file) || is_link($file)) { http_response_code(404); exit; }
        $body = file_get_contents($file);
    }
    $mime = is_string($body) ? (@getimagesizefromstring($body)['mime'] ?? '') : '';
    if (!in_array($mime, ['image/jpeg','image/png','image/webp'], true)) { http_response_code(404); exit; }
    header('Content-Type: ' . $mime);
    if ($method === 'GET') echo $body;
} catch (Throwable $error) {
    error_log('Barrier photo service unavailable');
    http_response_code(503);
}
