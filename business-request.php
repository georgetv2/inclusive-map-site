<?php
require_once __DIR__ . '/app/Data/MapsStore.php';
require_once __DIR__ . '/app/Support/SiteSettings.php';
require_once __DIR__ . '/place-photo-storage.php';
require_once __DIR__ . '/mail_helper.php';
require_once __DIR__ . '/session_helper.php';
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
function business_error($message, $status = 400) { http_response_code($status); echo json_encode(['success' => false, 'error' => $message], JSON_UNESCAPED_UNICODE); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') business_error('Method not allowed.', 405);
$origin = parse_url($_SERVER['HTTP_ORIGIN'] ?? '', PHP_URL_HOST);
$host = explode(':', (string)($_SERVER['HTTP_HOST'] ?? ''))[0];
if (!$origin || !hash_equals(strtolower($host), strtolower($origin))) business_error('Forbidden.', 403);
if (!empty($_POST['website'])) business_error('Invalid request.');
if (empty($_POST) && (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) business_error('ფაილების საერთო ზომა სერვერის ლიმიტს აღემატება.', 413);
$kind = (string)($_POST['kind'] ?? '');
if (!in_array($kind, ['add', 'edit', 'review'], true)) business_error('არასწორი განაცხადის ტიპი.');
$name = trim((string)($_POST['venue'] ?? ''));
$address = trim((string)($_POST['address'] ?? ''));
$contact = trim((string)($_POST['contact'] ?? ''));
$email = trim((string)($_POST['email'] ?? ''));
$phone = trim((string)($_POST['phone'] ?? ''));
$details = trim((string)($_POST['details'] ?? ''));
$googleLink = trim((string)($_POST['google_maps_link'] ?? ''));
if ($name === '' || $address === '' || $contact === '' || $phone === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($name) > 200 || strlen($address) > 300 || strlen($contact) > 150 || strlen($phone) > 40 || strlen($details) > 2000 || strlen($googleLink) > 1000) business_error('გთხოვთ სწორად შეავსოთ სავალდებულო ველები.');
if ($googleLink !== '' && (!filter_var($googleLink, FILTER_VALIDATE_URL) || !in_array(strtolower((string)parse_url($googleLink, PHP_URL_SCHEME)), ['http', 'https'], true))) business_error('Google Maps ბმული არასწორია.');
if (isset($_SESSION['business_request_at']) && time() - $_SESSION['business_request_at'] < 60) business_error('გთხოვთ სცადოთ ცოტა მოგვიანებით.', 429);
$allowedFeatures = ['wheelchair', 'ramp', 'seating', 'toilet', 'parking'];
$features = $_POST['features'] ?? [];
if (!is_array($features)) business_error('ადაპტაციის ტიპები არასწორია.');
$features = array_values(array_unique(array_map('strval', $features)));
if (!$features || array_diff($features, $allowedFeatures)) business_error('მონიშნეთ მინიმუმ ერთი სწორი ადაპტაციის ტიპი.');
$placeId = (int)($_POST['place_id'] ?? 0);
$originalPlace = null;
$existingPhoto = '';
if ($kind !== 'add') {
    if ($placeId <= 0) business_error('აირჩიეთ ობიექტი ჩამონათვალიდან.');
    foreach (MapsStore::read('osm_places.json') as $place) if ((int)($place['id'] ?? 0) === $placeId) { $originalPlace = $place; break; }
    if (!$originalPlace) business_error('არჩეული ობიექტი ვერ მოიძებნა.', 404);
    foreach (place_photo_records() as $photo) if (is_array($photo) && (int)($photo['place_id'] ?? 0) === $placeId && ($photo['status'] ?? '') === 'approved' && ($photo['category'] ?? '') === 'place') { $existingPhoto = (string)(place_photo_public_record($photo)['thumb'] ?? ''); break; }
}
$fileNames = ['venue_photo'];
foreach ($allowedFeatures as $feature) $fileNames[] = 'evidence_' . $feature;
$uploads = [];
foreach ($fileNames as $field) {
    $batch = $_FILES[$field] ?? null;
    if (!$batch) continue;
    $files = [];
    if (is_array($batch['name'] ?? null)) {
        if (count($batch['name']) > 3) business_error('თითო ველში მაქსიმუმ 3 ფოტო აირჩიეთ.');
        foreach ($batch['name'] as $i => $name) { $file = []; foreach (['name','tmp_name','size','error','type'] as $key) $file[$key] = $batch[$key][$i] ?? null; $files[] = $file; }
    } else $files[] = $batch;
    $slot = 0;
    foreach ($files as $file) {
    if (!$file || ($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) continue;
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name'] ?? '') || (int)$file['size'] > 5 * 1024 * 1024) business_error('ფოტოს ატვირთვა ვერ მოხერხდა ან ზომა 5 MB-ს აღემატება.');
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    if (!isset($extensions[$mime])) business_error('დაშვებულია მხოლოდ JPG, PNG და WebP ფოტოები.');
    if (strpos($field, 'evidence_') === 0 && !in_array(substr($field, 9), $features, true)) business_error('მტკიცებულების ფოტო უნდა შეესაბამებოდეს მონიშნულ ადაპტაციას.');
    $key = $field . ($slot ? '_' . chr(97 + $slot) : ''); $slot++;
    $uploads[$key] = ['file' => $file, 'extension' => $extensions[$mime]];
    }
}
if ($kind === 'add' && !isset($uploads['venue_photo'])) business_error('ატვირთეთ ობიექტის მთავარი ფოტო.');
if ($kind === 'add') foreach ($features as $feature) if (!isset($uploads['evidence_' . $feature])) business_error('თითოეული მონიშნული ადაპტაციისთვის ატვირთეთ ფოტო.');
if ($kind === 'edit') foreach (array_diff($features, (array)($originalPlace['features'] ?? [])) as $feature) if (!isset($uploads['evidence_' . $feature])) business_error('ახლად დამატებული ადაპტაციისთვის ატვირთეთ ფოტო.');
$id = 'biz_' . bin2hex(random_bytes(12));
$directory = dirname(__DIR__) . '/business-request-uploads';
if ($uploads && !is_dir($directory) && !mkdir($directory, 0750, true)) business_error('ფოტოების შენახვა ვერ მოხერხდა.', 500);
$attachments = [];
$savedPaths = [];
foreach ($uploads as $field => $upload) {
    $filename = $id . '_' . $field . '.' . $upload['extension'];
    $path = $directory . '/' . $filename;
    if (!move_uploaded_file($upload['file']['tmp_name'], $path)) { foreach ($savedPaths as $saved) @unlink($saved); business_error('ფოტოების შენახვა ვერ მოხერხდა.', 500); }
    @chmod($path, 0640);
    $savedPaths[] = $path;
    $attachments[$field] = ['filename' => $filename, 'original_name' => substr(basename((string)$upload['file']['name']), 0, 180)];
    if (imv_image_storage_config(true)) {
        try {
            imv_image_storage_request('PUT', 'business/' . $filename, (string)file_get_contents($path), true);
            $attachments[$field]['storage'] = 'r2-private';
            @unlink($path);
        } catch (Throwable $error) {
            foreach ($savedPaths as $saved) @unlink($saved);
            business_error('ფოტოების შენახვა დროებით ვერ მოხერხდა. სცადეთ ხელახლა.', 503);
        }
    }
}
$request = [
    'id' => $id, 'request_kind' => $kind, 'place_id' => $kind === 'add' ? null : $placeId,
    'org_name' => $name, 'contact_name' => $contact, 'contact_email' => $email, 'contact_phone' => $phone,
    'request_address' => $address, 'request_details' => $details, 'google_maps_link' => $googleLink,
    'requested_features' => $features, 'original_features' => $originalPlace['features'] ?? [],
    'original_name' => $originalPlace['titleGE'] ?? '', 'original_address' => $originalPlace['addressGE'] ?? '',
    'existing_photo' => $existingPhoto, 'attachments' => $attachments, 'addresses' => [], 'amount' => 0,
    'invoice_code' => '', 'payment_status' => 'pending', 'created_by' => 'business_page', 'timestamp' => time()
];
try { MapsStore::edit('place_requests.json', function (&$requests) use ($request) { array_unshift($requests, $request); }); }
catch (Throwable $error) { foreach ($savedPaths as $saved) @unlink($saved); error_log('Business request: ' . $error->getMessage()); business_error('განაცხადი ვერ შეინახა. სცადეთ ხელახლა.', 500); }
$_SESSION['business_request_at'] = time();
$recipient = (string)MapsSiteSettings::get('contact.email', 'info@inclusivehub.ge');
$labels = ['add' => 'ახალი ობიექტის დამატება', 'edit' => 'დამატებული ობიექტის რედაქტირება', 'review' => 'ვერიფიკაციის მოთხოვნა'];
$body = '<h2>' . $labels[$kind] . '</h2><p>ობიექტი: ' . htmlspecialchars($name, ENT_QUOTES, 'UTF-8') . '</p><p>მისამართი: ' . htmlspecialchars($address, ENT_QUOTES, 'UTF-8') . '</p><p>საკონტაქტო: ' . htmlspecialchars($contact . ' / ' . $email . ' / ' . $phone, ENT_QUOTES, 'UTF-8') . '</p><p>ადაპტაცია: ' . htmlspecialchars(implode(', ', $features), ENT_QUOTES, 'UTF-8') . '</p><p>' . nl2br(htmlspecialchars($details, ENT_QUOTES, 'UTF-8')) . '</p><p>განაცხადი და ფოტოები იხილეთ ადმინისტრატორის პანელში.</p>';
@send_system_email($recipient, 'Business request: ' . $labels[$kind], $body);
echo json_encode(['success' => true], JSON_UNESCAPED_UNICODE);
