<?php
require_once __DIR__ . '/../../app/Support/SiteSettings.php';
$siteSettings = MapsSiteSettings::all();
$lang = isset($_GET['lang']) && $_GET['lang'] === 'en' ? 'en' : 'ka';
$is_en = ($lang === 'en');
$infoPages = [
  'faq' => ['ka' => ['ხშირად დასმული კითხვები','მოკლე პასუხები ინკლუზიური რუკის, ობიექტების და მეგზურის სერვისის შესახებ.'], 'en' => ['Frequently Asked Questions','Answers about Inclusive Hub Maps, accessible places and companion services.']],
  'contact' => ['ka' => ['კონტაქტი','დაგვიკავშირდით კითხვების, თანამშრომლობის ან ტექნიკური დახმარებისთვის.'], 'en' => ['Contact','Contact us for questions, partnerships or technical support.']],
  'business' => ['ka' => ['ბიზნესისთვის','ერთად გავხადოთ ობიექტების ხელმისაწვდომობა უფრო გასაგები ყველასთვის.'], 'en' => ['For Businesses','Help everyone understand how accessible your venues are.']],
];
$pageData = $infoPages[$pageSlug][$is_en ? 'en' : 'ka'];
$pageTitle = $pageData[0]; $pageDescription = $pageData[1];
header('X-Frame-Options: SAMEORIGIN'); header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin'); header('Cache-Control: no-cache, no-store, must-revalidate');
?>
<!doctype html><html lang="<?php echo $lang; ?>"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><title><?php echo htmlspecialchars($pageTitle); ?> | Inclusive Hub Maps</title><meta name="description" content="<?php echo htmlspecialchars($pageDescription, ENT_QUOTES); ?>"><link rel="icon" href="/favicon.ico?v=2"><link rel="stylesheet" href="/assets/css/tokens-base.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,400,0,0"><link rel="stylesheet" href="/assets/css/information-pages.css?v=20260926"></head><body class="info-page-body has-info-rail"><?php include __DIR__.'/information-site-rail.php'; ?><main class="info-page-wrap"><div class="info-page-top"><a class="info-back" href="<?php echo $is_en ? '/en' : '/'; ?>"><span aria-hidden="true">←</span><?php echo $is_en ? 'Back to map' : 'რუკაზე დაბრუნება'; ?></a><nav class="info-lang" aria-label="Language"><a href="/<?php echo $pageSlug; ?>" class="<?php echo !$is_en ? 'active' : ''; ?>">GE</a><a href="/en/<?php echo $pageSlug; ?>" class="<?php echo $is_en ? 'active' : ''; ?>">EN</a></nav></div><section class="info-hero"><span class="info-eyebrow">Inclusive Hub Maps</span><h1><?php echo htmlspecialchars($pageTitle); ?></h1><p><?php echo htmlspecialchars($pageDescription); ?></p></section><section class="info-surface">

