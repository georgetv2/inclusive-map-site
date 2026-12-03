<?php
declare(strict_types=1);
require_once __DIR__ . '/image-storage.php';

function place_photo_r2_config(): ?array {
    static $loaded = false, $config = null;
    if (!$loaded) {
        $loaded = true;
        $file = dirname(__DIR__) . '/.maps_photo_r2.php';
        if (is_file($file)) {
            $value = require $file;
            if (is_array($value) && !empty($value['enabled'])) $config = $value;
        }
    }
    return $config;
}

function place_photo_r2_request(string $method, string $name, string $body = ''): void {
    if (!preg_match('/^[a-f0-9]{32}-(full|thumb)\.(webp|jpg)$/', $name)) throw new RuntimeException('Invalid photo storage request.');
    imv_image_storage_request($method, 'uploads/place-photos/' . $name, $body);
}

function place_photo_publish_to_r2(array &$record, string $directory): void {
    if (!place_photo_r2_config()) return;
    foreach (['full', 'thumb'] as $variant) {
        $name = $record['id'] . '-' . $variant . '.' . $record['extension'];
        $body = ($record['pending_storage'] ?? '') === 'r2-private'
            ? imv_image_storage_request('GET', 'pending/place-photos/' . $name, '', true)
            : file_get_contents($directory . '/' . $name);
        if ($body === false) throw new RuntimeException('Photo file is unavailable.');
        place_photo_r2_request('PUT', $name, $body);
    }
    $record['storage'] = 'r2';
    unset($record['pending_storage']);
}

function place_photo_remove_pending_r2_copies(array $records): void {
    foreach ($records as $record) {
        if (($record['pending_storage'] ?? '') !== 'r2-private') continue;
        $id = (string)($record['id'] ?? '');
        $extension = (string)($record['extension'] ?? '');
        if (!preg_match('/\A[a-f0-9]{32}\z/', $id) || !in_array($extension, ['jpg','webp'], true)) continue;
        foreach (['full', 'thumb'] as $variant) {
            try {
                imv_image_storage_request('DELETE', "pending/place-photos/$id-$variant.$extension", '', true);
            } catch (Throwable $error) {
                error_log('Verification pending photo copy cleanup failed: ' . $id . '-' . $variant);
            }
        }
    }
}
