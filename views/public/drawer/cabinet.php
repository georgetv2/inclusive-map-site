<!-- View 8: User Cabinet Drawer View -->
      <div class="drawer-view" id="drawer-view-cabinet">
        <div class="drawer-view-scroll">
          <!-- Profile Header Card with Avatar Upload & Edit Button -->
          <div class="drawer-cabinet-profile-card">
            <div class="drawer-cabinet-cover" id="drawer-cabinet-cover" data-cover-theme="1">
              <button type="button" id="drawer-cover-change-btn" class="drawer-cover-change-btn" onclick="openDrawerCoverOptions()" aria-controls="drawer-cover-options-group" aria-expanded="false" aria-label="<?php echo $is_en ? 'Change cover' : 'ქავერის შეცვლა'; ?>">
                <span class="material-symbols-rounded" aria-hidden="true">wallpaper</span><span><?php echo $is_en ? 'Change cover' : 'ქავერის შეცვლა'; ?></span>
              </button>
            </div>
            <div class="drawer-cabinet-header-top">
              <div class="drawer-cabinet-avatar-wrap">
                <img id="drawer-cabinet-avatar" src="https://www.w3schools.com/howto/img_avatar.png" class="drawer-cabinet-avatar" alt="<?php echo $is_en ? 'Profile photo' : 'პროფილის ფოტო'; ?>" role="button" tabindex="0" title="<?php echo $is_en ? 'View photo' : 'ფოტოს ნახვა'; ?>" onclick="openDrawerAvatarPreview()" onkeydown="if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openDrawerAvatarPreview(); }">
                <label for="drawer-avatar-file-input" class="drawer-avatar-camera-btn" title="<?php echo $is_en ? 'Change Photo' : 'ფოტოს შეცვლა'; ?>">
                  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
                  <input type="file" id="drawer-avatar-file-input" accept="image/*" style="display:none;" onchange="handleDrawerAvatarUpload(event)">
                </label>
              </div>
              <div class="drawer-cabinet-info">
                <h3 id="drawer-cabinet-name" class="drawer-cabinet-name">User Name</h3>
                <span id="drawer-cabinet-role" class="drawer-cabinet-badge">Member</span>
              </div>
              <button type="button" class="drawer-cabinet-edit-btn" onclick="toggleDrawerEditProfile()" aria-label="<?php echo $is_en ? 'Edit Profile' : 'პროფილის რედაქტირება'; ?>" data-tooltip="<?php echo $is_en ? 'Edit Profile' : 'რედაქტირება'; ?>">
                <svg class="drawer-cabinet-edit-icon drawer-cabinet-edit-pencil" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                <svg class="drawer-cabinet-edit-icon drawer-cabinet-edit-back" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"></path></svg>
                <span class="drawer-cabinet-edit-label"><?php echo $is_en ? 'Edit' : 'რედაქტირება'; ?></span>
              </button>
            </div>
            <div class="drawer-cover-picker" id="drawer-cover-options-group" hidden>
              <span class="drawer-form-label" id="drawer-cover-options-label"><?php echo $is_en ? 'Choose a cover' : 'აირჩიეთ ქავერი'; ?></span>
              <div class="drawer-cover-options" role="radiogroup" aria-labelledby="drawer-cover-options-label">
                <?php for ($coverTheme = 1; $coverTheme <= 10; $coverTheme++): ?>
                <label class="drawer-cover-option">
                  <input type="radio" name="drawer-profile-cover" value="<?php echo $coverTheme; ?>" aria-label="<?php echo $is_en ? 'Cover' : 'ქავერი'; ?> <?php echo $coverTheme; ?>" onchange="selectDrawerCoverTheme(this.value)"<?php echo $coverTheme === 1 ? ' checked' : ''; ?>>
                  <span class="drawer-cover-swatch" data-cover-theme="<?php echo $coverTheme; ?>" aria-hidden="true"><span><?php echo str_pad((string)$coverTheme, 2, '0', STR_PAD_LEFT); ?></span></span>
                </label>
                <?php endfor; ?>
              </div>
            </div>

            <!-- Volunteer Stats in Cabinet Header -->
            <div id="drawer-cabinet-volunteer-stats" style="display: none; width: 100%; margin-top: 12px; padding-top: 12px; border-top: 1px dashed var(--border);">
              <div style="font-size: 0.72rem; font-weight: 700; color: #16a34a; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; display: flex; align-items: center; gap: 4px;">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px;">volunteer_activism</span>
                <span id="txt-cab-vol-stats-title"><?php echo $is_en ? 'Volunteer Statistics' : 'მოხალისის სტატისტიკა'; ?></span>
              </div>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                <div style="background: rgba(34, 197, 94, 0.08); border: 1px solid rgba(34, 197, 94, 0.2); border-radius: 12px; padding: 8px 10px; text-align: center;">
                  <div style="font-size: 1.15rem; font-weight: 800; color: #15803d; display: flex; align-items: center; justify-content: center; gap: 3px;">
                    <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px;">schedule</span>
                    <span id="drawer-cab-vol-hours">0</span>
                    <span style="font-size: 0.76rem; font-weight: 600;" id="txt-cab-hrs-unit"><?php echo $is_en ? 'hrs' : 'სთ'; ?></span>
                  </div>
                  <div style="font-size: 0.7rem; color: #64748b; font-weight: 600; margin-top: 2px;" id="txt-cab-vol-hours-label"><?php echo $is_en ? 'Time Contributed' : 'გატარებული დრო'; ?></div>
                </div>
                <div style="background: rgba(2, 132, 199, 0.08); border: 1px solid rgba(2, 132, 199, 0.2); border-radius: 12px; padding: 8px 10px; text-align: center;">
                  <div style="font-size: 1.15rem; font-weight: 800; color: #0284c7; display: flex; align-items: center; justify-content: center; gap: 3px;">
                    <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px;">task_alt</span>
                    <span id="drawer-cab-vol-missions">0</span>
                  </div>
                  <div style="font-size: 0.7rem; color: #64748b; font-weight: 600; margin-top: 2px;" id="txt-cab-vol-missions-label"><?php echo $is_en ? 'Completed Missions' : 'შესრულებული მისია'; ?></div>
                </div>
              </div>
            </div>
            <section class="drawer-cabinet-social" id="drawer-cabinet-social" aria-label="<?php echo $is_en ? 'Friends and visits' : 'მეგობრები და ვიზიტები'; ?>" hidden>
              <div class="drawer-cabinet-social-tabs" role="tablist">
                <button type="button" id="drawer-cabinet-social-friends" role="tab" aria-controls="drawer-cabinet-social-list" aria-selected="true" onclick="switchDrawerProfileSocial('friends')"><strong>0</strong><span><?php echo $is_en ? 'Friends' : 'მეგობრები'; ?></span></button>
                <button type="button" id="drawer-cabinet-social-visits" role="tab" aria-controls="drawer-cabinet-social-list" aria-selected="false" onclick="switchDrawerProfileSocial('visits')"><strong>0</strong><span><?php echo $is_en ? 'Visits' : 'ვიზიტები'; ?></span></button>
              </div>
              <div class="drawer-cabinet-social-carousel">
                <button type="button" class="drawer-cabinet-social-arrow" data-social-direction="-1" aria-label="<?php echo $is_en ? 'Previous' : 'წინა'; ?>" onclick="slideDrawerProfileSocial(-1)" disabled>‹</button>
                <div class="drawer-cabinet-social-list" id="drawer-cabinet-social-list" role="tabpanel" aria-labelledby="drawer-cabinet-social-friends" tabindex="0"></div>
                <button type="button" class="drawer-cabinet-social-arrow" data-social-direction="1" aria-label="<?php echo $is_en ? 'Next' : 'შემდეგი'; ?>" onclick="slideDrawerProfileSocial(1)" disabled>›</button>
              </div>
            </section>
          </div>

          <section id="volunteer-training-card" data-volunteer-training-card hidden style="margin:0 0 18px;padding:20px;border:1px solid var(--border,#dbe7ef);border-radius:18px;background:var(--card-bg,#f1f7fb);color:var(--text,#142438);">
            <strong style="display:block;font-size:1rem;margin-bottom:6px;"><?= $is_en?'Get ready to be a companion':'მოემზადე მეგზურობისთვის' ?></strong>
            <p style="margin:0 0 12px;font-size:0.85rem;line-height:1.6;" data-training-status><?= $is_en?'6 short lessons · scenario questions · saved progress':'6 მოკლე გაკვეთილი · სიტუაციური კითხვები · შენახული პროგრესი' ?></p>
            <a href="/volunteer-training.php<?= $is_en?'?lang=en':'' ?>" data-open-volunteer-training style="display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 16px;border-radius:11px;background:#102238;color:#fff;text-decoration:none;font-size:0.85rem;font-weight:600;"><?= $is_en?'Start / continue course':'დაწყება / გაგრძელება' ?></a>
          </section>
          <!-- PANEL 1: MISSIONS & REQUESTS -->
          <div id="drawer-cabinet-missions-panel">
            <div class="drawer-cabinet-missions-section">
              <div class="drawer-section-title" style="margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; vertical-align: middle;">assignment</span>
                  <h4><?php echo $is_en ? 'My Missions & Requests' : 'ჩემი მისიები და მოთხოვნები'; ?></h4>
                </div>
                <span id="drawer-cabinet-missions-total-badge" class="drawer-counter-pill">0</span>
              </div>

              <!-- Status Subfilter Tabs Bar -->
              <div class="drawer-status-tabs" id="drawer-cabinet-status-tabs">
                <button type="button" class="drawer-status-tab active" id="drawer-subfilter-offered" onclick="setDrawerCabinetSubFilter('offered')">
                  <span class="drawer-status-tab-text"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; color: #eab308; vertical-align: middle; margin-right: 3px;">waving_hand</span> <span class="drawer-status-tab-label"><?php echo $is_en ? 'Offers' : 'შეთავაზებები'; ?></span></span>
                  <span class="drawer-tab-badge" id="drawer-cnt-offered">0</span>
                </button>
                <button type="button" class="drawer-status-tab" id="drawer-subfilter-active" onclick="setDrawerCabinetSubFilter('active')">
                  <span class="drawer-status-tab-text"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; color: #16a34a; vertical-align: middle; margin-right: 3px;">check_circle</span> <span class="drawer-status-tab-label"><?php echo $is_en ? 'Active' : 'დადასტურებული'; ?></span></span>
                  <span class="drawer-tab-badge" id="drawer-cnt-active">0</span>
                </button>
                <button type="button" class="drawer-status-tab" id="drawer-subfilter-pending" onclick="setDrawerCabinetSubFilter('pending')">
                  <span class="drawer-status-tab-text"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; color: #f59e0b; vertical-align: middle; margin-right: 3px;">schedule</span> <span class="drawer-status-tab-label"><?php echo $is_en ? 'Pending' : 'მოლოდინში'; ?></span></span>
                  <span class="drawer-tab-badge" id="drawer-cnt-pending">0</span>
                </button>
                <button type="button" class="drawer-status-tab" id="drawer-subfilter-completed" onclick="setDrawerCabinetSubFilter('completed')">
                  <span class="drawer-status-tab-text"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; color: #64748b; vertical-align: middle; margin-right: 3px;">task_alt</span> <span class="drawer-status-tab-label"><?php echo $is_en ? 'Completed' : 'შესრულებული'; ?></span></span>
                  <span class="drawer-tab-badge" id="drawer-cnt-completed">0</span>
                </button>
              </div>

              <!-- Status Explanation Hint -->
              <div id="drawer-subfilter-hint" class="drawer-subfilter-hint"></div>

              <div id="drawer-cabinet-missions-list" class="drawer-missions-list">
                <!-- Loaded dynamically by loadDrawerMissions() -->
              </div>
            </div>
          </div>

          <!-- PANEL 2: EDIT PROFILE FORM -->
          <div id="drawer-cabinet-profile-panel" style="display: none;">
            <div class="drawer-cabinet-profile-back-bar" style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; padding: 10px 14px; background: rgba(0,0,0,0.03); border: 1px solid var(--border); border-radius: 14px;">
              <button type="button" class="drawer-btn-secondary" onclick="switchCabinetDrawerTab('missions')" style="display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: 10px; font-size: 0.8rem; font-weight: 700; border: 1px solid var(--border); background: var(--bg-card); color: var(--heading); cursor: pointer; transition: all 0.2s ease;">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px;">arrow_back</span>
                <span><?php echo $is_en ? 'Back to Missions' : 'უკან მისიებზე'; ?></span>
              </button>
              <span style="font-size: 0.84rem; font-weight: 700; color: var(--heading);"><?php echo $is_en ? 'Edit Profile' : 'პროფილის რედაქტირება'; ?></span>
            </div>
            <form id="drawer-edit-profile-form" onsubmit="handleDrawerProfileUpdate(event)" class="drawer-form" novalidate>
              <div class="drawer-profile-tabs" role="tablist" aria-label="<?php echo $is_en ? 'Profile sections' : 'პროფილის განყოფილებები'; ?>" onkeydown="handleDrawerProfileTabKeydown(event)">
                <button type="button" id="drawer-profile-tab-personal" class="drawer-profile-tab is-active" role="tab" aria-selected="true" aria-controls="drawer-profile-panel-personal" onclick="switchDrawerProfileFormTab('personal')"><span class="material-symbols-rounded" aria-hidden="true">person</span><span><?php echo $is_en ? 'Personal' : 'პირადი'; ?></span></button>
                <button type="button" id="drawer-profile-tab-needs" class="drawer-profile-tab" role="tab" aria-selected="false" aria-controls="drawer-profile-panel-needs" tabindex="-1" onclick="switchDrawerProfileFormTab('needs')"><span class="a11y-icon" aria-hidden="true" data-a11y-icon="wheelchair"></span><span id="drawer-profile-needs-tab-label"><?php echo $is_en ? 'Needs' : 'საჭიროებები'; ?></span></button>
                <button type="button" id="drawer-profile-tab-password" class="drawer-profile-tab" role="tab" aria-selected="false" aria-controls="drawer-profile-panel-password" tabindex="-1" onclick="switchDrawerProfileFormTab('password')"><span class="material-symbols-rounded" aria-hidden="true">lock</span><span><?php echo $is_en ? 'Password' : 'პაროლი'; ?></span></button>
              </div>
              <div id="drawer-profile-panel-personal" class="drawer-profile-tab-panel" role="tabpanel" aria-labelledby="drawer-profile-tab-personal">
              <div class="drawer-section-card">
                <div class="drawer-section-title">
                  <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">edit_note</span>
                  <h4><?php echo $is_en ? 'Personal Details' : 'პირადი მონაცემები'; ?></h4>
                </div>

                <div class="drawer-form-group">
                  <label for="drawer-edit-fullname" class="drawer-form-label"><?php echo $is_en ? 'Full Name' : 'სრული სახელი'; ?></label>
                  <div class="drawer-profile-field-wrap"><span class="material-symbols-rounded" aria-hidden="true">person</span><input type="text" id="drawer-edit-fullname" class="drawer-form-input" required placeholder="<?php echo $is_en ? 'Your name' : 'თქვენი სახელი'; ?>"></div>
                </div>

                <div class="drawer-form-row">
                  <div class="drawer-form-group" style="flex: 1.2;">
                    <label for="drawer-edit-phone" class="drawer-form-label"><?php echo $is_en ? 'Phone' : 'ტელეფონი'; ?></label>
                    <div class="drawer-profile-field-wrap"><span class="material-symbols-rounded" aria-hidden="true">call</span><input type="tel" id="drawer-edit-phone" class="drawer-form-input" required placeholder="599 00 00 00"></div>
                  </div>
                  <div class="drawer-form-group" style="flex: 0.8;">
                    <label for="drawer-edit-age" class="drawer-form-label"><?php echo $is_en ? 'Age' : 'ასაკი'; ?></label>
                    <div class="drawer-profile-field-wrap"><span class="material-symbols-rounded" aria-hidden="true">calendar_today</span><input type="number" id="drawer-edit-age" class="drawer-form-input" required min="1" max="120" placeholder="25"></div>
                  </div>
                </div>

                <div class="drawer-form-group">
                  <label for="drawer-edit-email" class="drawer-form-label"><?php echo $is_en ? 'Email' : 'ელფოსტა'; ?></label>
                  <div class="drawer-profile-field-wrap"><span class="material-symbols-rounded" aria-hidden="true">mail</span><input type="email" id="drawer-edit-email" class="drawer-form-input" required placeholder="example@mail.com"></div>
                </div>

                <div class="drawer-form-group">
                  <label class="drawer-form-label"><?php echo $is_en ? 'About Me / Bio' : 'ინფორმაცია ჩემ შესახებ (ბიო)'; ?></label>
                  <textarea id="drawer-edit-bio" class="drawer-form-textarea" rows="2" placeholder="<?php echo $is_en ? 'Brief info about yourself...' : 'მოკლე ინფორმაცია თქვენ შესახებ...'; ?>"></textarea>
                </div>
              </div>
              </div>

              <div id="drawer-profile-panel-needs" class="drawer-profile-tab-panel" role="tabpanel" aria-labelledby="drawer-profile-tab-needs" hidden>
              <!-- Beneficiary / Wheelchair Specific Section -->
              <div class="drawer-section-card" id="drawer-edit-section-wheelchair">
                <div class="drawer-section-title">
                  <span class="a11y-icon" aria-hidden="true" style="font-size: 20px; vertical-align: middle; color: var(--primary, #0284c7);" data-a11y-icon="wheelchair"></span>
                  <h4><?php echo $is_en ? 'Accessibility & Mobility Needs' : 'გადაადგილება & საჭიროებები'; ?></h4>
                </div>

                <div class="drawer-form-group">
                  <label class="drawer-form-label"><?php echo $is_en ? 'Main accessibility need (optional)' : 'ძირითადი საჭიროება (არასავალდებულო)'; ?></label>
                  <div class="drawer-profile-field-wrap"><span id="drawer-edit-disability-category-icon" class="a11y-icon" data-a11y-icon="universal-access" aria-hidden="true"></span><select id="drawer-edit-disability-category" class="drawer-form-select" onchange="toggleDrawerDisabilityFields()">
                    <option value=""><?php echo $is_en ? 'Choose if applicable' : 'აირჩიეთ საჭიროების შემთხვევაში'; ?></option>
                    <option value="wheelchair"><?php echo $is_en ? 'Mobility support' : 'გადაადგილების მხარდაჭერა'; ?></option>
                    <option value="visually_impaired"><?php echo $is_en ? 'Visually Impaired / Blind' : 'უსინათლო / მცირემხედველი'; ?></option>
                    <option value="hearing_impaired"><?php echo $is_en ? 'Hearing Impaired / Deaf' : 'სმენადაქვეითებული'; ?></option>
                    <option value="other"><?php echo $is_en ? 'Other Need' : 'სხვა სპეციალური საჭიროება'; ?></option>
                  </select></div>
                </div>

                <div class="drawer-form-checkbox-row">
                  <input type="checkbox" id="drawer-edit-uses-wheelchair" onchange="toggleDrawerWheelchairSpecs(this.checked)">
                  <label for="drawer-edit-uses-wheelchair"><?php echo $is_en ? 'I use a wheelchair (regardless of the need selected above)' : 'ვიყენებ ეტლს (ზემოთ არჩეული საჭიროების მიუხედავად)'; ?></label>
                </div>

                <div id="drawer-wheelchair-specs-group" style="display: none;" class="drawer-subgroup-box">
                  <div class="drawer-form-group">
                    <label class="drawer-form-label"><?php echo $is_en ? 'Wheelchair Type' : 'ეტლის ტიპი'; ?></label>
                    <div class="drawer-profile-field-wrap"><span class="a11y-icon" aria-hidden="true" data-a11y-icon="wheelchair"></span><select id="drawer-edit-wheelchair-sub-type" class="drawer-form-select">
                      <option value="manual"><?php echo $is_en ? 'Manual Wheelchair' : 'მექანიკური ეტლი'; ?></option>
                      <option value="electric"><?php echo $is_en ? 'Electric Wheelchair' : 'ელექტრო ეტლი'; ?></option>
                      <option value="scooter"><?php echo $is_en ? 'Mobility Scooter' : 'ელექტრო სკუტერი'; ?></option>
                    </select></div>
                  </div>
                  <div class="drawer-form-row">
                    <div class="drawer-form-group" style="flex: 1;">
                      <label class="drawer-form-label"><?php echo $is_en ? 'Width (cm)' : 'სიგანე (სმ)'; ?></label>
                      <div class="drawer-profile-field-wrap"><span class="material-symbols-rounded" aria-hidden="true">straighten</span><input type="number" id="drawer-edit-wheelchair-width" class="drawer-form-input" placeholder="68"></div>
                    </div>
                    <div class="drawer-form-group" style="flex: 1;">
                      <label class="drawer-form-label"><?php echo $is_en ? 'Length (cm)' : 'სიგრძე (სმ)'; ?></label>
                      <div class="drawer-profile-field-wrap"><span class="material-symbols-rounded" aria-hidden="true">straighten</span><input type="number" id="drawer-edit-wheelchair-length" class="drawer-form-input" placeholder="105"></div>
                    </div>
                  </div>
                  <div class="drawer-form-row">
                    <div class="drawer-form-group" style="flex: 1;">
                      <label class="drawer-form-label"><?php echo $is_en ? 'Weight (kg)' : 'წონა (კგ)'; ?></label>
                      <div class="drawer-profile-field-wrap"><span class="material-symbols-rounded" aria-hidden="true">scale</span><input type="number" id="drawer-edit-wheelchair-weight" class="drawer-form-input" placeholder="45"></div>
                    </div>
                    <div class="drawer-form-group" style="flex: 1;">
                      <label class="drawer-form-label"><?php echo $is_en ? 'Max Ramp (°)' : 'პანდუსი (°)'; ?></label>
                      <div class="drawer-profile-field-wrap"><span class="material-symbols-rounded" aria-hidden="true">trending_up</span><input type="number" id="drawer-edit-wheelchair-max-ramp" class="drawer-form-input" placeholder="8"></div>
                    </div>
                  </div>
                </div>

                <div id="drawer-blind-specs-group" style="display: none;" class="drawer-subgroup-box">
                  <div class="drawer-form-group">
                    <label class="drawer-form-label"><?php echo $is_en ? 'Mobility aid for vision' : 'გადაადგილების დამხმარე საშუალება'; ?></label>
                    <div class="drawer-profile-field-wrap"><span class="a11y-icon" data-a11y-icon="person-walking-with-cane" aria-hidden="true"></span><select id="drawer-edit-blind-sub-type" class="drawer-form-select">
                      <option value="cane"><?php echo $is_en ? 'White cane' : 'თეთრი ხელჯოხი'; ?></option>
                      <option value="no_cane"><?php echo $is_en ? 'No cane' : 'ხელჯოხის გარეშე'; ?></option>
                      <option value="guide_dog"><?php echo $is_en ? 'Guide dog' : 'გიდი ძაღლი'; ?></option>
                    </select></div>
                  </div>
                </div>

                <div id="drawer-other-needs-group" style="display: none;" class="drawer-subgroup-box">
                  <div class="drawer-form-group">
                    <label class="drawer-form-label"><?php echo $is_en ? 'Describe your need' : 'აღწერეთ თქვენი საჭიროება'; ?></label>
                    <div class="drawer-profile-field-wrap"><span class="material-symbols-rounded" aria-hidden="true">notes</span><input type="text" id="drawer-edit-other-disability-text" class="drawer-form-input" placeholder="<?php echo $is_en ? 'Only what a companion needs to know' : 'მხოლოდ ის, რაც მეგზურმა უნდა იცოდეს'; ?>"></div>
                  </div>
                </div>

                <div class="drawer-form-group">
                  <label class="drawer-form-label"><?php echo $is_en ? 'Notes for Companion' : 'მნიშვნელოვანი ინფორმაცია მეგზურისთვის'; ?></label>
                  <div class="drawer-profile-field-wrap"><span class="material-symbols-rounded" aria-hidden="true">info</span><input type="text" id="drawer-edit-special-notes" class="drawer-form-input" placeholder="<?php echo $is_en ? 'e.g. Need assistance with steep curbs...' : 'მაგ. მჭირდება დახმარება ბორდიურებზე ასვლისას...'; ?>"></div>
                </div>
                <div class="drawer-profile-hint"><span class="material-symbols-rounded" aria-hidden="true">lightbulb</span><span><?php echo $is_en ? 'These details are not public. They are shown to your confirmed companion during an active mission.' : 'ეს მონაცემები საჯაროდ არ ჩანს. აქტიური მისიის დროს მათ მხოლოდ დადასტურებული მეგზური ხედავს.'; ?></span></div>
              </div>

              <!-- Volunteer Specific Section -->
              <div class="drawer-section-card" id="drawer-edit-section-volunteer" style="display: none;">
                <div class="drawer-section-title">
                  <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">volunteer_activism</span>
                  <h4><?php echo $is_en ? 'Volunteer Capabilities' : 'მოხალისის პარამეტრები'; ?></h4>
                </div>

                <div class="drawer-form-group">
                  <label class="drawer-form-label"><?php echo $is_en ? 'Languages' : 'ენები'; ?></label>
                  <div class="drawer-profile-field-wrap"><span class="material-symbols-rounded" aria-hidden="true">translate</span><input type="text" id="drawer-edit-languages" class="drawer-form-input" placeholder="<?php echo $is_en ? 'Georgian, English, Sign Language...' : 'ქართული, English, ჟესტური...'; ?>"></div>
                </div>

                <div class="drawer-form-group">
                  <label class="drawer-form-label"><?php echo $is_en ? 'Transportation' : 'გადაადგილება / ტრანსპორტი'; ?></label>
                  <div class="drawer-profile-field-wrap"><span class="material-symbols-rounded" aria-hidden="true">directions_car</span><input type="text" id="drawer-edit-transport-type" class="drawer-form-input" placeholder="<?php echo $is_en ? 'Car / Walking / Public Transit' : 'პირადი ავტომობილი / ფეხით'; ?>"></div>
                </div>

                <div class="drawer-form-group">
                  <label class="drawer-form-label"><?php echo $is_en ? 'Availability Schedule' : 'ხელმისაწვდომობის გრაფიკი'; ?></label>
                  <div class="drawer-profile-field-wrap"><span class="material-symbols-rounded" aria-hidden="true">schedule</span><input type="text" id="drawer-edit-availability" class="drawer-form-input" placeholder="<?php echo $is_en ? 'e.g. Weekends / Evenings after 18:00' : 'მაგ. შაბათ-კვირას / საღამოობით 18:00-ის შემდეგ'; ?>"></div>
                </div>
              </div>
              </div>

              <div id="drawer-profile-panel-password" class="drawer-profile-tab-panel" role="tabpanel" aria-labelledby="drawer-profile-tab-password" hidden>
              <!-- Security / Password Section -->
              <div class="drawer-section-card">
                <div class="drawer-section-title">
                  <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">lock</span>
                  <h4><?php echo $is_en ? 'Change Password (Optional)' : 'პაროლის შეცვლა (სურვილისამებრ)'; ?></h4>
                </div>

                <div class="drawer-form-group">
                  <label for="drawer-edit-current-password" class="drawer-form-label"><?php echo $is_en ? 'Current Password' : 'მიმდინარე პაროლი'; ?></label>
                  <div class="drawer-profile-field-wrap"><span class="material-symbols-rounded" aria-hidden="true">lock</span><input type="password" id="drawer-edit-current-password" class="drawer-form-input" placeholder="<?php echo $is_en ? 'Leave blank if not changing' : 'დატოვეთ ცარიელი თუ არ ცვლით'; ?>"></div>
                </div>

                <div class="drawer-form-group">
                  <label for="drawer-edit-new-password" class="drawer-form-label"><?php echo $is_en ? 'New Password' : 'ახალი პაროლი'; ?></label>
                  <div class="drawer-profile-field-wrap"><span class="material-symbols-rounded" aria-hidden="true">shield</span><input type="password" id="drawer-edit-new-password" class="drawer-form-input" placeholder="<?php echo $is_en ? 'Min 6 characters' : 'მინიმუმ 6 სიმბოლო'; ?>"></div>
                </div>
              </div>

              
                <!-- GDPR / Data Protection Law: Account Erasure (Danger Zone) -->
                <div class="drawer-danger-zone" style="margin-top: 24px; padding: 18px; border-radius: 16px; background: #fff1f2; border: 1.5px solid #fecdd3;">
                  <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
                    <span class="material-symbols-rounded" aria-hidden="true" style="color: #e11d48; font-size: 22px;">warning</span>
                    <h4 style="color: #dc2626; margin: 0; font-size: 0.96rem; font-weight: 700;"><?php echo $is_en ? 'Account Erasure (Right to be Forgotten)' : 'ანგარიშისა და მონაცემების წაშლა'; ?></h4>
                  </div>
                  <p style="font-size: 0.82rem; color: var(--text-light, #64748b); line-height: 1.5; margin: 0 0 14px 0;">
                    <?php echo $is_en ? 'Permanently delete your profile, assistance needs, and history from the platform in accordance with the Law of Georgia on Personal Data Protection. This action is irreversible.' : 'სამუდამოდ წაშალეთ თქვენი ანგარიში, პირადი მონაცემები, საჭიროებები და ისტორია „პერსონალურ მონაცემთა დაცვის შესახებ“ კანონის შესაბამისად. აღნიშნული ქმედება შეუქცევადია.'; ?>
                  </p>
                  <button type="button" class="drawer-btn-danger" onclick="confirmDeleteUserAccount()" style="display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 12px; background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; font-size: 0.84rem; font-weight: 600; cursor: pointer; transition: all 0.2s ease;">
                    <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px;">delete</span>
                    <span><?php echo $is_en ? 'Delete My Account' : 'ანგარიშის სამუდამო წაშლა'; ?></span>
                  </button>
                </div>
              </div>

                <div class="drawer-actions-row">
                  <button type="button" class="drawer-btn-secondary" onclick="switchCabinetDrawerTab('missions')">
                  ✕ <?php echo $is_en ? 'Cancel' : 'გაუქმება'; ?>
                </button>
                <button type="submit" class="drawer-btn-primary" id="drawer-edit-submit-btn">
                  <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle; margin-right: 4px;">save</span> <?php echo $is_en ? 'Save Profile' : 'მონაცემების შენახვა'; ?>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      
