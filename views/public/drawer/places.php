<!-- View 1: Places & Search (Desktop default & Mobile view) -->
      <div class="drawer-view<?php if (empty($isTourismRoute)) echo ' active'; ?>" id="drawer-view-places">
        <!-- Search & Filters -->
        <div class="search-filter-section">
        <div style="display: flex; gap: 8px; width: 100%; align-items: center;" id="search-volunteer-flex-row">
          <div id="mobile-search-target" style="flex: 2; display: flex; align-items: center;">
            <div id="search-box-wrapper" class="search-box" style="position: relative; width: 100%; display: flex; flex-direction: column; justify-content: center; min-height: 42px;">
              <div style="position: relative; width: 100%; display: flex; align-items: center; height: 42px;">
                <svg aria-hidden="true" class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                <input type="text" id="search-input" class="search-input" placeholder="<?php echo $is_en ? 'Search' : 'ძიება'; ?>" oninput="handleSearch()" style="padding-right: 215px; width: 100%; height: 42px; box-sizing: border-box; font-size: 0.82rem;" aria-label="<?php echo $is_en ? 'Search' : 'ძიება'; ?>">
                <div style="position: absolute; right: 6px; display: flex; gap: 6px; align-items: center; height: 32px;">
                  <button id="btn-near-me" class="btn-near-me" onclick="toggleNearMe()" title="<?php echo $is_en ? 'Near Me' : 'ჩემთან ახლოს'; ?>" aria-label="<?php echo $is_en ? 'Near Me' : 'ჩემთან ახლოს'; ?>">
                    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
                    <span class="btn-label-desktop" id="lbl-near-me-text"><?php echo $is_en ? 'Near Me' : 'ჩემთან ახლოს'; ?></span>
                  </button>
                  <button id="btn-toggle-filters" class="btn-toggle-filters btn-filter-icon-only" onclick="toggleFiltersDropdown()" title="<?php echo $is_en ? 'Filter Options' : 'ადაპტაციის ფილტრები'; ?>" aria-label="<?php echo $is_en ? 'Filter Options' : 'ადაპტაციის ფილტრები'; ?>">
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>
                    <span id="filters-count-badge" style="display: none; align-items: center; justify-content: center; background-color: var(--primary); color: white; border-radius: 50%; width: 14px; height: 14px; font-size: 0.6rem; font-weight: 600; position: absolute; top: -3px; right: -3px; box-sizing: border-box; line-height: 1; border: 1.5px solid var(--card-bg, #ffffff);">0</span>
                  </button>
                </div>
              </div>

              <!-- Single Collapsible Filters Dropdown (Inside search-box-wrapper so it travels with searchbar) -->
              <div id="filters-dropdown">
                <div class="mobile-city-filter">
                  <button type="button" id="mobile-map-city-button" class="mobile-city-button" aria-expanded="false" aria-controls="mobile-city-menu" onclick="event.stopPropagation(); toggleCityMenu('mobile')">
                    <span class="material-symbols-rounded" aria-hidden="true">location_city</span>
                    <span class="city-button-label"><?php echo $is_en ? 'City' : 'ქალაქი'; ?></span>
                    <span class="material-symbols-rounded city-chevron" aria-hidden="true">expand_more</span>
                  </button>
                  <div id="mobile-city-menu" class="city-filter-menu" hidden>
                    <div class="city-filter-heading"><?php echo $is_en ? 'Choose a city' : 'აირჩიე ქალაქი'; ?></div>
                    <label class="city-filter-search"><span class="material-symbols-rounded" aria-hidden="true">search</span><input type="search" placeholder="<?php echo $is_en ? 'Search cities' : 'მოძებნე ქალაქი'; ?>" aria-label="<?php echo $is_en ? 'Search cities' : 'მოძებნე ქალაქი'; ?>" oninput="filterCityChoices(this)"></label>
                    <div class="city-filter-options"></div>
                    <div class="city-filter-empty" hidden><?php echo $is_en ? 'No cities found' : 'ქალაქი ვერ მოიძებნა'; ?></div>
                  </div>
                </div>
                <div id="mobile-radius-control" class="mobile-radius-control" aria-label="Mobile distance radius">
                  <div class="mobile-radius-head"><span><span class="material-symbols-rounded" aria-hidden="true">near_me</span> <?php echo $is_en ? 'Search radius' : 'ჩემთან ახლოს რადიუსი'; ?></span><output id="mobile-radius-value">2 <?php echo $is_en ? 'km' : 'კმ'; ?></output></div>
                  <input id="mobile-radius-slider" type="range" min="0.5" max="5" step="0.5" value="2" oninput="setNearbyRadius(this.value)" aria-label="Search radius">
                  <div class="mobile-radius-scale"><span>500 მ</span><span>10 კმ</span></div>
                </div>

                <div class="near-me-radius-control" id="near-me-radius-control">
                  <div class="near-me-radius-header">
                    <span class="near-me-radius-title"><span class="material-symbols-rounded" aria-hidden="true">near_me</span><?php echo $is_en ? 'Near Me radius' : 'ჩემთან ახლოს რადიუსი'; ?></span>
                    <strong id="near-me-radius-value">2 <?php echo $is_en ? 'km' : 'კმ'; ?></strong>
                  </div>
                  <div class="near-me-radius-row">
                    <button type="button" class="near-me-radius-step" onclick="adjustNearMeRadius(-0.5)" aria-label="<?php echo $is_en ? 'Decrease radius' : 'რადიუსის შემცირება'; ?>">−</button>
                    <input type="range" id="near-me-radius-input" min="0.5" max="20" step="0.5" value="2" oninput="setNearMeRadius(this.value)" aria-label="<?php echo $is_en ? 'Near Me radius' : 'ჩემთან ახლოს რადიუსი'; ?>">
                    <button type="button" class="near-me-radius-step" onclick="adjustNearMeRadius(0.5)" aria-label="<?php echo $is_en ? 'Increase radius' : 'რადიუსის გაზრდა'; ?>">+</button>
                  </div>
                  <div class="near-me-radius-scale"><span><?php echo $is_en ? '500 m' : '500 მ'; ?></span><span><?php echo $is_en ? '20 km' : '20 კმ'; ?></span></div>
                </div>
                <!-- Accessibility Features Section -->
                <div style="margin-bottom: 12px; width: 100%;">
                  <div id="txt-filter-features-label" style="font-size: 0.74rem; color: var(--text-light); text-transform: uppercase; font-family: var(--font-firago); font-weight: 500; margin-bottom: 8px;"><?php echo $is_en ? "Accessibility Filters:" : "ადაპტაციის ფილტრები:"; ?></div>
                  <div class="features-filter-container" id="features-filter-list" style="display: flex; flex-wrap: wrap; gap: 8px; width: 100%;">
                    <button class="feature-filter-btn" data-feature="wheelchair" onclick="toggleFeatureFilter('wheelchair')" aria-label="<?php echo $is_en ? 'Entrance and ramp' : 'შესასვლელი და პანდუსი'; ?>" style="margin-right: 2px;">
                      <span><span class="a11y-icon" aria-hidden="true" style="font-size: 17px; vertical-align: middle;" data-a11y-icon="wheelchair"></span> <?php echo $is_en ? 'Entrance and ramp' : 'შესასვლელი და პანდუსი'; ?></span>
                    </button>
                    <button class="feature-filter-btn" data-feature="interior" onclick="toggleFeatureFilter('interior')" aria-label="<?php echo $is_en ? 'Indoor space' : 'შიდა სივრცე'; ?>" style="margin-right: 2px;">
                      <span><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 17px; vertical-align: middle;" >chair</span> <?php echo $is_en ? 'Indoor space' : 'შიდა სივრცე'; ?></span>
                    </button>
                    <button class="feature-filter-btn" data-feature="toilet" onclick="toggleFeatureFilter('toilet')" aria-label="<?php echo $is_en ? 'Restroom' : 'სველი წერტილი'; ?>" style="margin-right: 2px;">
                      <span><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 17px; vertical-align: middle;">wc</span> <?php echo $is_en ? 'Restroom' : 'სველი წერტილი'; ?></span>
                    </button>
                    <button class="feature-filter-btn" data-feature="parking" onclick="toggleFeatureFilter('parking')" aria-label="<?php echo $is_en ? 'Parking' : 'პარკინგი'; ?>" style="margin-right: 2px;">
                      <span><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 17px; vertical-align: middle;">local_parking</span> <?php echo $is_en ? 'Parking' : 'პარკინგი'; ?></span>
                    </button>
                  </div>
                </div>
                
                <!-- Categories Filter Section -->
                <div class="categories-filter-wrapper" style="width: 100%;">
                  <div id="txt-filter-categories-label" style="font-size: 0.74rem; color: var(--text-light); text-transform: uppercase; font-family: var(--font-firago); font-weight: 500; margin-bottom: 8px;"><?php echo $is_en ? "Venue Categories:" : "ობიექტის კატეგორიები:"; ?></div>
                  <div class="categories-container" id="categories-list" style="display: flex; flex-wrap: wrap; gap: 6px; width: 100%; max-height: none !important; overflow: visible !important;">
                    <!-- Populated by JS -->
                  </div>
                </div>
              </div>
            </div>
          </div>
          <button id="btn-volunteer-toggle" class="btn-volunteer-toggle" onclick="toggleVolunteerMode(!isVolunteerMode)" title="<?php echo $is_en ? 'Volunteer Mode' : 'მოხალისე რეჟიმი'; ?>" style="flex: 1; justify-content: center; height: 42px; display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 16px; border: none; background-color: rgba(34, 197, 94, 0.13); color: #166534; font-weight: 500; cursor: pointer; transition: all 0.2s; box-sizing: border-box; white-space: nowrap;">
            <img src="assets/fci/like.svg" id="btn-volunteer-toggle-icon" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; filter: grayscale(70%) opacity(0.75); transition: all 0.2s ease;" alt="" />
            <span id="lbl-volunteer-toggle-text"><?php echo $is_en ? 'Volunteer' : 'მოხალისე'; ?></span>
          </button>
        </div>
      
      <!-- Custom Marquee, Tiles Grid & Action Button Styling -->
        

        


        <!-- Collapsible Site Description Accordion (Visible only on mobile) -->
        <div id="site-description-accordion" class="mobile-only-desc" style="margin-top: 8px; border: none; border-radius: 14px; background-color: var(--palette-surface, #f8f8f8); overflow: hidden; box-sizing: border-box;">
          <button id="btn-toggle-description" onclick="toggleDescriptionAccordion()" style="width: 100%; display: flex; justify-content: space-between; align-items: center; padding: 10px 12px; background: none; border: none; font-size: 0.76rem; font-weight: 400; color: var(--secondary); cursor: pointer; font-family: var(--font-firago); outline: none; box-sizing: border-box;">
            <span id="txt-accordion-title"><?php echo $is_en ? 'Quick Guide & Info' : 'მოკლე გზამკვლევი და ინფორმაცია'; ?></span>
            <span id="accordion-arrow" style="transition: transform 0.2s; font-size: 0.6rem; color: var(--text-light); display: inline-block;">▼</span>
          </button>
          <div id="site-description-content" style="position: relative; max-height: 0px; overflow: hidden; transition: max-height 0.25s ease-out; padding: 0; box-sizing: border-box;">
            
            <!-- Interactive Tiles Background Grid for Mobile Accordion -->
            <div class="tiles-grid-background"></div>

            <div id="site-description-text" style="position: relative; z-index: 1; pointer-events: none; padding: 12px 12px 16px 12px; font-size: 0.74rem; color: var(--text-light); line-height: 1.4; font-family: var(--font-firago); font-weight: 400; text-align: left; box-sizing: border-box; display: flex; flex-direction: column; gap: 10px;">
              <span id="txt-site-description-mobile"><?php echo $is_en ? 'Find accessible venues with verified ramps, restrooms, and parking across Georgia, or request an escort volunteer to accompany you to your destination.' : 'მოძებნეთ ადაპტირებული სივრცეები შემოწმებული პანდუსებით, საპირფარეშოებითა და პარკინგით, ან მოითხოვეთ მოხალისე მეგზური დანიშნულების ადგილამდე უსაფრთხოდ მისასვლელად.'; ?></span>
              
              <!-- Mobile Action Button -->
              <div style="margin-top: 4px;">
                <button class="action-btn" id="btn-scramble-desc-mobile" onclick="openDockModal('dock-modal-about')" style="pointer-events: auto; padding: 6px 12px; font-size: 0.7rem;">
                  <?php echo $is_en ? 'Learn more' : 'გაიგე მეტი'; ?>
                  <svg aria-hidden="true" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="margin-left: 2px; vertical-align: middle;"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
                </button>
              </div>


            </div>
          </div>
        </div>
      </div>


      <?php if (!empty($placeRoute)): ?>
        <?php require __DIR__ . '/place-permalink-content.php'; ?>
      <?php endif; ?>

      <!-- Sidebar -->
      <div class="sidebar maps-hidden" id="sidebar">
        <section class="place-brands" id="place-brands" aria-label="<?php echo $is_en ? 'Brands' : 'ბრენდები'; ?>"></section>
        <!-- Places Cards List -->
        <div class="places-list" id="places-list">
          <!-- Populated by JS -->
        </div>

      </div> <!-- End sidebar -->
      </div> <!-- End #drawer-view-places -->

      
