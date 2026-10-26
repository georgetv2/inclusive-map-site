<?php
// An isolated homepage experiment; the original map entry point stays unchanged.
ob_start();
require __DIR__ . '/index.php';
$page = ob_get_clean();
$assets = '<link rel="stylesheet" href="/assets/css/home-3.css?v=' . filemtime(__DIR__ . '/assets/css/home-3.css') . '"><script src="/assets/js/home-3.js?v=' . filemtime(__DIR__ . '/assets/js/home-3.js') . '" defer></script>';
echo str_replace('</head>', $assets . '</head>', $page);
