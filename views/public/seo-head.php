<?php
$seoOrigin = 'https://inclusivemap.app';
$seoShareImage = '/images/inclusive-map-social.jpg';
$seoEscape = static fn ($value) => htmlspecialchars((string)$value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$seoCanonical = $seoOrigin . $seoAlternates[$is_en ? 'en' : 'ka'];
?>
<link rel="canonical" href="<?= $seoEscape($seoCanonical) ?>">
<?php foreach ($seoAlternates + ['x-default' => $seoAlternates['ka']] as $language => $alternate): ?>
<link rel="alternate" hreflang="<?= $seoEscape($language) ?>" href="<?= $seoEscape($seoOrigin . $alternate) ?>">
<?php endforeach; ?>
<meta name="description" content="<?= $seoEscape($infoDescription) ?>">
<meta property="og:type" content="website">
<meta property="og:title" content="<?= $seoEscape($infoTitle) ?>">
<meta property="og:description" content="<?= $seoEscape($infoDescription) ?>">
<meta property="og:url" content="<?= $seoEscape($seoCanonical) ?>">
<meta property="og:image" content="<?= $seoEscape($seoOrigin . $seoShareImage) ?>">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<script type="application/ld+json"><?= json_encode([
    '@context' => 'https://schema.org',
    '@type' => $infoSchemaType ?? 'WebPage',
    'name' => $infoTitle,
    'description' => $infoDescription,
    'url' => $seoCanonical,
    'inLanguage' => $is_en ? 'en' : 'ka',
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?></script>
