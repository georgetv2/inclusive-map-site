<div class="bt-page">
  <section class="bt-section bt-journey" id="venue-listing" aria-labelledby="listing-steps">
    <h2 id="listing-steps"><?php echo biz_text('როგორ დავამატოთ ობიექტი რუკაზე?', 'How do I list a venue on the map?'); ?></h2>
    <ol class="bt-journey-grid bt-listing-steps">
      <li>
        <h3><?php echo biz_text('მოძებნეთ თქვენი ობიექტი', 'Find your venue'); ?></h3>
        <p><?php echo biz_text('თუ ობიექტი უკვე რუკაზეა, ფორმაში აირჩიეთ რედაქტირება. თუ ჯერ ვერ პოულობთ, აირჩიეთ დამატება.', 'If your venue is already on the map, choose to edit it in the form. If you cannot find it, choose to add it.'); ?></p>
      </li>
      <li>
        <h3><?php echo biz_text('მოგვაწოდეთ ზუსტი ინფორმაცია', 'Share specific details'); ?></h3>
        <p><?php echo biz_text('მიუთითეთ დასახელება, მისამართი და საკონტაქტო ინფორმაცია. აღწერეთ შესასვლელი, საპირფარეშო და პარკირება. თუ გაქვთ, დაურთეთ ფოტოები.', 'Provide the name, address and contact details. Describe the entrance, toilet and parking, and attach photos if available.'); ?></p>
      </li>
      <li>
        <h3><?php echo biz_text('დაელოდეთ განაცხადის განხილვას', 'Wait for your request to be reviewed'); ?></h3>
        <p><?php echo biz_text('გუნდი ინფორმაციას გამოქვეყნებამდე შეამოწმებს. ხელმისაწვდომობის დამოუკიდებელი შემოწმებისთვის ფორმაში აირჩიეთ ვერიფიკაცია.', 'Our team reviews the details before publication. To request an independent accessibility review, choose verification in the form.'); ?></p>
      </li>
    </ol>
  </section>

  <section class="bt-section bt-practice" aria-labelledby="listing-example">
    <div class="bt-practice-copy">
      <h2 id="listing-example"><?php echo biz_text('რას ნახავს სტუმარი აპში?', 'What will visitors see in the app?'); ?></h2>
      <p><?php echo biz_text('ობიექტის გვერდზე სტუმარს შეუძლია ნახოს ფოტოები, მისამართი და ხელმისაწვდომობის მოკლე აღწერა. ცალკე განყოფილებებში მოცემულია დეტალები, რომლითაც ვიზიტს დაგეგმავს.', 'On the venue page, visitors can see photos, the address and an accessibility summary. Separate sections provide details they can use to plan a visit.'); ?></p>
      <ul>
        <li><?php echo biz_text('შესასვლელი და გასასვლელი', 'Entrance and exit'); ?></li>
        <li><?php echo biz_text('საპირფარეშო', 'Toilet'); ?></li>
        <li><?php echo biz_text('პარკირება', 'Parking'); ?></li>
      </ul>
      <div class="bt-bottom-actions"><a class="biz-button-quiet" href="<?= $is_en ? '/en/' : '/' ?>"><?php echo biz_text('რუკის გახსნა', 'Open the map'); ?></a></div>
    </div>
    <figure class="bt-listing-preview">
      <img src="/images/business-venue-app.webp" width="620" height="1306" loading="lazy" decoding="async" alt="<?php echo biz_text('ვენდისის ობიექტის გვერდი Inclusive Map-ის Android აპში. ჩანს ფოტო, მისამართი და ხელმისაწვდომობის აღწერა.', 'Wendy’s venue page in the Inclusive Map Android app, showing its photo, address and accessibility information.'); ?>">
      <figcaption><?php echo biz_text('რეალური ეკრანი Inclusive Map-ის Android აპიდან.', 'Actual screenshot from the Inclusive Map Android app.'); ?></figcaption>
    </figure>
  </section>
<?php $sectionGuide = $businessGuides['add-information']; ?>
  <section class="bt-section bt-practice" id="add-information" aria-labelledby="add-information-title">
    <div class="bt-practice-copy">
      <h2 id="add-information-title"><?= biz_text(...$sectionGuide['title']) ?></h2>
      <p><?= biz_text(...$sectionGuide['description']) ?></p>
      <ol>
        <?php foreach ($sectionGuide['steps'] as [$heading, $copy]): ?>
          <li><strong><?= biz_text(...$heading) ?></strong> <?= biz_text(...$copy) ?></li>
        <?php endforeach; ?>
      </ol>
      <div class="bt-bottom-actions">
        <a class="biz-button-quiet" href="<?= $businessFormUrl ?>&amp;kind=edit"><?= biz_text(...$sectionGuide['action']) ?></a>
      </div>
    </div>
    <figure class="bt-listing-preview">
      <img src="/images/<?= $sectionGuide['image'] ?>" width="<?= $sectionGuide['width'] ?>" height="<?= $sectionGuide['height'] ?>" loading="lazy" decoding="async" alt="<?= biz_text(...$sectionGuide['alt']) ?>">
      <figcaption><?= biz_text(...$sectionGuide['caption']) ?></figcaption>
    </figure>
  </section>
</div>
