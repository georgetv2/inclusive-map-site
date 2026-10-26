<?php
$_GET['embed']='1';ob_start();require __DIR__.'/projects.php';$html=ob_get_clean();
$html=preg_replace('~assets/js/projects\.js\?v=[^"\s]+~','assets/js/projects-v2.js?v='.filemtime(__DIR__.'/assets/js/projects-v2.js'),$html);
$html=preg_replace('~<link rel="stylesheet" href="/assets/css/projects\.css[^>]+>~','',$html);
ob_start(); ?>
<main id="cp-main" class="v2-project-main">
 <div class="v2-project-heading"><div><a class="v2-project-breadcrumb" href="/home-v2.php<?= $is_en?'?lang=en':'' ?>" data-v2-back>← <?= $t('უკან','Back') ?></a><h1><?= $t('პროექტები','Community projects') ?></h1><p><?= $t('აღმოაჩინე ინიციატივები, შეუერთდი გუნდს და შექმენი ცვლილება.','Discover initiatives, join a team and make a difference.') ?></p></div><button type="button" id="cp-create-secondary" class="cp-button"><span class="material-symbols-rounded" aria-hidden="true">add</span><?= $t('ახალი პროექტი','Create project') ?></button></div>
 <div class="v2-project-layout"><aside class="v2-project-filters"><h2><?= $t('მოძებნე პროექტი','Find a project') ?></h2><label class="cp-search"><span class="material-symbols-rounded" aria-hidden="true">search</span><input id="cp-search" type="search" placeholder="<?= $t('სათაური ან ქალაქი','Title or city') ?>" aria-label="<?= $t('პროექტის ძებნა','Search projects') ?>"></label><h3><?= $t('პროექტების სია','Browse projects') ?></h3><nav class="cp-tabs" role="tablist" aria-label="<?= $t('პროექტების სია','Project list') ?>"><button type="button" class="active" role="tab" aria-selected="true" data-tab="all"><span class="material-symbols-rounded" aria-hidden="true">explore</span><?= $t('აღმოაჩინე','Discover') ?></button><button type="button" role="tab" aria-selected="false" data-tab="mine"><span class="material-symbols-rounded" aria-hidden="true">folder</span><?= $t('ჩემი პროექტები','My projects') ?></button><button type="button" role="tab" aria-selected="false" data-tab="completed"><span class="material-symbols-rounded" aria-hidden="true">task_alt</span><?= $t('დასრულებული','Completed') ?></button></nav><div class="v2-project-help"><span class="material-symbols-rounded" aria-hidden="true">diversity_3</span><p><?= $t('შენი იდეაც შეიძლება ახალი პროექტის დასაწყისი გახდეს.','Your idea could be the start of a new project.') ?></p></div></aside><section class="v2-project-results" aria-label="<?= $t('პროექტები','Projects') ?>"><div id="cp-feedback" role="status" aria-live="polite"></div><div id="cp-grid" class="cp-grid" aria-live="polite"><div class="cp-loading"><?= $t('პროექტები იტვირთება…','Loading projects…') ?></div></div></section></div>
</main>
<?php $v2ProjectsMain=ob_get_clean();
$html=preg_replace('~<main id="cp-main">.*?</main>~s',$v2ProjectsMain,$html,1);
$html=preg_replace('~<body class="[^"]*">~','<body class="v2-project-page">',$html,1);
$html=preg_replace('~<header class="cp-header">.*?</header>~s','',$html,1);
$html=preg_replace('~<footer class="cp-footer">.*?</footer>~s','',$html,1);
if(!empty($v2ProjectsStandalone)){
 $en=$is_en;ob_start();include __DIR__.'/views/v2/header.php';$v2Header=ob_get_clean();
 $html=str_replace('<body class="v2-project-page">','<body class="v2-project-page">'.$v2Header,$html);
 $html=str_replace('</head>','<link rel="stylesheet" href="/assets/css/v2-navigation.css?v='.filemtime(__DIR__.'/assets/css/v2-navigation.css').'"><script src="/assets/js/v2-navigation.js?v='.filemtime(__DIR__.'/assets/js/v2-navigation.js').'" defer></script></head>',$html);
}
$html=str_replace('</head>','<link rel="stylesheet" href="/assets/css/projects-v2.css?v='.filemtime(__DIR__.'/assets/css/projects-v2.css').'"></head>',$html);
echo $html;
