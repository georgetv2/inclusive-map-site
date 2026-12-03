<?php
require __DIR__ . '/bootstrap.php';
if ($active_tab === 'reviews') unset($_GET['edit']);
if ($active_tab === 'ai_content') $active_tab = 'ai_settings';
if ($active_tab === 'photo_manager') { $active_tab='places'; if(!empty($_GET['place'])) { $_GET['edit']=$_GET['place']; $_GET['section']='photos'; } }
if ($active_tab === 'mission_details') { $active_tab='volunteers'; if(!empty($_GET['mission'])) $_GET['edit']=$_GET['mission']; }
if ($active_tab === 'legal') { $active_tab='pages'; $_GET['page']=$_GET['page']??'privacy'; }
if ($active_tab === 'places' && !empty($_GET['photo_place_id'])) { $_GET['edit']=$_GET['photo_place_id']; $_GET['section']='photos'; }
// Old profile links open the corresponding section within Users.
if (in_array($active_tab, ['profile_details','profile_social'], true)) {
    $_GET['section'] = $active_tab === 'profile_social' ? 'activity' : 'profile';
    $active_tab = 'users';
}
?>
<!DOCTYPE html>
<html lang="ka">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>პანელი | Maps Manager</title>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    
    <script src="https://cdn.jsdelivr.net/npm/tinymce@6.8.2/tinymce.min.js" referrerpolicy="origin"></script>
    
    <link rel="stylesheet" href="assets/manager.css?v=<?= filemtime(__DIR__ . '/assets/manager.css') ?>">
    <script src="../js/photo-client-optimize.js?v=<?= filemtime(__DIR__ . '/../js/photo-client-optimize.js') ?>" defer></script>
    <script src="assets/manager.js?v=<?= filemtime(__DIR__ . '/assets/manager.js') ?>" defer></script>
<link rel="stylesheet" href="../assets/css/photo-drop.css?v=1"><script src="../assets/js/photo-drop.js?v=1" defer></script><link rel="stylesheet" href="assets/controls.css?v=<?= filemtime(__DIR__.'/assets/controls.css') ?>"><script src="assets/controls-ui.js?v=<?= filemtime(__DIR__.'/assets/controls-ui.js') ?>" defer></script><link rel="stylesheet" href="assets/easy-edit.css?v=<?= filemtime(__DIR__.'/assets/easy-edit.css') ?>"><script src="assets/easy-edit.js?v=<?= filemtime(__DIR__.'/assets/easy-edit.js') ?>" defer></script><link rel="stylesheet" href="assets/record-editor.css?v=<?= filemtime(__DIR__.'/assets/record-editor.css') ?>"></head>
<body>

    <header class="manager-mobile-header">
        <button type="button" class="btn btn-secondary" id="manager-menu-toggle" aria-controls="manager-sidebar" aria-expanded="false">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
            მენიუ
        </button>
    </header>
    <!-- Sidebar Menu -->
    <nav class="sidebar" id="manager-sidebar" aria-label="ადმინისტრაციის მენიუ">
        <div class="brand-wrapper">
            <img src="../images/inclusivemap-wordmark-20261112.webp" alt="Inclusive Map" width="220" height="34" style="width:100%;max-width:220px;height:auto;object-fit:contain">
        </div>
        
        <ul class="nav-menu">
            <li class="nav-group"><details <?= in_array($active_tab, ['photo_manager','places','place_requests','categories','tourism','verifications'], true) ? 'open' : '' ?>><summary>რუკა და ობიექტები</summary><ul class="nav-submenu">
            <li class="nav-item <?= $active_tab === 'places' ? 'active' : '' ?>">
                <a href="?tab=places">
                    <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px; height:16px;"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                    ობიექტები
                </a>
            </li>
            <li class="nav-item <?= $active_tab === 'place_requests' ? 'active' : '' ?>">
                <a href="?tab=place_requests">
                    <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px; height:16px;"><rect x="2" y="5" width="20" height="14" rx="2" ry="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
                    ბიზნესის განაცხადები
                </a>
            </li>
            <li class="nav-item <?= $active_tab === 'verifications' ? 'active' : '' ?>"><a href="?tab=verifications">ხელმისაწვდომობის შემოწმებები</a></li>
            <li class="nav-item <?= $active_tab === 'categories' ? 'active' : '' ?>">
                <a href="?tab=categories">
                    <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px; height:16px;"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                    კატეგორიები
                </a>
            </li>
            <li class="nav-item <?= $active_tab === 'tourism' ? 'active' : '' ?>"><a href="?tab=tourism">ტურისტული ადგილები</a></li>
            </ul></details></li>
            <li class="nav-group"><details <?= in_array($active_tab, ['pages','interface','design','ai_settings','settings','ai_content','translations','legal','site_controls'], true) ? 'open' : '' ?>><summary>საიტის შინაარსი</summary><ul class="nav-submenu">
            <li class="nav-item <?= $active_tab === 'settings' ? 'active' : '' ?>">
                <a href="?tab=settings">
                    <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px; height:16px;"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                    ტექსტები და კონტაქტი
                </a>
            </li>
            <li class="nav-item <?= $active_tab === 'translations' ? 'active' : '' ?>">
                <a href="?tab=translations"><svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/></svg> თარგმანები</a>
            </li>                        <li class="nav-item <?= $active_tab === 'site_controls' ? 'active' : '' ?>">
                <a href="?tab=site_controls"><svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;"><path d="M12 2v20M2 12h20"/></svg> ფუნქციები და SEO</a>
            </li>
            <li class="nav-item <?= $active_tab === 'pages' ? 'active' : '' ?>"><a href="?tab=pages">დამატებითი გვერდები</a></li>
<li class="nav-item <?= $active_tab === 'interface' ? 'active' : '' ?>"><a href="?tab=interface">გზამკვლევი და ჰინტები</a></li>
<li class="nav-item <?= $active_tab === 'design' ? 'active' : '' ?>"><a href="?tab=design">დიზაინი</a></li>
<li class="nav-item <?= $active_tab === 'ai_settings' ? 'active' : '' ?>"><a href="?tab=ai_settings">AI პარამეტრები</a></li></ul></details></li>
            <li class="nav-group"><details <?= in_array($active_tab, ['moderation','scans','barriers','place_corrections'], true) ? 'open' : '' ?>><summary>რეპორტები და ბარიერები</summary><ul class="nav-submenu">
            <li class="nav-item <?= $active_tab === 'scans' ? 'active' : '' ?>">
                <a href="?tab=scans">
                    <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px; height:16px;"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="9" x2="15" y2="9"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="11" y2="17"/></svg>
                    AI სკანერის რეპორტები
                </a>
            </li>
            <li class="nav-item <?= $active_tab === 'place_corrections' ? 'active' : '' ?>"><a href="?tab=place_corrections">ობიექტების უზუსტობები</a></li>
            <li class="nav-item <?= $active_tab === 'barriers' ? 'active' : '' ?>">
                <a href="?tab=barriers">⚠ ბარიერების შეტყობინებები</a>
            </li>
            <li class="nav-item <?= $active_tab === 'moderation' ? 'active' : '' ?>"><a href="?tab=moderation">მოდერაცია</a></li></ul></details></li>
            <li class="nav-group"><details <?= in_array($active_tab, ['profile_details','profile_social','mission_details','volunteers','users','reviews','chats','admin_chat'], true) ? 'open' : '' ?>><summary>მეგზური და მომხმარებლები</summary><ul class="nav-submenu">
            <li class="nav-item <?= $active_tab === 'volunteers' ? 'active' : '' ?>">
                <a href="?tab=volunteers">
                    <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px; height:16px;"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                    მეგზურის მოთხოვნები
                </a>
            </li>
            <li class="nav-item <?= $active_tab === 'users' ? 'active' : '' ?>">
                <a href="?tab=users">
                    <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px; height:16px;"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
                    მომხმარებლები
                </a>
            </li>
            <li class="nav-item <?= $active_tab === 'reviews' ? 'active' : '' ?>">
                <a href="?tab=reviews">
                    <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px; height:16px;"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                    მეგზურის შეფასებები
                </a>
            </li>
            <li class="nav-item <?= $active_tab === 'admin_chat' ? 'active' : '' ?>"><a href="?tab=admin_chat">ადმინისტრაციის ჩატი</a></li>
            <li class="nav-item <?= $active_tab === 'chats' ? 'active' : '' ?>">
                <a href="?tab=chats">
                    <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px; height:16px;"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    ჩატების არქივი
                </a>
            </li>
            

</ul></details></li>
            <li class="nav-group"><details <?= in_array($active_tab, ['email_templates','newsletter'], true) ? 'open' : '' ?>><summary>ელფოსტა</summary><ul class="nav-submenu">
            <li class="nav-item <?= $active_tab === 'email_templates' ? 'active' : '' ?>">
                <a href="?tab=email_templates">
                    <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px; height:16px;"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                    მეილის შაბლონები
                </a>
            </li>
            <li class="nav-item <?= $active_tab === 'newsletter' ? 'active' : '' ?>">
                <a href="?tab=newsletter">
                    <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px; height:16px;"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                    მეილების დაგზავნა
                </a>
            </li>
            </ul></details></li>
            
            








<li class="nav-group"><details <?= $active_tab === 'projects' ? 'open' : '' ?>><summary>პროექტები</summary><ul class="nav-submenu"><li class="nav-item <?= $active_tab === 'projects' ? 'active' : '' ?>"><a href="?tab=projects">პროექტების სია</a></li></ul></details></li><li class="nav-item <?= $active_tab === 'outings' ? 'active' : '' ?>"><a href="?tab=outings">გასვლის გეგმები</a></li><li class="nav-item"><a href="/">← საიტზე დაბრუნება</a></li><li class="nav-item nav-logout">
                <a href="?action=logout" style="color: var(--danger);">
                    <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px; height:16px;"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                    გამოსვლა
                </a>
            </li>
        </ul>
    </nav>

    <!-- Main Workspace -->
    <main class="main-content">
        <?php if ($message): ?>
            <div class="alert-banner alert-<?= $msg_type ?>">
                <span><?= htmlspecialchars($message) ?></span>
                <button onclick="this.parentNode.remove()" style="background:none; border:none; color:inherit; font-size:1.1rem; cursor:pointer; font-weight:700;">&times;</button>
            </div>
        <?php endif; ?>

        <!-- TAB: PLACES -->
        <?php include __DIR__ . '/views/record-editor.php'; ?>
<?php include __DIR__ . '/views/places.php'; ?>
<?php include __DIR__ . '/views/verifications.php'; ?>
<?php include __DIR__ . '/views/tourism.php'; ?>
<?php include __DIR__ . '/views/place_requests.php'; ?>
<?php include __DIR__ . '/views/categories.php'; ?>
<?php include __DIR__ . '/views/settings.php'; ?>
<?php include __DIR__ . '/views/site_controls.php'; ?>
<?php include __DIR__ . '/views/legal.php'; ?>
<?php include __DIR__ . '/views/translations.php'; ?>
<?php include __DIR__ . '/views/ai_content.php'; ?>
<?php include __DIR__ . '/views/scans.php'; ?>
<?php include __DIR__ . '/views/barriers.php'; ?>
<?php include __DIR__ . '/views/place-corrections.php'; ?>
<?php include __DIR__ . '/views/volunteers.php'; ?>
<?php include __DIR__ . '/views/users.php'; ?>
<?php include __DIR__ . '/views/reviews.php'; ?>
<?php include __DIR__ . '/views/email_templates.php'; ?>
<?php include __DIR__ . '/views/newsletter.php'; ?>
<?php include __DIR__ . '/views/controls.php'; ?>
<?php include __DIR__ . '/views/admin-chat.php'; ?>
<?php include __DIR__ . '/views/chats.php'; ?>
<?php include __DIR__ . '/views/outings.php'; ?>

<!-- MODAL: PLACE ADD/EDIT -->
    <div class="modal-overlay" id="place-modal">
        <div class="modal-content">
            <h3 class="card-title" id="place-modal-title" style="margin-bottom:20px;">ახალი ადგილის დამატება</h3>
            <form method="POST" enctype="multipart/form-data">
                <input type="hidden" name="id" id="form-place-id">
                
                <div class="form-grid">
                    <div class="form-group-full" style="grid-column: span 1;">
                        <label>სახელწოდება (ქართულად)</label>
                        <input type="text" name="titleGE" id="form-place-titleGE" required placeholder="მაგ. მაკდონალდსი">
                    </div>
                    <div class="form-group-full" style="grid-column: span 1;">
                        <label>სახელწოდება (ინგლისურად)</label>
                        <input type="text" name="titleEN" id="form-place-titleEN" required placeholder="e.g. McDonald's">
                    </div>
                    
                    <div class="form-group-full" style="grid-column: span 1;">
                        <label>მისამართი (ქართულად)</label>
                        <input type="text" name="addressGE" id="form-place-addressGE" required placeholder="მაგ. რუსთაველის გამზ. 2">
                    </div>
                    <div class="form-group-full" style="grid-column: span 1;">
                        <label>მისამართი (ინგლისურად)</label>
                        <input type="text" name="addressEN" id="form-place-addressEN" required placeholder="e.g. 2 Rustaveli Ave">
                    </div>

                    <div class="form-group-full" style="grid-column: span 1;">
                        <label>Latitude (განედი)</label>
                        <input type="number" step="any" name="lat" id="form-place-lat" required placeholder="41.7128">
                    </div>
                    <div class="form-group-full" style="grid-column: span 1;">
                        <label>Longitude (გრძედი)</label>
                        <input type="number" step="any" name="lng" id="form-place-lng" required placeholder="44.7988">
                    </div>

                    <div class="form-group-full" style="grid-column: span 2;">
                        <label>კატეგორია</label>
                        <select name="category" id="form-place-category" required>
                            <?php foreach ($categories as $cat): ?>
                                <option value="<?= htmlspecialchars($cat['id']) ?>"><?= htmlspecialchars($cat['nameGE']) ?></option>
                            <?php endforeach; ?>
                        </select>
                    </div>

                    <div class="form-group-full" style="grid-column: span 2;">
                        <label>Google Maps-ის ბმული</label>
                        <input type="text" name="googleMapsLink" id="form-place-gmaps" required placeholder="https://maps.google.com/?cid=...">
                    </div>

                    <div class="form-group-full" style="grid-column: span 2;">
                        <label style="margin-bottom:8px;">ადაპტაციის მახასიათებლები</label>
                        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px;">
                            <label class="checkbox-group">
                                <input type="checkbox" name="feat_wheelchair" id="form-place-feat-wheelchair"> ეტლით ხელმისაწვდომი (Wheelchair accessible)
                            </label>
                            <label class="checkbox-group">
                                <input type="checkbox" name="feat_ramp" id="form-place-feat-ramp"> პანდუსი (Ramp)
                            </label>
                            <label class="checkbox-group">
                                <input type="checkbox" name="feat_toilet" id="form-place-feat-toilet"> საპირფარეშო (Toilet)
                            </label>
                            <label class="checkbox-group">
                                <input type="checkbox" name="feat_parking" id="form-place-feat-parking"> შშმ პარკინგი (დადასტურებული)
                            </label>
                            <label class="checkbox-group">
                                <input type="checkbox" name="feat_braille" id="form-place-feat-braille"> ბრაილის შრიფტი (Braille)
                            </label>
                        </div>
                    </div>

                    <div class="form-group-full"><label><input type="checkbox" name="feat_seating" id="form-place-feat-seating"> ეტლით ხელმისაწვდომი დასაჯდომი ადგილი</label><label><input type="checkbox" name="feat_path" id="form-place-feat-path"> ადაპტირებული ბილიკი</label></div>
                    <div class="form-group-full" style="grid-column: span 2; margin-top: 10px;">
                        <label class="checkbox-group" style="background: rgba(34, 197, 94, 0.05); padding: 12px; border-radius: 10px; border: 1px solid rgba(34, 197, 94, 0.15);">
                            <input type="checkbox" name="verified" id="form-place-verified"> 
                            <div>
                                <strong style="color: #4ade80; display:block;">Inclusive Hub-ის ვერიფიცირებული</strong>
                                <span style="font-size:0.75rem; color:var(--text-muted);">მიანიჭეთ ვერიფიკაციის მწვანე ნიშნული.</span>
                            </div>
                        </label>
                    </div>

                    <div class="form-group-full" style="grid-column: span 2; margin-top: 12px;">
                        <strong>ობიექტის დეტალური ინფორმაცია</strong>
                        <small style="color: var(--text-muted);">შეავსეთ მხოლოდ დადასტურებული მონაცემები. ცარიელი ველი საიტზე გამოჩნდება როგორც „უცნობია“.</small>
                    </div>
                    <?php foreach (['summary' => 'ზოგადი აღწერა', 'entrance' => 'შესასვლელი და პანდუსი', 'interior' => 'შიდა სივრცე', 'restroom' => 'სველი წერტილი', 'parking' => 'პარკინგი'] as $detailKey => $detailLabel): ?>
                    <div class="form-group-full" style="grid-column: span 2;">
                        <label for="form-place-detail-<?= $detailKey ?>-ge"><?= $detailLabel ?> — ქართულად</label>
                        <textarea name="detail_<?= $detailKey ?>_GE" id="form-place-detail-<?= $detailKey ?>-ge" rows="2" maxlength="1000"></textarea>
                        <label for="form-place-detail-<?= $detailKey ?>-en"><?= $detailLabel ?> — ინგლისურად</label>
                        <textarea name="detail_<?= $detailKey ?>_EN" id="form-place-detail-<?= $detailKey ?>-en" rows="2" maxlength="1000"></textarea>
                    </div>
                    <?php endforeach; ?>
                    <div class="form-group-full" style="grid-column: span 2;">
                        <label for="form-place-checked-at">ინფორმაციის გადამოწმების თარიღი</label>
                        <input type="date" name="detail_checked_at" id="form-place-checked-at">
                    </div>
                    <div class="form-group-full" style="grid-column: span 2; margin-top: 12px;">
                        <strong>ფოტოების დამატება</strong><small>შეგიძლიათ ერთდროულად რამდენიმე ფოტო აირჩიოთ ერთი კატეგორიისთვის. მთავარ ფოტოსა და მიმდევრობას მართავს „ფოტოების გალერეები“.</small>
                        <small style="color:var(--text-muted);">JPEG, PNG ან WebP; მაქსიმუმ 10 მბ. ფოტო ავტომატურად შემცირდება.</small>
                        <select name="place_photo_category">
                            <option value="place">ობიექტის საერთო ფოტო</option>
                            <option value="entrance">შესასვლელი და პანდუსი</option>
                            <option value="interior">შიდა სივრცე</option>
                            <option value="restroom">სველი წერტილი</option>
                            <option value="parking">პარკინგი</option>
                        </select>
                        <input type="file" name="place_photo[]" accept="image/*" multiple>
                    </div>
                </div>

                <div style="display:flex; justify-content:flex-end; gap:12px; margin-top:24px;">
                    <button type="button" class="btn btn-secondary" onclick="closePlaceModal()">გაუქმება</button>
                    <button type="submit" name="save_place" class="btn btn-primary">შენახვა</button>
                </div>
            </form>
        </div>
    </div>

    <!-- MODAL: CATEGORY ADD/EDIT -->
    <div class="modal-overlay" id="cat-modal">
        <div class="modal-content" style="max-width: 450px;">
            <h3 class="card-title" id="cat-modal-title" style="margin-bottom:20px;">ახალი კატეგორია</h3>
            <form method="POST">
                <input type="hidden" name="is_edit_cat" id="form-cat-isedit" value="0">
                
                <div class="form-group-full" style="margin-bottom:16px;">
                    <label>კატეგორიის ID კოდი (ინგლისურად, მაგ. cafe)</label>
                    <input type="text" name="cat_id" id="form-cat-id" required placeholder="მაგ. cafe" style="font-family:monospace;">
                </div>
                <div class="form-group-full" style="margin-bottom:16px;">
                    <label>დასახელება (ქართულად)</label>
                    <input type="text" name="cat_nameGE" id="form-cat-nameGE" required placeholder="მაგ. კაფე/ბარი">
                </div>
                <div class="form-group-full" style="margin-bottom:16px;">
                    <label>დასახელება (ინგლისურად)</label>
                    <input type="text" name="cat_nameEN" id="form-cat-nameEN" required placeholder="e.g. Cafe/Bar">
                </div>
                <div class="form-group-full" style="margin-bottom:16px;">
                    <label>კატეგორიის ფერი (HEX კოდი)</label>
                    <div style="display:flex; gap:10px;">
                        <input type="text" name="cat_color" id="form-cat-color" required placeholder="#d97706" style="flex:1;">
                        <input type="color" onchange="document.getElementById('form-cat-color').value = this.value" style="width:45px; height:45px; border:none; background:none; cursor:pointer;">
                    </div>
                </div>
                <div class="form-group-full" style="margin-bottom:20px;">
                    <label>ემოჯი სიმბოლო (Emoji)</label>
                    <input type="text" name="cat_emoji" id="form-cat-emoji" required placeholder="☕">
                </div>

                <fieldset class="form-group-full">
                    <legend>საჯაროდ ნაჩვენები ადაპტაციები</legend>
                    <p>მონიშნული ადაპტაციები გამოჩნდება ამ კატეგორიის ყველა ობიექტზე.</p>
                    <input type="hidden" name="cat_access_submitted" value="1">
                    <?php foreach (MapsVenueAccessVisibility::LABELS as $key => $label): ?>
                        <label class="checkbox-group"><input type="checkbox" name="cat_access[]" value="<?= mc_escape($key) ?>" checked> <?= mc_escape($label) ?></label>
                    <?php endforeach; ?>
                </fieldset>

                <div style="display:flex; justify-content:flex-end; gap:12px;">
                    <button type="button" class="btn btn-secondary" onclick="closeCatModal()">გაუქმება</button>
                    <button type="submit" name="save_category" class="btn btn-primary">შენახვა</button>
                </div>
            </form>
        </div>
    </div>

    <!-- MODAL: VOLUNTEER REQUEST EDIT -->
    <div class="modal-overlay" id="request-modal">
        <div class="modal-content">
            <h3 class="card-title" style="margin-bottom:20px;">დახმარების მოთხოვნის რედაქტირება</h3>
            <form method="POST">
                <input type="hidden" name="req_id" id="form-req-id">
                
                <div class="form-grid">
                    <div class="form-group-full" style="grid-column: span 2;">
                        <label>ადგილი / ობიექტი</label>
                        <input type="text" id="form-req-place" disabled style="background: #f1f5f9; color: var(--text-muted);">
                    </div>
                    
                    <div class="form-group-full" style="grid-column: span 1;">
                        <label>მომხმარებელი (შშმ პირი)</label>
                        <input type="text" id="form-req-user" disabled style="background: #f1f5f9; color: var(--text-muted);">
                    </div>
                    <div class="form-group-full" style="grid-column: span 1;">
                        <label>ტელეფონი</label>
                        <input type="text" id="form-req-user-phone" disabled style="background: #f1f5f9; color: var(--text-muted);">
                    </div>
                    
                    <div class="form-group-full" style="grid-column: span 1;">
                        <label>შეხვედრის ადგილი</label>
                        <input type="text" name="meeting_point" id="form-req-meeting" required>
                    </div>
                    <div class="form-group-full" style="grid-column: span 1;">
                        <label>თარიღი / დრო</label>
                        <input type="text" name="date_time" id="form-req-datetime" required>
                    </div>

                    <div class="form-group-full" style="grid-column: span 1;">
                        <label>დახმარების ტიპი</label>
                        <select name="assistance_type" id="form-req-type" required>
                            <option value="wheelchair">ეტლის ტარება</option>
                            <option value="vision">ორიენტაცია</option>
                            <option value="social">კომპანიონი</option>
                        </select>
                    </div>
                    <div class="form-group-full" style="grid-column: span 1;">
                        <label>სტატუსი</label>
                        <select name="status" id="form-req-status" required>
                            <option value="pending">მოლოდინი</option>
                            <option value="offered">შეთავაზებული</option>
                            <option value="accepted">დადასტურებული</option>
                            <option value="completed">დასრულებული</option>
                        </select>
                    </div>

                    <div class="form-group-full" style="grid-column: span 2; border-top: 1px dashed var(--border); padding-top: 12px; margin-top: 6px;">
                        <h4 style="font-size: 0.9rem; font-weight:600; margin-bottom: 10px;">მოხალისის მონაცემები</h4>
                    </div>

                    <div class="form-group-full" style="grid-column: span 2;">
                        <label>მოხალისის ID (ცარიელი თუ მოხალისე არ არის)</label>
                        <input type="text" name="volunteer_id" id="form-req-vol-id" placeholder="მაგ. user_123">
                    </div>
                    
                    <div class="form-group-full" style="grid-column: span 1;">
                        <label>მოხალისის სახელი</label>
                        <input type="text" name="volunteer_name" id="form-req-vol-name" placeholder="მაგ. გიორგი">
                    </div>
                    <div class="form-group-full" style="grid-column: span 1;">
                        <label>მოხალისის ტელეფონი</label>
                        <input type="text" name="volunteer_phone" id="form-req-vol-phone" placeholder="მაგ. 599123456">
                    </div>

                    <div class="form-group-full" style="grid-column: span 2; margin-top: 10px;">
                        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px;">
                            <label class="checkbox-group">
                                <input type="checkbox" name="volunteer_confirmed_complete" id="form-req-vol-complete"> მოხალისემ დაადასტურა შესრულება
                            </label>
                            <label class="checkbox-group">
                                <input type="checkbox" name="requester_confirmed_complete" id="form-req-req-complete"> შშმ პირმა დაადასტურა შესრულება
                            </label>
                        </div>
                    </div>
                </div>

                <div style="display:flex; justify-content:flex-end; gap:12px; margin-top:24px;">
                    <button type="button" class="btn btn-secondary" onclick="closeRequestModal()">გაუქმება</button>
                    <button type="submit" name="save_volunteer_request" class="btn btn-primary">შენახვა</button>
                </div>
            </form>
        </div>
    </div>

    <!-- MODAL: USER EDIT -->
    <div class="modal-overlay" id="user-modal">
        <div class="modal-content" style="max-width: 450px;">
            <h3 class="card-title" style="margin-bottom:20px;">მომხმარებლის რედაქტირება</h3>
            <form method="POST">
                <input type="hidden" name="u_id" id="form-user-id">
                
                <div class="form-group-full" style="margin-bottom:16px;">
                    <label>სრული სახელი</label>
                    <input type="text" name="full_name" id="form-user-fullname" required>
                </div>
                <div class="form-group-full" style="margin-bottom:16px;">
                    <label>მომხმარებლის სახელი (username)</label>
                    <input type="text" name="username" id="form-user-username" required>
                </div>
                <div class="form-group-full" style="margin-bottom:16px;">
                    <label>ტელეფონი</label>
                    <input type="text" name="phone" id="form-user-phone" required>
                </div>
                <div class="form-group-full" style="margin-bottom:16px;">
                    <label>ასაკი</label>
                    <input type="number" name="age" id="form-user-age" required>
                </div>
                <div class="form-group-full" style="margin-bottom:20px;">
                    <label>როლი სისტემაში</label>
                    <select name="role" id="form-user-role" required>
                        <option value="requester">შშმ პირი (Requester)</option>
                        <option value="volunteer">მოხალისე (Volunteer)</option>
                        <option value="admin">ადმინისტრატორი (Admin)</option>
                    </select>
                </div>

                <div style="display:flex; justify-content:flex-end; gap:12px;">
                    <button type="button" class="btn btn-secondary" onclick="closeUserModal()">გაუქმება</button>
                    <button type="submit" name="save_user" class="btn btn-primary">შენახვა</button>
                </div>
            </form>
        </div>
    </div>

    <!-- UI Modal JavaScript triggers -->
    

    <!-- MODAL: VIEW CHAT LOGS -->
    <div class="modal-overlay" id="chat-log-modal" onclick="closeChatLogModal()">
        <div class="modal-content" onclick="event.stopPropagation()" style="max-width: 600px; max-height: 85vh; display: flex; flex-direction: column; padding: 0; background: #1e293b; border-radius: 24px; border: 1px solid rgba(255,255,255,0.08); overflow: hidden;">
            <div style="padding: 20px; border-bottom: 1px solid rgba(255,255,255,0.08); display: flex; align-items: center; justify-content: space-between; background: rgba(30, 41, 59, 0.8);">
                <h3 class="card-title" id="chat-log-title" style="margin:0; font-size: 1.15rem; color: white; font-family: var(--font-firago);">💬 ჩატის ისტორია</h3>
                <button onclick="closeChatLogModal()" style="background: none; border: none; color: #94a3b8; font-size: 1.8rem; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0; line-height: 1;">&times;</button>
            </div>
            <div id="chat-log-body" style="flex: 1; overflow-y: auto; padding: 24px; display: flex; flex-direction: column; gap: 16px; background: rgba(15, 23, 42, 0.6); min-height: 350px;">
                <!-- Filled dynamically via JS -->
            </div>
            <div style="padding: 16px 20px; border-top: 1px solid rgba(255,255,255,0.08); display: flex; justify-content: space-between; align-items: center; background: rgba(30, 41, 59, 0.8); gap: 12px; box-sizing: border-box;">
                <button class="btn btn-primary" onclick="exportChatLog()" style="margin:0; padding: 8px 18px; font-weight:700; background: #3b82f6;">📥 ექსპორტი (PDF / Print)</button>
                <button class="btn btn-secondary" onclick="closeChatLogModal()" style="margin:0; padding: 8px 18px; font-weight:700;">დახურვა</button>
            </div>
        </div>
    </div>

    <!-- MODAL: VIEW PAID REQUEST DETAILS (BRANCHES) -->
    <div class="modal-overlay" id="paid-request-modal" onclick="closeRequestDetailsModal()">
        <div class="modal-content" onclick="event.stopPropagation()" style="max-width: 650px; max-height: 85vh; display: flex; flex-direction: column; padding: 0; background: #1e293b; border-radius: 24px; border: 1px solid rgba(255,255,255,0.08); overflow: hidden;">
            <div style="padding: 20px; border-bottom: 1px solid rgba(255,255,255,0.08); display: flex; align-items: center; justify-content: space-between; background: rgba(30, 41, 59, 0.8);">
                <h3 class="card-title" id="paid-request-modal-title" style="margin:0; font-size: 1.15rem; color: white; font-family: var(--font-firago); text-align: left;">📍 ფილიალების სია</h3>
                <button onclick="closeRequestDetailsModal()" style="background: none; border: none; color: #94a3b8; font-size: 1.8rem; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0; line-height: 1;">&times;</button>
            </div>
            <div id="paid-request-modal-body" style="flex: 1; overflow-y: auto; padding: 24px; display: flex; flex-direction: column; gap: 16px; background: rgba(15, 23, 42, 0.6); min-height: 350px; font-family: var(--font-firago);">
                <!-- Filled dynamically via JS -->
            </div>
            <div style="padding: 16px 20px; border-top: 1px solid rgba(255,255,255,0.08); display: flex; justify-content: flex-end; align-items: center; background: rgba(30, 41, 59, 0.8); gap: 12px; box-sizing: border-box;">
                <button class="btn btn-secondary" onclick="closeRequestDetailsModal()" style="margin:0; padding: 8px 18px; font-weight:700;">დახურვა</button>
            </div>
        </div>
    </div>

    
    </main>
<script data-ih-csrf>
document.addEventListener('DOMContentLoaded', function () {
  var token = <?= json_encode($_SESSION['csrf_token']) ?>;
  document.querySelectorAll('form').forEach(function (form) {
    if ((form.getAttribute('method') || 'GET').toUpperCase() !== 'POST') return;
    if (form.querySelector('input[name="csrf_token"]')) return;
    var input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'csrf_token';
    input.value = token;
    form.appendChild(input);
  });
});
</script>

<?php include __DIR__.'/views/easy-edit-data.php'; ?>
</body>
</html>
