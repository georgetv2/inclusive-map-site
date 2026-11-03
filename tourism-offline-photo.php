<?php
declare(strict_types=1);
// Only existing catalogue photographs can be embedded in a downloaded tour.
header('X-Content-Type-Options: nosniff');
if ($_SERVER['REQUEST_METHOD'] !== 'GET') { http_response_code(405); exit; }
$id=$_GET['id']??'';
if (!is_string($id)||strlen($id)>200) { http_response_code(400); exit; }
require_once __DIR__.'/tourism-support.php';
try {
    $place=null;
    foreach(imv_tourism_catalogue()['places'] as $row)if(($row['id']??'')===$id){$place=$row;break;}
    if(!$place){http_response_code(404);exit;}
    $urls=[];
    if(!empty($place['image']))$urls[]=$place['image'];
    foreach($place['images']??[] as $image)if(!empty($image['url']))$urls[]=$image['url'];
    $allowed=['media-cdn.tripadvisor.com','dynamic-media-cdn.tripadvisor.com','lh3.googleusercontent.com','images.inclusivemap.app'];
    foreach(array_slice(array_unique($urls),0,3) as $url){
        $parts=parse_url($url);
        if(($parts['scheme']??'')!=='https'||!in_array($parts['host']??'',$allowed,true)||isset($parts['user'])||isset($parts['pass'])||isset($parts['port']))continue;
        $bytes='';$ch=curl_init($url);
        curl_setopt_array($ch,[CURLOPT_FOLLOWLOCATION=>false,CURLOPT_CONNECTTIMEOUT=>3,CURLOPT_TIMEOUT=>6,CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,CURLOPT_USERAGENT=>'InclusiveMap/1.0',CURLOPT_WRITEFUNCTION=>static function($handle,$chunk)use(&$bytes){if(strlen($bytes)+strlen($chunk)>4*1024*1024)return 0;$bytes.=$chunk;return strlen($chunk);}]);
        $ok=curl_exec($ch);$status=curl_getinfo($ch,CURLINFO_HTTP_CODE);curl_close($ch);
        if(!$ok||$status!==200||$bytes==='')continue;
        $size=@getimagesizefromstring($bytes);$type=$size['mime']??'';
        if(!$size||!in_array($type,['image/jpeg','image/png','image/webp'],true)||$size[0]*$size[1]>30000000)continue;
        header('Content-Type: '.$type);header('Cache-Control: public, max-age=86400');
        $credit=($parts['host']??'')==='images.inclusivemap.app'?(string)($place['imageSource']??$place['images'][0]['source']??'Inclusive Map'):(($parts['host']??'')==='lh3.googleusercontent.com'?'Google Maps':'Tripadvisor');
        header('X-Tourism-Photo-Source: '.substr(str_replace(["\r","\n"],' ',$credit),0,150));
        echo $bytes;exit;
    }
    http_response_code(502);
}catch(Throwable $error){http_response_code(503);}
