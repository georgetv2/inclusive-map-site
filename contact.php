<?php
$pageSlug='contact'; $shellPart='start'; require __DIR__.'/views/public/legal-shell.php';
$contact=$siteSettings['contact']??[];
$email=(string)($contact['email']??'info@inclusivehub.ge');
$phone=(string)($contact['phone_display']??'+995 591 49 99 66');
$phoneHref=(string)($contact['phone_href']??'+995591499966');
?>
<h2><?php echo $is_en?'Get in touch':'დაგვიკავშირდით'; ?></h2>
<p><?php echo $is_en?'Questions about the map, accessibility or cooperation? Write to us or call.':'გაქვთ კითხვა რუკის, ხელმისაწვდომობის ან თანამშრომლობის შესახებ? მოგვწერეთ ან დაგვირეკეთ.'; ?></p>
<div class="legal-contact-list">
  <a href="mailto:pin@inclusivemap.app"><strong><?php echo $is_en?'Map listings':'რუკაზე ობიექტების განთავსება'; ?></strong><span>pin@inclusivemap.app</span></a>
  <a href="mailto:<?php echo $esc($email); ?>"><strong><?php echo $is_en?'Email':'ელფოსტა'; ?></strong><span><?php echo $esc($email); ?></span></a>
  <a href="tel:<?php echo $esc($phoneHref); ?>"><strong><?php echo $is_en?'Phone':'ტელეფონი'; ?></strong><span><?php echo $esc($phone); ?></span></a>
</div>
<?php $shellPart='end'; require __DIR__.'/views/public/legal-shell.php'; ?>
