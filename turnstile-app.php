<?php
require_once __DIR__.'/turnstile-helper.php';
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
$action = $_GET['action'] ?? '';
if (!in_array($action, ['login','register'], true)) { http_response_code(400); exit; }
$siteKey = imv_turnstile_config()['site_key'];
$backgroundBridge = ($_GET['bridge'] ?? '') === '2';
?>
<!doctype html><html lang="ka"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>უსაფრთხოების შემოწმება</title>
<style>body{font:16px system-ui;color:#172937;background:#f6fafc;margin:0;padding:24px;display:grid;place-content:center;min-height:70vh;box-sizing:border-box}main{max-width:100%;text-align:center}h1{font-size:20px}p{font-size:14px;line-height:1.6}button{border:1px solid #0089c5;border-radius:12px;padding:12px;color:#0089c5;background:white}</style>
<script>
function showInteraction(){<?php if ($backgroundBridge): ?>location.href='inclusivemap-turnstile://interact';<?php endif; ?>}
function turnstileReady(){turnstile.render('#check',{
sitekey:<?= json_encode($siteKey) ?>,action:<?= json_encode($action) ?>,size:'flexible',appearance:'interaction-only',
callback:function(token){location.href='inclusivemap-turnstile://complete?token='+encodeURIComponent(token)},
'before-interactive-callback':showInteraction,
'error-callback':function(){document.getElementById('status').textContent='შემოწმება ვერ დასრულდა. სცადეთ ხელახლა.';showInteraction();return true},
'timeout-callback':showInteraction,
'expired-callback':function(){turnstile.reset()}
})}
</script>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=turnstileReady&amp;render=explicit" async defer></script></head>
<body><main><h1>უსაფრთხოების შემოწმება</h1><p id="status" role="status">გთხოვთ, დაელოდოთ შემოწმებას.</p><div id="check"></div><p><button onclick="location.reload()">ხელახლა ცდა</button></p></main></body></html>
