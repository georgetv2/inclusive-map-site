<!-- Header -->
  <header>
    <a href="https://inclusivemap.app" class="logo-container" id="logo-maps-link">
      <picture><source media="(max-width: 768px)" srcset="/images/logo-mobile-heart-20261014-opt.webp"><img src="/images/logo-desktop-heart-20261014-opt.webp" id="logo-maps-img" alt="Inclusive Map" style="height: 46px; max-height: 46px; object-fit: contain; display: block;" width="195" height="46"></picture>
    </a>
    
    <div id="header-center-target" class="header-center-desktop"></div>

    <div class="header-actions">

      <a class="action-btn" id="btn-add-place" href="<?php echo $is_en ? '/en/business' : '/business'; ?>" target="_blank" rel="noopener noreferrer" style="height: 36px; padding: 0 16px; border-radius: 9999px; font-size: 0.76rem; font-weight: 500; flex: none; box-shadow: none; text-decoration:none;">
        <span class="btn-add-place-plus" style="font-weight: 500; font-size: 0.95rem; line-height: 1; margin-right: 2px;">+</span><span class="btn-add-place-text"><?php echo $is_en ? "For businesses" : "ბიზნესისთვის"; ?></span>
      </a>

      <div id="auth-profile-area">
        <button class="btn-back" id="btn-auth-trigger" onclick="switchDrawerView('auth')" style="cursor: pointer; height: 36px; font-family: var(--font-firago); font-weight: 400; display: inline-flex; align-items: center; gap: 6px; border-radius: 14px; padding: 0 12px; background: var(--primary); border: none; color: white; font-size: 0.78rem;">
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><polyline points="10 17 15 12 10 7"></polyline><line x1="15" y1="12" x2="3" y2="12"></line></svg>
          <span class="btn-auth-text"><?php echo $is_en ? "Login" : "შესვლა"; ?></span>
        </button>
      </div>
      
      <div class="lang-switcher">
        <button class="lang-btn <?php echo !$is_en ? 'active' : ''; ?>" onclick="switchLanguage('ge')" data-lang="ge" aria-label="ქართული ენა" style="display: inline-flex; align-items: center; gap: 5px;">
          <svg aria-hidden="true" class="flag-icon" width="18" height="13" viewBox="0 0 600 400" style="border-radius: 2px; flex-shrink: 0; box-shadow: 0 0.5px 2px rgba(0,0,0,0.25);"><rect width="600" height="400" fill="#fff"/><path d="M240 0h120v400H240zM0 160h600v80H0z" fill="#ff0000"/><g fill="#ff0000"><path d="M115 65v20h-20v10h20v20h10v-20h20v-10h-20v-20zM475 65v20h-20v10h20v20h10v-20h20v-10h-20v-20zM115 285v20h-20v10h20v20h10v-20h20v-10h-20v-20zM475 285v20h-20v10h20v20h10v-20h20v-10h-20v-20z"/></g></svg>
          <span class="lang-code">GE</span>
        </button>
        <button class="lang-btn <?php echo $is_en ? 'active' : ''; ?>" onclick="switchLanguage('en')" data-lang="en" aria-label="English Language" style="display: inline-flex; align-items: center; gap: 5px;">
          <svg aria-hidden="true" class="flag-icon" width="18" height="13" viewBox="0 0 600 400" style="border-radius: 2px; flex-shrink: 0; box-shadow: 0 0.5px 2px rgba(0,0,0,0.25);"><clipPath id="uk-flag-clip"><path d="M0 0v400h600V0z"/></clipPath><clipPath id="uk-flag-sub"><path d="M300 200h300v200H300zM0 0h300v200H0z"/></clipPath><g clip-path="url(#uk-flag-clip)"><path d="M0 0v400h600V0z" fill="#012169"/><path d="M0 0l600 400M600 0L0 400" stroke="#fff" stroke-width="60"/><path d="M0 0l600 400M600 0L0 400" clip-path="url(#uk-flag-sub)" stroke="#c8102e" stroke-width="40"/><path d="M300 0v400M0 200h600" stroke="#fff" stroke-width="100"/><path d="M300 0v400M0 200h600" stroke="#c8102e" stroke-width="60"/></g></svg>
          <span class="lang-code">EN</span>
        </button>
      </div>

      <button id="theme-toggle" class="theme-toggle-btn" onclick="toggleTheme()" title="<?php echo $is_en ? "Toggle Theme" : "თემის შეცვლა"; ?>" aria-label="Toggle Theme">
        <svg aria-hidden="true" class="moon-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
        <svg aria-hidden="true" class="sun-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: none;"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="4.22" x2="19.78" y2="5.64"></line></svg>
      </button>
    </div>
  </header>

  <!-- Apple Maps Left Rail (Desktop Only) -->
  <aside id="apple-desktop-rail" class="apple-desktop-rail" aria-label="Main Navigation">
    <script>
      try {
        if ((window.innerWidth > 768 && window.innerWidth <= 1600) || localStorage.getItem('apple_rail_collapsed') === '1') {
          document.getElementById('apple-desktop-rail').classList.add('collapsed');
        }
      } catch (e) {}
    </script>
    <div class="apple-rail-top">
      <div class="apple-rail-brand">
        <a href="https://inclusivemap.app<?php echo $is_en ? '/en' : ''; ?>" class="apple-rail-logo-link" id="rail-logo-link" title="Inclusive Hub Maps">
          <picture><source media="(max-width: 768px)" srcset="/images/logo-mobile-heart-20261014-opt.webp"><img src="/images/logo-desktop-heart-20261014-opt.webp" id="rail-logo-img" class="apple-rail-logo-img" alt="Inclusive Map"></picture>
        </a>
      </div>
      <button id="apple-rail-collapse-btn" class="apple-rail-toggle-btn" onclick="toggleAppleRailCollapse()" title="<?php echo $is_en ? 'Collapse / Expand Sidebar' : 'მენიუს შეკეცვა / ჩამოშლა'; ?>" aria-label="Toggle Rail">
        <svg aria-hidden="true" class="apple-rail-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
        <img src="/images/logo-mobile-heart-20261014-opt.webp" class="apple-rail-collapsed-logo" alt="" aria-hidden="true" style="object-fit: contain; object-position: center;">
      </button>
    </div>

    <nav class="apple-rail-nav">
      <div class="apple-rail-group-label"><span id="rail-group-main-label"><?php echo $is_en ? 'Main' : 'მთავარი'; ?></span></div>
      <!-- 1. Search & Places Drawer Toggle -->
      <button class="apple-rail-item active" id="rail-btn-places" onclick="switchDrawerView('places')" aria-label="<?php echo $is_en ? 'Search Places' : 'მოძებნე ობიექტი'; ?>">
        <div class="apple-rail-item-icon" aria-hidden="true">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
        </div>
        <span class="apple-rail-item-label" aria-hidden="true"><?php echo $is_en ? 'Search Places' : 'მოძებნე ობიექტი'; ?></span>
      </button>

      <!-- 2. Saved Places -->
      <button class="apple-rail-item" id="rail-btn-saved" onclick="switchDrawerView('saved')" aria-label="<?php echo $is_en ? 'Saved Places' : 'შენახული ობიექტები'; ?>">
        <div class="apple-rail-item-icon" aria-hidden="true" style="position: relative;">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 24px;">bookmark</span>
          <span class="apple-rail-badge" id="rail-saved-badge" style="display: none;">0</span>
        </div>
        <span class="apple-rail-item-label" aria-hidden="true"><?php echo $is_en ? 'Saved' : 'შენახულები'; ?></span>
      </button>
      <!-- 2.5. Smart Wheelchair Navigator -->
      <button class="apple-rail-item" id="rail-btn-navigator" onclick="switchDrawerView('navigator')" aria-label="<?php echo $is_en ? 'Smart Navigator' : 'ნავიგატორი / მარშრუტი'; ?>">
        <div class="apple-rail-item-icon" aria-hidden="true">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 24px;">alt_route</span>
        </div>
        <span class="apple-rail-item-label" aria-hidden="true"><?php echo $is_en ? 'Route' : 'მარშრუტი'; ?></span>
      </button>



      <button type="button" class="apple-rail-item" id="rail-btn-outings" data-open-outings aria-label="<?php echo $is_en ? 'Plan an outing' : 'გასვლის დაგეგმვა'; ?>">
        <div class="apple-rail-item-icon" aria-hidden="true"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h8a4 4 0 0 1 0 8H9a4 4 0 0 0 0 8h8"/></svg></div>
        <span class="apple-rail-item-label" aria-hidden="true"><?php echo $is_en ? 'Plan an outing' : 'გასვლის დაგეგმვა'; ?></span>
      </button>
      <!-- 3. Request Companion -->
      <button class="apple-rail-item" id="rail-btn-companion" onclick="switchDrawerView('companion')" aria-label="<?php echo $is_en ? 'Request Companion' : 'მეგზურის მოთხოვნა'; ?>">
        <div class="apple-rail-item-icon" aria-hidden="true">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 24px;">volunteer_activism</span>
        </div>
        <span class="apple-rail-item-label" aria-hidden="true"><?php echo $is_en ? 'Companion' : 'მეგზური'; ?></span>
      </button>

      <a class="apple-rail-item" id="rail-btn-projects" href="<?php echo $is_en ? '/en/projects' : '/projects'; ?>" style="text-decoration:none" aria-label="<?php echo $is_en ? 'Community projects' : 'ერთობლივი პროექტები'; ?>">
        <div class="apple-rail-item-icon" aria-hidden="true"><span class="material-symbols-rounded" style="font-size:24px">diversity_3</span><span class="apple-rail-badge" id="rail-projects-badge" style="display:none">0</span></div>
        <span class="apple-rail-item-label" aria-hidden="true"><?php echo $is_en ? 'Projects' : 'პროექტები'; ?></span>
      </a>
      <a class="apple-rail-item" id="rail-btn-tourism" href="<?php echo $is_en ? '/en/tourism' : '/tourism'; ?>" style="text-decoration:none" aria-label="<?php echo $is_en ? 'Inclusive tourism' : 'ინკლუზიური ტურიზმი'; ?>">
        <div class="apple-rail-item-icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z"/></svg></div>
        <span class="apple-rail-item-label" aria-hidden="true"><?php echo $is_en ? 'Tourism' : 'ტურიზმი'; ?></span>
      </a>

      <div class="apple-rail-group-label apple-rail-group-label-smart"><span id="rail-group-smart-label"><?php echo $is_en ? 'Smart services' : 'ჭკვიანი სერვისები'; ?></span></div>

      <!-- 4. AI Accessibility Scanner -->
      <button class="apple-rail-item" id="rail-btn-scanner" onclick="switchDrawerView('scanner')" aria-label="<?php echo $is_en ? 'AI Scanner' : 'AI სკანერი'; ?>">
        <div class="apple-rail-item-icon" aria-hidden="true">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 24px;">document_scanner</span>
        </div>
        <span class="apple-rail-item-label" aria-hidden="true"><?php echo $is_en ? 'AI Scanner' : 'AI სკანერი'; ?></span>
      </button>

      <!-- 5. AI Assistant -->
      <button class="apple-rail-item" id="rail-btn-assistant" onclick="switchDrawerView('assistant')" aria-label="<?php echo $is_en ? 'AI Assistant' : 'AI ასისტენტი'; ?>">
        <div class="apple-rail-item-icon" aria-hidden="true">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 24px;">smart_toy</span>
        </div>
        <span class="apple-rail-item-label" aria-hidden="true"><?php echo $is_en ? 'AI Assistant' : 'AI ასისტენტი'; ?></span>
      </button>

      <!-- 6. Chat (Only visible to authorized users) -->
      <button class="apple-rail-item" id="rail-btn-messages" onclick="switchDrawerView('messages')" aria-label="<?php echo $is_en ? 'Chat' : 'ჩატი'; ?>" style="display: none;">
        <div class="apple-rail-item-icon" aria-hidden="true" style="position: relative;">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
          <span class="apple-rail-badge" id="rail-chat-unread-badge" style="display: none;">0</span>
        </div>
        <span class="apple-rail-item-label" aria-hidden="true"><?php echo $is_en ? 'Messages' : 'შეტყობინებები'; ?></span>
      </button>

      <!-- About Inclusive Map -->
      <button type="button" class="apple-rail-about-card apple-rail-about-banner apple-rail-about-visual rail-info-promo" id="rail-about-card" onclick="openDockModal('dock-modal-about')" aria-label="<?php echo $is_en ? 'Learn about Inclusive Map' : 'გაიგე მეტი ინკლუზიური რუკის შესახებ'; ?>">
        <span class="rail-info-promo-symbol" aria-hidden="true"><span class="material-symbols-rounded">near_me</span></span>
        <span class="rail-info-promo-title"><?php echo $is_en ? 'What is Inclusive Map?' : 'რა არის ინკლუზიური რუკა?'; ?></span>
      </button>
      <a class="apple-rail-item" id="rail-btn-add-place" href="<?php echo $is_en ? '/en/business' : '/business'; ?>" target="_blank" rel="noopener noreferrer" style="text-decoration:none" aria-label="<?php echo $is_en ? 'For businesses' : 'ბიზნესისთვის'; ?>">
        <div class="apple-rail-item-icon" aria-hidden="true"><span class="material-symbols-rounded">storefront</span></div>
        <span class="apple-rail-item-label" aria-hidden="true"><?php echo $is_en ? 'For businesses' : 'ბიზნესისთვის'; ?></span>
      </a>
      <button type="button" class="apple-rail-item" id="rail-btn-statistics" onclick="switchDrawerView('statistics')" aria-label="<?= $is_en ? 'City statistics' : 'ქალაქების სტატისტიკა' ?>">
        <div class="apple-rail-item-icon" aria-hidden="true"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20h16M6 16v-5m6 5V4m6 12V8"/></svg></div>
        <span class="apple-rail-item-label"><?= $is_en ? 'Statistics' : 'სტატისტიკა' ?></span>
      </button>
    </nav>

    <!-- Bottom Section: Cabinet, Auth & Settings (Lang & Theme) -->
    <div class="apple-rail-bottom">

      <!-- Authenticated User Quick Menu (Missions, Messages, Saved, Profile, Logout) -->
      <div id="rail-auth-quick-menu" class="apple-rail-auth-menu" style="display: none;">
        <button class="apple-rail-auth-menu-item" id="rail-auth-menu-messages" onclick="switchDrawerView('messages');" aria-label="<?php echo $is_en ? 'Chat' : 'ჩატი'; ?>">
          <div class="auth-menu-icon" aria-hidden="true" style="position: relative;">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
            <span class="apple-rail-badge" id="rail-auth-menu-msg-badge" style="display: none; top: -4px; right: -6px;">0</span>
          </div>
          <span class="auth-menu-label" aria-hidden="true" id="rail-auth-txt-messages"><?php echo $is_en ? 'Chat' : 'ჩატი'; ?></span>
        </button>
        <button class="apple-rail-auth-menu-item" id="rail-auth-menu-missions" onclick="switchCabinetDrawerTab('missions'); switchDrawerView('cabinet');" aria-label="<?php echo $is_en ? 'My Missions' : 'ჩემი მისიები'; ?>">
          <div class="auth-menu-icon" aria-hidden="true">
            <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; color: #0284c7;">assignment</span>
          </div>
          <span class="auth-menu-label" aria-hidden="true" id="rail-auth-txt-missions"><?php echo $is_en ? 'My Missions' : 'ჩემი მისიები'; ?></span>
        </button>
        <button class="apple-rail-auth-menu-item" id="rail-auth-menu-saved" onclick="switchDrawerView('saved');" aria-label="<?php echo $is_en ? 'Saved' : 'შენახული'; ?>">
          <div class="auth-menu-icon" aria-hidden="true">
            <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; color: #f59e0b;">bookmark</span>
          </div>
          <span class="auth-menu-label" aria-hidden="true" id="rail-auth-txt-saved"><?php echo $is_en ? 'Saved' : 'შენახული'; ?></span>
        </button>
        <button class="apple-rail-auth-menu-item logout" id="rail-auth-menu-logout" onclick="logoutUser();" aria-label="<?php echo $is_en ? 'Logout' : 'გასვლა'; ?>">
          <div class="auth-menu-icon" aria-hidden="true">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
          </div>
          <span class="auth-menu-label" aria-hidden="true" id="rail-auth-txt-logout"><?php echo $is_en ? 'Logout' : 'გასვლა'; ?></span>
        </button>
      </div>

      <!-- Real User Cabinet / Profile Area -->
      <div id="rail-auth-profile-area" class="apple-rail-profile-box">
        <button class="apple-rail-auth-btn" id="rail-btn-auth" onclick="switchDrawerView('auth')" title="<?php echo $is_en ? 'Login / Profile' : 'შესვლა / კაბინეტი'; ?>">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><polyline points="10 17 15 12 10 7"></polyline><line x1="15" y1="12" x2="3" y2="12"></line></svg>
          <span class="apple-rail-auth-text"><?php echo $is_en ? 'Login' : 'შესვლა'; ?></span>
        </button>
      </div>

      <!-- Settings Strip: Language & Theme toggles placed cleanly below Cabinet -->
      <div class="apple-rail-settings-bar">
        <div class="apple-rail-lang-group">
          <button class="apple-rail-lang-btn <?php echo !$is_en ? 'active' : ''; ?>" onclick="switchLanguage('ge')" title="ქართული">GE</button>
          <button class="apple-rail-lang-btn <?php echo $is_en ? 'active' : ''; ?>" onclick="switchLanguage('en')" title="English">EN</button>
        </div>

        <button id="rail-theme-toggle" class="apple-rail-theme-btn" onclick="toggleTheme()" title="<?php echo $is_en ? 'Toggle Theme' : 'თემის შეცვლა'; ?>" aria-label="Toggle Theme">
          <svg aria-hidden="true" class="moon-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
          <svg aria-hidden="true" class="sun-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:none;"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="4.22" x2="19.78" y2="5.64"></line></svg>
        </button>
      </div>
    </div>
  </aside>

  

  
