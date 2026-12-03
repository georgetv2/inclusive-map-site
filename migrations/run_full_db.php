<?php
declare(strict_types=1);
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !hash_equals('__TOKEN_HASH__', hash('sha256', (string)($_SERVER['HTTP_X_CODEX_TOKEN'] ?? '')))) {
    http_response_code(403);
    exit;
}
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
require_once dirname(__DIR__) . '/app/Database/Connection.php';
$pdo = MapsDatabaseConnection::get();
$phase = (string)($_POST['phase'] ?? '');
$root = dirname(__DIR__, 2);
$existing = ['places', 'categories', 'site_config', 'users', 'volunteer_requests', 'volunteer_reviews', 'chat_messages', 'ai_scans', 'place_requests', 'email_templates', 'b2b_companies', 'migration_meta'];
$canonicalFiles = ['users.json', 'volunteer_requests.json', 'volunteer_reviews.json', 'chat_messages.json', 'ai_scans.json', 'place_requests.json', 'email_templates.json', 'b2b_companies.json'];
$hiddenFiles = ['.inclusivehub_place_photos.json', '.inclusivehub_place_reviews.json', '.inclusivehub_maps2_api_tokens.json'];

try {
    if ($phase === 'backup') {
        $backup = ['at' => gmdate('c'), 'tables' => [], 'files' => []];
        foreach ($existing as $table) $backup['tables'][$table] = $pdo->query("SELECT * FROM $table")->fetchAll(PDO::FETCH_ASSOC);
        foreach (array_merge(['osm_places.json', 'categories.json', 'site_config.json'], $canonicalFiles) as $name) {
            $path = __DIR__ . '/../' . $name;
            $backup['files'][$name] = is_file($path) ? file_get_contents($path) : null;
        }
        foreach ($hiddenFiles as $name) {
            $path = $root . '/' . $name;
            $backup['files'][$name] = is_file($path) ? file_get_contents($path) : null;
        }
        echo json_encode($backup, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        exit;
    }
    if ($phase !== 'migrate') { http_response_code(400); exit; }
    $sql = file_get_contents(__DIR__ . '/2026_09_26_full_db.sql');
    foreach (explode(';', (string)$sql) as $statement) if (trim($statement) !== '') $pdo->exec($statement);
    require_once dirname(__DIR__) . '/app/Data/MapsStore.php';
    $counts = [];
    foreach (array_merge($canonicalFiles, $hiddenFiles) as $name) {
        $path = in_array($name, $hiddenFiles, true) ? $root . '/' . $name : dirname(__DIR__) . '/' . $name;
        $current = MapsStore::read($name);
        if (is_file($path)) {
            $fromFile = json_decode((string)file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
            if (!is_array($fromFile)) throw new RuntimeException('Invalid source: ' . $name);
            if (in_array($name, ['email_templates.json', '.inclusivehub_place_reviews.json'], true)) {
                $merged = array_replace($current, $fromFile);
            } else {
                $merged = [];
                foreach (array_merge($current, $fromFile) as $row) {
                    if (!is_array($row) || empty($row['id'])) throw new RuntimeException('Invalid row: ' . $name);
                    $merged[(string)$row['id']] = $row;
                }
                $merged = array_values($merged);
            }
            if (!MapsStore::write($name, $merged)) throw new RuntimeException('Import failed: ' . $name);
            $current = MapsStore::read($name);
        }
        $counts[$name] = count($current);
    }
    $meta = $pdo->prepare("INSERT INTO migration_meta(meta_key,meta_value) VALUES('full_db_2026_09_26',?) ON DUPLICATE KEY UPDATE meta_value=VALUES(meta_value)");
    $meta->execute([json_encode(['at' => gmdate('c'), 'counts' => $counts], JSON_UNESCAPED_UNICODE)]);
    echo json_encode(['ok' => true, 'counts' => $counts], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    error_log('Full database migration failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'migration_failed']);
}
