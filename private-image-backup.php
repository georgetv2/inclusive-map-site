<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') { http_response_code(404); return; }

require_once __DIR__ . '/image-storage.php';

// Extract keys from the same row versions that are written to database.sql.
function imv_backup_private_image_keys(string $table, array $row): array {
    $record = json_decode($row['payload'], true, 512, JSON_THROW_ON_ERROR);
    if ($table === 'place_photos') {
        if (($record['pending_storage'] ?? '') !== 'r2-private' || ($row['status'] ?? '') === 'approved') return [];
        $id = (string)$row['id'];
        $extension = $record['extension'] ?? '';
        if (!preg_match('/\A[a-f0-9]{32}\z/', $id) || !in_array($extension, ['jpg', 'webp'], true)) {
            throw new RuntimeException('Invalid pending place photo record');
        }
        return ["pending/place-photos/$id-full.$extension", "pending/place-photos/$id-thumb.$extension"];
    }

    $keys = [];
    foreach (($record['attachments'] ?? []) as $field => $attachment) {
        if (($attachment['storage'] ?? '') !== 'r2-private') continue;
        $filename = $attachment['filename'] ?? '';
        $prefix = $row['id'] . '_' . $field . '.';
        if (!is_string($filename) || !str_starts_with($filename, $prefix)
            || !preg_match('/\Abiz_[a-f0-9]{24}_[a-z0-9_]+\.(?:jpg|png|webp)\z/', $filename)) {
            throw new RuntimeException('Invalid private business attachment record');
        }
        $keys[] = 'business/' . $filename;
    }
    return $keys;
}

function imv_archive_private_image(ZipArchive $zip, string $key, string $body, string $directory, array &$temporaryFiles): string {
    if ($body === '') throw new RuntimeException('Private image object is empty');
    $file = tempnam($directory, '.private-image-');
    if ($file === false) throw new RuntimeException('Cannot stage private image backup');
    $temporaryFiles[] = $file;
    @chmod($file, 0600);
    if (file_put_contents($file, $body) !== strlen($body) || !$zip->addFile($file, 'private-r2/' . $key)) {
        throw new RuntimeException('Cannot archive private image object');
    }
    return hash('sha256', $body);
}

function imv_backup_private_images(ZipArchive $zip, string $accountRoot, array &$temporaryFiles, array $referencedKeys = []): array {
    $registry = $accountRoot . '/.maps_private_images';
    $directory = $accountRoot . '/.inclusive_map_backups';
    $hashes = [];
    foreach ($referencedKeys as $key) {
        $body = imv_image_storage_request('GET', $key, '', true);
        $hashes['private-r2/' . $key] = imv_archive_private_image($zip, $key, $body, $directory, $temporaryFiles);
    }
    if (!is_dir($registry)) return $hashes;
    foreach (new DirectoryIterator($registry) as $entry) {
        $name = $entry->getFilename();
        if (!$entry->isFile() || $entry->isLink() || !preg_match('/\A[a-f0-9]{64}\.json\z/', $name)) continue;
        $path = $entry->getPathname();
        $handle = @fopen($path, 'rb');
        if (!$handle) {
            if (!is_file($path)) continue;
            throw new RuntimeException('Cannot read private image registry');
        }
        try {
            if (!flock($handle, LOCK_SH)) throw new RuntimeException('Cannot lock private image registry');
            $json = stream_get_contents($handle);
            if ($json === false) throw new RuntimeException('Cannot read private image record');
            $metadata = json_decode($json, true, 512, JSON_THROW_ON_ERROR);
        } finally {
            fclose($handle);
        }
        $key = $metadata['key'] ?? null;
        if (!is_string($key) || !preg_match('#\A(?:uploads|pending|business)(?:/[a-zA-Z0-9_-][a-zA-Z0-9_.-]*)+\z#', $key)) {
            throw new RuntimeException('Invalid private image object key in registry');
        }
        $objectEntry = 'private-r2/' . $key;
        if (!isset($hashes[$objectEntry])) {
            try {
                $body = imv_image_storage_request('GET', $key, '', true);
            } catch (Throwable $error) {
                // Concurrent account erasure can remove a registry record and its object.
                clearstatcache(true, $path);
                if (!is_file($path)) continue;
                throw $error;
            }
            $hashes[$objectEntry] = imv_archive_private_image($zip, $key, $body, $directory, $temporaryFiles);
        }
        $registryEntry = 'account/.maps_private_images/' . $name;
        if (!$zip->addFromString($registryEntry, $json)) throw new RuntimeException('Cannot archive private image record');
        $hashes[$registryEntry] = hash('sha256', $json);
    }
    return $hashes;
}

function imv_verify_private_image_backup(ZipArchive $zip, array $hashes): bool {
    foreach ($hashes as $name => $expected) {
        $stream = $zip->getStream($name);
        if (!$stream) return false;
        $hash = hash_init('sha256');
        hash_update_stream($hash, $stream);
        fclose($stream);
        if (!hash_equals($expected, hash_final($hash))) return false;
    }
    return true;
}
