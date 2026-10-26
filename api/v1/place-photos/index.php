<?php
declare(strict_types=1);
require dirname(__DIR__) . '/_bootstrap.php';
require api_site_root() . '/place-photo-storage.php';

api_require_method(['GET', 'POST']);
$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'GET') {
    if (isset($_GET['covers'])) {
        $covers = [];
        foreach (place_photo_records() as $record) {
            if (!is_array($record) || ($record['status'] ?? '') !== 'approved' || (($record['category'] ?? '') !== 'place' && empty($record['is_cover']))) continue;
            $id = (int) ($record['place_id'] ?? 0);
            if ($id > 0 && !isset($covers[$id])) $covers[$id] = place_photo_public_record($record)['thumb'];
        }
        api_response(['ok' => true, 'covers' => $covers]);
    }
    $placeId = filter_var($_GET['place_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if (!is_int($placeId)) api_problem('invalid_place', 'Invalid place.', 422);
    $photos = [];
    foreach (place_photo_records() as $record) {
        if (is_array($record) && ($record['status'] ?? '') === 'approved' && (int) ($record['place_id'] ?? 0) === $placeId) {
            $photos[] = place_photo_public_record($record);
        }
    }
    api_response(['ok' => true, 'photos' => $photos]);
}

$origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
$host = strtolower(explode(':', (string) ($_SERVER['HTTP_HOST'] ?? ''))[0]);
if ($origin !== '' && strtolower((string) parse_url($origin, PHP_URL_HOST)) !== $host) {
    api_problem('forbidden_origin', 'Forbidden origin.', 403);
}
$user = api_require_user();
$placeId = filter_var($_POST['place_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
$category = (string) ($_POST['category'] ?? '');
if (!is_int($placeId) || !in_array($category, ['entrance', 'interior', 'restroom', 'parking'], true)) api_problem('invalid_photo', 'Invalid place or category.', 422);
if (($_POST['rights_confirmed'] ?? '') !== '1') api_problem('rights_required', 'Confirm you may share this photo.', 422);
$found = false;
foreach (api_read_json('osm_places.json') as $place) {
    if ((int) ($place['id'] ?? 0) === $placeId) { $found = true; break; }
}
if (!$found) api_problem('unknown_place', 'Place not found.', 404);
$pendingCount = 0;
foreach (place_photo_records() as $record) {
    if (is_array($record) && ($record['status'] ?? '') === 'pending' && (int) ($record['place_id'] ?? 0) === $placeId && (string) ($record['user_id'] ?? '') === (string) $user['id']) $pendingCount++;
}
if ($pendingCount >= 3) api_problem('too_many_pending', 'You already have three pending photos for this place.', 429);
$upload = $_FILES['photo'] ?? [];
try {
    $record = place_photo_save_upload($upload, $placeId, $category, (string) $user['id'], false);
    api_response(['ok' => true, 'id' => $record['id'], 'status' => 'pending'], 201);
} catch (InvalidArgumentException $error) {
    api_problem('invalid_photo', $error->getMessage(), 422);
} catch (Throwable $error) {
    api_problem('upload_failed', 'Photo could not be uploaded.', 503);
}
