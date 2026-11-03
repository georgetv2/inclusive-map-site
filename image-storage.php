<?php
declare(strict_types=1);

function imv_image_storage_config(bool $private = false): ?array {
    static $loaded = [], $configs = [];
    $key = $private ? 'private' : 'public';
    if (!isset($loaded[$key])) {
        $loaded[$key] = true;
        $file = dirname(__DIR__) . ($private ? '/.maps_private_photo_r2.php' : '/.maps_photo_r2.php');
        $config = is_file($file) ? require $file : null;
        $configs[$key] = is_array($config) && !empty($config['enabled']) ? $config : null;
    }
    return $configs[$key];
}

function imv_image_storage_path(array $config, string $key): string {
    if (!preg_match('#^(uploads|pending|business)/[a-zA-Z0-9_./-]+$#', $key) || strpos($key, '..') !== false || strlen($key) > 300) throw new RuntimeException('Invalid image storage key.');
    return '/' . rawurlencode($config['bucket']) . '/' . implode('/', array_map('rawurlencode', explode('/', $key)));
}

function imv_image_storage_signing_key(array $config, string $day): string {
    $key = 'AWS4' . $config['secret_access_key'];
    foreach ([$day, 'auto', 's3', 'aws4_request'] as $part) $key = hash_hmac('sha256', $part, $key, true);
    return $key;
}

function imv_image_storage_request(string $method, string $key, string $body = '', bool $private = false): string {
    $config = imv_image_storage_config($private);
    if (!$config || !in_array($method, ['PUT','GET','DELETE','HEAD'], true) || !function_exists('curl_init')) throw new RuntimeException('Image storage unavailable.');
    $host = parse_url($config['endpoint'], PHP_URL_HOST);
    $path = imv_image_storage_path($config, $key);
    $date = gmdate('Ymd\THis\Z'); $day = substr($date, 0, 8); $scope = $day . '/auto/s3/aws4_request'; $hash = hash('sha256', $body);
    $headers = ['host'=>$host, 'x-amz-content-sha256'=>$hash, 'x-amz-date'=>$date];
    if ($method === 'PUT') {
        $mime = (new finfo(FILEINFO_MIME_TYPE))->buffer($body);
        if (!in_array($mime, ['image/jpeg','image/png','image/webp','image/gif'], true) || strlen($body) > 15 * 1024 * 1024) throw new RuntimeException('Invalid image data.');
        $headers['content-type'] = $mime;
        $headers['cache-control'] = $private ? 'private, no-store' : 'public, max-age=31536000, immutable';
        $headers['x-amz-meta-sha256'] = $hash;
    }
    ksort($headers); $canonicalHeaders = ''; foreach ($headers as $name=>$value) $canonicalHeaders .= $name . ':' . $value . "\n";
    $signed = implode(';', array_keys($headers));
    $canonical = implode("\n", [$method, $path, '', $canonicalHeaders, $signed, $hash]);
    $signature = hash_hmac('sha256', "AWS4-HMAC-SHA256\n$date\n$scope\n" . hash('sha256', $canonical), imv_image_storage_signing_key($config, $day));
    $headers['authorization'] = 'AWS4-HMAC-SHA256 Credential=' . $config['access_key_id'] . '/' . $scope . ', SignedHeaders=' . $signed . ', Signature=' . $signature;
    $lines = []; foreach ($headers as $name=>$value) $lines[] = $name . ': ' . $value;
    $etag = ''; $curl = curl_init(rtrim($config['endpoint'], '/') . $path);
    curl_setopt_array($curl, [CURLOPT_CUSTOMREQUEST=>$method, CURLOPT_HTTPHEADER=>$lines, CURLOPT_RETURNTRANSFER=>true, CURLOPT_CONNECTTIMEOUT=>10, CURLOPT_TIMEOUT=>45, CURLOPT_HEADERFUNCTION=>static function ($curl, string $line) use (&$etag): int { if (stripos($line,'etag:')===0) $etag=trim(substr($line,5)," \t\r\n\""); return strlen($line); }]);
    if ($method === 'PUT') curl_setopt($curl, CURLOPT_POSTFIELDS, $body);
    if ($method === 'HEAD') curl_setopt($curl, CURLOPT_NOBODY, true);
    $response = curl_exec($curl); $status = (int)curl_getinfo($curl, CURLINFO_HTTP_CODE); $transportError = curl_error($curl); curl_close($curl);
    if ($response === false || $status < 200 || $status >= 300 || ($method === 'PUT' && !hash_equals(md5($body), $etag))) {
        error_log('Image storage transfer: HTTP ' . $status . ($transportError !== '' ? ' ' . $transportError : ''));
        throw new RuntimeException('Image storage transfer could not be verified.');
    }
    return $response;
}

function imv_image_storage_private_url(string $key, string $method = 'GET'): string {
    if (!in_array($method, ['GET','HEAD'], true)) throw new RuntimeException('Invalid image request method.');
    $config = imv_image_storage_config(true); if (!$config) throw new RuntimeException('Private image storage unavailable.');
    $path = imv_image_storage_path($config, $key); $host = parse_url($config['endpoint'], PHP_URL_HOST);
    $date = gmdate('Ymd\THis\Z'); $day = substr($date,0,8); $scope = $day . '/auto/s3/aws4_request';
    $query = ['X-Amz-Algorithm'=>'AWS4-HMAC-SHA256','X-Amz-Credential'=>$config['access_key_id'].'/'.$scope,'X-Amz-Date'=>$date,'X-Amz-Expires'=>'60','X-Amz-SignedHeaders'=>'host','response-cache-control'=>'private, no-store'];
    ksort($query); $qs = http_build_query($query, '', '&', PHP_QUERY_RFC3986);
    $canonical = "$method\n$path\n$qs\nhost:$host\n\nhost\nUNSIGNED-PAYLOAD";
    $signature = hash_hmac('sha256', "AWS4-HMAC-SHA256\n$date\n$scope\n" . hash('sha256',$canonical), imv_image_storage_signing_key($config,$day));
    return rtrim($config['endpoint'],'/') . $path . '?' . $qs . '&X-Amz-Signature=' . $signature;
}

function imv_private_image_metadata(string $name, ?array $metadata = null): ?array {
    if (!preg_match('/^[a-zA-Z0-9_.-]{1,190}$/', $name) || strpos($name,'..')!==false) throw new RuntimeException('Invalid image name.');
    $dir = dirname(__DIR__) . '/.maps_private_images'; $path = $dir . '/' . hash('sha256',$name) . '.json';
    if ($metadata !== null) {
        if (!is_dir($dir) && !mkdir($dir,0750,true) && !is_dir($dir)) throw new RuntimeException('Private image registry unavailable.');
        $json = json_encode($metadata,JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
        if (file_put_contents($path,$json,LOCK_EX) === false) throw new RuntimeException('Private image registry could not be saved.');
        return $metadata;
    }
    if (!is_file($path)) return null;
    $handle=fopen($path,'rb');if(!$handle)throw new RuntimeException('Private image registry unavailable.');
    try{flock($handle,LOCK_SH);return json_decode(stream_get_contents($handle),true,512,JSON_THROW_ON_ERROR);}finally{flock($handle,LOCK_UN);fclose($handle);}
}

function imv_store_public_image(string $key, string $body): string {
    imv_image_storage_request('PUT',$key,$body);
    return rtrim(imv_image_storage_config()['public_base'],'/') . '/' . $key;
}

function imv_store_private_image(string $name, string $key, string $body, string $kind, string $owner = ''): string {
    imv_image_storage_request('PUT',$key,$body,true);
    imv_private_image_metadata($name,['key'=>$key,'kind'=>$kind,'owner'=>$owner,'created_at'=>gmdate('c')]);
    return '/private-image.php?file=' . rawurlencode($name);
}

function imv_private_image_name(string $url): string {
    $host=parse_url($url,PHP_URL_HOST);if($host && !in_array(strtolower($host),['inclusivemap.app','www.inclusivemap.app'],true))return '';
    $path=(string)parse_url($url,PHP_URL_PATH);
    if (strpos($path,'..')===false && preg_match('#^/?uploads/chat/(chat_[A-Za-z0-9_.-]{1,160}\.(jpg|jpeg|png|gif|webp))$#',$path,$match)) {
        $metadata=imv_private_image_metadata($match[1]);
        return ($metadata['kind']??'')==='chat'?$match[1]:'';
    }
    if ($path!=='/private-image.php') return '';
    parse_str((string)parse_url($url,PHP_URL_QUERY),$query);$name=$query['file']??'';
    if(!is_string($name)||strpos($name,'..')!==false||!preg_match('/^chat_[A-Za-z0-9_.-]{1,160}\.(jpg|jpeg|png|gif|webp)$/',$name))return '';
    $metadata=imv_private_image_metadata($name);return ($metadata['kind']??'')==='chat'?$name:'';
}

function imv_store_place_request_photo(string $data, string $owner): string {
    if (!imv_image_storage_config(true) || strpos($data, 'data:image/') !== 0) return $data;
    if (!preg_match('#^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$#', $data, $match)) throw new RuntimeException('Invalid request photo.');
    $body=base64_decode($match[2],true);
    if($body===false||strlen($body)>5*1024*1024||!@getimagesizefromstring($body))throw new RuntimeException('Invalid request photo.');
    $extension=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'][(new finfo(FILEINFO_MIME_TYPE))->buffer($body)]??null;
    if(!$extension)throw new RuntimeException('Invalid request photo.');
    $name='request_'.bin2hex(random_bytes(16)).'.'.$extension;
    return imv_store_private_image($name,'uploads/place-requests/'.$name,$body,'place-request',$owner);
}

function imv_publish_place_request_photo(?string $url): ?string {
    if (!$url || parse_url($url,PHP_URL_PATH)!=='/private-image.php') return $url;
    parse_str((string)parse_url($url,PHP_URL_QUERY),$query);$name=$query['file']??'';
    $metadata=imv_private_image_metadata((string)$name);
    if(!$metadata||($metadata['kind']??'')!=='place-request')throw new RuntimeException('Request photo is unavailable.');
    return imv_store_public_image($metadata['key'],imv_image_storage_request('GET',$metadata['key'],'',true));
}
