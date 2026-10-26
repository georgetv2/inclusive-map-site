<?php
$siteInfoPages = [
  'business' => ['ბიზნესისთვის', 'For business'],
  'business-tourism' => ['ინკლუზიური ტურიზმი', 'Inclusive tourism'],
  'privacy' => ['კონფიდენციალურობა', 'Privacy'],
  'terms' => ['გამოყენების პირობები', 'Terms'],
  'accessibility-statement' => ['ხელმისაწვდომობის განცხადება', 'Accessibility statement'],
  'equal-opportunities-policy' => ['თანაბარი შესაძლებლობების პოლიტიკა', 'Equal opportunities policy'],
  'faq' => ['ხშირად დასმული კითხვები', 'FAQs'],
  'contact' => ['კონტაქტი', 'Contact'],
];
$siteInfoUrl = static function ($slug) use ($is_en) {
  if ($slug === 'business-tourism') return ($is_en ? '/en/business' : '/business') . '?topic=inclusive-tourism';
  return ($is_en ? '/en/' : '/') . $slug;
};
$siteInfoEsc = static function ($value) { return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8'); };
if ($siteNavPart === 'header'): ?>
<header class="biz-header"><div class="biz-nav">
  <a class="biz-logo" href="<?php echo $siteInfoUrl('business'); ?>"><span class="biz-brand-lockup"><img src="/images/logo-desktop-heart-20261014-opt.webp" alt="Inclusive Map"><?php if ($sitePageSlug === 'business' || $sitePageSlug === 'business-tourism'): ?><small>For Business</small><?php endif; ?></span></a>
  <button class="biz-menu-toggle" type="button" aria-controls="site-info-nav" aria-expanded="false" aria-label="<?php echo $is_en ? 'Open menu' : 'მენიუს გახსნა'; ?>"><span class="material-symbols-rounded" aria-hidden="true">menu</span></button>
  <nav id="site-info-nav" aria-label="<?php echo $is_en ? 'Information pages' : 'საინფორმაციო გვერდები'; ?>">
    <?php foreach (['business', 'business-tourism', 'faq', 'contact'] as $slug): $labels = $siteInfoPages[$slug]; ?><a href="<?php echo $siteInfoUrl($slug); ?>" <?php echo $sitePageSlug === $slug ? 'aria-current="page"' : ''; ?>><?php echo $siteInfoEsc($labels[$is_en ? 1 : 0]); ?></a><?php endforeach; ?>
    <?php foreach (['privacy', 'terms', 'accessibility-statement', 'equal-opportunities-policy'] as $slug): $labels = $siteInfoPages[$slug]; ?><a class="site-info-mobile-link" href="<?php echo $siteInfoUrl($slug); ?>" <?php echo $sitePageSlug === $slug ? 'aria-current="page"' : ''; ?>><?php echo $siteInfoEsc($labels[$is_en ? 1 : 0]); ?></a><?php endforeach; ?>
  </nav>
  <div class="biz-nav-end"><div class="biz-lang"><a href="<?php echo $sitePageSlug === 'business-tourism' ? '/business?topic=inclusive-tourism' : '/' . $sitePageSlug; ?>" class="<?php echo $is_en ? '' : 'active'; ?>">GE</a><a href="<?php echo $sitePageSlug === 'business-tourism' ? '/en/business?topic=inclusive-tourism' : '/en/' . $sitePageSlug; ?>" class="<?php echo $is_en ? 'active' : ''; ?>">EN</a></div><a class="biz-nav-cta" href="<?php echo $is_en ? '/en' : '/'; ?>"><?php echo $is_en ? 'Open map' : 'რუკაზე გადასვლა'; ?></a></div>
</div></header>
<?php else: ?>
<div class="site-info-sidebar">
<aside class="legal-index" aria-label="<?php echo $is_en ? 'Pages' : 'გვერდები'; ?>">
  <?php foreach ($siteInfoPages as $slug => $labels): ?><a href="<?php echo $siteInfoUrl($slug); ?>" <?php echo $sitePageSlug === $slug ? 'aria-current="page"' : ''; ?>><?php echo $siteInfoEsc($labels[$is_en ? 1 : 0]); ?></a><?php endforeach; ?>
</aside>
<img class="site-info-banner" src="/images/disability-day-banner.webp" width="720" height="900" loading="lazy" decoding="async" alt="<?php echo $is_en ? 'International Day of Persons with Disabilities, 3 December 2026' : 'შშმ პირთა საერთაშორისო დღე, 3 დეკემბერი 2026'; ?>">
</div>
<?php endif; ?>
