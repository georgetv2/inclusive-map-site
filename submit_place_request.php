<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/manager/db_bridge.php';
require_once __DIR__ . '/app/Support/SiteSettings.php';
require_once __DIR__ . '/app/Support/FeatureGate.php';
maps_require_feature('add_place');
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/image-storage.php';
header("Content-Type: application/json; charset=UTF-8");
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

require_once __DIR__ . '/mail_helper.php';

$rawInput = file_get_contents("php://input");
$input = json_decode($rawInput, true);

if (!$input) {
    echo json_encode(["success" => false, "error" => "Invalid JSON input"]);
    exit;
}

$orgName = trim($input['org_name'] ?? '');
$contactName = trim($input['contact_name'] ?? '');
$contactPhone = trim($input['contact_phone'] ?? '');
$contactEmail = trim($input['contact_email'] ?? '');
$addresses = $input['addresses'] ?? [];

if (empty($orgName) || empty($contactName) || empty($contactPhone) || empty($contactEmail)) {
    echo json_encode(["success" => false, "error" => "ყველა საკონტაქტო ველი სავალდებულოა (All contact fields are required)"]);
    exit;
}

if (empty($addresses) || !is_array($addresses)) {
    echo json_encode(["success" => false, "error" => "გთხოვთ დაამატოთ მინიმუმ ერთი მისამართი (Please add at least one address)"]);
    exit;
}

// Validate each address item
$validatedAddresses = [];
foreach ($addresses as $addr) {
    $titleGe = trim($addr['titleGE'] ?? '');
    $titleEn = trim($addr['titleEN'] ?? '');
    $addressGe = trim($addr['addressGE'] ?? '');
    $addressEn = trim($addr['addressEN'] ?? '');
    $category = trim($addr['category'] ?? 'cafe');
    $lat = floatval($addr['lat'] ?? 0);
    $lng = floatval($addr['lng'] ?? 0);
    $features = $addr['features'] ?? [];
    $photo = trim($addr['photo'] ?? '');
    try { $photo = imv_store_place_request_photo($photo, (string)($_SESSION['user_id'] ?? '')); }
    catch (Throwable $error) { http_response_code(422); echo json_encode(['success'=>false,'error'=>'ფოტო ვერ აიტვირთა. გამოიყენეთ JPG, PNG ან WebP, მაქსიმუმ 5 MB.'],JSON_UNESCAPED_UNICODE); exit; }

    if (empty($titleGe) || empty($titleEn) || empty($addressGe) || empty($addressEn) || $lat === 0.0 || $lng === 0.0) {
        echo json_encode(["success" => false, "error" => "მისამართის ყველა ველი სავალდებულოა კოორდინატების ჩათვლით."]);
        exit;
    }

    $validatedAddresses[] = [
        "titleGE" => $titleGe,
        "titleEN" => $titleEn,
        "addressGE" => $addressGe,
        "addressEN" => $addressEn,
        "category" => $category,
        "lat" => $lat,
        "lng" => $lng,
        "features" => is_array($features) ? $features : [],
        "photo" => $photo ?: null
    ];
}

$requestsFile = __DIR__ . '/place_requests.json';
$requests = [];
if (MapsStore::supports($requestsFile)) {
    $requests = json_decode(maps_read($requestsFile), true) ?? [];
}
$newRequest = [
    'id' => 'req_' . uniqid(), 'org_name' => $orgName,
    'contact_name' => $contactName, 'contact_phone' => $contactPhone,
    'contact_email' => $contactEmail, 'payment_status' => 'pending',
    'amount' => 0, 'created_by' => 'frontend', 'timestamp' => time(),
    'addresses' => $validatedAddresses
];
array_unshift($requests, $newRequest);
if (!manager_save_json($requestsFile, $requests)) {
    echo json_encode(['success' => false, 'error' => 'მონაცემების შენახვა ვერ მოხერხდა სერვერზე.']);
    exit;
}
$subject = 'თქვენი ობიექტის დამატების განაცხადი მიღებულია';
$messageHtml = maps_email_layout('განაცხადი მიღებულია', '<p>მადლობა, რომ ინკლუზიურ რუკას ობიექტის დამატება შესთავაზეთ.</p><p><strong>ორგანიზაცია:</strong> ' . htmlspecialchars($orgName, ENT_QUOTES, 'UTF-8') . '<br><strong>მითითებული ფილიალები:</strong> ' . count($validatedAddresses) . '</p><p>ობიექტის დამატება უფასოა. ჩვენი გუნდი ინფორმაციას გამოქვეყნებამდე გადაამოწმებს. ხელმისაწვდომობის ვერიფიკაცია ცალკე, ნებაყოფლობითი პროცესია.</p><p>თუ დაზუსტება დაგვჭირდება, მითითებულ საკონტაქტო მონაცემებზე დაგიკავშირდებით.</p>');
@send_system_email($contactEmail, $subject, $messageHtml);
echo json_encode(['success' => true, 'request_id' => $newRequest['id']]);
