<!-- Map Pane -->
    <div class="map-container">
      <!-- Floating Google-Maps Style Filter Bar on Top of Map -->
      <div class="map-floating-filter-bar" id="map-floating-filter-bar">
        <label class="desktop-map-search" for="desktop-map-search-input">
          <span class="material-symbols-rounded" aria-hidden="true">search</span>
          <input id="desktop-map-search-input" type="search" placeholder="<?php echo $is_en ? 'Search accessible places' : 'მოძებნე შშმ პირთათვის ადაპტირებული ობიექტები'; ?>" aria-label="<?php echo $is_en ? 'Search accessible places' : 'მოძებნე შშმ პირთათვის ადაპტირებული ობიექტები'; ?>" oninput="syncDesktopMapSearch(this.value)">
        </label>
        <div class="desktop-city-filter">
          <button type="button" id="desktop-map-city-button" class="desktop-map-filter-tab desktop-map-city-button" aria-expanded="false" aria-controls="desktop-city-menu" onclick="toggleCityMenu('desktop')">
            <span class="material-symbols-rounded" aria-hidden="true">location_city</span>
            <span class="city-button-label"><?php echo $is_en ? 'City' : 'ქალაქი'; ?></span>
            <svg class="desktop-map-filter-chevron" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          <div id="desktop-city-menu" class="city-filter-menu" hidden>
            <div class="city-filter-heading"><?php echo $is_en ? 'Choose a city' : 'აირჩიე ქალაქი'; ?></div>
            <label class="city-filter-search"><span class="material-symbols-rounded" aria-hidden="true">search</span><input type="search" placeholder="<?php echo $is_en ? 'Search cities' : 'მოძებნე ქალაქი'; ?>" aria-label="<?php echo $is_en ? 'Search cities' : 'მოძებნე ქალაქი'; ?>" oninput="filterCityChoices(this)"></label>
            <div class="city-filter-options"></div>
            <div class="city-filter-empty" hidden><?php echo $is_en ? 'No cities found' : 'ქალაქი ვერ მოიძებნა'; ?></div>
          </div>
        </div>
        <button type="button" class="desktop-map-filter-tab desktop-map-location-tab" aria-label="<?php echo $is_en ? 'Near Me radius' : 'ჩემთან ახლოს რადიუსი'; ?>" title="<?php echo $is_en ? 'Near Me radius' : 'ჩემთან ახლოს რადიუსი'; ?>" aria-expanded="false" onclick="toggleDesktopMapLocationMenu()">
          <span class="material-symbols-rounded" aria-hidden="true">my_location</span>
          <svg class="desktop-map-filter-chevron" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
        </button>
        <div class="desktop-map-location-menu" id="desktop-map-location-menu">
          <div class="desktop-map-location-heading"><span><?php echo $is_en ? 'Near Me radius' : 'ჩემთან ახლოს რადიუსი'; ?></span><output id="desktop-map-radius-value">2 <?php echo $is_en ? 'km' : 'კმ'; ?></output></div>
          <input id="desktop-map-radius-slider" type="range" min="0.5" max="8" step="0.5" value="2" oninput="setDesktopMapRadius(this.value)" aria-label="<?php echo $is_en ? 'Near Me radius' : 'ჩემთან ახლოს რადიუსი'; ?>">
          <div class="desktop-map-location-scale"><span><?php echo $is_en ? '500 m' : '500 მ'; ?></span><span><?php echo $is_en ? '8 km' : '8 კმ'; ?></span></div>
          <button type="button" class="desktop-map-location-off" onclick="disableDesktopMapLocation()"><span class="material-symbols-rounded" aria-hidden="true">location_off</span><?php echo $is_en ? 'Turn off Near Me' : 'ჩემთან ახლოს გამორთვა'; ?></button>
        </div>
        <button type="button" class="desktop-map-filter-tab desktop-map-accessibility-tab" aria-label="<?php echo $is_en ? 'Accessibility filters' : 'ადაპტაციის ფილტრები'; ?>" title="<?php echo $is_en ? 'Accessibility filters' : 'ადაპტაციის ფილტრები'; ?>" aria-expanded="false" onclick="toggleDesktopMapFilterMenu('features')">
          <span class="desktop-map-accessibility-icons" aria-hidden="true"><span class="a11y-icon" data-a11y-icon="wheelchair" aria-hidden="true"></span><span class="material-symbols-rounded">wc</span><span class="material-symbols-rounded">local_parking</span></span>
          <svg class="desktop-map-filter-chevron" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
        </button>
        <button type="button" class="desktop-map-filter-tab desktop-map-category-tab" aria-label="<?php echo $is_en ? 'Venue categories' : 'ობიექტის კატეგორიები'; ?>" title="<?php echo $is_en ? 'Venue categories' : 'ობიექტის კატეგორიები'; ?>" aria-expanded="false" onclick="toggleDesktopMapFilterMenu('categories')">
          <span class="desktop-map-category-icons" aria-hidden="true"><span class="material-symbols-rounded">storefront</span><span class="material-symbols-rounded">local_cafe</span><span class="material-symbols-rounded">museum</span></span>
          <svg class="desktop-map-filter-chevron" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
        </button>

        <!-- Horizontal Draggable & Scrollable Chips Track -->
        <div class="map-filter-chips-track" id="map-filter-chips-track">
          <!-- Available Accessibility Adaptations (Material Symbols Rounded) -->
          <button type="button" class="map-filter-chip feature-chip" data-feature="wheelchair" onclick="toggleMapChipFeature('wheelchair')">
            <span class="map-chip-icon"><span class="a11y-icon" aria-hidden="true" data-a11y-icon="wheelchair"></span></span>
            <span class="map-chip-label"><?php echo $is_en ? 'Entrance and ramp' : 'შესასვლელი და პანდუსი'; ?></span>
            <span class="map-chip-close">✕</span>
          </button>
          <button type="button" class="map-filter-chip feature-chip" data-feature="interior" onclick="toggleMapChipFeature('interior')">
            <span class="map-chip-icon"><span class="material-symbols-rounded" aria-hidden="true" >chair</span></span>
            <span class="map-chip-label"><?php echo $is_en ? 'Indoor space' : 'შიდა სივრცე'; ?></span>
            <span class="map-chip-close">✕</span>
          </button>
          <button type="button" class="map-filter-chip feature-chip" data-feature="toilet" onclick="toggleMapChipFeature('toilet')">
            <span class="map-chip-icon"><span class="material-symbols-rounded" aria-hidden="true">wc</span></span>
            <span class="map-chip-label"><?php echo $is_en ? 'Restroom' : 'სველი წერტილი'; ?></span>
            <span class="map-chip-close">✕</span>
          </button>
          <button type="button" class="map-filter-chip feature-chip" data-feature="parking" onclick="toggleMapChipFeature('parking')">
            <span class="map-chip-icon"><span class="material-symbols-rounded" aria-hidden="true">local_parking</span></span>
            <span class="map-chip-label"><?php echo $is_en ? 'Parking' : 'პარკინგი'; ?></span>
            <span class="map-chip-close">✕</span>
          </button>
          <div class="map-chips-sub-divider"></div>

          <!-- Main Venue Categories (Material Symbols Rounded) -->
          <button type="button" class="map-filter-chip cat-chip" data-category="shop" onclick="toggleMapChipCategory('shop')">
            <span class="map-chip-icon"><span class="material-symbols-rounded" aria-hidden="true">storefront</span></span>
            <span class="map-chip-label"><?php echo $is_en ? 'Shops' : 'მაღაზიები'; ?></span>
            <span class="map-chip-close">✕</span>
          </button>
          <button type="button" class="map-filter-chip cat-chip" data-category="pharmacy" onclick="toggleMapChipCategory('pharmacy')">
            <span class="map-chip-icon"><span class="material-symbols-rounded" aria-hidden="true">medication</span></span>
            <span class="map-chip-label"><?php echo $is_en ? 'Pharmacies' : 'აფთიაქები'; ?></span>
            <span class="map-chip-close">✕</span>
          </button>
          <button type="button" class="map-filter-chip cat-chip" data-category="cafe" onclick="toggleMapChipCategory('cafe')">
            <span class="map-chip-icon"><span class="material-symbols-rounded" aria-hidden="true">local_cafe</span></span>
            <span class="map-chip-label"><?php echo $is_en ? 'Cafe / Bar' : 'კაფე / ბარი'; ?></span>
            <span class="map-chip-close">✕</span>
          </button>
          <button type="button" class="map-filter-chip cat-chip" data-category="clinic" onclick="toggleMapChipCategory('clinic')">
            <span class="map-chip-icon"><span class="material-symbols-rounded" aria-hidden="true">local_hospital</span></span>
            <span class="map-chip-label"><?php echo $is_en ? 'Clinics' : 'კლინიკები'; ?></span>
            <span class="map-chip-close">✕</span>
          </button>
          <button type="button" class="map-filter-chip cat-chip" data-category="bank" onclick="toggleMapChipCategory('bank')">
            <span class="map-chip-icon"><span class="material-symbols-rounded" aria-hidden="true">account_balance</span></span>
            <span class="map-chip-label"><?php echo $is_en ? 'Banks' : 'ბანკები'; ?></span>
            <span class="map-chip-close">✕</span>
          </button>
          <button type="button" class="map-filter-chip cat-chip" data-category="metro" onclick="toggleMapChipCategory('metro')">
            <span class="map-chip-icon"><span class="material-symbols-rounded" aria-hidden="true">directions_subway</span></span>
            <span class="map-chip-label"><?php echo $is_en ? 'Metro' : 'მეტრო'; ?></span>
            <span class="map-chip-close">✕</span>
          </button>
          <button type="button" class="map-filter-chip cat-chip" data-category="mall" onclick="toggleMapChipCategory('mall')">
            <span class="map-chip-icon"><span class="material-symbols-rounded" aria-hidden="true">local_mall</span></span>
            <span class="map-chip-label"><?php echo $is_en ? 'Shopping Malls' : 'სავაჭრო ცენტრები'; ?></span>
            <span class="map-chip-close">✕</span>
          </button>
          <button type="button" class="map-filter-chip cat-chip" data-category="hotel" onclick="toggleMapChipCategory('hotel')">
            <span class="map-chip-icon"><span class="material-symbols-rounded" aria-hidden="true">hotel</span></span>
            <span class="map-chip-label"><?php echo $is_en ? 'Hotels' : 'სასტუმროები'; ?></span>
            <span class="map-chip-close">✕</span>
          </button>
          <button type="button" class="map-filter-chip cat-chip" data-category="museum" onclick="toggleMapChipCategory('museum')">
            <span class="map-chip-icon"><span class="material-symbols-rounded" aria-hidden="true">museum</span></span>
            <span class="map-chip-label"><?php echo $is_en ? 'Museums' : 'მუზეუმები'; ?></span>
            <span class="map-chip-close">✕</span>
          </button>
          <button type="button" class="map-filter-chip cat-chip" data-category="park" onclick="toggleMapChipCategory('park')">
            <span class="map-chip-icon"><span class="material-symbols-rounded" aria-hidden="true">park</span></span>
            <span class="map-chip-label"><?php echo $is_en ? 'Parks / Gardens' : 'პარკები'; ?></span>
            <span class="map-chip-close">✕</span>
          </button>
          <button type="button" class="map-filter-chip cat-chip" data-category="library" onclick="toggleMapChipCategory('library')">
            <span class="map-chip-icon"><span class="material-symbols-rounded" aria-hidden="true">local_library</span></span>
            <span class="map-chip-label"><?php echo $is_en ? 'Libraries' : 'ბიბლიოთეკები'; ?></span>
            <span class="map-chip-close">✕</span>
          </button>
        </div>
      </div>

      <div id="map" role="region" aria-label="<?php echo $is_en ? 'Interactive Accessibility Map' : 'ინტერაქციული რუკა'; ?>" style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: var(--background);">
      </div>
    </div>
    
    <div class="apple-map-mode-pill-container" id="apple-map-mode-pill-container">
      <div class="apple-map-mode-pill">
        <div class="desktop-map-mode-tabs" role="tablist" aria-label="<?php echo $is_en ? 'Map Mode Switcher' : 'რუკის რეჟიმის გადამრთველი'; ?>">
        <button type="button" class="apple-map-mode-segment active" id="btn-mode-places" onclick="switchMapMode('places')" role="tab" aria-selected="true" title="<?php echo $is_en ? 'Standard Places Map' : 'ობიექტების რუკა'; ?>">
          <span class="material-symbols-rounded apple-mode-icon" aria-hidden="true">storefront</span>
          <span class="apple-map-mode-text" id="txt-mode-places"><?php echo $is_en ? 'Places' : 'ობიექტები'; ?></span>
        </button>
        <button type="button" class="apple-map-mode-segment" id="btn-mode-volunteer" onclick="switchMapMode('volunteer')" role="tab" aria-selected="false" title="<?php echo $is_en ? 'Switch to Volunteer Mode' : 'მოხალისის რეჟიმზე გადართვა'; ?>">
          <span class="material-symbols-rounded apple-mode-icon" aria-hidden="true">volunteer_activism</span>
          <span class="apple-map-mode-text" id="txt-mode-volunteer"><?php echo $is_en ? 'Volunteer Mode' : 'მოხალისის რეჟიმი'; ?></span>
          <span class="apple-mode-pulse-dot" id="apple-mode-pulse-dot" aria-hidden="true"></span>
        </button>
        </div>
        <div id="desktop-map-layer-controls" role="group" aria-label="<?php echo $is_en ? 'Map layers' : 'რუკის ფენები'; ?>"></div>
      </div>
    </div>
    
    <!-- Mobile view toggle button -->
    <button class="mobile-view-toggle" id="mobile-toggle" onclick="toggleMobileView()" aria-label="<?php echo $is_en ? 'Toggle View' : 'სიის ჩვენება'; ?>">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 9h22M1 4h22M1 14h22M1 19h22"/></svg>
      <span id="txt-mobile-toggle"><?php echo $is_en ? "Show List" : "სიის ჩვენება"; ?></span>
    </button>

  </div>

  <!-- Scripts have been deferred and moved to the head for speed optimization -->
  
