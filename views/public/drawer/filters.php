<!-- View 2: Filters Drawer View -->
      <div class="drawer-view" id="drawer-view-filters">
        <div class="drawer-view-scroll">

          <!-- Active Filters Summary Bar -->
          <div id="drawer-active-filters-summary" class="drawer-active-filters-summary" style="display: none;">
            <div class="drawer-active-filters-header">
              <span class="drawer-active-filters-title">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; vertical-align: middle;">auto_awesome</span>
                <span><?php echo $is_en ? 'Active Filters' : 'მონიშნული ფილტრები'; ?></span>
                <span id="drawer-active-filters-badge-cnt" class="drawer-active-count-pill">0</span>
              </span>
              <button type="button" class="drawer-active-filters-clear" onclick="resetFilters()">
                ✕ <?php echo $is_en ? 'Clear All' : 'გასუფთავება'; ?>
              </button>
            </div>
            <div id="drawer-active-chips-container" class="drawer-active-chips-container"></div>
          </div>

          <div class="drawer-section-card">
            <div class="drawer-section-title">
              <span class="a11y-icon" aria-hidden="true" style="font-size: 20px; vertical-align: middle; color: var(--primary, #0284c7);" data-a11y-icon="wheelchair"></span>
              <h4><?php echo $is_en ? 'Accessibility Features' : 'ადაპტაციის ფილტრები'; ?></h4>
            </div>
            <p class="drawer-section-desc"><?php echo $is_en ? 'Select verified accessibility facilities to filter places on the map. You can select multiple.' : 'მონიშნეთ თქვენთვის სასურველი ადაპტაციის ტიპები. შეგიძლიათ მონიშნოთ რამდენიმე ერთდროულად.'; ?></p>
            <div class="drawer-chips-grid">
              <button class="drawer-chip-btn feature-filter-btn" data-feature="wheelchair" onclick="toggleFeatureFilter('wheelchair')">
                <span class="drawer-chip-label"><span class="a11y-icon" aria-hidden="true" style="font-size: 18px; vertical-align: middle;" data-a11y-icon="wheelchair"></span> <?php echo $is_en ? 'Wheelchair-accessible entrance' : 'ეტლით ხელმისაწვდომი შესასვლელი'; ?></span>
              </button>
              <button class="drawer-chip-btn feature-filter-btn" data-feature="ramp" onclick="toggleFeatureFilter('ramp')">
                <span class="drawer-chip-label"><span class="a11y-icon" aria-hidden="true" style="font-size: 18px; vertical-align: middle;" data-a11y-icon="wheelchair"></span> <?php echo $is_en ? 'Wheelchair Ramp' : 'პანდუსი'; ?></span>
              </button>
              <button class="drawer-chip-btn feature-filter-btn" data-feature="toilet" onclick="toggleFeatureFilter('toilet')">
                <span class="drawer-chip-label"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">wc</span> <?php echo $is_en ? 'Accessible restroom' : 'ადაპტირებული საპირფარეშო'; ?></span>
              </button>
              <button class="drawer-chip-btn feature-filter-btn" data-feature="parking" onclick="toggleFeatureFilter('parking')">
                <span class="drawer-chip-label"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">local_parking</span> <?php echo $is_en ? 'Wheelchair-accessible car park' : 'შშმპ პარკინგი'; ?></span>
              </button>
            </div>
          </div>

          <div class="drawer-section-card">
            <div class="drawer-section-title">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; vertical-align: middle; color: #2563eb;">category</span>
              <h4><?php echo $is_en ? 'Place Categories' : 'ობიექტის კატეგორიები'; ?></h4>
            </div>
            <p class="drawer-section-desc"><?php echo $is_en ? 'Filter places by categories. Select multiple categories at once.' : 'გაფილტრეთ ობიექტები კატეგორიების მიხედვით. შეგიძლიათ ერთდროულად რამდენიმე კატეგორიის მონიშვნა.'; ?></p>
            <div class="drawer-chips-grid" id="drawer-categories-list">
              <button class="drawer-chip-btn category-chip-btn active" data-category="all" onclick="toggleCategoryFilter('all')">
                <span class="drawer-chip-label"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">grid_view</span> <?php echo $is_en ? 'All Categories' : 'ყველა კატეგორია'; ?></span>
              </button>
              <button class="drawer-chip-btn category-chip-btn" data-category="shop" onclick="toggleCategoryFilter('shop')">
                <span class="drawer-chip-label"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">storefront</span> <?php echo $is_en ? 'Supermarkets & Shops' : 'მაღაზიები & მარკეტები'; ?></span>
              </button>
              <button class="drawer-chip-btn category-chip-btn" data-category="pharmacy" onclick="toggleCategoryFilter('pharmacy')">
                <span class="drawer-chip-label"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">medication</span> <?php echo $is_en ? 'Pharmacies' : 'აფთიაქები'; ?></span>
              </button>
              <button class="drawer-chip-btn category-chip-btn" data-category="cafe" onclick="toggleCategoryFilter('cafe')">
                <span class="drawer-chip-label"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">local_cafe</span> <?php echo $is_en ? 'Cafes & Dining' : 'კაფეები & კვება'; ?></span>
              </button>
              <button class="drawer-chip-btn category-chip-btn" data-category="clinic" onclick="toggleCategoryFilter('clinic')">
                <span class="drawer-chip-label"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">local_hospital</span> <?php echo $is_en ? 'Hospitals & Clinics' : 'სამედიცინო კლინიკები'; ?></span>
              </button>
              <button class="drawer-chip-btn category-chip-btn" data-category="bank" onclick="toggleCategoryFilter('bank')">
                <span class="drawer-chip-label"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">account_balance</span> <?php echo $is_en ? 'Banks & ATMs' : 'ბანკები'; ?></span>
              </button>
              <button class="drawer-chip-btn category-chip-btn" data-category="mall" onclick="toggleCategoryFilter('mall')">
                <span class="drawer-chip-label"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">local_mall</span> <?php echo $is_en ? 'Shopping Malls' : 'სავაჭრო ცენტრები'; ?></span>
              </button>
              <button class="drawer-chip-btn category-chip-btn" data-category="park" onclick="toggleCategoryFilter('park')">
                <span class="drawer-chip-label"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">park</span> <?php echo $is_en ? 'Parks & Gardens' : 'პარკები და ბაღები'; ?></span>
              </button>
              <button class="drawer-chip-btn category-chip-btn" data-category="hotel" onclick="toggleCategoryFilter('hotel')">
                <span class="drawer-chip-label"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">hotel</span> <?php echo $is_en ? 'Hotels' : 'სასტუმროები'; ?></span>
              </button>
              <button class="drawer-chip-btn category-chip-btn" data-category="museum" onclick="toggleCategoryFilter('museum')">
                <span class="drawer-chip-label"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">museum</span> <?php echo $is_en ? 'Museums & Culture' : 'მუზეუმები & კულტურა'; ?></span>
              </button>
              <button class="drawer-chip-btn category-chip-btn" data-category="metro" onclick="toggleCategoryFilter('metro')">
                <span class="drawer-chip-label"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">directions_subway</span> <?php echo $is_en ? 'Metro Stations' : 'მეტროს სადგურები'; ?></span>
              </button>
              <button class="drawer-chip-btn category-chip-btn" data-category="library" onclick="toggleCategoryFilter('library')">
                <span class="drawer-chip-label"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">local_library</span> <?php echo $is_en ? 'Libraries' : 'ბიბლიოთეკები'; ?></span>
              </button>
              <button class="drawer-chip-btn category-chip-btn" data-category="beauty" onclick="toggleCategoryFilter('beauty')">
                <span class="drawer-chip-label"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">spa</span> <?php echo $is_en ? 'Beauty Salons' : 'სილამაზის სალონები'; ?></span>
              </button>
            </div>
          </div>

          <div class="drawer-actions-row">
            <button type="button" class="drawer-btn-secondary" onclick="resetFilters()">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; vertical-align: middle; margin-right: 4px;">restart_alt</span> <?php echo $is_en ? 'Reset Filters' : 'ფილტრების გასუფთავება'; ?>
            </button>
            <button type="button" class="drawer-btn-primary" onclick="switchDrawerView('places')">
              ✓ <?php echo $is_en ? 'Show Results' : 'შედეგების ნახვა'; ?>
            </button>
          </div>
        </div>
      </div>

      
