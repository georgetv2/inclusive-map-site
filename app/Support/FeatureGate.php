<?php
declare(strict_types=1);
require_once __DIR__ . '/SiteSettings.php';
function maps_feature_enabled(string $key): bool { return (bool) MapsSiteSettings::get('features.' . $key, true); }
function maps_require_feature(string $key): void {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS' || maps_feature_enabled($key)) return;
    http_response_code(503);
    header('Content-Type: application/json; charset=utf-8');
    header('Retry-After: 3600');
    echo json_encode(['success'=>false,'error'=>'This feature is temporarily disabled'], JSON_UNESCAPED_SLASHES);
    exit;
}
