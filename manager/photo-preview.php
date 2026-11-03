<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/session_helper.php';
if (empty($_SESSION['logged_in'])) { http_response_code(403); exit; }
require dirname(__DIR__) . '/place-photo-storage.php';
$id = (string) ($_GET['id'] ?? '');
$variant = ($_GET['size'] ?? '') === 'full' ? 'full' : 'thumb';
if (!preg_match('/^[a-f0-9]{32}$/', $id)) { http_response_code(404); exit; }
foreach (place_photo_records() as $record) {
    if (!is_array($record) || ($record['id'] ?? '') !== $id || ($record['status'] ?? '') !== 'pending') continue;
    $extension = (string) ($record['extension'] ?? '');
    if (!in_array($extension, ['webp', 'jpg'], true)) break;
    if (($record['pending_storage'] ?? '') === 'r2-private') {
        header('Cache-Control: private, no-store');
        header('Referrer-Policy: no-referrer');
        header('Location: ' . imv_image_storage_private_url('pending/place-photos/' . $id . '-' . $variant . '.' . $extension), true, 302);
        exit;
    }
    $file = place_photo_pending_dir() . '/' . $id . '-' . $variant . '.' . $extension;
    if (!is_file($file)) break;
    header('Content-Type: ' . ($extension === 'webp' ? 'image/webp' : 'image/jpeg'));
    header('Cache-Control: private, no-store');
    header('X-Content-Type-Options: nosniff');
    readfile($file);
    exit;
}
http_response_code(404);
