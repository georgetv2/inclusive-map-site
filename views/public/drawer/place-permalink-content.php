<?php
if (empty($placeRoute)) { http_response_code(404); return; }
$placeEscape = static fn(string $text): string => htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$placeLabels = [
    'wheelchair'=>['ეტლით ხელმისაწვდომობა','Wheelchair access'],
    'ramp'=>['პანდუსი','Ramp'],
    'toilet'=>['ადაპტირებული საპირფარეშო','Accessible restroom'],
    'parking'=>['ადაპტირებული პარკინგი','Accessible parking'],
    'seating'=>['დასაჯდომი სივრცე','Seating'],
    'braille'=>['ბრაილი ან ტაქტილური ნიშნები','Braille or tactile signs'],
    'path'=>['ადაპტირებული ბილიკი','Accessible path'],
];
?>
<section id="place-permalink-summary" class="place-category-section" style="padding:16px;overflow:auto" aria-labelledby="place-permalink-title">
<?php if ($seoPlace): ?>
  <h1 id="place-permalink-title"><?= $placeEscape($placeTitle) ?></h1>
  <?php if ($placeAddress !== ''): ?><p><?= $placeEscape($placeAddress) ?></p><?php endif; ?>
  <h2><?= $is_en ? 'Recorded accessibility features' : 'ხელმისაწვდომობის მონაცემები' ?></h2>
  <?php
  require_once dirname(__DIR__, 3) . '/app/Data/MapsStore.php';
  require_once dirname(__DIR__, 3) . '/app/Support/VenueAccessVisibility.php';
  $categoriesById = array_column(MapsStore::read(dirname(__DIR__, 3) . '/categories.json'), null, 'id');
  $visibleAccess = MapsVenueAccessVisibility::forPlace($seoPlace, $categoriesById);
  $featureGroups = ['wheelchair' => 'entrance', 'ramp' => 'entrance', 'toilet' => 'restroom', 'parking' => 'parking'];
  $placeFeatures = array_intersect_key($placeLabels, array_flip(array_filter((array)($seoPlace['features'] ?? []), 'is_string')));
  $placeFeatures = array_filter($placeFeatures, static fn(string $key): bool =>
    !isset($featureGroups[$key]) || in_array($featureGroups[$key], $visibleAccess, true), ARRAY_FILTER_USE_KEY);
  ?>
  <?php if ($placeFeatures): ?>
    <ul><?php foreach ($placeFeatures as $label): ?><li><?= $placeEscape($label[$is_en ? 1 : 0]) ?></li><?php endforeach; ?></ul>
  <?php else: ?>
    <p><?= $is_en ? 'Accessibility information is currently unknown.' : 'ხელმისაწვდომობის შესახებ ინფორმაცია ჯერ უცნობია.' ?></p>
  <?php endif; ?>
  <?php $placeBrand = MapsPlacePermalinks::brand($seoPlace); if ($placeBrand): ?>
    <p><a href="<?= $placeEscape(MapsPlacePermalinks::brandPath($placeBrand, $is_en)) ?>"><?= $placeEscape($placeBrand[$is_en ? 'en' : 'ge']) ?> · <?= $is_en ? 'All branches' : 'ყველა ფილიალი' ?></a></p>
  <?php endif; ?>
<?php elseif ($seoBrand): ?>
  <h1 id="place-permalink-title"><?= $placeEscape($brandTitle) ?></h1>
  <ul>
  <?php foreach ($brandPlaces as $branch): ?>
    <li><a href="<?= $placeEscape(MapsPlacePermalinks::path($branch, $is_en)) ?>"><?= $placeEscape(MapsPlacePermalinks::label($branch, 'address', $is_en) ?: $brandTitle . ' · ' . $branch['id']) ?></a></li>
  <?php endforeach; ?>
  </ul>
<?php endif; ?>
</section>
