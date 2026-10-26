<?php
// Tourism details are curated separately; place identities are shared with the main catalogue.
function imv_tourism_meta(string $name): array {
    static $cached = [];
    if (isset($cached[$name])) return $cached[$name];
    require_once __DIR__.'/app/Database/Connection.php';
    $query = MapsDatabaseConnection::get()->prepare('SELECT payload FROM tourism_meta WHERE meta_key=?');
    $query->execute([$name]);
    $raw = $query->fetchColumn();
    if ($raw === false) throw new RuntimeException('Tourism metadata unavailable: '.$name);
    $data = json_decode((string)$raw, true, 512, JSON_THROW_ON_ERROR);
    if (!is_array($data)) throw new RuntimeException('Tourism metadata invalid: '.$name);
    return $cached[$name] = $data;
}
function imv_tourism_catalogue(): array {
    require_once __DIR__.'/app/Database/Connection.php';
    $rows = MapsDatabaseConnection::get()->query('SELECT payload FROM tourism_places WHERE active=1 ORDER BY sort_order,id')->fetchAll(PDO::FETCH_COLUMN);
    $places = [];
    foreach ($rows as $row) $places[] = json_decode((string)$row, true, 512, JSON_THROW_ON_ERROR);
    return ['places'=>$places];
}
function imv_tourism_outing_id($id) {
    return 1800000000 + (int)hexdec(substr(hash('sha256', (string)$id), 0, 7));
}
function imv_tourism_main_links(bool $refresh = false, ?array $catalogue = null): array {
    static $links = null;
    if ($refresh) $links = null;
    if ($catalogue === null && $links !== null) return $links;
    $current = [];
    try {
        require_once __DIR__.'/app/Database/Connection.php';
        $venues = []; $venuesById = []; $googleIds = []; $tourismIds = [];
        foreach (MapsDatabaseConnection::get()->query('SELECT id,payload FROM places WHERE active=1') as $row) {
            $venue = json_decode((string)$row['payload'], true);
            if (!is_array($venue) || !is_numeric($venue['lat'] ?? null) || !is_numeric($venue['lng'] ?? null)) continue;
            $venue['id'] = (int)$row['id'];
            $venues[] = $venue;
            $venuesById[$venue['id']] = $venue;
            if (!empty($venue['googlePlaceId'])) $googleIds[$venue['googlePlaceId']][] = $venue;
            if (($venue['category'] ?? '') === 'tourism' && !empty($venue['tourismId'])) $tourismIds[$venue['tourismId']][] = $venue;
        }
        $normalize = static function ($value): string {
            $value = function_exists('mb_strtolower') ? mb_strtolower((string)$value, 'UTF-8') : strtolower((string)$value);
            return preg_replace('/[^\p{L}\p{N}]+/u', '', $value) ?? '';
        };
        foreach (($catalogue ?? imv_tourism_catalogue()['places']) as $place) {
            $explicitId = (int)($place['mainPlaceId'] ?? 0);
            $explicit = $venuesById[$explicitId] ?? null;
            if ($explicit && ($explicit['category'] ?? '') !== 'tourism') {
                $metres = hypot(((float)$place['lat']-(float)$explicit['lat'])*111000, ((float)$place['lng']-(float)$explicit['lng'])*83000);
                if ($metres <= 250) { $current[$place['id']] = $explicit; continue; }
            }
            $sameTourismId = $tourismIds[$place['id'] ?? ''] ?? [];
            if (count($sameTourismId) === 1) { $current[$place['id']] = $sameTourismId[0]; continue; }
            if (strpos((string)($place['id'] ?? ''), 'google-') === 0) {
                $sameGoogleId = $googleIds[substr($place['id'], 7)] ?? [];
                if (count($sameGoogleId) === 1) { $current[$place['id']] = $sameGoogleId[0]; continue; }
            }
            $names = array_filter(array_unique([$normalize($place['nameKa'] ?? ''), $normalize($place['name'] ?? '')]));
            $matches = [];
            foreach ($venues as $venue) {
                if (($venue['category'] ?? '') === 'tourism') continue;
                $metres = hypot(((float)$place['lat']-(float)$venue['lat'])*111000, ((float)$place['lng']-(float)$venue['lng'])*83000);
                if ($metres > 25) continue;
                foreach ([$venue['titleGE'] ?? '', $venue['titleEN'] ?? ''] as $title) {
                    $title = $normalize($title);
                    if ($title === '' || strlen($title) < 12) continue;
                    foreach ($names as $name) {
                        if ($name !== '' && (strpos($name, $title) !== false || strpos($title, $name) !== false)) { $matches[$venue['id']] = $venue; break 2; }
                    }
                }
            }
            if (count($matches) === 1) $current[$place['id']] = reset($matches);
        }
        $counts = array_count_values(array_column($current, 'id'));
        if ($catalogue !== null && $counts && max($counts) > 1) throw new InvalidArgumentException('ეს ობიექტი ტურიზმის სიაში უკვე არსებობს.');
        foreach ($current as $tourismId => $venue) if ($counts[$venue['id']] > 1) unset($current[$tourismId]);
    } catch (Throwable $error) {
        if ($catalogue !== null) throw $error;
        error_log('Tourism venue links unavailable: '.$error->getMessage());
    }
    if ($catalogue === null) $links = $current;
    return $current;
}
function imv_tourism_profile($place) {
    static $open;
    if ($open === null) $open = imv_tourism_meta('open_data');
    $status = $place['accessibility'] ?? 'unknown';
    $date = $place['accessibilityUpdatedAt'] ?? '';
    $sourceData=$open['places'][$place['id'] ?? ''] ?? null;
    $details=is_array($place['accessProfile'] ?? null)?$place['accessProfile']:[]; $detailSources=[];
    $tags=$sourceData['tags'] ?? [];
    foreach (['ramp'=>'ramp:wheelchair','toilet'=>'toilets:wheelchair','tactile'=>'tactile_paving'] as $field=>$tag) {
        if (!isset($details[$field])||$details[$field]==='unknown') {
            $value=['yes'=>'yes','no'=>'no','limited'=>'partial'][$tags[$tag] ?? ''] ?? null;
            if ($value!==null) { $details[$field]=$value; $detailSources[$field]='OpenStreetMap'; }
        }
    }
    if (!isset($details['surface'])||$details['surface']==='unknown') {
        $value=['asphalt'=>'asphalt','paved'=>'paved','paving_stones'=>'paved','cobblestone'=>'cobblestone','sett'=>'cobblestone','gravel'=>'gravel','fine_gravel'=>'gravel','ground'=>'ground','dirt'=>'ground','earth'=>'ground'][$tags['surface'] ?? ''] ?? null;
        if ($value!==null) { $details['surface']=$value; $detailSources['surface']='OpenStreetMap'; }
    }
    $main = imv_tourism_main_links()[$place['id'] ?? ''] ?? null;
    $mainIsTourism = $main && ($main['category'] ?? '') === 'tourism' && ($main['tourismId'] ?? '') === ($place['id'] ?? '');
    if ($main && !$mainIsTourism) {
        $features = is_array($main['features'] ?? null) ? $main['features'] : [];
        $google = is_array($main['googleAccessibility'] ?? null) ? $main['googleAccessibility'] : [];
        $status = in_array('wheelchair', $features, true) ? 'accessible' : (($google['entrance'] ?? null) === false ? 'not_accessible' : 'unknown');
        foreach (['ramp'=>'entrance','toilet'=>'restroom','parking'=>'parking'] as $field=>$googleField) {
            $feature = $field === 'ramp' ? 'wheelchair' : $field;
            $details[$field] = in_array($feature, $features, true) ? 'yes' : (($google[$googleField] ?? null) === false ? 'no' : 'unknown');
            $detailSources[$field] = 'Inclusive Map';
        }
        $date = $main['accessibilityCheckedAt'] ?? '';
    }
    return ['status'=>$status, 'source'=>$main && !$mainIsTourism ? ($main['accessibilitySource'] ?? 'Inclusive Map') : ($place['accessibilitySource'] ?? ''), 'date'=>$date,
        'details'=>$details, 'detailSources'=>$detailSources, 'openData'=>$sourceData,
        'mainPlaceId'=>$main['id'] ?? null,
        'mainIsTourism'=>(bool)$mainIsTourism,
        'sourceConflict'=>(!$main||$mainIsTourism)&&$status==='accessible'&&in_array($tags['wheelchair'] ?? '',['no','limited'],true)];
}
function imv_tourism_outing_places() {
    $data = imv_tourism_catalogue();
    $cities = imv_tourism_meta('city_names_ka');
    $rows = []; $seen = [];
    foreach ($data['places'] as $place) {
        $id = imv_tourism_outing_id($place['id']);
        if (isset($seen[$id])) throw new RuntimeException('Tourism identifier collision');
        $seen[$id] = true;
        $profile = imv_tourism_profile($place);
        $features = $profile['status'] === 'accessible' ? ['wheelchair'] : [];
        foreach (['toilet','parking'] as $field) if (($profile['details'][$field] ?? '') === 'yes') $features[] = $field;
        $rows[] = ['id'=>$id,'tourism_id'=>$place['id'],'main_place_id'=>$profile['mainPlaceId'],'titleGE'=>$place['nameKa'] ?: $place['name'],'titleEN'=>$place['name'],
            'category'=>'tourism','city'=>$place['city'],'addressGE'=>$cities[$place['city']] ?? $place['city'],'addressEN'=>$place['city'],
            'features'=>$features,'verified'=>false,'venuePhotoUrl'=>$place['image'] ?? '', 'lat'=>$place['lat'],'lng'=>$place['lng'],'companionEnabled'=>true];
    }
    return $rows;
}

function imv_tourism_sync_places(array $catalogue): array {
    require_once __DIR__.'/app/Database/Connection.php';
    $db = MapsDatabaseConnection::get();
    $lock = $db->prepare('SELECT GET_LOCK(?,10)');
    $lock->execute(['ih_store_places']);
    if (!$lock->fetchColumn()) throw new RuntimeException('Places are busy');
    try {
        $links = imv_tourism_main_links(true, $catalogue);
        $cities = imv_tourism_meta('city_names_ka');
        $existing = $db->prepare('SELECT category,payload FROM places WHERE id=? FOR UPDATE');
        $upsert = $db->prepare('INSERT INTO places(id,category,lat,lng,verified,payload,active) VALUES(?,?,?,?,?,?,1) ON DUPLICATE KEY UPDATE category=VALUES(category),lat=VALUES(lat),lng=VALUES(lng),verified=VALUES(verified),payload=VALUES(payload),active=1');
        $deactivate = $db->prepare('UPDATE places SET active=0 WHERE id=? AND category=?');
        $catalogueUpsert = $db->prepare('INSERT INTO tourism_places(id,payload,sort_order,active) VALUES(?,?,?,1) ON DUPLICATE KEY UPDATE payload=VALUES(payload),sort_order=VALUES(sort_order),active=1');
        $known = []; $created = 0; $updated = 0; $retired = 0;
        $db->beginTransaction();
        foreach ($catalogue as $place) {
            if (!is_array($place) || empty($place['id']) || !is_numeric($place['lat'] ?? null) || !is_numeric($place['lng'] ?? null)) throw new RuntimeException('Invalid tourism place');
            $tourismId = (string)$place['id']; $known[$tourismId] = true;
            $main = $links[$tourismId] ?? null;
            if ($main && ($main['category'] ?? '') !== 'tourism') continue;
            $id = imv_tourism_outing_id($tourismId);
            $existing->execute([(string)$id]); $stored = $existing->fetch(PDO::FETCH_ASSOC);
            $previous = $stored ? json_decode((string)$stored['payload'], true) : [];
            if ($stored && (($stored['category'] ?? '') !== 'tourism' || ($previous['tourismId'] ?? '') !== $tourismId)) throw new RuntimeException('Tourism identifier collision');
            $profile = imv_tourism_profile($place);
            $features = $profile['status'] === 'accessible' ? ['wheelchair'] : [];
            foreach (['toilet','parking'] as $feature) if (($profile['details'][$feature] ?? '') === 'yes') $features[] = $feature;
            $payload = array_replace(is_array($previous) ? $previous : [], [
                'id'=>$id, 'tourismId'=>$tourismId, 'titleGE'=>$place['nameKa'] ?: $place['name'], 'titleEN'=>$place['name'],
                'category'=>'tourism', 'city'=>$place['city'] ?? '', 'addressGE'=>$cities[$place['city'] ?? ''] ?? ($place['city'] ?? ''), 'addressEN'=>$place['city'] ?? '',
                'lat'=>(float)$place['lat'], 'lng'=>(float)$place['lng'], 'features'=>$features, 'verified'=>false,
                'venuePhotoUrl'=>$place['image'] ?? '', 'accessibilitySource'=>$place['accessibilitySource'] ?? '',
                'accessibilityCheckedAt'=>$place['accessibilityUpdatedAt'] ?? '', 'tourismAccessibilityStatus'=>$profile['status']
            ]);
            $upsert->execute([(string)$id,'tourism',$payload['lat'],$payload['lng'],0,json_encode($payload,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR)]);
            if ($stored) $updated++; else $created++;
        }
        foreach ($db->query("SELECT id,payload FROM places WHERE category='tourism' AND active=1") as $row) {
            $payload = json_decode((string)$row['payload'], true);
            if (!is_array($payload) || empty($payload['tourismId']) || isset($known[$payload['tourismId']])) continue;
            $deactivate->execute([(string)$row['id'],'tourism']); $retired += $deactivate->rowCount();
        }
        $db->exec('UPDATE tourism_places SET active=0 WHERE active=1');
        foreach ($catalogue as $index => $place) {
            $catalogueUpsert->execute([(string)$place['id'],json_encode($place,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR),(int)$index]);
        }
        $db->commit();
        return ['created'=>$created,'updated'=>$updated,'retired'=>$retired];
    } catch (Throwable $error) {
        if ($db->inTransaction()) $db->rollBack();
        throw $error;
    } finally {
        $release = $db->prepare('SELECT RELEASE_LOCK(?)'); $release->execute(['ih_store_places']);
    }
}

function imv_tourism_refresh_open_data() {
    $query = '[out:json][timeout:20];area["ISO3166-1"="GE"]["boundary"="administrative"]->.ge;nwr(area.ge)["wheelchair"];out meta center;';
    $elements = null;
    foreach (['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter'] as $endpoint) {
        $ch = curl_init($endpoint);
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER=>true,CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>http_build_query(['data'=>$query]),
            CURLOPT_CONNECTTIMEOUT=>4,CURLOPT_TIMEOUT=>25,CURLOPT_USERAGENT=>'InclusiveMap-tourism/1.0 (+https://inclusivemap.app)',CURLOPT_HTTPHEADER=>['Content-Type: application/x-www-form-urlencoded']]);
        $raw = curl_exec($ch); $status = curl_getinfo($ch,CURLINFO_HTTP_CODE); curl_close($ch);
        $result = is_string($raw)?json_decode($raw,true):null;
        if ($status === 200 && !empty($result['elements']) && empty($result['remark'])) { $elements=$result['elements']; break; }
    }
    if ($elements === null) throw new RuntimeException('OpenStreetMap-ის სერვისი დროებით ვერ პასუხობს. არსებული ჩანაწერები შენარჩუნებულია.');
    $normal = static function($text) { return preg_replace('/[^\p{L}\p{N}]/u','',mb_strtolower((string)$text,'UTF-8')); };
    $distance = static function($a,$b) { $r=M_PI/180; $h=sin(($b['lat']-$a['lat'])*$r/2)**2+cos($a['lat']*$r)*cos($b['lat']*$r)*sin(($b['lng']-$a['lng'])*$r/2)**2; return 12742000*asin(min(1,sqrt($h))); };
    $records = []; $infrastructure = [];
    foreach ($elements as $e) {
        $lat=$e['lat']??$e['center']['lat']??null; $lng=$e['lon']??$e['center']['lon']??null;
        if (!is_numeric($lat)||!is_numeric($lng)||empty($e['tags'])) continue;
        $tags=$e['tags']; $link='https://www.openstreetmap.org/'.$e['type'].'/'.$e['id'];
        $record=['lat'=>(float)$lat,'lng'=>(float)$lng,'tags'=>$tags,'source'=>'OpenStreetMap','sourceUrl'=>$link,'date'=>$e['timestamp']??'']; $records[]=$record;
        $disabled=($tags['parking_space']??'')==='disabled'||(is_numeric($tags['capacity:disabled']??null)&&(int)$tags['capacity:disabled']>0);
        $kind=($tags['amenity']??'')==='toilets'?'toilet':($disabled?'parking':((($tags['highway']??'')==='bus_stop'||($tags['public_transport']??'')==='platform')?'stop':''));
        if ($kind!==''&&in_array($tags['wheelchair']??'',['yes','designated'],true)) $infrastructure[]=array_merge(array_intersect_key($record,array_flip(['lat','lng','source','sourceUrl','date'])),['id'=>'osm-'.$e['type'].'-'.$e['id'],'kind'=>$kind,'wheelchair'=>true,'name'=>$tags['name:en']??$tags['name']??'','nameKa'=>$tags['name:ka']??$tags['name']??'']);
    }
    $places=[]; $fields=array_flip(['wheelchair','wheelchair:description','wheelchair:description:en','wheelchair:description:ka','surface','smoothness','incline','tactile_paving','lit','entrance','ramp:wheelchair','toilets:wheelchair','opening_hours']);
    foreach (imv_tourism_catalogue()['places'] as $place) {
        $names=array_filter([$normal($place['name']??''),$normal($place['nameKa']??'')]); $best=null; $bestDistance=200;
        foreach ($records as $record) {
            $d=$distance($place,$record); if ($d>=$bestDistance) continue;
            $match=false;
            foreach (['name','name:en','name:ka'] as $field) {
                $n=$normal($record['tags'][$field]??''); if (mb_strlen($n)<5) continue;
                foreach ($names as $pn) if ($pn===$n||(min(mb_strlen($n),mb_strlen($pn))>12&&(strpos($pn,$n)!==false||strpos($n,$pn)!==false))) $match=true;
            }
            if ($match) { $best=$record; $bestDistance=$d; }
        }
        if ($best) $places[$place['id']]=['source'=>'OpenStreetMap','sourceUrl'=>$best['sourceUrl'],'date'=>$best['date'],'tags'=>array_intersect_key($best['tags'],$fields)];
    }
    $data=['updatedAt'=>gmdate('c'),'status'=>'ready','attribution'=>'© OpenStreetMap contributors','license'=>'ODbL','licenseUrl'=>'https://www.openstreetmap.org/copyright','places'=>(object)$places,'infrastructure'=>$infrastructure];
    $json=json_encode($data,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
    $query=MapsDatabaseConnection::get()->prepare('INSERT INTO tourism_meta(meta_key,payload) VALUES(?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload)');
    $query->execute(['open_data',$json]);
    return ['places'=>count($places),'infrastructure'=>count($infrastructure)];
}

function imv_tourism_sync_open_data() {
    $cached=imv_tourism_meta('open_data');
    if (!empty($cached['updatedAt']) && strtotime($cached['updatedAt']) > time()-604800) return ['ok'=>true,'refreshed'=>false];
    // One background attempt per six hours, shared by all visitors. No personal data is stored.
    $lock=fopen(sys_get_temp_dir().'/imv-tourism-sync-'.hash('sha256',__DIR__),'c+');
    if (!$lock) return ['ok'=>true,'refreshed'=>false];
    if (!flock($lock,LOCK_EX|LOCK_NB)) { fclose($lock); return ['ok'=>true,'refreshed'=>false]; }
    try {
        $last=(int)stream_get_contents($lock);
        if ($last>time()-21600) return ['ok'=>true,'refreshed'=>false];
        rewind($lock);ftruncate($lock,0);fwrite($lock,(string)time());fflush($lock);
        try { $stats=imv_tourism_refresh_open_data(); return ['ok'=>true,'refreshed'=>true,'stats'=>$stats]; }
        catch (Throwable $error) { return ['ok'=>true,'refreshed'=>false,'sourceAvailable'=>false]; }
    } finally { flock($lock,LOCK_UN);fclose($lock); }
}
