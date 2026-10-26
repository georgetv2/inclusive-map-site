<?php
$pages=['business','faq','contact','privacy','terms','accessibility-statement','equal-opportunities-policy'];
$page=in_array($_GET['page']??'', $pages,true)?$_GET['page']:'faq';
ob_start();require __DIR__.'/'.$page.'.php';$html=ob_get_clean();$en=$is_en;
ob_start();include __DIR__.'/views/v2/header.php';$header=ob_get_clean();
$html=str_replace('</head>','<link rel="stylesheet" href="/assets/css/v2-navigation.css?v='.filemtime(__DIR__.'/assets/css/v2-navigation.css').'"><link rel="stylesheet" href="/assets/css/projects-v2.css?v='.filemtime(__DIR__.'/assets/css/projects-v2.css').'"><script src="/assets/js/v2-navigation.js?v='.filemtime(__DIR__.'/assets/js/v2-navigation.js').'" defer></script></head>',$html);
$html=preg_replace('~(<body[^>]*>)~','$1'.$header,$html,1);
echo $html;
