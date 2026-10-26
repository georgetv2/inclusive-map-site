<?php
declare(strict_types=1);
require_once __DIR__ . '/app/Database/Connection.php';

header('Content-Type: application/xml; charset=utf-8');
require_once __DIR__ . '/app/Support/SiteSettings.php';
if (!MapsSiteSettings::get('features.projects', true)) { header('Cache-Control: no-store'); echo '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>'; exit; }
try {
    $projects = MapsDatabaseConnection::get()->query('SELECT id, title FROM community_projects ORDER BY created_at DESC')->fetchAll();
} catch (Throwable $error) {
    error_log('Project sitemap lookup failed: ' . $error->getMessage());
    http_response_code(503);
    exit;
}

echo '<?xml version="1.0" encoding="UTF-8"?>', "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', "\n";
foreach ($projects as $project) {
    $id = (string)$project['id'];
    if (!preg_match('/^[a-f0-9]{24}$/', $id)) continue;
    $slug = mb_strtolower((string)$project['title'], 'UTF-8');
    $slug = trim((string)preg_replace('/[^\p{L}\p{N}]+/u', '-', $slug), '-');
    $slug = mb_substr($slug ?: 'project', 0, 80, 'UTF-8');
    $url = 'https://inclusivemap.app/projects/' . rawurlencode($slug) . '-' . $id;
    echo '  <url><loc>', htmlspecialchars($url, ENT_XML1 | ENT_QUOTES, 'UTF-8'), '</loc></url>', "\n";
}
echo '</urlset>', "\n";
