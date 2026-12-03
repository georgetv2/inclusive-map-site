<?php
declare(strict_types=1);
require dirname(__DIR__) . '/_bootstrap.php';
api_require_method('GET');

// The business form uses a public venue catalogue, not the managed record.
$fields = array_fill_keys(['id', 'titleGE', 'titleEN', 'addressGE', 'addressEN', 'features', 'googleMapsLink'], true);
$data = [];
foreach (MapsStore::read('osm_places.json') as $place) {
    $public = array_intersect_key($place, $fields);
    $public['googleMapsLink'] = maps_security_google_maps_link($public['googleMapsLink'] ?? '') ?? '';
    $data[] = $public;
}
api_response(['ok' => true, 'count' => count($data), 'data' => $data]);
