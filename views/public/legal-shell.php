<?php
require_once __DIR__ . '/../../app/Support/SiteSettings.php';
$siteSettings = MapsSiteSettings::all();
$is_en = isset($_GET['lang']) && $_GET['lang'] === 'en';
$legalPages = [
  'privacy' => ['კონფიდენციალურობა', 'Privacy'],
  'terms' => ['გამოყენების პირობები', 'Terms'],
  'accessibility-statement' => ['ხელმისაწვდომობა', 'Accessibility'],
  'equal-opportunities-policy' => ['თანაბარი შესაძლებლობების პოლიტიკა', 'Equal opportunities policy'],
  'faq' => ['ხშირად დასმული კითხვები', 'FAQs'],
  'contact' => ['კონტაქტი', 'Contact'],
];
$title = $legalPages[$pageSlug][$is_en ? 1 : 0];
$legalLink = static function ($slug) use ($is_en) { return ($is_en ? '/en/' : '/') . $slug; };
$esc = static function ($value) { return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8'); };
if ($shellPart === 'start'):
require_once __DIR__.'/../../app/Support/ManagedContent.php';
MapsManagedContent::begin($pageSlug);
header('X-Frame-Options: SAMEORIGIN');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
?>
<!doctype html><html lang="<?php echo $is_en ? 'en' : 'ka'; ?>"><head><script src="/assets/js/button-feedback.js?v=<?= filemtime(dirname(__DIR__,2).'/assets/js/button-feedback.js') ?>" defer></script><link rel="stylesheet" href="/assets/css/mobile-input-safety.css?v=<?= filemtime(dirname(__DIR__,2).'/assets/css/mobile-input-safety.css') ?>"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title><?php echo $esc($title); ?> | Inclusive Map</title><link rel="icon" href="/favicon.ico?v=20261112"><link rel="stylesheet" href="/assets/css/local-fonts-v2.css?v=20261014"><link rel="stylesheet" href="/assets/css/business-page.css?v=<?= filemtime(dirname(__DIR__, 2) . '/assets/css/business-page.css') ?>"><link rel="stylesheet" href="/assets/css/legal-pages.css?v=<?= filemtime(dirname(__DIR__, 2) . '/assets/css/legal-pages.css') ?>"></head><body class="biz-page legal-page site-info-page"><?php $sitePageSlug=$pageSlug; $siteNavPart='header'; include __DIR__.'/site-info-nav.php'; ?><main class="site-info-layout"><?php $siteNavPart='side'; include __DIR__.'/site-info-nav.php'; ?><div class="site-info-main"><section class="legal-hero"><div class="legal-container"><h1><?php echo $esc($title); ?></h1><p><?php if ($sitePageSlug === 'accessibility-statement') echo $is_en ? 'How we make Inclusive Map easier to use and how you can tell us about a barrier.' : 'როგორ ვაუმჯობესებთ Inclusive Map-ის ხელმისაწვდომობას და როგორ შეგვატყობინოთ ბარიერის შესახებ.'; else echo $is_en ? 'Clear information about our map, accessibility and companion service.' : 'გასაგები ინფორმაცია რუკის, ხელმისაწვდომობისა და მეგზურის სერვისის შესახებ.'; ?></p></div></section><article class="legal-content">
<?php else: ?>
</article></div></main><footer class="biz-footer legal-footer"><div><a href="<?php echo $is_en ? '/en/business' : '/business'; ?>">Inclusive Map</a><span>© <?php echo date('Y'); ?> Inclusive International Hub</span></div><nav aria-label="<?php echo $is_en ? 'Legal links' : 'იურიდიული ბმულები'; ?>"><?php foreach ($legalPages as $slug => $labels): ?><a href="<?php echo $legalLink($slug); ?>"><?php echo $esc($labels[$is_en ? 1 : 0]); ?></a><?php endforeach; ?></nav></footer><script>const legalMenu=document.querySelector('.biz-nav'),legalToggle=document.querySelector('.biz-menu-toggle');legalToggle.addEventListener('click',()=>{const open=legalMenu.classList.toggle('is-menu-open');legalToggle.setAttribute('aria-expanded',String(open))});document.addEventListener('keydown',e=>{if(e.key==='Escape'){legalMenu.classList.remove('is-menu-open');legalToggle.setAttribute('aria-expanded','false')}});</script></body></html>
<?php endif; ?>

