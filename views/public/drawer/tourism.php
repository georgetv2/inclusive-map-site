<div class="drawer-view<?php if (!empty($isTourismRoute)) echo ' active'; ?>" id="drawer-view-tourism">
  <div class="tm-integrated-intro">
    <span><?php echo $is_en ? 'EXPLORE GEORGIA' : 'აღმოაჩინე საქართველო'; ?></span>
    <h2><?php echo $is_en ? 'Places worth discovering.' : 'ადგილები, რომლებიც ღირს ნახვად.'; ?></h2>
    <p><?php echo $is_en ? 'Choose your places, plan your route and request a local companion.' : 'აირჩიე ადგილები, დაგეგმე გზა და მოითხოვე ადგილობრივი მეგზური.'; ?></p>
    <div class="tm-adaptation-info">
      <strong><?php echo $is_en ? 'Inclusive tourism' : 'ინკლუზიური ტურიზმი'; ?></strong>
      <p><?php echo $is_en ? 'Discover tourist destinations, explore their accessibility details and choose places that suit your needs. Plan your trip and request a local companion’s help when needed.' : 'აღმოაჩინე ტურისტული ადგილები, გაეცანი მათი ადაპტაციის დეტალებს და შეარჩიე შენს საჭიროებებზე მორგებული სივრცეები. დაგეგმე მოგზაურობა და საჭიროების შემთხვევაში მოითხოვე ადგილობრივი მეგზურის დახმარება.'; ?></p>
    </div>
  </div>
  <div class="tm-integrated-controls">
    <label for="tm-search"><?php echo $is_en ? 'Find a place' : 'მოძებნე ადგილი'; ?></label>
    <input id="tm-search" type="search" placeholder="<?php echo $is_en ? 'Place, city or region' : 'ადგილი, ქალაქი ან რეგიონი'; ?>" autocomplete="off">
    <label for="tm-region"><?php echo $is_en ? 'Region' : 'რეგიონი'; ?></label>
    <select id="tm-region"><option value=""><?php echo $is_en ? 'All regions' : 'ყველა რეგიონი'; ?></option></select>
    <div class="tm-category-carousel">
      <button type="button" class="tm-category-arrow" data-category-direction="-1" aria-label="<?php echo $is_en ? 'Previous interests' : 'წინა ინტერესები'; ?>">‹</button>
      <div id="tm-categories" class="tm-integrated-categories" role="group" aria-label="<?php echo $is_en ? 'Choose a theme' : 'თემის არჩევა'; ?>"></div>
      <button type="button" class="tm-category-arrow" data-category-direction="1" aria-label="<?php echo $is_en ? 'Next interests' : 'შემდეგი ინტერესები'; ?>">›</button>
    </div>
  </div>
  <div class="tm-integrated-results-head"><strong><?php echo $is_en ? 'Tourist places' : 'ტურისტული ადგილები'; ?></strong><span id="tm-count" aria-live="polite"></span></div>
  <div id="tm-results" class="tm-integrated-results" aria-live="polite"></div>
  <article id="tm-detail" class="tm-integrated-detail" hidden></article>
  <span id="tm-total" hidden>0</span>
</div>
