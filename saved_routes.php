<?php
declare(strict_types=1);
require_once __DIR__.'/api/v1/_bootstrap.php';

api_require_method(['GET', 'POST']);
$user = api_require_user();
$writing = $_SERVER['REQUEST_METHOD'] === 'POST';
$body = [];
if ($writing) {
    if (($user['auth_source'] ?? '') !== 'token' &&
        (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://inclusivemap.app' ||
         ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'XMLHttpRequest')) {
        api_problem('forbidden', 'Invalid request origin.', 403);
    }
    $body = api_read_json();
}

function saved_route_point(mixed $point): array {
    if (!is_array($point) || !is_numeric($point['lat'] ?? null) ||
        !is_numeric($point['lng'] ?? null) || !is_string($point['name'] ?? null)) {
        throw new InvalidArgumentException('Invalid route point.');
    }
    $lat = round((float)$point['lat'], 6);
    $lng = round((float)$point['lng'], 6);
    if (!is_finite($lat) || !is_finite($lng) || abs($lat) > 90 ||
        abs($lng) > 180 || ($lat == 0 && $lng == 0)) {
        throw new InvalidArgumentException('Invalid route coordinates.');
    }
    $name = mb_substr(trim(preg_replace('/[\x00-\x1f\x7f]/u', '', $point['name']) ?? ''), 0, 300);
    return ['lat'=>$lat ?: 0, 'lng'=>$lng ?: 0, 'name'=>$name];
}

function saved_route_record(mixed $input): array {
    if (!is_array($input)) throw new InvalidArgumentException('Invalid route.');
    $via = $input['waypoints'] ?? [];
    if (!is_array($via) || !array_is_list($via) || count($via) > 2) {
        throw new InvalidArgumentException('Invalid route stops.');
    }
    $origin = saved_route_point($input['origin'] ?? null);
    $destination = saved_route_point($input['destination'] ?? null);
    $waypoints = array_map('saved_route_point', $via);
    $mode = ($input['mode'] ?? '') === 'walking' ? 'walking' : 'wheelchair';
    $transport = $input['transport'] ?? 'direct';
    if ($transport === 'mixed' && $mode === 'wheelchair') $transport = 'bus';
    if (!in_array($transport, ['direct', 'bus', 'mixed'], true)) $transport = 'direct';
    $terrain = ($input['terrainPreference'] ?? '') === 'gentle' ? 'gentle' : 'shortest';
    $slope = $input['slopeLimit'] ?? 6;
    if (!in_array($slope, [3, 6, 10, 15], true)) $slope = 6;
    $identity = array_map(static fn($point) => [$point['lat'], $point['lng']], [$origin, ...$waypoints, $destination]);
    $id = hash('sha256', json_encode([$identity, $mode, $transport, $terrain, $slope], JSON_THROW_ON_ERROR));
    return [
        'id'=>$id, 'title'=>$origin['name'].' → '.$destination['name'],
        'origin'=>$origin, 'destination'=>$destination, 'waypoints'=>$waypoints,
        'mode'=>$mode, 'transport'=>$transport, 'terrainPreference'=>$terrain,
        'slopeLimit'=>$slope,
    ];
}

try {
    $action = $body['action'] ?? '';
    $incoming = [];
    $remove = '';
    if ($writing) {
        switch ($action) {
            case 'save':
                $incoming[] = saved_route_record($body['route'] ?? null);
                break;
            case 'import':
                $routes = $body['routes'] ?? null;
                if (!is_array($routes) || !array_is_list($routes) || count($routes) > 10) {
                    throw new InvalidArgumentException('Invalid route batch.');
                }
                $incoming = array_map('saved_route_record', $routes);
                break;
            case 'delete':
                $remove = $body['id'] ?? '';
                if (!is_string($remove) || !preg_match('/\A[a-f0-9]{64}\z/', $remove)) {
                    throw new InvalidArgumentException('Invalid route identifier.');
                }
                break;
            default:
                throw new InvalidArgumentException('Invalid route action.');
        }
    }
    $db = MapsDatabaseConnection::get();
    $db->exec("CREATE TABLE IF NOT EXISTS user_saved_routes (
        user_id VARCHAR(64) NOT NULL PRIMARY KEY,
        payload LONGTEXT NOT NULL,
        CONSTRAINT fk_saved_routes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $userId = (string)$user['id'];
    if ($writing) {
        $db->beginTransaction();
        $ensure = $db->prepare("INSERT INTO user_saved_routes (user_id,payload)
            VALUES (?,'{}') ON DUPLICATE KEY UPDATE user_id=user_id");
        $ensure->execute([$userId]);
    }
    $query = $db->prepare('SELECT payload FROM user_saved_routes WHERE user_id=?'.($writing ? ' FOR UPDATE' : ''));
    $query->execute([$userId]);
    $raw = $query->fetchColumn();
    $record = $raw === false ? [] : json_decode((string)$raw, true, 512, JSON_THROW_ON_ERROR);
    $routes = $record['routes'] ?? [];
    if ($writing) {
        $deleted = $record['deleted'] ?? [];
        foreach ($incoming as $route) {
            $id = $route['id'];
            if ($action === 'import' && (isset($routes[$id]) || isset($deleted[$id]))) continue;
            if (!isset($routes[$id]) && count($routes) >= 250) {
                throw new InvalidArgumentException('Saved route limit reached.');
            }
            $routes = [$id=>$route] + $routes;
            unset($deleted[$id]);
        }
        if ($remove !== '' && isset($routes[$remove])) {
            unset($routes[$remove]);
            $deleted = array_slice([$remove=>true] + $deleted, 0, 1000, true);
        }
        $update = $db->prepare('UPDATE user_saved_routes SET payload=? WHERE user_id=?');
        $update->execute([json_encode(['routes'=>$routes, 'deleted'=>$deleted],
            JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR), $userId]);
        $db->commit();
    }
    api_response(['ok'=>true, 'routes'=>array_values($routes), 'saved_id'=>$action === 'save' ? $incoming[0]['id'] : null]);
} catch (InvalidArgumentException $error) {
    if (isset($db) && $db->inTransaction()) $db->rollBack();
    api_problem('invalid_route', $error->getMessage(), 422);
} catch (Throwable $error) {
    if (isset($db) && $db->inTransaction()) $db->rollBack();
    error_log('Saved routes: '.$error->getMessage());
    api_problem('store_unavailable', 'Saved routes unavailable.', 503);
}
