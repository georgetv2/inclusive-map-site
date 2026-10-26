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
    $decoded = json_decode(file_get_contents('php://input'), true);
    $input = is_array($decoded) ? $decoded : [];
    if (!hash_equals($_SESSION['password_reset_csrf'], (string)($input['csrf'] ?? ''))) reset_reply(['success'=>false,'error'=>$tr('განაახლე გვერდი და სცადე ხელახლა.','Refresh this page and try again.')], 403);
    $action = $input['action'] ?? '';
    if (!in_array($action, ['request','complete'], true)) reset_reply(['success'=>false,'error'=>'Invalid action'], 400);
    if ($action === 'request' && !filter_var($input['email'] ?? '', FILTER_VALIDATE_EMAIL)) reset_reply(['success'=>false,'error'=>$tr('მიუთითე სწორი ელფოსტა.','Enter a valid email address.')], 422);
    if ($action === 'complete' && (!preg_match('/^[a-f0-9]{64}$/D', (string)($input['token'] ?? '')) || strlen((string)($input['password'] ?? '')) < 10 || strlen((string)($input['password'] ?? '')) > 1024)) reset_reply(['success'=>false,'error'=>$tr('ბმული უნდა იყოს სწორი, ახალი პაროლი კი მინიმუმ 10 სიმბოლოს შეიცავდეს.','Use a valid reset link and a new password of at least 10 characters.')], 422);
    $pdo = null;
    $locked = false;
    try {
    $pdo = maps_db();
    $pdo->exec('CREATE TABLE IF NOT EXISTS password_reset_tokens (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, user_id VARCHAR(191) NULL, token_hash CHAR(64) NOT NULL, email_hash CHAR(64) NOT NULL, ip_hash CHAR(64) NOT NULL, created_at BIGINT NOT NULL, expires_at BIGINT NOT NULL, used_at BIGINT NULL, UNIQUE KEY token_hash (token_hash), KEY ip_created (ip_hash,created_at), KEY email_created (email_hash,created_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
        if ($action === 'request') {
            $email = strtolower(trim($input['email'])); $now = time();
            $ipHash = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unknown'); $emailHash = hash('sha256', $email);
            $lock = 'imv_reset_' . substr($ipHash,0,40);
            $q=$pdo->prepare('SELECT GET_LOCK(?,5)'); $q->execute([$lock]); $locked=(bool)$q->fetchColumn();
            if (!$locked) throw new RuntimeException('Reset rate lock unavailable');
            $q=$pdo->prepare('SELECT COUNT(*) FROM password_reset_tokens WHERE (ip_hash=? AND created_at>?) OR (email_hash=? AND created_at>?)'); $q->execute([$ipHash,$now-900,$emailHash,$now-3600]);
            $limited=(int)$q->fetchColumn()>=5;
            $token=bin2hex(random_bytes(32)); $userId=null;
            if (!$limited) {
                $q=$pdo->prepare("SELECT id FROM users WHERE LOWER(JSON_UNQUOTE(JSON_EXTRACT(payload,'$.email')))=? LIMIT 2"); $q->execute([$email]); $ids=$q->fetchAll(PDO::FETCH_COLUMN); if(count($ids)===1)$userId=(string)$ids[0];
                $q=$pdo->prepare('INSERT INTO password_reset_tokens (user_id,token_hash,email_hash,ip_hash,created_at,expires_at) VALUES (?,?,?,?,?,?)'); $q->execute([$userId,hash('sha256',$token),$emailHash,$ipHash,$now,$now+1800]);
            }
            $pdo->prepare('SELECT RELEASE_LOCK(?)')->execute([$lock]); $locked=false;
            if (!$limited && $userId !== null) {
                require_once __DIR__ . '/mail_helper.php';
                $url='https://inclusivemap.app/password-reset.php?token='.$token.($en?'&lang=en':'');
                $body='<p>'.htmlspecialchars($tr('პაროლის შესაცვლელად გახსენი ბმული. ის მოქმედებს 30 წუთით და გამოიყენება ერთხელ.','Open the link to choose a new password. It expires in 30 minutes and can only be used once.')).'</p><p><a href="'.htmlspecialchars($url,ENT_QUOTES).'">'.htmlspecialchars($tr('პაროლის აღდგენა','Reset password')).'</a></p><p>'.htmlspecialchars($tr('თუ ეს შენ არ მოგითხოვია, შეგიძლია წერილი უგულებელყო. პაროლი უცვლელია.','If you did not request this, ignore this email. Your password has not changed.')).'</p>';
                if(!send_system_email($email,$tr('Inclusive Map — პაროლის აღდგენა','Inclusive Map — Password reset'),maps_email_layout($tr('პაროლის აღდგენა','Reset password'),$body))) error_log('Password reset email could not be delivered');
            }
            reset_reply(['success'=>true,'message'=>$tr('თუ ამ ელფოსტით ანგარიში არსებობს, აღდგენის ბმულს მიიღებ. შეამოწმე სპამის საქაღალდეც. შემდეგი ბმული რამდენიმე წუთის შემდეგ მოითხოვე.','If an account uses this email, you will receive a reset link. Check your spam folder too. Wait a few minutes before requesting another link.')]);
        }
        // Serialize this user update with existing MapsStore writes.
        $lock='ih_store_users';$q=$pdo->prepare('SELECT GET_LOCK(?,10)');$q->execute([$lock]);$locked=(bool)$q->fetchColumn();if(!$locked)throw new RuntimeException('User lock unavailable');
        $pdo->beginTransaction();
        $q=$pdo->prepare('SELECT * FROM password_reset_tokens WHERE token_hash=? FOR UPDATE');$q->execute([hash('sha256',$input['token'])]);$row=$q->fetch(PDO::FETCH_ASSOC);
        if(!$row || !$row['user_id'] || $row['used_at'] || (int)$row['expires_at']<time()) { $pdo->rollBack();$pdo->prepare('SELECT RELEASE_LOCK(?)')->execute([$lock]);$locked=false;reset_reply(['success'=>false,'error'=>$tr('ბმული ვადაგასულია ან უკვე გამოყენებულია. მოითხოვე ახალი ბმული.','This link expired or was already used. Request a new link.')],410); }
        $q=$pdo->prepare('SELECT payload FROM users WHERE id=? FOR UPDATE');$q->execute([$row['user_id']]);$user=json_decode((string)$q->fetchColumn(),true);
        if(!$user || hash('sha256',strtolower(trim($user['email']??'')))!==$row['email_hash'])throw new RuntimeException('Reset account changed');
        $user['password_hash']=password_hash($input['password'],PASSWORD_DEFAULT);$user['password_changed_at']=microtime(true);
        $q=$pdo->prepare('UPDATE users SET payload=? WHERE id=?');$q->execute([json_encode($user,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$row['user_id']]);
        $q=$pdo->prepare('UPDATE password_reset_tokens SET used_at=? WHERE user_id=? AND used_at IS NULL');$q->execute([time(),$row['user_id']]);
        $pdo->commit();$pdo->prepare('SELECT RELEASE_LOCK(?)')->execute([$lock]);$locked=false;
        reset_reply(['success'=>true,'message'=>$tr('პაროლი შეცვლილია. შედი ახალი პაროლით.','Your password was changed. Sign in with the new password.')]);
    } catch(Throwable $error) { if($pdo && $pdo->inTransaction())$pdo->rollBack();if($locked){$pdo->prepare('SELECT RELEASE_LOCK(?)')->execute([$lock]);$locked=false;}error_log('Password reset operation failed');reset_reply(['success'=>false,'error'=>$tr('ვერ შესრულდა. ცოტა ხანში სცადე ხელახლა.','Could not complete this request. Try again shortly.')],503); }
    finally { if($locked)$pdo->prepare('SELECT RELEASE_LOCK(?)')->execute([$lock]); }
}
$token=(string)($_GET['token']??'');$hasToken=preg_match('/^[a-f0-9]{64}$/D',$token)===1;
?><!doctype html><html lang="<?= $en?'en':'ka' ?>"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title><?= $tr('პაროლის აღდგენა','Reset password') ?> · Inclusive Map</title><link rel="stylesheet" href="/assets/css/local-fonts-v2.css"><style>body{margin:0;background:#f4f8fa;color:#243746;font-family:'FiraGO',Arial,sans-serif;min-height:100dvh;display:grid;place-items:center}main{width:min(400px,calc(100vw - 64px));padding:28px;background:white;border-radius:16px;border:1px solid #e0e8ee}img{width:170px;max-height:60px;object-fit:contain}h1{font-size:22px;margin:26px 0 12px}p,label{font-size:14px;line-height:1.7}label{display:grid;gap:6px;margin:14px 0}input,button{font:inherit;box-sizing:border-box;width:100%;min-height:46px;border:1px solid #dce5eb;border-radius:9px;padding:11px;background:#f8fafc;color:inherit}button{background:#173a48;color:white;cursor:pointer}button:disabled{opacity:.6}a{color:#087fa6;line-height:1.7}#status{overflow-wrap:anywhere}#status.error{color:#b42318}:focus-visible{outline:3px solid #4aa6c9;outline-offset:3px}</style></head><body><main><a href="/"><img src="/images/logo-desktop-heart-20261014-opt.webp" alt="Inclusive Map" onerror="this.hidden=true"></a><h1><?= $tr('პაროლის აღდგენა','Reset password') ?></h1><form id="reset-form"><p><?= $hasToken?$tr('აირჩიე ახალი პაროლი.','Choose a new password.'):$tr('მიუთითე ანგარიშის ელფოსტა.','Enter your account email address.') ?></p><?php if($hasToken): ?><label><?= $tr('ახალი პაროლი — მინიმუმ 10 სიმბოლო','New password — at least 10 characters') ?><input id="password" type="password" minlength="10" maxlength="1024" autocomplete="new-password" required></label><label><?= $tr('გაიმეორე ახალი პაროლი','Repeat new password') ?><input id="confirmation" type="password" minlength="10" autocomplete="new-password" required></label><?php else: ?><label><?= $tr('ელფოსტა','Email') ?><input id="email" type="email" autocomplete="email" required></label><?php endif; ?><button id="submit" type="submit"><?= $hasToken?$tr('პაროლის შეცვლა','Change password'):$tr('აღდგენის ბმულის მიღება','Get reset link') ?></button></form><p id="status" role="status" aria-live="polite"></p><?php if($token): ?><p><a href="/password-reset.php<?= $en?'?lang=en':'' ?>"><?= $tr('ახალი ბმულის მოთხოვნა','Request a new link') ?></a></p><?php endif; ?><a href="/<?= $en?'en/':'' ?>?sign_in=1"><?= $tr('შესვლაზე დაბრუნება','Back to sign in') ?></a></main><script>
const csrf=<?= json_encode($_SESSION['password_reset_csrf']) ?>,token=<?= json_encode($hasToken?$token:'') ?>,en=<?= $en?'true':'false' ?>;
document.getElementById('reset-form').onsubmit=async event=>{event.preventDefault();const button=document.getElementById('submit'),status=document.getElementById('status');status.className='';if(token&&document.getElementById('password').value!==document.getElementById('confirmation').value){status.className='error';document.getElementById('confirmation').setAttribute('aria-invalid','true');status.textContent=en?'The passwords do not match.':'პაროლები ერთმანეთს არ ემთხვევა.';document.getElementById('confirmation').focus();return;}button.disabled=true;button.setAttribute('aria-busy','true');button.textContent=en?'Please wait…':'დაელოდე…';try{const data=token?{action:'complete',csrf,token,password:document.getElementById('password').value}:{action:'request',csrf,email:document.getElementById('email').value};const response=await fetch(location.pathname+location.search,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}),result=await response.json();if(!response.ok||!result.success)throw Error(result.error);status.textContent=result.message;document.getElementById('reset-form').hidden=true;history.replaceState(null,'',location.pathname+(en?'?lang=en':''));}catch(error){status.className='error';status.textContent=error.message|| (en?'Try again.':'სცადე ხელახლა.');button.disabled=false;button.removeAttribute('aria-busy');button.textContent=token?(en?'Change password':'პაროლის შეცვლა'):(en?'Get reset link':'აღდგენის ბმულის მიღება');}};
document.getElementById('reset-form').addEventListener('invalid',event=>{const status=document.getElementById('status');status.className='error';status.textContent=event.target.validationMessage;event.target.setAttribute('aria-invalid','true');},true);
document.getElementById('reset-form').addEventListener('input',event=>{event.target.removeAttribute('aria-invalid');document.getElementById('status').textContent='';});
</script></body></html>
