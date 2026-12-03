<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/security-controls.php';
require_once __DIR__ . '/profile-email-change.php';
header("Content-Type: application/json");
header('Cache-Control: private, no-store');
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

if (!isset($_SESSION['user_id'])) {
    echo json_encode(["success" => false, "error" => "ავტორიზაცია აუცილებელია (Authentication required)"]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(["success" => false, "error" => "Method not allowed"]);
    exit;
}

if (stripos((string)($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json') !== 0) {
    http_response_code(415);
    exit(json_encode(['success' => false, 'error' => 'JSON content type required']));
}
$rawInput = file_get_contents('php://input', false, null, 0, 131073);
if ($rawInput === false || strlen($rawInput) > 131072) {
    http_response_code(413);
    exit(json_encode(['success' => false, 'error' => 'Profile request is too large']));
}
$input = json_decode($rawInput, true);
if (!is_array($input)) {
    http_response_code(400);
    exit(json_encode(['success' => false, 'error' => 'Invalid JSON profile data']));
}

$textLimits = [
    'full_name'=>160, 'phone'=>64, 'email'=>254, 'bio'=>2000, 'current_password'=>4096, 'new_password'=>1024,
    'role'=>32, 'disability_category'=>64, 'wheelchair_sub_type'=>64, 'blind_sub_type'=>64,
    'other_disability_text'=>2000, 'wheelchair_type'=>64, 'wheelchair_width'=>2000, 'wheelchair_length'=>2000,
    'wheelchair_weight'=>2000, 'wheelchair_max_ramp'=>2000, 'special_notes'=>2000, 'languages'=>240,
    'transport_type'=>240, 'availability_schedule'=>1000,
];
foreach ($textLimits as $field => $limit) {
    if (!isset($input[$field])) continue;
    $value = $input[$field];
    if ((!is_string($value) && !(is_numeric($value)
        && in_array($field, ['wheelchair_width', 'wheelchair_length', 'wheelchair_weight', 'wheelchair_max_ramp'], true)))
        || mb_strlen((string)$value, 'UTF-8') > $limit) {
        http_response_code(422);
        exit(json_encode(['success'=>false,'error'=>'Invalid or too long profile field','field'=>$field,'limit'=>$limit]));
    }
}

$userId = $_SESSION['user_id'];
$fullName = trim($input['full_name'] ?? '');
$phone = trim($input['phone'] ?? '');
$email = strtolower(trim($input['email'] ?? ''));
$age = intval($input['age'] ?? 0);
$bio = trim($input['bio'] ?? '');
$currentPassword = $input['current_password'] ?? '';
$newPassword = $input['new_password'] ?? '';
$coverOnly = ($input['action'] ?? '') === 'update_cover';
$accessOnly = ($input['action'] ?? '') === 'update_accessibility';
$passwordOnly = ($input['action'] ?? '') === 'set_initial_password';
$coverTheme = null;
if ($coverOnly) {
    $coverTheme = filter_var($input['cover_theme'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 10]]);
    if ($coverTheme === false || $coverTheme === null) {
        echo json_encode(["success" => false, "error" => "არასწორი ქავერის ვარიანტი (Invalid cover choice)"]);
        exit;
    }
}

if (!$coverOnly && !$accessOnly && !$passwordOnly && (empty($fullName) || empty($phone) || empty($email) || $age <= 0)) {
    echo json_encode(["success" => false, "error" => "სახელი, ტელეფონი, ელფოსტა და ასაკი სავალდებულოა (Full Name, Phone, Email, and Age are required)"]);
    exit;
}

if (!$coverOnly && !$accessOnly && !$passwordOnly && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(["success" => false, "error" => "არასწორი ელფოსტის ფორმატი (Invalid email address format)"]);
    exit;
}

if (!$coverOnly && !$accessOnly && !$passwordOnly && $currentPassword !== '') {
    $status = maps_security_public_budget('profile-password-confirmation', 8, 1200, 900, (string)$userId);
    if ($status !== 0) {
        http_response_code($status);
        exit(json_encode(['success' => false, 'error' => $status === 429
            ? 'Too many password confirmation attempts. Try again later.'
            : 'Password confirmation is temporarily unavailable.']));
    }
}

$dataDir = get_data_dir();
$usersFile = $dataDir . '/users.json';
if (!MapsStore::supports($usersFile)) {
    echo json_encode(["success" => false, "error" => "ბაზა ვერ მოიძებნა (Users database missing)"]);
    exit;
}

try {
    $profileDb = maps_db();
    $profileLock = $profileDb->prepare('SELECT GET_LOCK(?,10)');
    $profileLock->execute(['ih_store_users']);
    if (!$profileLock->fetchColumn()) throw new RuntimeException('Account is busy');
    register_shutdown_function(static function () use ($profileDb): void {
        $release = $profileDb->prepare('SELECT RELEASE_LOCK(?)');
        $release->execute(['ih_store_users']);
    });
} catch (Throwable $error) {
    http_response_code(503);
    echo json_encode(['success' => false, 'error' => 'სცადეთ მოგვიანებით. / Please try again later.']);
    exit;
}
$users = json_decode(maps_read($usersFile), true) ?? [];
$foundIndex = -1;

for ($i = 0; $i < count($users); $i++) {
    if ($users[$i]['id'] === $userId) {
        $foundIndex = $i;
        break;
    }
}

if ($foundIndex === -1) {
    echo json_encode(["success" => false, "error" => "მომხმარებელი ვერ მოიძებნა (User not found)"]);
    exit;
}

if ($passwordOnly) {
    $record = $users[$foundIndex];
    if (empty($record['google_id']) || !empty($record['password_hash'])) {
        http_response_code(409);
        exit(json_encode(['success'=>false,'error'=>'Use the current password to change an existing password.']));
    }
    if ((float)($_SESSION['auth_time'] ?? 0) < microtime(true) - 600) {
        http_response_code(403);
        exit(json_encode(['success'=>false,'error'=>'ხელახლა შედი Google-ით და შემდეგ დააყენე პაროლი. / Sign in with Google again, then set your password.'], JSON_UNESCAPED_UNICODE));
    }
    if (!is_string($newPassword) || !maps_security_password_valid($newPassword)) {
        http_response_code(422);
        exit(json_encode(['success'=>false,'error'=>'პაროლი მინიმუმ 10 სიმბოლოს უნდა შეიცავდეს. / Use at least 10 characters.'], JSON_UNESCAPED_UNICODE));
    }
    $record['password_hash'] = password_hash($newPassword, PASSWORD_DEFAULT);
    $record['password_changed_at'] = microtime(true);
    $users[$foundIndex] = $record;
    if (maps_write($usersFile, json_encode($users, JSON_UNESCAPED_UNICODE)) === false) {
        http_response_code(500);
        exit(json_encode(['success'=>false,'error'=>'Could not save password. Please retry.']));
    }
    session_regenerate_id(true);
    $_SESSION['auth_time'] = microtime(true);
    $record['has_password'] = true;
    $record['has_password'] = !empty($record['password_hash']);
    unset($record['password_hash'], $record['pending_email_change']);
    exit(json_encode(['success'=>true,'user'=>$record], JSON_UNESCAPED_UNICODE));
}

if ($accessOnly) {
    // Edit only the authenticated requester's needs; preserve identity and credentials.
    if (($users[$foundIndex]['role'] ?? '') !== 'requester') {
        http_response_code(403);
        exit(json_encode(['success'=>false,'error'=>'Requester profile required']));
    }
    $record = $users[$foundIndex];
    $enums = [
        'disability_category'=>['','wheelchair','visually_impaired','hearing_impaired','other'],
        'wheelchair_sub_type'=>['','manual','electric','scooter'],
        'blind_sub_type'=>['','cane','no_cane','guide_dog']
    ];
    foreach ($enums as $key=>$values) {
        if (!array_key_exists($key,$input)) continue;
        if (!is_string($input[$key]) || !in_array($input[$key],$values,true)) {
            http_response_code(422); exit(json_encode(['success'=>false,'error'=>'Invalid accessibility choice']));
        }
        $record[$key]=$input[$key];
    }
    if (array_key_exists('uses_wheelchair',$input)) {
        if (!is_bool($input['uses_wheelchair'])) {
            http_response_code(422); exit(json_encode(['success'=>false,'error'=>'Invalid wheelchair choice']));
        }
        $record['uses_wheelchair']=$input['uses_wheelchair'];
    }
    foreach (['wheelchair_width','wheelchair_length','wheelchair_weight','wheelchair_max_ramp','other_disability_text','special_notes'] as $key) {
        if (!array_key_exists($key,$input)) continue;
        if (!is_string($input[$key]) || mb_strlen($input[$key],'UTF-8')>2000) {
            http_response_code(422); exit(json_encode(['success'=>false,'error'=>'Invalid accessibility detail']));
        }
        $record[$key]=trim($input[$key]);
    }
    $users[$foundIndex]=$record;
    if (!maps_write($usersFile,json_encode($users,JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT),LOCK_EX)) {
        http_response_code(503); exit(json_encode(['success'=>false,'error'=>'Could not save accessibility details']));
    }
    $record['has_password'] = !empty($record['password_hash']);
    unset($record['password_hash'],$record['pending_email_change']);
    echo json_encode(['success'=>true,'user'=>$record],JSON_UNESCAPED_UNICODE); exit;
}

if ($coverOnly) {
    $users[$foundIndex]['cover_theme'] = $coverTheme;
    if (!maps_write($usersFile, json_encode($users, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX)) {
        echo json_encode(["success" => false, "error" => "ქავერის შენახვა ვერ მოხერხდა (Failed to save cover)"]);
        exit;
    }
    $safeUserRecord = $users[$foundIndex];
    $safeUserRecord['has_password'] = !empty($safeUserRecord['password_hash']);
    unset($safeUserRecord['password_hash'], $safeUserRecord['pending_email_change']);
    echo json_encode(["success" => true, "user" => $safeUserRecord]);
    exit;
}

// Check if email changed and if new email is already taken by another account
$existingEmailUser = null;
foreach ($users as $u) {
    if ($u['id'] !== $userId && strtolower($u['email'] ?? '') === strtolower($email)) {
        $existingEmailUser = $u;
        break;
    }
}
if ($existingEmailUser) {
    echo json_encode(["success" => false, "error" => "ეს ელფოსტა უკვე დაკავებულია (Email address is already in use by another account)"]);
    exit;
}

$currentUserRecord = &$users[$foundIndex];

$emailChanged = strcasecmp((string)($currentUserRecord['email'] ?? ''), $email) !== 0;
$recentLogin = (float)($_SESSION['auth_time'] ?? 0) >= microtime(true) - 600;
$changingPassword = $newPassword !== '';
$passwordConfirmed = ($changingPassword || ($emailChanged && !$recentLogin))
    && $currentPassword !== '' && password_verify($currentPassword, (string)($currentUserRecord['password_hash'] ?? ''));
if ($emailChanged) {
    if (!$recentLogin && !$passwordConfirmed) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'ელფოსტის შესაცვლელად ხელახლა შედით ანგარიშში ან მიუთითეთ მიმდინარე პაროლი. / Sign in again or enter your current password to change email.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

// If password change is requested, verify current password
if ($changingPassword) {
    if (!is_string($newPassword) || !maps_security_password_valid($newPassword)) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'ახალი პაროლი უნდა შეიცავდეს მინიმუმ 10 სიმბოლოს. / Use a password of at least 10 characters.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    if (!is_string($currentPassword) || $currentPassword === '') {
        echo json_encode(["success" => false, "error" => "პაროლის შესაცვლელად შეიყვანეთ მიმდინარე პაროლი (Please enter your current password to change password)"]);
        exit;
    }
    
    // Check current password
    if (!$passwordConfirmed) {
        echo json_encode(["success" => false, "error" => "მიმდინარე პაროლი არასწორია (Current password is incorrect)"]);
        exit;
    }
    
    // Hash new password
    $currentUserRecord['password_hash'] = password_hash($newPassword, PASSWORD_DEFAULT);
    $currentUserRecord['password_changed_at'] = microtime(true);
    unset($currentUserRecord['pending_email_change']);
}

// Ensure user_code exists
if (empty($currentUserRecord['user_code'])) {
    do {
        $code = strval(rand(100000, 999999));
        $exists = false;
        foreach ($users as $u) {
            if (!empty($u['user_code']) && strval($u['user_code']) === $code) {
                $exists = true;
                break;
            }
        }
    } while ($exists);
    $currentUserRecord['user_code'] = $code;
}

// Update user properties (PRESERVE existing role and avatar unless passed!)
$currentUserRecord['full_name'] = $fullName;
$currentUserRecord['phone'] = $phone;
if ($emailChanged) {
    try { $currentUserRecord['pending_email_change'] = maps_profile_email_issue($currentUserRecord, $email); }
    catch (Throwable $error) {
        http_response_code($error instanceof DomainException ? 429 : 503);
        echo json_encode(['success' => false, 'error' => $error instanceof DomainException ? $error->getMessage() : 'დადასტურების წერილი ვერ გაიგზავნა. / Verification email could not be sent.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
}
$email = (string)($currentUserRecord['email'] ?? '');
$currentUserRecord['age'] = $age;
$currentUserRecord['bio'] = $bio;
if (isset($input['cover_theme'])) {
    $coverTheme = filter_var($input['cover_theme'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 10]]);
    if ($coverTheme === false) {
        echo json_encode(["success" => false, "error" => "არასწორი ქავერის ვარიანტი (Invalid cover choice)"]);
        exit;
    }
    $currentUserRecord['cover_theme'] = $coverTheme;
}
if (isset($input['uses_wheelchair'])) $currentUserRecord['uses_wheelchair'] = !empty($input['uses_wheelchair']);
if (isset($input['disability_category'])) $currentUserRecord['disability_category'] = trim($input['disability_category']);
if (isset($input['wheelchair_sub_type'])) $currentUserRecord['wheelchair_sub_type'] = trim($input['wheelchair_sub_type']);
if (isset($input['blind_sub_type'])) $currentUserRecord['blind_sub_type'] = trim($input['blind_sub_type']);
if (isset($input['other_disability_text'])) $currentUserRecord['other_disability_text'] = trim($input['other_disability_text']);

if (isset($input['wheelchair_type'])) $currentUserRecord['wheelchair_type'] = trim($input['wheelchair_type']);
if (isset($input['wheelchair_width'])) $currentUserRecord['wheelchair_width'] = trim($input['wheelchair_width']);
if (isset($input['wheelchair_length'])) $currentUserRecord['wheelchair_length'] = trim($input['wheelchair_length']);
if (isset($input['wheelchair_weight'])) $currentUserRecord['wheelchair_weight'] = trim($input['wheelchair_weight']);
if (isset($input['wheelchair_max_ramp'])) $currentUserRecord['wheelchair_max_ramp'] = trim($input['wheelchair_max_ramp']);
if (isset($input['special_notes'])) $currentUserRecord['special_notes'] = trim($input['special_notes']);

if (isset($input['languages'])) $currentUserRecord['languages'] = trim($input['languages']);
if (isset($input['transport_type'])) $currentUserRecord['transport_type'] = trim($input['transport_type']);
if (isset($input['availability_schedule'])) $currentUserRecord['availability_schedule'] = trim($input['availability_schedule']);

// Only update role if explicitly passed
if (isset($input['role']) && !empty(trim($input['role']))) {
    $r = trim($input['role']);
    $currentUserRecord['role'] = ($r === 'volunteer') ? 'volunteer' : 'requester';
}

if (!maps_write($usersFile, json_encode($users, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX)) {
    echo json_encode(["success" => false, "error" => "შენახვა ვერ მოხერხდა (Failed to save updates)"]);
    exit;
}

if ($changingPassword) {
    session_regenerate_id(true);
    $_SESSION['auth_time'] = microtime(true);
}
// Synchronize current session
$_SESSION['full_name'] = $fullName;
$_SESSION['phone'] = $phone;
$_SESSION['email'] = $email;
$_SESSION['age'] = $age;
$_SESSION['role'] = $currentUserRecord['role'];
$_SESSION['bio'] = $bio;
$_SESSION['avatar'] = $currentUserRecord['avatar'] ?? $_SESSION['avatar'] ?? '';

$safeUserRecord = $currentUserRecord;
$safeUserRecord['has_password'] = !empty($safeUserRecord['password_hash']);
unset($safeUserRecord['password_hash'], $safeUserRecord['pending_email_change']);
echo json_encode([
    "success" => true,
    "user" => $safeUserRecord,
    "email_change_pending" => $emailChanged,
    "message" => $emailChanged ? "ახალი ელფოსტა დაადასტურეთ გამოგზავნილი ბმულით. / Confirm your new email using the emailed link." : ""
]);
