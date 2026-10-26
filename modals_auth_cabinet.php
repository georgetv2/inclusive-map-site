<div class="scanner-modal-overlay" id="cabinet-modal">
    <div class="scanner-modal-content cabinet-modal-panel" style="max-width: 840px; width: 94%; height: auto; max-height: 90vh; padding: 0; border-radius: 28px; display: flex; flex-direction: row; overflow: hidden; background: var(--bg, #ffffff); box-shadow: 0 30px 60px -12px rgba(0,0,0,0.35); border: 1px solid rgba(255,255,255,0.2);">

    <!-- Desktop Cabinet Left Sidebar (Visible ONLY on Desktop min-width: 769px) -->
    <div class="cabinet-desktop-sidebar">
      <div class="cabinet-sidebar-user">
        <div class="cabinet-sidebar-avatar-wrapper" onclick="document.getElementById('cabinet-avatar-input').click()">
          <img id="cabinet-sidebar-avatar-img" src="https://ui-avatars.com/api/?name=U&background=0284c7&color=fff&size=128" alt="Avatar" class="cabinet-sidebar-avatar">
          <div class="cabinet-sidebar-camera-icon">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          </div>
        </div>
        <div class="cabinet-sidebar-user-info">
          <h4 id="cabinet-sidebar-user-name" class="cabinet-sidebar-name">User Name</h4>
          <div id="cabinet-sidebar-user-role"></div>
        </div>
      </div>
      
      <div class="cabinet-sidebar-nav">
        <button class="cabinet-sidebar-nav-item active" id="sidebar-nav-profile" onclick="switchCabinetMainTab('profile')">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          <span>პროფილი</span>
        </button>
        <button class="cabinet-sidebar-nav-item" id="sidebar-nav-missions" onclick="switchCabinetMainTab('missions')">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
          <span>მისიები</span>
        </button>
        <div class="cabinet-sidebar-subnav">
          <button class="cabinet-sidebar-subitem" id="sidebar-subitem-offered" onclick="switchCabinetMainTab('missions'); setCabinetMissionsSubFilter('offered');">
            <span id="sidebar-txt-offered"><span class="material-symbols-rounded" style="font-size: 15px; color: #eab308; vertical-align: middle;">waving_hand</span> შეთავაზებები</span>
            <span id="sidebar-cnt-offered" class="cabinet-sidebar-subcount">0</span>
          </button>
          <button class="cabinet-sidebar-subitem" id="sidebar-subitem-active" onclick="switchCabinetMainTab('missions'); setCabinetMissionsSubFilter('active');">
            <span id="sidebar-txt-active"><span class="material-symbols-rounded" style="font-size: 15px; color: #16a34a; vertical-align: middle;">check_circle</span> დადასტურებული</span>
            <span id="sidebar-cnt-active" class="cabinet-sidebar-subcount">0</span>
          </button>
          <button class="cabinet-sidebar-subitem" id="sidebar-subitem-pending" onclick="switchCabinetMainTab('missions'); setCabinetMissionsSubFilter('pending');">
            <span id="sidebar-txt-pending"><span class="material-symbols-rounded" style="font-size: 15px; color: #f59e0b; vertical-align: middle;">schedule</span> მოლოდინში</span>
            <span id="sidebar-cnt-pending" class="cabinet-sidebar-subcount">0</span>
          </button>
          <button class="cabinet-sidebar-subitem" id="sidebar-subitem-completed" onclick="switchCabinetMainTab('missions'); setCabinetMissionsSubFilter('completed');">
            <span id="sidebar-txt-completed"><span class="material-symbols-rounded" style="font-size: 15px; color: #64748b; vertical-align: middle;">task_alt</span> შესრულებული</span>
            <span id="sidebar-cnt-completed" class="cabinet-sidebar-subcount">0</span>
          </button>
        </div>
      </div>

      <button class="cabinet-sidebar-nav-item" onclick="logoutUser()" style="margin-top: auto; color: #ef4444 !important;" id="cabinet-sidebar-logout-btn">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        <span id="sidebar-txt-logout">გასვლა</span>
      </button>
    </div>

    <!-- Main Cabinet Content Body -->
    <div class="cabinet-modal-main-body" style="flex: 1; display: flex; flex-direction: column; overflow-y: auto; padding: 18px 22px; position: relative;">
      <button type="button" class="scanner-close cabinet-mobile-close-btn" onclick="closeCabinetModal()" aria-label="დახურვა" style="position: absolute; top: 12px; right: 18px; z-index: 10; font-size: 1.6rem; background: none; border: none; cursor: pointer; color: var(--text-light); line-height: 1;">&times;</button>
      <h3 id="txt-cabinet-title" style="display: none;"></h3>

      <!-- User Profile Header Summary Card -->
      <div class="cabinet-user-header-card" style="padding: 14px 16px; border: none; border-radius: 20px; background: #f8fafc; display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.03); box-sizing: border-box;">
        <div class="cabinet-mobile-cover" id="cabinet-mobile-cover" data-cover-theme="1">
        </div>
        <div class="cabinet-user-identity" style="display: flex; align-items: center; gap: 12px; min-width: 0;">
          <div class="cabinet-mobile-avatar-wrap" style="position: relative; width: 48px; height: 48px; flex-shrink: 0; cursor: pointer;" onclick="document.getElementById('cabinet-avatar-input').click()" title="ფოტოს შეცვლა / Change Photo">
            <img id="cabinet-avatar-img" src="" style="width: 48px; height: 48px; border-radius: 14px; object-fit: cover; border: 2px solid var(--primary); background: var(--background);">
            <div style="position: absolute; bottom: -2px; right: -2px; width: 20px; height: 20px; border-radius: 50%; background: var(--primary); border: 2px solid var(--card-bg); display: flex; align-items: center; justify-content: center; color: white; box-shadow: 0 2px 4px rgba(0,0,0,0.15);">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
            </div>
            <input type="file" id="cabinet-avatar-input" accept="image/*" style="display: none;" onchange="handleAvatarUpload(event)">
          </div>
          <div style="min-width: 0; flex: 1;">
            <h4 id="cabinet-user-name" style="margin: 0; font-size: 1.02rem; font-weight: 500; color: var(--heading); font-family: var(--font-firago); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"></h4>
            <div id="cabinet-user-role" style="display: inline-block; margin-top: 3px;"></div>
          </div>
          <div class="cabinet-mobile-quick-actions">
            <button type="button" class="cabinet-mobile-quick-edit" onclick="toggleCabinetEditProfile(true)"><span class="material-symbols-rounded" aria-hidden="true">edit</span><span>რედაქტირება</span></button>
          </div>
        </div>
        <p class="cabinet-mobile-header-bio" id="cabinet-mobile-header-bio" hidden></p>
        <div class="cabinet-mobile-overview-stats" id="cabinet-mobile-overview-stats" hidden></div>
        <div class="cabinet-mobile-overview-details" id="cabinet-mobile-overview-details">
          <section class="cabinet-mobile-friends" id="cabinet-mobile-friends" aria-live="polite" hidden></section>
          <section class="cabinet-mobile-collection" id="cabinet-mobile-visits" aria-live="polite" hidden></section>
          <section class="cabinet-mobile-collection" id="cabinet-mobile-projects" aria-live="polite" hidden></section>
        </div>
      </div>

      <!-- Main Navigation Menu Tabs Bar -->
      <div class="cabinet-main-tabs-bar" style="display: flex; gap: 6px; margin-bottom: 12px; background: var(--background); padding: 4px; border-radius: 12px; border: none;">
        <button id="cabinet-main-tab-missions" onclick="switchCabinetMainTab('missions')" style="flex: 1; height: 34px; border-radius: 10px; border: none; font-weight: 500; font-size: 0.82rem; font-family: var(--font-firago); cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; transition: all 0.2s;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
          <span id="txt-tab-missions">მისიები</span>
          <span id="cabinet-missions-badge" style="padding: 1px 6px; border-radius: 10px; font-size: 0.65rem; background: var(--primary); color: white;">0</span>
        </button>
        <button id="cabinet-main-tab-profile" onclick="switchCabinetMainTab('profile')" style="flex: 1; height: 34px; border-radius: 10px; border: none; font-weight: 500; font-size: 0.82rem; font-family: var(--font-firago); cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; transition: all 0.2s;">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
          <span id="txt-tab-profile">პროფილი</span>
        </button>
      </div>

      <!-- MAIN TAB CONTENT CONTAINER -->
      <div style="flex: 1; overflow-y: auto; padding-right: 2px;">
        
        <!-- SECTION 1: PROFILE TAB CONTENT -->
        <div id="cabinet-section-profile" style="display: none; flex-direction: column; gap: 12px;">
          <div class="cabinet-mobile-social">
            <section class="cabinet-mobile-impact" id="cabinet-mobile-impact" hidden></section>
          </div>
          <!-- Profile View Block -->
          <div id="cabinet-profile-view-block" style="padding: 16px; border: none; border-radius: 20px; background: #f8fafc;">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;">
              <h5 id="txt-cabinet-personal-info" style="margin: 0; font-size: 0.88rem; font-weight: 500; color: var(--heading); font-family: var(--font-firago);">პირადი მონაცემები</h5>
              <button onclick="toggleCabinetEditProfile(true)" style="padding: 4px 10px; border-radius: 8px; border: none; background: var(--background); color: var(--text); font-size: 0.74rem; font-weight: 400; font-family: var(--font-firago); cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                <span id="txt-cabinet-edit-profile-btn">რედაქტირება</span>
              </button>
            </div>
            
            <div id="cabinet-user-details" style="font-size: 0.76rem; font-family: var(--font-firago); display: flex; flex-direction: column; gap: 8px;"></div>
          </div>

          <!-- Edit Profile Form (Inline inside Profile Tab) -->
          <form id="cabinet-edit-profile-form" onsubmit="handleCabinetEditProfileSubmit(event)" style="display: none; padding: 12px; border: none; border-radius: 12px; background: var(--background); flex-direction: column; gap: 8px;">
            <div style="display: flex; align-items: center; justify-content: space-between;">
              <h4 style="margin: 0; font-size: 0.88rem; font-weight: 500; color: var(--heading); font-family: var(--font-firago);" id="txt-cabinet-edit-title">მონაცემების რედაქტირება</h4>
              <button type="button" onclick="toggleCabinetEditProfile(false)" style="background: none; border: none; font-size: 0.72rem; color: var(--text-light); cursor: pointer;" id="btn-edit-cancel-top">გაუქმება</button>
            </div>
            <div class="cabinet-mobile-profile-tabs" role="tablist" aria-label="პროფილის განყოფილებები">
              <button type="button" class="is-active" data-edit-tab="personal" onclick="switchCabinetMobileEditTab('personal')" role="tab" aria-selected="true"><span class="material-symbols-rounded" aria-hidden="true">person</span><span>პირადი</span></button>
              <button type="button" data-edit-tab="needs" onclick="switchCabinetMobileEditTab('needs')" role="tab" aria-selected="false"><span class="a11y-icon" aria-hidden="true" data-a11y-icon="wheelchair"></span><span>საჭიროებები</span></button>
              <button type="button" data-edit-tab="password" onclick="switchCabinetMobileEditTab('password')" role="tab" aria-selected="false"><span class="material-symbols-rounded" aria-hidden="true">lock</span><span>პაროლი</span></button>
            </div>
            <div class="cabinet-mobile-photo-actions">
              <button type="button" onclick="document.getElementById('cabinet-avatar-input').click()"><span class="material-symbols-rounded" aria-hidden="true">photo_camera</span><span>ფოტოს შეცვლა</span></button>
              <button type="button" class="cabinet-mobile-cover-button" onclick="toggleCabinetMobileCoverPicker()" aria-controls="cabinet-mobile-cover-picker" aria-expanded="false"><span class="material-symbols-rounded" aria-hidden="true">wallpaper</span><span>ქავერის შეცვლა</span></button>
            </div>
            <div class="cabinet-mobile-cover-picker" id="cabinet-mobile-cover-picker" hidden>
              <span>აირჩიეთ ქავერი</span>
              <div class="cabinet-mobile-cover-options" role="radiogroup" aria-label="ქავერის არჩევა">
                <?php for ($coverTheme = 1; $coverTheme <= 10; $coverTheme++): ?>
                <label class="cabinet-mobile-cover-option"><input type="radio" name="cabinet-mobile-cover-theme" value="<?php echo $coverTheme; ?>" aria-label="ქავერი <?php echo $coverTheme; ?>" onchange="selectCabinetMobileCoverTheme(this.value)"><span data-cover-theme="<?php echo $coverTheme; ?>"><?php echo str_pad((string)$coverTheme, 2, '0', STR_PAD_LEFT); ?></span></label>
                <?php endfor; ?>
              </div>
            </div>

            <div class="cabinet-mobile-personal-field" style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
              <div class="form-group" style="margin: 0;">
                <label style="display:block; font-size: 0.72rem; font-weight: 400; margin-bottom: 2px; color: var(--text-light);" id="lbl-edit-fullname">სრული სახელი</label>
                <input type="text" id="edit-fullname" required style="width:100%; padding: 6px 8px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.80rem; box-sizing: border-box;">
              </div>
              <div class="form-group" style="margin: 0;">
                <label style="display:block; font-size: 0.72rem; font-weight: 400; margin-bottom: 2px; color: var(--text-light);" id="lbl-edit-phone">ტელეფონის ნომერი</label>
                <input type="tel" id="edit-phone" required style="width:100%; padding: 6px 8px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.80rem; box-sizing: border-box;">
              </div>
            </div>

            <div class="cabinet-mobile-personal-field" style="display: grid; grid-template-columns: 1.4fr 0.6fr; gap: 8px;">
              <div class="form-group" style="margin: 0;">
                <label style="display:block; font-size: 0.72rem; font-weight: 400; margin-bottom: 2px; color: var(--text-light);" id="lbl-edit-email">ელფოსტის მისამართი</label>
                <input type="email" id="edit-email" required style="width:100%; padding: 6px 8px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.80rem; box-sizing: border-box;">
              </div>
              <div class="form-group" style="margin: 0;">
                <label style="display:block; font-size: 0.72rem; font-weight: 400; margin-bottom: 2px; color: var(--text-light);" id="lbl-edit-age">ასაკი</label>
                <input type="number" id="edit-age" required min="1" max="120" style="width:100%; padding: 6px 8px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.80rem; box-sizing: border-box;">
              </div>
            </div>

            <div class="form-group cabinet-mobile-personal-field" style="margin: 0;">
              <label style="display:block; font-size: 0.72rem; font-weight: 400; margin-bottom: 2px; color: var(--text-light);" id="lbl-edit-bio">ინფორმაცია ჩემ შესახებ (ბიო)</label>
              <textarea id="edit-bio" rows="3" style="width:100%; padding: 6px 8px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.78rem; box-sizing: border-box;" placeholder="მოკლე ინფორმაცია თქვენს შესახებ..."></textarea>
            </div>

            <!-- Requester Wheelchair & Mobility Fields (Visible for Requester) -->
            <div id="edit-section-wheelchair" style="border-top: 1px dashed var(--border); padding-top: 8px; display: flex; flex-direction: column; gap: 8px;">
              <div style="font-size: 0.78rem; font-weight: 500; color: var(--primary); font-family: var(--font-firago);"><span class="a11y-icon" style="font-size: 17px; vertical-align: middle; color: var(--primary, #0284c7); margin-right: 4px;" data-a11y-icon="wheelchair" aria-hidden="true"></span> გადაადგილება & სპეციალური საჭიროებები</div>
              
              <!-- 1. Primary Disability Category Selector -->
              <div>
                <label style="display:block; font-size: 0.72rem; color: var(--text-light); font-weight: 400; margin-bottom: 3px;" id="cabinet-disability-category-label">ძირითადი საჭიროება (არასავალდებულო)</label>
                <div class="a11y-need-select"><span id="edit-disability-category-icon" class="a11y-icon" data-a11y-icon="universal-access" aria-hidden="true"></span><select id="edit-disability-category" onchange="toggleDisabilitySubFields()" style="width:100%; padding: 6px 8px; border-radius: 8px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.80rem; font-weight: 500; font-family: var(--font-firago);">
                  <option value="">აირჩიეთ საჭიროების შემთხვევაში</option>
                  <option value="wheelchair">გადაადგილების მხარდაჭერა</option>
                  <option value="visually_impaired">უსინათლო / მცირემხედველი</option>
                  <option value="hearing_impaired">სმენადაქვეითებული</option>
                  <option value="other">სხვა სპეციალური საჭიროება</option>
                </select></div>
              </div>

              <!-- 2. Checkbox for Wheelchair Usage (ვარ ეტლით მოსარგებლე) -->
              <div class="cabinet-mobile-wheelchair-row" style="padding: 8px 10px; border-radius: 8px; background: rgba(2, 132, 199, 0.04); border: 1px solid rgba(2, 132, 199, 0.15); display: flex; align-items: center; gap: 8px;">
                <input type="checkbox" id="edit-uses-wheelchair" onchange="toggleWheelchairSpecsVisibility()" style="width: 16px; height: 16px; accent-color: var(--primary); cursor: pointer;">
                <label for="edit-uses-wheelchair" style="font-size: 0.76rem; font-weight: 500; color: var(--heading); font-family: var(--font-firago); cursor: pointer; margin: 0;">
                  ვიყენებ ეტლს (ზემოთ არჩეული საჭიროების მიუხედავად)
                </label>
              </div>

              <!-- 2A. Sub-fields for Wheelchair Users (ეტლის მონაცემები) -->
              <div id="subfield-wheelchair-group" style="display: flex; flex-direction: column; gap: 6px; background: rgba(2, 132, 199, 0.04); padding: 10px; border-radius: 10px; border: 1px solid rgba(2, 132, 199, 0.2);">
                <div style="font-size: 0.72rem; font-weight: 500; color: var(--primary);"><img src="assets/fci/rules.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> ეტლის დეტალური პარამეტრები:</div>
                <div>
                  <label style="display:block; font-size: 0.68rem; color: var(--text-light); font-weight: 400;">ეტლის ტიპი</label>
                  <div class="a11y-need-select"><span class="a11y-icon" data-a11y-icon="wheelchair" aria-hidden="true"></span><select id="edit-wheelchair-sub-type" style="width:100%; padding: 5px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.76rem;">
                    <option value="manual">მექანიკური ეტლი</option>
                    <option value="electric">ელექტრო ეტლი</option>
                    <option value="scooter">ელექტრო სკუტერი</option>
                  </select></div>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 4px;">
                  <div>
                    <label style="display:block; font-size: 0.65rem; color: var(--text-light);" id="lbl-edit-wheelchair-width">სიგანე (სმ)</label>
                    <input type="number" id="edit-wheelchair-width" placeholder="68" style="width:100%; padding: 4px 6px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.74rem; box-sizing: border-box;">
                  </div>
                  <div>
                    <label style="display:block; font-size: 0.65rem; color: var(--text-light);">სიგრძე (სმ)</label>
                    <input type="number" id="edit-wheelchair-length" placeholder="105" style="width:100%; padding: 4px 6px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.74rem; box-sizing: border-box;">
                  </div>
                  <div>
                    <label style="display:block; font-size: 0.65rem; color: var(--text-light);">წონა (კგ)</label>
                    <input type="number" id="edit-wheelchair-weight" placeholder="45" style="width:100%; padding: 4px 6px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.74rem; box-sizing: border-box;">
                  </div>
                  <div>
                    <label style="display:block; font-size: 0.65rem; color: var(--text-light);" id="lbl-edit-wheelchair-max-ramp">პანდუსი (°)</label>
                    <input type="number" id="edit-wheelchair-max-ramp" placeholder="8" style="width:100%; padding: 4px 6px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.74rem; box-sizing: border-box;">
                  </div>
                </div>
              </div>

              <!-- 2B. Sub-fields for Visually Impaired (უსინათლო / მცირემხედველი) -->
              <div id="subfield-blind-group" style="display: none; flex-direction: column; gap: 6px; background: rgba(2, 132, 199, 0.04); padding: 10px; border-radius: 10px; border: 1px solid rgba(2, 132, 199, 0.2);">
                <label style="display:block; font-size: 0.70rem; color: var(--text-light); font-weight: 400;" id="lbl-edit-blind-sub-type">გადაადგილების საშუალება / დამხმარე</label>
                <div class="a11y-need-select"><span class="a11y-icon" data-a11y-icon="person-walking-with-cane" aria-hidden="true"></span><select id="edit-blind-sub-type" style="width:100%; padding: 6px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.76rem;">
                  <option value="cane"><img src="assets/fci/search.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> ვიყენებ თეთრ ხელჯოხს</option>
                  <option value="no_cane">არ ვიყენებ ხელჯოხს</option>
                  <option value="guide_dog"><img src="assets/fci/search.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> მყავს გიდი ძაღლი</option>
                </select></div>
              </div>

              <!-- 2C. Sub-fields for Other (სხვა - Custom Specification) -->
              <div id="subfield-other-group" style="display: none; flex-direction: column; gap: 4px; background: rgba(2, 132, 199, 0.04); padding: 10px; border-radius: 10px; border: 1px solid rgba(2, 132, 199, 0.2);">
                <label style="display:block; font-size: 0.70rem; color: var(--text-light); font-weight: 400;" id="lbl-edit-other-disability">მიუთითეთ თქვენი საჭიროება</label>
                <input type="text" id="edit-other-disability-text" placeholder="ჩაწერეთ თქვენი სტატუსი/საჭიროება..." style="width:100%; padding: 6px 8px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.76rem; box-sizing: border-box;">
              </div>

              <!-- 3. Additional notes for volunteer -->
              <div>
                <label style="display:block; font-size: 0.70rem; color: var(--text-light); font-weight: 400;" id="lbl-edit-special-notes">დამატებითი ინფორმაცია მეგზურისთვის</label>
                <input type="text" id="edit-special-notes" placeholder="მაგ. მჭირდება დახმარება ტრანსპორტში ჩასხდომისას..." style="width:100%; padding: 6px 8px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.76rem; box-sizing: border-box;">
              </div>
              <p class="cabinet-mobile-hint" id="cabinet-edit-needs-hint">ეს მონაცემები საჯაროდ არ ჩანს. აქტიური მისიის დროს მათ მხოლოდ დადასტურებული მეგზური ხედავს.</p>
            </div>

            <!-- Volunteer Profile Fields (Visible for Volunteer) -->
            <div id="edit-section-volunteer" style="border-top: 1px dashed var(--border); padding-top: 6px; display: flex; flex-direction: column; gap: 6px;">
              <div style="font-size: 0.74rem; font-weight: 500; color: #22c55e; font-family: var(--font-firago);" id="txt-edit-vol-title"><img src="assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> მოხალისის პარამეტრები</div>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
                <div>
                  <label style="display:block; font-size: 0.70rem; color: var(--text-light);" id="lbl-edit-languages">ენები</label>
                  <input type="text" id="edit-languages" placeholder="ქართული, English, ჟესტური..." style="width:100%; padding: 5px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.76rem; box-sizing: border-box;">
                </div>
                <div>
                  <label style="display:block; font-size: 0.70rem; color: var(--text-light);" id="lbl-edit-transport">ტრანსპორტი</label>
                  <input type="text" id="edit-transport-type" placeholder="პირადი ავტომობილი / ფეხით" style="width:100%; padding: 5px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.76rem; box-sizing: border-box;">
                </div>
              </div>
              <div>
                <label style="display:block; font-size: 0.70rem; color: var(--text-light);" id="lbl-edit-availability">ხელმისაწვდომობის გრაფიკი</label>
                <input type="text" id="edit-availability" placeholder="მაგ. შაბათ-კვირას / საღამოობით 18:00-ის შემდეგ" style="width:100%; padding: 5px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.76rem; box-sizing: border-box;">
              </div>
            </div>

            <!-- Security / Password Header -->
            <div id="cabinet-edit-password-section" style="border-top: 1px dashed var(--border); padding-top: 6px; margin-top: 2px;">
              <div style="font-size: 0.74rem; font-weight: 500; color: var(--primary); font-family: var(--font-firago); margin-bottom: 6px; display: flex; align-items: center; justify-content: space-between;">
                <span id="txt-edit-sec-title">პაროლის შეცვლა (სურვილისამებრ)</span>
                <button type="button" onclick="toggleEditPasswordVisibility()" style="background: none; border: none; font-size: 0.70rem; color: var(--text-light); cursor: pointer; text-decoration: underline;" id="btn-toggle-pwd-view">გამოჩენა</button>
              </div>
              
              <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px;">
                <div class="form-group" style="margin: 0;">
                  <input type="password" id="edit-current-password" style="width:100%; padding: 6px 8px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.76rem; box-sizing: border-box;" placeholder="მიმდინარე პაროლი">
                </div>
                <div class="form-group" style="margin: 0;">
                  <input type="password" id="edit-new-password" style="width:100%; padding: 6px 8px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.76rem; box-sizing: border-box;" placeholder="ახალი პაროლი">
                </div>
                <div class="form-group" style="margin: 0;">
                  <input type="password" id="edit-confirm-password" style="width:100%; padding: 6px 8px; border-radius: 6px; border: none; background: var(--card-bg); color: var(--text); font-size: 0.76rem; box-sizing: border-box;" placeholder="განმეორებით ახალი">
                </div>
              </div>
            </div>

            <div style="display: flex; gap: 6px; margin-top: 4px;">
              <button type="button" class="scanner-btn scanner-btn-secondary" onclick="toggleCabinetEditProfile(false)" style="margin: 0; flex: 1; padding: 6px; font-weight: 400; font-size: 0.78rem;" id="btn-edit-cancel">გაუქმება</button>
              <button type="submit" class="scanner-btn scanner-btn-primary" style="margin: 0; flex: 1.5; padding: 6px; font-weight: 500; font-size: 0.78rem;" id="btn-edit-submit">შენახვა</button>
            </div>
          </form>
          <div class="cabinet-mobile-account-actions">
            <button type="button" class="cabinet-mobile-logout" onclick="logoutUser()" title="გასვლა"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg><span id="txt-cabinet-logout-btn">გასვლა</span></button>
          </div>
        </div>

        <!-- SECTION 2: MISSIONS TAB CONTENT -->
        <div id="cabinet-section-missions" style="display: block;">
          <div class="cabinet-subfilter-nav">
            <button id="cabinet-subfilter-offered" onclick="setCabinetMissionsSubFilter('offered')" style="padding: 7px 10px; border-radius: 8px; border: none; font-size: 0.73rem; font-weight: 500; font-family: var(--font-firago); cursor: pointer; transition: all 0.2s; background: #eab308; color: white; text-align: center; white-space: nowrap;">
              <span id="txt-subfilter-offered"><span class="material-symbols-rounded" style="font-size: 15px; color: #eab308; vertical-align: middle;">waving_hand</span> შეთავაზებები</span> (<span id="cnt-subfilter-offered">0</span>)
            </button>
            <button id="cabinet-subfilter-active" onclick="setCabinetMissionsSubFilter('active')" style="padding: 7px 10px; border-radius: 8px; border: none; font-size: 0.73rem; font-weight: 500; font-family: var(--font-firago); cursor: pointer; transition: all 0.2s; background: rgba(0,0,0,0.04); color: var(--text); text-align: center; white-space: nowrap;">
              <span id="txt-subfilter-active"><span class="material-symbols-rounded" style="font-size: 15px; color: #16a34a; vertical-align: middle;">check_circle</span> დადასტურებული</span> (<span id="cnt-subfilter-active">0</span>)
            </button>
            <button id="cabinet-subfilter-pending" onclick="setCabinetMissionsSubFilter('pending')" style="padding: 7px 10px; border-radius: 8px; border: none; font-size: 0.73rem; font-weight: 500; font-family: var(--font-firago); cursor: pointer; transition: all 0.2s; background: rgba(0,0,0,0.04); color: var(--text); text-align: center; white-space: nowrap;">
              <span id="txt-subfilter-pending"><span class="material-symbols-rounded" style="font-size: 15px; color: #f59e0b; vertical-align: middle;">schedule</span> მოლოდინში</span> (<span id="cnt-subfilter-pending">0</span>)
            </button>
            <button id="cabinet-subfilter-completed" onclick="setCabinetMissionsSubFilter('completed')" style="padding: 7px 10px; border-radius: 8px; border: none; font-size: 0.73rem; font-weight: 500; font-family: var(--font-firago); cursor: pointer; transition: all 0.2s; background: rgba(0,0,0,0.04); color: var(--text); text-align: center; white-space: nowrap;">
              <span id="txt-subfilter-completed"><span class="material-symbols-rounded" style="font-size: 15px; color: #64748b; vertical-align: middle;">task_alt</span> შესრულებული</span> (<span id="cnt-subfilter-completed">0</span>)
            </button>
          </div>
          <!-- Dynamic Hint Banner -->
          <div id="cabinet-subfilter-hint" style="padding: 6px 10px; border-radius: 6px; background: rgba(0, 172, 236, 0.06); border: none; font-size: 0.72rem; color: var(--text); font-family: var(--font-firago); margin-bottom: 10px; line-height: 1.35; display: flex; align-items: center; gap: 6px;">
            <span class="material-symbols-rounded" style="font-size: 17px; vertical-align: middle; color: var(--primary);">info</span>
            <span id="cabinet-subfilter-hint-text">მისიები, რომლებიც არის ორმხრივად დადასტურებული</span>
          </div>
          <div id="cabinet-requests-list">
            <!-- Dynamic request cards -->
          </div>
        </div>

      </div>
    </div>
    </div>
  </div>

  <!-- MODAL: LIVE CHAT -->
  <div class="scanner-modal-overlay" id="chat-modal">
    <div class="scanner-modal-content" style="max-width: 500px; height: 80vh; max-height: 80vh; display: flex; flex-direction: column; padding: 0; overflow: hidden;">
      <!-- Chat Header -->
      <div style="padding: 16px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; background: var(--card-bg); border-top-left-radius: 20px; border-top-right-radius: 20px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="width: 38px; height: 38px; border-radius: 50%; background: rgba(37, 99, 235, 0.1); color: var(--primary); display: flex; align-items: center; justify-content: center; font-size: 1.2rem;"><img src="assets/fci/voice_presentation.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block; " alt="" /></div>
          <div>
            <h4 id="chat-title" style="margin:0; font-size:0.95rem; font-weight: 500; color:var(--heading); font-family:var(--font-firago);">ჩატი</h4>
            <span id="chat-subtitle" style="font-size:0.75rem; color:var(--text-light); font-family:var(--font-firago);">ონლაინ საუბარი</span>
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
        <button type="button" id="btn-chat-photo" onclick="document.getElementById('chat-photo-input').click()" style="background: none; border: none; font-size: 1.35rem; cursor: pointer; color: var(--text-light); padding: 0 4px; display: inline-flex; align-items: center; justify-content: center; transition: color 0.2s;" title="ფოტოს ატვირთვა">
          <img src="assets/fci/camera_identification.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block; " alt="" />
        </button>
        <input type="text" id="chat-message-input" required placeholder="ჩაწერეთ შეტყობინება..." style="flex:1; padding: 10px 14px; border-radius: 20px; border: none; background: var(--background); color: var(--text); font-family: var(--font-firago); font-size: 0.88rem;">
        <button type="submit" class="scanner-btn scanner-btn-primary" style="margin:0; padding: 10px; width: 40px; height: 40px; border-radius: 50%; font-weight: 500; display:flex; align-items:center; justify-content:center; flex-shrink: 0;" aria-label="Send message">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="margin-left: 2px;"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
        </button>
      </form>
    </div>
  </div>
