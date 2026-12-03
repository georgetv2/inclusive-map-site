<section class="bt-section" id="guides" aria-labelledby="business-guides-title">
  <h2 id="business-guides-title"><?= biz_text('გზამკვლევები ბიზნესისთვის', 'Guides for businesses') ?></h2>
  <div class="biz-guide-links">
    <?php foreach ([
      ['business-discovery', 'ნახეთ ფილტრები, რომლითაც სტუმრები ადგილებს არჩევენ.', 'See the filters visitors use to choose a venue.'],
      ['business-review', 'მოამზადეთ დეტალები და ფოტოები დამოუკიდებელი შემოწმებისთვის.', 'Prepare details and photos for an independent review.'],
      ['business-tourism', 'გაიარეთ სტუმრის გზა ძიებიდან ადგილზე მომსახურებამდე.', 'Follow the visitor journey from search to arrival.'],
    ] as [$slug, $copyKa, $copyEn]): ?>
      <a href="<?= $siteInfoUrl($slug) ?>">
        <h3><?= biz_text(...$siteInfoPages[$slug]) ?></h3>
        <p><?= biz_text($copyKa, $copyEn) ?></p>
        <span aria-hidden="true">↗</span>
      </a>
    <?php endforeach; ?>
  </div>
</section>
