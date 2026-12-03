<?php
$guide = $businessGuide;

?>
<article class="bt-page biz-feature-guide">
  <header class="bt-hero">
    <div class="bt-hero-copy">
      <h1><?= biz_text(...$guide['title']) ?></h1>
      <p><?= biz_text(...$guide['description']) ?></p>
      <div class="bt-hero-actions"><a class="biz-button" href="<?= ($guide['actionPath'] ?? '') === '/' ? ($is_en ? '/en/' : '/') : $businessFormUrl . ($businessTopic === 'accessibility-review' ? '&amp;kind=review' : '') ?>"><?= biz_text(...$guide['action']) ?></a></div>
    </div>
    <figure class="bt-listing-preview">
      <img src="/images/<?= $guide['image'] ?>" width="<?= $guide['width'] ?>" height="<?= $guide['height'] ?>" decoding="async" alt="<?= biz_text(...$guide['alt']) ?>">
      <figcaption><?= biz_text(...$guide['caption']) ?></figcaption>
    </figure>
  </header>
  <section class="bt-section biz-guide-steps" aria-label="<?= biz_text('პრაქტიკული ნაბიჯები', 'Practical steps') ?>">
    <?php foreach ($guide['steps'] as [$heading, $copy]): ?>
      <section><h2><?= biz_text(...$heading) ?></h2><p><?= biz_text(...$copy) ?></p></section>
    <?php endforeach; ?>
  </section>
  <?php if ($businessTopic === 'map-discovery'): ?>
<?php $sectionGuide = $businessGuides['how-it-works']; ?>
  <section class="bt-section bt-practice" id="plan-your-visit" aria-labelledby="plan-your-visit-title">
    <div class="bt-practice-copy">
      <h2 id="plan-your-visit-title"><?= biz_text(...$sectionGuide['title']) ?></h2>
      <p><?= biz_text(...$sectionGuide['description']) ?></p>
      <ol>
        <?php foreach ($sectionGuide['steps'] as [$heading, $copy]): ?>
          <li><strong><?= biz_text(...$heading) ?></strong> <?= biz_text(...$copy) ?></li>
        <?php endforeach; ?>
      </ol>
      <div class="bt-bottom-actions">
        <a class="biz-button-quiet" href="<?= $is_en ? '/en' : '' ?>/"><?= biz_text(...$sectionGuide['action']) ?></a>
      </div>
    </div>
    <figure class="bt-listing-preview">
      <img src="/images/<?= $sectionGuide['image'] ?>" width="<?= $sectionGuide['width'] ?>" height="<?= $sectionGuide['height'] ?>" loading="lazy" decoding="async" alt="<?= biz_text(...$sectionGuide['alt']) ?>">
      <figcaption><?= biz_text(...$sectionGuide['caption']) ?></figcaption>
    </figure>
  </section>
  <?php endif; ?>
  <section class="bt-section biz-guide-next">
    <h2><?= biz_text('სასარგებლო გზამკვლევები', 'Related guides') ?></h2>
    <a href="<?= $siteInfoUrl('business') . '#venue-listing' ?>"><?= biz_text('ობიექტის დამატება ან განახლება', 'Add or update a venue') ?> <span aria-hidden="true">↗</span></a>
    <a href="<?= $siteInfoUrl('business-tourism') ?>"><?= biz_text('ინკლუზიური ტურიზმი', 'Inclusive tourism') ?> <span aria-hidden="true">↗</span></a>
  </section>
</article>
