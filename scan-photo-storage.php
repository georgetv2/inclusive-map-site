<?php
declare(strict_types=1);
require_once __DIR__ . '/image-storage.php';

function imv_scan_edit(PDO $db, callable $edit) {
    // Share the lock used by the manager's record editor.
    if (!(bool)$db->query("SELECT GET_LOCK('ih_edit_ai_scans',10)")->fetchColumn()) {
        throw new RuntimeException('Scanner report storage is busy');
    }
    try {
        return $edit($db);
    } finally {
        $db->query("SELECT RELEASE_LOCK('ih_edit_ai_scans')");
    }
}

function imv_scan_legacy_path(string $photo): ?string {
    return preg_match('#\A/?(uploads/scan_[0-9]{10,11}_[0-9]{4}\.jpg)\z#', $photo, $match)
        ? __DIR__ . '/' . $match[1] : null;
}

function imv_scan_private_name(string $photo): ?string {
    return preg_match('#\A/private-image\.php\?file=(scan_(?:[a-f0-9]{32}|[0-9]{10,11}_[0-9]{4})\.(?:jpg|png|webp))\z#', $photo, $match)
        ? $match[1] : null;
}

function imv_delete_scan_photo(string $photo): void {
    $path = imv_scan_legacy_path($photo);
    if ($path !== null && is_file($path) && !@unlink($path)) {
        throw new RuntimeException('Legacy scanner photo cleanup failed');
    }
    $name = imv_scan_private_name($photo);
    if ($name === null) return;
    $metadata = imv_private_image_metadata($name);
    if ($metadata === null) return;
    $key = 'uploads/scans/' . $name;
    if (($metadata['kind'] ?? '') !== 'scan' || ($metadata['key'] ?? '') !== $key) {
        throw new RuntimeException('Invalid scanner photo storage record');
    }
    imv_image_storage_request('DELETE', $key, '', true);
    $registry = dirname(__DIR__) . '/.maps_private_images/' . hash('sha256', $name) . '.json';
    if (!@unlink($registry) && is_file($registry)) throw new RuntimeException('Scanner photo registry cleanup failed');
}

function imv_scan_delete_report(PDO $db, string $id): void {
    if (!preg_match('/\A[a-f0-9]{13,32}\z/', $id)) throw new InvalidArgumentException('Invalid scanner report ID');
    imv_scan_edit($db, static function (PDO $db) use ($id): void {
        $query = $db->prepare('SELECT payload FROM ai_scans WHERE id=?');
        $query->execute([$id]);
        $payload = $query->fetchColumn();
        if ($payload === false) throw new RuntimeException('Scanner report not found');
        $scan = json_decode($payload, true, 512, JSON_THROW_ON_ERROR);
        imv_delete_scan_photo((string)($scan['photo'] ?? ''));
        $db->prepare('DELETE FROM ai_scans WHERE id=?')->execute([$id]);
    });
}
