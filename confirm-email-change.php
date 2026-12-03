<?php
declare(strict_types=1);
require_once __DIR__ . '/security-controls.php';
header('Cache-Control: private, no-store');
header('Referrer-Policy: no-referrer');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($post) {
    $status = maps_security_public_budget('email-change-confirmation', 20, 1200, 300);
    if ($status !== 0) {
        http_response_code($status);
        header('Content-Type: text/plain; charset=utf-8');
        exit('სცადეთ მოგვიანებით. / Please try again later.');
    }
    $contentType = strtolower(trim(explode(';', (string)($_SERVER['CONTENT_TYPE'] ?? ''), 2)[0]));
    if ($contentType !== 'application/x-www-form-urlencoded') {
        http_response_code(415);
        exit('Unsupported form format.');
    }
    $maxBytes = 4096;
    $body = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
    if ($body === false || strlen($body) > $maxBytes || (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $maxBytes) {
        http_response_code(413);
        exit('Form is too large.');
    }
}
require_once __DIR__ . '/session_helper.php';
$providedToken = $post && array_key_exists('token', $_POST) ? $_POST['token'] : ($_GET['token'] ?? '');
$token = is_string($providedToken) ? $providedToken : '';
$valid = (bool)preg_match('/^[a-f0-9]{64}$/D', $token);
$fragmentFlow = !$post && !$valid && ($_GET['mode'] ?? '') === 'confirm';
if (empty($_SESSION['email_change_csrf'])) $_SESSION['email_change_csrf'] = bin2hex(random_bytes(24));
$confirmMessage = 'დაადასტურეთ ახალი ელფოსტა. / Confirm your new email address.';
$message = $valid ? $confirmMessage : 'ბმული არასწორია. / Invalid link.';
$complete = false;
if ($post) {
    if (!$valid || !is_string($_POST['csrf'] ?? null) || !hash_equals($_SESSION['email_change_csrf'], $_POST['csrf'])) {
        http_response_code(403);
        $message = 'განაახლეთ გვერდი და სცადეთ ხელახლა. / Reload the page and retry.';
    } else {
        try {
            require_once __DIR__ . '/db_bridge.php';
            require_once __DIR__ . '/profile-email-change.php';
            $result = maps_profile_email_confirm($token);
            $complete = true;
            $message = 'ელფოსტა დადასტურებულია. შედით ახალი ელფოსტით. / Email confirmed. Sign in with your new email.';
            unset($_SESSION['email_change_csrf']);
            try {
                require_once __DIR__ . '/mail_helper.php';
                send_system_email($result['old_email'], 'Inclusive Map — Email address changed', maps_email_layout('ელფოსტა შეიცვალა / Email changed', '<p>თქვენი ანგარიშის ელფოსტა შეიცვალა. თუ ეს თქვენ არ გაგიკეთებიათ, დაუკავშირდით ადმინისტრაციას.</p><p>Your account email was changed. Contact our team if you did not request this change.</p>'));
            } catch (Throwable $error) { error_log('Email-change notification unavailable'); }
        } catch (Throwable $error) {
            http_response_code($error instanceof DomainException ? 400 : 503);
            $message = $error instanceof DomainException ? $error->getMessage() : 'სცადეთ მოგვიანებით. / Please try again later.';
        }
    }
}
?><!doctype html><html lang="ka"><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ელფოსტის დადასტურება · Inclusive Map</title><link rel="stylesheet" href="/assets/css/local-fonts-v2.css"><style>body{font-family:FiraGO,Arial,sans-serif;max-width:440px;margin:12vh auto;padding:24px;line-height:1.7}button{font:inherit;padding:12px 18px;background:#352db2;color:white;border:0;border-radius:8px}a{color:#352db2}</style><main>
<h1>ელფოსტის დადასტურება</h1>
<p id="confirmation-status"><?= htmlspecialchars($message, ENT_QUOTES, 'UTF-8') ?></p>
<?php if (($valid || $fragmentFlow) && !$complete): ?>
<form method="post" action="/confirm-email-change.php" id="email-confirmation"<?= $fragmentFlow ? ' hidden' : '' ?>>
    <input type="hidden" name="csrf" value="<?= htmlspecialchars($_SESSION['email_change_csrf'], ENT_QUOTES, 'UTF-8') ?>">
    <input type="hidden" name="token" value="<?= $valid ? htmlspecialchars($token, ENT_QUOTES, 'UTF-8') : '' ?>">
    <button>დადასტურება / Confirm</button>
</form>
<?php endif; ?>
<p><a href="/?sign_in=1">შესვლა / Sign in</a></p>
</main>
<?php if ($fragmentFlow || (!$post && $valid)): ?>
<script>
const form = document.getElementById('email-confirmation');
const fragmentFlow = <?= $fragmentFlow ? 'true' : 'false' ?>;
if (fragmentFlow) {
    const token = new URLSearchParams(location.hash.slice(1)).get('token') || '';
    if (token.length === 64 && /^[a-f0-9]+$/.test(token)) {
        form.elements.namedItem('token').value = token;
        document.getElementById('confirmation-status').textContent = <?= json_encode($confirmMessage, JSON_HEX_TAG | JSON_UNESCAPED_UNICODE) ?>;
        form.hidden = false;
    }
}
history.replaceState(null, '', fragmentFlow ? '?mode=confirm' : location.pathname);
</script>
<?php endif; ?>
</html>
