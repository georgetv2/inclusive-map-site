<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/manager/db_bridge.php';
require_once __DIR__ . '/app/Support/FeatureGate.php';
require_once __DIR__ . '/image-storage.php';
maps_require_feature('scanner');
header("Content-Type: application/json");
header("Access-Control-Allow-Headers: Content-Type");
if ($_SERVER['REQUEST_METHOD'] === 'POST' && !empty($_SERVER['HTTP_ORIGIN'])) {
    $originHost = parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST);
    $requestHost = explode(':', (string)($_SERVER['HTTP_HOST'] ?? ''))[0];
    if (!is_string($originHost) || !hash_equals(strtolower($requestHost), strtolower($originHost))) {
        http_response_code(403);
        echo json_encode(['error' => 'Forbidden origin']);
        exit;
    }
}
header("Access-Control-Allow-Methods: POST, OPTIONS");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(["success" => false, "error" => "Method not allowed"]);
    exit;
}

// Read raw POST body
$rawInput = file_get_contents("php://input");
$input = json_decode($rawInput, true);

if (!$input) {
    echo json_encode(["success" => false, "error" => "Invalid JSON input"]);
    exit;
}

$photoBase64 = $input['photo'] ?? '';
$aiTitle = $input['ai_title'] ?? '';
$aiCategory = $input['ai_category'] ?? '';
$aiStatus = $input['ai_status'] ?? '';
$aiAnalysis = $input['ai_analysis'] ?? '';
$aiFeatures = $input['ai_features'] ?? [];
$userAddress = $input['user_address'] ?? '';
$userComment = $input['user_comment'] ?? '';
$lat = floatval($input['lat'] ?? 0);
$lng = floatval($input['lng'] ?? 0);

if (empty($photoBase64)) {
    echo json_encode(["success" => false, "error" => "Photo data is required"]);
    exit;
}

// Create uploads directory if not exists
$uploadsDir = __DIR__ . '/uploads';
if (!file_exists($uploadsDir)) {
    mkdir($uploadsDir, 0755, true);
}

// Decode and save photo
$photoData = base64_decode(preg_replace('#^data:image/\w+;base64,#i', '', $photoBase64));
$filename = 'scan_' . time() . '_' . rand(1000, 9999) . '.jpg';
$photoPath = $uploadsDir . '/' . $filename;

$scanPhotoUrl = 'uploads/' . $filename;
if (imv_image_storage_config(true)) {
    try { $scanPhotoUrl = imv_store_private_image($filename, 'uploads/scans/' . $filename, (string)$photoData, 'scan', (string)($_SESSION['user_id'] ?? '')); }
    catch (Throwable $error) { http_response_code(503); echo json_encode(['success'=>false,'error'=>'Photo storage unavailable']); exit; }
} elseif (!file_put_contents($photoPath, $photoData, LOCK_EX)) {
    echo json_encode(["success" => false, "error" => "Failed to save photo file"]);
    exit;
}

// Load and append to scans database
$scansFile = __DIR__ . '/ai_scans.json';
$scans = [];
if (MapsStore::supports($scansFile)) {
    $scans = json_decode(maps_read($scansFile), true) ?? [];
}

$newScan = [
    "id" => uniqid(),
    "timestamp" => time(),
    "photo" => $scanPhotoUrl,
    "ai_title" => $aiTitle,
    "ai_category" => $aiCategory,
    "ai_status" => $aiStatus,
    "ai_analysis" => $aiAnalysis,
    "ai_features" => $aiFeatures,
    "user_address" => $userAddress,
    "user_comment" => $userComment,
    "lat" => $lat,
    "lng" => $lng
];

array_unshift($scans, $newScan); // Add to beginning of array

if (!manager_save_json($scansFile, $scans)) {
    echo json_encode(["success" => false, "error" => "Failed to update scans registry"]);
    exit;
}

echo json_encode(["success" => true, "id" => $newScan['id']]);
