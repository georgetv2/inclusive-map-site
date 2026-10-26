<?php if ($active_tab === 'site_controls'): ?>
<div class="card">
 <div class="card-header"><h2 class="card-title">საიტის ფუნქციები და ძებნაში გამოჩენა</h2></div>
 <form method="POST">
  <h3 style="margin:10px 0 16px;color:var(--primary);">საიტზე ხელმისაწვდომი ფუნქციები</h3>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-bottom:28px;">
  <?php $featureLabels=['add_place'=>'ობიექტის დამატება','companion'=>'მეგზურის მოთხოვნა','scanner'=>'ფოტოს ამოცნობა','assistant'=>'AI ასისტენტი','navigator'=>'მარშრუტის დაგეგმვა','messages'=>'შეტყობინებები','hub_services'=>'ორგანიზაციის სერვისები','projects'=>'პროექტები','onboarding'=>'გზამკვლევი','pin_hints'=>'პინების მინიშნებები' ]; foreach($featureLabels as$key=>$label): ?>
   <label class="checkbox-group" style="padding:14px;border:1px solid var(--border);border-radius:10px;"><input type="checkbox" name="feature_<?= htmlspecialchars($key) ?>" <?= ($site_config['features'][$key] ?? true)?'checked':'' ?>> <?= htmlspecialchars($label) ?></label>
  <?php endforeach; ?>
  </div>
  <p>პროექტების გამორთვა მალავს პროექტების ფუნქციას მთელ საიტზე და ბლოკავს პროექტების გვერდებსა და მოქმედებებს. შენახული პროექტები არ იშლება.</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:24px;">
  <?php foreach(['ge'=>'ქართული ვერსია','en'=>'ინგლისური ვერსია'] as$lang=>$label): $seo=$site_config['seo'][$lang]??[]; ?>
   <div><h3 style="margin-bottom:14px;color:var(--primary);"><?= htmlspecialchars($label) ?></h3>
    <div class="form-group-full" style="margin-bottom:12px;"><label>სათაური საძიებო სისტემაში</label><input name="seo_<?= $lang ?>_title" value="<?= htmlspecialchars($seo['title']??'') ?>" required></div>
    <div class="form-group-full" style="margin-bottom:12px;"><label>მოკლე აღწერა საძიებო სისტემაში</label><textarea name="seo_<?= $lang ?>_description" rows="4" required><?= htmlspecialchars($seo['description']??'') ?></textarea></div>
    <div class="form-group-full" style="margin-bottom:12px;"><label>საძიებო სიტყვები</label><textarea name="seo_<?= $lang ?>_keywords" rows="3"><?= htmlspecialchars($seo['keywords']??'') ?></textarea></div>
    <div class="form-group-full" style="margin-bottom:12px;"><label>სათაური ბმულის გაზიარებისას</label><input name="seo_<?= $lang ?>_og_title" value="<?= htmlspecialchars($seo['og_title']??'') ?>" required></div>
    <div class="form-group-full"><label>აღწერა ბმულის გაზიარებისას</label><textarea name="seo_<?= $lang ?>_og_description" rows="3" required><?= htmlspecialchars($seo['og_description']??'') ?></textarea></div>
   </div>
  <?php endforeach; ?>
  </div>
  <div style="margin-top:28px;border-top:1px solid var(--border);padding-top:20px;text-align:right;"><button class="btn btn-primary" name="save_site_controls">ცვლილებების შენახვა</button></div>
 </form>
</div>
<?php endif; ?>
