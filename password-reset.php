<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/session_helper.php';
header('Cache-Control: no-store');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
$en = ($_GET['lang'] ?? '') === 'en';
$tr = function ($ka, $english) use ($en) { return $en ? $english : $ka; };
if (empty($_SESSION['password_reset_csrf'])) $_SESSION['password_reset_csrf'] = bin2hex(random_bytes(32));
function reset_reply($data, $status = 200) { http_response_code($status); header('Content-Type: application/json; charset=utf-8'); echo json_encode($data, JSON_UNESCAPED_UNICODE); exit; }
if ($_SERVER['REQUEST_METHOD'] === 'GET' && ($_GET['mode'] ?? '') === 'csrf') reset_reply(['csrf'=>$_SESSION['password_reset_csrf']]);
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $raw = file_get_contents('php://input', false, null, 0, 16385);
    if ($raw === false || strlen($raw) > 16384) reset_reply(['success'=>false,'error'=>'Password reset request is too large'], 413);
    $input = json_decode($raw, true);
    if (!is_array($input)) reset_reply(['success'=>false,'error'=>'Invalid password reset request'], 400);
    $csrf = $input['csrf'] ?? '';
    if (!is_string($csrf) || !hash_equals($_SESSION['password_reset_csrf'], $csrf)) reset_reply(['success'=>false,'error'=>$tr('განაახლე გვერდი და სცადე ხელახლა.','Refresh this page and try again.')], 403);
    $action = $input['action'] ?? '';
    if (!in_array($action, ['request','complete'], true)) reset_reply(['success'=>false,'error'=>'Invalid action'], 400);
    $email = $input['email'] ?? '';
    if ($action === 'request' && (!is_string($email) || strlen($email) > 254 || !filter_var(trim($email), FILTER_VALIDATE_EMAIL))) reset_reply(['success'=>false,'error'=>$tr('მიუთითე სწორი ელფოსტა.','Enter a valid email address.')], 422);
    $token = $input['token'] ?? '';
    $password = $input['password'] ?? '';
    if ($action === 'complete' && (!is_string($token) || !preg_match('/\A[a-f0-9]{64}\z/', $token)
        || !is_string($password) || str_contains($password, "\0") || !maps_security_password_valid($password))) {
        reset_reply(['success'=>false,'error'=>$tr('ბმული უნდა იყოს სწორი, ახალი პაროლი კი მინიმუმ 10 სიმბოლოს შეიცავდეს.','Use a valid reset link and a new password of at least 10 characters.')], 422);
    }
    $pdo = null;
    $locked = false;
    $requestAcknowledgement = ['success'=>true,'message'=>$tr(
        'თუ ამ ელფოსტით ანგარიში არსებობს, აღდგენის ბმულს მიიღებ. შეამოწმე სპამის საქაღალდეც. შემდეგი ბმული რამდენიმე წუთის შემდეგ მოითხოვე.',
        'If an account uses this email, you will receive a reset link. Check your spam folder too. Wait a few minutes before requesting another link.'
    )];
    try {
        if ($action === 'request') {
            $email = strtolower(trim($email));
            $ipHash = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unknown');
            $emailHash = hash('sha256', $email);
            if (!maps_security_reserve('password-reset-request', [
                ['ip:' . $ipHash, 5, 900], ['email:' . $emailHash, 5, 3600],
            ])) reset_reply($requestAcknowledgement);
        } else {
            $quota = maps_security_public_budget('password-reset-confirmation', 20, 1200, 300);
            if ($quota === 429) reset_reply(['success'=>false,'error'=>$tr('ძალიან ბევრი მცდელობაა. სცადე მოგვიანებით.','Too many attempts. Try again later.')], 429);
            if ($quota !== 0) throw new RuntimeException('Reset quota unavailable');
        }
        $pdo = maps_db();
        $pdo->exec('CREATE TABLE IF NOT EXISTS password_reset_tokens (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, user_id VARCHAR(191) NULL, token_hash CHAR(64) NOT NULL, email_hash CHAR(64) NOT NULL, ip_hash CHAR(64) NOT NULL, created_at BIGINT NOT NULL, expires_at BIGINT NOT NULL, used_at BIGINT NULL, UNIQUE KEY token_hash (token_hash), KEY ip_created (ip_hash,created_at), KEY email_created (email_hash,created_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
        if ($action === 'request') {
            $now = time();
            $lock = 'imv_reset_' . substr($ipHash,0,40);
            $q=$pdo->prepare('SELECT GET_LOCK(?,5)'); $q->execute([$lock]); $locked=(bool)$q->fetchColumn();
            if (!$locked) throw new RuntimeException('Reset rate lock unavailable');
            $q=$pdo->prepare('SELECT COUNT(*) FROM password_reset_tokens WHERE (ip_hash=? AND created_at>?) OR (email_hash=? AND created_at>?)'); $q->execute([$ipHash,$now-900,$emailHash,$now-3600]);
            $limited=(int)$q->fetchColumn()>=5;
            $token=bin2hex(random_bytes(32)); $userId=null;
            if (!$limited) {
                $pdo->beginTransaction();
                $q=$pdo->prepare("SELECT id FROM users WHERE LOWER(JSON_UNQUOTE(JSON_EXTRACT(payload,'$.email')))=? LIMIT 2");
                $q->execute([$email]);
                $ids=$q->fetchAll(PDO::FETCH_COLUMN);
                if(count($ids)===1) {
                    // Lock by primary key so account deletion and email changes finish first.
                    $q=$pdo->prepare("SELECT LOWER(TRIM(JSON_UNQUOTE(JSON_EXTRACT(payload,'$.email')))) FROM users WHERE id=? FOR UPDATE");
                    $q->execute([$ids[0]]);
                    if ($q->fetchColumn()===$email) $userId=(string)$ids[0];
                }
                $q=$pdo->prepare('INSERT INTO password_reset_tokens (user_id,token_hash,email_hash,ip_hash,created_at,expires_at) VALUES (?,?,?,?,?,?)'); $q->execute([$userId,hash('sha256',$token),$emailHash,$ipHash,$now,$now+1800]);
                $pdo->commit();
            }
            $pdo->prepare('SELECT RELEASE_LOCK(?)')->execute([$lock]); $locked=false;
            if (!$limited && $userId !== null) {
                require_once __DIR__ . '/mail_helper.php';
                $url='https://inclusivemap.app/password-reset.php?mode=reset'.($en?'&lang=en':'').'#token='.$token;
                $body='<p>'.htmlspecialchars($tr('პაროლის შესაცვლელად გახსენი ბმული. ის მოქმედებს 30 წუთით და გამოიყენება ერთხელ.','Open the link to choose a new password. It expires in 30 minutes and can only be used once.')).'</p><p><a href="'.htmlspecialchars($url,ENT_QUOTES).'">'.htmlspecialchars($tr('პაროლის აღდგენა','Reset password')).'</a></p><p>'.htmlspecialchars($tr('თუ ეს შენ არ მოგითხოვია, შეგიძლია წერილი უგულებელყო. პაროლი უცვლელია.','If you did not request this, ignore this email. Your password has not changed.')).'</p>';
                if(!send_system_email($email,$tr('Inclusive Map — პაროლის აღდგენა','Inclusive Map — Password reset'),maps_email_layout($tr('პაროლის აღდგენა','Reset password'),$body))) error_log('Password reset email could not be delivered');
            }
            reset_reply($requestAcknowledgement);
        }
        $tokenHash = hash('sha256', $token);
        $q = $pdo->prepare('SELECT user_id FROM password_reset_tokens WHERE token_hash=? AND used_at IS NULL AND expires_at>?');
        $q->execute([$tokenHash, time()]);
        $userId = $q->fetchColumn();
        $expiredReply = ['success'=>false,'error'=>$tr('ბმული აღარ მოქმედებს. მოითხოვე ახალი ბმული.','This link is no longer valid. Request a new link.')];
        if (!is_string($userId) || $userId === '') reset_reply($expiredReply, 410);
        // Serialize this user update with existing MapsStore writes.
        $lock='ih_store_users';$q=$pdo->prepare('SELECT GET_LOCK(?,10)');$q->execute([$lock]);$locked=(bool)$q->fetchColumn();if(!$locked)throw new RuntimeException('User lock unavailable');
        $pdo->beginTransaction();
        $q=$pdo->prepare('SELECT payload FROM users WHERE id=? FOR UPDATE');
        $q->execute([$userId]);
        $user=json_decode((string)$q->fetchColumn(),true);
        $q=$pdo->prepare('SELECT * FROM password_reset_tokens WHERE token_hash=? FOR UPDATE');
        $q->execute([$tokenHash]);
        $row=$q->fetch(PDO::FETCH_ASSOC);
        if(!$user || !$row || $row['user_id']!==$userId || $row['used_at'] || (int)$row['expires_at']<=time()
            || (int)$row['created_at']<=(float)($user['password_changed_at']??0)
            || !hash_equals($row['email_hash'],hash('sha256',strtolower(trim($user['email']??''))))) {
            $pdo->rollBack();
            $pdo->prepare('SELECT RELEASE_LOCK(?)')->execute([$lock]);$locked=false;
            reset_reply($expiredReply, 410);
        }
        $user['password_hash']=password_hash($password,PASSWORD_DEFAULT);$user['password_changed_at']=microtime(true);unset($user['pending_email_change']);
        $q=$pdo->prepare('UPDATE users SET payload=? WHERE id=?');$q->execute([json_encode($user,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$row['user_id']]);
        $q=$pdo->prepare('UPDATE password_reset_tokens SET used_at=? WHERE user_id=? AND used_at IS NULL');$q->execute([time(),$row['user_id']]);
        $pdo->commit();$pdo->prepare('SELECT RELEASE_LOCK(?)')->execute([$lock]);$locked=false;
        reset_reply(['success'=>true,'message'=>$tr('პაროლი შეცვლილია. შედი ახალი პაროლით.','Your password was changed. Sign in with the new password.')]);
    } catch(Throwable $error) { if($pdo && $pdo->inTransaction())$pdo->rollBack();if($locked){$pdo->prepare('SELECT RELEASE_LOCK(?)')->execute([$lock]);$locked=false;}error_log('Password reset operation failed');reset_reply(['success'=>false,'error'=>$tr('ვერ შესრულდა. ცოტა ხანში სცადე ხელახლა.','Could not complete this request. Try again shortly.')],503); }
    finally { if($locked)$pdo->prepare('SELECT RELEASE_LOCK(?)')->execute([$lock]); }
}
$token=$_GET['token']??'';if(!is_string($token))$token='';$hasToken=preg_match('/^[a-f0-9]{64}$/D',$token)===1;
$isResetForm=$hasToken||($_GET['mode']??'')==='reset';
?><!doctype html><html lang="<?= $en?'en':'ka' ?>"><head><script src="/assets/js/button-feedback.js?v=<?= filemtime(__DIR__ . '/assets/js/button-feedback.js') ?>" defer></script><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title><?= $tr('პაროლის აღდგენა','Reset password') ?> · Inclusive Map</title><link rel="stylesheet" href="/assets/css/local-fonts-v2.css"><style>body{margin:0;background:#f4f8fa;color:#243746;font-family:'FiraGO',Arial,sans-serif;min-height:100dvh;display:grid;place-items:center}main{width:min(400px,calc(100vw - 64px));padding:28px;background:white;border-radius:16px;border:1px solid #e0e8ee}img{width:170px;max-height:60px;object-fit:contain}h1{font-size:22px;margin:26px 0 12px}p,label{font-size:14px;line-height:1.7}label{display:grid;gap:6px;margin:14px 0}input,button{font:inherit;box-sizing:border-box;width:100%;min-height:46px;border:1px solid #dce5eb;border-radius:9px;padding:11px;background:#f8fafc;color:inherit}button{background:#173a48;color:white;cursor:pointer}button:disabled{opacity:.6}a{color:#087fa6;line-height:1.7}#status{overflow-wrap:anywhere}#status.error{color:#b42318}:focus-visible{outline:3px solid #4aa6c9;outline-offset:3px}</style></head><body><main><a href="/"><img src="/images/logo-desktop-heart-20261014-opt.webp" alt="Inclusive Map" onerror="this.hidden=true"></a><h1><?= $tr('პაროლის აღდგენა','Reset password') ?></h1><form id="reset-form"><p><?= $isResetForm?$tr('აირჩიე ახალი პაროლი.','Choose a new password.'):$tr('მიუთითე ანგარიშის ელფოსტა.','Enter your account email address.') ?></p><?php if($isResetForm): ?><label><?= $tr('ახალი პაროლი — მინიმუმ 10 სიმბოლო','New password — at least 10 characters') ?><input id="password" type="password" minlength="10" maxlength="1024" autocomplete="new-password" required></label><label><?= $tr('გაიმეორე ახალი პაროლი','Repeat new password') ?><input id="confirmation" type="password" minlength="10" autocomplete="new-password" required></label><?php else: ?><label><?= $tr('ელფოსტა','Email') ?><input id="email" type="email" autocomplete="email" required></label><?php endif; ?><button id="submit" type="submit"><?= $isResetForm?$tr('პაროლის შეცვლა','Change password'):$tr('აღდგენის ბმულის მიღება','Get reset link') ?></button></form><p id="status" role="status" aria-live="polite"></p><?php if($isResetForm): ?><p><a href="/password-reset.php<?= $en?'?lang=en':'' ?>"><?= $tr('ახალი ბმულის მოთხოვნა','Request a new link') ?></a></p><?php endif; ?><a href="/<?= $en?'en/':'' ?>?sign_in=1"><?= $tr('შესვლაზე დაბრუნება','Back to sign in') ?></a></main><script>
const csrf=<?= json_encode($_SESSION['password_reset_csrf']) ?>;
const en=<?= $en?'true':'false' ?>,isResetForm=<?= $isResetForm?'true':'false' ?>;
const legacyToken=<?= json_encode($hasToken?$token:'') ?>;
const fragmentToken=new URLSearchParams(location.hash.slice(1)).get('token')||'';
const token=legacyToken||(isResetForm&&/^[a-f0-9]{64}$/.test(fragmentToken)?fragmentToken:'');
const cleanPath=location.pathname+(en?'?lang=en':'');
if(isResetForm){
    history.replaceState(null,'',cleanPath+(token?(en?'&':'?')+'mode=reset':''));
    if(!token){
        document.getElementById('reset-form').hidden=true;
        document.getElementById('status').textContent=en?'This reset link is incomplete. Request a new link.':'აღდგენის ბმული არასრულია. მოითხოვე ახალი ბმული.';
    }
}
document.getElementById('reset-form').onsubmit=async event=>{event.preventDefault();const button=document.getElementById('submit'),status=document.getElementById('status');status.className='';if(token&&document.getElementById('password').value!==document.getElementById('confirmation').value){status.className='error';document.getElementById('confirmation').setAttribute('aria-invalid','true');status.textContent=en?'The passwords do not match.':'პაროლები ერთმანეთს არ ემთხვევა.';document.getElementById('confirmation').focus();return;}button.disabled=true;button.setAttribute('aria-busy','true');button.textContent=en?'Please wait…':'დაელოდე…';try{const data=token?{action:'complete',csrf,token,password:document.getElementById('password').value}:{action:'request',csrf,email:document.getElementById('email').value};const response=await fetch(cleanPath,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}),result=await response.json();if(!response.ok||!result.success)throw Error(result.error);status.textContent=result.message;document.getElementById('reset-form').hidden=true;history.replaceState(null,'',cleanPath);}catch(error){status.className='error';status.textContent=error.message|| (en?'Try again.':'სცადე ხელახლა.');button.disabled=false;button.removeAttribute('aria-busy');button.textContent=token?(en?'Change password':'პაროლის შეცვლა'):(en?'Get reset link':'აღდგენის ბმულის მიღება');}};
document.getElementById('reset-form').addEventListener('invalid',event=>{const status=document.getElementById('status');status.className='error';status.textContent=event.target.validationMessage;event.target.setAttribute('aria-invalid','true');},true);
document.getElementById('reset-form').addEventListener('input',event=>{event.target.removeAttribute('aria-invalid');document.getElementById('status').textContent='';});
</script></body></html>
