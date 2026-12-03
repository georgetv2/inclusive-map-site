<?php
declare(strict_types=1);
require_once __DIR__.'/tourism-support.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');
function imv_tourism_barriers() {
    try {
        require_once __DIR__.'/app/Database/Connection.php';
        $db=MapsDatabaseConnection::get();
        return ['barriers'=>$db->query("SELECT id,category,severity,latitude,longitude,description,status,updated_at FROM barrier_reports WHERE status IN ('verified','in_progress') ORDER BY updated_at DESC LIMIT 500")->fetchAll(PDO::FETCH_ASSOC),'barriersAvailable'=>true];
    } catch (Throwable $error) { return ['barriers'=>[],'barriersAvailable'=>false]; }
}
try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') { http_response_code(405); echo '{"error":"method"}'; exit; }
    require_once __DIR__.'/security-controls.php';
    maps_security_enforce_json_budget('public-tourism', 60, 1800);
    if (($_GET['mode'] ?? '') === 'sync') { echo json_encode(imv_tourism_sync_open_data()); exit; }
    if (($_GET['mode'] ?? '') === 'barriers') { echo json_encode(array_merge(['ok'=>true],imv_tourism_barriers()),JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit; }
    if (($_GET['mode'] ?? '') === 'open_data') { echo json_encode(imv_tourism_meta('open_data'),JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit; }
    $catalogue = imv_tourism_catalogue();
    foreach ($catalogue['places'] as &$place) {
        $place['passport'] = imv_tourism_profile($place);
        $place['accessibility'] = $place['passport']['status'];
        $place['mainPlaceId'] = $place['passport']['mainPlaceId'];
        $place['legacyOutingId'] = imv_tourism_outing_id($place['id']);
        $place['outingId'] = $place['mainPlaceId'] ?: $place['legacyOutingId'];
        if ($place['mainPlaceId'] && !$place['passport']['mainIsTourism']) unset($place['accessibilityNote'], $place['accessibilityNoteKa']);
    }
    unset($place);
    $venueRows=[];
    try { require_once __DIR__.'/app/Data/MapsStore.php'; $venueRows=MapsStore::read(__DIR__.'/osm_places.json'); }
    catch (Throwable $error) { error_log('Tourism facilities unavailable'); }
    $infrastructure = [];
    foreach ($venueRows as $p) {
        $features = is_array($p['features'] ?? null)?$p['features']:[];
        $food = in_array($p['category'] ?? '', ['cafe','restaurant','bar','fast_food','food','bakery'], true);
        if (($p['category'] ?? '') !== 'parking' && !$food) continue;
        if (!is_numeric($p['lat'] ?? null) || !is_numeric($p['lng'] ?? null)) continue;
        $infrastructure[] = ['id'=>$p['id'],'name'=>$p['titleEN'] ?? '', 'nameKa'=>$p['titleGE'] ?? '', 'lat'=>(float)$p['lat'],'lng'=>(float)$p['lng'],
            'kind'=>($p['category'] ?? '') === 'parking'?'parking':'food','hasToilet'=>in_array('toilet',$features,true),'wheelchair'=>($p['category'] ?? '') === 'parking'||in_array('wheelchair',$features,true),
            'source'=>'Inclusive Map','sourceUrl'=>'','date'=>$p['accessibilityCheckedAt'] ?? ''];
    }
    $open = imv_tourism_meta('open_data');
    $infrastructure = array_merge($infrastructure, $open['infrastructure'] ?? []);
    echo json_encode(array_merge(['ok'=>true,'places'=>$catalogue['places'],'infrastructure'=>$infrastructure,
        'openDataUpdatedAt'=>$open['updatedAt'] ?? null,'attribution'=>'© OpenStreetMap contributors',
        'cityNamesKa'=>imv_tourism_meta('city_names_ka'),'regionsData'=>imv_tourism_meta('regions')],imv_tourism_barriers()),JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
} catch (Throwable $error) {
    error_log('Tourism data: '.$error->getMessage()); http_response_code(503); echo '{"ok":false,"error":"data_unavailable"}';
}
