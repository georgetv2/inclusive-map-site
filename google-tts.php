<?php
declare(strict_types=1);
require_once __DIR__ . '/session_helper.php';
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Content-Type: application/json; charset=utf-8');
function imv_tts_reply(array $value, int $status = 200): void {
    http_response_code($status);
    echo json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
if (empty($_SESSION['google_tts_csrf'])) $_SESSION['google_tts_csrf'] = bin2hex(random_bytes(24));
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') imv_tts_reply(['csrf' => $_SESSION['google_tts_csrf']]);
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') imv_tts_reply(['error' => 'method'], 405);
$origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
$host = explode(':', (string)($_SERVER['HTTP_HOST'] ?? ''))[0];
if ($origin === '' || parse_url($origin, PHP_URL_HOST) !== $host) imv_tts_reply(['error' => 'origin'], 403);
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 32768) imv_tts_reply(['error' => 'payload'], 413);
$input = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($input) || !is_string($input['csrf'] ?? null) || !hash_equals($_SESSION['google_tts_csrf'], $input['csrf'])) imv_tts_reply(['error' => 'csrf'], 403);
if (!is_string($input['text'] ?? null)) imv_tts_reply(['error' => 'text'], 400);
$text = trim($input['text']);
if ($text === '' || !preg_match('//u', $text) || preg_match_all('/./us', $text) > 2500 || strlen($text) > 12000) imv_tts_reply(['error' => 'text'], 400);
$configPath = dirname(__DIR__) . '/.inclusive_map_google_tts.php';
$config = is_file($configPath) ? require $configPath : [];
$key = is_array($config) ? (string)($config['api_key'] ?? '') : '';
if ($key === '') $key = (string)(getenv('GOOGLE_TTS_API_KEY') ?: '');
if ($key === '') imv_tts_reply(['error' => 'unavailable'], 503);

// Bound usage by IP and globally; never keep source text in the quota file.
$dir = sys_get_temp_dir() . '/imv-google-tts-' . substr(hash('sha256', __DIR__), 0, 16);
if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) imv_tts_reply(['error' => 'unavailable'], 503);
$file = @fopen($dir . '/quota.json', 'c+');
if (!$file || !flock($file, LOCK_EX)) imv_tts_reply(['error' => 'unavailable'], 503);
$quota = json_decode((string)stream_get_contents($file), true);
$day = gmdate('Y-m-d'); $minute = (int)floor(time() / 60);
if (!is_array($quota) || ($quota['day'] ?? '') !== $day) $quota = ['day' => $day, 'total' => 0, 'ips' => []];
$ip = hash('sha256', (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
$entry = $quota['ips'][$ip] ?? ['minute' => $minute, 'count' => 0, 'day_count' => 0];
if (($entry['minute'] ?? 0) !== $minute) { $entry['minute'] = $minute; $entry['count'] = 0; }
if ((int)$entry['count'] >= 10 || (int)($entry['day_count'] ?? 0) >= 100 || (int)$quota['total'] >= 500) {
    flock($file, LOCK_UN); fclose($file); imv_tts_reply(['error' => 'rate_limit'], 429);
}
$entry['count']++; $entry['day_count']++; $quota['ips'][$ip] = $entry; $quota['total']++;
rewind($file); ftruncate($file, 0); fwrite($file, json_encode($quota)); fflush($file); flock($file, LOCK_UN); fclose($file);
session_write_close();

$url = 'https://texttospeech.googleapis.com/v1/text:synthesize?key=' . rawurlencode($key);
$body = json_encode(['input' => ['text' => $text], 'voice' => ['languageCode' => 'ka-GE', 'name' => 'ka-GE-Wavenet-A'], 'audioConfig' => ['audioEncoding' => 'MP3']], JSON_UNESCAPED_UNICODE);
$ch = curl_init($url);
curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $body, CURLOPT_HTTPHEADER => ['Content-Type: application/json'], CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_TIMEOUT => 30]);
$result = curl_exec($ch); $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
$result = is_string($result) && $status >= 200 && $status < 300 ? json_decode($result, true) : null;
if (!is_array($result) || !is_string($result['audioContent'] ?? null) || base64_decode($result['audioContent'], true) === false) imv_tts_reply(['error' => 'unavailable'], 502);
imv_tts_reply(['audioContent' => $result['audioContent']]);
