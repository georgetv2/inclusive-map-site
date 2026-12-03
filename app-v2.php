<?php
require_once __DIR__.'/session_helper.php';
$v2Views=['auth','register','friends','cabinet','missions','messages','assistant','scanner','navigator','companion','volunteer','projects','hub','information','photos','review','public-profile'];
$v2View=in_array($_GET['view']??'', $v2Views,true)?$_GET['view']:'cabinet';
if(!empty($_GET['project'])&&preg_match('/^[a-f0-9]{24}$/',(string)$_GET['project']))$_GET['community_project']=$_GET['project'];
$_GET['view']=$v2View;
ob_start();require __DIR__.'/index.php';$v2Html=ob_get_clean();
ob_start();include __DIR__.'/views/public/drawer/auth.php';$v2OldAuth=ob_get_clean();
ob_start();include __DIR__.'/views/v2/auth.php';$v2NewAuth=ob_get_clean();
$v2Html=str_replace($v2OldAuth,$v2NewAuth,$v2Html);
ob_start();include __DIR__.'/views/public/drawer/navigation-companion.php';$v2OldNavigation=ob_get_clean();
$v2Html=str_replace($v2OldNavigation,preg_replace('~<style\b[^>]*>.*?</style>~s','',$v2OldNavigation),$v2Html);
$en=$is_en;
ob_start();include __DIR__.'/views/v2/header.php';$v2Header=ob_get_clean();
$v2Assets='<link rel="stylesheet" href="/assets/css/v2-navigation.css?v='.filemtime(__DIR__.'/assets/css/v2-navigation.css').'"><link rel="stylesheet" href="/assets/css/v2-portal.css?v='.filemtime(__DIR__.'/assets/css/v2-portal.css').'"><script src="/assets/js/v2-navigation.js?v='.filemtime(__DIR__.'/assets/js/v2-navigation.js').'" defer></script><script src="/assets/js/v2-portal.js?v='.filemtime(__DIR__.'/assets/js/v2-portal.js').'" defer></script>';
$v2Html=str_replace('</head>',$v2Assets.'</head>',$v2Html);
$v2Html = preg_replace_callback('~<body\b([^>]*)>~i', static function (array $match) use ($v2View, $v2Header, $en): string {
    $attributes = $match[1];
    if (preg_match('~\sclass="([^"]*)"~i', $attributes)) {
        $attributes = preg_replace('~\sclass="([^"]*)"~i', ' class="v2-portal $1"', $attributes, 1);
    } else {
        $attributes .= ' class="v2-portal"';
    }
    return '<body' . $attributes . ' data-v2-view="' . htmlspecialchars($v2View, ENT_QUOTES, 'UTF-8') . '">' . $v2Header
        . '<div id="v2-loading" role="status">' . ($en ? 'Loading…' : 'იტვირთება…') . '</div>';
}, $v2Html, 1);
$v2Html=preg_replace('~js/map/community-projects\.js\?v=[^"\s]+~','js/map/community-projects-v2.js?v='.filemtime(__DIR__.'/js/map/community-projects-v2.js'),$v2Html);
$v2Html=preg_replace('~<link rel="canonical"[^>]+>~','',$v2Html);
echo $v2Html;
