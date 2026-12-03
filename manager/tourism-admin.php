<?php
if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    http_response_code(404);
    exit;
}
require_once dirname(__DIR__) . '/image-storage.php';
require_once dirname(__DIR__) . '/chat-image-privacy.php';
require_once __DIR__.'/../tourism-support.php';
// Tourism details share the database with the ordinary places catalogue.
const TOURISM_CATEGORIES = ['Cultural Monuments', 'Natural Wonders', 'Arts & Culture', 'Family Attractions', 'City Breaks', 'Health & Wellness'];

function tourism_regions() {
    static $data = null;
    if ($data === null) {
        $data = imv_tourism_meta('regions');
        if (!is_array($data) || !isset($data['regions'], $data['cityRegions'])) throw new RuntimeException('რეგიონების მონაცემები ვერ ჩაიტვირთა.');
    }
    return $data;
}

function tourism_place_region($place) {
    $data = tourism_regions();
    return $place['region'] ?? ($data['cityRegions'][$place['city'] ?? ''] ?? '');
}

function tourism_catalogue() {
    $data = imv_tourism_catalogue();
    if (!is_array($data) || !isset($data['places']) || !is_array($data['places'])) {
        throw new RuntimeException('ტურიზმის მონაცემები ვერ ჩაიტვირთა.');
    }
    return $data;
}

function tourism_clean_url($value) {
    $url = trim((string)$value);
    if ($url === '') return '';
    if (preg_match('~^/uploads/tourism/[a-f0-9]{32}\.(?:jpg|png|webp)$~', $url)) return $url;
    if (maps_security_external_site_url($url) === null) {
        throw new InvalidArgumentException('შეიყვანეთ სწორი ფოტო ან წყაროს ბმული (http/https).');
    }
    return $url;
}

function tourism_store_photo(array $upload): string {
    $path = $upload['tmp_name'] ?? '';
    if (($upload['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_string($path) || !is_uploaded_file($path)
        || (int)($upload['size'] ?? 0) < 1 || (int)$upload['size'] > 5 * 1024 * 1024) {
        throw new InvalidArgumentException('ფოტო უნდა იყოს 5 MB-მდე.');
    }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($path);
    $extension = ['image/jpeg'=>'jpg', 'image/png'=>'png', 'image/webp'=>'webp'][$mime] ?? null;
    if ($extension === null) throw new InvalidArgumentException('მხოლოდ JPG, PNG ან WebP ფოტო მიიღება.');
    try { $body = imv_chat_image_without_metadata($path, $mime); }
    catch (InvalidArgumentException $error) { throw new InvalidArgumentException('ფოტოს ფორმატი ან ზომა არასწორია.'); }
    $filename = bin2hex(random_bytes(16)) . '.' . $extension;
    $key = 'uploads/tourism/' . $filename;
    if (imv_image_storage_config()) return imv_store_public_image($key, $body);

    $directory = dirname(__DIR__) . '/uploads/tourism';
    if (!is_dir($directory) && !@mkdir($directory, 0755, true) && !is_dir($directory)) {
        throw new RuntimeException('ფოტოს საქაღალდე ვერ შეიქმნა.');
    }
    $target = $directory . '/' . $filename;
    if (file_put_contents($target, $body, LOCK_EX) !== strlen($body)) {
        if (is_file($target)) @unlink($target);
        throw new RuntimeException('ფოტო ვერ აიტვირთა.');
    }
    return '/' . $key;
}

function tourism_save_catalogue($action, $form, $upload) {
    if ($action === 'refresh_open_data') { imv_tourism_refresh_open_data(); return; }
    $db = MapsDatabaseConnection::get();
    $lock = $db->query("SELECT GET_LOCK('ih_tourism_catalogue',10)");
    if (!$lock->fetchColumn()) throw new RuntimeException('მონაცემების ჩაკეტვა ვერ მოხერხდა.');
    try {
        $data = tourism_catalogue();
        $index = null;
        $id = trim((string)($form['id'] ?? ''));
        foreach ($data['places'] as $key => $place) {
            if ((string)($place['id'] ?? '') === $id) { $index = $key; break; }
        }
        if ($action === 'delete_selected') {
            $selected = $form['selected_ids'] ?? null;
            if (!is_array($selected) || count($selected) < 1 || count($selected) > 30) throw new InvalidArgumentException('მონიშნეთ 1-დან 30-მდე ადგილი.');
            foreach ($selected as $selectedId) {
                if (!is_string($selectedId) || $selectedId === '') throw new InvalidArgumentException('არასწორი მონიშნული ადგილი.');
            }
            $selected = array_unique($selected);
            if (count($selected) !== count($form['selected_ids'])) throw new InvalidArgumentException('ადგილი დუბლირებულია.');
            $existing = array_column($data['places'], 'id');
            if (count(array_intersect($selected, $existing)) !== count($selected)) throw new InvalidArgumentException('ერთ-ერთი მონიშნული ადგილი ვერ მოიძებნა. განაახლეთ სია.');
            $data['places'] = array_values(array_filter($data['places'], static function ($place) use ($selected) {
                return !in_array($place['id'] ?? '', $selected, true);
            }));
        } elseif ($action === 'delete') {
            if ($index === null) throw new InvalidArgumentException('ადგილი ვერ მოიძებნა.');
            array_splice($data['places'], $index, 1);
        } elseif ($action === 'save') {
            if ($id !== '' && $index === null) throw new InvalidArgumentException('ადგილი ვერ მოიძებნა.');
            $name = trim((string)($form['name'] ?? ''));
            $nameKa = trim((string)($form['nameKa'] ?? ''));
            $city = trim((string)($form['city'] ?? ''));
            $region = trim((string)($form['region'] ?? (tourism_regions()['cityRegions'][$city] ?? '')));
            $category = (string)($form['category'] ?? '');
            $lat = filter_var($form['lat'] ?? null, FILTER_VALIDATE_FLOAT);
            $lng = filter_var($form['lng'] ?? null, FILTER_VALIDATE_FLOAT);
            if ($name === '' || $city === '' || strlen($name) > 300 || strlen($nameKa) > 300 || strlen($city) > 120) throw new InvalidArgumentException('შეავსეთ სახელწოდება და ქალაქი.');
            if (!isset(tourism_regions()['regions'][$region])) throw new InvalidArgumentException('აირჩიეთ რეგიონი.');
            if (!in_array($category, TOURISM_CATEGORIES, true)) throw new InvalidArgumentException('არასწორი კატეგორია.');
            if ($lat === false || $lng === false || $lat < -90 || $lat > 90 || $lng < -180 || $lng > 180) throw new InvalidArgumentException('არასწორი კოორდინატები.');
            $description = trim((string)($form['description'] ?? ''));
            $descriptionKa = trim((string)($form['descriptionKa'] ?? ''));
            $accessibility = trim((string)($form['accessibility'] ?? 'unknown'));
            $accessibilityNote = trim((string)($form['accessibilityNote'] ?? ''));
            $accessibilityNoteKa = trim((string)($form['accessibilityNoteKa'] ?? ''));
            if (strlen($description) > 10000 || strlen($descriptionKa) > 10000 || strlen($accessibilityNote) > 5000 || strlen($accessibilityNoteKa) > 5000) throw new InvalidArgumentException('აღწერა ძალიან გრძელია.');
            if (!in_array($accessibility, ['unknown', 'accessible', 'partly_accessible', 'not_accessible'], true)) throw new InvalidArgumentException('არასწორი ადაპტაციის სტატუსი.');
            $accessProfile = [];
            foreach (['entrance','ramp','lift','toilet','parking','tactile','quiet'] as $field) {
                $value = (string)($form['access_'.$field] ?? 'unknown');
                if (!in_array($value, ['unknown','yes','no','partial'], true)) throw new InvalidArgumentException('პასპორტის მონაცემი არასწორია.');
                $accessProfile[$field] = $value;
            }
            $surface = (string)($form['access_surface'] ?? 'unknown');
            if (!in_array($surface, ['unknown','asphalt','paved','cobblestone','gravel','ground'], true)) throw new InvalidArgumentException('საფარის ტიპი არასწორია.');
            $accessProfile['surface'] = $surface;
            foreach (['noteKa','noteEn'] as $field) {
                $value = trim((string)($form['access_'.$field] ?? ''));
                if (strlen($value) > 6000) throw new InvalidArgumentException('პასპორტის შენიშვნა ძალიან გრძელია.');
                $accessProfile[$field] = $value;
            }
            foreach (['audioKa','audioEn'] as $field) $accessProfile[$field] = tourism_clean_url($form['access_'.$field] ?? '');
            $old = $index === null ? [] : $data['places'][$index];
            $photos = [];
            $urls = is_array($form['photo_url'] ?? null) ? $form['photo_url'] : [];
            $sources = is_array($form['photo_source'] ?? null) ? $form['photo_source'] : [];
            if (count($urls) > 30) throw new InvalidArgumentException('მაქსიმუმ 30 ფოტოს ბმული შეიძლება.');
            foreach ($urls as $key => $rawUrl) {
                $url = tourism_clean_url($rawUrl);
                if ($url !== '') $photos[] = ['url' => $url, 'source' => substr(trim((string)($sources[$key] ?? '')), 0, 100)];
            }
            if (is_array($upload) && ($upload['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
                $photos[] = ['url' => tourism_store_photo($upload), 'source' => 'Inclusive Map'];
            }
            if (!$photos) throw new InvalidArgumentException('ადგილს მინიმუმ ერთი ფოტო სჭირდება.');
            $place = array_merge($old, [
                'id' => $index === null ? 'tour-' . bin2hex(random_bytes(8)) : $id,
                'name' => $name, 'nameKa' => $nameKa, 'city' => $city, 'region' => $region, 'category' => $category,
                'lat' => (float)$lat, 'lng' => (float)$lng,
                'image' => $photos[0]['url'], 'imageSource' => $photos[0]['source'], 'images' => $photos,
                'description' => $description, 'descriptionKa' => $descriptionKa,
                'accessibility' => $accessibility, 'accessibilityNote' => $accessibilityNote, 'accessibilityNoteKa' => $accessibilityNoteKa,
                'accessProfile'=>$accessProfile, 'accessibilitySource'=>'administration', 'accessibilityUpdatedAt'=>gmdate('c'),
                'tripadvisorUrl' => tourism_clean_url($form['tripadvisorUrl'] ?? ''),
                'georgiaTravelUrl' => tourism_clean_url($form['georgiaTravelUrl'] ?? ''),
                'googleMapsUrl' => tourism_clean_url($form['googleMapsUrl'] ?? '')
            ]);
            if ($index === null) $data['places'][] = $place;
            else $data['places'][$index] = $place;
        } else {
            throw new InvalidArgumentException('უცნობი მოქმედება.');
        }
        imv_tourism_sync_places($data['places']);
    } finally { $db->query("SELECT RELEASE_LOCK('ih_tourism_catalogue')"); }
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['tourism_action'])) {
    try {
        tourism_save_catalogue((string)$_POST['tourism_action'], $_POST, $_FILES['tourism_photo'] ?? null);
        header('Location: ?tab=tourism&saved=1');
        exit;
    } catch (Throwable $error) {
        $message = $error instanceof InvalidArgumentException ? $error->getMessage() : 'ტურიზმის მონაცემები ვერ შეინახა.';
        $msg_type = 'error';
        error_log('Tourism admin: ' . $error->getMessage());
    }
}
