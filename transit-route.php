<?php
// Read-only adapter for the same public passenger-information service used by TTC's web planner.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function imv_transit_cache(string $name, int $ttl, callable $load) {
    $id = hash('sha256', $name);
    $slot = str_starts_with($name, 'plan:') ? 'plan-' . substr($id, 0, 2) : $id;
    $file = sys_get_temp_dir().'/imv-transit-'.hash('sha256', __DIR__).'-'.$slot.'.json';
    if (is_file($file) && filemtime($file) > time()-$ttl) {
        $value = json_decode((string)file_get_contents($file), true);
        if (($value['id'] ?? '') === $id && is_array($value['body'] ?? null)) return $value['body'];
    }
    $value = $load();
    if (is_array($value)) { file_put_contents($file, json_encode(['id'=>$id, 'body'=>$value]), LOCK_EX); @chmod($file, 0600); }
    return $value;
}
function imv_transit_get(string $path, string $key = ''): string {
    $ch = curl_init('https://transit.ttc.com.ge'.$path);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER=>true, CURLOPT_CONNECTTIMEOUT=>5, CURLOPT_TIMEOUT=>15,
        CURLOPT_HTTPHEADER=>$key ? ['Accept: application/json','X-api-key: '.$key] : ['Accept: text/html']]);
    $body = curl_exec($ch); $status = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    if ($status !== 200 || !is_string($body)) throw new RuntimeException('upstream_unavailable');
    return $body;
}
try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') { http_response_code(405); throw new InvalidArgumentException('method_not_allowed'); }
    $points = [];
    foreach (['from','to'] as $name) {
        $raw = $_GET[$name] ?? '';
        if (!is_string($raw) || !preg_match('/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/D', $raw, $m)) throw new InvalidArgumentException('invalid_coordinates');
        $lat=(float)$m[1]; $lng=(float)$m[2];
        if ($lat<41.5 || $lat>42 || $lng<44.5 || $lng>45.2) throw new InvalidArgumentException('outside_tbilisi');
        $points[$name] = $lat.','.$lng;
    }
    require_once __DIR__ . '/security-controls.php';
    if (($quota = maps_security_public_budget('transit-route', 20, 180))) {
        http_response_code($quota);
        echo json_encode(['success'=>false,'error'=>$quota === 429 ? 'rate_limited' : 'transit_unavailable']);
        exit;
    }
    $locale = ($_GET['lang'] ?? '') === 'en' ? 'en' : 'ka';
    $walking = ($_GET['mobility'] ?? '') === 'walking';
    $metro = $walking && ($_GET['metro'] ?? '') === '1';
    $config = imv_transit_cache('public-config', 3600, static function() {
        $html=imv_transit_get('/');
        if (!preg_match('/"PIS_GATEWAY_KEY"\s*:\s*"([^"\s]+)"/', $html, $m)) throw new RuntimeException('upstream_unavailable');
        return ['key'=>$m[1]];
    });
    $key = $config['key'];
    $routes = imv_transit_cache('bus-routes', 21600, static function() use ($key) {
        $data=json_decode(imv_transit_get('/pis-gateway/api/v3/routes?modes=BUS&locale=en', $key), true);
        if (!is_array($data) || empty($data[0]['id'])) throw new RuntimeException('upstream_unavailable');
        return $data;
    });
    $banned=[]; $buses=[]; $minibuses=[];
    foreach ($routes as $route) {
        if (stripos($route['id'], 'minibus') !== false) { $banned[]=$route['id']; $minibuses[(string)$route['shortName']]=true; }
        else $buses[(string)$route['shortName']]=true;
    }
    $params=['fromPlace'=>$points['from'],'toPlace'=>$points['to'],'departMode'=>'leaveNow',
        'modes'=>$metro?'WALK,BUS,SUBWAY':'WALK,BUS','optimize'=>'QUICK','locale'=>$locale,'bannedRouteIds'=>implode(',', $banned)];
    $query=http_build_query($params);
    $plan=imv_transit_cache('plan:'.$query, 30, static function() use ($query,$key) {
        $data=json_decode(imv_transit_get('/pis-gateway/api/v2/plan?'.$query, $key), true);
        if (!is_array($data) || !isset($data['itineraries'])) throw new RuntimeException('upstream_unavailable');
        return $data;
    });
    // Defence in depth: never label TTC's shared BUS category as accessible without excluding minibuses.
    $items=[];
    foreach ($plan['itineraries'] as $itinerary) {
        $valid=true; $hasTransit=false;
        foreach ($itinerary['legs'] ?? [] as $leg) {
            $mode=$leg['mode'] ?? '';
            if ($mode==='BUS') {
                $number=(string)($leg['route']['shortName'] ?? '');
                if (!isset($buses[$number]) || isset($minibuses[$number])) $valid=false;
                $hasTransit=true;
            } elseif ($mode==='SUBWAY' && $metro) $hasTransit=true;
            elseif ($mode!=='WALK') $valid=false;
        }
        if ($valid && $hasTransit) $items[]=$itinerary;
    }
    echo json_encode(['success'=>true,'itineraries'=>array_slice($items,0,3),'source'=>'TTC','checked_at'=>gmdate('c')], JSON_UNESCAPED_UNICODE);
} catch (InvalidArgumentException $e) {
    if (http_response_code()!==405) http_response_code(400);
    echo json_encode(['success'=>false,'error'=>$e->getMessage()]);
} catch (Throwable $e) {
    http_response_code(503); echo json_encode(['success'=>false,'error'=>'transit_unavailable']);
}
