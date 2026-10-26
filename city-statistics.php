<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: public, max-age=60');
if ($_SERVER['REQUEST_METHOD'] !== 'GET') { http_response_code(405); echo '{"ok":false}'; exit; }
require_once __DIR__ . '/app/Support/CityStatistics.php';
require_once __DIR__ . '/app/Database/Connection.php';
require_once __DIR__ . '/tourism-support.php';
$cache = sys_get_temp_dir() . '/imv-city-statistics-' . substr(hash('sha256', __DIR__), 0, 12) . '-v2.json';
$cached = is_file($cache) ? json_decode((string)@file_get_contents($cache), true) : null;
if (is_array($cached) && ($cached['generatedEpoch'] ?? 0) > time() - 300) { echo json_encode($cached, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
$lock = @fopen($cache . '.lock', 'c');
if ($lock && !flock($lock, LOCK_EX | LOCK_NB)) {
    if (is_array($cached) && ($cached['generatedEpoch'] ?? 0) > time() - 3600) { $cached['stale'] = true; echo json_encode($cached, JSON_UNESCAPED_UNICODE); exit; }
    http_response_code(503); header('Retry-After: 5'); echo '{"ok":false,"error":"busy"}'; exit;
}
try {
    $db = MapsDatabaseConnection::get();
    $names = json_decode((string)file_get_contents(__DIR__ . '/assets/statistics-cities.json'), true, 512, JSON_THROW_ON_ERROR);
    $regions = imv_tourism_meta('regions');
    $names = array_replace($names, imv_tourism_meta('city_names_ka'));
    $rows = (static function () use ($db) {
        foreach ($db->query('SELECT id,payload FROM places WHERE active=1 ORDER BY id') as $row) {
            $place = json_decode((string)$row['payload'], true, 512, JSON_THROW_ON_ERROR);
            if (is_array($place)) { $place['id'] = $row['id']; yield $place; }
        }
    })();
    $tourism = imv_tourism_catalogue()['places'];
    $data = CityStatistics::build($rows, $tourism, $names, $regions);
    $data['barriers'] = null;
    try { $data['barriers'] = (int)$db->query("SELECT COUNT(*) FROM barrier_reports WHERE status IN ('verified','in_progress')")->fetchColumn(); }
    catch (Throwable $error) { /* A missing source is not a zero count. */ }
    $data['ok'] = true; $data['generatedAt'] = gmdate('c'); $data['generatedEpoch'] = time();
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    @file_put_contents($cache . '.new', $json, LOCK_EX); @rename($cache . '.new', $cache);
    echo $json;
} catch (Throwable $error) {
    error_log('City statistics unavailable: ' . $error->getMessage());
    http_response_code(503); header('Cache-Control: no-store'); echo '{"ok":false,"error":"unavailable"}';
} finally { if ($lock) { flock($lock, LOCK_UN); fclose($lock); } }
