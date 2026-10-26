<?php if ($active_tab === 'legal'): ?>
<div class="card"><div class="card-header"><h2 class="card-title">Legal Pages / იურიდიული გვერდები</h2></div>
<form method="POST"><p style="color:var(--text-muted);margin-bottom:20px;">Available placeholders: <code>{{contact_email}}</code>, <code>{{contact_phone}}</code>, <code>{{contact_phone_href}}</code>, <code>{{organization_id}}</code>, <code>{{organization_name}}</code>, <code>{{address}}</code>, <code>{{website}}</code></p>
<?php foreach(['privacy'=>['Privacy Policy','კონფიდენციალურობის პოლიტიკა'],'terms'=>['Terms of Service','მომსახურების პირობები']] as$key=>$titles): ?>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:24px;margin-bottom:28px;">
 <div><h3 style="margin-bottom:10px;color:var(--primary);"><?= htmlspecialchars($titles[1]) ?> (GE)</h3><textarea class="wysiwyg-editor" name="legal_<?= $key ?>_ge"><?= htmlspecialchars($site_config['legal'][$key]['ge']??'') ?></textarea></div>
 <div><h3 style="margin-bottom:10px;color:var(--primary);"><?= htmlspecialchars($titles[0]) ?> (EN)</h3><textarea class="wysiwyg-editor" name="legal_<?= $key ?>_en"><?= htmlspecialchars($site_config['legal'][$key]['en']??'') ?></textarea></div>
</div><?php endforeach; ?>
<div style="border-top:1px solid var(--border);padding-top:20px;text-align:right;"><button class="btn btn-primary" name="save_legal_content">Save legal pages</button></div></form></div>
<?php endif; ?>
