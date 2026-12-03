<?php
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/app/Support/SiteSettings.php';
if (!MapsSiteSettings::get('features.projects', true)) { http_response_code(404); header('Cache-Control: no-store'); exit('Not Found'); }
$is_en = isset($_GET['lang']) && $_GET['lang'] === 'en';
$embedded = isset($_GET['embed']) && $_GET['embed'] === '1';
$projectsModernDesign = require __DIR__ . '/projects-design.php';
if (empty($_SESSION['projects_csrf'])) $_SESSION['projects_csrf'] = bin2hex(random_bytes(24));
$t = static function ($ka, $en) use ($is_en) { return $is_en ? $en : $ka; };
header('X-Frame-Options: SAMEORIGIN');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Cache-Control: no-store');
if (!$embedded) {
    $path = $is_en ? '/en/projects' : '/projects';
    if (isset($_GET['project']) && preg_match('/^[a-f0-9]{24}$/', (string)$_GET['project'])) $path .= '/project-' . $_GET['project'];
    header('Location: ' . $path, true, 302);
    exit;
}
?>
<!doctype html>
<html lang="<?= $is_en ? 'en' : 'ka' ?>">
<head>
  <script src="/assets/js/button-feedback.js?v=<?= filemtime(__DIR__.'/assets/js/button-feedback.js') ?>" defer></script>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#ffffff">
  <title><?= htmlspecialchars($t('შექმენი ერთად', 'Create together'), ENT_QUOTES) ?> | Inclusive Map</title>
  <meta name="description" content="<?= htmlspecialchars($t('იპოვე თანამოაზრეები და ერთად შექმენით ხელმისაწვდომი გამოცდილება.', 'Meet collaborators and create accessible experiences together.'), ENT_QUOTES) ?>">
  <link rel="icon" href="/favicon.ico?v=2">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;600;700&family=Montserrat:wght@500;600;700;800&display=swap" rel="stylesheet">
  <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,400..700,0..1,-50..200" rel="stylesheet">
  <link rel="stylesheet" href="/assets/css/projects.css?v=<?= filemtime(__DIR__ . '/assets/css/projects.css') ?>">
  <link rel="stylesheet" href="/assets/css/loading-skeletons.css?v=<?= filemtime(__DIR__ . '/assets/css/loading-skeletons.css') ?>">
  <?php if ($projectsModernDesign): ?><link rel="stylesheet" href="/assets/css/projects-studio.css?v=<?= filemtime(__DIR__ . '/assets/css/projects-studio.css') ?>"><?php endif; ?>
  <link rel="stylesheet" href="/assets/css/projects-workspace.css?v=<?= filemtime(__DIR__ . '/assets/css/projects-workspace.css') ?>">
  <script>window.projectsConfig = <?= json_encode(['csrf' => $_SESSION['projects_csrf'], 'loggedIn' => !empty($_SESSION['user_id']), 'lang' => $is_en ? 'en' : 'ka'], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;</script>
  <script src="/assets/js/projects-workspace.js?v=<?= filemtime(__DIR__ . '/assets/js/projects-workspace.js') ?>" defer></script>
  <script src="/js/loading-skeletons.js?v=<?= filemtime(__DIR__ . '/js/loading-skeletons.js') ?>" defer></script>
  <script src="/assets/js/projects.js?v=<?= filemtime(__DIR__ . '/assets/js/projects.js') ?>" defer></script>
  <?php if (require __DIR__ . '/palette-design.php'): ?>
  <link rel="stylesheet" href="/assets/css/charcoal-lime-theme.css?v=<?= filemtime(__DIR__ . '/assets/css/charcoal-lime-theme.css') ?>">
  <?php endif; ?>
</head>
<body class="<?= ($embedded ? 'cp-embedded' : '') . ($projectsModernDesign ? ' cp-studio' : '') ?>">
  <a class="cp-skip" href="#cp-main"><?= $t('გადასვლა პროექტებზე', 'Skip to projects') ?></a>
  <header class="cp-header">
    <a class="cp-brand" href="<?= $is_en ? '/en' : '/' ?>" <?= $embedded ? 'target="_top"' : '' ?> aria-label="Inclusive Map">
      <img src="/images/logoweb.svg?v=1" alt="Inclusive Map">
    </a>
    <nav class="cp-header-nav" aria-label="<?= $t('მთავარი ნავიგაცია', 'Main navigation') ?>">
      <a href="<?= $is_en ? '/en' : '/' ?>"><?= $t('რუკა', 'Map') ?></a>
      <a class="active" href="<?= $is_en ? '/en/projects' : '/projects' ?>" aria-current="page"><?= $t('პროექტები', 'Projects') ?></a>
      <a href="<?= $is_en ? '/en/faq' : '/faq' ?>"><?= $t('ინფორმაცია', 'Information') ?></a>
    </nav>
    <div class="cp-header-end"><div class="cp-lang"><a href="/projects" <?= !$is_en ? 'aria-current="page"' : '' ?>>GE</a><a href="/en/projects" <?= $is_en ? 'aria-current="page"' : '' ?>>EN</a></div><a class="cp-map-link" href="<?= $is_en ? '/en' : '/' ?>"><span class="material-symbols-rounded" aria-hidden="true">map</span><span><?= $t('რუკა', 'Map') ?></span></a></div>
  </header>
  <main id="cp-main">
    <section class="cp-hero cp-hero-with-animation" aria-labelledby="cp-title">
      <div class="cp-hero-copy">
        <h1 id="cp-title"><?= $t('ერთად შევქმნათ ცვლილება', 'Create change together') ?></h1>
        <p><?= $t('შეუერთდი ინკლუზიურ ინიციატივას ან შეკრიბე გუნდი შენი იდეისთვის. ერთად დაგეგმეთ, იმოქმედეთ და გააზიარეთ შედეგი.', 'Join an inclusive initiative or build a team for your idea. Plan together, take action and share the result.') ?></p>
        <div class="cp-hero-actions"><button type="button" class="cp-button cp-button-dark" id="cp-create-hero"><span class="material-symbols-rounded" aria-hidden="true">add</span><?= $t('შექმენი პროექტი', 'Create a project') ?></button><a class="cp-text-link" href="#cp-projects"><?= $t('ნახე იდეები', 'Explore ideas') ?></a></div>
        <div class="cp-hero-note"><span class="cp-note-icon material-symbols-rounded" aria-hidden="true">diversity_3</span><span><?= $t('ყველას შეუძლია იყოს იდეის ავტორი და გუნდის წევრი', 'Anyone can lead an idea or join a team') ?></span></div>
      </div>
      <div class="cp-project-animation" aria-hidden="true">
        <video id="cp-project-animation" data-src="/assets/animations/projects-presentation-20261023.mp4" poster="/assets/animations/projects-presentation-20261023.webp" muted loop playsinline preload="none" tabindex="-1"></video>
      </div>
    </section>
    <section class="cp-explore" id="cp-projects" aria-labelledby="cp-projects-title">
      <div class="cp-section-top"><div><h2 id="cp-projects-title"><?= $t('აღმოაჩინე პროექტები', 'Discover projects') ?></h2><p><?= $t('შეუერთდი იდეას, რომელიც შენთვის მნიშვნელოვანია, ან დაიწყე საკუთარი.', 'Join an idea that matters to you, or start your own.') ?></p></div><button type="button" class="cp-button cp-button-dark" id="cp-create-secondary"><span class="material-symbols-rounded" aria-hidden="true">add</span><?= $t('ახალი პროექტი', 'New project') ?></button></div>
      <div class="cp-toolbar"><div class="cp-tabs" role="tablist" aria-label="<?= $t('პროექტების სია', 'Project list') ?>"><button type="button" class="active" role="tab" aria-selected="true" data-tab="all"><?= $t('აღმოაჩინე', 'Discover') ?></button><button type="button" role="tab" aria-selected="false" data-tab="mine"><?= $t('ჩემი პროექტები', 'My projects') ?></button><button type="button" role="tab" aria-selected="false" data-tab="completed"><?= $t('დასრულებული', 'Completed') ?></button></div><label class="cp-search"><span class="material-symbols-rounded" aria-hidden="true">search</span><input id="cp-search" type="search" placeholder="<?= $t('მოძებნე იდეა ან ქალაქი', 'Search idea or city') ?>" aria-label="<?= $t('მოძებნე იდეა ან ქალაქი', 'Search idea or city') ?>"></label></div>
      <div id="cp-feedback" role="status" aria-live="polite"></div>
      <div id="cp-grid" class="cp-grid" aria-live="polite"></div>
    </section>
    <section class="cp-bottom-call"><span class="cp-bottom-mark" aria-hidden="true">✳</span><div><h2><?= $t('შეიძლება სწორედ შენი იდეა გახდეს ვიღაცის ახალი შესაძლებლობა.', 'Your idea could become someone’s new opportunity.') ?></h2></div><button type="button" class="cp-button cp-button-dark" id="cp-create-bottom"><?= $t('დაიწყე ახლა', 'Start now') ?></button></section>
  </main>
  <footer class="cp-footer"><span>© <?= date('Y') ?> Inclusive Map</span><div><a href="<?= $is_en ? '/en/privacy' : '/privacy' ?>"><?= $t('კონფიდენციალურობა', 'Privacy') ?></a><a href="<?= $is_en ? '/en/contact' : '/contact' ?>"><?= $t('კონტაქტი', 'Contact') ?></a></div></footer>
  <div class="cp-overlay" id="cp-overlay" hidden><div class="cp-dialog" role="dialog" aria-modal="true" aria-labelledby="cp-dialog-title"><button type="button" class="cp-dialog-close" id="cp-close" aria-label="<?= $t('დახურვა', 'Close') ?>"><span class="material-symbols-rounded" aria-hidden="true">close</span></button><div id="cp-dialog-body"></div></div></div>
  <div class="cp-toast" id="cp-toast" role="status" aria-live="polite"></div>
</body>
</html>
