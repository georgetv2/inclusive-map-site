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

function verifyGoogleToken($idToken) {
    $expectedClientId = '228913991198-bs0lv5v1q29maskp68l4alg305vgqtfj.apps.googleusercontent.com';
    $url = "https://oauth2.googleapis.com/tokeninfo?id_token=" . urlencode($idToken);
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 10);
    $resp = curl_exec($ch);
    curl_close($ch);
    if (!$resp) return false;
    $data = json_decode($resp, true);
    if (empty($data['aud']) || $data['aud'] !== $expectedClientId) {
        return false;
    }
    return $data;
}

$action = $_GET['action'] ?? '';

if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'facebook_registration_status') {
    $fb = $_SESSION['verified_facebook_registration'] ?? null;
    echo json_encode(['success'=>true,'pending'=>is_array($fb)&&($fb['expires']??0)>time()]); exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'turnstile') {
    $config = imv_turnstile_config();
    echo json_encode(['success' => true, 'enabled' => true, 'site_key' => $config['site_key']]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $raw = file_get_contents("php://input");
    $input = json_decode($raw, true) ?? [];
    if (in_array($action, ['login', 'register', 'complete_google_register', 'complete_facebook_register'], true)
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
        $fullName = trim($input['full_name'] ?? '');
        $phone = trim($input['phone'] ?? '');
        $email = strtolower(trim($input['email'] ?? ''));
        $age = intval($input['age'] ?? 0);
        $role = $input['role'] ?? 'requester'; // requester or volunteer
        
        if (empty($username) || empty($password) || empty($fullName) || empty($phone) || empty($email) || $age <= 0) {
            echo json_encode(["success" => false, "error" => "ყველა ველი სავალდებულოა და ასაკი უნდა იყოს დადებითი რიცხვი (All fields are required and age must be a positive number)"]);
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
        $email = strtolower(trim($input['email'] ?? $input['username'] ?? ''));
        $password = $input['password'] ?? '';
        
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || empty($password)) {
            echo json_encode(["success" => false, "error" => "მიუთითეთ ელფოსტა და პაროლი (Email and password required)"]);
            exit;
        }
        
        $users = getUsers($usersFile);
        $found = imv_auth_email_user($users, $email, $password);
        
        if (!$found) {
            echo json_encode(["success" => false, "error" => "არასწორი ელფოსტა ან პაროლი (Incorrect email or password)"]);
            exit;
        }
        
        session_regenerate_id(true);
        $_SESSION['auth_time'] = microtime(true);
        $_SESSION['user_id'] = $found['id'];
        $_SESSION['username'] = $found['username'];
        $_SESSION['role'] = $found['role'];
        $_SESSION['full_name'] = $found['full_name'];
        $_SESSION['phone'] = $found['phone'];
        $_SESSION['email'] = $found['email'] ?? '';
        $_SESSION['age'] = $found['age'] ?? 0;
        $_SESSION['bio'] = $found['bio'] ?? '';
        $_SESSION['avatar'] = $found['avatar'] ?? '';
        
        $userSafe = $found;
        unset($userSafe['password_hash']);
        echo json_encode([
            "success" => true,
            "user" => $userSafe
        ]);
        exit;
    } elseif ($action === 'complete_facebook_register') {
        $fb=$_SESSION['verified_facebook_registration']??null;
        if(!is_array($fb)||($fb['expires']??0)<time()){echo json_encode(['success'=>false,'error'=>'თავიდან შედი Facebook-ით. / Sign in with Facebook again.']);exit;}
        $role=$input['role']??'';$phone=trim((string)($input['phone']??''));
        if(!in_array($role,['requester','volunteer'],true)||strlen($phone)>60){echo json_encode(['success'=>false,'error'=>'გადაამოწმე მონაცემები. / Check your details.']);exit;}
        $users=getUsers($usersFile);$existing=null;
        foreach($users as $u){if(strtolower(trim((string)($u['email']??'')))===$fb['email']){$existing=$u;break;}}
        if($existing){$user=$existing;$user['_facebook_link']=$fb['facebook_id'];$user['_facebook_picture']=$fb['picture'];}
        else{
            $base=preg_replace('/[^a-zA-Z0-9_]/','',explode('@',$fb['email'])[0])?:'user';$username=$base;$n=1;
            while(array_filter($users,static function($u)use($username){return strtolower((string)($u['username']??''))===strtolower($username);}))$username=$base.'_'.($n++);
            $user=['id'=>bin2hex(random_bytes(16)),'facebook_id'=>$fb['facebook_id'],'username'=>$username,'password_hash'=>'','full_name'=>$fb['full_name'],'phone'=>$phone,'email'=>$fb['email'],'age'=>0,'role'=>$role,'avatar'=>$fb['picture'],'created_at'=>time()];
        }
        try{if($existing){$_SESSION['email_verification']=imv_ev_issue($user,$_SERVER['REMOTE_ADDR']??'');$result=imv_ev_public($_SESSION['email_verification']);}else{$result=imv_ev_complete($user,false);}echo json_encode($result,JSON_UNESCAPED_UNICODE);}
        catch(Throwable $e){echo json_encode(['success'=>false,'error'=>$e instanceof DomainException?$e->getMessage():'კოდი ვერ გაიგზავნა. / Could not send the code.'],JSON_UNESCAPED_UNICODE);}exit;
    } elseif ($action === 'google_login') {
        $idToken = $input['id_token'] ?? '';
        if (empty($idToken)) {
            echo json_encode(["success" => false, "error" => "Google token missing"]);
            exit;
        }
        
        $googleUser = verifyGoogleToken($idToken);
        if (!$googleUser || empty($googleUser['email']) || !in_array($googleUser['email_verified'] ?? false, [true, 'true', '1', 1], true)) {
            echo json_encode(["success" => false, "error" => "Google ავტორიზაცია ვერ დადასტურდა"]);
            exit;
        }
        
        $googleId = $googleUser['sub'];
        $email = strtolower(trim($googleUser['email']));
        $fullName = trim($googleUser['name'] ?? '');
        $picture = $googleUser['picture'] ?? '';
        $_SESSION['verified_google_registration'] = ['google_id'=>$googleId,'email'=>$email,'full_name'=>$fullName,'picture'=>$picture,'expires'=>time()+600];
        
        $users = getUsers($usersFile);
        $foundIndex = -1;
        
        foreach ($users as $idx => $u) {
            if ((!empty($u['google_id']) && $u['google_id'] === $googleId) || (strtolower(trim($u['email'] ?? '')) === $email)) {
                $foundIndex = $idx;
                break;
            }
        }
        
        if ($foundIndex >= 0) {
            $users[$foundIndex]['google_id'] = $googleId;
            if (empty($users[$foundIndex]['avatar']) && !empty($picture)) {
                $users[$foundIndex]['avatar'] = $picture;
            }
            saveUsers($usersFile, $users);
            
            $found = $users[$foundIndex];
            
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
            $_SESSION['user_id'] = $found['id'];
            $_SESSION['username'] = $found['username'];
            $_SESSION['role'] = $found['role'];
            $_SESSION['full_name'] = $found['full_name'];
            $_SESSION['phone'] = $found['phone'];
            $_SESSION['email'] = $found['email'] ?? '';
            $_SESSION['age'] = $found['age'] ?? 0;
            $_SESSION['bio'] = $found['bio'] ?? '';
            $_SESSION['avatar'] = $found['avatar'] ?? '';
            
            $userSafe = $found;
            unset($userSafe['password_hash']);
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
        
        $baseUsername = explode('@', $email)[0];
        $baseUsername = preg_replace('/[^a-zA-Z0-9_]/', '', $baseUsername);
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
            "created_at" => time()
        ];
        
        $users[] = $newUser;
        saveUsers($usersFile, $users);
        try { require_once __DIR__.'/admin-chat-service.php'; ac_onboard(maps_db(),(string)$newUser['id']); } catch(Throwable $e) { error_log('Chat welcome: '.$e->getMessage()); }
        
        session_regenerate_id(true);
        $_SESSION['auth_time'] = microtime(true);
        $_SESSION['user_id'] = $newUser['id'];
        $_SESSION['username'] = $newUser['username'];
        $_SESSION['role'] = $newUser['role'];
        $_SESSION['full_name'] = $newUser['full_name'];
        $_SESSION['phone'] = $newUser['phone'];
        $_SESSION['email'] = $newUser['email'];
        $_SESSION['age'] = $newUser['age'];
        $_SESSION['avatar'] = $newUser['avatar'];
        
        try {
            require_once __DIR__ . '/mail_helper.php';
            $roleName = ($newUser['role'] === 'volunteer') ? 'მოხალისე' : 'შშმ პირი';
            send_templated_email($newUser['email'], 'welcome_email', [
                'full_name' => htmlspecialchars($newUser['full_name']),
                'role' => $roleName
            ]);
        } catch (Exception $e) {
            error_log("Failed to send welcome email: " . $e->getMessage());
        }
        
        $userSafe = $newUser;
        unset($userSafe['password_hash']);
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
                unset($userSafe['password_hash']);
            }
            echo json_encode([
                "logged_in" => true,
                "user" => $userSafe
            ]);
        } else {
            echo json_encode(["logged_in" => false]);
        }
        exit;
    } elseif ($action === 'logout') {
        $secureFlag = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https');
        
        setcookie('remember_user_id', '', time() - 3600, '/', $cookieDomain, $secureFlag, true);
        setcookie('remember_user_id', '', time() - 3600, '/', $cookieDomain, false, true);
        setcookie('remember_user_id', '', time() - 3600, '/');
        if (!empty($_SERVER['HTTP_HOST'])) {
            setcookie('remember_user_id', '', time() - 3600, '/', $_SERVER['HTTP_HOST']);
            setcookie('remember_user_id', '', time() - 3600, '/', '.' . $_SERVER['HTTP_HOST']);
        }
        
        $_SESSION = array();
        
        if (ini_get("session.use_cookies")) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000,
                $params["path"], $params["domain"],
                $params["secure"], $params["httponly"]
            );
            setcookie(session_name(), '', time() - 42000, '/');
        }
        
        @session_destroy();
        echo json_encode(["success" => true]);
        exit;
    } elseif ($action === 'delete_account') {
        $userId = $_SESSION['user_id'] ?? null;
        
        if (!$userId) {
            echo json_encode(["success" => false, "error" => "Unauthorized"]);
            exit;
        }
        
        $users = getUsers($usersFile);
        $found = false;
        $remainingUsers = [];
        
        foreach ($users as $u) {
            if (($u['id'] ?? '') === $userId) {
                $found = true;
                continue; // drop user from database
            }
            $remainingUsers[] = $u;
        }
        
        if ($found) {
            saveUsers($usersFile, $remainingUsers);
        }
        
        // Wipe session and cookies
        $secureFlag = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https');
        setcookie('remember_user_id', '', time() - 3600, '/', $cookieDomain, $secureFlag, true);
        setcookie('remember_user_id', '', time() - 3600, '/', $cookieDomain, false, true);
        setcookie('remember_user_id', '', time() - 3600, '/');
        if (!empty($_SERVER['HTTP_HOST'])) {
            setcookie('remember_user_id', '', time() - 3600, '/', $_SERVER['HTTP_HOST']);
            setcookie('remember_user_id', '', time() - 3600, '/', '.' . $_SERVER['HTTP_HOST']);
        }
        $_SESSION = array();
        if (ini_get("session.use_cookies")) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000,
                $params["path"], $params["domain"],
                $params["secure"], $params["httponly"]
            );
            setcookie(session_name(), '', time() - 42000, '/');
        }
        @session_destroy();
        
        echo json_encode(["success" => true, "message" => "Account deleted successfully"]);
        exit;
    }
}

echo json_encode(["success" => false, "error" => "Bad request"]);
