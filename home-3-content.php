<?php
// Reuse the second homepage's content in the map drawer, without its navigation.
ob_start();
require __DIR__ . '/home-v2.php';
$page = ob_get_clean();
$page = preg_replace('~<link[^>]+href="/assets/css/v2-navigation\.css[^>]*>~', '', $page);
$page = preg_replace('~<script[^>]+src="/assets/js/v2-navigation\.js[^>]*></script>~', '', $page);
$page = preg_replace('~/assets/js/home-v2\.js\?v=[^"]+~', '/assets/js/home-3-content.js?v=' . filemtime(__DIR__ . '/assets/js/home-3-content.js'), $page);
$page = str_replace('</head>', '<link rel="stylesheet" href="/assets/css/home-3-content.css?v=' . filemtime(__DIR__ . '/assets/css/home-3-content.css') . '"></head>', $page);
echo $page;
