<?php
require_once __DIR__ . '/session_helper.php';
$en = ($_GET['lang'] ?? '') === 'en';
$t = static function ($ka, $english) use ($en) { return $en ? $english : $ka; };
header('X-Frame-Options: SAMEORIGIN');header('X-Content-Type-Options: nosniff');header('Referrer-Policy: strict-origin-when-cross-origin');
if (isset($_GET['feed'])) {
 header('Content-Type: application/json; charset=utf-8');
 $feed = $_GET['feed'];
 if (!in_array($feed, ['place', 'places'], true)) {
  http_response_code(400);echo '{"error":"Unknown feed"}';exit;
 }
 if (($quota = maps_security_public_budget('search-feed', 60, 1200))) {
  http_response_code($quota);echo $quota === 429 ? '{"error":"rate_limited"}' : '{"error":"unavailable"}';exit;
 }
 try {
  require_once __DIR__ . '/app/Data/MapsStore.php';
  require_once __DIR__ . '/app/Support/PublicVenueRecord.php';
  $categoriesById = array_column(MapsStore::read(__DIR__ . '/categories.json'), null, 'id');
  $rows = array_map(static fn(array $place): array =>
      MapsPublicVenueRecord::fromStorage($place, $categoriesById), MapsStore::read(__DIR__ . '/osm_places.json'));
  require_once __DIR__ . '/tourism-support.php';
  $tourismMainIds = [];
  foreach (imv_tourism_main_links() as $linkedPlace) $tourismMainIds[(int)$linkedPlace['id']] = true;
  foreach ($rows as &$row) $row['isTourism'] = isset($tourismMainIds[(int)($row['id'] ?? 0)]);
  unset($row);
 } catch (Throwable $error) {
  error_log('Search places feed: ' . $error->getMessage());
  http_response_code(503);echo '{"error":"Places unavailable"}';exit;
 }
 if ($_GET['feed'] === 'place') {
  $id = filter_var($_GET['id'] ?? 0, FILTER_VALIDATE_INT);
  foreach ($rows as $row) { if ((int)$row['id'] === $id) { echo json_encode($row, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);exit; } }
  http_response_code(404);echo '{"error":"Place not found"}';exit;
 }
 if ($_GET['feed'] === 'places') {
  header('Cache-Control: public, max-age=120');
  $fields=array_flip(['id','titleGE','titleEN','category','isTourism','city','addressGE','addressEN','features','visibleAccess','verified','venuePhotoUrl','accessibilitySource','accessibilityCheckedAt','lat','lng','openingHoursSchedule','openingHoursUnknown']);
  echo json_encode(array_map(static function($row)use($fields){return array_intersect_key($row,$fields);},$rows),JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);exit;
 }
 http_response_code(400);echo '{"error":"Unknown feed"}';exit;
}
header('Cache-Control: no-store');
?>
<!doctype html><html lang="<?= $en ? 'en' : 'ka' ?>"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title><?= $t('ძებნა და ობიექტის ინფორმაცია', 'Search & place details') ?> | Inclusive Map</title><link rel="icon" href="/favicon.ico"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap"><link rel="stylesheet" href="/assets/css/home-v2.css?v=<?= filemtime(__DIR__.'/assets/css/home-v2.css') ?>"><link rel="stylesheet" href="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.css"><link rel="stylesheet" href="/assets/css/search-v2.css?v=<?= filemtime(__DIR__.'/assets/css/search-v2.css') ?>"><script src="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.js" defer></script><script src="/assets/js/v2-saved-places.js?v=<?= filemtime(__DIR__.'/assets/js/v2-saved-places.js') ?>" defer></script><script src="/js/map/place-access.js?v=<?= filemtime(__DIR__.'/js/map/place-access.js') ?>" defer></script><script src="/assets/js/search-v2.js?v=<?= filemtime(__DIR__.'/assets/js/search-v2.js') ?>" defer></script><link rel="stylesheet" href="/assets/css/v2-navigation.css?v=<?= filemtime(__DIR__.'/assets/css/v2-navigation.css') ?>"><script src="/assets/js/v2-navigation.js?v=<?= filemtime(__DIR__.'/assets/js/v2-navigation.js') ?>" defer></script></head><body class="v2-search"><a class="skip" href="#results"><?= $t('გადასვლა შედეგებზე', 'Skip to results') ?></a>
<?php $showV2Search=true; include __DIR__.'/views/v2/header.php'; ?><div class="search-toolbar"><button id="open-filters"><?= $t('ხელმისაწვდომობა', 'Accessibility') ?> ⌄</button><button id="category-filter"><?= $t('ობიექტის კატეგორია', 'Business type') ?> ⌄</button><button id="open-now" aria-pressed="false"><?= $t('ახლა ღიაა', 'Open now') ?></button><label class="sr-only" for="city"><?= $t('ქალაქი', 'City') ?></label><select id="city"><option value=""><?= $t('ყველა ქალაქი', 'All cities') ?></option></select><button id="clear-filters" hidden><?= $t('გასუფთავება', 'Reset') ?></button><span id="active-filters"></span></div>
<main class="search-layout" id="main"><section id="results" class="results-panel"><a class="back-home" href="/home-v2.php<?= $en ? '?lang=en' : '' ?>">← <?= $t('მთავარი', 'Home') ?></a><h1><?= $t('აღმოაჩინე ადგილები', 'Explore nearby') ?></h1><p id="result-count" role="status"><?= $t('იტვირთება…', 'Loading…') ?></p><div id="result-cards" class="result-cards"></div><button id="load-more" class="text-button" hidden><?= $t('მეტის ჩატვირთვა', 'Load more') ?></button></section>
<section id="venue-panel" class="venue-panel" hidden aria-label="<?= $t('ობიექტის დეტალები', 'Place details') ?>"><div id="venue-content"></div></section>
<section class="map-panel" aria-label="<?= $t('რუკა', 'Map') ?>"><div class="map-tip"><span data-icon="book"></span><p><?= $t('პინზე ან ბარათზე დაჭერით იხილე დეტალები. ხელმისაწვდომობის ნიშნები ბაზაში არსებულ ინფორმაციას აჩვენებს.', 'Open a pin or card for details. Accessibility labels reflect recorded information.') ?></p><button id="dismiss-tip" aria-label="<?= $t('დახურვა', 'Close') ?>">×</button></div><div id="v2-map"></div><div class="map-top-controls"><div class="map-switch"><button id="known-only" aria-pressed="true"><?= $t('ინფორმაციით', 'With access info') ?></button><button id="all-on-map" aria-pressed="false"><?= $t('ყველა ადგილი', 'All places') ?></button></div><button id="refresh-map"><?= $t('ამ არეში ძებნა', 'Search this area') ?></button></div><button id="locate" class="locate" aria-label="<?= $t('ჩემი მდებარეობა', 'My location') ?>"><span data-icon="pin"></span></button><p id="map-error" hidden></p></section></main>
<div class="mobile-view-switch"><button id="list-view" aria-pressed="true"><?= $t('სია', 'List') ?></button><button id="map-view" aria-pressed="false"><?= $t('რუკა', 'Map') ?></button></div>
<dialog id="photo-dialog" class="photo-dialog"><button data-close="photo-dialog" aria-label="<?= $t('დახურვა', 'Close') ?>">×</button><button id="photo-prev" aria-label="<?= $t('წინა ფოტო', 'Previous photo') ?>">‹</button><figure><img id="photo-full" alt=""><figcaption id="photo-caption"></figcaption></figure><button id="photo-next" aria-label="<?= $t('შემდეგი ფოტო', 'Next photo') ?>">›</button></dialog>
<dialog id="filters-dialog" class="filter-dialog"><form id="filters-form"><div class="dialog-heading"><h2><?= $t('ხელმისაწვდომობის ფილტრები', 'Accessibility filters') ?></h2><button type="button" data-close="filters-dialog" aria-label="<?= $t('დახურვა', 'Close') ?>">×</button></div><label for="category"><?= $t('ობიექტის კატეგორია', 'Venue category') ?></label><select id="category"><option value=""><?= $t('ყველა კატეგორია', 'All categories') ?></option></select><fieldset><legend><?= $t('ჩემთვის მნიშვნელოვანია', 'Features I need') ?></legend><div id="features"></div></fieldset><p class="filter-note"><?= $t('ნაჩვენებია ბაზაში მითითებული მახასიათებლები. ვიზიტამდე გადაამოწმე ობიექტის სრული ინფორმაცია.', 'These are recorded features. Review the venue details before your visit.') ?></p><button class="primary" type="submit"><?= $t('შედეგების ჩვენება', 'Show results') ?></button></form></dialog>
<dialog id="app-dialog" class="app-dialog"><div class="app-heading"><h2 id="app-title"></h2><a id="app-full-link" href="/"><?= $t('სრულად გახსნა', 'Open full page') ?> ↗</a><button data-close="app-dialog" aria-label="<?= $t('დახურვა', 'Close') ?>">×</button></div><p id="app-status" role="status"></p><iframe id="app-frame" title="Inclusive Map" allow="geolocation; camera; microphone"></iframe></dialog>
<div id="toast" class="toast" role="status" hidden></div>
</body></html>
