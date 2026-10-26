<?php $businessAnnualFee=$siteSettings['business']['annual_fee']??35; $contactEmail=$siteSettings['contact']['email']??'info@inclusivehub.ge'; $contactPhoneDisplay=$siteSettings['contact']['phone_display']??'+995 591 49 99 66'; $contactPhoneHref=$siteSettings['contact']['phone_href']??'+995591499966'; ?>
<!-- MODAL: LIVE AR VIEW -->
  <div class="scanner-modal-overlay" id="ar-modal" style="z-index: 200000; padding: 0;">
    <div class="scanner-modal-content" style="max-width: 100%; width: 100vw; height: 100vh; height: 100dvh; max-height: 100vh; border-radius: 0; padding: 0; display: flex; flex-direction: column; background: black; overflow: hidden; margin: 0; border: none; box-shadow: none;">
      <!-- Camera Background Video -->
      <video id="ar-video" autoplay playsinline muted style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; z-index: 1; pointer-events: none;"></video>
      
      <!-- AR Floating Overlay Canvas / Container -->
      <div id="ar-overlay-container" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; z-index: 2; overflow: hidden; pointer-events: none;">
        <!-- Floating cards will be rendered dynamically here -->
      </div>
      
      <!-- Top Status & Controls -->
      <div style="position: absolute; top: env(safe-area-inset-top, 16px); left: 16px; right: 16px; z-index: 10; display: flex; justify-content: space-between; align-items: center; pointer-events: none;">
        <!-- Status Indicator -->
        <div id="ar-status-badge" style="background: rgba(15, 23, 42, 0.75); backdrop-filter: blur(12px); border: none; border-radius: 20px; padding: 6px 12px; font-size: 0.78rem; font-weight: 500; color: white; display: flex; align-items: center; gap: 6px; pointer-events: auto; font-family: var(--font-firago);">
          <span style="width: 8px; height: 8px; border-radius: 50%; background: #eab308; display: inline-block;" id="ar-status-dot"></span>
          <span id="ar-status-text"><?php echo $is_en ? 'Preparing camera...' : 'კამერის მომზადება...'; ?></span>
        </div>
        
        <!-- Close Button -->
        <button onclick="closeArView()" style="width: 38px; height: 38px; border-radius: 50%; background: rgba(15, 23, 42, 0.75); backdrop-filter: blur(12px); border: none; color: white; font-size: 1.4rem; display: flex; align-items: center; justify-content: center; cursor: pointer; pointer-events: auto; line-height: 1; transition: background 0.2s; border: none;">
          &times;
        </button>
      </div>

      <!-- AR HUD Radar / Compass UI -->
      <div style="position: absolute; bottom: 30px; left: 50%; transform: translateX(-50%); z-index: 10; pointer-events: none; text-align: center; font-family: var(--font-firago);">
        <div id="ar-compass" style="width: 60px; height: 60px; border-radius: 50%; border: 2.5px solid rgba(255,255,255,0.4); background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(8px); display: inline-flex; align-items: center; justify-content: center; transition: transform 0.1s ease-out; position: relative;">
          <div style="position: absolute; top: 4px; font-size: 0.55rem; font-weight: 500; color: #ef4444;">N</div>
          <div style="width: 4px; height: 40px; background: linear-gradient(to bottom, #ef4444 50%, #cbd5e1 50%); border-radius: 2px;"></div>
        </div>
        <!-- Swipe fallback instruction -->
        <div id="ar-swipe-instruction" style="color: rgba(255, 255, 255, 0.7); font-size: 0.68rem; margin-top: 8px; text-shadow: 0 1px 4px rgba(0,0,0,0.6); display: none;">
          <?php echo $is_en ? 'Swipe to rotate view' : 'გაასრიალეთ ეკრანი მოსატრიალებლად'; ?>
        </div>
      </div>
    </div>
  </div>

  <!-- Scanner Mode Selector Menu -->
  <div id="scanner-menu-overlay" style="display: none;" onclick="closeScannerMenu()">
    <div id="scanner-selector-menu" onclick="event.stopPropagation()">
      <div class="mobile-sheet-handle"></div>
      
      <div class="scanner-menu-header">
        <span id="txt-scanner-menu-title"><?php echo $is_en ? 'Scanner Modes' : 'სკანერის რეჟიმები'; ?></span>
        <button onclick="closeScannerMenu()" class="scanner-menu-close-btn">&times;</button>
      </div>
      
      <div class="scanner-menu-options-wrapper">
        <button onclick="triggerScannerOption('scanner')" class="scanner-menu-block">
          <div class="scanner-menu-icon" style="background: rgba(34, 197, 94, 0.12); color: #22c55e;">
            <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 22px;">photo_camera</span>
          </div>
          <div class="scanner-menu-text">
            <span class="scanner-menu-title txt-opt-scanner"><?php echo $is_en ? 'AI Scanner' : 'AI სკანერი'; ?></span>
            <span class="scanner-menu-desc txt-opt-scanner-desc"><?php echo $is_en ? 'Automatic barrier detection and real-time camera analysis' : 'ბარიერების ავტომატური ამოცნობა და ანალიზი რეალურ დროში კამერით'; ?></span>
          </div>
        </button>


        <button onclick="triggerScannerOption('barrier')" class="scanner-menu-block">
          <div class="scanner-menu-icon" style="background: rgba(239, 68, 68, 0.12); color: #ef4444;">
            <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; color: #ef4444;">warning</span>
          </div>
          <div class="scanner-menu-text">
            <span class="scanner-menu-title txt-opt-barrier"><?php echo $is_en ? 'Report Barrier' : 'შეატყობინე ბარიერი'; ?></span>
            <span class="scanner-menu-desc txt-opt-barrier-desc"><?php echo $is_en ? 'Browse reports, check status or report a new barrier' : 'ნახეთ ყველა შეტყობინება, სტატუსი ან დაამატეთ ახალი ბარიერი'; ?></span>
          </div>
        </button>
      </div>
    </div>
  </div>

  


  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  

  <!-- MODAL: PUBLIC USER & VOLUNTEER PROFILE VIEW -->
  <div class="scanner-modal-overlay" id="public-profile-modal" style="display: none; align-items: center; justify-content: center; z-index: 100000; background: rgba(15, 23, 42, 0.65); backdrop-filter: blur(6px);">
    <div class="scanner-modal-content" style="max-width: 680px; width: 94%; height: auto; max-height: 92vh; padding: 20px 22px; border-radius: 28px; display: flex; flex-direction: column; overflow-y: auto; background: var(--bg, #ffffff); box-shadow: 0 30px 60px -12px rgba(0,0,0,0.35); border: 1px solid rgba(255,255,255,0.2);">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
        <h3 style="margin: 0; font-size: 1.18rem; font-weight: 500; color: var(--heading, #0f172a); font-family: var(--font-firago);" id="pub-profile-modal-title"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; vertical-align: middle; margin-right: 4px;">person</span> <?php echo $is_en ? 'Public Profile' : 'საჯარო პროფილი'; ?></h3>
        <button class="scanner-close" onclick="closePublicProfileModal()" style="font-size: 1.6rem; background: none; border: none; cursor: pointer; color: var(--text-light);">&times;</button>
      </div>

      <div id="public-profile-content" style="display: flex; flex-direction: column; gap: 14px; flex: 1;">
        <!-- Dynamically populated via JS -->
      </div>
    </div>
  </div>

  
  <!-- Mobile Bottom Navigation Bar -->
  <div class="mobile-nav-bar">
    <!-- Item 1: Map / List Toggle -->
    <button class="mobile-nav-item active" id="mobile-nav-toggle" onclick="toggleMobileView()" aria-label="<?php echo $is_en ? 'Toggle Map and List' : 'რუკისა და სიის გადართვა'; ?>">
        <div class="mobile-nav-icon" style="position:relative" aria-hidden="true">
          <?php readfile(__DIR__ . '/../../../assets/animations/dock-hugeicons-list.svg'); ?>
        </div>
        <span class="mobile-nav-label" id="mobile-nav-toggle-label" aria-hidden="true"><?php echo $is_en ? 'List' : 'სია'; ?></span>
      </button>

    <!-- Item 2 (Guest): Saved places -->
    <button class="mobile-nav-item" id="mobile-saved-btn" type="button" onclick="openMobileSavedPlaces(event)" aria-label="<?php echo $is_en ? 'Saved places' : 'შენახული ადგილები'; ?>">
        <div class="mobile-nav-icon" style="position:relative" aria-hidden="true">
          <?php readfile(__DIR__ . '/../../../assets/animations/dock-hugeicons-bookmark.svg'); ?>
          <span class="apple-rail-badge" id="mobile-saved-count-badge" style="display: none;" aria-hidden="true">0</span>
        </div>
        <span class="mobile-nav-label" id="mobile-nav-saved-label" aria-hidden="true"><?php echo $is_en ? 'Saved' : 'შენახული'; ?></span>
      </button>
    
    <!-- Item 2 (Authorized): Chat -->
    <button class="mobile-nav-item" id="mobile-chat-btn" onclick="openChatListModal()" style="display: none;" aria-label="<?php echo $is_en ? 'Chat' : 'ჩატი'; ?>">
        <div class="mobile-nav-icon" style="position: relative;" aria-hidden="true">
          <?php readfile(__DIR__ . '/../../../assets/animations/dock-hugeicons-message-circle.svg'); ?>
          <span class="apple-rail-badge" id="chat-dot-mobile" style="display: none;" aria-hidden="true">0</span>
        </div>
        <span class="mobile-nav-label" id="mobile-nav-chat-label" aria-hidden="true"><?php echo $is_en ? 'Chat' : 'ჩატი'; ?></span>
      </button>

    <!-- Member missions: separate from the cabinet, alongside the guide button. -->
    <button class="mobile-nav-item" id="mobile-missions-btn" type="button" onclick="openMobileMissions()" style="display: none;" aria-label="<?php echo $is_en ? 'Missions' : 'მისიები'; ?>">
      <div class="mobile-nav-icon" style="position:relative" aria-hidden="true">
        <?php readfile(__DIR__ . '/../../../assets/animations/dock-hugeicons-clipboard-check.svg'); ?>
      </div>
      <span class="mobile-nav-label" aria-hidden="true"><?php echo $is_en ? 'Missions' : 'მისიები'; ?></span>
    </button>

    <!-- Item 3: Companion -->
    <button class="mobile-nav-item" id="mobile-companion-btn" type="button" onclick="openMobileCompanion(event)" aria-label="<?php echo $is_en ? 'Companion' : 'მეგზური'; ?>">
      <div class="mobile-nav-icon" style="position:relative" aria-hidden="true">
        <?php readfile(__DIR__ . '/../../../assets/animations/dock-hugeicons-users-round.svg'); ?>
        <span class="imv-companion-missions-icon" style="display:none"><?php readfile(__DIR__ . '/../../../assets/animations/dock-hugeicons-clipboard-check.svg'); ?></span>
      </div>
      <span class="mobile-nav-label" id="mobile-nav-companion-label" aria-hidden="true"><?php echo $is_en ? 'Companion' : 'მეგზური'; ?></span>
    </button>
    
    <!-- Item 4: Route planner -->
    <button class="mobile-nav-item" id="mobile-route-btn" type="button" onclick="openMobileRoute(event)" aria-label="<?php echo $is_en ? 'Route' : 'მარშრუტი'; ?>">
      <div class="mobile-nav-icon" style="position:relative" aria-hidden="true">
        <?php readfile(__DIR__ . '/../../../assets/animations/dock-hugeicons-route.svg'); ?>
      </div>
      <span class="mobile-nav-label" id="mobile-nav-route-label" aria-hidden="true"><?php echo $is_en ? 'Route' : 'მარშრუტი'; ?></span>
    </button>
    
    <!-- Item 5: Auth / Cabinet -->
    <button class="mobile-nav-item" id="mobile-auth-profile-area" onclick="openAuthModal()">
      <div class="mobile-nav-icon" style="display: flex; align-items: center; justify-content: center; height: 24px; color: var(--primary);">
        <?php readfile(__DIR__ . '/../../../assets/animations/dock-hugeicons-user-round.svg'); ?>
      </div>
      <span class="mobile-nav-label"><?php echo $is_en ? 'Login' : 'შესვლა'; ?></span>
    </button>
  </div>

  <!-- Toast Container for Rich Notifications -->
  <div id="toast-container" style="position: fixed; top: 20px; right: 20px; z-index: 200000; display: flex; flex-direction: column; gap: 10px; pointer-events: none; max-width: 320px; width: calc(100% - 40px);"></div>

  <!-- MODAL: TERMS & CONDITIONS -->
  <div class="scanner-modal-overlay" id="terms-modal">
    <div class="scanner-modal-content" style="max-width: 500px; max-height: 80vh; display: flex; flex-direction: column;">
      <div class="scanner-header">
        <h3 class="scanner-title" style="font-family: var(--font-firago); font-weight: 500;" id="terms-modal-title"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; vertical-align: middle; margin-right: 4px;">description</span> <?php echo $is_en ? "Terms and Conditions" : "წესები და პირობები"; ?></h3>
        <button class="scanner-close" onclick="closeTermsModal()">&times;</button>
      </div>
      <div style="flex: 1; overflow-y: auto; padding: 16px; font-size: 0.88rem; line-height: 1.6; color: var(--text); font-family: var(--font-firago);" id="terms-modal-body">
        <!-- Populated dynamically based on language -->
      </div>
      <div style="padding: 16px; border-top: 1px solid var(--border); display: flex; justify-content: flex-end;">
        <button class="scanner-btn scanner-btn-primary" onclick="closeTermsModal()" style="margin: 0; padding: 10px 24px;"><?php echo $is_en ? "I Understand" : "გასაგებია"; ?></button>
      </div>
    </div>
  </div>

  <!-- MODAL: LIVE CHAT -->
  <div class="scanner-modal-overlay" id="chat-modal">
    <div class="scanner-modal-content" style="max-width: 500px; height: 80vh; display: flex; flex-direction: column; padding: 0;">
      <!-- Chat Header -->
      <div style="padding: 16px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; background: var(--card-bg); border-top-left-radius: 20px; border-top-right-radius: 20px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="width: 38px; height: 38px; border-radius: 50%; background: rgba(37, 99, 235, 0.1); color: var(--primary); display: flex; align-items: center; justify-content: center;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 22px;">chat</span></div>
          <div>
            <h4 id="chat-title" style="margin:0; font-size:0.95rem; font-weight:700; color:var(--heading); font-family:var(--font-firago);"><?php echo $is_en ? 'Live Chat' : 'ჩატი'; ?></h4>
            <span id="chat-subtitle" style="font-size:0.75rem; color:var(--text-light); font-family:var(--font-firago);"><?php echo $is_en ? 'Online conversation' : 'ონლაინ საუბარი'; ?></span>
          </div>
        </div>
        <button class="scanner-close" onclick="closeChatModal()" style="font-size:1.5rem; background:none; border:none; color:var(--text-light); cursor:pointer;">&times;</button>
      </div>
      <!-- Chat Message List -->
      <div id="chat-messages-container" style="flex:1; overflow-y:auto; padding: 16px; background: rgba(0,0,0,0.01); display:flex; flex-direction:column; gap:12px;">
        <!-- Filled dynamically -->
      </div>
      <!-- Chat Composer Input -->
      <form id="chat-composer-form" onsubmit="sendChatMessage(event)" style="padding: 12px 16px; border-top: 1px solid var(--border); display: flex; gap: 8px; background: var(--card-bg); align-items: center; border-bottom-left-radius: 20px; border-bottom-right-radius: 20px;">
        <input type="file" id="chat-photo-input" accept="image/*" style="display: none;" onchange="handleChatPhotoUpload(event)">
        <button type="button" id="btn-chat-photo" onclick="document.getElementById('chat-photo-input').click()" style="background: none; border: none; font-size: 1.35rem; cursor: pointer; color: var(--text-light); padding: 0 4px; display: inline-flex; align-items: center; justify-content: center; transition: color 0.2s;" title="<?php echo $is_en ? 'Upload Photo' : 'ფოტოს ატვირთვა'; ?>">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">photo_camera</span>
        </button>
        <input type="text" id="chat-message-input" required placeholder="<?php echo $is_en ? 'Type a message...' : 'ჩაწერეთ შეტყობინება...'; ?>" style="flex:1; padding: 10px 14px; border-radius: 20px; border: 1px solid var(--border); background: var(--background); color: var(--text); font-family: var(--font-firago); font-size: 0.88rem;">
        <button type="submit" class="scanner-btn scanner-btn-primary" style="margin:0; padding: 10px; width: 40px; height: 40px; border-radius: 50%; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink: 0;" aria-label="Send message">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="margin-left: 2px;"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
        </button>
      </form>
    </div>
  </div>

  <!-- Volunteer review dialogs are included once by index.php. -->
  <!-- MODAL: CHAT IMAGE LIGHTBOX PREVIEW -->
  <div class="scanner-modal-overlay" id="chat-lightbox-modal" onclick="closeChatImageLightbox()" style="z-index: 999999; background: rgba(15, 23, 42, 0.92); backdrop-filter: blur(8px);">
    <div style="position: relative; max-width: 90vw; max-height: 90vh; display: flex; flex-direction: column; align-items: center; justify-content: center; box-sizing: border-box;" onclick="event.stopPropagation()">
      <button onclick="closeChatImageLightbox()" style="position: absolute; top: -45px; right: 0; background: rgba(255,255,255,0.15); border: none; color: white; width: 36px; height: 36px; border-radius: 50%; font-size: 1.4rem; cursor: pointer; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); transition: background 0.2s;" title="<?php echo $is_en ? 'Close' : 'დახურვა'; ?>">&times;</button>
      <img id="chat-lightbox-img" src="" alt="Enlarged Preview" style="max-width: 90vw; max-height: 80vh; border-radius: 16px; object-fit: contain; box-shadow: 0 20px 40px rgba(0,0,0,0.5); border: 1px solid rgba(255,255,255,0.1);">
      <div style="margin-top: 14px; display: flex; gap: 10px;">
        <a id="chat-lightbox-download" href="" download target="_blank" style="padding: 8px 18px; background: rgba(255,255,255,0.15); color: white; border-radius: 20px; font-size: 0.82rem; font-family: var(--font-firago); text-decoration: none; font-weight: 600; display: inline-flex; align-items: center; gap: 6px; backdrop-filter: blur(4px); transition: background 0.2s;">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle; margin-right: 4px;">download</span> <span><?php echo $is_en ? 'Download' : 'ჩამოტვირთვა'; ?></span>
        </a>
      </div>
    </div>
  </div>

  <!-- MODAL: GOOGLE ROLE SELECTION (POST-GOOGLE AUTH) -->
  <div class="scanner-modal-overlay" id="google-role-modal" style="display: none; z-index: 300000; align-items: center; justify-content: center;">
    <div class="scanner-modal-content" style="max-width: 500px; width: 92%; border-radius: 24px; padding: 26px 22px; background: #ffffff; box-shadow: 0 25px 60px rgba(15, 23, 42, 0.2); border: none;">
      <div class="scanner-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="width: 36px; height: 36px; border-radius: 12px; background: rgba(2, 132, 199, 0.1); display: flex; align-items: center; justify-content: center;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 22px; color: #0284c7;">auto_awesome</span></div>
          <h3 class="scanner-title" id="txt-google-role-title" style="margin: 0; font-size: 1.12rem; font-weight: 700; color: #0f172a; font-family: var(--font-firago);"><?php echo $is_en ? 'Choose Your Role' : 'აირჩიეთ თქვენი როლი'; ?></h3>
        </div>
        <button class="scanner-close" type="button" onclick="closeGoogleRoleModal()" style="font-size: 1.5rem; background: none; border: none; cursor: pointer; color: var(--text-light); line-height: 1;">&times;</button>
      </div>

      <p style="font-size: 0.82rem; color: #64748b; line-height: 1.45; margin: 0 0 18px 0; font-family: var(--font-firago);">
        <?php echo $is_en ? 'Welcome to Inclusive Hub! Please select how you wish to use the platform:' : 'კეთილი იყოს თქვენი მობრძანება! გთხოვთ მიუთითოთ რა მიზნით გსურთ პლატფორმის გამოყენება:'; ?>
      </p>

      <form id="form-google-role" onsubmit="handleGoogleRoleSubmit(event)">
        <input type="hidden" id="google-reg-role" value="requester">

        <!-- Role Selection Cards -->
        <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 18px;">
          
          <!-- Card 1: Requester / PWD -->
          <div id="card-role-requester" onclick="selectGoogleRole('requester')" style="cursor: pointer; border: 2px solid var(--primary, #0284c7); background: rgba(2, 132, 199, 0.05); border-radius: 16px; padding: 14px 16px; transition: all 0.2s ease; display: flex; align-items: center; gap: 14px;">
            <div style="width: 44px; height: 44px; border-radius: 14px; background: rgba(2, 132, 199, 0.12); display: flex; align-items: center; justify-content: center; font-size: 1.4rem; flex-shrink: 0;">
              <span class="a11y-icon" aria-hidden="true" style="font-size: 26px; color: var(--primary, #0284c7);" data-a11y-icon="wheelchair"></span>
            </div>
            <div style="flex: 1;">
              <div style="font-size: 0.92rem; font-weight: 700; color: #0f172a; font-family: var(--font-firago); margin-bottom: 3px;">
                <?php echo $is_en ? 'Person with Disability / Companion Request' : 'შშმ პირი / მეგზურის მაძიებელი'; ?>
              </div>
              <div style="font-size: 0.77rem; color: #64748b; line-height: 1.35; font-family: var(--font-firago);">
                <?php echo $is_en ? 'Find accessible locations and request verified volunteer escorts.' : 'ადაპტირებული ობიექტების მოძიება და მოხალისე მეგზურის მოთხოვნა.'; ?>
              </div>
            </div>
            <div id="check-role-requester" style="width: 24px; height: 24px; border-radius: 50%; background: var(--primary, #0284c7); color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 0.8rem; font-weight: 700; flex-shrink: 0;">
              ✓
            </div>
          </div>

          <!-- Card 2: Volunteer -->
          <div id="card-role-volunteer" onclick="selectGoogleRole('volunteer')" style="cursor: pointer; border: 2px solid var(--border, #e2e8f0); background: #ffffff; border-radius: 16px; padding: 14px 16px; transition: all 0.2s ease; display: flex; align-items: center; gap: 14px;">
            <div style="width: 44px; height: 44px; border-radius: 14px; background: rgba(34, 197, 94, 0.12); display: flex; align-items: center; justify-content: center; font-size: 1.4rem; flex-shrink: 0;">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 26px; color: #16a34a;">volunteer_activism</span>
            </div>
            <div style="flex: 1;">
              <div style="font-size: 0.92rem; font-weight: 700; color: #0f172a; font-family: var(--font-firago); margin-bottom: 3px;">
                <?php echo $is_en ? 'Volunteer Companion' : 'მოხალისე მეგზური'; ?>
              </div>
              <div style="font-size: 0.77rem; color: #64748b; line-height: 1.35; font-family: var(--font-firago);">
                <?php echo $is_en ? 'Accompany individuals with disabilities and support barrier-free mobility.' : 'გაწევრიანდით მოხალისედ და გაუწიეთ რეალური მეგზურობა ქალაქში.'; ?>
              </div>
            </div>
            <div id="check-role-volunteer" style="width: 24px; height: 24px; border-radius: 50%; background: #22c55e; color: #ffffff; display: none; align-items: center; justify-content: center; font-size: 0.8rem; font-weight: 700; flex-shrink: 0;">
              ✓
            </div>
          </div>

        </div>

        <!-- Phone Number Input -->
        <div style="margin-bottom: 20px;">
          <label for="google-reg-phone" style="display: block; font-size: 0.78rem; font-weight: 600; color: #334155; margin-bottom: 6px; font-family: var(--font-firago);">
            <?php echo $is_en ? 'Phone Number (Optional - for mission coordination)' : 'ტელეფონის ნომერი (სურვილისამებრ - კოორდინაციისთვის)'; ?>
          </label>
          <input type="tel" id="google-reg-phone" class="drawer-form-input" placeholder="<?php echo $is_en ? '+995 5...' : '+995 5...'; ?>" style="width: 100%; box-sizing: border-box;">
        </div>

        <button type="submit" id="btn-google-role-submit" class="scanner-btn scanner-btn-primary" style="margin: 0; width: 100%; height: 46px; font-size: 0.88rem; font-weight: 700; border-radius: 14px; border: none !important; font-family: var(--font-firago); background: var(--primary, #0284c7); color: #ffffff; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px;">
          <span>✓</span>
          <span><?php echo $is_en ? 'Complete Registration & Continue' : 'რეგისტრაციის დასრულება და გაგრძელება'; ?></span>
        </button>
      </form>
    </div>
  </div>

  <!-- Desktop Dock Navigation Panel -->
  <div id="desktop-message-dock" class="desktop-message-dock">
    
    <!-- Floating Strip: Quick Accessibility Filters -->
    <div id="dock-quick-filters-bar" class="dock-quick-filters-strip" style="display: inline-flex; align-items: center; gap: 6px;">
      <button class="feature-filter-btn dock-filter-pill" data-feature="wheelchair" onclick="toggleFeatureFilter('wheelchair')" aria-label="<?php echo $is_en ? 'Wheelchair accessible' : 'ეტლით ხელმისაწვდომი'; ?>" style="margin-right: 4px;">
        <span><span class="a11y-icon" aria-hidden="true" style="font-size: 17px; vertical-align: middle;" data-a11y-icon="wheelchair"></span> <?php echo $is_en ? 'Wheelchair accessible' : 'ეტლით ხელმისაწვდომი'; ?></span>
      </button>
      <button class="feature-filter-btn dock-filter-pill" data-feature="ramp" onclick="toggleFeatureFilter('ramp')" aria-label="<?php echo $is_en ? 'Wheelchair Ramp' : 'პანდუსი'; ?>" style="margin-right: 4px;">
        <span><span class="a11y-icon" aria-hidden="true" style="font-size: 17px; vertical-align: middle;" data-a11y-icon="wheelchair"></span> <span id="txt-dock-filter-ramp"><?php echo $is_en ? 'Ramp' : 'პანდუსი'; ?></span></span>
      </button>
      <button class="feature-filter-btn dock-filter-pill" data-feature="toilet" onclick="toggleFeatureFilter('toilet')" aria-label="<?php echo $is_en ? 'Accessible Restroom' : 'საპირფარეშო'; ?>" style="margin-right: 4px;">
        <span><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 17px; vertical-align: middle;">wc</span> <span id="txt-dock-filter-toilet"><?php echo $is_en ? 'Restroom' : 'საპირფარეშო'; ?></span></span>
      </button>
      <button class="feature-filter-btn dock-filter-pill" data-feature="parking" onclick="toggleFeatureFilter('parking')" aria-label="<?php echo $is_en ? 'Accessible Parking' : 'პარკინგი'; ?>" style="margin-right: 4px;">
        <span><img src="assets/fci/automotive.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block;" alt="" /> <span id="txt-dock-filter-parking"><?php echo $is_en ? 'Parking' : 'შშმპ პარკინგი'; ?></span></span>
      </button>
    </div>

    <!-- Popover Panel: Burger Menu -->
    <div id="dock-popover-menu" class="dock-popover-panel">
      <div class="dock-popover-header">
        <h4 id="txt-dock-menu-title"><?php echo $is_en ? 'Information' : 'ინფორმაცია'; ?></h4>
        <button class="dock-popover-close" onclick="toggleDockMenu()">&times;</button>
      </div>
      <div class="dock-popover-body">
        <ul class="dock-menu-list">
          <li><a class="dock-menu-item" href="<?php echo $is_en ? '/en/projects' : '/projects'; ?>" style="text-decoration:none;color:inherit;"><span><?php echo $is_en ? 'Create together · Projects' : 'შექმენი ერთად · პროექტები'; ?></span><span class="community-projects-menu-badge" id="dock-projects-badge" style="display:none">0</span><svg aria-hidden="true" class="dock-menu-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg></a></li>
          <li>
            <button class="dock-menu-item" onclick="openDockModal('dock-modal-about')">
              <span id="txt-dock-menu-about"><?php echo $is_en ? "About Us" : "ჩვენს შესახებ"; ?></span>
              <svg aria-hidden="true" class="dock-menu-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>
          </li>
          <li>
            <a class="dock-menu-item" href="<?php echo $is_en ? '/en/faq' : '/faq'; ?>" style="text-decoration:none;color:inherit;">
              <span id="txt-dock-menu-faq"><?php echo $is_en ? "FAQ" : "ხშირად დასმული კითხვები"; ?></span>
              <svg aria-hidden="true" class="dock-menu-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </a>
          </li>
          <li>
            <a class="dock-menu-item" href="<?php echo $is_en ? '/en/business' : '/business'; ?>" style="text-decoration:none;color:inherit;">
              <span><?php echo $is_en ? 'For Businesses' : 'კომპანიებისთვის'; ?></span><svg aria-hidden="true" class="dock-menu-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
            </a>
          </li>
          <li>
            <a class="dock-menu-item" href="<?php echo $is_en ? 'privacy?lang=en' : 'privacy'; ?>" style="text-decoration: none; width: 100%; display: flex; align-items: center; justify-content: space-between; color: inherit; padding: 10px 14px; font-family: var(--font-firago); font-size: 0.88rem; box-sizing: border-box;">
              <span id="txt-dock-menu-privacy"><?php echo $is_en ? 'Privacy Policy' : 'კონფიდენციალურობის პოლიტიკა'; ?></span>
              <svg aria-hidden="true" class="dock-menu-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 16px; height: 16px;">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </a>
          </li>
          <li>
            <a class="dock-menu-item" href="<?php echo $is_en ? '/en/contact' : '/contact'; ?>" style="text-decoration:none;color:inherit;">
              <span id="txt-dock-menu-contact"><?php echo $is_en ? "Contact" : "კონტაქტი"; ?></span>
              <svg aria-hidden="true" class="dock-menu-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </a>
          </li>
          <li>
            <a class="dock-menu-item" href="<?php echo $is_en ? '/en/terms' : '/terms'; ?>" style="text-decoration:none;color:inherit;"><span><?php echo $is_en ? 'Terms of Service' : 'მომსახურების პირობები'; ?></span><svg aria-hidden="true" class="dock-menu-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg></a>
          </li>
        </ul>
      </div>
    </div>

    <!-- Popover Panel: Favorites / Saved Places -->
    <div id="dock-popover-favorites" class="dock-popover-panel" style="width: 320px; max-width: calc(100vw - 32px);">
      <div class="dock-popover-header" style="display: flex; justify-content: space-between; align-items: center; padding: 12px 14px; border-bottom: 1px solid var(--border, #e2e8f0);">
        <div style="display: flex; align-items: center; gap: 6px;">
          <span style="font-size: 1.1rem;"><img src="assets/fci/bookmark.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block;" alt="" /></span>
          <h4 id="txt-dock-fav-title" style="margin: 0; font-family: var(--font-firago); font-weight: 500; color: var(--heading, #0f172a); font-size: 0.94rem;"><?php echo $is_en ? "Saved Places" : "შენახული ობიექტები"; ?></h4>
        </div>
        <button class="dock-popover-close" onclick="toggleFavoritesDockPopover(event)" style="background: none; border: none; font-size: 1.4rem; color: var(--text-light, #64748b); cursor: pointer;">&times;</button>
      </div>
      <div class="dock-popover-body" style="padding: 10px; max-height: 280px; overflow-y: auto;">
        <div id="dock-favorites-list" style="display: flex; flex-direction: column; gap: 8px;">
          <!-- Dynamically populated -->
        </div>
      </div>
    </div>

    <div class="dock-container">
      <!-- Burger Menu Button -->
      <button class="dock-btn-icon" onclick="toggleDockMenu()" title="<?php echo $is_en ? 'Menu' : 'მენიუ'; ?>" aria-label="<?php echo $is_en ? 'Information Menu' : 'ინფორმაციის მენიუ'; ?>">
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <line x1="3" y1="12" x2="21" y2="12"></line>
          <line x1="3" y1="6" x2="21" y2="6"></line>
          <line x1="3" y1="18" x2="21" y2="18"></line>
        </svg>
      </button>

      <div class="dock-separator"></div>

      <!-- Hub Website Button -->
      <button class="dock-btn" id="dock-btn-hub" aria-label="<?php echo $is_en ? 'Inclusive Hub Home' : 'ჰაბი / Inclusive Hub Home'; ?>" onclick="openHubWebsite()" title="<?php echo $is_en ? 'Inclusive International Hub' : 'ინკლუზიური საერთაშორისო ჰაბი'; ?>">
        <span class="dock-btn-content">
          <img src="assets/hub_logo.png" alt="Hub Logo" style="width: 20px; height: 20px; object-fit: contain; flex-shrink: 0;" />
          <span class="dock-label" id="lbl-dock-hub"><?php echo $is_en ? 'Hub' : 'ჰაბი'; ?></span>
        </span>

      </button>

      <div class="dock-separator"></div>

      <!-- Grouped AI Capsule: Assistant & Scanner -->
      <div class="dock-segment-group" id="dock-segment-ai-tools">
        <!-- Assistant (AI Chat) Button -->
        <button class="dock-btn dock-segment-btn" id="dock-btn-assistant" aria-label="<?php echo $is_en ? 'AI Assistant' : 'ინკლუზიური ასისტენტი / AI Assistant'; ?>" onclick="toggleAiChat()" title="<?php echo $is_en ? 'Inclusive AI Assistant' : 'ინკლუზიური მეგზური (AI ასისტენტი)'; ?>">
          <span class="dock-btn-content">
            <img src="assets/fci/assistant.svg" style="width: 22px; height: 22px; display: block;" alt="Assistant" />
            <span class="dock-label" id="lbl-dock-ai-chat" style="display: none !important;"><?php echo $is_en ? 'Assistant' : 'ასისტენტი'; ?></span>
          </span>
        </button>

        <div class="dock-segment-divider"></div>

        <!-- AI Scanner Button -->
        <button class="dock-btn dock-segment-btn" id="dock-btn-scanner" aria-label="<?php echo $is_en ? 'AI Accessibility Scanner' : 'AI სკანერი / AI Accessibility Scanner'; ?>" onclick="toggleScannerMenu(event)" title="<?php echo $is_en ? 'AI Scanner / Modes' : 'AI სკანერი / რეჟიმები'; ?>">
          <span class="dock-btn-content">
            <img src="assets/fci/camera_identification.svg" style="width: 22px; height: 22px; display: block;" alt="Scanner" />
            <span class="dock-label" id="lbl-dock-scanner" style="display: none !important;"><?php echo $is_en ? 'Scanner' : 'სკანერი'; ?></span>
          </span>
        </button>
      </div>

      <div class="dock-separator"></div>

      <!-- Grouped Navigation Capsule: Filter, Location, Saved -->
      <div class="dock-segment-group" id="dock-segment-tools">
        <!-- Quick Accessibility Filters Button -->
        <button class="dock-btn dock-segment-btn" id="dock-btn-quick-filters" onclick="toggleQuickFiltersDockBar(event)" title="<?php echo $is_en ? 'Quick Accessibility Filters' : 'ადაპტაციის სწრაფი ფილტრები'; ?>">
          <span class="dock-btn-content" style="position: relative;">
            <img src="assets/fci/filled_filter.svg" style="width: 22px; height: 22px; display: block;" alt="Filter" />
            <span class="dock-label" id="lbl-dock-quick-filters" style="display: none !important;"><?php echo $is_en ? 'Filters' : 'ფილტრები'; ?></span>
            <span id="dock-filters-count-badge" class="dock-badge" style="display: none; position: absolute; top: -7px; right: -9px; background: var(--primary); color: #fff; font-size: 0.65rem; font-weight: 500; width: 17px; height: 17px; border-radius: 50%; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(2, 132, 199, 0.4);">0</span>
          </span>
        </button>

        <div class="dock-segment-divider"></div>

        <!-- Near Me Button (Location) -->
        <button class="dock-btn dock-segment-btn" id="dock-btn-near-me" aria-label="<?php echo $is_en ? 'Near Me' : 'ჩემთან ახლოს / Near Me'; ?>" onclick="toggleNearMe()" title="<?php echo $is_en ? 'Near Me' : 'ჩემთან ახლოს'; ?>">
          <span class="dock-btn-content">
            <svg aria-hidden="true" class="dock-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
            <span class="dock-label" id="lbl-dock-near-me" style="display: none !important;"><?php echo $is_en ? 'Near Me' : 'ჩემთან ახლოს'; ?></span>
          </span>
        </button>

        <div class="dock-segment-divider dock-desktop-only"></div>

        <!-- Favorites / Saved Places Button (Desktop Only) -->
        <button class="dock-btn dock-segment-btn dock-desktop-only" id="dock-btn-favorites" onclick="toggleFavoritesDockPopover(event)" title="<?php echo $is_en ? 'Saved Places' : 'შენახული ობიექტები'; ?>">
          <span class="dock-btn-content" style="position: relative; display: flex; align-items: center; gap: 5px;">
            <img src="assets/fci/bookmark.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block;" alt="Favorites" />
            <span class="dock-label" id="lbl-dock-favorites" style="display: none !important;"><?php echo $is_en ? 'Saved' : 'შენახული'; ?></span>
            <span id="dock-favorites-count-badge" class="dock-badge" style="display: none; position: absolute; top: -7px; right: -9px; background: #eab308; color: #fff; font-size: 0.65rem; font-weight: 500; width: 17px; height: 17px; border-radius: 50%; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(234, 179, 8, 0.4);">0</span>
          </span>
        </button>
      </div>

      <div class="dock-separator"></div>

      <!-- Volunteer Mode / Chat Button (with custom slide-and-swap hover effect) -->
      <button class="dock-btn dock-btn-volunteer-accent" id="dock-btn-volunteer" aria-label="<?php echo $is_en ? 'Volunteer Mode' : 'მოხალისე რეჟიმი / Volunteer Mode'; ?>" onclick="toggleVolunteerMode(!isVolunteerMode)" title="<?php echo $is_en ? 'Volunteer Mode / Chat' : 'მოხალისეობის რეჟიმი / ჩატი'; ?>">
        <span class="dock-volunteer-text" id="lbl-dock-volunteer"><?php echo $is_en ? "Volunteer" : "მოხალისე"; ?></span>
        <div class="dock-volunteer-icon-wrapper" id="dock-volunteer-icon-box">
          <img id="dock-volunteer-icon" src="assets/fci/like.svg" alt="Volunteer" />
        </div>
      </button>

      <div class="dock-separator"></div>

      <!-- User Cabinet / Auth Button -->
      <div id="dock-auth-profile-area">
        <!-- Populated dynamically via updateAuthProfileUI() -->
      </div>
    </div>
  </div>

  <!-- ACCESSIBILITY ROUTE BUILDER PANEL -->
  <div id="route-builder-panel" class="route-panel-glass" style="display: none; position: fixed; top: 16px; left: 412px; z-index: 15000; width: 360px; max-width: calc(100vw - 430px); background: var(--card-bg, #ffffff); border: 1px solid rgba(226, 232, 240, 0.9); border-radius: 24px; box-shadow: 0 16px 40px rgba(0, 0, 0, 0.14); padding: 16px; box-sizing: border-box; backdrop-filter: blur(16px); transition: max-height 0.3s ease;">
    <!-- Drag / Collapse Handle for Mobile & Desktop -->
    <div id="route-panel-handle" onclick="toggleRoutePanelCollapse(event)" style="display: flex; justify-content: center; align-items: center; padding: 2px 0 8px 0; cursor: pointer; user-select: none;">
      <div style="width: 36px; height: 4px; border-radius: 9999px; background: #cbd5e1;"></div>
    </div>

    <!-- Panel Header (Draggable on Desktop) -->
    <div id="route-panel-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px solid var(--border, #e2e8f0); cursor: move; user-select: none;">
      <div style="display: flex; align-items: center; gap: 8px;">
        <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; vertical-align: middle;">explore</span>
        <h3 id="txt-route-title" style="margin: 0; font-size: 1.02rem; font-weight: 500; color: var(--heading, #0f172a); font-family: var(--font-firago);"><?php echo $is_en ? "Route" : "მარშრუტი"; ?></h3>
      </div>
      <div style="display: flex; align-items: center; gap: 6px;">
        <button id="btn-toggle-route-collapse" onclick="toggleRoutePanelCollapse(event)" title="<?php echo $is_en ? 'Collapse' : 'ჩაკეცვა'; ?>" style="background: var(--bg-hover, #f1f5f9); border: none; border-radius: 50%; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: var(--text-light, #64748b); font-size: 0.85rem; font-weight: 500;">▼</button>
        <button onclick="closeAccessibleRoute()" style="background: var(--bg-hover, #f1f5f9); border: none; border-radius: 50%; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; cursor: pointer; color: var(--text-light, #64748b); font-size: 1.1rem;">&times;</button>
      </div>
    </div>

    <!-- Collapsible Body Wrapper -->
    <div id="route-panel-body">
      <!-- Mode Selector Tabs -->
      <div style="display: flex; gap: 6px; background: #f8fafc; padding: 4px; border-radius: 14px; margin-bottom: 12px; border: 1px solid #f1f5f9;">
        <button id="btn-route-mode-wheelchair" onclick="setRouteTravelMode('wheelchair')" style="flex: 1; padding: 8px 10px; border-radius: 10px; border: none; background: #ffffff; color: #0284c7; font-weight: 500; font-size: 0.76rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px; box-shadow: 0 2px 6px rgba(0,0,0,0.05); transition: all 0.2s; font-family: var(--font-firago);">
          <span class="a11y-icon" aria-hidden="true" style="font-size: 17px; vertical-align: middle; margin-right: 4px;" data-a11y-icon="wheelchair"></span> <span id="lbl-route-mode-wheelchair"><?php echo $is_en ? "Wheelchair" : "ეტლით"; ?></span>
        </button>
        <button id="btn-route-mode-pedestrian" onclick="setRouteTravelMode('pedestrian')" style="flex: 1; padding: 8px 10px; border-radius: 10px; border: none; background: transparent; color: #64748b; font-weight: 400; font-size: 0.76rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 4px; transition: all 0.2s; font-family: var(--font-firago);">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 17px; vertical-align: middle; margin-right: 4px;">directions_walk</span> <span id="lbl-route-mode-pedestrian"><?php echo $is_en ? "Pedestrian" : "ადაპტირებული ფეხით"; ?></span>
        </button>
      </div>

      <!-- Inputs Box (A to B) -->
      <div style="display: flex; flex-direction: column; gap: 8px; background: #f8fafc; padding: 10px 12px; border-radius: 16px; margin-bottom: 12px; border: 1px solid #f1f5f9;">
        <!-- Origin (A) -->
        <div style="display: flex; align-items: center; gap: 10px;">
          <span style="width: 10px; height: 10px; border-radius: 50%; background: #22c55e; flex-shrink: 0; display: inline-block;"></span>
          <input type="text" id="route-origin-input" value="<?php echo $is_en ? 'My Location (GPS)' : 'ჩემი მდებარეობა (GPS)'; ?>" readonly style="width: 100%; border: none; background: transparent; font-size: 0.82rem; font-weight: 400; color: var(--text, #334155); outline: none; font-family: var(--font-firago);" />
        </div>
        <div style="height: 1px; background: #e2e8f0; margin-left: 20px;"></div>
        <!-- Destination (B) -->
        <div style="display: flex; align-items: center; gap: 10px;">
          <span style="width: 10px; height: 10px; border-radius: 50%; background: #0284c7; flex-shrink: 0; display: inline-block;"></span>
          <input type="text" id="route-destination-input" value="<?php echo $is_en ? 'Selected Venue' : 'არჩეული ობიექტი'; ?>" readonly style="width: 100%; border: none; background: transparent; font-size: 0.84rem; font-weight: 500; color: var(--heading, #0f172a); outline: none; font-family: var(--font-firago);" />
        </div>
      </div>

      <!-- Summary Statistics Box -->
      <div id="route-summary-box" style="display: flex; justify-content: space-between; align-items: center; background: rgba(2, 132, 199, 0.06); border: 1px solid rgba(2, 132, 199, 0.15); padding: 10px 12px; border-radius: 14px; margin-bottom: 12px;">
        <div>
          <div id="route-dist-time" style="font-size: 0.92rem; font-weight: 500; color: #0369a1; font-family: var(--font-firago);"><?php echo $is_en ? '-- km (-- min)' : '-- კმ (-- წთ)'; ?></div>
          <div id="route-safety-badge" style="font-size: 0.73rem; font-weight: 400; color: var(--text-light, #64748b); margin-top: 2px; font-family: var(--font-firago);"><?php echo $is_en ? 'Wheelchair accessibility, steps, slopes and barriers have not been verified.' : 'ეტლით გავლადობა, საფეხურები, დახრილობა და ბარიერები გადამოწმებული არ არის.'; ?></div>
        </div>
        <button id="btn-route-audio-summary" onclick="speakRouteSummary()" title="Audio Navigation" style="display: none; background: #0284c7; color: white; border: none; border-radius: 12px; padding: 6px 10px; font-size: 0.78rem; font-weight: 500; cursor: pointer; align-items: center; gap: 4px; transition: transform 0.2s; font-family: var(--font-firago);">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 17px; vertical-align: middle; margin-right: 4px;">volume_up</span> <span id="lbl-route-audio">Listen</span>
        </button>
      </div>

      <!-- Step-by-Step Directions List -->
      <div id="route-steps-container" style="max-height: 150px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; padding-right: 4px;">
        <!-- Steps loaded dynamically -->
      </div>

      <!-- Action Buttons Footer -->
      <div style="margin-top: 12px; display: flex; gap: 8px;">
        <button onclick="clearAccessibleRoute()" style="flex: 1; padding: 9px; border-radius: 12px; border: none; background: transparent; color: var(--text-light, #64748b); font-weight: 500; font-size: 0.8rem; cursor: pointer; font-family: var(--font-firago);">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 17px; vertical-align: middle; margin-right: 4px;">close</span> <span id="lbl-route-close"><?php echo $is_en ? "Close" : "დახურვა"; ?></span>
        </button>
      </div>
    </div>
  </div>

  <!-- Large Popup Modals for the Burger Menu Links -->
  <div class="modal-overlay" id="dock-modal-about" onclick="closeDockModal('dock-modal-about')" style="z-index: 20000;">
    <div class="modal-content" onclick="event.stopPropagation()" style="max-width: 650px; background: var(--card-bg) !important; border: 1px solid var(--border) !important; box-shadow: 0 10px 40px rgba(0,0,0,0.2) !important; border-radius: 28px !important; padding: 24px !important; box-sizing: border-box;">
      <div class="modal-header" style="border-bottom: 1px solid var(--border); padding-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
        <h3 class="modal-title" id="txt-dock-modal-about-title" style="font-family: var(--font-firago); font-weight: 500; color: var(--heading); margin: 0;"><?php echo $is_en ? 'About Us' : 'ჩვენს შესახებ'; ?></h3>
        <button class="modal-close-btn" onclick="closeDockModal('dock-modal-about')" style="background: none; border: none; font-size: 1.8rem; color: var(--text-light); cursor: pointer;">&times;</button>
      </div>
      <div class="modal-body" id="txt-dock-modal-about-body" style="padding: 24px 0; line-height: 1.7; font-family: var(--font-firago); font-size: 0.94rem; color: var(--text);">
        <p><span><?php echo $is_en ? 'Inclusive Maps' : 'ინკლუზიური რუკა (Inclusive Maps)'; ?></span> <?php echo $is_en ? 'is an innovative technological platform created by NNLE "Inclusive International Hub" to foster independent mobility and equal accessibility for persons with disabilities.' : 'წარმოადგენს ა(ა)იპ <span>„ინკლუზიური საერთაშორისო ჰაბის“</span> მოწინავე ტექნოლოგიურ პროექტს, რომელიც შექმნილია შშმ პირებისთვის დამოუკიდებელი გადაადგილებისა და თანაბარი შესაძლებლობების შესაქმნელად.'; ?></p>
        <p style="margin-top: 12px;"><?php echo $is_en ? 'Our mission is to cultivate an inclusive, barrier-free environment across Georgia. The platform enables users with special needs to discover verified accessible venues (ramps, elevators, accessible restrooms) and request volunteer companions for escorting and social integration.' : 'ჩვენი მისიაა ქვეყანაში ინკლუზიური და ხელმისაწვდომი გარემოს შექმნის ხელშეწყობა. პროექტის ფარგლებში შშმ პირებს ეძლევათ შესაძლებლობა მარტივად მოიძიონ მათ საჭიროებებზე ადაპტირებული საჯარო თუ კერძო სივრცეები (როგორიცაა პანდუსები, ლიფტები, სველი წერტილები და სხვა) და საჭიროების შემთხვევაში დაუკავშირდნენ მოხალისე მეგზურებს, რომლებიც დაეხმარებიან მათ გადაადგილებაში.'; ?></p>
        
        <div style="margin-top: 16px; padding: 16px; background: rgba(2, 105, 153, 0.05); border-left: 4px solid var(--primary); border-radius: 8px;">
          <h4 style="margin: 0 0 8px 0; font-family: var(--font-firago); font-weight: 500; color: var(--primary);"><?php echo $is_en ? 'Corporate Social Responsibility (CSR)' : 'კერძო სექტორისა და ბიზნესის სოციალური პასუხისმგებლობა'; ?></h4>
          <p style="margin: 0; font-size: 0.88rem; color: var(--text);"><?php echo $is_en ? 'Companies and organizations can list their branches on our platform. This empowers businesses to elevate CSR, demonstrate commitment to equality, and make services accessible to all patrons.' : 'კომპანიებსა და ბიზნესებს აქვთ უნიკალური შესაძლებლობა განათავსონ თავიანთი ობიექტები ჩვენს პლატფორმაზე. ეს არის საუკეთესო გზა კომპანიებისთვის, რათა <span>გაზარდონ თავიანთი სოციალური პასუხისმგებლობა შშმ პირების მიმართ</span>, აჩვენონ საზოგადოებას, რომ ზრუნავენ თანაბარ ხელმისაწვდომობაზე და გახადონ თავიანთი სერვისები ყველასთვის ხელმისაწვდომი. ხელმისაწვდომი გარემოს პოპულარიზაცია ზრდის ბიზნესის რეპუტაციას და ხელს უწყობს თანასწორ საზოგადოებას.'; ?></p>
        </div>
      </div>
    </div>
  </div>

  <div class="modal-overlay" id="dock-modal-faq" onclick="closeDockModal('dock-modal-faq')" style="z-index: 20000;">
    <div class="modal-content" onclick="event.stopPropagation()" style="max-width: 650px; background: var(--card-bg) !important; border: 1px solid var(--border) !important; box-shadow: 0 10px 40px rgba(0,0,0,0.2) !important; border-radius: 28px !important; padding: 24px !important; box-sizing: border-box;">
      <div class="modal-header" style="border-bottom: 1px solid var(--border); padding-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
        <h3 class="modal-title" id="txt-dock-modal-faq-title" style="font-family: var(--font-firago); font-weight: 500; color: var(--heading); margin: 0;"><?php echo $is_en ? 'Frequently Asked Questions' : 'ხშირად დასმული კითხვები'; ?></h3>
        <button class="modal-close-btn" onclick="closeDockModal('dock-modal-faq')" style="background: none; border: none; font-size: 1.8rem; color: var(--text-light); cursor: pointer;">&times;</button>
      </div>
      <div class="modal-body" id="txt-dock-modal-faq-body" style="padding: 24px 0; line-height: 1.7; font-family: var(--font-firago); font-size: 0.94rem; color: var(--text); max-height: 380px; overflow-y: auto;">
        <p style="font-weight: 500; margin-bottom: 4px;"><?php echo $is_en ? '1. Is adding venues paid?' : '1. ფასიანია თუ არა ობიექტების დამატება?'; ?></p>
        <p style="margin-bottom: 16px; color: var(--text-light);"><?php echo $is_en ? 'Adding a venue is free for everyone, including businesses. Accessibility verification is a separate review.' : 'ობიექტის დამატება ყველასთვის, მათ შორის ბიზნესისთვის, უფასოა. ხელმისაწვდომობის ვერიფიკაცია ცალკე შემოწმებაა.'; ?></p>
        
        <p style="font-weight: 500; margin-bottom: 4px;"><?php echo $is_en ? '2. Who are the companions?' : '2. ვინ არიან მეგზურები?'; ?></p>
        <p style="margin-bottom: 16px; color: var(--text-light);"><?php echo $is_en ? 'Our companions are verified volunteers dedicated to supporting persons with disabilities in city navigation and socialization.' : 'ჩვენი მეგზურები არიან ნებაყოფლობით დარეგისტრირებული მოხალისეები, რომლებსაც სურთ დაეხმარონ შშმ პირებს გადაადგილებაში. მათ გავლილი აქვთ შესაბამისი მოსამზადებელი ინსტრუქტაჟი.'; ?></p>

        <p style="font-weight: 500; margin-bottom: 4px;"><?php echo $is_en ? '3. How do I contact a volunteer?' : '3. როგორ დავუკავშირდე მოხალისეს?'; ?></p>
        <p style="margin-bottom: 8px; color: var(--text-light);"><?php echo $is_en ? 'When selecting any venue on the map, click "Request Companion". Fill in the desired meeting time and location, and available nearby volunteers will be notified instantly.' : 'რუკაზე სასურველი ობიექტის არჩევისას გამოჩნდება ღილაკი "მოითხოვე მეგზური". შეავსეთ შეხვედრის დრო და ლოკაცია, რის შემდეგაც უახლოეს მოხალისეს ტელეფონზე მიუვა შეტყობინება.'; ?></p>
      </div>
    </div>
  </div>

  <div class="modal-overlay" id="dock-modal-contact" onclick="closeDockModal('dock-modal-contact')" style="z-index: 20000;">
    <div class="modal-content" onclick="event.stopPropagation()" style="max-width: 650px; background: var(--card-bg) !important; border: 1px solid var(--border) !important; box-shadow: 0 10px 40px rgba(0,0,0,0.2) !important; border-radius: 28px !important; padding: 24px !important; box-sizing: border-box;">
      <div class="modal-header" style="border-bottom: 1px solid var(--border); padding-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
        <h3 class="modal-title" id="txt-dock-modal-contact-title" style="font-family: var(--font-firago); font-weight: 500; color: var(--heading); margin: 0;"><?php echo $is_en ? 'Contact Us' : 'კონტაქტი'; ?></h3>
        <button class="modal-close-btn" onclick="closeDockModal('dock-modal-contact')" style="background: none; border: none; font-size: 1.8rem; color: var(--text-light); cursor: pointer;">&times;</button>
      </div>
      <div class="modal-body" id="txt-dock-modal-contact-body" style="padding: 24px 0; line-height: 1.7; font-family: var(--font-firago); font-size: 0.94rem; color: var(--text);">
        <p><?php echo $is_en ? 'If you have questions or would like to partner with us, feel free to reach out anytime:' : 'თუ გაქვთ კითხვები ან გსურთ ჩვენთან თანამშრომლობა, დაგვიკავშირდით ნებისმიერ დროს:'; ?></p>
        <div style="margin-top: 16px; display: flex; flex-direction: column; gap: 10px;">
          <p><span style="font-weight: 600;"><?php echo $is_en ? 'Email:' : 'ელ-ფოსტა:'; ?></span> <a href="mailto:<?= htmlspecialchars($contactEmail, ENT_QUOTES) ?>" style="color: var(--primary); text-decoration: underline; font-weight: 500;"><?= htmlspecialchars($contactEmail) ?></a></p>
          <p><span style="font-weight: 600;"><?php echo $is_en ? 'Phone:' : 'ტელეფონი:'; ?></span> <a href="tel:<?= htmlspecialchars($contactPhoneHref, ENT_QUOTES) ?>" style="color: var(--primary); text-decoration: underline; font-weight: 500;"><?= htmlspecialchars($contactPhoneDisplay) ?></a></p>
          <p><span style="font-weight: 600;"><?php echo $is_en ? 'Address:' : 'მისამართი:'; ?></span> <a href="https://maps.google.com/?q=41.7247,44.7397" target="_blank" rel="noopener noreferrer" style="color: var(--primary); text-decoration: underline; font-weight: 500;"><?php echo $is_en ? '9a Shalva Nutsubidze St, Tbilisi, Georgia' : 'თბილისი, საქართველო, შალვა ნუცუბიძის ქუჩა 9ა'; ?></a></p>
        </div>
      </div>
    </div>
  </div>

  






  <!-- ULTRA FORCED DOCK STYLES BEFORE BODY END -->
  


  <!-- Share Route Modal -->
  <div id="modal-share-route" class="scanner-modal-overlay" onclick="closeShareRouteModal()" style="display: none; position: fixed; inset: 0; width: 100vw; height: 100vh; background: rgba(15, 23, 42, 0.65); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); z-index: 999999; align-items: center; justify-content: center; padding: 16px; box-sizing: border-box;">
    <div class="modal-content" onclick="event.stopPropagation()" style="max-width: 460px; width: 100%; border-radius: 24px; padding: 24px; background: var(--card-bg, #ffffff); box-shadow: 0 25px 60px rgba(0,0,0,0.3); border: 1px solid var(--border, #e2e8f0); position: relative; margin: auto; box-sizing: border-box;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; padding-bottom: 12px; border-bottom: 1px solid #f1f5f9;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="width: 38px; height: 38px; border-radius: 12px; background: rgba(34, 197, 94, 0.12); color: #16a34a; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
            <span class="material-symbols-rounded" style="font-size: 22px;">share</span>
          </div>
          <div>
            <h4 style="margin: 0; font-family: var(--font-firago); font-size: 1rem; font-weight: 700; color: var(--heading, #0f172a);"><?php echo $is_en ? 'Share Route' : 'მარშრუტის გაზიარება'; ?></h4>
            <span style="font-size: 0.75rem; color: #64748b; font-family: var(--font-firago);"><?php echo $is_en ? 'Inclusive Hub Navigator' : 'ინკლუზიური რუკა'; ?></span>
          </div>
        </div>
        <button type="button" onclick="closeShareRouteModal()" style="background: none; border: none; font-size: 1.6rem; color: #94a3b8; cursor: pointer; line-height: 1; padding: 4px;" aria-label="<?php echo $is_en ? 'Close' : 'დახურვა'; ?>">&times;</button>
      </div>
      
      <p style="font-family: var(--font-firago); font-size: 0.84rem; color: #64748b; margin-top: 0; margin-bottom: 16px; line-height: 1.5;">
        <?php echo $is_en ? 'Share your route so family or friends can view it on the map. Wheelchair accessibility, steps, slopes and barriers have not been verified.' : 'გაუზიარეთ მარშრუტი ოჯახის წევრებს ან მეგობრებს რუკაზე სანახავად. გზის ეტლით გავლადობა, საფეხურები, დახრილობა და ბარიერები გადამოწმებული არ არის.'; ?>
      </p>

      <!-- Direct Link Preview Input Row -->
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 14px; padding: 8px 12px; margin-bottom: 14px; display: flex; align-items: center; gap: 8px;">
        <span class="material-symbols-rounded" style="color: #64748b; font-size: 18px; flex-shrink: 0;">link</span>
        <input type="text" id="txt-share-route-url-input" readonly style="flex: 1; border: none; background: transparent; font-family: var(--font-firago); font-size: 0.78rem; color: #334155; outline: none; text-overflow: ellipsis; white-space: nowrap; overflow: hidden;" value="https://inclusivemap.app/?nav=1">
        <button type="button" id="btn-share-copy-inline" onclick="copyNavigatorRouteUrl()" style="background: #0284c7; color: #ffffff; border: none; border-radius: 8px; padding: 6px 12px; font-family: var(--font-firago); font-size: 0.76rem; font-weight: 700; cursor: pointer; flex-shrink: 0; transition: all 0.2s ease;">
          <?php echo $is_en ? 'Copy' : 'კოპირება'; ?>
        </button>
      </div>

      <div style="display: flex; flex-direction: column; gap: 10px;">
        <a id="btn-share-route-whatsapp" href="#" target="_blank" class="drawer-nav-share-link whatsapp" style="text-decoration: none; padding: 12px 16px;">
          <span class="material-symbols-rounded" style="font-size: 22px; color: #16a34a;">chat</span>
          <span style="flex: 1; font-family: var(--font-firago); font-size: 0.88rem; font-weight: 700;"><?php echo $is_en ? 'Send via WhatsApp' : 'WhatsApp-ით გაგზავნა'; ?></span>
          <span class="material-symbols-rounded" style="font-size: 18px; color: #94a3b8;">open_in_new</span>
        </a>
      </div>
    </div>
  </div>
    

