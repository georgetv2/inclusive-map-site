<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function imv_terrain_reply(array $body,int $status=200): void {
    http_response_code($status);echo json_encode($body,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);exit;
}
$configFile=dirname(__DIR__).'/.inclusive_map_routing.php';
$config=is_file($configFile)?require $configFile:[];
$key=(string)($config['ors_api_key']??getenv('OPENROUTESERVICE_API_KEY')?:'');
if($_SERVER['REQUEST_METHOD']==='GET')imv_terrain_reply(['configured'=>$key!=='']);
if($_SERVER['REQUEST_METHOD']!=='POST')imv_terrain_reply(['error'=>'method'],405);
// The browser only calls this same-origin endpoint. The provider key never leaves the server.
if(!empty($_SERVER['HTTP_ORIGIN'])&&parse_url($_SERVER['HTTP_ORIGIN'],PHP_URL_HOST)!==($_SERVER['HTTP_HOST']??''))imv_terrain_reply(['error'=>'origin'],403);
if((int)($_SERVER['CONTENT_LENGTH']??0)>6000)imv_terrain_reply(['error'=>'invalid_request'],400);
$input=json_decode(file_get_contents('php://input'),true);
if(!is_array($input))imv_terrain_reply(['error'=>'invalid_request'],400);
$points=$input['coordinates']??null;
if(!is_array($points)||count($points)<2||count($points)>4)imv_terrain_reply(['error'=>'invalid_coordinates'],400);
foreach($points as $point) {
    if(!is_array($point)||count($point)!==2||!is_numeric($point[0])||!is_numeric($point[1])||!is_finite((float)$point[0])||!is_finite((float)$point[1])||$point[0]<39||$point[0]>48||$point[1]<40||$point[1]>45)imv_terrain_reply(['error'=>'outside_coverage'],400);
}
$limit=$input['limit']??6;
if(!in_array($limit,[3,6,10,15],true))imv_terrain_reply(['error'=>'invalid_limit'],400);
$mobility=($input['mobility']??'')==='driving'?'driving-car':((($input['mobility']??'')==='walking')?'foot-walking':'wheelchair');
$avoid=$input['avoid']??[];
if(!is_array($avoid)||count($avoid)>12)imv_terrain_reply(['error'=>'invalid_avoidance'],400);
$polygons=[];
foreach($avoid as $centre) {
    if(!is_array($centre)||count($centre)!==2||!is_numeric($centre[0])||!is_numeric($centre[1])||$centre[0]<39||$centre[0]>48||$centre[1]<40||$centre[1]>45)imv_terrain_reply(['error'=>'invalid_avoidance'],400);
    $x=(float)$centre[0];$y=(float)$centre[1];$dx=12/(111320*cos(deg2rad($y)));$dy=12/111320;
    $polygons[]=[[[$x-$dx,$y-$dy],[$x+$dx,$y-$dy],[$x+$dx,$y+$dy],[$x-$dx,$y+$dy],[$x-$dx,$y-$dy]]];
}
if($key==='')imv_terrain_reply(['error'=>'not_configured'],503);
$requestId=hash('sha256',json_encode([$points,$limit,$mobility,$avoid]));
// Bounded 256-slot cache outside the document root, keyed by full request within each slot.
$cache=sys_get_temp_dir().'/imv-terrain-'.hash('sha256',__DIR__).'-'.substr($requestId,0,2).'.json';
if(is_file($cache)&&filemtime($cache)>time()-1800) {
    $saved=json_decode((string)file_get_contents($cache),true);
    if(($saved['id']??'')===$requestId&&isset($saved['body']))imv_terrain_reply($saved['body']);
}
// Guard the upstream quota against repeated uncached anonymous requests.
$rateFile=sys_get_temp_dir().'/imv-terrain-rate-'.hash('sha256',__DIR__.($_SERVER['REMOTE_ADDR']??'local'));
$handle=fopen($rateFile,'c+');
if($handle&&flock($handle,LOCK_EX)) {
    $rate=json_decode((string)stream_get_contents($handle),true)?:['start'=>time(),'count'=>0];
    if($rate['start']<time()-60)$rate=['start'=>time(),'count'=>0];
    if($rate['count']>=8){flock($handle,LOCK_UN);fclose($handle);imv_terrain_reply(['error'=>'rate_limited'],429);}
    $rate['count']++;rewind($handle);ftruncate($handle,0);fwrite($handle,json_encode($rate));flock($handle,LOCK_UN);fclose($handle);@chmod($rateFile,0600);
}
function imv_ors_route(string $key,string $profile,array $body): array {
    $ch=curl_init('https://api.openrouteservice.org/v2/directions/'.$profile.'/geojson');
    curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_POST=>true,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>25,
        CURLOPT_HTTPHEADER=>['Authorization: '.$key,'Content-Type: application/json','Accept: application/geo+json'],CURLOPT_POSTFIELDS=>json_encode($body)]);
    $raw=curl_exec($ch);$status=curl_getinfo($ch,CURLINFO_HTTP_CODE);curl_close($ch);
    $data=is_string($raw)?json_decode($raw,true):null;
    if($status===429)throw new RuntimeException('quota_exceeded');
    if($status===401||$status===403)throw new RuntimeException('provider_access');
    if($status!==200||empty($data['features'][0]['geometry']['coordinates'])) {
        if(in_array($data['error']['code']??0,[2009,2010],true))return ['route'=>null,'reason'=>'no_route'];
        throw new RuntimeException('provider_unavailable');
    }
    return ['route'=>$data['features'][0],'reason'=>null];
}
try {
    $base=['coordinates'=>array_map(static function($p){return [(float)$p[0],(float)$p[1]];},$points),'elevation'=>true,'instructions'=>true,'language'=>'en','preference'=>'shortest'];
    if($mobility==='driving-car'){
        $base['preference']='recommended';$base['options']=['avoid_features'=>['ferries']];
        if($polygons)$base['options']['avoid_polygons']=['type'=>'MultiPolygon','coordinates'=>$polygons];
        $transfer=imv_ors_route($key,$mobility,$base);
        $body=['success'=>true,'shortest'=>$transfer['route'],'gentle'=>null,'limit'=>$limit,'provider'=>'openrouteservice','estimated'=>true,'transfer'=>true];
        file_put_contents($cache,json_encode(['id'=>$requestId,'body'=>$body]),LOCK_EX);@chmod($cache,0600);
        imv_terrain_reply($body);
    }
    if($mobility==='wheelchair')$base['options']=['avoid_features'=>['steps','ferries'],'profile_params'=>['restrictions'=>['maximum_incline'=>15]]];
    $shortest=$avoid?['route'=>null]:imv_ors_route($key,$mobility,$base);
    $gentle=$base;$gentle['preference']='recommended';
    $gentle['options']=['avoid_features'=>['steps','ferries'],'profile_params'=>['restrictions'=>['maximum_incline'=>$limit]]];
    if($polygons)$gentle['options']['avoid_polygons']=['type'=>'MultiPolygon','coordinates'=>$polygons];
    $gentler=imv_ors_route($key,'wheelchair',$gentle);
    $body=['success'=>true,'shortest'=>$shortest['route'],'gentle'=>$gentler['route'],'gentle_reason'=>$gentler['reason'],'limit'=>$limit,'provider'=>'openrouteservice','estimated'=>true];
    file_put_contents($cache,json_encode(['id'=>$requestId,'body'=>$body]),LOCK_EX);@chmod($cache,0600);
    imv_terrain_reply($body);
} catch(Throwable $error) {
    $allowed=['quota_exceeded','provider_access','provider_unavailable'];
    imv_terrain_reply(['error'=>in_array($error->getMessage(),$allowed,true)?$error->getMessage():'provider_unavailable'],503);
}
