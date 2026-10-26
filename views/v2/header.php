<?php
$v2En = isset($en) ? $en : (($_GET['lang'] ?? '') === 'en');
$v2Text = static function($ka,$english)use($v2En){return $v2En?$english:$ka;};
$v2Lang = $v2En ? '&lang=en' : '';
$v2Query = $v2En ? '?lang=en' : '';
require_once __DIR__.'/../../app/Support/SiteSettings.php';
$v2Enabled=MapsSiteSettings::all()['features']??[];
$v2Sections = [
 ['მეგზურის მოთხოვნა','Request a companion','companion'],['მოხალისის რეჟიმი','Volunteer mode','volunteer'],
 ['ჩემი მისიები','My missions','missions'],['ჩემი პროფილი','My profile','cabinet'],['მეგობრები','Friends','friends'],['შეტყობინებები და ჩატი','Messages & chat','messages'],
 ['AI მეგზური','AI guide','assistant'],['AI სკანერი','AI scanner','scanner'],['ნავიგატორი','Navigator','navigator'],['ჰაბის სერვისები','Hub services','hub']
];
?>
<header class="header v2-header" id="v2-header">
<a class="brand v2-brand" href="/home-v2.php<?= $v2Query ?>" aria-label="Inclusive Map"><img src="/images/logoweb.svg" alt="Inclusive Map"></a>
<?php if(!empty($showV2Search)): ?><form id="search-form" class="search search-header"><label class="sr-only" for="search"><?= $v2Text('ძებნა','Search') ?></label><input id="search" type="search" placeholder="<?= $v2Text('მოძებნე ობიექტი ან მისამართი','Search venue or location') ?>"><button aria-label="<?= $v2Text('ძებნა','Search') ?>"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg></button></form><?php endif; ?>
<nav class="v2-top-links" aria-label="<?= $v2Text('მთავარი მენიუ','Main navigation') ?>">
<?php if ($v2Enabled['projects'] ?? true): ?><a href="/projects-v2.php<?= $v2Query ?>"><?= $v2Text('პროექტები','Projects') ?></a><?php endif; ?>
<button id="saved-toggle" aria-pressed="false"><?= $v2Text('შენახული','Saved') ?> <span id="saved-count"></span></button>
<button class="guide-button" data-action="guide"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 5v15M3 4h5a4 4 0 0 1 4 2 4 4 0 0 1 4-2h5v15h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3Z"/></svg><?= $v2Text('როგორ მუშაობს','How to') ?></button>
<a class="primary v2-account" id="account-button" href="/auth-v2.php<?= $v2Query ?>"><?= $v2Text('შესვლა','Sign in') ?></a>
<details class="v2-menu"><summary aria-label="<?= $v2Text('მენიუ','Menu') ?>"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></summary><div class="v2-menu-panel">
<a href="/home-v2.php<?= $v2Query ?>"><?= $v2Text('მთავარი','Home') ?></a><a href="/search-v2.php<?= $v2Query ?>"><?= $v2Text('რუკა და ობიექტები','Map & places') ?></a><?php if ($v2Enabled['projects'] ?? true): ?><a href="/projects-v2.php<?= $v2Query ?>"><?= $v2Text('პროექტები','Projects') ?></a><?php endif; ?>
<?php foreach($v2Sections as $item): if(isset(['hub'=>'hub_services','companion'=>'companion','scanner'=>'scanner','assistant'=>'assistant','navigator'=>'navigator','messages'=>'messages'][$item[2]]) && empty($v2Enabled[['hub'=>'hub_services','companion'=>'companion','scanner'=>'scanner','assistant'=>'assistant','navigator'=>'navigator','messages'=>'messages'][$item[2]]]))continue; ?><a href="/app-v2.php?view=<?= $item[2] ?><?= $v2Lang ?>"><?= $v2Text($item[0],$item[1]) ?></a><?php endforeach; ?>
<a href="/info-v2.php?page=business<?= $v2Lang ?>"><?= $v2Text('ბიზნესისთვის / ობიექტის დამატება','For businesses / Add a venue') ?></a>
<a href="/info-v2.php?page=faq<?= $v2Lang ?>"><?= $v2Text('კითხვები და პასუხები','FAQ') ?></a><a href="/info-v2.php?page=contact<?= $v2Lang ?>"><?= $v2Text('კონტაქტი','Contact') ?></a>
<a href="/auth-v2.php?tab=register<?= $v2Lang ?>"><?= $v2Text('რეგისტრაცია','Register') ?></a><button class="v2-logout" hidden><?= $v2Text('გასვლა','Sign out') ?></button>
<a class="v2-language" href="<?= htmlspecialchars($_SERVER['REQUEST_URI']??'/home-v2.php',ENT_QUOTES) ?>" data-v2-language><?= $v2En?'ქართული':'English' ?></a>
</div></details>
<a class="language" href="/home-v2.php<?= $v2En?'':'?lang=en' ?>" aria-label="<?= $v2Text('English','ქართული') ?>"><?= $v2En?'GE':'EN' ?></a>
</nav></header>
