<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

require_once __DIR__ . '/app/Database/Connection.php';
require_once __DIR__ . '/app/Data/DatasetRepository.php';

$dataset = is_string($_GET['set'] ?? null) ? $_GET['set'] : '';
$repository = new MapsDatasetRepository();

if (!$repository->has($dataset)) {
    http_response_code(400);
    echo '{"error":"invalid dataset"}';
    exit;
}

require_once __DIR__ . '/security-controls.php';
if (($quota = maps_security_public_budget('public-catalog', 120, 2400))) {
    http_response_code($quota);
    echo $quota === 429 ? '{"error":"rate_limited"}' : '{"error":"unavailable"}';
    exit;
}

try {
    $data = $repository->fetch($dataset);
    if ($dataset === 'config') {
        require_once __DIR__ . '/app/Support/SiteSettings.php';
        $data = MapsSiteSettings::publicView($data);
    } elseif ($dataset === 'places') {
        if (($_GET['scope'] ?? '') === 'map') {
            $data = array_values(array_filter($data, static fn(array $place): bool =>
                ($place['category'] ?? '') !== 'tourism'));
        }
        require_once __DIR__ . '/app/Support/PublicVenueRecord.php';
        $categoriesById = array_column($repository->fetch('categories'), null, 'id');
        $data = array_map(static fn(array $place): array =>
            MapsPublicVenueRecord::fromStorage($place, $categoriesById), $data);
    }
    $body = json_encode(
        $data,
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR
    );
    // These catalogs contain public map data only; configuration keeps no-store.
    if (in_array($dataset, ['places', 'categories'], true)) {
        $etag = '"' . hash('sha256', $body) . '"';
        header('Cache-Control: public, max-age=60, must-revalidate');
        header_remove('Pragma');
        header_remove('Expires');
        header('ETag: ' . $etag);
        $validators = explode(',', (string) ($_SERVER['HTTP_IF_NONE_MATCH'] ?? ''));
        foreach ($validators as $validator) {
            $validator = trim($validator);
            if ($validator === '*' || preg_replace('/^W\//', '', $validator) === $etag) {
                http_response_code(304);
                exit;
            }
        }
    }
    echo $body;
} catch (Throwable $error) {
    error_log('data api: ' . $error->getMessage());
    http_response_code(503);
    echo '{"error":"database unavailable"}';
}
