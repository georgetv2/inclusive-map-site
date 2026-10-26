<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/session_helper.php';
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

if (!isset($_SESSION['user_id'])) {
    echo json_encode(["success" => false, "error" => "ავტორიზაცია აუცილებელია (Authentication required)"]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(["success" => false, "error" => "Method not allowed"]);
    exit;
}

$rawInput = file_get_contents("php://input");
$input = json_decode($rawInput, true) ?? [];

$userId = $_SESSION['user_id'];
$fullName = trim($input['full_name'] ?? '');
$phone = trim($input['phone'] ?? '');
$email = trim($input['email'] ?? '');
$age = intval($input['age'] ?? 0);
$bio = trim($input['bio'] ?? '');
$currentPassword = $input['current_password'] ?? '';
$newPassword = $input['new_password'] ?? '';
$coverOnly = ($input['action'] ?? '') === 'update_cover';
$coverTheme = null;
if ($coverOnly) {
    $coverTheme = filter_var($input['cover_theme'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 10]]);
    if ($coverTheme === false || $coverTheme === null) {
        echo json_encode(["success" => false, "error" => "არასწორი ქავერის ვარიანტი (Invalid cover choice)"]);
        exit;
    }
}

if (!$coverOnly && (empty($fullName) || empty($phone) || empty($email) || $age <= 0)) {
    echo json_encode(["success" => false, "error" => "სახელი, ტელეფონი, ელფოსტა და ასაკი სავალდებულოა (Full Name, Phone, Email, and Age are required)"]);
    exit;
}

if (!$coverOnly && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(["success" => false, "error" => "არასწორი ელფოსტის ფორმატი (Invalid email address format)"]);
    exit;
}

$dataDir = get_data_dir();
$usersFile = $dataDir . '/users.json';
if (!MapsStore::supports($usersFile)) {
    echo json_encode(["success" => false, "error" => "ბაზა ვერ მოიძებნა (Users database missing)"]);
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

if ($coverOnly) {
    $users[$foundIndex]['cover_theme'] = $coverTheme;
    if (!maps_write($usersFile, json_encode($users, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX)) {
        echo json_encode(["success" => false, "error" => "ქავერის შენახვა ვერ მოხერხდა (Failed to save cover)"]);
        exit;
    }
    $safeUserRecord = $users[$foundIndex];
    unset($safeUserRecord['password_hash']);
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

// If password change is requested, verify current password
if (!empty($newPassword)) {
    if (empty($currentPassword)) {
        echo json_encode(["success" => false, "error" => "პაროლის შესაცვლელად შეიყვანეთ მიმდინარე პაროლი (Please enter your current password to change password)"]);
        exit;
    }
    
    // Check current password
    if (!password_verify($currentPassword, $currentUserRecord['password_hash'])) {
        echo json_encode(["success" => false, "error" => "მიმდინარე პაროლი არასწორია (Current password is incorrect)"]);
        exit;
    }
    
    // Hash new password
    $currentUserRecord['password_hash'] = password_hash($newPassword, PASSWORD_DEFAULT);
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
$currentUserRecord['email'] = $email;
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

// Synchronize current session
$_SESSION['full_name'] = $fullName;
$_SESSION['phone'] = $phone;
$_SESSION['email'] = $email;
$_SESSION['age'] = $age;
$_SESSION['role'] = $currentUserRecord['role'];
$_SESSION['bio'] = $bio;
$_SESSION['avatar'] = $currentUserRecord['avatar'] ?? $_SESSION['avatar'] ?? '';

$safeUserRecord = $currentUserRecord;
unset($safeUserRecord['password_hash']);
echo json_encode([
    "success" => true,
    "user" => $safeUserRecord
]);
