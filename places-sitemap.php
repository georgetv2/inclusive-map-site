<?php
declare(strict_types=1);
require_once __DIR__ . '/app/Database/Connection.php';
require_once __DIR__ . '/app/Support/PlacePermalinks.php';

header('Content-Type: application/xml; charset=utf-8');
try {
    $rows = MapsDatabaseConnection::get()->query('SELECT payload FROM places WHERE active = 1 ORDER BY id');
} catch (Throwable $error) {
    error_log('Places sitemap lookup failed');
    http_response_code(503);
    exit;
}
echo '<?xml version="1.0" encoding="UTF-8"?>', "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', "\n";
$brandPaths = [];
$emit = static function (string $path): void {
    echo '  <url><loc>https://inclusivemap.app', htmlspecialchars($path, ENT_XML1 | ENT_QUOTES, 'UTF-8'), '</loc></url>', "\n";
};
while ($payload = $rows->fetchColumn()) {
    $place = json_decode((string)$payload, true);
    if (!is_array($place) || !MapsPlacePermalinks::indexable($place)) continue;
    $brand = MapsPlacePermalinks::brand($place);
    foreach ([false,true] as $english) {
        $emit(MapsPlacePermalinks::path($place, $english));
        if ($brand) $brandPaths[MapsPlacePermalinks::brandPath($brand, $english)] = true;
    }
}
foreach (array_keys($brandPaths) as $path) $emit($path);
echo '</urlset>', "\n";
