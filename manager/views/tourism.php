<?php if ($active_tab === 'tourism'): ?>
<?php
function tourism_admin_escape($value) { return htmlspecialchars((string)$value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
$tourismCityNamesKa = imv_tourism_meta('city_names_ka');
if (!is_array($tourismCityNamesKa)) $tourismCityNamesKa = [];
$tourismRegionNames = tourism_regions()['regions'];
function tourism_admin_search_text($item) {
    global $tourismCityNamesKa, $tourismRegionNames;
    $region = tourism_place_region($item);
    return implode(' ', [$item['name'] ?? '', $item['nameKa'] ?? '', $item['city'] ?? '', $tourismCityNamesKa[$item['city'] ?? ''] ?? '', $region, $tourismRegionNames[$region] ?? '', $item['id'] ?? '']);
}
try { $tourismPlaces = tourism_catalogue()['places']; }
catch (Throwable $error) { $tourismPlaces = []; error_log('Tourism catalogue: ' . $error->getMessage()); $message = 'ტურიზმის მონაცემები ვერ ჩაიტვირთა.'; $msg_type = 'error'; }
$tourismId = is_scalar($_GET['edit'] ?? null) ? (string)$_GET['edit'] : '';
$tourismEditing = null;
foreach ($tourismPlaces as $item) if (($item['id'] ?? '') === $tourismId) { $tourismEditing = $item; break; }
$tourismForm = $tourismId === 'new' || $tourismEditing !== null;
$tourismSearch = trim((string)($_GET['q'] ?? ''));
$tourismCategory = (string)($_GET['category'] ?? '');
$tourismRegionInput = $_GET['region'] ?? [];
$tourismSelectedRegions = is_array($tourismRegionInput) ? $tourismRegionInput : [$tourismRegionInput];
$tourismSelectedRegions = array_values(array_unique(array_filter($tourismSelectedRegions, 'is_string')));
$tourismRegions = [];
foreach ($tourismPlaces as $item) {
    if ($tourismCategory !== '' && ($item['category'] ?? '') !== $tourismCategory) continue;
    if ($tourismSearch !== '' && stripos(tourism_admin_search_text($item), $tourismSearch) === false) continue;
    $region = tourism_place_region($item);
    if ($region !== '') $tourismRegions[$region] = $tourismRegionNames[$region] ?? $region;
}
asort($tourismRegions);
$tourismSelectedRegions = array_values(array_filter($tourismSelectedRegions, static function ($region) use ($tourismRegions) { return isset($tourismRegions[$region]); }));
$tourismFiltered = array_values(array_filter($tourismPlaces, static function ($item) use ($tourismSearch, $tourismCategory, $tourismSelectedRegions) {
    if ($tourismCategory !== '' && ($item['category'] ?? '') !== $tourismCategory) return false;
    if ($tourismSelectedRegions && !in_array(tourism_place_region($item), $tourismSelectedRegions, true)) return false;
    if ($tourismSearch === '') return true;
    return stripos(tourism_admin_search_text($item), $tourismSearch) !== false;
}));
$tourismPage = max(1, (int)($_GET['page'] ?? 1));
$tourismPageCount = max(1, (int)ceil(count($tourismFiltered) / 30));
$tourismPage = min($tourismPage, $tourismPageCount);
$tourismVisible = array_slice($tourismFiltered, ($tourismPage - 1) * 30, 30);
$tourismP = $tourismEditing ?? [];
$tourismPassport = imv_tourism_profile($tourismP);
if ($tourismEditing) $tourismP['accessibility'] = $tourismPassport['status'];
$tourismAccess = $tourismPassport['details'];
$tourismPhotos = is_array($tourismP['images'] ?? null) ? $tourismP['images'] : [];
if (!$tourismPhotos && !empty($tourismP['image'])) $tourismPhotos[] = ['url' => $tourismP['image'], 'source' => $tourismP['imageSource'] ?? ''];
?>
<style>
.tourism-admin-head{display:flex;align-items:center;justify-content:space-between;gap:15px;margin-bottom:20px;flex-wrap:wrap}.tourism-admin-tools{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:18px}.tourism-admin-tools input,.tourism-admin-tools select,.tourism-admin-form input,.tourism-admin-form select,.tourism-admin-form textarea{width:100%;padding:10px 12px;border:1px solid #d8e2ec;border-radius:9px;background:#fff;color:#172b3b;font:inherit}.tourism-admin-tools input{max-width:320px}.tourism-admin-tools select{max-width:230px}.tourism-admin-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.tourism-admin-form label{display:block;font-size:13px;font-weight:600;color:#344356}.tourism-admin-form label input,.tourism-admin-form label select,.tourism-admin-form label textarea{margin-top:6px}.tourism-admin-wide{grid-column:1/-1}.tourism-admin-photo{display:grid;grid-template-columns:72px minmax(0,1fr) minmax(0,180px) auto auto;gap:10px;align-items:center;margin-bottom:9px}.tourism-admin-photo img{width:72px;height:54px;object-fit:cover;border-radius:7px}.tourism-admin-photo button{border:0;background:#e9f3f8;color:#146288;padding:10px;border-radius:8px;cursor:pointer}.tourism-admin-photo .tourism-photo-remove{background:#fee2e2;color:#991b1b}.tourism-admin-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.tourism-admin-table-thumb{width:58px;height:43px;object-fit:cover;border-radius:7px}.tourism-admin-select{width:18px;height:18px;accent-color:#087eb5;cursor:pointer}.tourism-admin-bulk{display:flex;align-items:center;gap:12px;margin:0 0 14px;flex-wrap:wrap}.tourism-admin-bulk button:disabled{opacity:.5;cursor:not-allowed}.tourism-admin-pages{display:flex;gap:9px;align-items:center;justify-content:flex-end;margin-top:17px}.tourism-admin-pages.is-top{margin:0 0 12px}@media(max-width:720px){.tourism-admin-form{grid-template-columns:1fr}.tourism-admin-photo{grid-template-columns:54px 1fr}.tourism-admin-photo img{width:54px}.tourism-admin-photo button{justify-self:start}}
.tourism-admin-city-filter{position:relative;width:230px;max-width:100%;z-index:4}.tourism-admin-city-filter>summary{list-style:none;cursor:pointer;min-height:42px;padding:10px 34px 10px 12px;border:1px solid #d8e2ec;border-radius:9px;background:#fff;color:#172b3b;position:relative}.tourism-admin-city-filter>summary::-webkit-details-marker{display:none}.tourism-admin-city-filter>summary:after{content:'⌄';position:absolute;right:12px;top:7px;font-size:20px;color:#607386}.tourism-admin-city-options{position:absolute;top:calc(100% + 5px);left:0;width:max(100%,260px);max-width:90vw;max-height:300px;overflow:auto;padding:8px;background:#fff;border:1px solid #d8e2ec;border-radius:10px;box-shadow:0 12px 28px #172b3b24}.tourism-admin-city-options #tourism-city-search{max-width:none;margin-bottom:6px}.tourism-admin-city-options label{display:flex;align-items:center;gap:9px;padding:6px 7px;border-radius:6px;cursor:pointer}.tourism-admin-city-options label[hidden]{display:none}.tourism-admin-city-options label:hover{background:#eff7fb}.tourism-admin-city-filter .tourism-admin-city-options input[type=checkbox]{width:17px;height:17px;min-width:17px;padding:0;accent-color:#087eb5}
</style>
<div class="card">
  <div class="tourism-admin-head"><div><h2 class="card-title">ტურისტული ადგილები <small>(<?= count($tourismPlaces) ?>)</small></h2><p style="color:var(--text-muted);margin-top:7px">ინკლუზიური ტურიზმის რუკაზე გამოჩენილი ადგილები</p></div><a class="btn btn-primary" href="?tab=tourism&edit=new">+ ადგილის დამატება</a></div>
  <?php if (isset($_GET['saved'])): ?><div class="alert-banner alert-success">ცვლილება შენახულია. რუკაზე გამოჩნდება გვერდის განახლების შემდეგ.</div><?php endif; ?>
  <?php if ($tourismForm): ?>
  <div class="tourism-admin-head"><h3><?= $tourismEditing ? 'ადგილის რედაქტირება' : 'ახალი ტურისტული ადგილი' ?></h3><a class="btn btn-secondary" href="?tab=tourism">სიაში დაბრუნება</a></div>
  <form method="post" enctype="multipart/form-data" class="tourism-admin-form" id="tourism-admin-form">
    <input type="hidden" name="csrf_token" value="<?= tourism_admin_escape($_SESSION['csrf_token']) ?>">
    <input type="hidden" name="tourism_action" value="save"><input type="hidden" name="id" value="<?= tourism_admin_escape($tourismP['id'] ?? '') ?>">
    <label>სახელწოდება (ინგლისურად) *<input name="name" required maxlength="300" value="<?= tourism_admin_escape($tourismP['name'] ?? '') ?>"></label>
    <label>სახელწოდება (ქართულად)<input name="nameKa" maxlength="300" value="<?= tourism_admin_escape($tourismP['nameKa'] ?? '') ?>"></label>
    <label>ქალაქი (ინგლისურად) *<input name="city" required maxlength="120" value="<?= tourism_admin_escape($tourismP['city'] ?? '') ?>"></label>
    <label>რეგიონი *<select name="region" required><option value="">აირჩიეთ რეგიონი</option><?php foreach ($tourismRegionNames as $region => $regionName): ?><option value="<?= tourism_admin_escape($region) ?>" <?= tourism_place_region($tourismP) === $region ? 'selected' : '' ?>><?= tourism_admin_escape($regionName) ?></option><?php endforeach; ?></select></label>
    <label>კატეგორია *<select name="category" required><?php foreach (TOURISM_CATEGORIES as $category): ?><option value="<?= tourism_admin_escape($category) ?>" <?= ($tourismP['category'] ?? '') === $category ? 'selected' : '' ?>><?= tourism_admin_escape($category) ?></option><?php endforeach; ?></select></label>
    <label>განედი *<input name="lat" type="number" step="any" min="-90" max="90" required value="<?= tourism_admin_escape($tourismP['lat'] ?? '') ?>"></label>
    <label>გრძედი *<input name="lng" type="number" step="any" min="-180" max="180" required value="<?= tourism_admin_escape($tourismP['lng'] ?? '') ?>"></label>
    <label class="tourism-admin-wide">აღწერა (ქართულად)<textarea name="descriptionKa" rows="4"><?= tourism_admin_escape($tourismP['descriptionKa'] ?? '') ?></textarea></label>
    <label class="tourism-admin-wide">აღწერა (ინგლისურად)<textarea name="description" rows="4"><?= tourism_admin_escape($tourismP['description'] ?? '') ?></textarea></label>
    <label>ადაპტაციის სტატუსი<select name="accessibility"><option value="unknown">გადაუმოწმებელია</option><option value="accessible" <?= ($tourismP['accessibility'] ?? '') === 'accessible' ? 'selected' : '' ?>>ადაპტირებულია</option><option value="partly_accessible" <?= ($tourismP['accessibility'] ?? '') === 'partly_accessible' ? 'selected' : '' ?>>ნაწილობრივ ადაპტირებულია</option><option value="not_accessible" <?= ($tourismP['accessibility'] ?? '') === 'not_accessible' ? 'selected' : '' ?>>არაადაპტირებულია</option></select></label>
    <div></div>
    <details class="tourism-admin-wide"><summary style="cursor:pointer;font-weight:700;padding:12px 0">ვიზიტის დაგეგმვის პასპორტი და აუდიოგიდი</summary><p style="font-size:12px;color:var(--text-muted)">მიუთითეთ მხოლოდ ცნობილი დეტალები. უცნობი მახასიათებელი ხელმისაწვდომობის საერთო სტატუსს არ ცვლის.</p><div class="tourism-admin-form">
      <?php foreach (['entrance'=>'უსაფეხურო შესასვლელი','ramp'=>'პანდუსი','lift'=>'ლიფტი','toilet'=>'ადაპტირებული საპირფარეშო','parking'=>'შშმპ პარკირება','tactile'=>'ტაქტილური ბილიკი','quiet'=>'მშვიდი გარემო'] as $field=>$label): ?><label><?= tourism_admin_escape($label) ?><select name="access_<?= $field ?>"><?php foreach (['unknown'=>'დასაზუსტებელია','yes'=>'კი','no'=>'არა','partial'=>'ნაწილობრივ'] as $value=>$text): ?><option value="<?= $value ?>" <?= ($tourismAccess[$field] ?? 'unknown') === $value ? 'selected' : '' ?>><?= $text ?></option><?php endforeach; ?></select></label><?php endforeach; ?>
      <label>საფარი<select name="access_surface"><?php foreach (['unknown'=>'დასაზუსტებელია','asphalt'=>'ასფალტი','paved'=>'მყარი საფარი','cobblestone'=>'ქვაფენილი','gravel'=>'ხრეში','ground'=>'გრუნტი'] as $value=>$text): ?><option value="<?= $value ?>" <?= ($tourismAccess['surface'] ?? 'unknown') === $value ? 'selected' : '' ?>><?= $text ?></option><?php endforeach; ?></select></label>
      <label>პრაქტიკული შენიშვნები (ქართულად)<textarea name="access_noteKa" rows="3"><?= tourism_admin_escape($tourismAccess['noteKa'] ?? '') ?></textarea></label><label>პრაქტიკული შენიშვნები (ინგლისურად)<textarea name="access_noteEn" rows="3"><?= tourism_admin_escape($tourismAccess['noteEn'] ?? '') ?></textarea></label>
      <label>ქართული აუდიოს ბმული<input name="access_audioKa" type="url" value="<?= tourism_admin_escape($tourismAccess['audioKa'] ?? '') ?>" placeholder="https://…"></label><label>ინგლისური აუდიოს ბმული<input name="access_audioEn" type="url" value="<?= tourism_admin_escape($tourismAccess['audioEn'] ?? '') ?>" placeholder="https://…"></label>
    </div></details>
    <label class="tourism-admin-wide">ადაპტაციის დეტალები (ქართულად)<textarea name="accessibilityNoteKa" rows="3"><?= tourism_admin_escape($tourismP['accessibilityNoteKa'] ?? '') ?></textarea></label>
    <label class="tourism-admin-wide">ადაპტაციის დეტალები (ინგლისურად)<textarea name="accessibilityNote" rows="3"><?= tourism_admin_escape($tourismP['accessibilityNote'] ?? '') ?></textarea></label>
    <label>Tripadvisor-ის ბმული<input name="tripadvisorUrl" type="url" value="<?= tourism_admin_escape($tourismP['tripadvisorUrl'] ?? '') ?>"></label>
    <label>Georgia Travel-ის ბმული<input name="georgiaTravelUrl" type="url" value="<?= tourism_admin_escape($tourismP['georgiaTravelUrl'] ?? '') ?>"></label>
    <label class="tourism-admin-wide">Google Maps-ის ბმული<input name="googleMapsUrl" type="url" value="<?= tourism_admin_escape($tourismP['googleMapsUrl'] ?? '') ?>"></label>
    <div class="tourism-admin-wide"><h3 style="margin-bottom:8px">ფოტოები</h3><p style="font-size:13px;color:var(--text-muted);margin-bottom:10px">პირველი ფოტო სიის გარეკანია. შეგიძლიათ დაამატოთ ბმული ან ატვირთოთ ერთი ახალი ფოტო. შესანახად მინიმუმ ერთი ფოტო აუცილებელია.</p><div id="tourism-photo-list"><?php foreach ($tourismPhotos as $photo): ?><div class="tourism-admin-photo"><img src="<?= tourism_admin_escape($photo['url'] ?? '') ?>" alt=""><input name="photo_url[]" type="text" aria-label="ფოტოს ბმული" value="<?= tourism_admin_escape($photo['url'] ?? '') ?>"><input name="photo_source[]" type="text" aria-label="ფოტოს წყარო" value="<?= tourism_admin_escape($photo['source'] ?? '') ?>"><button type="button" class="tourism-photo-cover">გარეკანად</button><button type="button" class="tourism-photo-remove">წაშლა</button></div><?php endforeach; ?></div><button type="button" class="btn btn-secondary" id="tourism-add-photo">+ ფოტოს ბმული</button><label style="margin-top:14px">ახალი ფოტოს ატვირთვა<input name="tourism_photo" type="file" accept="image/jpeg,image/png,image/webp"></label></div>
    <div class="tourism-admin-wide tourism-admin-actions"><button type="submit" class="btn btn-primary">შენახვა</button><a class="btn btn-secondary" href="?tab=tourism">გაუქმება</a></div>
  </form>
  <?php else: ?>
  <form method="post" style="margin:0 0 12px"><input type="hidden" name="csrf_token" value="<?= tourism_admin_escape($_SESSION['csrf_token']) ?>"><input type="hidden" name="tourism_action" value="refresh_open_data"><button class="btn btn-secondary" type="submit">OpenStreetMap-ის მონაცემების განახლება</button><small style="margin-left:8px;color:var(--text-muted)">წყაროს შეცდომისას არსებული ინფორმაცია შენარჩუნდება.</small></form>
  <form method="get" class="tourism-admin-tools"><input type="hidden" name="tab" value="tourism"><input name="q" type="search" placeholder="ადგილი, ქალაქი, რეგიონი ან ID" value="<?= tourism_admin_escape($tourismSearch) ?>"><details class="tourism-admin-city-filter"><summary id="tourism-city-summary"><?= $tourismSelectedRegions ? 'რეგიონები: ' . count($tourismSelectedRegions) : 'ყველა რეგიონი' ?></summary><div class="tourism-admin-city-options"><input type="search" id="tourism-city-search" placeholder="მოძებნე რეგიონი" aria-label="მოძებნე რეგიონი"><?php foreach ($tourismRegions as $region => $regionName): ?><label><input type="checkbox" name="region[]" value="<?= tourism_admin_escape($region) ?>" <?= in_array($region, $tourismSelectedRegions, true) ? 'checked' : '' ?>><span><?= tourism_admin_escape($regionName) ?></span></label><?php endforeach; ?></div></details><select name="category"><option value="">ყველა კატეგორია</option><?php foreach (TOURISM_CATEGORIES as $category): ?><option value="<?= tourism_admin_escape($category) ?>" <?= $tourismCategory === $category ? 'selected' : '' ?>><?= tourism_admin_escape($category) ?></option><?php endforeach; ?></select><button class="btn btn-secondary">ძებნა</button></form>
  <p style="color:var(--text-muted);margin-bottom:12px"><?= count($tourismFiltered) ?> შედეგი</p>
  <div class="tourism-admin-pages is-top"><?php if ($tourismPage > 1): ?><a class="btn btn-secondary" href="?<?= http_build_query(['tab'=>'tourism','q'=>$tourismSearch,'region'=>$tourismSelectedRegions,'category'=>$tourismCategory,'page'=>$tourismPage-1]) ?>">← წინა</a><?php endif; ?><span><?= $tourismPage ?> / <?= $tourismPageCount ?></span><?php if ($tourismPage < $tourismPageCount): ?><a class="btn btn-secondary" href="?<?= http_build_query(['tab'=>'tourism','q'=>$tourismSearch,'region'=>$tourismSelectedRegions,'category'=>$tourismCategory,'page'=>$tourismPage+1]) ?>">შემდეგი →</a><?php endif; ?></div>
  <form method="post" id="tourism-bulk-form" class="tourism-admin-bulk"><input type="hidden" name="csrf_token" value="<?= tourism_admin_escape($_SESSION['csrf_token']) ?>"><input type="hidden" name="tourism_action" value="delete_selected"><button type="submit" class="btn btn-secondary" id="tourism-bulk-delete" disabled>მონიშნულების წაშლა</button><span id="tourism-selected-count" aria-live="polite">მონიშნულია: 0</span></form>
  <div class="table-responsive"><table><thead><tr><th><input type="checkbox" class="tourism-admin-select" id="tourism-select-all" aria-label="ამ გვერდზე ყველა ადგილის მონიშვნა" <?= !$tourismVisible ? 'disabled' : '' ?>></th><th>ფოტო</th><th>ადგილი</th><th>ქალაქი / რეგიონი</th><th>კატეგორია</th><th>მოქმედება</th></tr></thead><tbody><?php foreach ($tourismVisible as $item): ?><tr><td><input type="checkbox" class="tourism-admin-select tourism-select-place" name="selected_ids[]" value="<?= tourism_admin_escape($item['id']) ?>" form="tourism-bulk-form" aria-label="<?= tourism_admin_escape(($item['nameKa'] ?: $item['name']) . ' მონიშვნა') ?>"></td><td><img class="tourism-admin-table-thumb" src="<?= tourism_admin_escape($item['image'] ?? '') ?>" alt="" loading="lazy"></td><td><strong><?= tourism_admin_escape($item['nameKa'] ?: $item['name']) ?></strong><br><small><?= tourism_admin_escape($item['name']) ?></small></td><td><?= tourism_admin_escape($tourismCityNamesKa[$item['city'] ?? ''] ?? ($item['city'] ?? '')) ?><br><small><?= tourism_admin_escape($tourismRegionNames[tourism_place_region($item)] ?? '') ?></small></td><td><?= tourism_admin_escape($item['category'] ?? '') ?></td><td><div class="tourism-admin-actions"><a class="btn btn-secondary btn-sm" href="?tab=tourism&edit=<?= rawurlencode((string)$item['id']) ?>">რედაქტირება</a><form method="post" onsubmit="return confirm('ნამდვილად წავშალოთ ეს ტურისტული ადგილი?');"><input type="hidden" name="csrf_token" value="<?= tourism_admin_escape($_SESSION['csrf_token']) ?>"><input type="hidden" name="tourism_action" value="delete"><input type="hidden" name="id" value="<?= tourism_admin_escape($item['id']) ?>"><button type="submit" class="btn btn-secondary btn-sm">წაშლა</button></form></div></td></tr><?php endforeach; ?><?php if (!$tourismVisible): ?><tr><td colspan="6">ადგილი ვერ მოიძებნა.</td></tr><?php endif; ?></tbody></table></div>
  <div class="tourism-admin-pages"><?php if ($tourismPage > 1): ?><a class="btn btn-secondary" href="?<?= http_build_query(['tab'=>'tourism','q'=>$tourismSearch,'region'=>$tourismSelectedRegions,'category'=>$tourismCategory,'page'=>$tourismPage-1]) ?>">← წინა</a><?php endif; ?><span><?= $tourismPage ?> / <?= $tourismPageCount ?></span><?php if ($tourismPage < $tourismPageCount): ?><a class="btn btn-secondary" href="?<?= http_build_query(['tab'=>'tourism','q'=>$tourismSearch,'region'=>$tourismSelectedRegions,'category'=>$tourismCategory,'page'=>$tourismPage+1]) ?>">შემდეგი →</a><?php endif; ?></div>
  <?php endif; ?>
</div>
<script>
const tourismCityFilter = document.querySelector('.tourism-admin-city-filter');
if (tourismCityFilter) {
  const cityBoxes = [...tourismCityFilter.querySelectorAll('input[type="checkbox"]')];
  const citySummary = document.getElementById('tourism-city-summary');
  tourismCityFilter.addEventListener('change', () => {
    const selected = cityBoxes.filter(box => box.checked).length;
    citySummary.textContent = selected ? 'რეგიონები: ' + selected : 'ყველა რეგიონი';
  });
  document.getElementById('tourism-city-search').addEventListener('input', function () {
    const query = this.value.trim().toLocaleLowerCase();
    cityBoxes.forEach(box => { box.closest('label').hidden = !box.closest('label').textContent.toLocaleLowerCase().includes(query); });
  });
}
document.getElementById('tourism-add-photo')?.addEventListener('click', function () {
  const row = document.createElement('div'); row.className = 'tourism-admin-photo';
  row.innerHTML = '<span></span><input name="photo_url[]" type="url" placeholder="https://..." aria-label="ფოტოს ბმული" required><input name="photo_source[]" type="text" placeholder="წყარო" aria-label="ფოტოს წყარო"><button type="button" class="tourism-photo-cover">გარეკანად</button><button type="button" class="tourism-photo-remove">წაშლა</button>';
  document.getElementById('tourism-photo-list').appendChild(row);
});
document.getElementById('tourism-photo-list')?.addEventListener('click', function (event) {
  const row = event.target.closest('.tourism-admin-photo'); if (!row) return;
  if (event.target.classList.contains('tourism-photo-cover')) this.prepend(row);
  if (event.target.classList.contains('tourism-photo-remove')) row.remove();
});
const tourismBulkForm = document.getElementById('tourism-bulk-form');
if (tourismBulkForm) {
  const boxes = [...document.querySelectorAll('.tourism-select-place')];
  const all = document.getElementById('tourism-select-all');
  const button = document.getElementById('tourism-bulk-delete');
  const count = document.getElementById('tourism-selected-count');
  function updateSelection() {
    const selected = boxes.filter(box => box.checked).length;
    count.textContent = 'მონიშნულია: ' + selected;
    button.disabled = selected === 0;
    all.checked = boxes.length > 0 && selected === boxes.length;
    all.indeterminate = selected > 0 && selected < boxes.length;
  }
  all.addEventListener('change', () => { boxes.forEach(box => { box.checked = all.checked; }); updateSelection(); });
  boxes.forEach(box => box.addEventListener('change', updateSelection));
  tourismBulkForm.addEventListener('submit', event => {
    const selected = boxes.filter(box => box.checked).length;
    if (!selected || !confirm('ნამდვილად წავშალოთ მონიშნული ' + selected + ' ტურისტული ადგილი?')) event.preventDefault();
  });
}
</script>
<?php endif; ?>
