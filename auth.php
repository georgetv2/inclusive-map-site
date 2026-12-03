<?php

require_once __DIR__ . '/db_bridge.php';

require_once __DIR__ . '/session_helper.php';

require_once __DIR__ . '/turnstile-helper.php';

require_once __DIR__ . '/auth-email.php';

require_once __DIR__ . '/email-verification.php';

header("Content-Type: application/json");

header('Cache-Control: no-store');



$usersFile = get_data_dir() . '/users.json';



// Helper to get users array

function getUsers($file) {

    return MapsStore::readCollection('users');

}



// Helper to save users array

function saveUsers($file, $users) {

    return MapsStore::writeCollection('users', $users);

}



function verifyGoogleToken(string $idToken): array|false {
    $expectedClientId = '228913991198-bs0lv5v1q29maskp68l4alg305vgqtfj.apps.googleusercontent.com';
    $url = 'https://oauth2.googleapis.com/tokeninfo?id_token=' . rawurlencode($idToken);
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_CONNECTTIMEOUT => 4,
        CURLOPT_TIMEOUT => 10,
    ]);
    $response = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    if (!is_string($response) || $status !== 200) return false;
    $claims = json_decode($response, true);
    return is_array($claims) && maps_security_google_claims_valid($claims, $expectedClientId, time()) ? $claims : false;
}

$action = $_GET['action'] ?? '';



if ($action === 'delete_account') {
    require_once __DIR__.'/account-deletion-policy.php';
    $method = $_SERVER['REQUEST_METHOD'] ?? '';
    if ($method !== 'POST') {
        http_response_code(405); header('Allow: POST');
        echo json_encode(['success'=>false,'error'=>'method_not_allowed']); exit;
    }
    $userId = (string)($_SESSION['user_id'] ?? '');
    if ($userId === '') {
        http_response_code(401);
        echo json_encode(['success'=>false,'error'=>'unauthorized']); exit;
    }
    $input = maps_security_read_web_json(4096) ?? [];
    $error = imv_account_deletion_request_error($_SERVER, $_SESSION, $input, microtime(true));
    if ($error !== null) {
        http_response_code(403);
        echo json_encode(['success'=>false,'error'=>$error]); exit;
    }
    $db = MapsDatabaseConnection::get();
    require_once __DIR__.'/account-data-erasure.php';
    require_once __DIR__.'/image-storage.php';
    try {
        // MySQL DDL commits implicitly. Initialize before opening the erasure transaction.
        imv_account_photo_erasure_schema($db);
        $db->beginTransaction();
        $q=$db->prepare('SELECT payload FROM users WHERE id=? FOR UPDATE'); $q->execute([$userId]);
        $user=json_decode((string)$q->fetchColumn(),true);
        $error=imv_account_deletion_error($_SERVER,$_SESSION,$input,is_array($user)?$user:null,microtime(true));
        if ($error !== null) {
            $db->rollBack(); http_response_code($error==='unauthorized'?401:403);
            echo json_encode(['success'=>false,'error'=>$error]); exit;
        }
        $pendingPhotos = imv_erase_account_data($db, $userId, $correctionPhotos);
        $avatars = is_array($user['previous_avatar_uploads'] ?? null) ? $user['previous_avatar_uploads'] : [];
        $currentAvatar = imv_owned_avatar_object($user['avatar'] ?? null);
        if ($currentAvatar !== null && !in_array($currentAvatar, $avatars, true)) $avatars[] = $currentAvatar;
        imv_queue_account_photo_erasure($db, $userId, $pendingPhotos, $correctionPhotos, $avatars);
        $db->commit();
    } catch (Throwable $error) {
        if ($db->inTransaction()) $db->rollBack();
        error_log('Account deletion failed'); http_response_code(503);
        echo json_encode(['success'=>false,'error'=>'temporarily_unavailable']); exit;
    }
        // Wipe session and cookies

        imv_end_session($cookieDomain);
        echo json_encode(["success" => true, "message" => "Account deleted successfully"]);

        exit;

}

if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'turnstile') {

    $config = imv_turnstile_config();

    echo json_encode(['success' => true, 'enabled' => true, 'site_key' => $config['site_key']]);

    exit;

}



if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    $raw = file_get_contents('php://input', false, null, 0, 32769);
    if ($raw === false || strlen($raw) > 32768) {
        http_response_code(413);
        exit(json_encode(['success'=>false,'error'=>'Authentication request is too large']));
    }
    $input = trim($raw) === '' ? [] : json_decode($raw, true);
    if (!is_array($input)) {
        http_response_code(400);
        exit(json_encode(['success'=>false,'error'=>'Invalid authentication request']));
    }

    if (in_array($action, ['register', 'complete_google_register'], true)) {
        $limits = $action === 'register'
            ? ['username'=>80,'full_name'=>160,'email'=>254,'phone'=>64,'role'=>32]
            : ['phone'=>64,'role'=>32];
        foreach ($limits as $field => $limit) {
            if (!isset($input[$field])) continue;
            if (!is_string($input[$field]) || mb_strlen($input[$field], 'UTF-8') > $limit) {
                http_response_code(422);
                exit(json_encode(['success'=>false,'error'=>'Invalid or too long registration field','field'=>$field,'limit'=>$limit]));
            }
        }
        $age = $input['age'] ?? 0;
        if (!is_int($age) && !(is_string($age) && ($age === '' || (strlen($age) <= 3 && ctype_digit($age))))) {
            http_response_code(422);
            exit(json_encode(['success'=>false,'error'=>'Invalid age','field'=>'age']));
        }
    }

    if (in_array($action, ['login', 'register', 'complete_google_register'], true)

        && !imv_turnstile_verify($input['turnstile_token'] ?? null, $action)) {

        http_response_code(403);

        echo json_encode(['success' => false, 'code' => 'turnstile_required', 'error' => 'უსაფრთხოების შემოწმება ვერ დასრულდა. სცადეთ ხელახლა; აპლიკაციაში განაახლეთ ვერსია. (Security verification failed. Please retry or update the app.)'], JSON_UNESCAPED_UNICODE);

        exit;

    }

    

    if (in_array($action, ['verify_email', 'resend_email_code', 'cancel_email_verification'], true)) {

        $origin = parse_url($_SERVER['HTTP_ORIGIN'] ?? '', PHP_URL_HOST);

        if ($origin && strtolower($origin) !== strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0])) { http_response_code(403); echo json_encode(['success'=>false,'error'=>'Forbidden origin']); exit; }

        try {

            if (!isset($_SESSION['email_verification']) || !is_string($input['challenge'] ?? null) || !hash_equals($_SESSION['email_verification']['token'], $input['challenge'])) throw new DomainException('დადასტურების სესია შეიცვალა. დაიწყე თავიდან. / Restart registration.');

            if ($action === 'cancel_email_verification') { unset($_SESSION['email_verification']); echo json_encode(['success'=>true]); exit; }

            if ($action === 'resend_email_code') {

                $old = $_SESSION['email_verification'];

                if ($old['started'] + 1800 <= time()) throw new DomainException('დაიწყე რეგისტრაცია თავიდან. / Restart registration.');

                $_SESSION['email_verification'] = imv_ev_issue($old['user'], $_SERVER['REMOTE_ADDR'] ?? '', null, null, $old);

                echo json_encode(imv_ev_public($_SESSION['email_verification']), JSON_UNESCAPED_UNICODE); exit;

            }

            $user = imv_ev_check($_SESSION['email_verification'], $input['challenge'], is_string($input['code'] ?? null) ? $input['code'] : '', $_SERVER['REMOTE_ADDR'] ?? '');

            echo json_encode(imv_ev_complete($user), JSON_UNESCAPED_UNICODE); exit;

        } catch (Throwable $e) { echo json_encode(['success'=>false,'error'=>$e instanceof DomainException ? $e->getMessage() : 'დადასტურება ვერ დასრულდა. სცადე ხელახლა. / Verification unavailable. Please retry.'], JSON_UNESCAPED_UNICODE); exit; }

    }

    if ($action === 'register') {

        $username = trim($input['username'] ?? '');

        $password = $input['password'] ?? '';

        if (!is_string($password) || str_contains($password, "\0") || mb_strlen($password, 'UTF-8') < 8 || strlen($password) > 1024 || preg_match('/\p{Lu}/u', $password) !== 1 || preg_match('/\p{Nd}/u', $password) !== 1) {

            echo json_encode(['success' => false, 'error' => 'პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს, ერთ დიდ ასოს და ერთ ციფრს. / Use at least 8 characters, one uppercase letter and one digit.'], JSON_UNESCAPED_UNICODE);

            exit;

        }



        $fullName = trim($input['full_name'] ?? '');

        $phone = trim($input['phone'] ?? '');

        $email = strtolower(trim($input['email'] ?? ''));

        $age = intval($input['age'] ?? 0);

        $role = $input['role'] ?? 'requester'; // requester or volunteer

        

        if (empty($username) || empty($password) || empty($fullName) || empty($phone) || empty($email)) {

            echo json_encode(["success" => false, "error" => "შეავსეთ ყველა სავალდებულო ველი (Complete all required fields)"]);

            exit;

        }

        

        if ($role !== 'requester' && $role !== 'volunteer') {

            echo json_encode(["success" => false, "error" => "არასწორი როლი (Invalid role)"]);

            exit;

        }

        

        $users = getUsers($usersFile);

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {

            echo json_encode(['success' => false, 'error' => 'მიუთითეთ სწორი ელფოსტა (Enter a valid email address)'], JSON_UNESCAPED_UNICODE);

            exit;

        }

        

        // Check if username taken

        foreach ($users as $u) {

            if (strtolower(trim((string)($u['email'] ?? ''))) === $email) {

                echo json_encode(['success' => false, 'error' => 'ეს ელფოსტა უკვე რეგისტრირებულია (This email is already registered)'], JSON_UNESCAPED_UNICODE);

                exit;

            }

            if (strtolower($u['username']) === strtolower($username)) {

                echo json_encode(["success" => false, "error" => "მომხმარებლის სახელი დაკავებულია (Username is already taken)"]);

                exit;

            }

        }

        

        $newUser = [

            "id" => uniqid(),

            "username" => $username,

            "password_hash" => password_hash($password, PASSWORD_DEFAULT),

            "full_name" => $fullName,

            "phone" => $phone,

            "email" => $email,

            "age" => $age,

            "role" => $role,

            "verification_program_interest" => ($input["verification_program_interest"] ?? false) === true,

            "created_at" => time()

        ];

        

        if (!empty($_SESSION['user_id'])) { echo json_encode(['success'=>false,'error'=>'ჯერ გამოდი მიმდინარე ანგარიშიდან. / Sign out first.'], JSON_UNESCAPED_UNICODE); exit; }

        try {

            $previous = $_SESSION['email_verification'] ?? null;

            if ($previous && (($previous['user']['email'] ?? '') !== $email || $previous['started'] + 1800 <= time())) $previous = null;

            $_SESSION['email_verification'] = imv_ev_issue($newUser, $_SERVER['REMOTE_ADDR'] ?? '', null, null, $previous);

            echo json_encode(imv_ev_public($_SESSION['email_verification']), JSON_UNESCAPED_UNICODE);

        } catch (Throwable $e) { echo json_encode(['success'=>false,'error'=>$e instanceof DomainException ? $e->getMessage() : 'კოდი ვერ გაიგზავნა. სცადე ხელახლა. / Could not send the code. Please retry.'], JSON_UNESCAPED_UNICODE); }

        exit;



    } elseif ($action === 'login') {

        // Older native clients send the identifier in username; its value must still be an email.

        $identifier = $input['email'] ?? $input['username'] ?? '';
        $email = is_string($identifier) ? strtolower(trim($identifier)) : '';

        $password = $input['password'] ?? '';

        

        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || !is_string($password) || $password === '' || strlen($password) > 1024) {

            echo json_encode(["success" => false, "error" => "მიუთითეთ ელფოსტა და პაროლი (Email and password required)"]);

            exit;

        }

        

        require_once __DIR__ . '/security-controls.php';
        try {
            $allowed = maps_security_reserve_login_source((string)($_SERVER['REMOTE_ADDR'] ?? 'unknown'))
                && maps_security_reserve_login_account($email);
        } catch (Throwable $error) {
            error_log('Web login quota unavailable');
            http_response_code(503);
            echo json_encode(['success'=>false,'code'=>'login_unavailable','error'=>'სცადეთ მოგვიანებით. / Please try again later.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        if (!$allowed) {
            maps_security_audit('login', 'web_password', 'rate_limited');
            http_response_code(429);
            header('Retry-After: 900');
            echo json_encode(['success'=>false,'code'=>'rate_limited','error'=>'ზედმეტად ბევრი მცდელობაა. სცადეთ 15 წუთში. / Too many attempts. Try again in 15 minutes.'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $users = getUsers($usersFile);

        $found = imv_auth_email_user($users, $email, $password);

        

        if (!$found) {
            maps_security_audit('login', 'web_password', 'invalid');

            echo json_encode(["success" => false, "error" => "არასწორი ელფოსტა ან პაროლი (Incorrect email or password)"]);

            exit;

        }

        

        session_regenerate_id(true);

        $_SESSION['auth_time'] = microtime(true);
        $_SESSION['last_active_timestamp'] = time();

        $_SESSION['user_id'] = $found['id'];

        $_SESSION['username'] = $found['username'];

        $_SESSION['role'] = $found['role'];

        $_SESSION['full_name'] = $found['full_name'];

        $_SESSION['phone'] = $found['phone'];

        $_SESSION['email'] = $found['email'] ?? '';

        $_SESSION['age'] = $found['age'] ?? 0;

        $_SESSION['bio'] = $found['bio'] ?? '';

        $_SESSION['avatar'] = $found['avatar'] ?? '';

        

        maps_security_audit('login', 'web_password', 'valid', (string)$found['id']);
        $userSafe = $found;

        $userSafe['has_password'] = !empty($userSafe['password_hash']);
        unset($userSafe['password_hash'], $userSafe['pending_email_change']);

        echo json_encode([

            "success" => true,

            "user" => $userSafe

        ]);

        exit;

    } elseif ($action === 'google_login') {

        unset($_SESSION['verified_google_registration']);
        $idToken = $input['id_token'] ?? '';
        if (!is_string($idToken) || $idToken === '' || strlen($idToken) > 8192) {
            echo json_encode(['success'=>false,'error'=>'Google token missing or invalid']);
            exit;
        }

        if (($quota = maps_security_public_budget('google-sign-in', 20, 300))) {
            maps_security_audit('login', 'web_google', $quota === 429 ? 'rate_limited' : 'unavailable');
            http_response_code($quota);
            echo json_encode(['success'=>false,'code'=>$quota === 429 ? 'rate_limited' : 'quota_unavailable',
                'error'=>'სცადე ცოტა ხანში. / Please try again later.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        $googleUser = verifyGoogleToken($idToken);
        if (!$googleUser) {
            maps_security_audit('login', 'web_google', 'invalid');
            echo json_encode(['success'=>false,'error'=>'Google ავტორიზაცია ვერ დადასტურდა'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $googleId = $googleUser['sub'];
        $email = strtolower($googleUser['email']);
        $fullName = trim($googleUser['name'] ?? '');
        $picture = $googleUser['picture'] ?? '';
        $users = getUsers($usersFile);
        $match = maps_security_google_account($users, $googleUser);
        if ($match['blocked']) {
            maps_security_audit('login', 'web_google', 'link_blocked');
            echo json_encode(['success'=>false,'error'=>'შედით ელფოსტითა და პაროლით ან გამოიყენეთ პაროლის აღდგენა. / Sign in with email and password or use password recovery.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        $foundIndex = $match['index'];
        $_SESSION['verified_google_registration'] = ['google_id'=>$googleId,'email'=>$email,'full_name'=>$fullName,'picture'=>$picture,'expires'=>min(time()+600,(int)$googleUser['exp'])];

        if ($foundIndex !== null) {

            $found = $users[$foundIndex];
            if (empty($found['google_id']) || (empty($found['avatar']) && $picture !== '')) {
                $found['google_id'] = $googleId;
                if (empty($found['avatar']) && $picture !== '') $found['avatar'] = $picture;
                $db = maps_db();
                $update = $db->prepare("UPDATE users SET payload = JSON_SET(payload, '$.google_id', ?, '$.avatar', ?)
                    WHERE id = ? AND (JSON_UNQUOTE(JSON_EXTRACT(payload, '$.google_id')) = ?
                    OR (COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.google_id')), '') IN ('', 'null')
                    AND LOWER(TRIM(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.email')))) = ?
                    AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.email_verified_at')), '') NOT IN ('', 'null')))");
                $update->execute([$googleId, $found['avatar'] ?? '', $found['id'], $googleId, $email]);
                if ($update->rowCount() !== 1) {
                    unset($_SESSION['verified_google_registration']);
                    echo json_encode(['success'=>false,'error'=>'ხელახლა შედით Google-ით. / Sign in with Google again.'], JSON_UNESCAPED_UNICODE);
                    exit;
                }
            }

            // If user role is missing/empty, force role selection!

            if (empty($found['role'])) {

                echo json_encode([

                    "success" => true,

                    "require_role" => true,

                    "google_payload" => [

                        "google_id" => $googleId,

                        "email" => $email,

                        "full_name" => $fullName,

                        "picture" => $picture

                    ]

                ]);

                exit;

            }

            session_regenerate_id(true);

        $_SESSION['auth_time'] = microtime(true);
        $_SESSION['last_active_timestamp'] = time();

            unset($_SESSION['verified_google_registration']);
            $_SESSION['user_id'] = $found['id'];
            maps_security_audit('login', 'web_google', 'valid', (string)$found['id']);

            $_SESSION['username'] = $found['username'];

            $_SESSION['role'] = $found['role'];

            $_SESSION['full_name'] = $found['full_name'];

            $_SESSION['phone'] = $found['phone'];

            $_SESSION['email'] = $found['email'] ?? '';

            $_SESSION['age'] = $found['age'] ?? 0;

            $_SESSION['bio'] = $found['bio'] ?? '';

            $_SESSION['avatar'] = $found['avatar'] ?? '';

            

            $userSafe = $found;

            $userSafe['has_password'] = !empty($userSafe['password_hash']);
            unset($userSafe['password_hash'], $userSafe['pending_email_change']);

            echo json_encode([

                "success" => true,

                "user" => $userSafe

            ]);

            exit;

        } else {

            // First time Google Sign-In -> Prompt role selection modal

            echo json_encode([

                "success" => true,

                "require_role" => true,

                "google_payload" => [

                    "google_id" => $googleId,

                    "email" => $email,

                    "full_name" => $fullName,

                    "picture" => $picture

                ]

            ]);

            exit;

        }

        

    } elseif ($action === 'complete_google_register') {

        $google = $_SESSION['verified_google_registration'] ?? null;

        if (!is_array($google) || $google['expires'] < time()) { echo json_encode(['success'=>false,'error'=>'თავიდან შედი Google-ით. / Sign in with Google again.'], JSON_UNESCAPED_UNICODE); exit; }

        foreach (['google_id','email','full_name','picture'] as $field) $input[$field] = $google[$field];



        $googleId = trim($input['google_id'] ?? '');

        $email = strtolower(trim($input['email'] ?? ''));

        $fullName = trim($input['full_name'] ?? '');

        $picture = trim($input['picture'] ?? '');

        $role = $input['role'] ?? 'requester';

        $phone = trim($input['phone'] ?? '');

        $age = intval($input['age'] ?? 20);

        

        if (empty($googleId) || empty($email) || empty($fullName)) {

            echo json_encode(["success" => false, "error" => "არასრული მონაცემები"]);

            exit;

        }

        

        if ($role !== 'requester' && $role !== 'volunteer') {

            $role = 'requester';

        }

        

        $users = getUsers($usersFile);

        

        $existingGoogleUser = null;
        foreach ($users as $existing) {
            if (($existing['google_id'] ?? '') === $googleId && empty($existing['role']) && $existingGoogleUser === null) {
                $existingGoogleUser = $existing;
                continue;
            }
            if (($existing['google_id'] ?? '') === $googleId || strcasecmp(trim($existing['email'] ?? ''), $email) === 0) {
                unset($_SESSION['verified_google_registration']);
                echo json_encode(['success'=>false,'error'=>'ხელახლა შედით Google-ით. / Sign in with Google again.'], JSON_UNESCAPED_UNICODE);
                exit;
            }
        }
        if ($existingGoogleUser !== null) {
            $update = maps_db()->prepare("UPDATE users SET role = ?, payload = JSON_SET(payload, '$.role', ?)
                WHERE id = ? AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.google_id')) = ?
                AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.role')), '') IN ('', 'null')");
            $update->execute([$role, $role, $existingGoogleUser['id'], $googleId]);
            if ($update->rowCount() !== 1) {
                unset($_SESSION['verified_google_registration']);
                echo json_encode(['success'=>false,'error'=>'ხელახლა შედით Google-ით. / Sign in with Google again.'], JSON_UNESCAPED_UNICODE);
                exit;
            }
            $newUser = $existingGoogleUser;
            $newUser['role'] = $role;
        } else {
            $baseUsername = explode('@', $email)[0];

            $baseUsername = substr(preg_replace('/[^a-zA-Z0-9_]/', '', $baseUsername), 0, 64);

            if (empty($baseUsername)) $baseUsername = 'user';

            $username = $baseUsername;

            $counter = 1;

            while (true) {

                $taken = false;

                foreach ($users as $u) {

                    if (strtolower($u['username']) === strtolower($username)) {

                        $taken = true;

                        break;

                    }

                }

                if (!$taken) break;

                $username = $baseUsername . '_' . $counter++;

            }



            $newUser = [

                "id" => uniqid(),

                "google_id" => $googleId,

                "email_verified_at" => gmdate('c'),

                "username" => $username,

                "password_hash" => "",

                "full_name" => $fullName,

                "phone" => $phone,

                "email" => $email,

                "age" => $age > 0 ? $age : 20,

                "role" => $role,

                "avatar" => $picture,

                "verification_program_interest" => ($input["verification_program_interest"] ?? false) === true,

                "created_at" => time()

            ];



            try {
                $result = imv_ev_complete($newUser);
                unset($_SESSION['verified_google_registration']);
                $_SESSION['last_active_timestamp'] = time();
                maps_security_audit('login', 'web_registration', 'valid', (string)$newUser['id']);
                $result['user']['has_password'] = false;
                echo json_encode($result, JSON_UNESCAPED_UNICODE);
            } catch (DomainException $error) {
                unset($_SESSION['verified_google_registration']);
                echo json_encode(['success'=>false,'error'=>$error->getMessage()], JSON_UNESCAPED_UNICODE);
            } catch (Throwable $error) {
                error_log('Google registration failed');
                http_response_code(503);
                echo json_encode(['success'=>false,'error'=>'Registration is temporarily unavailable.']);
            }
            exit;
        }
        unset($_SESSION['verified_google_registration']);
        session_regenerate_id(true);
        $_SESSION['auth_time'] = microtime(true);
        $_SESSION['last_active_timestamp'] = time();
        foreach (['id'=>'user_id','username'=>'username','role'=>'role','full_name'=>'full_name','phone'=>'phone',
            'email'=>'email','age'=>'age','bio'=>'bio','avatar'=>'avatar'] as $field => $key) {
            $_SESSION[$key] = $newUser[$field] ?? '';
        }
        maps_security_audit('login', 'web_google', 'valid', (string)$newUser['id']);

        $userSafe = $newUser;

        $userSafe['has_password'] = !empty($userSafe['password_hash']);
        unset($userSafe['password_hash'], $userSafe['pending_email_change']);

        echo json_encode([

            "success" => true,

            "user" => $userSafe

        ]);

        exit;

    }

}



if ($_SERVER['REQUEST_METHOD'] === 'GET') {

    if ($action === 'email_verification_status') {

        $pending = $_SESSION['email_verification'] ?? null;

        echo json_encode(is_array($pending) && ($pending['started'] + 1800 > time()) ? imv_ev_public($pending) : ['success'=>true,'verification_required'=>false], JSON_UNESCAPED_UNICODE); exit;

    }

    if ($action === 'status') {

        if (isset($_SESSION['user_id'])) {

            // Refetch fresh user data from users.json to ensure avatar and role are 100% up to date

            $users = getUsers($usersFile);

            $freshUser = null;

            foreach ($users as $u) {

                if ($u['id'] === $_SESSION['user_id']) {

                    $freshUser = $u;

                    break;

                }

            }

            

            $userRole = $freshUser['role'] ?? $_SESSION['role'];

            $userAvatar = $freshUser['avatar'] ?? $_SESSION['avatar'] ?? '';

            $userBio = $freshUser['bio'] ?? $_SESSION['bio'] ?? '';

            

            $userSafe = $freshUser;

            if ($userSafe) {

                $userSafe['has_password'] = !empty($userSafe['password_hash']);
                unset($userSafe['password_hash'], $userSafe['pending_email_change']);
                if ($userRole === 'volunteer') {
                    require_once __DIR__.'/app/Support/VolunteerStatistics.php';
                    $userSafe['completed_missions'] = imv_completed_volunteer_missions(maps_db(), (string)$userSafe['id']);
                }

            }

            echo json_encode([

                "logged_in" => true,
                "account_delete_csrf" => ($_SESSION["account_delete_csrf"] ??= bin2hex(random_bytes(32))),

                "user" => $userSafe

            ]);

        } else {

            echo json_encode(["logged_in" => false]);

        }

        exit;

    } elseif ($action === 'logout') {
        if (!empty($_SESSION['user_id'])) maps_security_audit('logout', 'web', 'completed', (string)$_SESSION['user_id']);
        imv_end_session($cookieDomain);

        echo json_encode(["success" => true]);

        exit;

    }

}



echo json_encode(["success" => false, "error" => "Bad request"]);

