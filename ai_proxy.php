<?php
header('Content-Type: application/json; charset=utf-8');header('X-Content-Type-Options: nosniff');header('Cache-Control: no-store');
if($_SERVER['REQUEST_METHOD']!=='POST'){http_response_code(405);echo '{"error":"method"}';exit;}
if(!empty($_SERVER['HTTP_ORIGIN'])&&parse_url($_SERVER['HTTP_ORIGIN'],PHP_URL_HOST)!==explode(':',$_SERVER['HTTP_HOST']??'')[0]){http_response_code(403);echo '{"error":"origin"}';exit;}
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 6 * 1024 * 1024) { http_response_code(413); echo '{"error":"payload_size"}'; exit; }
$raw=file_get_contents('php://input');
$input=json_decode($raw,true);
if(strlen($raw)>6*1024*1024||!is_array($input)){http_response_code(400);echo '{"error":"payload"}';exit;}
require_once __DIR__.'/ai-request-policy.php';
try { $payload = imv_ai_payload($input); }
catch(Throwable $error) {http_response_code(422);echo '{"error":"invalid_payload"}';exit;}
$configPath=dirname(__DIR__).'/.maps_ai.php';
if(!is_file($configPath)){http_response_code(503);echo '{"error":"AI configuration unavailable"}';exit;}
$c=require $configPath;if(!is_array($c)||empty($c['gemini_key'])){http_response_code(503);echo '{"error":"AI configuration unavailable"}';exit;}
require_once __DIR__.'/ai-rate-limit.php';
require_once __DIR__.'/security-controls.php';
try {
    $ip=(string)($_SERVER['REMOTE_ADDR']??'unknown');
    $daily=max(1,min(1000,(int)($c['daily_requests']??300)));
    if(!maps_security_reserve('ai-budget',[['ip:'.$ip,12,60],['ip-day:'.$ip,120,86400],['total-minute',120,60],['total-day',$daily,86400]])){
        http_response_code(429);header('Retry-After: 3600');echo '{"error":"daily_or_request_limit"}';exit;
    }
} catch(Throwable $error){http_response_code(503);echo '{"error":"quota_unavailable"}';exit;}
try{if(!imv_ai_take_slot((string)($_SERVER['REMOTE_ADDR']??'unknown'),time())){http_response_code(429);header('Retry-After: 60');echo '{"error":"rate_limit"}';exit;}}catch(Throwable $e){error_log('AI quota: '.$e->getMessage());http_response_code(503);echo '{"error":"AI temporarily unavailable"}';exit;}
$instructionsPath = match ($input['task'] ?? '') {
    'assistant' => 'managed_ai.instructions',
    'scanner' => 'managed_ai.scanner_instructions',
    default => null,
};
if ($instructionsPath !== null) {
    require_once __DIR__ . '/app/Support/SiteSettings.php';
    try {
        $instructions = MapsSiteSettings::get($instructionsPath, '');
        if (is_string($instructions) && $instructions !== '' && strlen($instructions) <= 64000) {
            $payload['systemInstruction']['parts'] ??= [];
            array_unshift($payload['systemInstruction']['parts'], ['text' => $instructions]);
        }
    } catch (Throwable $error) {
        error_log('AI instructions unavailable');
        http_response_code(503);
        echo '{"error":"AI temporarily unavailable"}';
        exit;
    }
}
$raw = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
$url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $raw,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'x-goog-api-key: ' . $c['gemini_key']],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT => 10,
    CURLOPT_TIMEOUT => 45,
]);
$out = curl_exec($ch);
$status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
curl_close($ch);
[$responseStatus, $responseBody] = imv_ai_public_response($status, $out);
http_response_code($responseStatus);
echo json_encode($responseBody, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
