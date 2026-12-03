<?php
$request_uri = $_SERVER['REQUEST_URI'] ?? '/';
require_once __DIR__ . '/app/Support/PlacePermalinks.php';
$requestPath = rawurldecode((string)(parse_url($request_uri, PHP_URL_PATH) ?: '/'));
if (preg_match('#^/(?:en/)?verify/?$#iD', $requestPath)) {
    header('Location: https://verify.inclusivemap.app/', true, 302);
    exit;
}
// Some hosting fallbacks still hand unmatched requests to the map entry point.
if (!preg_match('#^/(?:index\.php|(?:en/)?(?:tourism|places/[^/]+(?:/[^/]+)?|projects(?:/(?:[^/]+-)?[a-f0-9]{24})?|[uv]/[^/]+)|[uv][a-z0-9]{5,}|en)?/?$#iD', $requestPath)) {
    require __DIR__ . '/404.php';
    return;
}
if(($_GET['view']??'')==='statistics'){
  $filters=array_filter($_GET,static function($value,$key){return is_string($key)&&strpos($key,'stats_')===0&&is_scalar($value);},ARRAY_FILTER_USE_BOTH);
  $target=(($_GET['lang']??'')==='en')?'/en/statistics':'/statistics';
  header('Location: '.$target.($filters?'?'.http_build_query($filters):''),true,302);exit;
}
require_once __DIR__ . '/session_helper.php';
if (($_GET['verify_login'] ?? '') === '1') { header('Referrer-Policy: no-referrer'); }
require_once __DIR__ . '/app/Support/SiteSettings.php';
$siteSettings = MapsSiteSettings::all();
$is_logged_in = !empty($_SESSION['user_id']);
header('X-Frame-Options: SAMEORIGIN');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Strict-Transport-Security: max-age=31536000; includeSubDomains; preload');
header('Permissions-Policy: geolocation=(self), camera=(self), microphone=(self)');
header("Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://api.mapbox.com https://accounts.google.com https://challenges.cloudflare.com https://cdn.jsdelivr.net https://www.googletagmanager.com https://static.cloudflareinsights.com; worker-src 'self' blob:; child-src 'self' blob:; style-src 'self' 'unsafe-inline' https:; img-src 'self' https: data: blob:; font-src 'self' https: data:; connect-src 'self' https: wss: blob:; frame-src 'self' https://accounts.google.com https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; upgrade-insecure-requests;");
header("Cache-Control: no-cache, no-store, must-revalidate");
header("X-LiteSpeed-Cache-Control: no-cache");
header("Pragma: no-cache");
header("Expires: 0");

$cookie_lang = $_COOKIE['lang'] ?? '';
$is_en = (
    strpos($request_uri, '/en') === 0 || 
    preg_match('#^/en(/|\?|$)#i', $request_uri) || 
    (isset($_GET['lang']) && strtolower($_GET['lang']) === 'en') ||
    ($requestPath !== '/' && strtolower($cookie_lang) === 'en') ||
    (isset($_SERVER['REDIRECT_QUERY_STRING']) && strpos($_SERVER['REDIRECT_QUERY_STRING'], 'lang=en') !== false)
);
$html_lang = $is_en ? 'en' : 'ka';
$seoLang = $is_en ? 'en' : 'ge';
$seo = $siteSettings['seo'][$seoLang] ?? [];
$isProjectsRoute = (bool)preg_match('#^/(?:en/)?projects(?:/|$)#u', $requestPath);
$placeRoute = preg_match('#^/(en/)?places/([^/]+)(?:/([^/]+))?/?$#uD', $requestPath, $placeRouteParts) === 1;
$isTourismRoute = (bool)preg_match('#^/(?:en/)?tourism/?$#u', $requestPath);
if ($isProjectsRoute && !MapsSiteSettings::get('features.projects', true)) { http_response_code(404); exit('Not Found'); }
if ($isProjectsRoute || $isTourismRoute || $placeRoute) {
    $is_en = strpos($requestPath, '/en/') === 0;
    $html_lang = $is_en ? 'en' : 'ka';
    $seoLang = $is_en ? 'en' : 'ge';
    $seo = $siteSettings['seo'][$seoLang] ?? [];
}
$projectId = (string)($_GET['community_project'] ?? '');
$project = null;
$projectPrefix = $is_en ? '/en/projects' : '/projects';
$canonicalPath = $isProjectsRoute ? $projectPrefix : ($is_en ? '/en' : '/');
if ($isTourismRoute) $canonicalPath = $is_en ? '/en/tourism' : '/tourism';
if (preg_match('/^[a-f0-9]{24}$/', $projectId)) {
    try {
        require_once __DIR__ . '/app/Database/Connection.php';
        $projectQuery = MapsDatabaseConnection::get()->prepare('SELECT id, title, summary, photo_path FROM community_projects WHERE id = ?');
        $projectQuery->execute([$projectId]);
        $project = $projectQuery->fetch() ?: null;
    } catch (Throwable $error) {
        error_log('Project permalink lookup failed: ' . $error->getMessage());
    }
    if ($project) {
        $slug = mb_strtolower((string)$project['title'], 'UTF-8');
        $slug = trim((string)preg_replace('/[^\p{L}\p{N}]+/u', '-', $slug), '-');
        $slug = mb_substr($slug ?: 'project', 0, 80, 'UTF-8');
        $canonicalPath = $projectPrefix . '/' . rawurlencode($slug) . '-' . $projectId;
        if ($isProjectsRoute && rtrim($requestPath, '/') !== rawurldecode($canonicalPath)) {
            header('Location: https://inclusivemap.app' . $canonicalPath, true, 301);
            exit;
        }
    } else {
        http_response_code(404);
    }
}
$pageHeading = $is_en ? 'Inclusive Accessibility Map of Georgia' : 'საქართველოს ინკლუზიური ხელმისაწვდომობის რუკა';
$pageTitle = $seo['title'] ?? 'Inclusive Map';
$pageDescription = $seo['description'] ?? '';
if ($isProjectsRoute) {
    $pageHeading = $is_en ? 'Community Accessibility Projects' : 'საზოგადოებრივი პროექტები ხელმისაწვდომობისთვის';
    $pageTitle = $pageHeading . ' | Inclusive Map';
    $pageDescription = $is_en
        ? 'Discover community projects improving accessibility in Georgia. Find local teams, explore volunteer roles and join an initiative on Inclusive Map.'
        : 'აღმოაჩინე საქართველოში ხელმისაწვდომობაზე მომუშავე საზოგადოებრივი პროექტები, მოძებნე ადგილობრივი გუნდები და ჩაერთე შენთვის საინტერესო ინიციატივაში.';
}
if ($project) {
    $pageHeading = $project['title'];
    $pageTitle = $pageHeading . ' | Inclusive Map';
    $pageDescription = mb_substr(trim((string)preg_replace('/\s+/u', ' ', (string)$project['summary'])), 0, 160, 'UTF-8') ?: $pageDescription;
}
if ($isTourismRoute) {
    $pageHeading = $is_en ? 'Inclusive Tourism in Georgia' : 'ინკლუზიური ტურიზმი საქართველოში';
    $pageTitle = $pageHeading . ' | Inclusive Map';
    $pageDescription = $is_en
        ? 'Explore tourist destinations in Georgia, check available accessibility details and plan an inclusive trip. Request a local volunteer companion if needed.'
        : 'აღმოაჩინე საქართველოს ტურისტული ადგილები, გაეცანი ხელმისაწვდომობის მონაცემებს და დაგეგმე მოგზაურობა. საჭიროებისას მოითხოვე ადგილობრივი მოხალისე მეგზური.';
}
$defaultOgImage = 'https://inclusivemap.app/images/inclusive-map-social.jpg';
$pageOgImage = $project && strpos((string)$project['photo_path'], '/') === 0 ? 'https://inclusivemap.app' . $project['photo_path'] : $defaultOgImage;
$seoPlace = null;
$seoBrand = null;
$brandPlaces = [];
$placeAlternates = [];
$placeId = is_string($_GET['place'] ?? null) ? $_GET['place'] : '';
$legacyPlaceRoute = in_array(rtrim($requestPath, '/'), ['', '/en', '/index.php'], true);
if ($placeRoute) {
    $lastPart = ($placeRouteParts[3] ?? '') !== '' ? $placeRouteParts[3] : $placeRouteParts[2];
    if (preg_match('/-[1-9][0-9]{0,9}$/D', $lastPart, $idMatch)) {
        $placeId = substr($idMatch[0], 1);
    } else {
        $placeId = '';
        if (empty($placeRouteParts[3])) $seoBrand = MapsPlacePermalinks::findBrand($placeRouteParts[2]);
    }
}
try {
    if ($placeId !== '' && !$isProjectsRoute && !$project) {
        if (preg_match('/^[1-9][0-9]{0,9}$/D', $placeId)) {
            $query = MapsDatabaseConnection::get()->prepare('SELECT payload FROM places WHERE id = ? AND active = 1');
            $query->execute([$placeId]);
            $payload = $query->fetchColumn();
            $seoPlace = $payload ? json_decode((string)$payload, true) : null;
        }
        if (!is_array($seoPlace)) http_response_code(404);
    } elseif ($seoBrand) {
        $query = MapsDatabaseConnection::get()->prepare("SELECT payload FROM places WHERE active = 1 AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.titleEN')) = ? ORDER BY id");
        $query->execute([$seoBrand['title']]);
        while ($payload = $query->fetchColumn()) {
            $row = json_decode((string)$payload, true);
            if (is_array($row) && MapsPlacePermalinks::indexable($row) && ($row['titleEN'] ?? '') === $seoBrand['title']) $brandPlaces[] = $row;
        }
        if (!$brandPlaces) $seoBrand = null;
    }
} catch (Throwable $error) {
    error_log('Place permalink lookup failed');
    http_response_code(503);
    exit('Places are temporarily unavailable.');
}
if ($placeRoute && (!$seoBrand && (!$seoPlace || !MapsPlacePermalinks::indexable($seoPlace)))) {
    require __DIR__ . '/404.php';
    return;
}
if ($seoPlace) {
    $placeTitle = MapsPlacePermalinks::label($seoPlace, 'title', $is_en);
    $placeAddress = MapsPlacePermalinks::label($seoPlace, 'address', $is_en);
    $pageTitle = $placeTitle . ' | Inclusive Map';
    $pageDescription = mb_substr(trim($placeTitle . '. ' . $placeAddress . '. ' . ($is_en ? 'View available accessibility information, photos and companion options.' : 'ნახეთ ხელმისაწვდომობის არსებული მონაცემები, ფოტოები და მეგზურის მოთხოვნის შესაძლებლობა.')), 0, 160, 'UTF-8');
    if (MapsPlacePermalinks::indexable($seoPlace) && ($legacyPlaceRoute || $placeRoute)) {
        $placeAlternates = ['ka'=>MapsPlacePermalinks::path($seoPlace, false),'en'=>MapsPlacePermalinks::path($seoPlace, true)];
        $canonicalPath = $placeAlternates[$is_en ? 'en' : 'ka'];
    } else {
        $canonicalPath = ($is_en ? '/en' : '/') . '?place=' . rawurlencode($placeId);
    }
    $placeImage = (string)($seoPlace['venuePhotoUrl'] ?? '');
    if ($placeImage === '' && $placeRoute) {
        require_once __DIR__ . '/place-photo-storage.php';
        try {
            foreach (place_photo_records() as $photo) {
                if (($photo['status'] ?? '') === 'approved'
                    && (string)($photo['place_id'] ?? '') === $placeId) {
                    $placeImage = place_photo_public_record($photo)['full'];
                    if (strpos($placeImage, 'uploads/place-photos/') === 0) $placeImage = '/' . $placeImage;
                    break;
                }
            }
        } catch (Throwable $e) {
            // Place metadata remains available if the public photo catalog cannot be read.
        }
    }
    if (strpos($placeImage, '/') === 0 && strpos($placeImage, '//') !== 0) {
        $pageOgImage = 'https://inclusivemap.app' . $placeImage;
    } elseif (preg_match('#^https://#i', $placeImage)) {
        $pageOgImage = $placeImage;
    }
} elseif ($seoBrand) {
    $brandTitle = $seoBrand[$is_en ? 'en' : 'ge'];
    $pageTitle = $brandTitle . ' | Inclusive Map';
    $pageDescription = $is_en ? 'Find ' . $brandTitle . ' branches and their recorded accessibility features.' : $brandTitle . ' — ფილიალები და მათი ხელმისაწვდომობის მონაცემები.';
    $placeAlternates = ['ka'=>MapsPlacePermalinks::brandPath($seoBrand, false),'en'=>MapsPlacePermalinks::brandPath($seoBrand, true)];
    $canonicalPath = $placeAlternates[$is_en ? 'en' : 'ka'];
}
if ($placeAlternates && ($legacyPlaceRoute || $placeRoute) && $requestPath !== rawurldecode($canonicalPath)
    && in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', ['GET','HEAD'], true)) {
    $params = array_filter($_GET, 'is_scalar');
    unset($params['place'], $params['lang']);
    header('Location: https://inclusivemap.app' . $canonicalPath . ($params ? '?' . http_build_query($params) : ''), true, 301);
    exit;
}
$features = $siteSettings['features'] ?? [];
$seoAlternates = $placeAlternates;
if (!$seoAlternates && !$seoPlace && http_response_code() !== 404) {
    if ($project || $isProjectsRoute || $isTourismRoute) {
        $localizedPath = preg_replace('#^/en(?=/)#', '', $canonicalPath);
        $seoAlternates = ['ka' => $localizedPath, 'en' => '/en' . $localizedPath];
    } elseif (in_array(rtrim($requestPath, '/'), ['', '/en', '/index.php'], true)) {
        $seoAlternates = ['ka' => '/', 'en' => '/en'];
    }
}
if ($seoAlternates) $seoAlternates['x-default'] = $seoAlternates['ka'];
$hasPlaceHeading = $placeRoute && ($seoPlace || $seoBrand) && ($features['places'] ?? true);
if ($seoPlace) $pageHeading = $placeTitle;
if ($seoBrand) $pageHeading = $brandTitle;
$hasRouteMetadata = $seoPlace || $seoBrand || $project || $isProjectsRoute || $isTourismRoute;
$initialPlaceDetails = $seoPlace && ($placeRoute || $legacyPlaceRoute) && ($features['places'] ?? true);
$clientSiteSettings = MapsSiteSettings::publicView($siteSettings, false);
require_once __DIR__.'/app/Support/ManagedContent.php';
?>
<!DOCTYPE html>
<html lang="<?php echo $html_lang; ?>">
<head>
  <link rel="stylesheet" href="/assets/css/mobile-input-safety.css?v=<?= filemtime(__DIR__.'/assets/css/mobile-input-safety.css') ?>">
  <meta name="facebook-domain-verification" content="khotcow5ft9hmh19tvqzyfljjam316" />
  <script>window.siteConfig = <?= json_encode($clientSiteSettings, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;</script>
  <script>
    window.imvPlaceBrands = <?= json_encode(MapsPlacePermalinks::BRANDS, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;
    window.imvPlaceRoute = <?= json_encode($placeRoute ? ['id'=>$seoPlace ? $placeId : null,'brand'=>$seoBrand['id'] ?? null,'alternates'=>$placeAlternates] : null, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;
    <?php if ($initialPlaceDetails): ?>document.documentElement.classList.add('place-details-initializing');<?php endif; ?>
  </script>
  <script>document.documentElement.classList.toggle('projects-disabled',window.siteConfig?.features?.projects===false);</script>
  <style id="admin-feature-flags">
  <?= MapsManagedContent::css($siteSettings) ?>
  .projects-disabled #rail-btn-projects,.projects-disabled #drawer-view-projects,.projects-disabled .community-project-pin,.projects-disabled .community-project-cluster,.projects-disabled .community-project-popup,.projects-disabled .community-project-mobile-preview,.projects-disabled .community-projects-toast,.projects-disabled [data-a="projects"],.projects-disabled a[href^="/projects"],.projects-disabled a[href^="/en/projects"],.projects-disabled li:has(>a[href^="/projects"]),.projects-disabled li:has(>a[href^="/en/projects"]),.projects-disabled .public-person-projects,.projects-disabled [data-project-metric]{display:none!important}

  <?php if (isset($features['onboarding'])&&!$features['onboarding']): ?>#rail-btn-onboarding,[data-onboarding],.mqc2-guide,.mqc2-guide-panel,#inclusive-onboarding{display:none!important}<?php endif; ?>
  <?php if (isset($features['pin_hints'])&&!$features['pin_hints']): ?>#map-pin-hints{display:none!important}<?php endif; ?>
  <?php if (empty($features['add_place'])): ?>#btn-add-place,#rail-btn-add-place,#add-place-modal{display:none!important}<?php endif; ?>
  <?php if (empty($features['companion'])): ?>#rail-btn-companion,#mobile-companion-btn,#drawer-view-companion,#companion-request-modal,.mqc2-vol,#btn-mode-volunteer,#rail-vol-toggle-checkbox,.map-mode-volunteer,[onclick*="openCompanion"]{display:none!important}<?php endif; ?>
  <?php if (empty($features['scanner'])): ?>#rail-btn-scanner,#btn-ai-scanner,.mobile-nav-center-fab,.mqc2-scanner,.mqc2-scanner-panel,#drawer-view-scanner,#scanner-menu-overlay,#scanner-modal,#voice-describer-modal{display:none!important}.mqc2-tools{grid-template-columns:1fr!important}<?php endif; ?>
  <?php if (empty($features['assistant'])): ?>#rail-btn-assistant,#drawer-view-assistant,#ai-chat-bubble,#ai-chat-panel,.mqc2-assistant{display:none!important}<?php endif; ?>
  <?php if (empty($features['navigator'])): ?>#rail-btn-navigator,#drawer-view-navigator{display:none!important}<?php endif; ?>
  <?php if (empty($features['messages'])): ?>#rail-btn-messages,#drawer-view-messages{display:none!important}<?php endif; ?>
  <?php if (empty($features['hub_services'])): ?>#rail-btn-hub,#drawer-view-hub{display:none!important}<?php endif; ?>
  </style>

  <!-- FORCE SERVICE WORKER UNREGISTER & CACHE CLEAR -->
  <script>
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(function(registrations) {
        for(let registration of registrations) {
          registration.unregister();
        }
      });
    }
  </script>

  <!-- Analytics is loaded only after an explicit choice. -->
  <script>
    (function () {
      try { localStorage.removeItem('inclusivehub_ai_chat_v1'); } catch {}
      var aiProviderApproved = false;
      window.imvConfirmAIProvider = function () {
        if (aiProviderApproved) return true;
        aiProviderApproved = window.confirm(document.documentElement.lang === 'en'
          ? 'Google Gemini will process your question or selected image. Leave out personal and medical information. Continue?'
          : 'თქვენს კითხვას ან შერჩეულ ფოტოს Google Gemini დაამუშავებს. მოერიდეთ პირადი და სამედიცინო ინფორმაციის გაზიარებას. გავაგრძელოთ?');
        return aiProviderApproved;
      };
      function resetAiProviderApproval() { aiProviderApproved = false; }
      window.addEventListener('imv:account-logout', resetAiProviderApproval);
      window.addEventListener('imv:ai-account-changed', resetAiProviderApproval);
    })();
  </script>
  <meta charset="UTF-8">
  <base href="/">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content">
  <title><?= htmlspecialchars((string)$pageTitle, ENT_QUOTES) ?></title>
  <link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png?v=20261112">
  <link rel="icon" type="image/png" sizes="32x32" href="favicon-32x32.png?v=20261112">
  <link rel="icon" type="image/png" sizes="16x16" href="favicon-16x16.png?v=20261112">
  <link rel="manifest" href="site.webmanifest?v=20261112">
  <link rel="shortcut icon" href="favicon.ico?v=20261112">
  
  <!-- SEO Meta Tags -->
  <link rel="canonical" href="https://inclusivemap.app<?= htmlspecialchars($canonicalPath, ENT_QUOTES) ?>">
<meta name="description" content="<?= htmlspecialchars((string)$pageDescription, ENT_QUOTES) ?>">
  <meta name="keywords" content="<?= htmlspecialchars((string)($seo['keywords'] ?? ''), ENT_QUOTES) ?>">
  <meta property="og:title" content="<?= htmlspecialchars((string)($hasRouteMetadata ? $pageTitle : ($seo['og_title'] ?? $pageTitle)), ENT_QUOTES) ?>">
  <meta property="og:description" content="<?= htmlspecialchars((string)($hasRouteMetadata ? $pageDescription : ($seo['og_description'] ?? $pageDescription)), ENT_QUOTES) ?>">
  <meta property="og:type" content="<?= $project ? 'article' : 'website' ?>">
  <meta property="og:image" content="<?= htmlspecialchars($pageOgImage, ENT_QUOTES) ?>">
  <?php if ($pageOgImage === $defaultOgImage): ?>
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <?php endif; ?>
  <meta property="og:url" content="https://inclusivemap.app<?= htmlspecialchars($canonicalPath, ENT_QUOTES) ?>">
  <?php foreach ($seoAlternates as $locale => $path): ?>
  <link rel="alternate" hreflang="<?= $locale ?>" href="https://inclusivemap.app<?= htmlspecialchars($path, ENT_QUOTES) ?>">
  <?php endforeach; ?>
  <?php if ($seoPlace): ?>
  <script type="application/ld+json"><?= json_encode(['@context' => 'https://schema.org', '@type' => 'Place', 'name' => $placeTitle, 'address' => $placeAddress, 'url' => 'https://inclusivemap.app' . $canonicalPath, 'image' => $pageOgImage, 'geo' => ['@type' => 'GeoCoordinates', 'latitude' => (float)($seoPlace['lat'] ?? 0), 'longitude' => (float)($seoPlace['lng'] ?? 0)]], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?></script>
  <?php endif; ?>
  <?php if ($project): ?>
  <script type="application/ld+json"><?= json_encode(['@context' => 'https://schema.org', '@type' => 'CreativeWork', 'name' => $project['title'], 'description' => $project['summary'], 'url' => 'https://inclusivemap.app' . $canonicalPath, 'image' => $pageOgImage], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?></script>
  <?php endif; ?>
  
  
  <!-- Fetch the map library while the application scripts initialize. -->
  <link rel="preload" href="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.js" as="script">
  <link rel="preload" href="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.css" as="style">
  <!-- Self-hosted fonts: preload the initial text and icon subsets. -->
  <link rel="preload" href="/assets/fonts/sociability-sans-georgian.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/sociability-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/google-sans-f3eca7780bbf0327.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/google-sans-76522cb09c91d6f8.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/symbols-7c74e364308067f6.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/css/local-fonts-v2.css?v=<?= filemtime(__DIR__ . '/assets/css/local-fonts-v2.css') ?>">

  <link rel="stylesheet" href="assets/css/base-layout.css?v=<?= filemtime(__DIR__ . '/assets/css/base-layout.css') ?>">
  <link rel="stylesheet" href="assets/css/components.css?v=<?= filemtime(__DIR__ . '/assets/css/components.css') ?>">
  <link rel="stylesheet" href="assets/css/responsive-auth.css?v=<?= filemtime(__DIR__ . '/assets/css/responsive-auth.css') ?>" media="print" onload="this.media='all'">
  <link rel="stylesheet" href="assets/css/dock-mobile.css?v=<?= filemtime(__DIR__ . '/assets/css/dock-mobile.css') ?>">
  <link rel="stylesheet" href="assets/css/apple-rail-drawer.css?v=<?= filemtime(__DIR__ . '/assets/css/apple-rail-drawer.css') ?>">
  <link rel="stylesheet" href="assets/css/drawer-header-shared.css?v=<?= filemtime(__DIR__ . '/assets/css/drawer-header-shared.css') ?>">
  <link rel="stylesheet" href="assets/css/profile-cover-photos.css?v=<?= filemtime(__DIR__ . '/assets/css/profile-cover-photos.css') ?>">
  <link rel="stylesheet" href="assets/css/features-accessibility.css?v=<?= filemtime(__DIR__ . '/assets/css/features-accessibility.css') ?>">
  <link rel="stylesheet" href="/assets/css/loading-skeletons.css?v=<?= filemtime(__DIR__ . '/assets/css/loading-skeletons.css') ?>">
  <link rel="stylesheet" href="assets/css/place-details.css?v=<?= filemtime(__DIR__ . '/assets/css/place-details.css') ?>">
  <link rel="stylesheet" href="assets/css/place-brands.css?v=<?= filemtime(__DIR__ . '/assets/css/place-brands.css') ?>">
  <link rel="stylesheet" href="assets/css/projects-map.css?v=<?= filemtime(__DIR__ . '/assets/css/projects-map.css') ?>" media="print" onload="this.media='all'">
  <link rel="stylesheet" href="assets/css/tourism-integrated.css?v=<?= filemtime(__DIR__ . '/assets/css/tourism-integrated.css') ?>">
  <?php if ($isTourismRoute): ?>
    <link rel="preload" as="script" href="/assets/js/tourism.js?v=<?= filemtime(__DIR__ . '/assets/js/tourism.js') ?>">
  <?php endif; ?>
  <?php if (require __DIR__ . '/projects-design.php'): ?><link id="imv-project-studio-style" rel="stylesheet" href="assets/css/projects-studio.css?v=<?= filemtime(__DIR__ . '/assets/css/projects-studio.css') ?>"><?php endif; ?>

  <!-- Cache Busters Config -->
  <script>
    window.CACHE_BUSTERS = {
      categories: '<?= time() ?>',
      site_config: '<?= time() ?>',
      osm_places: '<?= time() ?>'
    };
    window.switchLanguage = function(lang) {
      const isCurrentlyEn = window.location.pathname.startsWith('/en') || window.location.pathname.startsWith('/maps/en');
      const targetIsEn = (lang === 'en');
      document.cookie = "lang=" + lang + ";path=/;max-age=31536000;Secure;SameSite=Lax";
      try {
        localStorage.setItem('inclusivehub_lang', lang);
      } catch(e) {}
      if (targetIsEn !== isCurrentlyEn) {
        if (targetIsEn) {
          window.location.href = '/en';
        } else {
          window.location.href = '/';
        }
      }
    };
  </script>

  <link rel="stylesheet" href="assets/css/accessibility-icons.css?v=<?= filemtime(__DIR__ . '/assets/css/accessibility-icons.css') ?>">
  <script src="js/accessibility-icons.js?v=<?= filemtime(__DIR__ . '/js/accessibility-icons.js') ?>" defer></script>
  <!-- Deferred Scripts -->
  <script src="js/config.js?v=<?= filemtime(__DIR__ . '/js/config.js') ?>" defer></script>
  <script src="js/translations/dictionary.js?v=<?= filemtime(__DIR__ . '/js/translations/dictionary.js') ?>&rev=20260927-business-label" defer></script>
  <script src="js/translations/dom-updater.js?v=<?= filemtime(__DIR__ . '/js/translations/dom-updater.js') ?>&rev=20260927-business-label" defer></script>
  <script src="js/map/core.js?v=<?= filemtime(__DIR__ . '/js/map/core.js') ?>" defer></script>
<script src="/js/loading-skeletons.js?v=<?= filemtime(__DIR__ . '/js/loading-skeletons.js') ?>" defer></script>
<script src="js/map/preferences.js?v=<?= filemtime(__DIR__ . '/js/map/preferences.js') ?>&rev=20260927-business-label" defer></script>
<script src="js/map/place-access.js?v=<?= filemtime(__DIR__ . '/js/map/place-access.js') ?>" defer></script>
<script src="js/map/place-filters.js?v=<?= filemtime(__DIR__ . '/js/map/place-filters.js') ?>" defer></script>
<script src="js/map/place-hours.js?v=<?= filemtime(__DIR__ . '/js/map/place-hours.js') ?>" defer></script>
<script src="js/map/place-city.js?v=<?= filemtime(__DIR__ . '/js/map/place-city.js') ?>" defer></script>
<script src="js/map/places.js?v=<?= filemtime(__DIR__ . '/js/map/places.js') ?>" defer></script>
<script src="/js/map/community-projects-entry.js?v=<?= filemtime(__DIR__ . '/js/map/community-projects-entry.js') ?>" data-workspace="/js/map/community-projects-workspace.js?v=<?= filemtime(__DIR__ . '/js/map/community-projects-workspace.js') ?>" defer></script>
<script src="js/photo-client-optimize.js?v=<?= filemtime(__DIR__ . '/js/photo-client-optimize.js') ?>" defer></script>
<script src="js/map/place-details.js?v=<?= filemtime(__DIR__ . '/js/map/place-details.js') ?>" defer></script>
<script src="js/map/reviews-wizard.js?v=<?= filemtime(__DIR__ . '/js/map/reviews-wizard.js') ?>" defer></script>
<script src="js/map/interface-ai.js?v=<?= filemtime(__DIR__ . '/js/map/interface-ai.js') ?>" defer></script>
<script src="js/map/routing.js?v=<?= filemtime(__DIR__ . '/js/map/routing.js') ?>" defer></script>
<script src="js/map/live-navigation.js?v=<?= filemtime(__DIR__ . '/js/map/live-navigation.js') ?>" defer></script>

<link rel="stylesheet" href="assets/css/email-verification.css?v=<?= filemtime(__DIR__.'/assets/css/email-verification.css') ?>">
<script src="assets/js/email-verification.js?v=<?= filemtime(__DIR__.'/assets/js/email-verification.js') ?>" defer></script>
<script src="assets/js/auth-turnstile.js?v=<?= filemtime(__DIR__.'/assets/js/auth-turnstile.js') ?>" defer></script>
  <script src="js/auth/auth-core.js?v=<?= filemtime(__DIR__ . '/js/auth/auth-core.js') ?>" defer></script>
<link rel="stylesheet" href="/assets/css/accessibility-contributions.css?v=<?= filemtime(__DIR__.'/assets/css/accessibility-contributions.css') ?>"><script src="/assets/js/accessibility-contributions.js?v=<?= filemtime(__DIR__.'/assets/js/accessibility-contributions.js') ?>" defer></script>
<script src="js/auth/cabinet.js?v=<?= filemtime(__DIR__ . '/js/auth/cabinet.js') ?>" defer></script>
<script src="js/auth/ui-feedback.js?v=<?= filemtime(__DIR__ . '/js/auth/ui-feedback.js') ?>" defer></script>
<link rel="stylesheet" href="assets/css/volunteer-reviews.css?v=<?= filemtime(__DIR__.'/assets/css/volunteer-reviews.css') ?>">
<link id="admin-chat-style" rel="stylesheet" href="/assets/css/admin-chat.css?v=<?= filemtime(__DIR__ . '/assets/css/admin-chat.css') ?>">
<script src="js/auth/reviews-chat.js?v=<?= filemtime(__DIR__ . '/js/auth/reviews-chat.js') ?>" defer></script>
<script src="js/auth/account-notifications.js?v=<?= filemtime(__DIR__ . '/js/auth/account-notifications.js') ?>" defer></script>
<script src="assets/js/volunteer-training-launcher.js?v=<?= filemtime(__DIR__ . '/assets/js/volunteer-training-launcher.js') ?>" defer></script>
<script src="js/auth/public-profile.js?v=<?= filemtime(__DIR__ . '/js/auth/public-profile.js') ?>" defer></script>
<link rel="stylesheet" href="assets/css/notification-center.css?v=<?= filemtime(__DIR__.'/assets/css/notification-center.css') ?>">
<script src="assets/js/notification-center.js?v=<?= filemtime(__DIR__.'/assets/js/notification-center.js') ?>" defer></script>
<link rel="stylesheet" href="assets/css/voice-accessibility.css?v=<?= filemtime(__DIR__.'/assets/css/voice-accessibility.css') ?>">
<script src="assets/js/voice-accessibility.js?v=<?= filemtime(__DIR__.'/assets/js/voice-accessibility.js') ?>" defer></script>

  <script src="js/scanner/voice-describer.js?v=<?= filemtime(__DIR__ . '/js/scanner/voice-describer.js') ?>" defer></script>
  <script>
    window.loadOptionalScript = function (key, url) {
      window.optionalScriptLoads = window.optionalScriptLoads || {};
      if (!window.optionalScriptLoads[key]) {
        window.optionalScriptLoads[key] = new Promise(function (resolve, reject) {
          const script = document.createElement('script');
          script.src = url;
          script.onload = resolve;
          script.onerror = function () {
            window.optionalScriptLoads[key] = null;
            reject(new Error('Optional script could not be loaded: ' + key));
          };
          document.head.appendChild(script);
        });
      }
      return window.optionalScriptLoads[key];
    };
    // Keep closed tools out of the initial download and execution path.
    window.installLazyFeature = function (key, url, entryPoints) {
      entryPoints.forEach(function (name) {
        const proxy = function () {
          const args = Array.from(arguments);
          const context = this;
          return window.loadOptionalScript(key, url).then(function () {
            const handler = window[name];
            if (typeof handler !== 'function' || handler === proxy) {
              throw new Error('Optional feature did not initialize: ' + key);
            }
            return handler.apply(context, args);
          }).catch(function (error) {
            console.error('Optional feature failed:', key, error);
            if (typeof showToast === 'function') showToast(
              document.documentElement.lang === 'en'
                ? 'This tool could not load. Please try again.'
                : 'ფუნქცია ვერ ჩაიტვირთა. სცადეთ ხელახლა.',
              'error'
            );
          });
        };
        window[name] = proxy;
      });
    };
    window.installLazyFeature('drawerAssistant', 'js/drawer/assistant.js?v=<?= filemtime(__DIR__ . '/js/drawer/assistant.js') ?>',
      ['resumeDrawerAiChat', 'sendDrawerAiMessage', 'startNewAiChat']);
    window.installLazyFeature('drawerChat', 'js/drawer/chat.js?v=<?= filemtime(__DIR__ . '/js/drawer/chat.js') ?>',
      ['loadDrawerChatList', 'openDrawerChatThreadById', 'openDrawerChatThread']);
    window.installLazyFeature('scannerCamera', 'js/scanner/camera.js?v=<?= filemtime(__DIR__ . '/js/scanner/camera.js') ?>',
      ['openAiScanner']);
    window.installLazyFeature('barrierReport', 'js/scanner/barrier-report.js?v=<?= filemtime(__DIR__ . '/js/scanner/barrier-report.js') ?>',
      ['startBarrierLocationSelection', 'showBarrierReportsPage', 'openBarrierReportModal']);
    window.ensureDrawerScannerLoaded = function () {
      return window.loadOptionalScript('drawerScanner', 'js/scanner/drawer-scanner.js?v=<?= filemtime(__DIR__ . '/js/scanner/drawer-scanner.js') ?>');
    };
    window.ensureCabinetStylesLoaded = function () {
      if (!window.cabinetStylesPromise) {
        window.cabinetStylesPromise = new Promise(function (resolve, reject) {
          const link = document.createElement('link');
          link.rel = 'stylesheet';
          link.href = 'assets/css/cabinet-mobile-refined.css?v=<?= filemtime(__DIR__ . '/assets/css/cabinet-mobile-refined.css') ?>';
          link.onload = function () { window.cabinetStylesReady = true; resolve(); };
          link.onerror = function () {
            window.cabinetStylesLoadFailed = true;
            link.remove();
            reject(new Error('Cabinet styles could not be loaded'));
          };
          document.head.appendChild(link);
        });
      }
      return window.cabinetStylesPromise;
    };
    window.addEventListener('resize', function () {
      if (window.innerWidth > 768 || window.cabinetStylesReady || window.cabinetStylesLoadFailed) return;
      if (document.querySelector('#drawer-view-cabinet.active, #cabinet-modal.active')) {
        window.ensureCabinetStylesLoaded().catch(function () {});
      }
    });
  </script>
  <script src="js/companion/request.js?v=<?= filemtime(__DIR__ . '/js/companion/request.js') ?>" defer></script>
  <script src="js/companion/volunteer-mode.js?v=<?= filemtime(__DIR__ . '/js/companion/volunteer-mode.js') ?>" defer></script>
  <script src="js/companion/location-routing.js?v=<?= filemtime(__DIR__ . '/js/companion/location-routing.js') ?>" defer></script>
  <script src="js/notifications.js?v=<?= filemtime(__DIR__ . '/js/notifications.js') ?>" defer></script>
  <script>
    window.openArView = function () {
      return window.loadOptionalScript('ar', 'js/ar.js?v=<?= filemtime(__DIR__ . '/js/ar.js') ?>')
        .then(function () { return window.openArView(); })
        .catch(function () {
          if (typeof showToast === 'function') showToast(
            document.documentElement.lang === 'en' ? 'AR view could not load. Please try again.' : 'AR ხედი ვერ ჩაიტვირთა. სცადეთ ხელახლა.',
            'error'
          );
        });
    };
  </script>
  <script src="js/drawer/drawer-header.js?v=<?= filemtime(__DIR__ . '/js/drawer/drawer-header.js') ?>" defer></script>
  <script src="js/drawer/drawer-companion.js?v=<?= filemtime(__DIR__ . '/js/drawer/drawer-companion.js') ?>" defer></script>
  <script src="js/drawer/drawer-core.js?v=<?= filemtime(__DIR__ . '/js/drawer/drawer-core.js') ?>" defer></script>
  <script src="js/drawer/desktop-profile.js?v=<?= filemtime(__DIR__ . '/js/drawer/desktop-profile.js') ?>" defer></script>
  <script src="js/drawer/rail-tools.js?v=<?= filemtime(__DIR__ . '/js/drawer/rail-tools.js') ?>" defer></script>
<script>
  window.ensureNavigatorLoaded = function () {
    if (!window.navigatorLoadPromise) {
      window.navigatorLoadPromise = new Promise(function (resolve, reject) {
        const script = document.createElement('script');
        script.src = 'js/drawer/navigator.js?v=<?= filemtime(__DIR__ . '/js/drawer/navigator.js') ?>';
        script.onload = resolve;
        script.onerror = function () {
          window.navigatorLoadPromise = null;
          reject(new Error('Navigator script could not be loaded'));
        };
        document.head.appendChild(script);
      });
    }
    return window.navigatorLoadPromise;
  };
  if (new URLSearchParams(window.location.search).get('nav') === '1') {
    document.addEventListener('DOMContentLoaded', function () { window.ensureNavigatorLoaded(); });
  }
</script>

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  <!-- Dock styles consolidated into style.css -->
<link rel="stylesheet" href="assets/index-inline.css?v=<?= filemtime(__DIR__ . '/assets/index-inline.css') ?>">
  <link rel="stylesheet" href="assets/css/mobile.css?v=<?= filemtime(__DIR__ . '/assets/css/mobile.css') ?>">

  <!-- CRITICAL DOCK VISIBILITY INLINE STYLES -->
  


  <!-- Structured Data: NGO & WebApplication -->
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NGO",
        "@id": "https://inclusivehub.ge/#organization",
        "name": "<?php echo $is_en ? 'Inclusive International Hub NNLE' : 'ა(ა)იპ ინკლუზიური საერთაშორისო ჰაბი'; ?>",
        "alternateName": "Inclusive International Hub",
        "url": "https://inclusivehub.ge",
        "email": "<?= htmlspecialchars((string)($siteSettings['contact']['email'] ?? ''), ENT_QUOTES) ?>",
        "telephone": "<?= htmlspecialchars((string)($siteSettings['contact']['phone_href'] ?? ''), ENT_QUOTES) ?>",
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "<?php echo $is_en ? '9a Shalva Nutsubidze St' : 'შალვა ნუცუბიძის ქუჩა 9ა'; ?>",
          "addressLocality": "<?php echo $is_en ? 'Tbilisi' : 'თბილისი'; ?>",
          "addressCountry": "GE"
        }
      },
      {
        "@type": "WebApplication",
        "@id": "https://inclusivemap.app/#app",
        "name": "<?php echo $is_en ? 'Inclusive Accessibility Map | Inclusive Hub Maps' : 'ინკლუზიური რუკა | Inclusive Hub Maps'; ?>",
        "url": "https://inclusivemap.app",
        "applicationCategory": "Maps & Navigation",
        "operatingSystem": "All",
        "description": "<?php echo $is_en ? 'Interactive map of wheelchair accessible spaces and volunteer companions in Georgia.' : 'საქართველოში შშმ პირებისთვის ადაპტირებული სივრცეებისა და მოხალისე მეგზურების ინტერაქტიული რუკა.'; ?>"
      }
    ]
  }
  </script>


  <script>
    window.currentLanguage = "<?php echo $is_en ? 'en' : 'ge'; ?>";
  </script>

<link rel="stylesheet" href="/assets/css/mission-detail.css?v=<?= filemtime(__DIR__.'/assets/css/mission-detail.css') ?>"><script src="/assets/js/mission-detail.js?v=<?= filemtime(__DIR__.'/assets/js/mission-detail.js') ?>" defer></script>
<link rel="stylesheet" href="assets/css/mobile-active-header.css?v=<?= filemtime(__DIR__ . '/assets/css/mobile-active-header.css') ?>&rev=20260911b"><link rel="stylesheet" href="/assets/css/photo-drop.css?v=20261122-neutral-borders"><script src="/assets/js/photo-drop.js?v=1" defer></script><link rel="stylesheet" href="/assets/css/outing-planner.css?v=<?= filemtime(__DIR__.'/assets/css/outing-planner.css') ?>"><script src="/assets/js/outing-planner.js?v=<?= filemtime(__DIR__.'/assets/js/outing-planner.js') ?>" data-workspace="/assets/js/outing-workspace.js?v=<?= filemtime(__DIR__.'/assets/js/outing-workspace.js') ?>" defer></script><link rel="stylesheet" href="/assets/css/sensory.css?v=<?= filemtime(__DIR__.'/assets/css/sensory.css') ?>"><script src="/assets/js/sensory.js?v=<?= filemtime(__DIR__.'/assets/js/sensory.js') ?>" data-map="/assets/js/sensory-map.js?v=<?= filemtime(__DIR__.'/assets/js/sensory-map.js') ?>" data-audio="/assets/js/sensory-audio.js?v=<?= filemtime(__DIR__.'/assets/js/sensory-audio.js') ?>" defer></script>
  <?php if (require __DIR__ . '/palette-design.php'): ?>
  <link rel="stylesheet" href="/assets/css/charcoal-lime-theme.css?v=<?= filemtime(__DIR__ . '/assets/css/charcoal-lime-theme.css') ?>">
  <?php endif; ?>
  <?php if (require __DIR__.'/desktop-shell-design.php'): ?>
  <script>document.documentElement.classList.add('desktop-shell-enabled');</script>
  <link rel="stylesheet" href="/assets/css/desktop-shell.css?v=<?= filemtime(__DIR__.'/assets/css/desktop-shell.css') ?>">
  <script src="/assets/js/desktop-shell.js?v=<?= filemtime(__DIR__.'/assets/js/desktop-shell.js') ?>" defer onerror="document.documentElement.classList.remove('desktop-shell-enabled')"></script>
  <?php endif; ?>
</head>

<body data-main-page-title="<?= htmlspecialchars($seo['title'] ?? 'Inclusive Map', ENT_QUOTES) ?>"<?php if ($isTourismRoute) echo ' class="tourism-active tourism-initializing"'; ?>>
  <?php if (!$hasPlaceHeading): ?>
  <h1 class="sr-only" style="position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); border: 0; white-space: nowrap;">
    <?= htmlspecialchars($pageHeading, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>
  </h1>
  <?php endif; ?>


  <!-- Skip Link for Keyboard Accessibility (WCAG 2.2 AA) -->
  <a href="#places-list" class="skip-link" style="position: absolute; top: -60px; left: 16px; background: var(--primary, #0284c7); color: #ffffff; padding: 12px 20px; z-index: 999999; border-radius: 12px; font-weight: 700; text-decoration: none; transition: top 0.2s ease;" onfocus="this.style.top='16px'" onblur="this.style.top='-60px'">
    <?php echo $is_en ? 'Skip to accessible places list' : 'გადასვლა ადაპტირებული ობიექტების სიაზე'; ?>
  </a>


  <?php include __DIR__ . '/views/public/header-rail.php'; ?>

<?php include __DIR__ . '/views/public/app-shell.php'; ?>
<?php if ($initialPlaceDetails): ?>
  <div class="place-details-overlay" id="place-details-loading">
    <section class="place-details-panel" role="status">
      <span class="place-details-loading-status"><?= $is_en ? 'Loading place details' : 'ობიექტის დეტალები იტვირთება' ?></span>
      <div class="place-details-top" aria-hidden="true"><span></span><span></span></div>
      <div class="place-details-scroll" aria-hidden="true">
        <div class="place-details-loading-photo">
          <span></span><span></span>
        </div>
        <div class="place-details-loading-actions"></div>
        <div class="place-details-loading-label"></div>
        <div class="place-details-loading-grid">
          <span></span><span></span><span></span><span></span>
        </div>
        <div class="place-details-loading-button"></div>
        <div class="place-details-loading-tabs">
          <span></span><span></span><span></span>
        </div>
      </div>
    </section>
  </div>
<?php endif; ?>

<?php include __DIR__ . '/views/public/modals/add-place.php'; ?>
<?php include __DIR__ . '/views/public/modals/accessibility-review.php'; ?>
<?php include __DIR__ . '/views/public/modals/barrier-banner.php'; ?>
<?php include __DIR__ . '/views/public/modals/ai-bubble.php'; ?>
<?php include __DIR__ . '/views/public/modals/ai-assistant.php'; ?>
<?php include __DIR__ . '/views/public/modals/ai-scanner.php'; ?>
<?php include __DIR__ . '/views/public/modals/request-companion.php'; ?>
<?php include __DIR__ . '/views/public/modals/volunteer-accept.php'; ?>
<?php include __DIR__ . '/views/public/modals/authentication.php'; ?>
<?php include __DIR__ . '/views/public/modals/google-role.php'; ?>
<?php include __DIR__ . '/views/public/modals/cabinet.php'; ?>
<?php include __DIR__ . '/views/public/modals/submit-review.php'; ?>
<?php include __DIR__ . '/views/public/modals/reviews-list.php'; ?>
<?php include __DIR__ . '/views/public/modals/chats-list.php'; ?>
<?php include __DIR__ . '/views/public/modals/chat-lightbox.php'; ?>
<?php include __DIR__ . '/views/public/modals/ar-view.php'; ?>

<script>
if (/^\/(?:en\/)?tourism\/?$/.test(window.location.pathname)) {
  window.addEventListener('tourism-map-ready', function () { document.body.classList.remove('tourism-initializing'); }, {once:true});
  document.addEventListener('DOMContentLoaded', function () {
    if (typeof window.switchDrawerView === 'function') window.switchDrawerView('tourism', {source:'initial-route'});
  }, {once:true});
}
window.addEventListener('load', function () {
  var params = new URLSearchParams(window.location.search);
  var openTarget = params.get('open');
  var drawerTarget = /^\/(?:en\/)?tourism\/?$/.test(window.location.pathname) ? null : params.get('view');
  window.setTimeout(function () {
    if (openTarget === 'add-place' && typeof window.openAddPlaceModal === 'function') window.openAddPlaceModal();
    if (openTarget === 'about' && typeof window.openDockModal === 'function') window.openDockModal('dock-modal-about');
    if (drawerTarget && typeof window.switchDrawerView === 'function') window.switchDrawerView(drawerTarget);
    if (openTarget === 'register' && typeof window.openAuthModal === 'function' && typeof window.switchDrawerAuthTab === 'function') {
      window.openAuthModal();
      window.switchDrawerAuthTab('register');
    }
  }, 300);
});
</script>
<script src="assets/index-page/rail-layout.js?v=<?= filemtime(__DIR__ . '/assets/index-page/rail-layout.js') ?>" defer></script>
<script src="assets/index-page/dock-menus.js?v=<?= filemtime(__DIR__ . '/assets/index-page/dock-menus.js') ?>" defer></script>
<script src="assets/index-page/modal-framework.js?v=<?= filemtime(__DIR__ . '/assets/index-page/modal-framework.js') ?>" defer></script>
<script src="assets/index-page/dock-integrations.js?v=<?= filemtime(__DIR__ . '/assets/index-page/dock-integrations.js') ?>" defer></script>
<script src="assets/index-page/hub-language.js?v=<?= filemtime(__DIR__ . '/assets/index-page/hub-language.js') ?>" defer></script>
<script src="assets/js/tourism-entry.js?v=<?= filemtime(__DIR__ . '/assets/js/tourism-entry.js') ?>" data-workspace="/assets/js/tourism.js?v=<?= filemtime(__DIR__ . '/assets/js/tourism.js') ?>" defer></script>
<script src="js/mobile-active-header.js?v=<?= filemtime(__DIR__ . '/js/mobile-active-header.js') ?>&rev=20260911b"></script><link rel="stylesheet" href="assets/css/onboarding.css?v=<?= filemtime(__DIR__ . '/assets/css/onboarding.css') ?>">
<script src="assets/js/managed-controls.js?v=<?= filemtime(__DIR__ . '/assets/js/managed-controls.js') ?>" defer></script><script src="js/onboarding.js?v=<?= filemtime(__DIR__ . '/js/onboarding.js') ?>" defer></script><link rel="stylesheet" href="assets/css/interface-refinements.css?v=<?= filemtime(__DIR__ . '/assets/css/interface-refinements.css') ?>">
<script src="assets/js/interface-refinements.js?v=<?= filemtime(__DIR__ . '/assets/js/interface-refinements.js') ?>" defer></script>
<link rel="stylesheet" href="assets/css/mobile-window-bar.css?v=<?= filemtime(__DIR__ . '/assets/css/mobile-window-bar.css') ?>&rev=20261020i">
<script src="js/mobile-window-bar.js?v=<?= filemtime(__DIR__ . '/js/mobile-window-bar.js') ?>&rev=20261020i" defer></script>
<script src="/assets/js/communication-icons.js?v=<?= filemtime(__DIR__.'/assets/js/communication-icons.js') ?>" defer></script>
<script src="/assets/js/communication-icons-entry.js?v=<?= filemtime(__DIR__.'/assets/js/communication-icons-entry.js') ?>" data-runtime="/assets/js/animate-communication-icons.js?v=<?= filemtime(__DIR__.'/assets/js/animate-communication-icons.js') ?>" defer></script>
<script src="/assets/js/button-feedback.js?v=<?= filemtime(__DIR__.'/assets/js/button-feedback.js') ?>" defer></script>
<link rel="stylesheet" href="assets/css/volunteer-demo.css?v=<?= filemtime(__DIR__ . '/assets/css/volunteer-demo.css') ?>">
<link rel="stylesheet" href="/assets/css/interface-polish.css?v=<?= filemtime(__DIR__.'/assets/css/interface-polish.css') ?>">
<script src="js/volunteer-demo.js?v=<?= filemtime(__DIR__ . '/js/volunteer-demo.js') ?>" defer></script>
<?php if (($_GET['verify_login'] ?? '') === '1'): ?><script src="/assets/js/verify-sign-in.js?v=<?= filemtime(__DIR__ . '/assets/js/verify-sign-in.js') ?>" defer></script><?php endif; ?>
</body>

</html>
