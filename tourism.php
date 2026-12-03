<?php
header('Location: ' . ((isset($_GET['lang']) && $_GET['lang'] === 'en') ? '/en/tourism' : '/tourism'), true, 301);
exit;
$isEn = isset($_GET['lang']) && $_GET['lang'] === 'en';
$t = static function ($ka, $en) use ($isEn) { return $isEn ? $en : $ka; };
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
?>
<!doctype html>
<html lang="<?= $isEn ? 'en' : 'ka' ?>">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#f4f8f8">
  <title><?= $t('ინკლუზიური ტურიზმი', 'Inclusive Tourism') ?> | Inclusive Map</title>
  <meta name="description" content="<?= $t('აღმოაჩინე საქართველოს ტურისტული ადგილები რუკაზე.', 'Explore tourist places across Georgia on a dedicated map.') ?>">
  <link rel="icon" href="/favicon.ico?v=20261112">
  <link rel="stylesheet" href="/assets/css/local-fonts-v2.css">
  <link rel="stylesheet" href="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.css">
  <link rel="stylesheet" href="/assets/css/tourism.css?v=<?= filemtime(__DIR__ . '/assets/css/tourism.css') ?>">
  <script src="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.js" defer></script>
  <script src="/assets/js/tourism.js?v=<?= filemtime(__DIR__ . '/assets/js/tourism.js') ?>" defer></script>
</head>
<body data-lang="<?= $isEn ? 'en' : 'ka' ?>">
  <a class="tm-skip" href="#tm-list"><?= $t('ადგილების სიაზე გადასვლა', 'Skip to place list') ?></a>
  <aside class="tm-site-rail" id="tm-site-rail" aria-label="<?= $t('მთავარი მენიუ', 'Main menu') ?>">
    <div class="tm-rail-brand"><a href="<?= $isEn ? '/en' : '/' ?>" aria-label="Inclusive Map"><img src="/images/logo-desktop-heart-20261014-opt.webp" alt="Inclusive Map"></a><button type="button" class="tm-menu-close" id="tm-menu-close" aria-label="<?= $t('მენიუს დახურვა', 'Close menu') ?>">×</button></div>
    <nav class="tm-rail-nav">
      <span class="tm-rail-caption"><?= $t('აღმოაჩინე', 'Explore') ?></span>
      <a href="<?= $isEn ? '/en' : '/' ?>"><span aria-hidden="true">⌕</span><?= $t('მოძებნე ობიექტი', 'Search places') ?></a>
      <a href="<?= $isEn ? '/en/projects' : '/projects' ?>"><span aria-hidden="true">♧</span><?= $t('პროექტები', 'Projects') ?></a>
      <a class="is-active" href="<?= $isEn ? '/tourism.php?lang=en' : '/tourism.php' ?>" aria-current="page"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z"/></svg><?= $t('ინკლუზიური ტურიზმი', 'Inclusive tourism') ?></a>
      <a href="<?= $isEn ? '/en/business' : '/business' ?>"><span aria-hidden="true">▣</span><?= $t('ბიზნესისთვის', 'For businesses') ?></a>
    </nav>
    <div class="tm-rail-bottom"><div class="tm-language"><a href="/tourism.php" <?= !$isEn ? 'aria-current="page"' : '' ?>>GE</a><a href="/tourism.php?lang=en" <?= $isEn ? 'aria-current="page"' : '' ?>>EN</a></div></div>
  </aside>
  <button type="button" id="tm-menu-backdrop" class="tm-menu-backdrop" aria-label="<?= $t('მენიუს დახურვა', 'Close menu') ?>" hidden></button>
  <header class="tm-mobile-header"><button type="button" id="tm-menu-open" class="tm-menu-open" aria-label="<?= $t('მენიუს გახსნა', 'Open menu') ?>"><span></span><span></span><span></span></button><img src="/images/logo-mobile-heart-20261014-opt.webp" alt=""><strong><?= $t('ინკლუზიური ტურიზმი', 'Inclusive tourism') ?></strong></header>
  <main class="tm-layout">
    <aside class="tm-panel">
      <div class="tm-panel-heading"><span class="tm-panel-heading-icon" aria-hidden="true">⌖</span><strong><?= $t('ინკლუზიური ტურიზმი', 'Inclusive tourism') ?></strong><span id="tm-total">—</span></div>
      <div class="tm-intro">
        <span class="tm-kicker"><span class="tm-kicker-dot"></span><?= $t('აღმოაჩინე საქართველო', 'Explore Georgia') ?></span>
        <h1><?= $t('ადგილები, რომლებიც <em>ღირს ნახვად.</em>', 'Places worth <em>discovering.</em>') ?></h1>
        <p><?= $t('ტურისტული ადგილები ერთ რუკაზე. ხელმისაწვდომობის შესახებ მონაცემებს ეტაპობრივად ვამოწმებთ.', 'Tourist places on one map. Accessibility details are being checked place by place.') ?></p>
        <div class="tm-intro-foot"><?= $t('აღმოაჩინე ადგილები საქართველოს მასშტაბით', 'Explore places across Georgia') ?></div>
      </div>
      <div class="tm-controls">
        <label for="tm-search"><?= $t('მოძებნე ადგილი', 'Find a place') ?></label>
        <div class="tm-search-wrap"><span aria-hidden="true">⌕</span><input id="tm-search" type="search" placeholder="<?= $t('ადგილი ან ქალაქი', 'Place or city') ?>" autocomplete="off"></div>
        <label for="tm-city"><?= $t('ქალაქი / რეგიონი', 'City / region') ?></label>
        <select id="tm-city"><option value=""><?= $t('ყველა ადგილი', 'All places') ?></option></select>
        <div class="tm-filter-heading"><?= $t('თემები', 'Themes') ?></div>
        <div id="tm-categories" class="tm-categories" role="group" aria-label="<?= $t('თემის არჩევა', 'Choose a theme') ?>"></div>
      </div>
      <div class="tm-results-head" id="tm-list"><strong><?= $t('აღმოჩენილი ადგილები', 'Discover places') ?></strong><span id="tm-count" aria-live="polite"></span></div>
      <div id="tm-results" class="tm-results" aria-live="polite"></div>
    </aside>
    <section class="tm-map-section" aria-label="<?= $t('ტურისტული ადგილების რუკა', 'Tourist places map') ?>">
      <div id="tm-map" class="tm-map"></div>
      <div class="tm-map-caption"><span class="tm-pin-mini" aria-hidden="true"></span><span><?= $t('ტურისტული ადგილი', 'Tourist place') ?></span><span class="tm-caption-separator"></span><span><?= $t('ადაპტაცია დადასტურებული არ არის', 'Accessibility is not yet verified') ?></span></div>
      <article id="tm-detail" class="tm-detail" hidden></article>
    </section>
  </main>
</body>
</html>
