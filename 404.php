<?php
http_response_code(404);
header('Content-Type: text/html; charset=UTF-8');
header('Cache-Control: no-store');

$path = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
$english = is_string($path) && preg_match('#^/en(?:/|$)#', $path);
?>
<!doctype html>
<html lang="<?= $english ? 'en' : 'ka' ?>">
<head><script src="/assets/js/button-feedback.js?v=<?= filemtime(__DIR__ . '/assets/js/button-feedback.js') ?>" defer></script>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title><?= $english ? 'Page not found' : 'გვერდი ვერ მოიძებნა' ?> · Inclusive Map</title>
  <link rel="stylesheet" href="/assets/css/local-fonts-v2.css">
  <style>
    body { margin: 0; padding: 24px; min-height: 100vh; box-sizing: border-box; display: grid; place-items: center; background: var(--palette-surface, #f8f8f8); color: #202020; font: 16px/1.6 FiraGO, system-ui, sans-serif; }
    main { width: min(100%, 440px); }
    h1 { margin: 0 0 20px; font-size: clamp(1.35rem, 5vw, 1.8rem); }
    a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px; border-radius: 10px; background: #121212; color: #fff; text-decoration: none; }
    a:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; }
  </style>
</head>
<body>
  <main>
    <h1><?= $english ? 'Page not found' : 'გვერდი ვერ მოიძებნა' ?></h1>
    <a href="<?= $english ? '/en' : '/' ?>"><?= $english ? 'Back to the map' : 'რუკაზე დაბრუნება' ?></a>
  </main>
</body>
</html>
