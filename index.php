<?php
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/app/Support/SiteSettings.php';
$siteSettings = MapsSiteSettings::all();
$facebookConfigPath = dirname(__DIR__) . '/.inclusive_map_facebook.php';
$facebookConfig = is_file($facebookConfigPath) ? require $facebookConfigPath : [];
$facebookLoginEnabled = is_array($facebookConfig) && !empty($facebookConfig['enabled']);
unset($facebookConfig);
$is_logged_in = !empty($_SESSION['user_id']);
header('X-Frame-Options: SAMEORIGIN');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Strict-Transport-Security: max-age=31536000; includeSubDomains; preload');
header('Permissions-Policy: geolocation=(self), camera=(self), microphone=(self)');
header("Content-Security-Policy: default-src 'self' https: data: blob: 'unsafe-inline' 'unsafe-eval'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https:; worker-src 'self' blob:; child-src 'self' blob:; style-src 'self' 'unsafe-inline' https:; img-src 'self' https: data: blob:; font-src 'self' https: data:; connect-src 'self' https: wss: blob: data:; frame-src 'self' https://accounts.google.com https://challenges.cloudflare.com;");
header("Cache-Control: no-cache, no-store, must-revalidate");
header("X-LiteSpeed-Cache-Control: no-cache");
header("Pragma: no-cache");
header("Expires: 0");

$request_uri = $_SERVER['REQUEST_URI'] ?? '';
$cookie_lang = $_COOKIE['lang'] ?? '';
$is_en = (
    strpos($request_uri, '/en') === 0 || 
    preg_match('#^/en(/|\?|$)#i', $request_uri) || 
    (isset($_GET['lang']) && strtolower($_GET['lang']) === 'en') ||
    (strtolower($cookie_lang) === 'en') ||
    (isset($_SERVER['REDIRECT_QUERY_STRING']) && strpos($_SERVER['REDIRECT_QUERY_STRING'], 'lang=en') !== false)
);
$html_lang = $is_en ? 'en' : 'ka';
$seoLang = $is_en ? 'en' : 'ge';
$seo = $siteSettings['seo'][$seoLang] ?? [];
$requestPath = rawurldecode((string)(parse_url($request_uri, PHP_URL_PATH) ?: '/'));
$isProjectsRoute = (bool)preg_match('#^/(?:en/)?projects(?:/|$)#u', $requestPath);
$isTourismRoute = (bool)preg_match('#^/(?:en/)?tourism/?$#u', $requestPath);
if ($isProjectsRoute && !MapsSiteSettings::get('features.projects', true)) { http_response_code(404); exit('Not Found'); }
if ($isProjectsRoute) {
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
$pageTitle = $project ? $project['title'] . ' | Inclusive Map' : ($isProjectsRoute ? ($is_en ? 'Projects | Inclusive Map' : 'პროექტები | Inclusive Map') : ($seo['title'] ?? 'Inclusive Hub Maps'));
$pageDescription = $project ? mb_substr(trim((string)preg_replace('/\s+/u', ' ', (string)$project['summary'])), 0, 160, 'UTF-8') : ($isProjectsRoute ? ($is_en ? 'Explore and join community projects on Inclusive Map.' : 'აღმოაჩინე ინკლუზიური პროექტები და შეუერთდი გუნდს Inclusive Map-ზე.') : ($seo['description'] ?? ''));
if ($isTourismRoute) {
    $pageTitle = $is_en ? 'Inclusive tourism | Inclusive Map' : 'ინკლუზიური ტურიზმი | Inclusive Map';
    $pageDescription = $is_en ? 'Explore tourist places across Georgia on an inclusive map.' : 'აღმოაჩინე საქართველოს ტურისტული ადგილები ინკლუზიურ რუკაზე.';
}
$pageOgImage = $project && strpos((string)$project['photo_path'], '/') === 0 ? 'https://inclusivemap.app' . $project['photo_path'] : 'https://inclusivemap.app/android-chrome-512x512.png?v=20261014';
$seoPlace = null;
$placeId = (string)($_GET['place'] ?? '');
if (!$isProjectsRoute && !$project && preg_match('/^[1-9][0-9]{0,9}$/', $placeId)) {
    try {
        require_once __DIR__ . '/app/Database/Connection.php';
        $placeQuery = MapsDatabaseConnection::get()->prepare('SELECT payload FROM places WHERE id = ? AND active = 1');
        $placeQuery->execute([$placeId]);
        $placePayload = $placeQuery->fetchColumn();
        $seoPlace = $placePayload ? json_decode($placePayload, true) : null;
    } catch (Throwable $error) {
        error_log('Place permalink lookup failed: ' . $error->getMessage());
    }
    if (is_array($seoPlace)) {
        $placeTitle = (string)($seoPlace[$is_en ? 'titleEN' : 'titleGE'] ?? $seoPlace['titleGE'] ?? '');
        $placeAddress = (string)($seoPlace[$is_en ? 'addressEN' : 'addressGE'] ?? $seoPlace['addressGE'] ?? '');
        $canonicalPath = ($is_en ? '/en' : '/') . '?place=' . rawurlencode($placeId);
        $pageTitle = $placeTitle . ' | Inclusive Map';
        $pageDescription = mb_substr(trim($placeTitle . '. ' . $placeAddress . '. ' . ($is_en ? 'View available accessibility information, photos and companion options.' : 'ნახეთ ხელმისაწვდომობის არსებული მონაცემები, ფოტოები და მეგზურის მოთხოვნის შესაძლებლობა.')), 0, 160, 'UTF-8');
        $placeImage = (string)($seoPlace['venuePhotoUrl'] ?? '');
        if (strpos($placeImage, '/') === 0 && strpos($placeImage, '//') !== 0) {
            $pageOgImage = 'https://inclusivemap.app' . $placeImage;
        } elseif (preg_match('#^https://#i', $placeImage)) {
            $pageOgImage = $placeImage;
        }
    } else {
        http_response_code(404);
    }
}
$features = $siteSettings['features'] ?? [];
$clientSiteSettings = $siteSettings;
unset($clientSiteSettings['legal'], $clientSiteSettings['translations'], $clientSiteSettings['managed_pages'], $clientSiteSettings['managed_page_meta']);
require_once __DIR__.'/app/Support/ManagedContent.php';
?>
<!DOCTYPE html>
<html lang="<?php echo $html_lang; ?>">
<head>
  <meta name="facebook-domain-verification" content="khotcow5ft9hmh19tvqzyfljjam316" />
  <script>window.siteConfig = <?= json_encode($clientSiteSettings, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;</script>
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
      var key = 'inclusivehub_analytics_consent_v1';
      var choice = null;
      var savedCookie = document.cookie.split('; ').find(function (item) { return item.indexOf(key + '=') === 0; });
      if (savedCookie) choice = savedCookie.slice(key.length + 1);
      if (choice !== 'accepted' && choice !== 'rejected') choice = null;
      if (!choice) {
        try { choice = localStorage.getItem(key); } catch (e) {}
      }
      if (choice !== 'accepted' && choice !== 'rejected') choice = null;
      window.analyticsConsentChoice = choice;
      window.setAnalyticsConsent = function (value) {
        if (value !== 'accepted' && value !== 'rejected') return;
        window.analyticsConsentChoice = value;
        try { localStorage.setItem(key, value); } catch (e) {}
        document.cookie = key + '=' + value + '; path=/; max-age=31536000; SameSite=Lax; Secure';
        if (value === 'accepted' && !window.analyticsLoaded) {
          window.analyticsLoaded = true;
          window.dataLayer = window.dataLayer || [];
          window.gtag = function () { window.dataLayer.push(arguments); };
          window.gtag('js', new Date());
          window.gtag('config', 'G-7YWN8GT5SQ');
          var tag = document.createElement('script');
          tag.async = true;
          tag.src = 'https://www.googletagmanager.com/gtag/js?id=G-7YWN8GT5SQ';
          document.head.appendChild(tag);
        }
      };
      if (choice === 'accepted') window.setAnalyticsConsent('accepted');
    })();
  </script>
  <meta charset="UTF-8">
  <base href="/">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover, interactive-widget=resizes-content">
  <title><?= htmlspecialchars((string)$pageTitle, ENT_QUOTES) ?></title>
  <link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png?v=20261014">
  <link rel="icon" type="image/png" sizes="32x32" href="favicon-32x32.png?v=20261014">
  <link rel="icon" type="image/png" sizes="16x16" href="favicon-16x16.png?v=20261014">
  <link rel="manifest" href="site.webmanifest?v=20261014">
  <link rel="shortcut icon" href="favicon.ico?v=20261014">
  
  <!-- SEO Meta Tags -->
  <link rel="canonical" href="https://inclusivemap.app<?= htmlspecialchars($canonicalPath, ENT_QUOTES) ?>">
<meta name="description" content="<?= htmlspecialchars((string)$pageDescription, ENT_QUOTES) ?>">
  <meta name="keywords" content="<?= htmlspecialchars((string)($seo['keywords'] ?? ''), ENT_QUOTES) ?>">
  <meta property="og:title" content="<?= htmlspecialchars((string)($seoPlace || $project || $isProjectsRoute ? $pageTitle : ($seo['og_title'] ?? '')), ENT_QUOTES) ?>">
  <meta property="og:description" content="<?= htmlspecialchars((string)($seoPlace || $project || $isProjectsRoute ? $pageDescription : ($seo['og_description'] ?? '')), ENT_QUOTES) ?>">
  <?php if ($project): ?><meta property="og:type" content="article"><?php endif; ?>
  <meta property="og:image" content="<?= htmlspecialchars($pageOgImage, ENT_QUOTES) ?>">
  <meta property="og:url" content="https://inclusivemap.app<?= htmlspecialchars($canonicalPath, ENT_QUOTES) ?>">
  <?php if ($seoPlace): ?>
  <link rel="alternate" hreflang="ka" href="https://inclusivemap.app/?place=<?= htmlspecialchars($placeId, ENT_QUOTES) ?>">
  <link rel="alternate" hreflang="en" href="https://inclusivemap.app/en?place=<?= htmlspecialchars($placeId, ENT_QUOTES) ?>">
  <script type="application/ld+json"><?= json_encode(['@context' => 'https://schema.org', '@type' => 'Place', 'name' => $placeTitle, 'address' => $placeAddress, 'url' => 'https://inclusivemap.app' . $canonicalPath, 'image' => $pageOgImage, 'geo' => ['@type' => 'GeoCoordinates', 'latitude' => (float)($seoPlace['lat'] ?? 0), 'longitude' => (float)($seoPlace['lng'] ?? 0)]], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?></script>
  <?php endif; ?>
  <?php if ($project): ?>
  <script type="application/ld+json"><?= json_encode(['@context' => 'https://schema.org', '@type' => 'CreativeWork', 'name' => $project['title'], 'description' => $project['summary'], 'url' => 'https://inclusivemap.app' . $canonicalPath, 'image' => $pageOgImage], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?></script>
  <?php endif; ?>
  
  
  <!-- Self-hosted fonts: preload the initial text and icon subsets. -->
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
  <link rel="stylesheet" href="assets/css/place-details.css?v=<?= filemtime(__DIR__ . '/assets/css/place-details.css') ?>">
  <link rel="stylesheet" href="assets/css/place-brands.css?v=<?= filemtime(__DIR__ . '/assets/css/place-brands.css') ?>">
  <link rel="stylesheet" href="assets/css/projects-map.css?v=<?= filemtime(__DIR__ . '/assets/css/projects-map.css') ?>" media="print" onload="this.media='all'">
  <link rel="stylesheet" href="assets/css/tourism-integrated.css?v=<?= filemtime(__DIR__ . '/assets/css/tourism-integrated.css') ?>">
  <link rel="stylesheet" href="assets/css/city-statistics.css?v=<?= filemtime(__DIR__ . '/assets/css/city-statistics.css') ?>">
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
      document.cookie = "lang=" + lang + ";path=/;max-age=31536000;SameSite=Lax";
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
<script src="js/map/preferences.js?v=<?= filemtime(__DIR__ . '/js/map/preferences.js') ?>&rev=20260927-business-label" defer></script>
<script src="js/map/place-access.js?v=<?= filemtime(__DIR__ . '/js/map/place-access.js') ?>" defer></script>
<script src="js/map/place-filters.js?v=<?= filemtime(__DIR__ . '/js/map/place-filters.js') ?>" defer></script>
<script src="js/map/place-hours.js?v=<?= filemtime(__DIR__ . '/js/map/place-hours.js') ?>" defer></script>
<script src="js/map/place-city.js?v=<?= filemtime(__DIR__ . '/js/map/place-city.js') ?>" defer></script>
<script src="js/map/places.js?v=<?= filemtime(__DIR__ . '/js/map/places.js') ?>" defer></script>
<script src="js/map/community-projects.js?v=<?= filemtime(__DIR__ . '/js/map/community-projects.js') ?>" defer></script>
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
<script src="js/auth/cabinet.js?v=<?= filemtime(__DIR__ . '/js/auth/cabinet.js') ?>" defer></script>
<script src="js/auth/ui-feedback.js?v=<?= filemtime(__DIR__ . '/js/auth/ui-feedback.js') ?>" defer></script>
<link rel="stylesheet" href="assets/css/volunteer-reviews.css?v=<?= filemtime(__DIR__.'/assets/css/volunteer-reviews.css') ?>">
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
      ['restoreAiChatFromStorage', 'sendDrawerAiMessage', 'startNewAiChat']);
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

<link rel="stylesheet" href="assets/css/mobile-active-header.css?v=<?= filemtime(__DIR__ . '/assets/css/mobile-active-header.css') ?>&rev=20260911b"><link rel="stylesheet" href="/assets/css/photo-drop.css?v=1"><script src="/assets/js/photo-drop.js?v=1" defer></script><link rel="stylesheet" href="/assets/css/outing-planner.css?v=<?= filemtime(__DIR__.'/assets/css/outing-planner.css') ?>"><script src="/assets/js/outing-planner.js?v=<?= filemtime(__DIR__.'/assets/js/outing-planner.js') ?>" defer></script><link rel="stylesheet" href="/assets/css/sensory.css?v=<?= filemtime(__DIR__.'/assets/css/sensory.css') ?>"><script src="/assets/js/sensory.js?v=<?= filemtime(__DIR__.'/assets/js/sensory.js') ?>" defer></script>  
  <?php if (require __DIR__ . '/palette-design.php'): ?>
  <link rel="stylesheet" href="/assets/css/charcoal-lime-theme.css?v=<?= filemtime(__DIR__ . '/assets/css/charcoal-lime-theme.css') ?>">
  <?php endif; ?>
</head>

<body data-main-page-title="<?= htmlspecialchars($seo['title'] ?? 'Inclusive Map', ENT_QUOTES) ?>"<?php if ($isTourismRoute) echo ' class="tourism-active tourism-initializing"'; ?>>
  <style>
    #cookie-consent { position: fixed; right: 20px; bottom: 20px; z-index: 1000001; box-sizing: border-box; width: min(360px, calc(100vw - 32px)); padding: 20px; border: 1px solid #e8ebef; border-radius: 16px; background: #fff; color: #20242a; box-shadow: 0 12px 36px rgba(25, 35, 55, .15); font: 14px/1.45 Arial, sans-serif; }
    #cookie-consent[hidden] { display: none !important; }
    #cookie-consent h2 { margin: 0 0 8px; font-size: 18px; line-height: 1.3; }
    #cookie-consent p { margin: 0 0 16px; font-size: 13px; line-height: 1.55; }
    #cookie-consent a { color: #087eae; text-decoration: underline; }
    .cookie-actions { display: flex; gap: 10px; }
    .cookie-actions button { flex: 1; min-height: 40px; border: 0; border-radius: 8px; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600; }
    #cookie-reject { background: #f0f1f3; color: #222; }
    #cookie-accept { background: #087eae; color: #fff; }
    .cookie-actions button:focus-visible { outline: 3px solid #087eae; outline-offset: 2px; }
    @media (max-width: 768px) { #cookie-consent { right: 16px; bottom: 76px; } }
  </style>
  <?php $savedConsent = $_COOKIE['inclusivehub_analytics_consent_v1'] ?? null; ?>
  <section id="cookie-consent" aria-labelledby="cookie-consent-title"<?php if (in_array($savedConsent, ['accepted', 'rejected'], true) && !isset($_GET['cookie-settings'])) echo ' hidden'; ?>>
    <h2 id="cookie-consent-title"><?php echo $is_en ? 'Cookie settings' : 'ქუქი-ფაილების პარამეტრები'; ?></h2>
    <p><?php echo $is_en ? 'We use optional analytics cookies to understand how the map is used and improve it. The map works without them. You can change your choice later.' : 'არასავალდებულო ანალიტიკური ქუქი-ფაილები გვეხმარება გავიგოთ, როგორ იყენებენ რუკას და გავაუმჯობესოთ ის. რუკა მათ გარეშეც მუშაობს. არჩევანის შეცვლა მოგვიანებითაც შეგიძლიათ.'; ?> <a href="<?php echo $is_en ? '/en/privacy' : '/privacy'; ?>"><?php echo $is_en ? 'Privacy policy' : 'კონფიდენციალურობის პოლიტიკა'; ?></a></p>
    <div class="cookie-actions">
      <button type="button" id="cookie-reject"><?php echo $is_en ? 'Reject' : 'უარყოფა'; ?></button>
      <button type="button" id="cookie-accept"><?php echo $is_en ? 'Accept' : 'თანხმობა'; ?></button>
    </div>
  </section>
  <script>
    (function () {
      var panel = document.getElementById('cookie-consent');
      var forceSettings = new URLSearchParams(location.search).get('cookie-settings') === '1';
      function refresh() {
        panel.hidden = !!window.analyticsConsentChoice && !forceSettings;
      }
      function choose(value) {
        var reloadToStopAnalytics = value === 'rejected' && !!window.analyticsLoaded;
        window.setAnalyticsConsent(value);
        if (forceSettings) {
          forceSettings = false;
          var url = new URL(location.href);
          url.searchParams.delete('cookie-settings');
          history.replaceState(null, '', url.pathname + url.search + url.hash);
        }
        if (reloadToStopAnalytics) {
          document.cookie.split(';').forEach(function (part) {
            var name = part.split('=')[0].trim();
            if (!/^_ga(?:_|$)/.test(name)) return;
            var domains = [location.hostname, '.' + location.hostname];
            var parent = location.hostname.split('.').slice(-2).join('.');
            if (parent) domains.push('.' + parent);
            domains.forEach(function (domain) {
              document.cookie = name + '=; Max-Age=0; path=/; domain=' + domain + '; SameSite=Lax';
            });
          });
          location.reload();
          return;
        }
        refresh();
      }
      document.getElementById('cookie-reject').addEventListener('click', function () { choose('rejected'); });
      document.getElementById('cookie-accept').addEventListener('click', function () { choose('accepted'); });
      refresh();
    })();
  </script>

  <!-- Semantic & Accessible H1 for Screen Readers / SEO -->
  <h1 class="sr-only" style="position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); border: 0; white-space: nowrap;">
    <?php echo $is_en ? 'Inclusive Accessibility Map of Georgia' : 'საქართველოს ინკლუზიური ხელმისაწვდომობის რუკა'; ?>
  </h1>


  <!-- Skip Link for Keyboard Accessibility (WCAG 2.2 AA) -->
  <a href="#places-list" class="skip-link" style="position: absolute; top: -60px; left: 16px; background: var(--primary, #0284c7); color: #ffffff; padding: 12px 20px; z-index: 999999; border-radius: 12px; font-weight: 700; text-decoration: none; transition: top 0.2s ease;" onfocus="this.style.top='16px'" onblur="this.style.top='-60px'">
    <?php echo $is_en ? 'Skip to accessible places list' : 'გადასვლა ადაპტირებული ობიექტების სიაზე'; ?>
  </a>


  <?php include __DIR__ . '/views/public/header-rail.php'; ?>

<?php include __DIR__ . '/views/public/app-shell.php'; ?>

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
  }, 300);
});
</script>
<script src="assets/index-page/rail-layout.js?v=<?= filemtime(__DIR__ . '/assets/index-page/rail-layout.js') ?>" defer></script>
<script src="assets/index-page/dock-menus.js?v=<?= filemtime(__DIR__ . '/assets/index-page/dock-menus.js') ?>" defer></script>
<script src="assets/index-page/modal-framework.js?v=<?= filemtime(__DIR__ . '/assets/index-page/modal-framework.js') ?>" defer></script>
<script src="assets/index-page/dock-integrations.js?v=<?= filemtime(__DIR__ . '/assets/index-page/dock-integrations.js') ?>" defer></script>
<script src="assets/index-page/hub-language.js?v=<?= filemtime(__DIR__ . '/assets/index-page/hub-language.js') ?>" defer></script>
<script src="assets/js/tourism.js?v=<?= filemtime(__DIR__ . '/assets/js/tourism.js') ?>" defer></script>
<script src="assets/js/city-statistics.js?v=<?= filemtime(__DIR__ . '/assets/js/city-statistics.js') ?>" defer></script>
<script src="js/mobile-active-header.js?v=<?= filemtime(__DIR__ . '/js/mobile-active-header.js') ?>&rev=20260911b"></script><link rel="stylesheet" href="assets/css/onboarding.css?v=<?= filemtime(__DIR__ . '/assets/css/onboarding.css') ?>">
<script src="assets/js/managed-controls.js?v=<?= filemtime(__DIR__ . '/assets/js/managed-controls.js') ?>" defer></script><script src="js/onboarding.js?v=<?= filemtime(__DIR__ . '/js/onboarding.js') ?>" defer></script><link rel="stylesheet" href="assets/css/interface-refinements.css?v=<?= filemtime(__DIR__ . '/assets/css/interface-refinements.css') ?>">
<script src="assets/js/interface-refinements.js?v=<?= filemtime(__DIR__ . '/assets/js/interface-refinements.js') ?>" defer></script>
<link rel="stylesheet" href="assets/css/mobile-window-bar.css?v=<?= filemtime(__DIR__ . '/assets/css/mobile-window-bar.css') ?>&rev=20261020i">
<script src="js/mobile-window-bar.js?v=<?= filemtime(__DIR__ . '/js/mobile-window-bar.js') ?>&rev=20261020i" defer></script>
<link rel="stylesheet" href="assets/css/volunteer-demo.css?v=<?= filemtime(__DIR__ . '/assets/css/volunteer-demo.css') ?>">
<script src="js/volunteer-demo.js?v=<?= filemtime(__DIR__ . '/js/volunteer-demo.js') ?>" defer></script>
</body>

</html>
