<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/app/Support/SiteSettings.php';
require_once __DIR__ . '/app/Support/FeatureGate.php';
maps_require_feature('add_place');
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/image-storage.php';
require_once __DIR__ . '/security-controls.php';
require_once __DIR__ . '/turnstile-helper.php';
header("Content-Type: application/json; charset=UTF-8");
header("Cache-Control: no-store");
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

$maxBody = 8 * 1024 * 1024;
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $maxBody) {
    http_response_code(413);
    exit(json_encode(['success' => false, 'error' => 'Request is too large']));
}
$rawInput = file_get_contents("php://input", false, null, 0, $maxBody + 1);
if ($rawInput === false || strlen($rawInput) > $maxBody) {
    http_response_code(413);
    exit(json_encode(['success' => false, 'error' => 'Request is too large']));
}
$input = json_decode($rawInput, true, 16);

if (!is_array($input)) {
    echo json_encode(["success" => false, "error" => "Invalid JSON input"]);
    exit;
}

foreach (['org_name','contact_name','contact_phone','contact_email'] as $field) {
    if (isset($input[$field]) && !is_string($input[$field])) {
        http_response_code(422);
        exit(json_encode(['success'=>false, 'error'=>'Invalid contact fields']));
    }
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

if (strlen($orgName) > 200 || strlen($contactName) > 150 || strlen($contactPhone) > 40 || !filter_var($contactEmail, FILTER_VALIDATE_EMAIL) || count($addresses) > 10) {
    http_response_code(422);
    exit(json_encode(['success' => false, 'error' => 'გადაამოწმეთ საკონტაქტო მონაცემები. / Check your contact details.'], JSON_UNESCAPED_UNICODE));
}
try {
    if (!maps_security_reserve('place-request', [['ip:' . ($_SERVER['REMOTE_ADDR'] ?? ''), 5, 3600], ['total', 100, 86400]])) {
        http_response_code(429); header('Retry-After: 3600');
        exit(json_encode(['success' => false, 'error' => 'ძალიან ბევრი განაცხადია. სცადეთ მოგვიანებით. / Please try again later.'], JSON_UNESCAPED_UNICODE));
    }
} catch (Throwable $error) {
    http_response_code(503);
    exit(json_encode(['success' => false, 'error' => 'Please try again later.']));
}
if (!imv_turnstile_verify($input['turnstile_token'] ?? null, 'place_request')) {
    http_response_code(403);
    exit(json_encode(['success' => false, 'error' => 'გაიარეთ უსაფრთხოების შემოწმება. / Complete the security check.'], JSON_UNESCAPED_UNICODE));
}

try {
    if (!maps_security_reserve('place-request-delivery', [['email:' . strtolower($contactEmail), 3, 86400]])) {
        http_response_code(429); header('Retry-After: 86400');
        exit(json_encode(['success' => false, 'error' => 'სცადეთ მოგვიანებით. / Please try again later.'], JSON_UNESCAPED_UNICODE));
    }
} catch (Throwable $error) {
    http_response_code(503);
    exit(json_encode(['success' => false, 'error' => 'Please try again later.']));
}

// Validate each address item
$validatedAddresses = [];
foreach ($addresses as $addr) {
    if (!is_array($addr)) {
        http_response_code(422);
        exit(json_encode(['success'=>false,'error'=>'Invalid address']));
    }
    foreach (['titleGE','titleEN','addressGE','addressEN','category','photo'] as $field) {
        if (isset($addr[$field]) && !is_string($addr[$field])) {
            http_response_code(422);
            exit(json_encode(['success'=>false,'error'=>'Invalid address fields']));
        }
    }
    $titleGe = trim($addr['titleGE'] ?? '');
    $titleEn = trim($addr['titleEN'] ?? '');
    $addressGe = trim($addr['addressGE'] ?? '');
    $addressEn = trim($addr['addressEN'] ?? '');
    $category = trim($addr['category'] ?? 'cafe');
    $lat = filter_var($addr['lat'] ?? null, FILTER_VALIDATE_FLOAT);
    $lng = filter_var($addr['lng'] ?? null, FILTER_VALIDATE_FLOAT);
    $features = $addr['features'] ?? [];
    $photo = trim($addr['photo'] ?? '');
    if (empty($titleGe) || empty($titleEn) || empty($addressGe) || empty($addressEn) || !$lat || !$lng || abs($lat) > 90 || abs($lng) > 180) {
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
$stagedPhotos = [];
try {
    foreach ($validatedAddresses as &$address) {
        if ($address['photo'] !== null) {
            $address['photo'] = imv_store_place_request_photo($address['photo'], (string)($_SESSION['user_id'] ?? ''), $stagedPhotos);
        }
    }
    unset($address);
    $newRequest = [
        'id' => 'req_' . uniqid(), 'org_name' => $orgName,
        'contact_name' => $contactName, 'contact_phone' => $contactPhone,
        'contact_email' => $contactEmail, 'payment_status' => 'pending',
        'amount' => 0, 'created_by' => 'frontend', 'timestamp' => time(),
        'addresses' => $validatedAddresses
    ];
    MapsStore::edit($requestsFile, static function (array &$requests) use ($newRequest): void {
        array_unshift($requests, $newRequest);
    });
} catch (InvalidArgumentException $error) {
    imv_discard_unsubmitted_place_request_photos($stagedPhotos);
    http_response_code(422);
    exit(json_encode(['success'=>false,'error'=>'ფოტო ვერ აიტვირთა. გამოიყენეთ JPG, PNG ან WebP, მაქსიმუმ 5 MB.'], JSON_UNESCAPED_UNICODE));
} catch (Throwable $error) {
    imv_discard_unsubmitted_place_request_photos($stagedPhotos);
    error_log('Place request could not be stored');
    http_response_code(503);
    exit(json_encode(['success'=>false,'error'=>'განაცხადი დროებით ვერ შეინახა. სცადეთ ხელახლა.'], JSON_UNESCAPED_UNICODE));
}
$subject = 'თქვენი ობიექტის დამატების განაცხადი მიღებულია';
$messageHtml = maps_email_layout('განაცხადი მიღებულია', '<p>მადლობა, რომ ინკლუზიურ რუკას ობიექტის დამატება შესთავაზეთ.</p><p><strong>ორგანიზაცია:</strong> ' . htmlspecialchars($orgName, ENT_QUOTES, 'UTF-8') . '<br><strong>მითითებული ფილიალები:</strong> ' . count($validatedAddresses) . '</p><p>ობიექტის დამატება უფასოა. ჩვენი გუნდი ინფორმაციას გამოქვეყნებამდე გადაამოწმებს. ხელმისაწვდომობის ვერიფიკაცია ცალკე, ნებაყოფლობითი პროცესია.</p><p>თუ დაზუსტება დაგვჭირდება, მითითებულ საკონტაქტო მონაცემებზე დაგიკავშირდებით.</p>');
@send_system_email($contactEmail, $subject, $messageHtml);
echo json_encode(['success' => true, 'request_id' => $newRequest['id']]);
