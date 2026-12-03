<?php
$mapPath = $is_en ? '/en/' : '/';
$tourismPath = $is_en ? '/en/tourism' : '/tourism';
$contactPath = $is_en ? '/en/contact' : '/contact';
$photos = [
  'meal' => ['სუფრა მეგობრებთან', 'Friends sharing a meal'],
  'coffee' => ['კაფის ტერასა', 'Café terrace'],
  'cups' => ['ყავა მაგიდაზე', 'Coffee on a table'],
  'meeting' => ['ბისტროს შესასვლელი', 'Entrance to a bistro'],
];
$showPhoto = static function ($key) use ($photos) { ?>
  <img src="/images/business-story-<?= $key ?>.webp" alt="<?= biz_text(...$photos[$key]) ?>" loading="lazy" decoding="async">
<?php }; ?>
<section class="bt-section biz-app-story" aria-labelledby="biz-app-story-title">
  <header>
    <h2 id="biz-app-story-title"><?= biz_text('ვიზიტი იწყება ადგილის არჩევით', 'A visit begins with choosing a place') ?></h2>
    <a class="biz-button" href="#app-steps"><?= biz_text('ნახე როგორ მუშაობს აპი', 'See how the app works') ?> <span aria-hidden="true">↓</span></a>
  </header>
  <div class="biz-story-stage">
    <article class="biz-story-card biz-story-meal">
      <?php $showPhoto('meal'); ?>
      <div><h3><?= biz_text('ვახშამი საყვარელ ადამიანებთან', 'Dinner with your favourite people') ?></h3>
      <p><?= biz_text('გასვლამდე ნახე შესასვლელისა და საპირფარეშოს პირობები.', 'Check the entrance and restroom before you go.') ?></p></div>
    </article>
    <div class="biz-story-note biz-story-occasion">
      <h3><?= biz_text('განსაკუთრებული დღეები', 'Special occasions') ?></h3>
      <p><?= biz_text('დაგეგმე შეხვედრა შენზე მორგებულ გარემოში.', 'Plan a gathering somewhere that suits your needs.') ?></p>
    </div>
    <figure class="biz-story-phone"><img src="/images/business-app-explore.webp" width="560" height="1028" alt="<?= biz_text('აღმოაჩინე ეკრანი Inclusive Map-ის Android აპში', 'Explore screen in the Inclusive Map Android app') ?>" loading="lazy" decoding="async"></figure>
    <div class="biz-story-note biz-story-new">
      <h3><?= biz_text('სცადე ახალი ადგილი', 'Try somewhere new') ?></h3>
      <p><?= biz_text('შეარჩიე კაფე ან რესტორანი და ნახე ფოტოები წინასწარ.', 'Choose a café or restaurant and see photos ahead of time.') ?></p>
    </div>
    <article class="biz-story-card biz-story-meeting">
      <?php $showPhoto('meeting'); ?>
      <div><h3><?= biz_text('შეხვედრა მეგობრებთან', 'Meet up with friends') ?></h3>
      <p><?= biz_text('გადაამოწმე სამუშაო საათები და ნახე როგორ მიხვიდე.', 'Check opening hours and see how to get there.') ?></p></div>
    </article>
  </div>
  <div class="biz-story-mosaic">
    <figure class="biz-mosaic-meal"><?php $showPhoto('meal'); ?></figure>
    <figure class="biz-mosaic-coffee"><?php $showPhoto('coffee'); ?><figcaption><strong><?= biz_text('ყავის დრო', 'Time for coffee') ?></strong><br><?= biz_text('იპოვე კომფორტული ადგილი შეხვედრისთვის.', 'Find a comfortable place to meet.') ?></figcaption></figure>
    <figure class="biz-mosaic-cups"><?php $showPhoto('cups'); ?></figure>
    <div class="biz-mosaic-copy"><h3><?= biz_text('საყვარელ ადამიანებთან ერთად', 'Spend time together') ?></h3><p><?= biz_text('შეამოწმე შესასვლელი, საპირფარეშო და პარკირება.', 'Check the entrance, restroom and parking.') ?></p></div>
    <figure><?php $showPhoto('meeting'); ?></figure>
    <div class="biz-mosaic-copy"><h3><?= biz_text('მეგობრებთან შეხვედრა', 'Get together with friends') ?></h3><p><?= biz_text('ნახე სივრცის ფოტოები და აირჩიე სასურველი ადგილი.', 'See photos of the space and choose where to go.') ?></p></div>
  </div>
</section>

<section class="bt-section biz-app-steps" id="app-steps" aria-labelledby="biz-app-steps-title">
  <h2 id="biz-app-steps-title"><?= biz_text('როგორ მუშაობს Inclusive Map', 'How Inclusive Map works') ?></h2>
  <div class="biz-app-step-grid">
    <?php foreach ([
      ['იპოვე ადგილი და შეამოწმე პირობები', 'Find a place and check its features', 'business-app-filters.webp', 560, 1084, 'მოძებნე სახელით ან მისამართით და შედეგები შენთვის მნიშვნელოვანი პირობებით გაფილტრე.', 'Search by name or address and filter for the features that matter to you.'],
      ['გაეცანი ხელმისაწვდომობის დეტალებს', 'Explore accessibility details', 'business-venue-app.webp', 620, 1306, 'ნახე შესასვლელი, საპირფარეშო, პარკირება და ობიექტის ფოტოები.', 'See the entrance, restroom, parking and venue photos.'],
      ['გაუზიარე საზოგადოებას', 'Share with the community', 'business-venue-gallery.webp', 560, 650, 'დაამატე ხელმისაწვდომობის ფოტო ან გააზიარე ვიზიტის გამოცდილება.', 'Add an accessibility photo or share what your visit was like.'],
    ] as [$ka, $en, $image, $width, $height, $copyKa, $copyEn]): ?>
      <article><h3><?= biz_text($ka, $en) ?></h3><figure class="biz-story-phone"><img src="/images/<?= $image ?>" width="<?= $width ?>" height="<?= $height ?>" alt="<?= biz_text($ka, $en) ?>" loading="lazy" decoding="async"></figure><p><?= biz_text($copyKa, $copyEn) ?></p></article>
    <?php endforeach; ?>
  </div>
  <a class="biz-button" href="<?= $mapPath ?>"><?= biz_text('გახსენი რუკა', 'Open the map') ?> <span aria-hidden="true">↗</span></a>
</section>

<section class="bt-section biz-story-resources" aria-labelledby="biz-story-resources-title">
  <h2 id="biz-story-resources-title"><?= biz_text('რა დაგეხმარება ვიზიტის დაგეგმვაში', 'What helps you plan a visit') ?></h2>
  <div class="biz-story-resource-grid">
    <a href="<?= $siteInfoUrl('business-discovery') ?>"><?= biz_text('ადგილები და ფოტოები', 'Places and photos') ?> <span aria-hidden="true">↗</span></a>
    <a href="<?= $siteInfoUrl('faq') ?>"><?= biz_text('მეგზურის მხარდაჭერა', 'Companion support') ?> <span aria-hidden="true">↗</span></a>
    <a href="<?= $tourismPath ?>"><?= biz_text('ინკლუზიური ტურიზმი', 'Inclusive tourism') ?> <span aria-hidden="true">↗</span></a>
  </div>
  <ol class="biz-story-journey" aria-label="<?= biz_text('აპის გამოყენების ნაბიჯები', 'Steps for using the app') ?>">
    <li><?= biz_text('აირჩიე პირობები', 'Choose your filters') ?></li>
    <li><?= biz_text('იპოვე ადგილი', 'Find a place') ?></li>
    <li><?= biz_text('შეინახე რჩეულებში', 'Save to favourites') ?></li>
    <li><?= biz_text('გააზიარე გამოცდილება', 'Share your experience') ?></li>
  </ol>
</section>

<section class="bt-section biz-story-community" aria-labelledby="biz-story-community-title">
  <div>
    <h2 id="biz-story-community-title"><?= biz_text('შემოუერთდი ჩვენს საზოგადოებას', 'Join our community') ?></h2>
    <ul>
      <li><?= biz_text('გააზიარე შენი ცოდნა და გამოცდილება.', 'Share your knowledge and experience.') ?></li>
      <li><?= biz_text('დაეხმარე სხვებს მათთვის შესაფერისი ადგილების პოვნაში.', 'Help others find places that suit their needs.') ?></li>
      <li><?= biz_text('მიიღე მონაწილეობა გარემოს ხელმისაწვდომობის შესახებ ინფორმაციის განახლებაში.', 'Help keep accessibility information up to date.') ?></li>
    </ul>
    <a class="biz-button" href="<?= $contactPath ?>"><?= biz_text('დაგვიკავშირდი', 'Contact us') ?></a>
  </div>
  <figure><img src="/images/business-story-community.webp" width="840" height="630" alt="<?= biz_text('ადამიანები თბილისის საფეხმავლო სივრცეში', 'People on a pedestrian route in Tbilisi') ?>" loading="lazy" decoding="async"><figcaption><?= biz_text('ილუსტრაციული ფოტო', 'Illustrative image') ?></figcaption></figure>
</section>
