<?php
$siteInfoPages = [
  'business' => ['ბიზნესისთვის', 'For business'],
  'business-request' => ['ობიექტის განაცხადი', 'Venue request'],
  'business-discovery' => ['როგორ გიპოვიან რუკაზე', 'How visitors find you'],
  'business-tourism' => ['ინკლუზიური ტურიზმი', 'Inclusive tourism'],
  'statistics' => ['სტატისტიკა', 'Statistics'],
  'accessibility-statement' => ['ხელმისაწვდომობა', 'Accessibility'],
  'business-review' => ['ხელმისაწვდომობის შემოწმება', 'Accessibility review'],
  'privacy' => ['კონფიდენციალურობა', 'Privacy'],
  'terms' => ['გამოყენების პირობები', 'Terms'],
  'equal-opportunities-policy' => ['თანაბარი შესაძლებლობების პოლიტიკა', 'Equal opportunities policy'],
  'faq' => ['ხშირად დასმული კითხვები', 'FAQs'],
  'contact' => ['კონტაქტი', 'Contact'],
];
$siteBusinessTopics = [
  'business-request' => 'request',
  'business-discovery' => 'map-discovery',
  'business-review' => 'accessibility-review',
  'business-tourism' => 'inclusive-tourism',
];
$siteInfoUrl = static function ($slug, $english = null) use ($is_en, $siteBusinessTopics) {
  $prefix = ($english ?? $is_en) ? '/en/' : '/';
  if (isset($siteBusinessTopics[$slug])) {
    $url = $prefix . 'business?topic=' . $siteBusinessTopics[$slug];
    if ($slug === 'business-request' && $english !== null) {
      $place = filter_var($_GET['place'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
      $kind = $_GET['kind'] ?? '';
      if ($place) $url .= '&amp;place=' . $place;
      if (in_array($kind, ['add', 'edit', 'review'], true)) $url .= '&amp;kind=' . $kind;
    }
    return $url;
  }
  return $prefix . $slug;
};
$siteInfoEsc = static function ($value) { return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8'); };
if ($siteNavPart === 'header'): ?>
<header class="biz-header"><div class="biz-nav">
  <a class="biz-logo" href="<?php echo $siteInfoUrl('business'); ?>"><span class="biz-brand-lockup"><img src="/images/inclusivemap-wordmark-round-dot.webp" width="560" height="88" alt="Inclusive Map"><?php if ($sitePageSlug === 'business' || isset($siteBusinessTopics[$sitePageSlug])): ?><small>For Business</small><?php endif; ?></span></a>
  <button class="biz-menu-toggle" type="button" aria-controls="site-info-nav" aria-expanded="false" aria-label="<?php echo $is_en ? 'Open menu' : 'მენიუს გახსნა'; ?>"><span class="material-symbols-rounded" aria-hidden="true">menu</span></button>
  <nav id="site-info-nav" aria-label="<?php echo $is_en ? 'Information pages' : 'საინფორმაციო გვერდები'; ?>">
    <?php foreach (['business', 'business-tourism', 'faq', 'contact'] as $slug): $labels = $siteInfoPages[$slug]; ?><a href="<?php echo $siteInfoUrl($slug); ?>" <?php echo $sitePageSlug === $slug ? 'aria-current="page"' : ''; ?>><?php echo $siteInfoEsc($labels[$is_en ? 1 : 0]); ?></a><?php endforeach; ?>
<?php foreach (['business-request', 'business-discovery', 'statistics', 'accessibility-statement', 'business-review', 'privacy', 'terms', 'equal-opportunities-policy'] as $slug): $labels = $siteInfoPages[$slug]; ?><a class="site-info-mobile-link" href="<?php echo $siteInfoUrl($slug); ?>" <?php echo $sitePageSlug === $slug ? 'aria-current="page"' : ''; ?>><?php echo $siteInfoEsc($labels[$is_en ? 1 : 0]); ?></a><?php endforeach; ?>
  </nav>
  <div class="biz-nav-end"><div class="biz-lang"><a href="<?php echo $siteInfoUrl($sitePageSlug, false); ?>" class="<?php echo $is_en ? '' : 'active'; ?>">GE</a><a href="<?php echo $siteInfoUrl($sitePageSlug, true); ?>" class="<?php echo $is_en ? 'active' : ''; ?>">EN</a></div><a class="biz-nav-cta" href="<?php echo $is_en ? '/en' : '/'; ?>"><?php echo $is_en ? 'Open map' : 'რუკაზე გადასვლა'; ?></a></div>
</div></header>
<?php else: ?>
<div class="site-info-sidebar">
<aside aria-label="<?= $is_en ? 'Pages' : 'გვერდები' ?>">
  <?php
  $supportPages = ['business-review', 'privacy', 'terms', 'equal-opportunities-policy', 'faq', 'contact'];
  $guidePages = array_values(array_diff(array_keys($siteInfoPages), $supportPages));
  foreach ([
    [$guidePages, ['ბიზნესი და გზამკვლევები', 'Business and guides']],
    [$supportPages, ['დახმარება და წესები', 'Support and policies']],
  ] as [$slugs, $groupLabels]):
  ?>
    <nav class="legal-index site-info-group" aria-label="<?= $siteInfoEsc($groupLabels[$is_en ? 1 : 0]) ?>">
      <p class="site-info-group-title"><?= $siteInfoEsc($groupLabels[$is_en ? 1 : 0]) ?></p>
      <?php foreach ($slugs as $slug): ?>
        <a href="<?= $siteInfoUrl($slug) ?>" <?= $sitePageSlug === $slug ? 'aria-current="page"' : '' ?>><?= $siteInfoEsc($siteInfoPages[$slug][$is_en ? 1 : 0]) ?></a>
      <?php endforeach; ?>
    </nav>
  <?php endforeach; ?>
</aside>
<img class="site-info-banner" src="/images/disability-day-banner.webp" width="720" height="900" loading="lazy" decoding="async" alt="<?php echo $is_en ? 'International Day of Persons with Disabilities, 3 December 2026' : 'შშმ პირთა საერთაშორისო დღე, 3 დეკემბერი 2026'; ?>">
</div>
<?php endif; ?>
