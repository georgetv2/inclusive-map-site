<?php
// Registration challenges are bound to the existing PHP session. No raw password or OTP is stored.
function imv_ev_rate(string $key, int $maximum, int $window = 3600, ?int $now = null): void {
    $now = $now ?? time();
    $directory = sys_get_temp_dir() . '/imv-email-verification-' . substr(hash('sha256', __DIR__), 0, 16);
    if (!is_dir($directory) && !@mkdir($directory, 0700) && !is_dir($directory)) throw new RuntimeException('Verification unavailable');
    $file = @fopen($directory . '/' . hash('sha256', $key) . '.json', 'c+');
    if (!$file || !flock($file, LOCK_EX)) throw new RuntimeException('Verification unavailable');
    try {
        $record = json_decode(stream_get_contents($file), true);
        if (!is_array($record) || ($record['until'] ?? 0) <= $now) $record = ['until' => $now + $window, 'count' => 0];
        if ($record['count'] >= $maximum) throw new DomainException('ძალიან ბევრი მცდელობაა. მოგვიანებით სცადე. / Too many attempts. Try again later.');
        $record['count']++; rewind($file); ftruncate($file, 0); fwrite($file, json_encode($record)); fflush($file);
    } finally { flock($file, LOCK_UN); fclose($file); }
}
function imv_ev_mask(string $email): string {
    [$name, $domain] = explode('@', $email, 2);
    return substr($name, 0, 1) . '***@' . $domain;
}
function imv_ev_public(array $challenge, ?int $now = null): array {
    $now = $now ?? time();
    return ['success' => true, 'verification_required' => true, 'challenge' => $challenge['token'],
        'email_hint' => imv_ev_mask($challenge['user']['email']), 'expires_in' => max(0, $challenge['expires'] - $now),
        'retry_after' => max(0, $challenge['sent'] + 60 - $now),
        'error' => 'რეგისტრაციის დასასრულებლად დაადასტურე ელფოსტა. / Verify your email to finish registration.'];
}
function imv_ev_issue(array $user, string $ip, ?callable $send = null, ?int $now = null, ?array $previous = null): array {
    $now = $now ?? time();
    if ($previous && $previous['sent'] + 60 > $now) throw new DomainException('ახალი კოდის მოთხოვნამდე მოიცადე 60 წამი. / Wait 60 seconds before resending.');
    imv_ev_rate('mail:' . strtolower($user['email']), 5, 3600, $now);
    imv_ev_rate('send-ip:' . $ip, 30, 3600, $now);
    $code = (string)random_int(10000000, 99999999);
    $salt = bin2hex(random_bytes(24));
    $challenge = ['token' => bin2hex(random_bytes(24)), 'salt' => $salt,
        'hash' => hash('sha256', $salt . $code), 'attempts' => 0, 'sent' => $now,
        'expires' => $now + 600, 'started' => $previous['started'] ?? $now, 'user' => $user];
    if ($send === null) {
        $send = static function (string $email, string $otp): bool {
            require_once __DIR__ . '/mail_helper.php';
            $content = '<p>რეგისტრაციის დასასრულებლად შეიყვანე ეს კოდი საიტზე ან აპში.</p>'
                . '<p>Enter this code on the website or in the app to finish registration.</p>'
                . '<p style="font-size:32px;font-weight:bold;letter-spacing:6px;color:#292928">' . $otp . '</p>'
                . '<p>კოდი მოქმედებს 10 წუთი და გამოიყენება ერთხელ. არავის გაუზიარო.</p>'
                . '<p>This code expires in 10 minutes and can be used once. Do not share it.</p>'
                . '<p>თუ რეგისტრაცია არ მოგითხოვია, უგულებელყავი ეს წერილი. / If you did not request registration, ignore this email.</p>';
            return send_system_email($email, 'Inclusive Map - ელფოსტის დადასტურება / Verify your email', maps_email_layout('ელფოსტის დადასტურება / Verify your email', $content));
        };
    }
    if (!$send($user['email'], $code)) throw new RuntimeException('კოდი ვერ გაიგზავნა. გადაამოწმე ელფოსტა და სცადე ხელახლა. / Could not send the code. Check your email and retry.');
    return $challenge;
}
function imv_ev_check(array &$challenge, string $token, string $code, string $ip, ?int $now = null): array {
    $now = $now ?? time();
    if (!isset($challenge['token']) || !hash_equals($challenge['token'], $token)) throw new DomainException('დადასტურების სესია შეიცვალა. დაიწყე რეგისტრაცია თავიდან. / Restart registration.');
    if ($challenge['expires'] <= $now || $challenge['started'] + 1800 <= $now) throw new DomainException('კოდს ვადა გაუვიდა. მოითხოვე ახალი კოდი. / This code expired. Request a new code.');
    if ($challenge['attempts'] >= 5) throw new DomainException('მცდელობების ლიმიტი ამოიწურა. მოითხოვე ახალი კოდი. / Attempt limit reached. Request a new code.');
    imv_ev_rate('check-ip:' . $ip, 100, 3600, $now);
    $challenge['attempts']++;
    if (!preg_match('/^[0-9]{8}$/D', $code) || !hash_equals($challenge['hash'], hash('sha256', $challenge['salt'] . $code))) throw new DomainException('კოდი არასწორია. სცადე ხელახლა. / Incorrect code. Try again.');
    return $challenge['user'];
}
function imv_ev_complete(array $user, bool $emailVerified = true): array {
    $db = maps_db();
    $lock = $db->prepare('SELECT GET_LOCK(?,10)'); $lock->execute(['ih_store_users']);
    if (!$lock->fetchColumn()) throw new RuntimeException('Registration is busy. Please retry.');
    try {
        $users = $db->query('SELECT payload FROM users')->fetchAll(PDO::FETCH_COLUMN);
        if (!empty($user['_facebook_link'])) {
            $facebookId=(string)$user['_facebook_link'];$match=null;
            foreach($users as $raw){$row=json_decode($raw,true)?:[];if(($row['facebook_id']??'')===$facebookId&&(string)($row['id']??'')!==(string)$user['id'])throw new DomainException('Facebook ანგარიში უკვე დაკავშირებულია. / Facebook account already linked.');if((string)($row['id']??'')===(string)$user['id']&&strtolower(trim((string)($row['email']??'')))===$user['email'])$match=$row;}
            if(!$match||(!empty($match['facebook_id'])&&$match['facebook_id']!==$facebookId))throw new DomainException('ანგარიშის დაკავშირება ვერ მოხერხდა. / Could not link account.');
            $match['facebook_id']=$facebookId;if(empty($match['avatar'])&&!empty($user['_facebook_picture']))$match['avatar']=$user['_facebook_picture'];
            $query=$db->prepare('UPDATE users SET payload=? WHERE id=?');$query->execute([json_encode($match,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$match['id']]);
            unset($_SESSION['email_verification'],$_SESSION['verified_facebook_registration']);session_regenerate_id(true);$_SESSION['auth_time']=microtime(true);
            foreach(['id'=>'user_id','username'=>'username','role'=>'role','full_name'=>'full_name','phone'=>'phone','email'=>'email','age'=>'age','avatar'=>'avatar'] as $field=>$key)$_SESSION[$key]=$match[$field]??'';
            unset($match['password_hash']);return ['success'=>true,'user'=>$match];
        }

        foreach ($users as $raw) {
            $existing = json_decode($raw, true) ?: [];
            if (!empty($user['facebook_id']) && ($existing['facebook_id'] ?? '') === $user['facebook_id']) throw new DomainException('Facebook ანგარიში უკვე დაკავშირებულია. / Facebook account already linked.');
            if (strtolower(trim($existing['email'] ?? '')) === $user['email']) throw new DomainException('ეს ელფოსტა უკვე რეგისტრირებულია. შედი ანგარიშში. / Email already registered. Please sign in.');
            if (strtolower($existing['username'] ?? '') === strtolower($user['username'])) throw new DomainException('მომხმარებლის სახელი დაკავებულია. დაიწყე რეგისტრაცია თავიდან. / Username taken. Restart registration.');
        }
        if ($emailVerified) $user['email_verified_at'] = gmdate('c');
        $query = $db->prepare('INSERT INTO users(id,payload,username,role) VALUES(?,?,?,?)');
        $query->execute([$user['id'], json_encode($user, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), $user['username'], $user['role']]);
    } finally { $release = $db->prepare('SELECT RELEASE_LOCK(?)'); $release->execute(['ih_store_users']); }
    unset($_SESSION['email_verification'], $_SESSION['verified_facebook_registration']);
    session_regenerate_id(true); $_SESSION['auth_time'] = microtime(true);
    foreach (['id' => 'user_id', 'username' => 'username', 'role' => 'role', 'full_name' => 'full_name', 'phone' => 'phone', 'email' => 'email', 'age' => 'age', 'avatar' => 'avatar'] as $field => $key) $_SESSION[$key] = $user[$field] ?? '';
    try { require_once __DIR__ . '/admin-chat-service.php'; ac_onboard($db, (string)$user['id']); } catch (Throwable $e) { error_log('Verified registration onboarding failed'); }
    try { require_once __DIR__ . '/mail_helper.php'; send_templated_email($user['email'], 'welcome_email', ['full_name' => htmlspecialchars($user['full_name']), 'role' => $user['role'] === 'volunteer' ? 'მოხალისე' : 'შშმ პირი']); } catch (Throwable $e) { error_log('Verified registration welcome email failed'); }
    unset($user['password_hash']); return ['success' => true, 'user' => $user];
}
