<?php
require_once __DIR__ . '/app/Data/MapsStore.php';
require_once __DIR__ . '/app/Support/SiteSettings.php';
require_once __DIR__ . '/place-photo-storage.php';
require_once __DIR__ . '/chat-image-privacy.php';
require_once __DIR__ . '/mail_helper.php';
require_once __DIR__ . '/session_helper.php';
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function business_error($message, $status = 400) { http_response_code($status); echo json_encode(['success' => false, 'error' => $message], JSON_UNESCAPED_UNICODE); exit; }
function business_text(string $key, int $maxBytes): string {
    $value = $_POST[$key] ?? '';
    if (!is_string($value)) business_error('ველის ფორმატი არასწორია.');
    $value = trim($value);
    if (strlen($value) > $maxBytes || !mb_check_encoding($value, 'UTF-8')) business_error('ველის ფორმატი ან სიგრძე არასწორია.');
    return $value;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { header('Allow: POST'); business_error('Method not allowed.', 405); }
$origin = parse_url($_SERVER['HTTP_ORIGIN'] ?? '', PHP_URL_HOST);
$host = explode(':', (string)($_SERVER['HTTP_HOST'] ?? ''))[0];
if (!$origin || !hash_equals(strtolower($host), strtolower($origin))) business_error('Forbidden.', 403);
if (!empty($_POST['website'])) business_error('Invalid request.');
if (empty($_POST) && (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) business_error('ფაილების საერთო ზომა სერვერის ლიმიტს აღემატება.', 413);
$kind = business_text('kind', 12);
if (!in_array($kind, ['add', 'edit', 'review'], true)) business_error('არასწორი განაცხადის ტიპი.');
$name = business_text('venue', 200);
$address = business_text('address', 300);
$contact = business_text('contact', 150);
$email = business_text('email', 254);
$phone = business_text('phone', 40);
$details = business_text('details', 2000);
$googleLink = maps_security_google_maps_link($_POST['google_maps_link'] ?? '');
if ($googleLink === null) business_error('Google Maps ბმული არასწორია.');
if ($name === '' || $address === '' || $contact === '' || $phone === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) business_error('გთხოვთ სწორად შეავსოთ სავალდებულო ველები.');
$allowedFeatures = ['wheelchair', 'ramp', 'seating', 'toilet', 'parking'];
$features = $_POST['features'] ?? [];
if (!is_array($features) || !$features || count($features) > count($allowedFeatures)) business_error('ადაპტაციის ტიპები არასწორია.');
foreach ($features as $feature) if (!in_array($feature, $allowedFeatures, true)) business_error('მონიშნეთ მინიმუმ ერთი სწორი ადაპტაციის ტიპი.');
$features = array_values(array_unique($features));
$placeId = null;
if ($kind !== 'add') {
    $placeId = filter_var(business_text('place_id', 20), FILTER_VALIDATE_INT, ['options'=>['min_range'=>1]]);
    if ($placeId === false) business_error('აირჩიეთ ობიექტი ჩამონათვალიდან.');
}
require_once __DIR__ . '/security-controls.php';
try {
    if (!maps_security_reserve('business-request', [['ip:' . ($_SERVER['REMOTE_ADDR'] ?? ''), 5, 3600], ['email:' . strtolower($email), 3, 86400], ['total', 100, 86400]])) {
        header('Retry-After: 3600');
        business_error('გთხოვთ სცადოთ მოგვიანებით. / Please try again later.', 429);
    }
} catch (Throwable $error) { business_error('Please try again later.', 503); }
if (isset($_SESSION['business_request_at']) && time() - $_SESSION['business_request_at'] < 60) business_error('გთხოვთ სცადოთ ცოტა მოგვიანებით.', 429);
$originalPlace = null;
$existingPhoto = '';
if ($kind !== 'add') {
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
        $temporary = $file['tmp_name'] ?? null;
        $size = $file['size'] ?? null;
        if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_string($file['name'] ?? null)
            || !is_string($temporary) || !is_uploaded_file($temporary) || !is_int($size) || $size < 1 || $size > 5 * 1024 * 1024) business_error('ფოტოს ატვირთვა ვერ მოხერხდა ან ზომა 5 MB-ს აღემატება.');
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
$privateR2 = imv_image_storage_config(true) !== null;
$attachments = [];
$saved = [];
$cleanup = static function () use (&$saved, $privateR2, $directory): void {
    foreach ($saved as $filename) {
        try {
            if ($privateR2) {
                imv_image_storage_request('DELETE', 'business/' . $filename, '', true);
            } elseif (is_file($directory . '/' . $filename) && !@unlink($directory . '/' . $filename)) {
                throw new RuntimeException('Could not remove unpublished attachment');
            }
        } catch (Throwable $error) { error_log('Business request attachment cleanup failed'); }
    }
};
try {
    if ($uploads && !$privateR2 && !is_dir($directory) && !@mkdir($directory, 0750, true) && !is_dir($directory)) {
        throw new RuntimeException('Private attachment directory unavailable');
    }
    foreach ($uploads as $field => $upload) {
        $filename = $id . '_' . $field . '.' . $upload['extension'];
        $mime = ['jpg'=>'image/jpeg', 'png'=>'image/png', 'webp'=>'image/webp'][$upload['extension']];
        $body = imv_chat_image_without_metadata($upload['file']['tmp_name'], $mime);
        $saved[] = $filename;
        if ($privateR2) {
            imv_image_storage_request('PUT', 'business/' . $filename, $body, true);
        } else {
            $path = $directory . '/' . $filename;
            if (file_put_contents($path, $body, LOCK_EX) !== strlen($body) || !chmod($path, 0640)) {
                throw new RuntimeException('Private attachment could not be saved');
            }
        }
        $attachments[$field] = [
            'filename' => $filename, 'original_name' => mb_strcut(basename((string)$upload['file']['name']), 0, 180, 'UTF-8'),
            'storage' => $privateR2 ? 'r2-private' : 'local-private',
        ];
    }
} catch (InvalidArgumentException $error) {
    $cleanup();
    business_error('ფოტოს ფორმატი ან ზომა არასწორია.', 422);
} catch (Throwable $error) {
    $cleanup();
    error_log('Business request attachment storage failed');
    business_error('ფოტოების შენახვა დროებით ვერ მოხერხდა. სცადეთ ხელახლა.', 503);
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
catch (Throwable $error) { $cleanup(); error_log('Business request: ' . $error->getMessage()); business_error('განაცხადი ვერ შეინახა. სცადეთ ხელახლა.', 500); }
$_SESSION['business_request_at'] = time();
$recipient = (string)MapsSiteSettings::get('contact.email', 'info@inclusivehub.ge');
$labels = ['add' => 'ახალი ობიექტის დამატება', 'edit' => 'დამატებული ობიექტის რედაქტირება', 'review' => 'ვერიფიკაციის მოთხოვნა'];
$body = '<h2>' . $labels[$kind] . '</h2><p>ობიექტი: ' . htmlspecialchars($name, ENT_QUOTES, 'UTF-8') . '</p><p>მისამართი: ' . htmlspecialchars($address, ENT_QUOTES, 'UTF-8') . '</p><p>საკონტაქტო: ' . htmlspecialchars($contact . ' / ' . $email . ' / ' . $phone, ENT_QUOTES, 'UTF-8') . '</p><p>ადაპტაცია: ' . htmlspecialchars(implode(', ', $features), ENT_QUOTES, 'UTF-8') . '</p><p>' . nl2br(htmlspecialchars($details, ENT_QUOTES, 'UTF-8')) . '</p><p>განაცხადი და ფოტოები იხილეთ ადმინისტრატორის პანელში.</p>';
@send_system_email($recipient, 'Business request: ' . $labels[$kind], $body);
echo json_encode(['success' => true], JSON_UNESCAPED_UNICODE);
