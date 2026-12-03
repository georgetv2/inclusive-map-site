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
        if ($private && $configs[$key] !== null) {
            $public = imv_image_storage_config();
            if (!empty($config['public_base']) || ($public !== null && (
                ($config['bucket'] ?? null) === ($public['bucket'] ?? null) ||
                ($config['access_key_id'] ?? null) === ($public['access_key_id'] ?? null)
            ))) {
                error_log('Private image storage must have a separate bucket and credentials');
                $configs[$key] = null;
            }
        }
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
        $headers['cache-control'] = $private ? 'private, no-store' : (
            str_starts_with($key, 'uploads/avatars/') ? 'no-store' : 'public, max-age=31536000, immutable'
        );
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

function imv_private_image_name_valid(mixed $name): bool {
    return is_string($name) && preg_match('/\A[a-zA-Z0-9_.-]{1,190}\z/', $name) === 1 && !str_contains($name, '..');
}

function imv_private_image_metadata(string $name, ?array $metadata = null): ?array {
    if (!imv_private_image_name_valid($name)) throw new RuntimeException('Invalid image name.');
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

function imv_owned_avatar_object($url): ?array {
    if (!is_string($url)) return null;
    $prefix = rtrim((string)(imv_image_storage_config()['public_base'] ?? ''), '/');
    $remote = $prefix !== '' && str_starts_with($url, $prefix . '/');
    if ($remote) {
        $url = substr($url, strlen($prefix) + 1);
    } elseif (str_starts_with($url, '/uploads/')) {
        $url = substr($url, 1);
    }
    if (!preg_match('#\Auploads/avatars/avatar_(?:[a-f0-9]{32}|[a-zA-Z0-9_-]{1,128}_[a-f0-9]{16})\.(?:jpg|png|webp)\z#', $url)) {
        return null;
    }
    return ['key'=>$url,'remote'=>$remote];
}

function imv_store_private_image(string $name, string $key, string $body, string $kind, string $owner = ''): string {
    imv_image_storage_request('PUT',$key,$body,true);
    imv_private_image_metadata($name,['key'=>$key,'kind'=>$kind,'owner'=>$owner,'created_at'=>gmdate('c')]);
    return '/private-image.php?file=' . rawurlencode($name);
}

function imv_chat_attachment_url(mixed $url, string $owner): string {
    if (!is_string($url) || $owner === '') return '';
    // Old chat paths are usable once their files have been migrated into private storage.
    $pattern = '#\A(?:(?:https://(?:www\.)?inclusivemap\.app)?/private-image\.php\?file=|(?:https://(?:www\.)?inclusivemap\.app/|/?)uploads/chat/)(chat_[a-zA-Z0-9_.-]{1,160}\.(?:jpg|jpeg|png|webp|gif))\z#';
    if (!preg_match($pattern, $url, $match) || str_contains($match[1], '..')) return '';
    $name = $match[1];
    $metadata = imv_private_image_metadata($name);
    if (($metadata['kind'] ?? '') !== 'chat' || ($metadata['owner'] ?? '') !== $owner) return '';
    return '/private-image.php?file=' . rawurlencode($name);
}

function imv_chat_message_attachment(array $message): array {
    if (!empty($message['image_url'])) {
        $message['image_url'] = imv_chat_attachment_url($message['image_url'], (string)($message['sender_id'] ?? ''));
    }
    return $message;
}

function imv_store_place_request_photo(string $data, string $owner, array &$staged): string {
    require_once __DIR__.'/chat-image-privacy.php';
    if (!preg_match('#\Adata:(image/(?:jpeg|png|webp));base64,#', $data, $match)) {
        throw new InvalidArgumentException('Invalid request photo.');
    }
    $body = base64_decode(substr($data, strlen($match[0])), true);
    if (!$body || strlen($body) > 5 * 1024 * 1024) throw new InvalidArgumentException('Invalid request photo size.');
    $temporary = tmpfile();
    if (!$temporary) throw new RuntimeException('Temporary image file unavailable.');
    try {
        if (fwrite($temporary, $body) !== strlen($body)) throw new RuntimeException('Could not stage request photo.');
        $body = imv_chat_image_without_metadata(stream_get_meta_data($temporary)['uri'], $match[1]);
    } finally {
        fclose($temporary);
    }
    if (!imv_image_storage_config(true)) throw new RuntimeException('Private photo storage unavailable.');
    $extension = ['image/jpeg'=>'jpg', 'image/png'=>'png', 'image/webp'=>'webp'][$match[1]];
    $name = 'request_' . bin2hex(random_bytes(16)) . '.' . $extension;
    $staged[] = $name;
    return imv_store_private_image($name, 'uploads/place-requests/' . $name, $body, 'place-request', $owner);
}

function imv_discard_unsubmitted_place_request_photos(array $names): void {
    foreach ($names as $name) {
        try {
            imv_image_storage_request('DELETE', 'uploads/place-requests/' . $name, '', true);
            $path = dirname(__DIR__) . '/.maps_private_images/' . hash('sha256', $name) . '.json';
            if (is_file($path) && !@unlink($path)) throw new RuntimeException('Private registry cleanup failed.');
        } catch (Throwable $error) { error_log('Unsubmitted place request photo cleanup failed'); }
    }
}

function imv_publish_place_request_photo(?string $url): ?string {
    if (!$url || parse_url($url,PHP_URL_PATH)!=='/private-image.php') return $url;
    parse_str((string)parse_url($url,PHP_URL_QUERY),$query);$name=$query['file']??'';
    $metadata=imv_private_image_metadata((string)$name);
    if(!$metadata||($metadata['kind']??'')!=='place-request')throw new RuntimeException('Request photo is unavailable.');
    return imv_store_public_image($metadata['key'],imv_image_storage_request('GET',$metadata['key'],'',true));
}
