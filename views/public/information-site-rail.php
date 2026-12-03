<?php
require_once __DIR__ . '/../../app/Support/SiteSettings.php';
$railPage = $pageSlug ?? '';
$railPrefix = $is_en ? '/en' : '';
$railLink = static function(string $slug) use ($railPrefix): string { return $railPrefix . '/' . $slug; };
?>
<aside class="info-site-rail" aria-label="<?php echo $is_en ? 'Site navigation' : 'საიტის ნავიგაცია'; ?>">
  <a class="info-site-brand" href="<?php echo $is_en ? '/en' : '/'; ?>">
    <img src="/images/inclusivemap-wordmark-round-dot.webp" width="560" height="88" alt="Inclusive Map"><span>BETA</span>
  </a>
  <nav class="info-site-mainnav">
    <a href="<?php echo $is_en ? '/en' : '/'; ?>"><span class="material-symbols-rounded">map</span><?php echo $is_en ? 'Map' : 'რუკა'; ?></a>
    <a href="<?php echo ($is_en ? '/en' : '/') . '?view=saved'; ?>"><span class="material-symbols-rounded">bookmark</span><?php echo $is_en ? 'Saved places' : 'შენახულები'; ?></a>
    <a href="<?php echo ($is_en ? '/en' : '/') . '?view=navigator'; ?>"><span class="material-symbols-rounded">alt_route</span><?php echo $is_en ? 'Route' : 'მარშრუტი'; ?></a>
    <a href="<?php echo ($is_en ? '/en' : '/') . '?view=companion'; ?>"><span class="material-symbols-rounded">volunteer_activism</span><?php echo $is_en ? 'Companion' : 'მეგზური'; ?></a>
    <?php if (MapsSiteSettings::get('features.projects', true)): ?><a href="<?php echo $is_en ? '/en/projects' : '/projects'; ?>"><span class="material-symbols-rounded">diversity_3</span><?php echo $is_en ? 'Projects' : 'პროექტები'; ?></a><?php endif; ?>
    <a href="<?php echo ($is_en ? '/en' : '/') . '?view=scanner'; ?>"><span class="material-symbols-rounded">document_scanner</span><?php echo $is_en ? 'AI Scanner' : 'AI სკანერი'; ?></a>
    <a href="<?php echo ($is_en ? '/en' : '/') . '?view=assistant'; ?>"><span class="material-symbols-rounded">smart_toy</span><?php echo $is_en ? 'AI Assistant' : 'AI ასისტენტი'; ?></a>
  </nav>
  <div class="info-site-rule"></div>
  <nav class="info-site-mainnav info-site-actions">
    <a href="<?php echo $is_en ? '/en/business' : '/business'; ?>" target="_blank" rel="noopener noreferrer"><span class="material-symbols-rounded">business_center</span><?php echo $is_en ? 'For businesses' : 'ბიზნესისთვის'; ?></a>
    <a class="active" href="<?php echo $railLink('faq'); ?>"><span class="material-symbols-rounded">info</span><?php echo $is_en ? 'Information' : 'ინფორმაცია'; ?></a>
  </nav>
  <div class="info-site-subnav">
    <a href="<?php echo ($is_en ? '/en' : '/') . '?open=about'; ?>"><?php echo $is_en ? 'About us' : 'ჩვენს შესახებ'; ?></a>
    <a class="<?php echo $railPage==='faq'?'current':''; ?>" href="<?php echo $railLink('faq'); ?>"><?php echo $is_en ? 'FAQ' : 'ხშირად დასმული კითხვები'; ?></a>
    <a class="<?php echo $railPage==='contact'?'current':''; ?>" href="<?php echo $railLink('contact'); ?>"><?php echo $is_en ? 'Contact' : 'კონტაქტი'; ?></a>
    <a class="<?php echo $railPage==='business'?'current':''; ?>" href="<?php echo $railLink('business'); ?>"><?php echo $is_en ? 'For businesses' : 'კომპანიებისთვის'; ?></a>
    <a class="<?php echo $railPage==='privacy'?'current':''; ?>" href="<?php echo $railLink('privacy'); ?>"><?php echo $is_en ? 'Privacy' : 'კონფიდენციალურობა'; ?></a>
    <a class="<?php echo $railPage==='terms'?'current':''; ?>" href="<?php echo $railLink('terms'); ?>"><?php echo $is_en ? 'Terms' : 'პირობები'; ?></a>
    <a class="<?php echo $railPage==='accessibility-statement'?'current':''; ?>" href="<?php echo $railLink('accessibility-statement'); ?>"><?php echo $is_en ? 'Accessibility statement' : 'ხელმისაწვდომობის განცხადება'; ?></a>
    <a class="<?php echo $railPage==='equal-opportunities-policy'?'current':''; ?>" href="<?php echo $railLink('equal-opportunities-policy'); ?>"><?php echo $is_en ? 'Equal opportunities' : 'თანაბარი შესაძლებლობები'; ?></a>
  </div>
</aside>
