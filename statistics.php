<?php
$is_en=($_GET['lang']??'')==='en';
$sitePageSlug='statistics';$statisticsStandalone=true;
header('X-Frame-Options: SAMEORIGIN');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
?>
<!doctype html><html lang="<?= $is_en?'en':'ka' ?>"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title><?= $is_en?'Accessibility statistics':'ხელმისაწვდომობის სტატისტიკა' ?> | Inclusive Map</title>
<link rel="icon" href="/favicon.ico?v=20261112">
<link rel="stylesheet" href="/assets/css/mobile-input-safety.css?v=<?= filemtime(__DIR__.'/assets/css/mobile-input-safety.css') ?>">
<link rel="stylesheet" href="/assets/css/local-fonts-v2.css?v=20261014">
<link rel="stylesheet" href="/assets/css/business-page.css?v=<?= filemtime(__DIR__.'/assets/css/business-page.css') ?>">
<link rel="stylesheet" href="/assets/css/legal-pages.css?v=<?= filemtime(__DIR__.'/assets/css/legal-pages.css') ?>">
<link rel="stylesheet" href="/assets/css/city-statistics.css?v=<?= filemtime(__DIR__.'/assets/css/city-statistics.css') ?>">
<link rel="stylesheet" href="/assets/css/statistics-page.css?v=<?= filemtime(__DIR__.'/assets/css/statistics-page.css') ?>">
<script src="/assets/js/button-feedback.js?v=<?= filemtime(__DIR__.'/assets/js/button-feedback.js') ?>" defer></script>
<script src="/assets/js/city-statistics.js?v=<?= filemtime(__DIR__.'/assets/js/city-statistics.js') ?>" defer></script>
</head><body class="biz-page site-info-page statistics-page">
<?php $siteNavPart='header';include __DIR__.'/views/public/site-info-nav.php'; ?>
<main class="site-info-layout">
<?php $siteNavPart='side';include __DIR__.'/views/public/site-info-nav.php'; ?>
<div class="site-info-main statistics-main"><?php include __DIR__.'/views/public/drawer/statistics.php'; ?></div>
</main>
<footer class="biz-footer legal-footer"><div><a href="<?= $is_en?'/en':'/' ?>">Inclusive Map</a><span>© <?= date('Y') ?> Inclusive International Hub</span></div><nav><a href="<?= $is_en?'/en/privacy':'/privacy' ?>"><?= $is_en?'Privacy':'კონფიდენციალურობა' ?></a><a href="<?= $is_en?'/en/contact':'/contact' ?>"><?= $is_en?'Contact':'კონტაქტი' ?></a></nav></footer>
<script>const nav=document.querySelector('.biz-nav'),toggle=document.querySelector('.biz-menu-toggle');toggle.addEventListener('click',()=>{const open=nav.classList.toggle('is-menu-open');toggle.setAttribute('aria-expanded',String(open))});document.addEventListener('keydown',e=>{if(e.key==='Escape'){nav.classList.remove('is-menu-open');toggle.setAttribute('aria-expanded','false')}});</script>
</body></html>
