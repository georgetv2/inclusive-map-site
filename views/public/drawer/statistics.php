<div class="<?= !empty($statisticsStandalone)?'statistics-content active':'drawer-view' ?>" id="drawer-view-statistics">
  <div class="drawer-view-scroll cs-monitor" id="cs-monitor" aria-label="<?= $is_en ? 'City accessibility monitor' : 'ქალაქების ხელმისაწვდომობის მონიტორი' ?>">
    <div class="cs-hero">
      <div class="cs-hero-copy"><span class="cs-eyebrow"><?= $is_en ? 'Inclusive Map · Public data' : 'Inclusive Map · საჯარო მონაცემები' ?></span>
        <h<?= !empty($statisticsStandalone)?'1':'2' ?>><?= $is_en ? 'A clearer picture of access.' : 'ხელმისაწვდომობა რიცხვებში.' ?></h<?= !empty($statisticsStandalone)?'1':'2' ?>>
        <p><?= $is_en ? 'Compare the accessibility information recorded for places in Georgia. See what is known and what still needs checking.' : 'შეადარე საქართველოს ქალაქებში აღრიცხული ობიექტების ადაპტაციის მონაცემები — რა ვიცით და რა არის ჯერ დასაზუსტებელი.' ?></p>
      </div>
      <video class="cs-animation" muted loop playsinline preload="none" aria-hidden="true" data-src="/assets/animations/statistics-diversity-20261023.mp4"></video>
    </div>
    <div class="cs-actions"><span id="cs-updated" role="status"></span><div><button type="button" id="cs-share"><?= $is_en ? 'Copy link' : 'ბმულის კოპირება' ?></button><button type="button" id="cs-refresh"><?= $is_en ? 'Refresh' : 'განახლება' ?></button></div></div>
    <div class="cs-error" id="cs-error" role="alert" hidden></div>
    <div class="cs-filters">
      <label><?= $is_en ? 'Region' : 'რეგიონი' ?><select id="cs-region"></select></label>
      <label><?= $is_en ? 'City / settlement' : 'ქალაქი / დასახლება' ?><select id="cs-city"></select></label>
      <label><?= $is_en ? 'Category' : 'კატეგორია' ?><select id="cs-category"></select></label>
    </div>
    <div class="cs-summary" id="cs-summary" aria-live="polite"></div>
    <p class="cs-caption" id="cs-location-note" hidden></p>
    <section class="cs-section" aria-labelledby="cs-access-title"><div class="cs-section-head"><h3 id="cs-access-title"><?= $is_en ? 'Recorded access features' : 'ადაპტაციის ჩანაწერები' ?></h3><span id="cs-scope"></span></div><div id="cs-features" class="cs-features"></div></section>
    <section class="cs-section" aria-labelledby="cs-city-title"><div class="cs-section-head"><h3 id="cs-city-title"><?= $is_en ? 'Compare cities' : 'შეადარე ქალაქები' ?></h3><button type="button" id="cs-export" disabled><?= $is_en ? 'Download CSV' : 'CSV ჩამოტვირთვა' ?></button></div>
      <label class="cs-metric-label"><?= $is_en ? 'Compare by' : 'შედარების პირობა' ?><select id="cs-metric"></select></label>
      <p class="cs-caption"><?= $is_en ? 'Ordered by recorded place count. Percentages describe the catalogue, not the whole city.' : 'დალაგებულია აღრიცხული ობიექტების რაოდენობით. პროცენტები აღწერს კატალოგს და არა მთელ ქალაქს.' ?></p>
      <div id="cs-city-list"></div>
    </section>
    <section class="cs-context" id="cs-context"></section>
    <details class="cs-method"><summary><?= $is_en ? 'How to read these figures' : 'როგორ ითვლება ეს მონაცემები' ?></summary><div id="cs-method-copy"></div></details>
    <p class="cs-footer"><?= $is_en ? 'Source: Inclusive Map catalogue · No personal data is published.' : 'წყარო: Inclusive Map-ის კატალოგი · პირადი მონაცემები არ ქვეყნდება.' ?></p>
  </div>
</div>
