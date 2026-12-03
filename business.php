<?php
$is_en = isset($_GET['lang']) && $_GET['lang'] === 'en';
$businessTopic = is_string($_GET['topic'] ?? null) ? $_GET['topic'] : '';
$businessBasePath = $is_en ? '/en/business' : '/business';
if ($businessTopic === 'how-it-works' || $businessTopic === 'add-information') {
    $target = $businessTopic === 'how-it-works'
        ? '?topic=map-discovery#plan-your-visit'
        : '#add-information';
    header('Location: ' . $businessBasePath . $target, true, 301);
    exit;
}
if ($businessTopic === 'venue-listing') {
    // Preserve incoming fragments from previously shared guide links.
    header('Location: ' . $businessBasePath, true, 301);
    exit;
}
$placeId = filter_var($_GET['place'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
$businessFormPage = $businessTopic === 'request';
if ($businessTopic === '' && $placeId) {
    header('Location: ' . $businessBasePath . '?topic=request&place=' . $placeId, true, 302);
    exit;
}
$businessFormUrl = $businessBasePath . '?topic=request';
$businessGuides = require __DIR__ . '/views/public/business-guide-content.php';
$businessGuide = $businessGuides[$businessTopic] ?? null;
$businessGuideSlugs = ['map-discovery' => 'business-discovery', 'accessibility-review' => 'business-review'];
$businessTourismPage = $businessTopic === 'inclusive-tourism';
function biz_text($ka, $en) { global $is_en; return $is_en ? $en : $ka; }
$infoTitle = ($businessFormPage ? biz_text('ობიექტის განაცხადი', 'Venue request')
    : ($businessGuide ? biz_text(...$businessGuide['title'])
    : ($businessTourismPage ? biz_text('ინკლუზიური ტურიზმი ბიზნესისთვის', 'Inclusive tourism for businesses')
    : biz_text('ბიზნესისთვის', 'For Business')))) . ' | Inclusive Map';
$infoDescription = $businessGuide ? biz_text(...$businessGuide['description'])
    : ($businessTourismPage
        ? biz_text('პრაქტიკული გზამკვლევი ტურისტული ბიზნესისთვის: ხელმისაწვდომობის ზუსტი აღწერა, სტუმრის გზა და ხშირად დასმული კითხვები.', 'A practical guide to inclusive tourism: clear accessibility details, the visitor journey and frequently asked questions.')
        : biz_text('დაამატეთ ან განაახლეთ ობიექტი Inclusive Map-ზე უფასოდ. აღწერეთ შესასვლელი, შიდა სივრცე, სველი წერტილი და პარკინგი ან მოითხოვეთ შემოწმება.', 'List or update your venue on Inclusive Map for free. Share details about entrances, indoor spaces, restrooms and parking, or request an accessibility review.'));
$topicQuery = $businessFormPage || $businessGuide || $businessTourismPage ? '?topic=' . rawurlencode($businessTopic) : '';
$seoAlternates = ['ka' => '/business' . $topicQuery, 'en' => '/en/business' . $topicQuery];
header('X-Frame-Options: SAMEORIGIN');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
require_once __DIR__.'/app/Support/ManagedContent.php';
MapsManagedContent::begin('business');
?>
<!doctype html>
<html lang="<?php echo $is_en ? 'en' : 'ka'; ?>">
<head>
  <script src="/assets/js/button-feedback.js?v=<?= filemtime(__DIR__.'/assets/js/button-feedback.js') ?>" defer></script>
  <link rel="stylesheet" href="/assets/css/mobile-input-safety.css?v=<?= filemtime(__DIR__.'/assets/css/mobile-input-safety.css') ?>">
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title><?= htmlspecialchars($infoTitle, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?></title>
  <?php require __DIR__ . '/views/public/seo-head.php'; ?>
  <link rel="icon" href="/favicon.ico?v=20261112">
  
  
  <link rel="stylesheet" href="/assets/css/local-fonts-v2.css?v=20261014">
  
  <link rel="stylesheet" href="/assets/css/business-page.css?v=<?= filemtime(__DIR__ . '/assets/css/business-page.css') ?>">
  <link rel="stylesheet" href="/assets/css/legal-pages.css?v=<?= filemtime(__DIR__ . '/assets/css/legal-pages.css') ?>">
  <link rel="stylesheet" href="/assets/css/business-tourism.css?v=<?= filemtime(__DIR__ . '/assets/css/business-tourism.css') ?>">
  <link rel="stylesheet" href="/assets/css/accessibility-icons.css?v=<?= filemtime(__DIR__ . '/assets/css/accessibility-icons.css') ?>">
<link rel="stylesheet" href="/assets/css/photo-drop.css?v=1"><script src="/assets/js/photo-drop.js?v=1" defer></script></head>
<body class="biz-page site-info-page business-info-page" id="top">
<?php $sitePageSlug=$businessFormPage ? 'business-request' : ($businessGuideSlugs[$businessTopic] ?? ($businessTourismPage ? 'business-tourism' : 'business')); $siteNavPart='header'; include __DIR__.'/views/public/site-info-nav.php'; ?>
<main class="site-info-layout">
<?php $siteNavPart='side'; include __DIR__.'/views/public/site-info-nav.php'; ?>
<div class="site-info-main">
<?php if ($businessTourismPage): include __DIR__ . '/views/public/business-inclusive-tourism.php'; elseif ($businessFormPage): ?>
  <section class="biz-contact" id="business-form"><div class="biz-container biz-contact-grid"><div class="biz-contact-intro"><h1><?php echo biz_text('მოგვიყევით თქვენი ობიექტის შესახებ','Tell us about your venue'); ?></h1><p><?php echo biz_text('აირჩიეთ განაცხადის ტიპი და შეავსეთ ფორმა. დამატება და რედაქტირება უფასოა; ცვლილებებს გამოქვეყნებამდე შევამოწმებთ.','Choose a request type and complete the form. Listing and edits are free and reviewed before publication.'); ?></p><div class="biz-contact-mark"><span class="material-symbols-rounded" aria-hidden="true">mail</span><span><?php echo biz_text('პირდაპირი კავშირი ჩვენს გუნდთან','Contact our team directly'); ?></span></div><div class="biz-contact-links"><div><span><?php echo biz_text('რუკაზე ობიექტების განთავსება','Map listings'); ?></span><a href="mailto:pin@inclusivemap.app">pin@inclusivemap.app</a></div><div><span><?php echo biz_text('სხვა საკითხები','Other inquiries'); ?></span><a href="mailto:info@inclusivehub.ge">info@inclusivehub.ge</a></div></div></div><?php include __DIR__ . '/views/public/business-request-form.php'; ?></div></section>
<?php elseif ($businessGuide): include __DIR__ . '/views/public/business-feature-guide.php'; else: ?>
  <section class="biz-hero" aria-labelledby="biz-title">
    <div class="biz-hero-copy"><h1 id="biz-title"><?php echo biz_text('ხელმისაწვდომი სივრცეები იწყება <em>ზუსტი ინფორმაციით</em>','Accessible places begin with <em>clear information</em>'); ?></h1><p><?php echo biz_text('დაამატეთ ან განაახლეთ ობიექტი უფასოდ. ხელმისაწვდომობის დამოუკიდებელი შემოწმება მოთხოვნის საფუძველზე ტარდება.','List or update your venue for free. Request an independent accessibility review when you are ready.'); ?></p><div class="biz-hero-actions"><a class="biz-button" href="<?= $businessFormUrl ?>"><?php echo biz_text('ობიექტის უფასოდ დამატება','Add a venue for free'); ?> <span aria-hidden="true">↗</span></a><a class="biz-button-quiet" href="#venue-listing"><?php echo biz_text('როგორ მუშაობს','How it works'); ?> <span aria-hidden="true">↗</span></a></div></div>
    <figure class="biz-product-preview" aria-label="<?= biz_text('Inclusive Map-ის აპის ეკრანები', 'Inclusive Map app screens') ?>">
      <img src="/images/business-venue-app.webp" width="620" height="1306" decoding="async" alt="<?= biz_text('ობიექტის დეტალური გვერდი', 'Venue details') ?>">
      <img src="/images/business-app-filters.webp" width="560" height="1084" decoding="async" alt="<?= biz_text('ძიების ფილტრები', 'Search filters') ?>">
    </figure>
  </section>
  <section class="biz-business-value" id="why"><div class="biz-container"><div class="biz-business-value-head"><h2><?php echo biz_text('რატომ არის ხელმისაწვდომობა მნიშვნელოვანი ბიზნესისთვის','Why accessibility matters for organisations'); ?></h2><p><?php echo biz_text('ზუსტი ინფორმაცია სტუმარს არჩევანში ეხმარება, ბიზნესს კი უკეთეს მომსახურებაში.','Clear information helps visitors choose and businesses serve them better.'); ?></p></div><div class="biz-business-value-grid"><article><span>01</span><h3><?php echo biz_text('ეს ბევრ ადამიანს ეხება','It affects many people'); ?></h3><p><?php echo biz_text('სტუმარს წინასწარ უნდა შეეძლოს გაიგოს, შეძლებს თუ არა თქვენს ობიექტში შესვლას და გადაადგილებას.','Visitors should be able to tell in advance whether they can enter and move around your venue.'); ?></p></article><article><span>02</span><h3><?php echo biz_text('ადაპტაცია თვალსაჩინო უნდა იყოს','Make accessibility visible'); ?></h3><p><?php echo biz_text('პანდუსის, შესასვლელისა და სხვა პირობების აღწერა სტუმარს სწორი არჩევანის გაკეთებაში ეხმარება.','Describe ramps, entrances and other features so visitors can make an informed choice.'); ?></p></article><article><span>03</span><h3><?php echo biz_text('გაურკვევლობა დაკარგული შესაძლებლობაა','Uncertainty costs opportunities'); ?></h3><p><?php echo biz_text('როცა ობიექტის პირობები უცნობია, სტუმარმა შეიძლება ვიზიტზე უარი თქვას.','Visitors may decide not to come when they cannot find the details they need.'); ?></p></article></div></div></section>
  <?php include __DIR__ . '/views/public/business-home-blocks.php'; ?>
  <?php include __DIR__ . '/views/public/business-guide-index.php'; ?>
  <section class="biz-process" id="how"><div class="biz-container"><div class="biz-section-head"><h2><?php echo biz_text('სამი გზა დასაწყებად','Three ways to get started'); ?></h2><p><?php echo biz_text('აირჩიეთ სასურველი მოქმედება და გამოგვიგზავნეთ განაცხადი.','Choose what you need and send us your request.'); ?></p></div><div class="biz-process-grid"><article><span class="biz-process-num">01</span><h3><?php echo biz_text('დაამატეთ ობიექტი','List your venue'); ?></h3><p><?php echo biz_text('განთავსება უფასოა. მონაცემებს გამოქვეყნებამდე შევამოწმებთ.','Listing is free. We review details before publishing.'); ?></p><a href="<?= $businessFormUrl ?>&amp;kind=add"><?php echo biz_text('ობიექტის დამატება','Add a venue'); ?> ↗</a></article><article><span class="biz-process-num">02</span><h3><?php echo biz_text('დაარედაქტირეთ არსებული ობიექტი','Edit an existing venue'); ?></h3><p><?php echo biz_text('აირჩიეთ არსებული ობიექტი და გამოგვიგზავნეთ ცვლილებები.','Select your venue and send us the changes.'); ?></p><a href="<?= $businessFormUrl ?>&amp;kind=edit"><?php echo biz_text('ობიექტის რედაქტირება','Edit a venue'); ?> ↗</a></article><article><span class="biz-process-num">03</span><h3><?php echo biz_text('მოითხოვეთ ვერიფიკაცია','Request verification'); ?></h3><p><?php echo biz_text('ადაპტაციის პირობებს შევამოწმებთ ადგილზე ან საკმარისი მასალით დისტანციურად.','We review accessibility on site or remotely with sufficient evidence.'); ?></p><a href="<?= $businessFormUrl ?>&amp;kind=review"><?php echo biz_text('ვერიფიკაციის მოთხოვნა','Request verification'); ?> ↗</a></article></div></div></section>
  <section class="biz-verification biz-container" id="verification"><div class="biz-verification-copy"><h2><?php echo biz_text('„შემოწმებულია“ ნიშნავს შემოწმებულს','“Reviewed” should mean reviewed'); ?></h2><p><?php echo biz_text('ვერიფიკაციის ნიშანი აჩვენებს, რომელი პირობები შევამოწმეთ, როდის და რა გზით. ობიექტის დამატება ან რედაქტირება ამ ნიშანს ავტომატურად არ ანიჭებს.','The verification status shows what we checked, when and how. Listing or editing a venue does not grant this status automatically.'); ?></p><p class="biz-verification-note"><?php echo biz_text('ნებაყოფლობითი შემოწირულობა შემოწმების შედეგზე ან ობიექტის ხილვადობაზე გავლენას არ ახდენს.','Voluntary donations do not affect review results or a venue’s visibility.'); ?></p></div><div class="biz-status-visual"><div class="biz-status-top"><span class="material-symbols-rounded" aria-hidden="true">verified</span><?php echo biz_text('ხელმისაწვდომობის მონაცემები','ACCESSIBILITY DETAILS'); ?></div><div class="biz-status-card"><span class="biz-status-symbol"><span class="material-symbols-rounded" aria-hidden="true">verified</span></span><strong><?php echo biz_text('შემოწმებულია','Reviewed'); ?></strong><p><?php echo biz_text('შესასვლელი · ადგილზე','Entrance · on site'); ?></p><small><?php echo biz_text('ნიმუში · თებერვალი 2026','Example · February 2026'); ?></small></div></div></section>
  <?php include __DIR__ . '/views/public/business-venue-listing.php'; ?>
  <section class="biz-contact" id="business-form"><div class="biz-container"><a class="biz-button" href="<?= $businessFormUrl ?>"><?= biz_text('განაცხადის ფორმის გახსნა', 'Open the venue request form') ?> <span aria-hidden="true">↗</span></a></div></section>
<?php endif; ?>
</div></main>
<footer class="biz-footer"><div><a href="<?php echo $is_en ? '/en' : '/'; ?>">Inclusive Map</a><span>© <?php echo date('Y'); ?> Inclusive International Hub</span></div><nav class="biz-resource-links" aria-label="<?php echo biz_text('ინფორმაცია და წესები','Information and policies'); ?>"><a href="<?php echo $is_en ? '/en/faq' : '/faq'; ?>"><?php echo biz_text('კითხვები','FAQs'); ?></a><a href="<?php echo $is_en ? '/en/privacy' : '/privacy'; ?>"><?php echo biz_text('კონფიდენციალურობა','Privacy'); ?></a><a href="<?php echo $is_en ? '/en/terms' : '/terms'; ?>"><?php echo biz_text('პირობები','Terms'); ?></a><a href="<?php echo $is_en ? '/en/accessibility-statement' : '/accessibility-statement'; ?>"><?php echo biz_text('ხელმისაწვდომობა','Accessibility'); ?></a><a href="<?php echo $is_en ? '/en/equal-opportunities-policy' : '/equal-opportunities-policy'; ?>"><?php echo biz_text('თანაბარი შესაძლებლობები','Equal opportunities'); ?></a></nav></footer>
<script>
let bizScrollFrame=0;
document.querySelectorAll('a[href^="#"]').forEach(function(link){link.addEventListener('click',function(event){const target=document.querySelector(this.getAttribute('href'));if(!target)return;event.preventDefault();cancelAnimationFrame(bizScrollFrame);const start=window.scrollY;const destination=target.id==='top'?0:Math.max(0,target.getBoundingClientRect().top+start-document.querySelector('.biz-header').offsetHeight-14);history.pushState(null,'',this.getAttribute('href'));const duration=1250;const startTime=performance.now();function tick(now){const progress=Math.min(1,(now-startTime)/duration);const eased=(1-Math.cos(Math.PI*progress))/2;window.scrollTo(0,start+(destination-start)*eased);if(progress<1)bizScrollFrame=requestAnimationFrame(tick);}bizScrollFrame=requestAnimationFrame(tick);});});
const bizNavLinks=[...document.querySelectorAll('.biz-nav nav > a[href^="#"]')];const bizSections=bizNavLinks.map(link=>document.querySelector(link.getAttribute('href'))).filter(Boolean);let bizScrollTick=false;function updateBizNav(){document.querySelector('.biz-header').classList.toggle('is-scrolled',window.scrollY>20);let active='';for(const section of bizSections){if(section.getBoundingClientRect().top<window.innerHeight*.42)active='#'+section.id;}bizNavLinks.forEach(link=>link.classList.toggle('is-active',link.getAttribute('href')===active));bizScrollTick=false;}window.addEventListener('scroll',function(){if(!bizScrollTick){bizScrollTick=true;requestAnimationFrame(updateBizNav);}},{passive:true});updateBizNav();
const bizMenu=document.querySelector('.biz-nav'),bizMenuButton=document.querySelector('.biz-menu-toggle');function closeBizMenu(){bizMenu.classList.remove('is-menu-open');bizMenuButton.setAttribute('aria-expanded','false');bizMenuButton.setAttribute('aria-label',document.documentElement.lang==='en'?'Open menu':'მენიუს გახსნა');bizMenuButton.querySelector('.material-symbols-rounded').textContent='menu'}bizMenuButton.addEventListener('click',function(){const open=!bizMenu.classList.contains('is-menu-open');bizMenu.classList.toggle('is-menu-open',open);this.setAttribute('aria-expanded',String(open));this.setAttribute('aria-label',open?(document.documentElement.lang==='en'?'Close menu':'მენიუს დახურვა'):(document.documentElement.lang==='en'?'Open menu':'მენიუს გახსნა'));this.querySelector('.material-symbols-rounded').textContent=open?'close':'menu'});bizMenu.querySelectorAll('nav a').forEach(link=>link.addEventListener('click',closeBizMenu));document.addEventListener('click',event=>{if(!bizMenu.contains(event.target))closeBizMenu()});document.addEventListener('keydown',event=>{if(event.key==='Escape'&&bizMenu.classList.contains('is-menu-open')){closeBizMenu();bizMenuButton.focus()}});window.addEventListener('resize',()=>{if(window.innerWidth>1100)closeBizMenu()});
</script>
<?php if ($businessFormPage): ?><script src="/assets/js/business-form.js?v=20261113request" defer></script><?php endif; ?>
</body></html>

