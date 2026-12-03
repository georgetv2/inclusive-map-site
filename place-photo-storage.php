<?php
declare(strict_types=1);
require_once __DIR__ . '/app/Data/MapsStore.php';
require_once __DIR__ . '/place-photo-r2.php';

function place_photo_store_file(): string {
    return dirname(__DIR__) . '/.inclusivehub_place_photos.json';
}

function place_photo_pending_dir(): string {
    return dirname(__DIR__) . '/.inclusivehub_pending_photos';
}

function place_photo_public_dir(): string {
    return __DIR__ . '/uploads/place-photos';
}

function place_photo_records(): array {
    $records=MapsStore::read(place_photo_store_file());
    usort($records, static function(array $a,array $b):int { return ((int)!empty($b['is_cover']) <=> (int)!empty($a['is_cover'])) ?: ((int)($a['sort_order']??0) <=> (int)($b['sort_order']??0)); });
    return $records;
}

function place_photo_update(callable $callback): mixed {
    $pdo = MapsDatabaseConnection::get();
    $lock = $pdo->query("SELECT GET_LOCK('ih_place_photo_update',10)")->fetchColumn();
    if (!$lock) throw new RuntimeException('Photo storage is busy.');
    try {
        $records = place_photo_records();
        $result = $callback($records);
        if (!MapsStore::write(place_photo_store_file(), $records)) {
            throw new RuntimeException('Photo storage could not be saved.');
        }
        return $result;
    } finally {
        $pdo->query("SELECT RELEASE_LOCK('ih_place_photo_update')");
    }
}

function place_photo_categories(): array {
    return ['place', 'entrance', 'interior', 'restroom', 'parking'];
}

function place_photo_save_upload(array $upload, int $placeId, string $category, string $userId, bool $approved, bool $businessAttachment = false, ?string $verificationId = null): array {
    if ($verificationId !== null && (!preg_match('/^[a-f0-9]{32}$/', $verificationId) || $approved)) throw new InvalidArgumentException('Invalid verification.');
    if (!in_array($category, place_photo_categories(), true)) throw new InvalidArgumentException('Invalid photo category.');
    $trustedFile=false;
    if ($businessAttachment && !empty($_SESSION['logged_in'])) {
        $directory=realpath(dirname(__DIR__).'/business-request-uploads');
        $candidate=realpath((string)($upload['tmp_name']??''));
        $trustedFile=$directory&&$candidate&&strpos($candidate,$directory.DIRECTORY_SEPARATOR)===0&&preg_match('/^biz_[a-f0-9]{24}_[a-z_]+\.(jpg|png|webp)$/',basename($candidate))&&is_file($candidate);
    }
    if (($upload['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || (!$trustedFile && !is_uploaded_file((string) ($upload['tmp_name'] ?? '')))) {
        throw new InvalidArgumentException('Choose a valid photo.');
    }
    if ((int) ($upload['size'] ?? 0) > 10 * 1024 * 1024) throw new InvalidArgumentException('Photo exceeds 10 MB.');
    if (!function_exists('imagecreatetruecolor')) throw new RuntimeException('Image processing is unavailable.');
    $info = @getimagesize($upload['tmp_name']);
    $width = (int) ($info[0] ?? 0);
    $height = (int) ($info[1] ?? 0);
    $mime = (string) ($info['mime'] ?? '');
    if ($width < 1 || $height < 1 || $width * $height > 12000000 || !in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
        throw new InvalidArgumentException('Only JPEG, PNG or WebP photos up to 12 megapixels are allowed.');
    }
    $load = ['image/jpeg' => 'imagecreatefromjpeg', 'image/png' => 'imagecreatefrompng', 'image/webp' => 'imagecreatefromwebp'][$mime];
    if (!function_exists($load)) throw new RuntimeException('This image format is unavailable.');
    $source = @$load($upload['tmp_name']);
    if (!$source) throw new InvalidArgumentException('Photo could not be read.');
    if ($mime === 'image/jpeg' && function_exists('exif_read_data')) {
        $exif = @exif_read_data($upload['tmp_name']);
        $orientation = (int) ($exif['Orientation'] ?? 1);
        $angle = [3 => 180, 6 => -90, 8 => 90][$orientation] ?? 0;
        if ($angle !== 0) {
            $rotated = imagerotate($source, $angle, 0);
            if ($rotated) { imagedestroy($source); $source = $rotated; $width = imagesx($source); $height = imagesy($source); }
        }
    }
    $id = bin2hex(random_bytes(16));
    $extension = function_exists('imagewebp') ? 'webp' : 'jpg';
    $directory = $approved && !place_photo_r2_config() ? place_photo_public_dir() : place_photo_pending_dir();
    if (!is_dir($directory) && !@mkdir($directory, 0755, true)) {
        imagedestroy($source);
        throw new RuntimeException('Photo directory is unavailable.');
    }
    $paths = [];
    try {
        foreach (['full' => 1600, 'thumb' => 480] as $variant => $limit) {
            $scale = min(1, $limit / max($width, $height));
            $newWidth = max(1, (int) round($width * $scale));
            $newHeight = max(1, (int) round($height * $scale));
            $canvas = imagecreatetruecolor($newWidth, $newHeight);
            imagefill($canvas, 0, 0, imagecolorallocate($canvas, 255, 255, 255));
            imagecopyresampled($canvas, $source, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);
            $path = $directory . '/' . $id . '-' . $variant . '.' . $extension;
            $saved = $extension === 'webp' ? imagewebp($canvas, $path, $variant === 'full' ? 78 : 72) : imagejpeg($canvas, $path, $variant === 'full' ? 80 : 74);
            imagedestroy($canvas);
            if (!$saved) throw new RuntimeException('Photo could not be optimized.');
            $paths[] = $path;
        }
        $record = [
            'id' => $id, 'place_id' => $placeId, 'category' => $category,
            'status' => $approved ? 'approved' : 'pending', 'user_id' => $userId,
            'extension' => $extension, 'created_at' => gmdate('c')
        ];
        if ($verificationId !== null) { $record['verification_id'] = $verificationId; $record['status'] = 'verification_pending'; }
        if ($approved) place_photo_publish_to_r2($record, $directory);
        elseif (imv_image_storage_config(true)) {
            foreach (['full', 'thumb'] as $variant) {
                $name = $id . '-' . $variant . '.' . $extension;
                imv_image_storage_request('PUT', 'pending/place-photos/' . $name, (string)file_get_contents($directory . '/' . $name), true);
            }
            $record['pending_storage'] = 'r2-private';
        }
        place_photo_update(function (&$records) use ($record): void { $records[] = $record; });
        if (($record['storage'] ?? '') === 'r2' || ($record['pending_storage'] ?? '') === 'r2-private') foreach ($paths as $path) @unlink($path);
        return $record;
    } catch (Throwable $error) {
        foreach ($paths as $path) @unlink($path);
        throw $error;
    } finally {
        imagedestroy($source);
    }
}

function place_photo_manager_url(string $url): string {
    return strpos($url, '/') === 0 || strpos($url, 'https://images.inclusivemap.app/') === 0 ? $url : '../' . $url;
}

function place_photo_public_record(array $record): array {
    $base = 'uploads/place-photos/' . $record['id'];
    $config = place_photo_r2_config();
    if (($record['storage'] ?? '') === 'r2' && $config) $base = rtrim($config['public_base'], '/') . '/' . $base;
    $extension = $record['extension'];
    return [
        'id' => $record['id'], 'place_id' => $record['place_id'], 'category' => $record['category'],
        'thumb' => $base . '-thumb.' . $extension,
        'full' => $base . '-full.' . $extension,
        'credit' => (string) ($record['credit'] ?? ''),
        'source_url' => (string) ($record['source_url'] ?? ''),
        'license' => (string) ($record['license'] ?? ''), 'is_cover' => !empty($record['is_cover']), 'sort_order' => (int)($record['sort_order']??0)
    ];
}
