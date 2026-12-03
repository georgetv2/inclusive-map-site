<!-- View 3: Companion Request Drawer View -->
      
      <!-- View 3: Smart Wheelchair Navigator Drawer View -->
      <div class="drawer-view" id="drawer-view-navigator">
        <div class="route-mobile-header">
          <span class="material-symbols-rounded" aria-hidden="true">alt_route</span>
          <strong><?php echo $is_en ? 'Route' : 'მარშრუტი'; ?></strong>
          <button type="button" class="route-mobile-close" onclick="closeMobileRoute()" aria-label="<?php echo $is_en ? 'Close' : 'დახურვა'; ?>" title="<?php echo $is_en ? 'Close' : 'დახურვა'; ?>">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>
          </button>
        </div>
        <div class="drawer-view-scroll">
          
          <!-- Mode Tabs -->
          <div class="drawer-nav-mode-selector">
            <button type="button" class="drawer-nav-mode-btn active" id="nav-mode-btn-wheelchair" onclick="setDrawerNavigatorTravelMode('wheelchair')">
              <span class="a11y-icon" aria-hidden="true" data-a11y-icon="wheelchair"></span>
              <span><?php echo $is_en ? 'Wheelchair' : 'ეტლით'; ?></span>
            </button>
            <button type="button" class="drawer-nav-mode-btn" id="nav-mode-btn-walking" onclick="setDrawerNavigatorTravelMode('walking')">
              <span class="material-symbols-rounded" aria-hidden="true">directions_walk</span>
              <span><?php echo $is_en ? 'Pedestrian' : 'ფეხით მოსიარულე'; ?></span>
            </button>
          </div>

          <section class="imv-transit-options" aria-label="<?php echo $is_en ? 'Transport' : 'ტრანსპორტი'; ?>">
            <div class="imv-transit-choices">
              <button type="button" data-nav-transport="direct" aria-pressed="true" onclick="setNavigatorTransport('direct')"><?php echo $is_en ? 'Without transport' : 'ტრანსპორტის გარეშე'; ?></button>
              <button type="button" data-nav-transport="bus" aria-pressed="false" onclick="setNavigatorTransport('bus')"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="3" width="14" height="16" rx="3"/><path d="M5 11h14M8 19v3m8-3v3M9 7h6"/><circle cx="8" cy="15" r="1"/><circle cx="16" cy="15" r="1"/></svg><?php echo $is_en ? 'Bus' : 'ავტობუსი'; ?></button>
              <button type="button" data-nav-transport="mixed" aria-pressed="false" onclick="setNavigatorTransport('mixed')" disabled><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 11h14M9 18l-3 4m9-4 3 4M9 7h6M8 15h2m4 0h2"/></svg><?php echo $is_en ? 'Bus + metro' : 'ავტობუსი + მეტრო'; ?></button>
            </div>
          </section>
          <style>
            #drawer-view-navigator.drawer-view .drawer-nav-mode-btn{min-height:56px;box-sizing:border-box;justify-content:center;align-items:center}
            #drawer-view-navigator.drawer-view .imv-transit-options > .imv-transit-choices{grid-template-columns:repeat(3,minmax(0,1fr))}
            #drawer-view-navigator.drawer-view .imv-transit-choices button[data-nav-transport],
            #drawer-view-navigator.drawer-view .imv-transit-choices button[data-terrain-preference]{min-height:44px;box-sizing:border-box;padding:4px 6px;font-size:12px;line-height:1.4;justify-content:center;text-align:center;white-space:normal;border-radius:10px}
            #drawer-view-navigator .imv-transit-options{margin:0 0 16px;padding:12px;border:1px solid var(--border,#e2e8f0);border-radius:16px;background:var(--card-bg,#fff)}
            #drawer-view-navigator .imv-transit-choices{display:flex;flex-wrap:wrap;gap:6px}
            #drawer-view-navigator .imv-transit-choices button,#drawer-view-navigator .imv-transit-choice{font:inherit;font-size:12px;cursor:pointer;border:1px solid var(--border,#e2e8f0);border-radius:10px;padding:9px;background:var(--card-bg,#fff);color:var(--text,#334155);display:inline-flex;align-items:center;gap:4px}
            #drawer-view-navigator .imv-transit-choices button[aria-pressed=true],#drawer-view-navigator .imv-transit-choice[aria-pressed=true]{background:#e0f2fe;border-color:#0284c7;color:#0369a1}
            #drawer-view-navigator .imv-transit-choices button:disabled{opacity:.5;cursor:default}
            #drawer-view-navigator .imv-transit-options p,#drawer-view-navigator .imv-transit-note{font-size:12px;line-height:1.7;color:var(--text-muted,#64748b);margin:10px 0 0}
            #drawer-view-navigator .imv-transit-options summary{font-size:12px;cursor:pointer;margin-top:8px;color:#0284c7}
            #drawer-view-navigator .imv-transit-options .material-symbols-rounded{font-size:18px}
            #drawer-view-navigator .imv-transit-result{padding:14px;border:1px solid var(--border,#e2e8f0);border-radius:16px;background:var(--card-bg,#fff);margin-bottom:16px}
            #drawer-view-navigator .imv-transit-alternatives{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}
            #drawer-view-navigator .imv-transit-leg{border-left:3px solid #0284c7;padding:8px 10px;margin:12px 0;background:var(--bg,#f8fafc);border-radius:0 10px 10px 0;font-size:13px;line-height:1.7;overflow-wrap:anywhere}
            #drawer-view-navigator .imv-transit-leg.walk{border-color:#94a3b8}
            #drawer-view-navigator .imv-transit-leg strong{display:block}
          
#drawer-view-companion .drawer-contact-select-icon{position:relative;display:block;min-width:0}
#drawer-view-companion .drawer-contact-select-icon svg{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--text-light,#64748b);pointer-events:none;z-index:1}
#drawer-view-companion #drawer-companion-form .drawer-req-step .drawer-contact-select-icon select{padding-left:38px!important}
</style>
          <!-- Route Stops Card -->
          <div class="drawer-nav-card">
            <div class="drawer-nav-stops-wrapper">
              
              <!-- Origin (A) -->
              <div class="drawer-nav-stop-row" id="nav-stop-row-origin">
                <div class="drawer-nav-stop-dot origin" title="<?php echo $is_en ? 'Origin (A)' : 'საწყისი (A)'; ?>">A</div>
                <div class="drawer-nav-input-wrap">
                  <input type="text" id="nav-input-origin" class="drawer-nav-input" placeholder="<?php echo $is_en ? 'Starting point or GPS...' : 'საწყისი წერტილი ან ჩემი GPS...'; ?>" oninput="handleNavAutocomplete(this, 'origin')" autocomplete="off">
                  <button type="button" class="drawer-nav-btn-icon" onclick="useCurrentGpsAsOrigin()" title="<?php echo $is_en ? 'Use current GPS location' : 'ჩემი მდებარეობის გამოყენება'; ?>">
                    <span class="material-symbols-rounded" aria-hidden="true" style="color: #da500b; font-size: 18px;">my_location</span>
                  </button>
                  <button type="button" class="drawer-nav-btn-clear" onclick="clearNavStop('origin')" title="<?php echo $is_en ? 'Clear' : 'გასუფთავება'; ?>">&times;</button>
                </div>
              </div>

              <!-- Swap Button -->
              <div class="drawer-nav-swap-row">
                <div class="drawer-nav-connector-line"></div>
                <button type="button" class="drawer-nav-swap-btn" onclick="swapNavStops()" title="<?php echo $is_en ? 'Swap Origin & Destination' : 'ადგილების გაცვლა (A ⇄ B)'; ?>">
                  <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px;">swap_vert</span>
                </button>
              </div>

              <!-- Waypoints Container (+ C, D...) -->
              <div id="nav-waypoints-container"></div>

              <!-- Destination (B) -->
              <div class="drawer-nav-stop-row" id="nav-stop-row-destination">
                <div class="drawer-nav-stop-dot dest" title="<?php echo $is_en ? 'Destination (B)' : 'დანიშნულება (B)'; ?>">B</div>
                <div class="drawer-nav-input-wrap">
                  <input type="text" id="nav-input-destination" class="drawer-nav-input" placeholder="<?php echo $is_en ? 'Where are you going?' : 'სად მიბრძანდებით?'; ?>" oninput="handleNavAutocomplete(this, 'destination')" autocomplete="off">
                  <button type="button" class="drawer-nav-btn-icon" onclick="enablePickOnMap('destination')" title="<?php echo $is_en ? 'Pick on map' : 'რუკაზე მონიშვნა'; ?>">
                    <span class="material-symbols-rounded" aria-hidden="true" style="color: #737373; font-size: 18px;">touch_app</span>
                  </button>
                  <button type="button" class="drawer-nav-btn-clear" onclick="clearNavStop('destination')" title="<?php echo $is_en ? 'Clear' : 'გასუფთავება'; ?>">&times;</button>
                </div>
              </div>

            </div>

            <!-- Add Stop Button -->
            <div class="drawer-nav-add-stop-wrap">
              <button type="button" class="drawer-nav-add-stop-btn" onclick="addNavWaypoint()">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px;">add_circle</span>
                <span><?php echo $is_en ? 'Add Stop / Waypoint' : 'გაჩერების დამატება (+ C)'; ?></span>
              </button>
            </div>
          </div>

          <!-- Autocomplete Dropdown List -->
          <div id="drawer-nav-autocomplete-list" class="drawer-nav-autocomplete" style="display: none;"></div>

          <!-- Recent & Saved Routes Container -->
          <div id="drawer-nav-history-wrapper" class="drawer-nav-history-wrapper"></div>

          <section class="imv-terrain-panel" id="nav-terrain-panel" aria-label="<?php echo $is_en ? 'Terrain analysis' : 'რელიეფის ანალიზი'; ?>">
            <strong><?php echo $is_en ? 'Terrain and slopes' : 'რელიეფი და აღმართები'; ?></strong>
            <div class="imv-transit-choices" style="margin-top:10px">
              <button type="button" data-terrain-preference="shortest" aria-pressed="true" onclick="setNavigatorTerrainPreference('shortest')"><?php echo $is_en ? 'Shorter route' : 'მოკლე გზა'; ?></button>
              <button type="button" data-terrain-preference="gentle" aria-pressed="false" onclick="setNavigatorTerrainPreference('gentle')"><?php echo $is_en ? 'Less steep' : 'ნაკლები აღმართით'; ?></button>
            </div>
            <details class="imv-terrain-full">
            <summary><?php echo $is_en ? 'Full details' : 'დეტალები სრულად'; ?></summary>
            <label class="imv-terrain-limit"><?php echo $is_en ? 'Preferred slope limit' : 'სასურველი დახრილობის ზღვარი'; ?>
              <select id="nav-terrain-limit" onchange="setNavigatorSlopeLimit(Number(this.value))"><option value="3">3%</option><option value="6" selected>6%</option><option value="10">10%</option><option value="15">15%</option></select>
            </label>
            <p id="nav-terrain-status" role="status"><?php echo $is_en ? 'Select endpoints to compare routes and estimate slopes.' : 'აირჩიეთ წერტილები გზების შესადარებლად და დახრილობის შესაფასებლად.'; ?></p>
            <div id="nav-terrain-summary"></div>
            <div class="imv-terrain-legend"><span><i style="background:#f59e0b"></i><?php echo $is_en ? 'From 3%' : '3%-დან'; ?></span><span><i style="background:#dc2626"></i><?php echo $is_en ? 'At selected limit or steeper' : 'არჩეული ზღვარი ან მეტი'; ?></span></div>
            <details><summary><?php echo $is_en ? 'How to read the estimate' : 'როგორ წავიკითხოთ შეფასება'; ?></summary><p><?php echo $is_en ? '6% means 6 metres of height change over 100 metres horizontally. These are terrain estimates over roughly 80 metres, not measurements of a specific pavement or ramp. Short steep ramps, steps, cross slopes, bridges and tunnels may not be represented accurately. The preferred limit is a search setting, not a guarantee of safe passage. Transit analysis covers walking connections only; departure times are TTC estimates.' : '6% ნიშნავს 100 მეტრ ჰორიზონტალურ მანძილზე სიმაღლის 6 მეტრით ცვლილებას. ეს რელიეფის სავარაუდო შეფასებაა დაახლოებით 80-მეტრიან მონაკვეთებზე და არა კონკრეტული ტროტუარის ან პანდუსის გაზომვა. მოკლე ციცაბო პანდუსები, საფეხურები, გვერდითი დახრილობა, ხიდები და გვირაბები შესაძლოა ზუსტად არ აისახოს. არჩეული ზღვარი ძიების პარამეტრია და უსაფრთხო გავლის გარანტია არ არის. ტრანსპორტის ანალიზი ეხება მხოლოდ გაჩერებებამდე გასავლელ მონაკვეთებს; გასვლის დროები TTC-ის პროგნოზია.'; ?></p></details>
            </details>
          </section>
          <style>
            #drawer-view-navigator .imv-terrain-full>summary{display:list-item;min-height:36px;align-content:center;color:var(--text,#334155);font-weight:500}
            #drawer-view-navigator .imv-terrain-panel{margin:0 0 16px;padding:14px;border:1px solid var(--border,#e2e8f0);border-radius:16px;background:var(--card-bg,#fff);font-size:12px;line-height:1.7}
            #drawer-view-navigator .imv-terrain-panel p{font-size:12px;color:var(--text-muted,#64748b);margin:10px 0}
            #drawer-view-navigator .imv-terrain-limit{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px}
            #drawer-view-navigator .imv-terrain-limit select{font:inherit;color:inherit;background:var(--card-bg,#fff);border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:6px}
            #drawer-view-navigator .imv-transit-choices button[data-nav-transport][aria-pressed=true],
            #drawer-view-navigator .imv-transit-choices button[data-terrain-preference][aria-pressed=true]{background:#eef0f2;border-color:transparent;color:#292928;font-weight:500}
            #drawer-view-navigator .imv-transit-choices button[data-nav-transport]:not(:disabled):hover,
            #drawer-view-navigator .imv-transit-choices button[data-terrain-preference]:hover{background:#f3f4f5}
            #drawer-view-navigator .imv-transit-choices button[data-nav-transport][aria-pressed=true]:hover,
            #drawer-view-navigator .imv-transit-choices button[data-terrain-preference][aria-pressed=true]:hover{background:#e5e7eb}
            #drawer-view-navigator .imv-transit-choices button[data-nav-transport]:focus-visible,
            #drawer-view-navigator .imv-transit-choices button[data-terrain-preference]:focus-visible{outline:2px solid currentColor;outline-offset:2px}
            body.dark-theme #drawer-view-navigator .imv-transit-choices button[data-nav-transport][aria-pressed=true],
            body.dark-theme #drawer-view-navigator .imv-transit-choices button[data-terrain-preference][aria-pressed=true]{background:#374151;border-color:transparent;color:#f3f4f6}
            body.dark-theme #drawer-view-navigator .imv-transit-choices button[data-nav-transport]:not(:disabled):hover,
            body.dark-theme #drawer-view-navigator .imv-transit-choices button[data-terrain-preference]:hover{background:#374151}
            #drawer-view-navigator .imv-transit-choices button[data-terrain-preference]{flex-direction:column;align-items:center;justify-content:center;text-align:center;flex:1}
            #drawer-view-navigator [data-terrain-choice-detail]:empty{display:none!important}
            #drawer-view-navigator .imv-terrain-stats{display:grid;grid-template-columns:1fr 1fr;gap:10px}
            #drawer-view-navigator .imv-terrain-stats strong{display:block;color:var(--text,#334155);font-size:16px}
            #drawer-view-navigator .imv-terrain-legend{display:flex;flex-wrap:wrap;gap:10px;font-size:11px}
            #drawer-view-navigator .imv-terrain-legend i{display:inline-block;width:16px;height:4px;vertical-align:middle;margin-right:4px}
            #drawer-view-navigator .imv-terrain-panel summary{cursor:pointer;color:#0284c7;margin-top:10px}
          </style>
          <!-- Loading Indicator -->
          <div id="drawer-nav-loading" class="drawer-nav-loading" style="display: none;">
            <div class="drawer-nav-spinner"></div>
            <span><?php echo $is_en ? 'Calculating route...' : 'ითვლება მარშრუტი...'; ?></span>
          </div>

          <div id="nav-transit-results" class="imv-transit-result" role="region" aria-label="<?php echo $is_en ? 'Transit routes' : 'საზოგადოებრივი ტრანსპორტის მარშრუტები'; ?>" aria-live="polite" hidden></div>
          <!-- Route Stats & Directions Results -->
          <div id="drawer-nav-result-card" class="drawer-nav-result-card" style="display: none;">
            <div class="drawer-nav-stats-row">
              <div>
                <div id="nav-stat-time" class="drawer-nav-stat-time">-- წთ</div>
                <div id="nav-stat-dist" class="drawer-nav-stat-dist">-- კმ</div>
              </div>
              <div class="drawer-nav-actions-group">
                <button type="button" class="drawer-nav-action-btn share" onclick="shareCurrentNavigatorRoute()" title="<?php echo $is_en ? 'Share Route (WhatsApp / Link)' : 'გაუზიარე ოჯახს (WhatsApp / ბმული)'; ?>">
                  <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px;">share</span>
                  <span><?php echo $is_en ? 'Share' : 'გაზიარება'; ?></span>
                </button>
                <button type="button" class="drawer-nav-action-btn bookmark" id="btn-nav-save-route" onclick="toggleSaveCurrentNavigatorRoute()" title="<?php echo $is_en ? 'Save to Profile' : 'მარშრუტის შენახვა კაბინეტში'; ?>">
                  <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px;">bookmark_add</span>
                  <span id="lbl-nav-save-route"><?php echo $is_en ? 'Save' : 'შენახვა'; ?></span>
                </button>
                <button type="button" class="drawer-nav-clear-btn" onclick="clearFullNavigatorRoute()" title="<?php echo $is_en ? 'Clear Route' : 'მარშრუტის გასუფთავება'; ?>">
                  <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px;">delete_sweep</span>
                </button>
              </div>
            </div>

            <!-- Badges -->
            <div class="drawer-nav-badges-row">
              <span class="drawer-nav-badge blue" id="nav-badge-steps">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px;">info</span>
                <span><?php echo $is_en ? 'Steps: not verified' : 'საფეხურები: გადასამოწმებელია'; ?></span>
              </span>
              <span class="drawer-nav-badge blue" id="nav-badge-slope">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px;">trending_up</span>
                <span id="nav-badge-slope-txt"><?php echo $is_en ? 'Slope: not verified' : 'დახრილობა: გადასამოწმებელია'; ?></span>
              </span>
              <span class="drawer-nav-badge blue" id="nav-badge-safe">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px;">info</span>
                <span><?php echo $is_en ? 'Barriers: not verified' : 'ბარიერები: გადასამოწმებელია'; ?></span>
              </span>
            </div>

            <p class="drawer-section-desc" id="nav-route-accessibility-note" style="margin: 0 0 12px; line-height: 1.6;"><?php echo $is_en ? 'This route follows pedestrian paths. Steps, slopes and barriers have not been verified. Travel time is an estimate; wheelchair mode adjusts the estimated time only.' : 'მარშრუტი საფეხმავლო გზებზე ითვლება. საფეხურები, დახრილობა და ბარიერები გადამოწმებული არ არის. დრო მიახლოებითია; ეტლის რეჟიმი მხოლოდ დროის შეფასებას ცვლის.'; ?></p>

            <!-- Steps Heading & Container -->
            <div class="drawer-nav-steps-heading">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; color: #da500b;">directions</span>
              <span><?php echo $is_en ? 'Turn-by-turn Directions' : 'ნაბიჯ-ნაბიჯ გზამკვლევი'; ?></span>
            </div>
            <div id="drawer-nav-steps-list" class="drawer-nav-steps-list"></div>
          </div>

        </div>
      </div>
<div class="drawer-view" id="drawer-view-companion">
        <button type="button" class="companion-mobile-close" onclick="closeMobileCompanion()" aria-label="<?php echo $is_en ? 'Close' : 'დახურვა'; ?>" title="<?php echo $is_en ? 'Close' : 'დახურვა'; ?>">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
        <div class="drawer-view-scroll">

          <!-- Case 0: Guest / Unauthorized Educational & Value Proposition Card -->
          <div class="drawer-companion-guest-card companion-guest-with-animation" id="drawer-companion-guest-card" style="display: none;">
            <div class="drawer-comp-guest-header">
              <span class="drawer-comp-card-badge"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; margin-right: 4px;">volunteer_activism</span> <?php echo $is_en ? 'Companion Service' : 'მეგზურის სერვისი'; ?></span>
              <div class="companion-welcome-route" aria-hidden="true">
                <svg viewBox="0 0 280 76" fill="none"><path d="M28 38h52c30 0 24 25 51 25s21-50 50-50h71" stroke="currentColor" stroke-width="2" stroke-dasharray="5 6" stroke-linecap="round"/><circle cx="143" cy="46" r="4" fill="currentColor" stroke="none"/></svg>
                <span class="companion-route-start a11y-icon" data-a11y-icon="wheelchair" aria-hidden="true"></span>
                <span class="companion-route-end material-symbols-rounded">volunteer_activism</span>
              </div>
              <h3 class="drawer-comp-guest-title"><?php echo $is_en ? 'A companion on your journey' : 'მეგზური შენს გზაზე'; ?></h3>
              <p class="drawer-comp-guest-sub">
                <?php echo $is_en 
                  ? 'Get where you want to go, together with a volunteer.' 
                  : 'სასურველ ადგილამდე, მოხალისესთან ერთად.'; ?>
              </p>
            </div>

            <!-- Need a companion: animation on the left. -->
            <div class="drawer-comp-benefit-box pwd-box">
              <div class="drawer-comp-benefit-head">
                <div class="companion-guest-media" aria-hidden="true"><video data-companion-animation data-src="/assets/animations/companion-need-guide-20261023.mp4" poster="/assets/animations/companion-need-guide-20261023.webp" muted loop playsinline preload="none" tabindex="-1"></video></div>
                <div class="companion-guest-option-copy"><h4 class="drawer-comp-benefit-title"><?php echo $is_en ? 'I need a companion' : 'მჭირდება მეგზური'; ?></h4><p class="drawer-comp-benefit-desc"><?php echo $is_en ? 'Choose a place and time. A volunteer can offer to accompany you.' : 'მიუთითე ადგილი და დრო. მოხალისე თანხლებას შემოგთავაზებს.'; ?></p></div>
              </div>
            </div>
            <!-- Want to help: animation on the right. -->
            <div class="drawer-comp-benefit-box volunteer-box">
              <div class="drawer-comp-benefit-head">
                <div class="companion-guest-option-copy"><h4 class="drawer-comp-benefit-title"><?php echo $is_en ? 'I want to help' : 'მინდა დავეხმარო'; ?></h4><p class="drawer-comp-benefit-desc"><?php echo $is_en ? 'Find a request and offer your time and support.' : 'შეარჩიე მოთხოვნა და შესთავაზე ადამიანს შენი დრო და მხარდაჭერა.'; ?></p></div>
                <div class="companion-guest-media" aria-hidden="true"><video data-companion-animation data-src="/assets/animations/companion-volunteer-20261023.mp4" poster="/assets/animations/companion-volunteer-20261023.webp" muted loop playsinline preload="none" tabindex="-1"></video></div>
              </div>
            </div>

            <!-- CTA Actions -->
            <div class="drawer-comp-guest-actions">
              <button type="button" class="drawer-btn-primary full-width" onclick="openAuthFromCompanion()">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle; margin-right: 4px;">login</span> <?php echo $is_en ? 'Sign In / Register' : 'შესვლა / რეგისტრაცია'; ?>
              </button>
              <button type="button" class="drawer-btn-secondary full-width" onclick="openVolunteerRegistrationFromCompanion()" style="margin-top: 10px;">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle; margin-right: 4px;">volunteer_activism</span> <?php echo $is_en ? 'Become a volunteer' : 'გავხდე მოხალისე'; ?>
              </button>
            </div>
          </div>

          <!-- Case C: Volunteer Info Card (If volunteer opens this view) -->
          <div class="drawer-companion-volunteer-card" id="drawer-companion-volunteer-card" style="display: none;">
            <div class="drawer-comp-vol-box">
              <span class="drawer-comp-card-badge" style="background: rgba(34, 197, 94, 0.12); color: #15803d; border-color: rgba(34, 197, 94, 0.25);"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; vertical-align: middle; color: #16a34a; margin-right: 3px;">check_circle</span> <?php echo $is_en ? 'Volunteer Area' : 'მოხალისის ზონა'; ?></span>
              <h3 style="margin: 12px 0 6px; font-size: 1.15rem; font-weight: 700; color: var(--text, #171717); font-family: var(--font-firago);">
                <?php echo $is_en ? 'You are logged in as a Volunteer' : 'თქვენ ავტორიზებული ხართ როგორც მოხალისე'; ?>
              </h3>
              <p style="font-size: 0.86rem; color: #737373; line-height: 1.5; margin-bottom: 16px;">
                <?php echo $is_en 
                  ? 'Volunteer companions fulfill escort requests submitted by members with disabilities. You can browse, accept and manage escort missions directly in your personal Cabinet!' 
                  : 'მოხალისე მეგზურები ასრულებენ შშმ პირების მიერ გამოგზავნილ მოთხოვნებს. თქვენი აქტიური და ახალი მისიების სანახავად გადადით პირად კაბინეტში!'; ?>
              </p>
              <button type="button" class="drawer-btn-primary full-width" onclick="switchDrawerView('cabinet')">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle; margin-right: 4px;">assignment</span> <?php echo $is_en ? 'Open Cabinet & View Missions' : 'პირად კაბინეტში გადასვლა (მისიები)'; ?>
              </button>
            </div>
          </div>

          <!-- Member Area (Pre-selected card + Picker card + Form with My Location) -->
          <div id="drawer-companion-member-area">
            <!-- Case A: Prominent Pre-selected Destination Card -->
            <div class="drawer-companion-selected-card" id="drawer-companion-selected-card" style="display: none;">
              <div class="drawer-comp-card-top">
                <span class="drawer-comp-card-badge"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; margin-right: 4px;">my_location</span> <?php echo $is_en ? 'Selected Destination' : 'არჩეული დანიშნულება'; ?></span>
                <button type="button" class="drawer-comp-change-btn" onclick="clearCompanionSelectedPlace()">
                  <?php echo $is_en ? 'Change Venue ↺' : 'ობიექტის შეცვლა ↺'; ?>
                </button>
              </div>
              <h4 class="drawer-comp-card-title" id="drawer-companion-place-name"></h4>
              <div class="drawer-comp-card-addr" id="drawer-companion-place-addr"></div>
            </div>

            <!-- Case B: Destination Selector Card (When opened from menu without place pre-selected) -->
            <div class="drawer-companion-picker-card" id="drawer-companion-picker-card">
              <div class="drawer-comp-pick-header">
                <span class="drawer-comp-pick-icon"><span class="material-symbols-rounded" aria-hidden="true">my_location</span></span>
                <div>
                  <h4 class="drawer-comp-pick-title"><?php echo $is_en ? 'Where do you want to go?' : 'სად გსურთ წასვლა?'; ?></h4>
                  <p class="drawer-comp-pick-sub"><?php echo $is_en ? 'Choose a venue from the list or on the map' : 'აირჩიეთ ობიექტი სიიდან ან რუკაზე'; ?></p>
                </div>
              </div>

              <div class="drawer-form-group" style="margin-top: 10px;">
                <label class="drawer-form-label"><?php echo $is_en ? 'Choose Venue from Catalog:' : 'აირჩიეთ ობიექტი კატალოგიდან:'; ?></label>
                <div class="drawer-comp-venue-dropdown" id="drawer-comp-venue-dropdown">
                  <button type="button" class="drawer-comp-venue-trigger" id="drawer-comp-venue-trigger" aria-expanded="false" aria-controls="drawer-comp-venue-list" onclick="toggleCompanionVenueList()">
                    <span><?php echo $is_en ? 'Choose a venue' : 'აირჩიეთ ობიექტი'; ?></span>
                    <span class="material-symbols-rounded" aria-hidden="true">expand_more</span>
                  </button>
                  <div class="drawer-comp-venue-list" id="drawer-comp-venue-list" role="region" aria-label="<?php echo $is_en ? 'Available venues' : 'ობიექტების სია'; ?>" onscroll="loadCompanionVenueListOnScroll(this)" hidden></div>
                </div>
              </div>

              <button type="button" class="drawer-comp-browse-btn" onclick="browsePlacesForCompanion()" aria-label="<?php echo $is_en ? 'Choose a venue on the map' : 'ობიექტის არჩევა რუკაზე'; ?>">
                <div class="apple-rail-item-icon drawer-comp-browse-icon-wrap" aria-hidden="true">
                  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-5.4-7-11a7 7 0 0 1 14 0c0 5.6-7 11-7 11z"></path><circle cx="12" cy="10" r="2.5"></circle></svg>
                </div> <?php echo $is_en ? 'Choose on map' : 'რუკაზე არჩევა'; ?>
              </button>
            </div>

            <div class="drawer-section-card">
              <div class="drawer-section-title">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">volunteer_activism</span>
                <h4><?php echo $is_en ? 'Volunteer Companion Support' : 'მოხალისე მეგზურის გამოძახება'; ?></h4>
              </div>
              <p class="drawer-section-desc"><?php echo $is_en ? 'A verified volunteer will accompany you safely to your destination.' : 'შემოწმებული მოხალისე მეგზური დაგეხმარებათ დანიშნულების ადგილამდე უსაფრთხოდ გადაადგილებაში.'; ?></p>
            </div>

            <form id="drawer-companion-form" novalidate onsubmit="submitCompanionRequestFromDrawer(event)" class="drawer-form drawer-companion-wizard">
<input type="hidden" id="drawer-req-place-id" value="">
<div id="drawer-trip-feedback" role="alert" hidden></div>
<div class="drawer-wizard-progress"><div><span id="drawer-req-step-count"></span><span id="drawer-req-step-name"></span></div><i><b id="drawer-req-progress"></b></i>
  <ol class="companion-step-track" aria-label="<?php echo $is_en ? 'Request steps' : 'მოთხოვნის ნაბიჯები'; ?>">
    <?php $drawerStepLabels = $is_en ? ['Places', 'Friends', 'Time', 'Help', 'Needs', 'Contact', 'Review'] : ['ადგილები', 'მეგობრები', 'დრო', 'დახმარება', 'საჭიროებები', 'კონტაქტი', 'შეჯამება']; foreach ($drawerStepLabels as $stepIndex => $stepLabel): ?>
    <li data-step="<?php echo $stepIndex + 1; ?>"<?php echo $stepIndex === 0 ? ' class="is-current" aria-current="step"' : ''; ?>><span class="companion-step-number"><?php echo $stepIndex + 1; ?></span><span class="companion-step-label"><?php echo $stepLabel; ?></span></li>
    <?php endforeach; ?>
  </ol>
</div>

<section class="drawer-req-step active" data-drawer-step="1">
 <div class="drawer-req-icon"><span class="material-symbols-rounded">location_on</span></div><h4><?php echo $is_en?'Where do you want to go?':'სად გინდა წასვლა?'; ?></h4>
 <div id="drawer-trip-stops" class="drawer-trip-stops"></div>
 <div class="drawer-trip-place-actions"><button type="button" class="drawer-btn-secondary" id="drawer-trip-add-stop"><?php echo $is_en?'Choose places':'ობიექტების არჩევა'; ?></button><button type="button" class="drawer-btn-secondary" onclick="browsePlacesForCompanion()"><?php echo $is_en?'Choose on map':'რუკაზე არჩევა'; ?></button></div>
</section>

<section class="drawer-req-step" data-drawer-step="2">
 <div class="drawer-req-icon"><span class="material-symbols-rounded">person</span></div><h4><?php echo $is_en?'Who are you going with?':'ვისთან ერთად მიდიხარ?'; ?></h4>
 <input type="hidden" id="drawer-req-company" value="alone">
 <div class="drawer-trip-company" role="radiogroup" aria-label="<?php echo $is_en?'Travel company':'თანამგზავრები'; ?>">
 <label><input type="radio" name="drawer-trip-company" value="alone" checked><span><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg><strong><?php echo $is_en?'Going alone':'მივდივარ მარტო'; ?></strong></span></label>
 <label><input type="radio" name="drawer-trip-company" value="friends"><span><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 4v2"/></svg><strong><?php echo $is_en?'With friends':'მეგობრებთან ერთად'; ?></strong></span></label>
 </div>
 <div id="drawer-trip-friends" hidden><div id="drawer-trip-people"></div><label class="drawer-form-label" for="drawer-req-friend-search"><?php echo $is_en?'Find a friend or member with a disability':'მოძებნე მეგობარი ან საიტის შშმ წევრი'; ?></label><input type="search" id="drawer-req-friend-search" class="drawer-form-input" autocomplete="off" placeholder="<?php echo $is_en?'Enter a name':'ჩაწერე სახელი'; ?>"><div id="drawer-trip-friend-results" aria-live="polite"></div></div>
</section>

<section class="drawer-req-step" data-drawer-step="3">
 <div class="drawer-req-icon"><span class="material-symbols-rounded">calendar_month</span></div><h4><?php echo $is_en?'When are you planning to go?':'როდის გეგმავთ წასვლას?'; ?></h4><p><?php echo $is_en?'Choose the date, start and end times.':'აირჩიეთ თარიღი, დაწყებისა და დასრულების დრო.'; ?></p>
 <div class="drawer-form-group"><div class="drawer-pickup-label-row"><label class="drawer-form-label" for="drawer-req-pickup"><?php echo $is_en?'Meeting address':'საწყისი მისამართი'; ?></label><button type="button" class="drawer-pickup-geo-btn" id="drawer-pickup-geo-btn" onclick="useCurrentLocationForPickup()"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><circle cx="12" cy="12" r="8"></circle><line x1="12" y1="2" x2="12" y2="4"></line><line x1="12" y1="20" x2="12" y2="22"></line><line x1="2" y1="12" x2="4" y2="12"></line><line x1="20" y1="12" x2="22" y2="12"></line></svg><?php echo $is_en?'My location':'ჩემი ლოკაცია'; ?></button></div><input type="text" id="drawer-req-pickup" class="drawer-form-input" placeholder="<?php echo $is_en?'e.g. Rustaveli Metro entrance':'მაგ. მეტრო რუსთაველის შესასვლელი'; ?>" required></div>
 <div class="drawer-form-row"><div class="drawer-form-group"><label class="drawer-form-label"><?php echo $is_en?'Date':'თარიღი'; ?></label><input type="date" id="drawer-req-date" class="drawer-form-input" required></div><div class="drawer-form-group"><label class="drawer-form-label"><?php echo $is_en?'Start':'დაწყება'; ?></label><input type="time" id="drawer-req-start-time" class="drawer-form-input" value="14:00" required onchange="updateDrawerCompanionDuration()"></div><div class="drawer-form-group"><label class="drawer-form-label"><?php echo $is_en?'End':'დასრულება'; ?></label><input type="time" id="drawer-req-end-time" class="drawer-form-input" value="16:00" required onchange="updateDrawerCompanionDuration()"></div></div>
 <div id="drawer-req-duration-banner"><span><span class="material-symbols-rounded">schedule</span><?php echo $is_en?'Duration':'ხანგრძლივობა'; ?></span><strong id="drawer-req-duration-value"></strong></div>
</section>

<section class="drawer-req-step" data-drawer-step="4">
 <div class="drawer-req-icon"><span class="material-symbols-rounded">volunteer_activism</span></div><h4><?php echo $is_en?'How can a companion help?':'რაში დაგეხმაროს მეგზური?'; ?></h4><p><?php echo $is_en?'Choose the closest option; you can add details on the next step.':'აირჩიეთ ყველაზე შესაბამისი ვარიანტი — დეტალებს შემდეგ ნაბიჯზე დაამატებთ.'; ?></p>
 <div class="drawer-form-group"><label class="drawer-form-label"><?php echo $is_en?'Where do you need a companion?':'სად გჭირდება მეგზური?'; ?></label><select id="drawer-req-guide-scope" hidden aria-hidden="true" tabindex="-1"><option value="whole"><?php echo $is_en?'For the whole route':'მთელ მარშრუტზე'; ?></option><option value="stop"><?php echo $is_en?'At specific places':'კონკრეტულ ადგილზე'; ?></option></select><div class="drawer-assistance-cards drawer-assistance-scope" role="radiogroup" aria-label="<?php echo $is_en?'Companion assistance':'მეგზურის თანხლება'; ?>"><label><input type="radio" name="drawer-guide-scope-choice" value="whole" checked><span><span class="material-symbols-rounded" aria-hidden="true">route</span><?php echo $is_en?'For the whole route':'მთელ მარშრუტზე'; ?></span></label><label><input type="radio" name="drawer-guide-scope-choice" value="stop"><span><span class="material-symbols-rounded" aria-hidden="true">location_on</span><?php echo $is_en?'At specific places':'კონკრეტულ ადგილზე'; ?></span></label></div></div>
 <div id="drawer-trip-assistance" hidden></div>
 <div class="drawer-form-group drawer-assistance-type-group"><label class="drawer-form-label"><?php echo $is_en?'What assistance do you need?':'რაში დაგეხმაროს მეგზური?'; ?></label><select id="drawer-req-type" hidden aria-hidden="true" tabindex="-1"><option value="wheelchair"><?php echo $is_en?'Wheelchair escort':'ეტლით გადაადგილების თანხლება'; ?></option><option value="sight"><?php echo $is_en?'Visual navigation':'მხედველობის ასისტენცია და ნავიგაცია'; ?></option><option value="physical"><?php echo $is_en?'Physical support':'ფიზიკური დახმარება და საფეხურები'; ?></option><option value="social"><?php echo $is_en?'Communication support':'კომუნიკაცია და სოციალიზაცია'; ?></option><option value="" selected></option></select><div class="drawer-assistance-cards" role="radiogroup" aria-label="<?php echo $is_en?'Assistance type':'დახმარების ტიპი'; ?>"><?php foreach (['wheelchair'=>['accessible','ეტლით გადაადგილების თანხლება','Wheelchair escort'],'sight'=>['visibility','მხედველობის ასისტენცია და ნავიგაცია','Visual navigation'],'physical'=>['directions_walk','ფიზიკური დახმარება და საფეხურები','Physical support'],'social'=>['forum','კომუნიკაცია და სოციალიზაცია','Communication support']] as $key=>$choice): ?><label><input type="radio" name="drawer-assistance-choice" value="<?php echo $key; ?>"><span><span class="material-symbols-rounded" aria-hidden="true"><?php echo $choice[0]; ?></span><?php echo $is_en?$choice[2]:$choice[1]; ?></span></label><?php endforeach; ?></div></div>
</section>

<section class="drawer-req-step" data-drawer-step="5">
 <div class="drawer-req-icon"><span class="material-symbols-rounded">accessibility_new</span></div><h4><?php echo $is_en?'What should the companion know in advance?':'რა უნდა იცოდეს მეგზურმა წინასწარ?'; ?></h4><p><?php echo $is_en?'These answers help the companion prepare for your needs.':'ეს პასუხები მეგზურს თქვენთვის უკეთ მომზადებაში დაეხმარება.'; ?></p>
 <div class="drawer-req-grid"><label><?php echo $is_en?'Communication language':'კომუნიკაციის ენა'; ?><select id="drawer-req-language" class="drawer-form-select"><option value="ka"><?php echo $is_en?'Georgian':'ქართული'; ?></option><option value="en">English</option><option value="ru"><?php echo $is_en?'Russian':'რუსული'; ?></option><option value="other"><?php echo $is_en?'Other':'სხვა'; ?></option></select></label><label><?php echo $is_en?'Wheelchair type':'ეტლის ტიპი'; ?><div class="a11y-need-select"><span class="a11y-icon" data-a11y-icon="wheelchair" aria-hidden="true"></span><select id="drawer-req-wheelchair" class="drawer-form-select"><option value="none"><?php echo $is_en?'I do not use one':'არ ვიყენებ'; ?></option><option value="manual"><?php echo $is_en?'Manual':'მექანიკური'; ?></option><option value="electric"><?php echo $is_en?'Electric':'ელექტრო'; ?></option></select></div></label><label><span class="companion-vehicle-label"><span class="a11y-icon" data-a11y-icon="wheelchair" aria-hidden="true"></span><?php echo $is_en?'Vehicle':'ავტომობილი'; ?></span><select id="drawer-req-vehicle" class="drawer-form-select"><option value="no"><?php echo $is_en?'Not needed':'არ მჭირდება'; ?></option><option value="yes"><?php echo $is_en?'Needed':'მჭირდება'; ?></option></select></label><label><?php echo $is_en?'Assistance animal':'დამხმარე ცხოველი'; ?><select id="drawer-req-animal" class="drawer-form-select"><option value="no"><?php echo $is_en?'No':'არა'; ?></option><option value="yes"><?php echo $is_en?'Will accompany me':'თან მახლავს'; ?></option></select></label><label class="wide"><?php echo $is_en?'Sign language':'ჟესტური ენის ცოდნა'; ?><div class="a11y-need-select"><span class="a11y-icon" data-a11y-icon="hands-asl-interpreting" aria-hidden="true"></span><select id="drawer-req-sign" class="drawer-form-select"><option value="no"><?php echo $is_en?'Not needed':'არ მჭირდება'; ?></option><option value="preferred"><?php echo $is_en?'Preferred':'სასურველია'; ?></option><option value="required"><?php echo $is_en?'Required':'აუცილებელია'; ?></option></select></div></label></div>
 <fieldset class="drawer-prep-options"><legend><?php echo $is_en?'What should the companion prepare for?':'რაში სჯობს მეგზური მოემზადოს?'; ?></legend><div class="drawer-prep-grid">
  <label class="drawer-prep-choice"><input type="checkbox" id="drawer-req-prep-slow-pace" name="drawer-req-prep" value="slow-pace"><span><?php echo $is_en?'Move at a slower pace':'ნელი ტემპით გადაადგილება'; ?></span></label>
  <label class="drawer-prep-choice"><input type="checkbox" id="drawer-req-prep-breaks" name="drawer-req-prep" value="breaks"><span><?php echo $is_en?'Take breaks along the way':'გზად შესვენებები'; ?></span></label>
  <label class="drawer-prep-choice"><input type="checkbox" id="drawer-req-prep-avoid-stairs" name="drawer-req-prep" value="avoid-stairs"><span><?php echo $is_en?'Avoid stairs':'კიბეების არიდება'; ?></span></label>
  <label class="drawer-prep-choice"><input type="checkbox" id="drawer-req-prep-transport" name="drawer-req-prep" value="transport"><span><?php echo $is_en?'Help with public transport':'ტრანსპორტში დახმარება'; ?></span></label>
  <label class="drawer-prep-choice"><input type="checkbox" id="drawer-req-prep-quiet" name="drawer-req-prep" value="quiet"><span><?php echo $is_en?'Avoid noisy places':'ხმაურიანი ადგილების არიდება'; ?></span></label>
  <label class="drawer-prep-choice"><input type="checkbox" id="drawer-req-prep-contact" name="drawer-req-prep" value="contact"><span><?php echo $is_en?'Contact me before meeting':'შეხვედრამდე დაკავშირება'; ?></span></label>
 </div></fieldset>
</section>

<section class="drawer-req-step" data-drawer-step="6">
 <div class="drawer-req-icon"><span class="material-symbols-rounded">contact_phone</span></div><h4><?php echo $is_en?'How should we contact you?':'როგორ დაგიკავშირდეთ?'; ?></h4><p><?php echo $is_en?'Choose the easiest contact method and add anything helpful.':'აირჩიეთ მოსახერხებელი საკონტაქტო გზა და დაამატეთ საჭირო დეტალები.'; ?></p>
 <div class="drawer-req-grid"><label><?php echo $is_en?'Your name':'თქვენი სახელი'; ?><input type="text" id="drawer-req-name" class="drawer-form-input" required></label><label><?php echo $is_en?'Phone':'ტელეფონი'; ?><input type="tel" id="drawer-req-phone" class="drawer-form-input" inputmode="tel" required></label><label><?php echo $is_en?'Contact method':'დაკავშირება'; ?><span class="drawer-contact-select-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72l.4 2.8a2 2 0 0 1-.57 1.7L7.6 9.55a16 16 0 0 0 6 6l1.33-1.33a2 2 0 0 1 1.7-.57l2.8.4A2 2 0 0 1 21 16z"/></svg><select id="drawer-req-contact" class="drawer-form-select"><option value="call"><?php echo $is_en?'Phone call':'ზარი'; ?></option><option value="sms">SMS</option><option value="chat"><?php echo $is_en?'Platform chat':'საიტის ჩატი'; ?></option></select></span></label><label><?php echo $is_en?'Priority':'პრიორიტეტი'; ?><span class="drawer-contact-select-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/></svg><select id="drawer-req-urgency" class="drawer-form-select"><option value="normal"><?php echo $is_en?'Regular request':'ჩვეულებრივი'; ?></option><option value="soon"><?php echo $is_en?'Soon':'სასწრაფოდ მჭირდება'; ?></option><option value="urgent"><?php echo $is_en?'Urgent':'გადაუდებელი'; ?></option></select></span></label><label class="wide"><?php echo $is_en?'Anything else the companion should know?':'კიდევ რა უნდა იცოდეს მეგზურმა?'; ?><textarea id="drawer-req-notes" class="drawer-form-textarea" rows="3" placeholder="<?php echo $is_en?'For example: stairs, a meeting landmark, sensory needs…':'მაგალითად: კიბე, შეხვედრის ორიენტირი, სენსორული საჭიროება…'; ?>"></textarea></label></div>
</section>

<section class="drawer-req-step" data-drawer-step="7">
 <div class="drawer-req-icon ok"><span class="material-symbols-rounded">task_alt</span></div><h4><?php echo $is_en?'Does everything look right?':'ყველაფერი სწორია?'; ?></h4><p><?php echo $is_en?'Review the details. You can go back and change any answer.':'გადაამოწმეთ ინფორმაცია. უკან დაბრუნება და პასუხების შეცვლა შეგიძლიათ.'; ?></p><div id="drawer-req-review"></div><div class="drawer-req-private"><span class="material-symbols-rounded">shield_lock</span><?php echo $is_en?'If you choose a call or SMS, only the confirmed companion will see your phone number.':'თუ ზარს ან SMS-ს აირჩევთ, ნომერს მხოლოდ დადასტურებული მეგზური დაინახავს.'; ?></div>
</section>

<div class="drawer-req-actions"><button type="button" class="drawer-btn-secondary" id="drawer-req-back" onclick="changeDrawerCompanionStep(-1)"><?php echo $is_en?'Back':'უკან'; ?></button><button type="button" class="drawer-btn-primary" id="drawer-req-next" onclick="changeDrawerCompanionStep(1)"><?php echo $is_en?'Continue':'შემდეგი'; ?></button><button type="submit" class="drawer-btn-primary" id="drawer-req-submit"><?php echo $is_en?'Send request':'მოთხოვნის გაგზავნა'; ?></button></div>
</form>
          </div>
        </div>
      </div>

      
<style>
/* Keep conditional fields and destination cards hidden inside the shared wizard. */
#drawer-companion-form [hidden]{display:none!important}
#drawer-companion-form #drawer-companion-picker-card[style*="display: none"]{display:none!important}
.drawer-trip-destinations{display:grid;gap:8px;text-align:left}
#drawer-trip-friends{text-align:left;margin-bottom:14px}
#drawer-req-guide-stop{margin-top:8px}
.drawer-req-private[hidden]{display:none!important}
.drawer-companion-wizard{background:var(--card-bg);border-radius:18px;padding:16px}.drawer-wizard-progress{margin-bottom:16px}.drawer-wizard-progress>div{display:flex;justify-content:space-between;font-size:.72rem;font-weight:600;color:var(--text-light);margin-bottom:7px}.drawer-wizard-progress i{display:block;height:5px;border-radius:9px;overflow:hidden;background:var(--background)}.drawer-wizard-progress b{display:block;height:100%;width:16.66%;background:linear-gradient(90deg,var(--primary),#22c55e);transition:width .2s}
.drawer-req-step{display:none}.drawer-req-step.active{display:block;animation:drawerStep .18s ease}.drawer-req-step h4{margin:8px 0 5px;font-size:1rem;color:var(--heading)}.drawer-req-step>p{margin:0 0 15px;font-size:.79rem;line-height:1.5;color:var(--text-light)}.drawer-req-icon{width:40px;height:40px;border-radius:13px;display:grid;place-items:center;color:var(--primary);background:rgba(2,132,199,.09)}.drawer-req-icon.ok{color:#16a34a;background:rgba(34,197,94,.1)}
#drawer-companion-form .drawer-prep-options{border:0;margin:14px 0 0;padding:0}#drawer-companion-form .drawer-prep-options legend{padding:0 0 8px;font-size:.75rem;font-weight:700;color:var(--heading)}#drawer-companion-form .drawer-prep-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#drawer-companion-form .drawer-prep-choice{display:flex;flex-direction:row;align-items:center;gap:9px;min-height:42px;padding:8px 10px;border:1px solid var(--border);border-radius:11px;background:var(--card-bg);font-size:.73rem;line-height:1.3;color:var(--heading);cursor:pointer}#drawer-companion-form .drawer-prep-choice:has(input:checked){border-color:var(--primary);background:rgba(2,132,199,.07)}#drawer-companion-form .drawer-prep-choice input{appearance:auto!important;flex:none!important;width:17px!important;min-width:17px!important;max-width:17px!important;height:17px!important;min-height:17px!important;max-height:17px!important;margin:0!important;accent-color:var(--primary)}#drawer-companion-form .drawer-prep-choice span{min-width:0}#drawer-companion-form .drawer-prep-choice:focus-within{outline:2px solid var(--primary);outline-offset:2px}@media(max-width:520px){#drawer-companion-form .drawer-prep-grid{grid-template-columns:1fr}}
.drawer-req-grid{display:grid;grid-template-columns:1fr 1fr;gap:11px}.drawer-req-grid label{display:flex;flex-direction:column;gap:5px;font-size:.72rem;font-weight:600;color:var(--text-light)}.drawer-req-grid .wide{grid-column:1/-1}.drawer-companion-wizard input,.drawer-companion-wizard select,.drawer-companion-wizard textarea{font-size:16px!important}.drawer-req-actions{display:flex;gap:8px;margin-top:16px;position:sticky;bottom:-16px;background:var(--card-bg);padding:10px 0 2px}.drawer-req-actions button{min-height:42px;flex:1;border-radius:12px}.drawer-req-actions #drawer-req-next,.drawer-req-actions #drawer-req-submit{flex:1.6}#drawer-req-submit{display:none}
#drawer-req-review{display:grid;gap:7px}.drawer-review-row{background:var(--background);border-radius:11px;padding:9px 11px;display:flex;flex-direction:column;gap:2px}.drawer-review-row small{font-size:.66rem;color:var(--text-light)}.drawer-review-row strong{font-size:.76rem;color:var(--heading);line-height:1.4}.drawer-req-private{display:flex;gap:6px;align-items:center;margin-top:10px;padding:8px 10px;border-radius:10px;background:rgba(34,197,94,.08);font-size:.68rem;color:var(--text-light)}.drawer-req-private span{color:#16a34a;font-size:18px}@keyframes drawerStep{from{opacity:0;transform:translateX(6px)}to{opacity:1;transform:none}}@media(max-width:520px){.drawer-req-grid{grid-template-columns:1fr}.drawer-req-grid .wide{grid-column:auto}.drawer-companion-wizard{padding:13px}}

/* Compact symmetric companion request UI */
#drawer-companion-member-area{display:flex;flex-direction:column;gap:10px}
#drawer-companion-member-area>.drawer-section-card{display:none!important}
.drawer-companion-picker-card,.drawer-companion-selected-card{margin:0!important;padding:12px 14px!important;border:0!important;border-radius:16px!important;background:var(--background,#f5f7fa)!important;box-shadow:none!important}
.drawer-comp-pick-header{display:flex!important;align-items:center!important;gap:9px!important;margin:0 0 9px!important}
.drawer-comp-pick-icon{width:34px!important;height:34px!important;min-width:34px!important;border-radius:11px!important;display:grid!important;place-items:center!important}
.drawer-comp-pick-icon .material-symbols-rounded{font-size:19px!important}
.drawer-comp-pick-title{margin:0!important;font-size:.88rem!important;line-height:1.2!important;font-weight:700!important}
.drawer-comp-pick-sub{display:none!important}
.drawer-companion-picker-card .drawer-form-group{margin:0 0 7px!important}
.drawer-companion-picker-card .drawer-form-label{font-size:.68rem!important;margin:0 0 4px!important}
.drawer-companion-picker-card .drawer-form-select,.drawer-companion-picker-card .drawer-form-input{height:42px!important;min-height:42px!important;border-radius:12px!important;padding:0 12px!important;background:var(--card-bg,#fff)!important}
.drawer-comp-pick-divider{height:1px!important;margin:7px 0!important;background:var(--border,#e5e7eb)!important}
.drawer-comp-pick-divider span{display:none!important}
.drawer-comp-browse-btn{width:100%!important;min-height:38px!important;margin-top:1px!important;border-radius:11px!important;font-size:.76rem!important}
.drawer-companion-selected-card .drawer-comp-card-top{margin-bottom:5px!important}
.drawer-companion-selected-card .drawer-comp-card-title{font-size:.9rem!important;margin:0 0 3px!important}
.drawer-companion-selected-card .drawer-comp-card-addr{font-size:.72rem!important}
.drawer-companion-wizard{margin:0!important;padding:14px!important;border:0!important;border-radius:16px!important;box-shadow:none!important}
.drawer-wizard-progress{margin:0 0 14px!important}
.drawer-wizard-progress>div{align-items:center!important;font-size:.69rem!important;margin-bottom:6px!important}
.drawer-wizard-progress i{height:4px!important}
.drawer-req-step{min-height:190px!important;text-align:center!important}
.drawer-req-icon{width:38px!important;height:38px!important;margin:0 auto 8px!important;border-radius:12px!important}
.drawer-req-icon .material-symbols-rounded{font-size:21px!important}
.drawer-req-step h4{margin:0 0 14px!important;font-size:1rem!important;line-height:1.35!important;text-align:center!important}
.drawer-req-step>p{display:none!important}
.drawer-req-step .drawer-form-group,.drawer-req-step .drawer-req-grid{text-align:left!important}
.drawer-pickup-label-row{min-height:24px!important;align-items:center!important}
.drawer-pickup-geo-btn{min-height:32px!important;padding:5px 9px!important;border-radius:10px!important;font-size:.68rem!important;white-space:nowrap!important}
.drawer-pickup-geo-btn .material-symbols-rounded{font-size:16px!important}
.drawer-companion-wizard .drawer-form-label,.drawer-req-grid label{font-size:.7rem!important;line-height:1.3!important}
.drawer-companion-wizard input,.drawer-companion-wizard select{height:44px!important;min-height:44px!important;border-radius:12px!important}
.drawer-companion-wizard textarea{min-height:78px!important;border-radius:12px!important}
.drawer-req-grid{gap:10px!important}
#drawer-req-duration-banner{margin:9px 0!important;padding:9px 11px!important;border-radius:11px!important}
.drawer-req-actions{gap:9px!important;margin-top:13px!important;padding:10px 0 1px!important}
.drawer-req-actions button{height:44px!important;min-height:44px!important;border-radius:12px!important;font-size:.8rem!important;font-weight:700!important}
.drawer-req-actions #drawer-req-back{max-width:38%!important}
#drawer-req-review{grid-template-columns:1fr 1fr!important;text-align:left!important;gap:8px!important}
.drawer-review-row{min-height:54px!important;justify-content:flex-start!important;padding:8px 10px!important}
.drawer-req-private{justify-content:center!important;text-align:left!important}
@media(max-width:520px){#drawer-companion-member-area{gap:8px}.drawer-companion-picker-card,.drawer-companion-selected-card{padding:10px 12px!important}.drawer-companion-wizard{padding:12px!important}.drawer-req-step{min-height:170px!important}.drawer-req-grid{grid-template-columns:1fr 1fr!important}.drawer-req-grid .wide{grid-column:1/-1!important}.drawer-req-step h4{margin-bottom:12px!important}.drawer-companion-wizard .drawer-form-label,.drawer-req-grid label{font-size:.66rem!important}}
@media(max-width:380px){.drawer-req-grid{grid-template-columns:1fr!important}.drawer-req-grid .wide{grid-column:auto!important}#drawer-req-review{grid-template-columns:1fr!important}}

/* Final compact alignment polish */
.drawer-companion-picker-card{display:grid!important;grid-template-columns:minmax(0,1fr) 42px!important;gap:8px!important;align-items:end!important}
.drawer-companion-picker-card .drawer-comp-pick-header,.drawer-companion-picker-card>.drawer-form-group:first-of-type{grid-column:1/-1!important}
.drawer-companion-picker-card .drawer-comp-pick-header{margin:0!important}
.drawer-companion-picker-card .drawer-form-label{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}
.drawer-companion-picker-card .drawer-comp-pick-divider{display:none!important}
.drawer-companion-picker-card>.drawer-form-group{margin:0!important;min-width:0!important}
.drawer-companion-picker-card .drawer-comp-browse-btn{width:42px!important;height:42px!important;min-height:42px!important;margin:0!important;padding:0!important;font-size:0!important;display:grid!important;place-items:center!important}
.drawer-companion-picker-card .drawer-comp-browse-btn .material-symbols-rounded{font-size:19px!important;margin:0!important}
.drawer-pickup-label-row{display:grid!important;grid-template-columns:minmax(0,1fr) 38px!important;gap:8px!important}
.drawer-pickup-geo-btn{width:38px!important;min-width:38px!important;height:34px!important;padding:0!important;font-size:0!important;display:grid!important;place-items:center!important}
.drawer-pickup-geo-btn .material-symbols-rounded{font-size:18px!important;margin:0!important}

/* Explicit picker grid placement */
.drawer-companion-picker-card>.drawer-comp-pick-header{grid-column:1/-1!important;grid-row:1!important}
.drawer-companion-picker-card>.drawer-form-group:nth-child(2){grid-column:1/-1!important;grid-row:2!important}
.drawer-companion-picker-card>.drawer-form-group:nth-child(4){grid-column:1!important;grid-row:3!important}
.drawer-companion-picker-card>.drawer-comp-browse-btn{grid-column:2!important;grid-row:3!important}

/* Companion wizard UI correction 2026-09-18 */
#drawer-companion-selected-card:not([style*="display: none"])+#drawer-companion-picker-card{display:none!important}
.drawer-companion-picker-card .drawer-comp-browse-btn,
.drawer-pickup-geo-btn{overflow:hidden!important;color:var(--primary)!important;background:rgba(2,132,199,.09)!important;border:0!important;box-shadow:none!important}
.drawer-pickup-geo-btn .material-symbols-rounded{display:none!important}
.drawer-companion-picker-card .drawer-comp-browse-btn::before{content:none!important}
.drawer-pickup-geo-btn::before{content:none!important}
.drawer-pickup-geo-btn{font-size:0!important;line-height:0!important}
.drawer-companion-picker-card .drawer-comp-browse-btn svg,.drawer-pickup-geo-btn svg{display:block!important;width:20px!important;height:20px!important;flex:0 0 20px!important;color:var(--primary)!important}
.drawer-companion-picker-card .drawer-comp-browse-btn img{display:block!important;width:20px!important;height:20px!important;min-width:20px!important;opacity:1!important;visibility:visible!important}
.drawer-req-step[data-drawer-step="3"] .drawer-form-row{display:grid!important;grid-template-columns:1fr 1fr!important;gap:10px!important;align-items:end!important}
.drawer-req-step[data-drawer-step="3"] .drawer-form-row>.drawer-form-group{min-width:0!important;margin:0!important}
.drawer-req-step[data-drawer-step="3"] .drawer-form-row>.drawer-form-group:first-child{grid-column:1/-1!important}
.drawer-req-step[data-drawer-step="3"] input[type="date"],
.drawer-req-step[data-drawer-step="3"] input[type="time"]{width:100%!important;min-width:0!important}
#drawer-req-duration-banner{display:flex!important;align-items:center!important;justify-content:center!important;gap:7px!important;min-height:38px!important}
#drawer-req-duration-banner>span{display:inline-flex!important;align-items:center!important;gap:4px!important}
@media(max-width:380px){.drawer-req-step[data-drawer-step="3"] .drawer-form-row{grid-template-columns:1fr!important}.drawer-req-step[data-drawer-step="3"] .drawer-form-row>.drawer-form-group:first-child{grid-column:auto!important}}
/* Clear, compact route stops in the final request review. */
#drawer-view-companion .drawer-review-route { gap: 8px !important; }
#drawer-view-companion .drawer-review-stop { display: grid; grid-template-columns: 18px minmax(0, 1fr); gap: 8px; align-items: start; }
#drawer-view-companion .drawer-review-stop > .material-symbols-rounded { font-size: 18px; color: var(--primary, #0284c7); margin-top: 3px; }
#drawer-view-companion .drawer-review-stop + .drawer-review-stop { border-top: 1px solid rgba(148, 163, 184, .15); padding-top: 8px; }
#drawer-view-companion .drawer-review-stop div { display: flex; flex-direction: column; min-width: 0; }
#drawer-view-companion .drawer-review-time-extra { font-size: 12px; font-weight: 400; line-height: 1.5; color: #526477; }
</style>

<style id="companion-readable-form-and-venue-list">
#drawer-view-companion,
#drawer-view-companion button,
#drawer-view-companion input,
#drawer-view-companion select,
#drawer-view-companion textarea {
  font-family: var(--font-firago), sans-serif !important;
}
#drawer-view-companion .drawer-comp-pick-title,
#drawer-view-companion .drawer-companion-selected-card .drawer-comp-card-title {
  font-size: 16px !important;
  line-height: 1.4 !important;
}
#drawer-view-companion .drawer-companion-selected-card .drawer-comp-card-addr {
  font-size: 13px !important;
  line-height: 1.5 !important;
  color: #475569 !important;
}
#drawer-view-companion .drawer-req-step h4 {
  font-size: 18px !important;
  line-height: 1.4 !important;
  overflow-wrap: normal !important;
}
#drawer-view-companion .drawer-companion-wizard .drawer-form-label,
#drawer-view-companion .drawer-req-grid label {
  font-size: 13px !important;
  line-height: 1.5 !important;
  font-weight: 600 !important;
  color: #475569 !important;
}
#drawer-view-companion .drawer-req-step :is(input, select, textarea) {
  font-size: 16px !important;
  line-height: 1.45 !important;
  font-weight: 500 !important;
  color: #182638 !important;
  text-align: left !important;
}
#drawer-view-companion .drawer-req-step :is(input, textarea)::placeholder {
  font-size: 14px !important;
  color: #64748b !important;
  opacity: 1 !important;
}
#drawer-view-companion .drawer-wizard-progress > div {
  font-size: 13px !important;
  line-height: 1.4 !important;
  color: #475569 !important;
}
#drawer-view-companion .drawer-review-row small,
#drawer-view-companion .drawer-req-private {
  font-size: 12px !important;
  line-height: 1.5 !important;
  color: #526477 !important;
}
#drawer-view-companion .drawer-review-row strong {
  font-size: 14px !important;
  line-height: 1.5 !important;
  overflow-wrap: anywhere !important;
}
#drawer-view-companion .drawer-req-actions button {
  font-size: .84rem !important;
  line-height: 1.3 !important;
  white-space: nowrap !important;
}
#drawer-view-companion #drawer-req-submit::before,
#drawer-view-companion #drawer-req-submit::after { content: none !important; }
#drawer-view-companion .drawer-comp-venue-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-height: 48px;
  padding: 10px 14px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #f8fafc;
  color: #182638;
  font-size: 16px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}
#drawer-view-companion .drawer-comp-venue-trigger .material-symbols-rounded {
  flex: 0 0 auto;
  font-size: 21px;
  transition: transform .15s ease;
}
#drawer-view-companion .drawer-comp-venue-trigger[aria-expanded="true"] .material-symbols-rounded { transform: rotate(180deg); }
#drawer-view-companion .drawer-comp-venue-list {
  max-height: 220px;
  margin-top: 6px;
  overflow-y: auto;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #fff;
  overscroll-behavior: contain;
}
#drawer-view-companion .drawer-comp-venue-list[hidden] { display: none !important; }
#drawer-view-companion .drawer-comp-venue-option {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  padding: 10px 12px;
  border: 0;
  border-bottom: 1px solid #eef2f6;
  background: transparent;
  color: #182638;
  text-align: left;
  cursor: pointer;
}
#drawer-view-companion .drawer-comp-venue-option:last-child { border-bottom: 0; }
#drawer-view-companion .drawer-comp-venue-option:hover,
#drawer-view-companion .drawer-comp-venue-option:focus-visible { background: #edf6fb; }
#drawer-view-companion .drawer-comp-venue-option strong { font-size: 14px; line-height: 1.35; font-weight: 600; }
#drawer-view-companion .drawer-comp-venue-option small { font-size: 12px; line-height: 1.35; color: #526477; }
body.dark-theme #drawer-view-companion .drawer-comp-venue-trigger,
body.dark-theme #drawer-view-companion .drawer-comp-venue-list { border-color: #3b4d5d; background: #202e3a; color: #f2f7fb; }
body.dark-theme #drawer-view-companion .drawer-comp-venue-option { color: #f2f7fb; border-color: #3b4d5d; }
body.dark-theme #drawer-view-companion .drawer-comp-venue-option:hover,
body.dark-theme #drawer-view-companion .drawer-comp-venue-option:focus-visible { background: #273746; }
body.dark-theme #drawer-view-companion .drawer-req-step :is(input, select, textarea),
body.dark-theme #drawer-view-companion .drawer-req-grid label { color: #f2f7fb !important; }
@media (max-width: 768px) {
  #drawer-view-companion #drawer-companion-form .companion-step-label {
    position: absolute !important;
    width: 1px !important;
    height: 1px !important;
    overflow: hidden !important;
    clip-path: inset(50%) !important;
    white-space: nowrap !important;
  }
  #drawer-view-companion #drawer-companion-form .companion-step-number {
    width: 29px;
    height: 29px;
    flex-basis: 29px;
    font-size: 13px;
  }
  #drawer-view-companion #drawer-companion-form .companion-step-track::before { top: 14px; }
}
</style>

<style id="companion-browse-exact-rail-style">
.drawer-companion-picker-card .drawer-comp-browse-btn {
  background: transparent !important;
  color: #475467 !important;
  overflow: visible !important;
}
.drawer-companion-picker-card .drawer-comp-browse-btn .drawer-comp-browse-icon-wrap {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 34px !important;
  height: 34px !important;
  min-width: 34px !important;
  border-radius: 10px !important;
  background: #f2f4f7 !important;
  color: #475467 !important;
  box-shadow: none !important;
  opacity: 1 !important;
  visibility: visible !important;
}
.drawer-companion-picker-card .drawer-comp-browse-btn .drawer-comp-browse-icon-wrap svg {
  display: block !important;
  width: 19px !important;
  height: 19px !important;
  min-width: 19px !important;
  fill: none !important;
  stroke: currentColor !important;
  color: inherit !important;
  opacity: 1 !important;
  visibility: visible !important;
}
body.dark-theme .drawer-companion-picker-card .drawer-comp-browse-btn {
  background: transparent !important;
}
body.dark-theme .drawer-companion-picker-card .drawer-comp-browse-btn .drawer-comp-browse-icon-wrap {
  background: rgba(255,255,255,.075) !important;
  color: #cbd5e1 !important;
}
</style>

<style id="companion-location-buttons-alignment">
.drawer-companion-picker-card .drawer-comp-browse-btn {
  align-self: center !important;
  transform: translateY(2px) !important;
}
.drawer-pickup-geo-btn {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 34px !important;
  min-width: 34px !important;
  height: 34px !important;
  min-height: 34px !important;
  padding: 0 !important;
  border: 0 !important;
  border-radius: 10px !important;
  background: #f2f4f7 !important;
  color: #475467 !important;
  box-shadow: none !important;
  transform: translateY(2px) !important;
}
.drawer-pickup-geo-btn svg {
  display: block !important;
  width: 19px !important;
  height: 19px !important;
  min-width: 19px !important;
  color: inherit !important;
  stroke: currentColor !important;
  opacity: 1 !important;
  visibility: visible !important;
  transform: translateX(2px) !important;
}
body.dark-theme .drawer-pickup-geo-btn {
  background: rgba(255,255,255,.075) !important;
  color: #cbd5e1 !important;
}
</style>

<style id="companion-address-input-type-scale">
#drawer-req-custom-destination,
#drawer-req-pickup {
  font-size: .78rem !important;
  line-height: 1.35 !important;
  font-weight: 400 !important;
}
#drawer-req-custom-destination::placeholder,
#drawer-req-pickup::placeholder {
  font-size: .78rem !important;
  line-height: 1.35 !important;
  font-weight: 400 !important;
  opacity: 1 !important;
}
</style>

<style id="companion-all-controls-type-scale">
.drawer-companion-wizard .drawer-req-step input,
.drawer-companion-wizard .drawer-req-step select,
.drawer-companion-wizard .drawer-req-step textarea {
  font-size: .78rem !important;
  line-height: 1.35 !important;
  font-weight: 400 !important;
}
.drawer-companion-wizard .drawer-req-step input::placeholder,
.drawer-companion-wizard .drawer-req-step textarea::placeholder {
  font-size: .78rem !important;
  line-height: 1.35 !important;
  font-weight: 400 !important;
  opacity: 1 !important;
}
</style>
<style id="companion-profile-field-style">
#drawer-view-companion .drawer-companion-picker-card { background: #fff !important; }
body.dark-theme #drawer-view-companion .drawer-companion-picker-card { background: #1b2631 !important; }
#drawer-view-companion :is(.drawer-companion-picker-card, .drawer-companion-wizard) :is(.drawer-form-input, .drawer-form-select, .drawer-form-textarea) {
  border: 0 !important;
  border-radius: 14px !important;
  background-color: #f8fafc !important;
  box-shadow: none !important;
}
#drawer-view-companion :is(.drawer-companion-picker-card, .drawer-companion-wizard) :is(.drawer-form-input, .drawer-form-select, .drawer-form-textarea):focus {
  border: 0 !important;
  background-color: #fff !important;
  box-shadow: 0 0 0 3px rgba(2, 132, 199, .12) !important;
}
body.dark-theme #drawer-view-companion :is(.drawer-companion-picker-card, .drawer-companion-wizard) :is(.drawer-form-input, .drawer-form-select, .drawer-form-textarea) {
  background-color: #202e3a !important;
  color: #f2f7fb !important;
}
body.dark-theme #drawer-view-companion :is(.drawer-companion-picker-card, .drawer-companion-wizard) :is(.drawer-form-input, .drawer-form-select, .drawer-form-textarea):focus {
  background-color: #273746 !important;
}
#drawer-view-companion .drawer-req-actions .drawer-btn-primary {
  min-height: 43px !important;
  border: 0 !important;
  border-radius: 13px !important;
  background: #111b32 !important;
  color: #fff !important;
  box-shadow: 0 5px 13px rgba(17, 27, 50, .14) !important;
}
#drawer-view-companion .drawer-req-actions .drawer-btn-primary:hover { background: #1b2b4a !important; }
#drawer-view-companion .drawer-req-actions .drawer-btn-secondary,
#drawer-view-companion .drawer-companion-picker-card .drawer-comp-browse-btn,
#drawer-view-companion .drawer-pickup-geo-btn {
  border: 1.5px solid #e2e8f0 !important;
  border-radius: 13px !important;
  background: #f8fafc !important;
  color: #506174 !important;
  box-shadow: none !important;
}
#drawer-view-companion :is(.drawer-req-actions .drawer-btn-secondary, .drawer-companion-picker-card .drawer-comp-browse-btn, .drawer-pickup-geo-btn):hover { background: #edf2f7 !important; }
#drawer-view-companion :is(.drawer-req-actions button, .drawer-companion-picker-card .drawer-comp-browse-btn, .drawer-pickup-geo-btn):focus-visible { outline: 2px solid #0284c7; outline-offset: 2px; }
body.dark-theme #drawer-view-companion :is(.drawer-req-actions .drawer-btn-secondary, .drawer-companion-picker-card .drawer-comp-browse-btn, .drawer-pickup-geo-btn) {
  border-color: #3b4d5d !important;
  background: #202e3a !important;
  color: #d9e7f2 !important;
}
#drawer-companion-form .companion-step-track { position: relative; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 2px; margin: 13px 0 0; padding: 0; list-style: none; }
#drawer-companion-form .companion-step-track::before { content: ''; position: absolute; top: 12px; left: 8%; right: 8%; height: 2px; background: #dce5ed; }
#drawer-companion-form .companion-step-track li { position: relative; display: flex; min-width: 0; flex-direction: column; align-items: center; gap: 5px; color: #8797a8; text-align: center; }
#drawer-companion-form .companion-step-number { display: grid; width: 25px; height: 25px; flex: 0 0 25px; place-items: center; border-radius: 50%; background: #e9eef4; color: #627487; font-size: 11px; font-weight: 800; }
#drawer-companion-form .companion-step-label { max-width: 100%; font-size: 10px; font-weight: 600; line-height: 1.2; overflow-wrap: anywhere; }
#drawer-companion-form .companion-step-track .is-current { color: #162b43; }
#drawer-companion-form .companion-step-track .is-current .companion-step-number { background: #111b32; color: #fff; box-shadow: 0 3px 8px rgba(17,27,50,.2); }
#drawer-companion-form .companion-step-track .is-complete { color: #29836f; }
#drawer-companion-form .companion-step-track .is-complete .companion-step-number { background: #d9efe8; color: #18745f; }
body.dark-theme #drawer-companion-form .companion-step-track::before { background: #3b4d5d; }
body.dark-theme #drawer-companion-form .companion-step-track li { color: #a6b5c4; }
body.dark-theme #drawer-companion-form .companion-step-track .is-current { color: #f2f7fb; }
</style>

<style id="companion-map-picker-and-mobile-fields">
#drawer-view-companion .drawer-companion-picker-card {
  grid-template-columns: minmax(0, 1fr) !important;
}
#drawer-view-companion .drawer-companion-picker-card > .drawer-comp-browse-btn {
  grid-column: 1 !important;
  grid-row: 3 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 8px !important;
  width: 100% !important;
  min-height: 44px !important;
  height: auto !important;
  padding: 5px 12px !important;
  font-size: .8rem !important;
  line-height: 1.25 !important;
  transform: none !important;
}
#drawer-view-companion .drawer-companion-picker-card > .drawer-form-group {
  grid-column: 1 !important;
  min-width: 0 !important;
  width: 100% !important;
}
#drawer-view-companion .drawer-companion-wizard,
#drawer-view-companion .drawer-req-step,
#drawer-view-companion .drawer-req-step > .drawer-form-group,
#drawer-view-companion .drawer-req-step .drawer-req-grid,
#drawer-view-companion .drawer-req-step .drawer-form-row {
  width: 100% !important;
  min-width: 0 !important;
  box-sizing: border-box !important;
}
#drawer-view-companion .drawer-req-step :is(.drawer-form-input, .drawer-form-select, .drawer-form-textarea) {
  display: block !important;
  width: 100% !important;
  min-width: 0 !important;
  max-width: none !important;
  box-sizing: border-box !important;
}
@media (max-width: 768px) {
  #drawer-view-companion .drawer-req-step .drawer-req-grid,
  #drawer-view-companion .drawer-req-step[data-drawer-step="3"] .drawer-form-row,
  #drawer-view-companion #drawer-req-review {
    grid-template-columns: minmax(0, 1fr) !important;
  }
  #drawer-view-companion .drawer-req-step .drawer-req-grid > label,
  #drawer-view-companion .drawer-req-step[data-drawer-step="3"] .drawer-form-row > .drawer-form-group {
    grid-column: 1 !important;
    min-width: 0 !important;
    width: 100% !important;
  }
  /* Keep native iOS values and every wizard field on the same text baseline. */
  #drawer-view-companion #drawer-companion-form .drawer-req-step :is(input, select, textarea) {
    -webkit-appearance: none !important;
    appearance: none !important;
    padding: 12px 14px !important;
    line-height: 24px !important;
    text-align: left !important;
    text-indent: 0 !important;
    border: 1px solid transparent !important;
    box-sizing: border-box !important;
  }
  #drawer-view-companion #drawer-companion-form .drawer-req-step :is(input, select) {
    height: 50px !important;
    min-height: 50px !important;
  }
  #drawer-view-companion #drawer-companion-form .drawer-req-step input::-webkit-date-and-time-value {
    text-align: left;
    margin: 0;
    padding: 0;
    min-height: 24px;
    line-height: 24px;
  }
  #drawer-view-companion #drawer-companion-form .drawer-req-step input::-webkit-datetime-edit {
    padding: 0;
    line-height: 24px;
  }
  #drawer-view-companion #drawer-companion-form .drawer-req-step input::-webkit-datetime-edit-fields-wrapper { padding: 0; }
  #drawer-view-companion #drawer-companion-form .drawer-req-step select {
    padding-right: 42px !important;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23506174' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") !important;
    background-repeat: no-repeat !important;
    background-position: right 14px center !important;
    background-size: 16px 16px !important;
  }
  #drawer-view-companion #drawer-companion-form .drawer-req-step :is(input, select, textarea):focus-visible {
    border-color: #0284c7 !important;
    outline: 2px solid rgba(2, 132, 199, .2);
    outline-offset: 1px;
  }
  body.dark-theme #drawer-view-companion #drawer-companion-form .drawer-req-step select {
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23d9e7f2' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") !important;
  }
}
/* Request field text matches the approved compact profile sizing. */
#drawer-view-companion #drawer-companion-form :is(input, select, textarea, .a11y-picker-trigger),
#drawer-view-companion #drawer-companion-form :is(input, textarea)::placeholder,
#drawer-view-companion #drawer-req-duration-banner > span {
  font-size: 13px !important;
  font-weight: 400 !important;
}

#drawer-req-type-choices { font-size: 13px; font-weight: 400; }
#drawer-view-companion .a11y-picker-trigger .material-symbols-rounded,
#drawer-req-type-choices .material-symbols-rounded { font-size: 18px; color: var(--primary, #0284c7); }
#drawer-view-companion .companion-vehicle-label { display: inline-flex; align-items: center; gap: 6px; }
#drawer-view-companion .companion-vehicle-label .a11y-icon { font-size: 16px; color: var(--primary, #0284c7); }
#drawer-view-companion #drawer-companion-form .a11y-picker-ready > select,
#drawer-view-companion #drawer-companion-form .a11y-picker-ready > .a11y-icon { display: none !important; }
</style>

