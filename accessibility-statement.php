<?php
$pageSlug = 'accessibility-statement';
$shellPart = 'start';
require __DIR__ . '/views/public/legal-shell.php';
$accessText = static fn($ka, $en) => $is_en ? $en : $ka;
?>
<section id="digital-access" class="accessibility-content-section" tabindex="-1" aria-labelledby="digital-access-title">
  <h2 id="digital-access-title"><?= $is_en ? 'Using the website and app' : 'საიტითა და აპლიკაციით სარგებლობა' ?></h2>
  <?php if ($is_en): ?>
    <p>We want as many people as possible to find venue information and plan their visit. We work to improve keyboard navigation, clear labels on buttons and forms, readable text and layouts that adapt to different screens.</p>
    <p>Some third-party map controls and venue photos may be difficult to use with assistive technology. If the map is difficult to navigate, try <a href="/en/business?topic=map-discovery">finding venues through search and filters</a>.</p>
  <?php else: ?>
    <p>გვინდა, რომ რაც შეიძლება მეტმა ადამიანმა შეძლოს ობიექტის შესახებ ინფორმაციის მოძიება და ვიზიტის დაგეგმვა. ვმუშაობთ კლავიატურით მართვაზე, ღილაკებისა და ფორმების გასაგებ წარწერებზე, წაკითხვად ტექსტსა და სხვადასხვა ეკრანზე მორგებულ განლაგებაზე.</p>
    <p>რუკის ზოგი გარე მართვის ელემენტი და ობიექტების ფოტოები შეიძლება დამხმარე ტექნოლოგიით რთულად გამოსაყენებელი იყოს. თუ რუკაზე გადაადგილება გიჭირთ, სცადეთ <a href="/business?topic=map-discovery">ობიექტების მოძებნა ძიებითა და ფილტრებით</a>.</p>
  <?php endif; ?>
  <div class="access-work-grid">
    <?php foreach ([
      ['მოძებნე ადგილი', 'Find a place', 'ძიებაში ჩაწერე სახელი ან მისამართი და აირჩიე სასურველი ქალაქი ან კატეგორია.', 'Search by name or address and select a city or category.', 'business-app-explore.webp', 560, 1028, 'აღმოაჩინე ეკრანი', 'Explore screen'],
      ['მოირგე ფილტრები', 'Choose your filters', 'მონიშნე შენთვის საჭირო პირობები, მაგალითად შესასვლელი ან ადაპტირებული საპირფარეშო.', 'Select the features that matter to you, such as entrance access or an accessible toilet.', 'business-app-filters.webp', 560, 1084, 'ძიების ფილტრები', 'Search filters'],
      ['გადაამოწმე დეტალები', 'Check the details', 'გახსენი ობიექტის გვერდი და შეადარე აღწერა, ფოტოები და სამუშაო საათები.', 'Open the venue page to check its description, photos and opening hours.', 'business-venue-app.webp', 620, 1306, 'ობიექტის დეტალების ეკრანი', 'Venue details screen'],
    ] as [$ka, $en, $copyKa, $copyEn, $image, $width, $height, $altKa, $altEn]): ?>
      <article class="access-work-card">
        <h3><?= $accessText($ka, $en) ?></h3>
        <img src="/images/<?= $image ?>" width="<?= $width ?>" height="<?= $height ?>" alt="<?= $accessText($altKa, $altEn) ?>" loading="lazy" decoding="async">
        <p><?= $accessText($copyKa, $copyEn) ?></p>
      </article>
    <?php endforeach; ?>
  </div>
</section>
<section id="venue-access" class="accessibility-content-section" tabindex="-1" aria-labelledby="venue-access-title">
  <h2 id="venue-access-title"><?= $is_en ? 'Accessibility information about venues' : 'ობიექტების ხელმისაწვდომობის ინფორმაცია' ?></h2>
  <?php if ($is_en): ?>
    <p>On a venue page, check the details and photos of the entrance, indoor space, toilet and parking where available. Listings may include venue submissions, community contributions and information from public sources.</p>
    <p>Details may be incomplete or change over time. We mark independently reviewed information separately. If a feature is essential for your visit, check with the venue before you travel.</p>
    <p><a href="/en/business?topic=accessibility-review">How independent accessibility reviews work</a></p>
  <?php else: ?>
    <p>ობიექტის გვერდზე, ინფორმაციის არსებობის შემთხვევაში, ნახავთ შესასვლელის, შიდა სივრცის, საპირფარეშოსა და პარკირების აღწერასა და ფოტოებს. მონაცემები შეიძლება მოგვაწოდოს ბიზნესმა ან მომხმარებელმა, ასევე შეიძლება საჯარო წყაროდან იყოს მიღებული.</p>
    <p>ინფორმაცია ზოგჯერ არასრულია ან დროთა განმავლობაში იცვლება. დამოუკიდებლად შემოწმებული მონაცემები ცალკე აღინიშნება. თუ რომელიმე პირობა ვიზიტისთვის აუცილებელია, გამგზავრებამდე ობიექტთან გადაამოწმეთ.</p>
    <p><a href="/business?topic=accessibility-review">როგორ მოწმდება ობიექტის ხელმისაწვდომობა</a></p>
  <?php endif; ?>
  <h3><?= $accessText('რას მიაქციო ყურადღება ვიზიტამდე', 'What to check before visiting') ?></h3>
  <dl class="access-value-grid">
    <?php foreach ([
      ['შესასვლელი და გასასვლელი', 'Entrance and exit', 'მოძებნე საფეხურის, პანდუსისა და ალტერნატიული შესასვლელის შესახებ ინფორმაცია.', 'Look for details about steps, ramps and alternative entrances.'],
      ['შიდა სივრცე', 'Indoor space', 'ფოტოებზე დააკვირდი გასასვლელების სიგანესა და ავეჯის განლაგებას.', 'Use photos to check passage widths and furniture layout.'],
      ['საპირფარეშო', 'Toilet', 'შეამოწმე, მითითებულია თუ არა ადაპტირებული საპირფარეშო და როგორ მიდიხარ იქამდე.', 'Check whether an accessible toilet is listed and how to reach it.'],
      ['პარკირება', 'Parking', 'ნახე, არის თუ არა ადაპტირებული პარკირების ადგილი და რა გზაა იქიდან შესასვლელამდე.', 'Check for accessible parking and the route from there to the entrance.'],
      ['განათება და ხმაური', 'Lighting and noise', 'თუ აღწერა ან ფოტოები საკმარისი არ არის, ობიექტს ჰკითხე, როდის არის სივრცე შედარებით მშვიდი.', 'If the description and photos leave questions, ask the venue when it tends to be quieter.'],
      ['მეგზურის მხარდაჭერა', 'Companion support', 'თუ ვიზიტისთვის დახმარება გჭირდება, ობიექტის გვერდიდან შეგიძლია მეგზური მოითხოვო.', 'If you need support for your visit, you can request a companion from the venue page.'],
    ] as [$ka, $en, $copyKa, $copyEn]): ?>
      <div><dt><?= $accessText($ka, $en) ?></dt><dd><?= $accessText($copyKa, $copyEn) ?></dd></div>
    <?php endforeach; ?>
  </dl>
</section>
<section id="report-barrier" class="accessibility-content-section access-report" tabindex="-1" aria-labelledby="report-barrier-title">
  <h2 id="report-barrier-title"><?= $is_en ? 'Tell us about a barrier' : 'შეგვატყობინეთ ბარიერის შესახებ' ?></h2>
  <div class="access-report-copy">
  <?php if ($is_en): ?>
    <p>If a page, form, map control or companion request is difficult to use, email <a href="mailto:info@inclusivehub.ge">info@inclusivehub.ge</a>. Please include:</p>
    <ul><li>The page link or the name of the app screen.</li><li>What you were trying to do and where you got stuck.</li><li>Your device, browser or assistive technology, if you are comfortable sharing it.</li></ul>
    <p>We will look into the issue and, where possible, help you reach the information another way.</p>
  <?php else: ?>
    <p>თუ გვერდის, ფორმის, რუკის ან მეგზურის მოთხოვნის გამოყენება გიჭირთ, მოგვწერეთ <a href="mailto:info@inclusivehub.ge">info@inclusivehub.ge</a>. წერილში მიუთითეთ:</p>
    <ul><li>გვერდის ბმული ან აპის ეკრანის სახელი.</li><li>რის გაკეთებას ცდილობდით და რა გაგიჭირდათ.</li><li>სურვილის შემთხვევაში — მოწყობილობა, ბრაუზერი ან დამხმარე ტექნოლოგია.</li></ul>
    <p>საკითხს შევისწავლით და, შეძლებისდაგვარად, ინფორმაციის მიღების სხვა გზას შემოგთავაზებთ.</p>
  <?php endif; ?>
  </div>
</section>
<?php $shellPart = 'end'; require __DIR__ . '/views/public/legal-shell.php'; ?>
