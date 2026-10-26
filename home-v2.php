<?php
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/app/Support/SiteSettings.php';
$projectsEnabled = (bool)MapsSiteSettings::get('features.projects', true);
$en = ($_GET['lang'] ?? '') === 'en';
$t = static function ($ka, $english) use ($en) { return $en ? $english : $ka; };
header('X-Frame-Options: SAMEORIGIN');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
if (($_GET['feed'] ?? '') === 'places') {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: public, max-age=120');
    try {
        require_once __DIR__ . '/app/Data/MapsStore.php';
        $rows = MapsStore::read(__DIR__ . '/osm_places.json');
        require_once __DIR__ . '/tourism-support.php';
        $tourismMainIds = [];
        foreach (imv_tourism_main_links() as $linkedPlace) $tourismMainIds[(int)$linkedPlace['id']] = true;
        foreach ($rows as &$row) $row['isTourism'] = isset($tourismMainIds[(int)($row['id'] ?? 0)]);
        unset($row);
    } catch (Throwable $error) {
        error_log('Home places feed: ' . $error->getMessage());
        http_response_code(503); echo '{"error":"Places unavailable"}'; exit;
    }
    $fields = array_flip(['id','titleGE','titleEN','category','isTourism','city','addressGE','addressEN','features','verified','venuePhotoUrl','accessibilitySource','accessibilityCheckedAt','lat','lng']);
    echo json_encode(array_map(static function ($row) use ($fields) { return array_intersect_key($row, $fields); }, $rows), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
header('Cache-Control: no-store');
?>
<!doctype html>
<html lang="<?= $en ? 'en' : 'ka' ?>">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= $t('აღმოაჩინე ხელმისაწვდომი ადგილები', 'Discover accessible places') ?> | Inclusive Map</title>
  <meta name="description" content="<?= $t('მოძებნე ობიექტები, გაეცანი ხელმისაწვდომობის მონაცემებს და შეუერთდი ინკლუზიურ საზოგადოებას.', 'Find places, explore accessibility information and join an inclusive community.') ?>">
  <link rel="icon" href="/favicon.ico">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;600;700&display=swap">
  <link rel="stylesheet" href="/assets/css/home-v2.css?v=<?= filemtime(__DIR__ . '/assets/css/home-v2.css') ?>">
  <script src="/assets/js/v2-saved-places.js?v=<?= filemtime(__DIR__ . '/assets/js/v2-saved-places.js') ?>" defer></script>
  <script src="/assets/js/home-v2.js?v=<?= filemtime(__DIR__ . '/assets/js/home-v2.js') ?>" defer></script>
<link rel="stylesheet" href="/assets/css/v2-navigation.css?v=<?= filemtime(__DIR__.'/assets/css/v2-navigation.css') ?>"><script src="/assets/js/v2-navigation.js?v=<?= filemtime(__DIR__.'/assets/js/v2-navigation.js') ?>" defer></script></head>
<body>
<a class="skip" href="#main"><?= $t('გადასვლა შინაარსზე', 'Skip to content') ?></a>
<?php include __DIR__.'/views/v2/header.php'; ?>
<main id="main" class="main">
  <h1 class="sr-only"><?= $t('ინკლუზიური რუკა — აღმოაჩინე ხელმისაწვდომი ადგილები', 'Inclusive Map — discover accessible places') ?></h1>
  <div class="location"><span data-icon="pin"></span><label for="city" class="sr-only"><?= $t('ქალაქი', 'City') ?></label><select id="city"><option value="თბილისი"><?= $t('თბილისი', 'Tbilisi') ?></option></select></div>
  <div class="top-grid">
    <section class="explore" aria-labelledby="places-heading">
      <form id="search-form" class="search"><label for="search" class="sr-only"><?= $t('ობიექტი ან მისამართი', 'Place or address') ?></label><input id="search" type="search" placeholder="<?= $t('მოძებნე ობიექტი ან მისამართი', 'Search venue or location') ?>" autocomplete="off"><button aria-label="<?= $t('ძებნა', 'Search') ?>"><span data-icon="search"></span></button></form>
      <div class="section-heading"><h2 id="places-heading"><?= $t('აღმოაჩინე ადგილები ხელმისაწვდომობის ინფორმაციით', 'Explore places with accessibility information') ?></h2><button id="all-places" class="text-button"><?= $t('ყველა', 'View all') ?> <span aria-hidden="true">›</span></button></div>
      <div id="active-filters" class="active-filters" hidden></div>
      <div class="carousel-wrap"><div id="places" class="places" aria-live="polite"><p class="loading"><?= $t('იტვირთება ობიექტები…', 'Loading places…') ?></p></div><button class="carousel-next" id="next-places" aria-label="<?= $t('შემდეგი ობიექტები', 'Next places') ?>">›</button></div>
      <div class="result-line"><span id="result-count" role="status"></span><button id="clear-filters" class="text-button" hidden><?= $t('გასუფთავება', 'Reset') ?></button></div>
    </section>
    <aside class="aside" aria-label="<?= $t('სწრაფი მოქმედებები', 'Quick actions') ?>">
      <button class="map-preview" data-action="map"><img src="/images/onboarding/home-v2-map.jpg" alt="<?= $t('თბილისის რუკა', 'Map of Tbilisi') ?>"><span><span data-icon="expand"></span><?= $t('გახსენი რუკა', 'Explore map') ?></span></button>
      <h2><?= $t('სწრაფი მოქმედებები', 'Quick actions') ?></h2>
      <button class="action" id="open-filters"><span class="action-icon" data-icon="search"></span><span><strong><?= $t('იპოვე შენთვის…', 'Find places with…') ?></strong><small><?= $t('ხელმისაწვდომობის ფილტრები', 'Accessibility information') ?></small></span></button>
      <a class="action" href="/business"><span class="action-icon" data-icon="plus"></span><span><strong><?= $t('დაამატე ინფორმაცია', 'Contribute info') ?></strong><small><?= $t('დაამატე შენი ობიექტი რუკაზე', 'Add your venue to the map') ?></small></span></a>
    </aside>
  </div>
  <section class="community" aria-labelledby="community-heading">
    <h2 id="community-heading"><?= $t('ერთად შევქმნათ უფრო ხელმისაწვდომი გარემო', 'Contribute to help the community') ?></h2>
    <div class="action-grid">
      <button class="action" data-action="companion"><span class="action-icon soft" data-icon="people"></span><span><strong><?= $t('მოითხოვე მეგზური', 'Request a companion') ?></strong><small><?= $t('დაგეგმე შეხვედრა და მიიღე დახმარება', 'Plan a meeting and get assistance') ?></small></span></button>
      <button class="action" data-action="volunteer"><span class="action-icon soft orange" data-icon="heart"></span><span><strong><?= $t('დაეხმარე მოხალისედ', 'Volunteer to help') ?></strong><small><?= $t('იპოვე მეგზურის ღია მოთხოვნები', 'Explore open companion requests') ?></small></span></button>
      <?php if ($projectsEnabled): ?><a class="action" href="/projects-v2.php<?= $en ? '?lang=en' : '' ?>"><span class="action-icon soft green" data-icon="people"></span><span><strong><?= $t('შეუერთდი პროექტს', 'Join a project') ?></strong><small><?= $t('იპოვე გუნდი და ერთად განახორციელეთ იდეა', 'Find a team and bring an idea to life') ?></small></span></a><?php endif; ?>
      <button class="action" data-action="assistant"><span class="action-icon soft orange" data-icon="chat"></span><span><strong><?= $t('ჰკითხე AI მეგზურს', 'Ask the AI guide') ?></strong><small><?= $t('მიიღე დახმარება ადგილის მოძებნასა და დაგეგმვაში', 'Get help finding places and planning a visit') ?></small></span></button>
    </div>
  </section>
  <div class="lower-grid">
    <section aria-labelledby="collections-heading"><div class="section-heading"><h2 id="collections-heading"><?= $t('მეტი შენს ქალაქში', 'More in your city') ?></h2></div><div id="collections" class="collections"></div></section>
    <section aria-labelledby="brands-heading"><div class="section-heading"><h2 id="brands-heading"><?= $t('ბრენდები და ადგილები', 'Brands and places') ?></h2></div><div id="brands" class="brands"></div><div class="help-box"><span data-icon="book"></span><div><h3><?= $t('პირველად ხარ აქ?', 'New here?') ?></h3><p><?= $t('ნახე ჩვენი საიტის გზამკვლევი და გაიგე, როგორ მუშაობს რუკა.', 'Explore our guide and learn how the map works.') ?></p><button class="text-button" data-action="guide"><?= $t('მაჩვენე, როგორ მუშაობს', 'Show me how it works') ?> →</button></div></div></section>
  </div>
  <?php if ($projectsEnabled): ?><section class="projects-section"><div class="section-heading"><h2><?= $t('ერთობლივი პროექტები', 'Community projects') ?></h2><a class="text-button" href="/projects-v2.php<?= $en ? '?lang=en' : '' ?>"><?= $t('ყველა პროექტი', 'View all projects') ?> →</a></div><div id="projects" class="project-grid"><p class="loading"><?= $t('იტვირთება პროექტები…', 'Loading projects…') ?></p></div></section><?php endif; ?>
  <section class="bottom-banner"><div><h2><?= $t('ქალაქი ყველას ეკუთვნის', 'The city belongs to everyone') ?></h2><p><?= $t('ადგილები, ადამიანები და საერთო იდეები — ერთ რუკაზე.', 'Places, people and shared ideas — on one map.') ?></p></div><button class="primary" data-action="map"><?= $t('აღმოაჩინე რუკა', 'Explore the map') ?> →</button></section>
  <footer><a class="brand" href="/home-v2.php"><img src="/images/logoweb.svg" alt="Inclusive Map"></a><nav><a href="/faq"><?= $t('კითხვები და პასუხები', 'FAQ') ?></a><a href="/business"><?= $t('ბიზნესისთვის', 'For businesses') ?></a><a href="/search-v2.php<?= $en ? '?lang=en' : '' ?>"><?= $t('რუკა', 'Map') ?></a></nav><span>© <?= date('Y') ?> Inclusive Map</span></footer>
</main>
<dialog id="filters-dialog" class="filter-dialog"><form id="filters-form"><div class="dialog-heading"><h2><?= $t('ხელმისაწვდომობის ფილტრები', 'Accessibility filters') ?></h2><button type="button" data-close="filters-dialog" aria-label="<?= $t('დახურვა', 'Close') ?>">×</button></div><label for="category"><?= $t('ობიექტის კატეგორია', 'Venue category') ?></label><select id="category"><option value=""><?= $t('ყველა კატეგორია', 'All categories') ?></option></select><fieldset><legend><?= $t('ჩემთვის მნიშვნელოვანია', 'Features I need') ?></legend><div id="features"></div></fieldset><p class="filter-note"><?= $t('ნაჩვენებია ბაზაში მითითებული მახასიათებლები. ვიზიტამდე გადაამოწმე ობიექტის სრული ინფორმაცია.', 'These are recorded features. Review the venue details before your visit.') ?></p><button class="primary" type="submit"><?= $t('შედეგების ჩვენება', 'Show results') ?></button></form></dialog>
<dialog id="app-dialog" class="app-dialog"><div class="app-heading"><h2 id="app-title"></h2><a id="app-full-link" href="/"><?= $t('სრულად გახსნა', 'Open full page') ?> ↗</a><button data-close="app-dialog" aria-label="<?= $t('დახურვა', 'Close') ?>">×</button></div><p id="app-status" role="status"></p><iframe id="app-frame" title="Inclusive Map" allow="geolocation; camera; microphone"></iframe></dialog>
<div id="toast" class="toast" role="status" hidden></div>
</body>
</html>
