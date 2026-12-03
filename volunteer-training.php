<?php
require_once __DIR__.'/session_helper.php';
$en=($_GET['lang']??'')==='en';
header('Cache-Control: private, no-store');header('X-Frame-Options: SAMEORIGIN');header('X-Content-Type-Options: nosniff');
?>
<!doctype html><html lang="<?= $en?'en':'ka' ?>"><head><script src="/assets/js/button-feedback.js?v=<?= filemtime(__DIR__ . '/assets/js/button-feedback.js') ?>" defer></script><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title><?= $en?'Volunteer orientation':'მოხალისის მომზადება' ?> | Inclusive Map</title><link rel="icon" href="/favicon.ico?v=20261112"><link rel="stylesheet" href="/assets/css/local-fonts-v2.css"><link rel="stylesheet" href="/assets/css/volunteer-training.css?v=<?= filemtime(__DIR__.'/assets/css/volunteer-training.css') ?>"><link rel="stylesheet" href="/assets/css/volunteer-practice.css?v=<?= filemtime(__DIR__.'/assets/css/volunteer-practice.css') ?>"><script src="/assets/js/volunteer-practice.js?v=<?= filemtime(__DIR__.'/assets/js/volunteer-practice.js') ?>" defer></script><script src="/assets/js/volunteer-training.js?v=<?= filemtime(__DIR__.'/assets/js/volunteer-training.js') ?>" defer></script></head>
<body<?= isset($_GET['embed']) ? ' class="vt-embedded"' : '' ?>><header class="vt-header"><img src="/images/logo-desktop-heart-20261014-opt.webp" alt="Inclusive Map" width="150" height="50"><span><?= $en?'Volunteer learning space':'მოხალისის სასწავლო სივრცე' ?></span><button type="button" id="vt-close" aria-label="<?= $en?'Back to cabinet':'კაბინეტში დაბრუნება' ?>"><span aria-hidden="true">←</span><span><?= $en?'Back':'უკან' ?></span></button></header>
<main id="vt-app" aria-busy="true"><p role="status"><?= $en?'Loading your course…':'კურსი იტვირთება…' ?></p></main>
<noscript><?= $en?'JavaScript is required for the interactive course.':'ინტერაქტიული კურსისთვის საჭიროა JavaScript-ის ჩართვა.' ?></noscript>
</body></html>
