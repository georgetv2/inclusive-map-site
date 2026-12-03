<?php
declare(strict_types=1);
require_once __DIR__.'/api/v1/_bootstrap.php';

api_require_method(['GET', 'POST']);
$user = api_require_user();
$db = MapsDatabaseConnection::get();
$userId = (string)$user['id'];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (($user['auth_source'] ?? '') !== 'token') {
        $origin = parse_url((string)($_SERVER['HTTP_ORIGIN'] ?? ''), PHP_URL_HOST);
        $host = explode(':', (string)($_SERVER['HTTP_HOST'] ?? ''))[0];
        if (!is_string($origin) || !hash_equals(strtolower($host), strtolower($origin)) ||
            ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'XMLHttpRequest') {
            api_problem('forbidden', 'Invalid request origin.', 403);
        }
    }
    $body = api_read_json();
    $singlePlace = array_key_exists('place_id', $body);
    $merge = array_key_exists('add_ids', $body);
    $values = $singlePlace ? [$body['place_id']] : ($merge ? $body['add_ids'] : ($body['ids'] ?? null));
    if (!is_array($values) || count($values) > 1000 || ($singlePlace && !is_bool($body['saved'] ?? null))) {
        api_problem('invalid_ids', 'Invalid saved places.', 422);
    }
    $ids = [];
    foreach ($values as $value) {
        $id = filter_var($value, FILTER_VALIDATE_INT, ['options'=>['min_range'=>1]]);
        if ($id === false) api_problem('invalid_ids', 'Invalid place identifier.', 422);
        $ids[$id] = $id;
    }
    $ids = array_values($ids);
    try {
        $db->beginTransaction();
        $query = $db->prepare('SELECT payload FROM users WHERE id=? FOR UPDATE');
        $query->execute([$userId]);
        $raw = $query->fetchColumn();
        if ($raw === false) {
            $db->rollBack();
            api_problem('user_missing', 'Account unavailable.', 404);
        }
        $record = json_decode((string)$raw, true, 512, JSON_THROW_ON_ERROR);
        if ($singlePlace || $merge) {
            $current = array_values(array_unique(array_filter(array_map('intval', $record['saved_places'] ?? []), static fn($id) => $id > 0)));
            if ($singlePlace && !$body['saved']) {
                $ids = array_values(array_diff($current, $ids));
            } else {
                $ids = array_values(array_unique(array_merge($current, $ids)));
            }
            if (count($ids) > 1000) {
                $db->rollBack();
                api_problem('invalid_ids', 'Too many saved places.', 422);
            }
        }
        $record['saved_places'] = $ids;
        $update = $db->prepare('UPDATE users SET payload=? WHERE id=?');
        $update->execute([json_encode($record, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR), $userId]);
        $db->commit();
    } catch (Throwable $error) {
        if ($db->inTransaction()) $db->rollBack();
        error_log('Saved places update: '.$error->getMessage());
        api_problem('store_unavailable', 'Saved places unavailable.', 503);
    }
    api_response(['ok'=>true, 'ids'=>$ids]);
}

try {
    $query = $db->prepare('SELECT payload FROM users WHERE id=?');
    $query->execute([$userId]);
    $raw = $query->fetchColumn();
    if ($raw === false) api_problem('user_missing', 'Account unavailable.', 404);
    $record = json_decode((string)$raw, true, 512, JSON_THROW_ON_ERROR);
    $ids = array_values(array_unique(array_filter(array_map('intval', $record['saved_places'] ?? []), static fn($id) => $id > 0)));
    api_response(['ok'=>true, 'ids'=>$ids]);
} catch (Throwable $error) {
    error_log('Saved places read: '.$error->getMessage());
    api_problem('store_unavailable', 'Saved places unavailable.', 503);
}
