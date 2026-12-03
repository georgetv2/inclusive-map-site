<?php
declare(strict_types=1);
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/app/Support/FeatureGate.php';
require_once __DIR__ . '/chat-image-privacy.php';
require_once __DIR__ . '/scan-photo-storage.php';
require_once __DIR__ . '/security-controls.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function imv_scan_response(int $status, array $data): void {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if ($method !== 'POST') {
    header('Allow: POST, OPTIONS');
    if ($method === 'OPTIONS') { http_response_code(204); exit; }
    imv_scan_response(405, ['success'=>false, 'error'=>'Method not allowed']);
}
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$scheme = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' ? 'https' : 'http';
$expectedOrigin = $scheme . '://' . strtolower($_SERVER['HTTP_HOST'] ?? '');
if (($origin !== '' && strtolower($origin) !== $expectedOrigin) || ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') {
    imv_scan_response(403, ['success'=>false, 'error'=>'Forbidden origin']);
}
maps_require_feature('scanner');

$contentType = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '', 2)[0]));
if ($contentType !== 'application/json') {
    imv_scan_response(415, ['success'=>false, 'error'=>'JSON body required']);
}
$maxBody = 7 * 1024 * 1024;
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $maxBody) {
    imv_scan_response(413, ['success'=>false, 'error'=>'Report too large']);
}

try {
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    if (!maps_security_reserve('scanner-report', [['ip:'.$ip, 12, 3600], ['total', 180, 3600]])) {
        header('Retry-After: 3600');
        imv_scan_response(429, ['success'=>false, 'error'=>'Too many reports. Try again later.']);
    }
} catch (Throwable $error) {
    imv_scan_response(503, ['success'=>false, 'error'=>'Report service unavailable']);
}

$raw = file_get_contents('php://input', false, null, 0, $maxBody + 1);
if ($raw === false || strlen($raw) > $maxBody) {
    imv_scan_response(413, ['success'=>false, 'error'=>'Report too large']);
}
$input = json_decode($raw, true, 16);
if (!is_array($input) || !is_string($input['photo'] ?? null)) {
    imv_scan_response(422, ['success'=>false, 'error'=>'Photo data is required']);
}

try {
    $id = bin2hex(random_bytes(16));
    $report = ['id'=>$id, 'timestamp'=>time()];
    foreach (['ai_title'=>200, 'ai_category'=>80, 'ai_status'=>80, 'ai_analysis'=>5000, 'user_address'=>500, 'user_comment'=>3000] as $field => $limit) {
        $value = $input[$field] ?? '';
        if (!is_string($value) || mb_strlen($value) > $limit) throw new InvalidArgumentException();
        $report[$field] = trim($value);
    }
    $features = $input['ai_features'] ?? [];
    if (!is_array($features) || count($features) > 30) throw new InvalidArgumentException();
    $report['ai_features'] = [];
    foreach ($features as $feature) {
        if (!is_string($feature) || mb_strlen($feature) > 200) throw new InvalidArgumentException();
        $report['ai_features'][] = $feature;
    }
    foreach (['lat'=>90, 'lng'=>180] as $field => $limit) {
        $coordinate = $input[$field] ?? 0;
        if (!is_numeric($coordinate) || abs((float)$coordinate) > $limit) throw new InvalidArgumentException();
        $report[$field] = (float)$coordinate;
    }
    $data = $input['photo'];
    if (!preg_match('#\Adata:(image/(?:jpeg|png|webp));base64,#', $data, $match)) throw new InvalidArgumentException();
    $photo = base64_decode(substr($data, strlen($match[0])), true);
    if (!$photo || strlen($photo) > 5 * 1024 * 1024) throw new InvalidArgumentException();
    $mime = $match[1];
    $temporary = tmpfile();
    if (!$temporary) throw new RuntimeException('Temporary photo file unavailable');
    try {
        if (fwrite($temporary, $photo) !== strlen($photo)) throw new RuntimeException('Could not stage scanner photo');
        $photo = imv_chat_image_without_metadata(stream_get_meta_data($temporary)['uri'], $mime);
    } finally {
        fclose($temporary);
    }
} catch (InvalidArgumentException $error) {
    imv_scan_response(422, ['success'=>false, 'error'=>'Invalid report fields or photo']);
} catch (Throwable $error) {
    error_log('Scanner photo processing failed');
    imv_scan_response(503, ['success'=>false, 'error'=>'Photo processing unavailable']);
}

$extension = ['image/jpeg'=>'jpg', 'image/png'=>'png', 'image/webp'=>'webp'][$mime];
$name = 'scan_' . $id . '.' . $extension;
$key = 'uploads/scans/' . $name;
$uploaded = false;
try {
    imv_image_storage_request('PUT', $key, $photo, true);
    $uploaded = true;
    imv_private_image_metadata($name, ['key'=>$key, 'kind'=>'scan', 'owner'=>'', 'created_at'=>gmdate('c')]);
    $report['photo'] = '/private-image.php?file=' . $name;
    imv_scan_edit(maps_db(), static function (PDO $db) use ($report): void {
        $db->prepare('INSERT INTO ai_scans (id,created_at_value,payload) VALUES (?,?,?)')
            ->execute([$report['id'], date('c', $report['timestamp']), json_encode($report, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)]);
    });
} catch (Throwable $error) {
    if ($uploaded) {
        try {
            imv_image_storage_request('DELETE', $key, '', true);
            $registry = dirname(__DIR__) . '/.maps_private_images/' . hash('sha256', $name) . '.json';
            if (is_file($registry) && !@unlink($registry)) throw new RuntimeException('Scanner photo registry cleanup failed');
        } catch (Throwable $cleanupError) { error_log('Unsubmitted scanner photo cleanup failed'); }
    }
    error_log('Scanner report storage failed');
    imv_scan_response(503, ['success'=>false, 'error'=>'Report storage unavailable']);
}
imv_scan_response(200, ['success'=>true, 'id'=>$id]);
