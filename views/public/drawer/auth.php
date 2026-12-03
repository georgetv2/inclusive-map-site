<!-- View 7: Auth Drawer View (Login / Register) -->
      <div class="drawer-view" id="drawer-view-auth">
        <div class="drawer-view-scroll">
          <div class="drawer-auth-tabs">
            <button class="drawer-auth-tab active" id="drawer-tab-login" onclick="switchDrawerAuthTab('login')">
              <?php echo $is_en ? 'Sign In' : 'შესვლა'; ?>
            </button>
            <button class="drawer-auth-tab" id="drawer-tab-reg" onclick="switchDrawerAuthTab('register')">
              <?php echo $is_en ? 'Register' : 'რეგისტრაცია'; ?>
            </button>
          </div>

          <div id="drawer-auth-login-section" class="drawer-auth-section">
            <!-- GOOGLE SIGN-IN IN DRAWER -->
            <div style="margin: 14px 0 16px 0; display: flex; flex-direction: column; align-items: center; width: 100%;">
              <div id="drawer-google-btn-login" style="width: 100%; display: flex; justify-content: center; min-height: 44px;"></div>
              <div style="display: flex; align-items: center; gap: 10px; width: 100%; margin-top: 14px;">
                <div style="flex: 1; height: 1px; background: var(--border, #e7e7e7);"></div>
                <span style="font-size: 0.76rem; color: #737373; font-weight: 500; font-family: var(--font-firago);"><?php echo $is_en ? 'or with email' : 'ან ელ.ფოსტით'; ?></span>
                <div style="flex: 1; height: 1px; background: var(--border, #e7e7e7);"></div>
              </div>
            </div>

            <form onsubmit="handleDrawerLogin(event)" class="apple-auth-form" id="drawer-login-form">
              <div class="apple-auth-field-wrap">
                <span class="material-symbols-rounded apple-auth-input-icon" aria-hidden="true">mail</span>
                <input type="email" id="drawer-login-user" class="apple-auth-input" placeholder="<?php echo $is_en ? 'Email' : 'ელფოსტა'; ?>" aria-label="<?php echo $is_en ? 'Email' : 'ელფოსტა'; ?>" required autocomplete="username">
              </div>

              <div class="apple-auth-field-wrap">
                <span class="material-symbols-rounded apple-auth-input-icon" aria-hidden="true">lock</span>
                <input type="password" id="drawer-login-pass" class="apple-auth-input" placeholder="<?php echo $is_en ? 'Password' : 'პაროლი'; ?>" aria-label="<?php echo $is_en ? 'Password' : 'პაროლი'; ?>" required autocomplete="current-password">
                <button type="button" class="apple-auth-eye-btn" aria-pressed="false" onclick="togglePasswordVisibility('drawer-login-pass', this)" aria-label="<?php echo $is_en ? 'Toggle password visibility' : 'პაროლის გამოჩენა ან დამალვა'; ?>">
                  <span class="material-symbols-rounded" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></span>
                </button>
              </div>

              <div class="apple-auth-options-row">
                <label class="apple-auth-checkbox-label">
                  <input type="checkbox" id="drawer-login-remember" checked>
                  <span><?php echo $is_en ? 'Remember me' : 'დამახსოვრება'; ?></span>
                </label>
              </div>

              <button type="submit" class="apple-auth-submit-btn">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 19px;">login</span>
                <span><?php echo $is_en ? 'Sign In' : 'შესვლა'; ?></span>
              </button>
            </form>

            
          </div>

          <div id="drawer-auth-reg-section" class="drawer-auth-section" style="display: none;">
            <!-- GOOGLE SIGN-IN / REGISTER IN DRAWER -->
            <div style="margin: 14px 0 16px 0; display: flex; flex-direction: column; align-items: center; width: 100%;">
              <div id="drawer-google-btn-reg" style="width: 100%; display: flex; justify-content: center; min-height: 44px;"></div>
              <div style="display: flex; align-items: center; gap: 10px; width: 100%; margin-top: 14px;">
                <div style="flex: 1; height: 1px; background: var(--border, #e7e7e7);"></div>
                <span style="font-size: 0.76rem; color: #737373; font-weight: 500; font-family: var(--font-firago);"><?php echo $is_en ? 'or register with email' : 'ან ელ.ფოსტით რეგისტრაცია'; ?></span>
                <div style="flex: 1; height: 1px; background: var(--border, #e7e7e7);"></div>
              </div>
            </div>

            <form onsubmit="handleDrawerRegister(event)" class="apple-auth-form" id="drawer-register-form">
              <!-- ROLE SELECTION AT THE TOP -->
              <div class="apple-auth-role-header">
                <label class="apple-auth-role-label"><?php echo $is_en ? 'Choose Your Role' : 'აირჩიეთ თქვენი როლი სისტემაში:'; ?></label>
              </div>
              <div class="apple-auth-role-selector" id="drawer-reg-role-selector">
                <div class="apple-role-tile active" data-role="beneficiary" onclick="selectDrawerAuthRole('beneficiary', this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();selectDrawerAuthRole('beneficiary', this);}" role="button" tabindex="0">
                  <div class="apple-role-tile-icon-wrap member">
                    <span class="a11y-icon" aria-hidden="true" data-a11y-icon="universal-access"></span>
                  </div>
                  <div class="apple-role-tile-content">
                    <div class="apple-role-tile-title"><?php echo $is_en ? 'Member / PWD' : 'შშმ პირი / წევრი'; ?></div>
                    <div class="apple-role-tile-desc"><?php echo $is_en ? 'Need accessible places & companion' : 'ვეძებ ადაპტირებულ ადგილებს / მეგზურს'; ?></div>
                  </div>
                  <span class="material-symbols-rounded apple-role-tile-check" aria-hidden="true">check_circle</span>
                </div>

                <div class="apple-role-tile" data-role="volunteer" onclick="selectDrawerAuthRole('volunteer', this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();selectDrawerAuthRole('volunteer', this);}" role="button" tabindex="0">
                  <div class="apple-role-tile-icon-wrap volunteer">
                    <span class="material-symbols-rounded" aria-hidden="true">volunteer_activism</span>
                  </div>
                  <div class="apple-role-tile-content">
                    <div class="apple-role-tile-title"><?php echo $is_en ? 'Volunteer Companion' : 'მოხალისე მეგზური'; ?></div>
                    <div class="apple-role-tile-desc"><?php echo $is_en ? 'Ready to assist & accompany' : 'მსურს დავეხმარო სხვებს'; ?></div>
                  </div>
                  <span class="material-symbols-rounded apple-role-tile-check" aria-hidden="true">check_circle</span>
                </div>
              </div>
              <input type="hidden" id="drawer-reg-role" value="beneficiary">

              <!-- INPUT FIELDS WITH LEFT ICONS -->
              <div class="apple-auth-field-wrap">
                <span class="material-symbols-rounded apple-auth-input-icon" aria-hidden="true">person</span>
                <input type="text" id="drawer-reg-name" class="apple-auth-input" placeholder="<?php echo $is_en ? 'Full Name' : 'სახელი და გვარი'; ?>" aria-label="<?php echo $is_en ? 'Full Name' : 'სახელი და გვარი'; ?>" required autocomplete="name">
              </div>

              <div class="apple-auth-field-wrap">
                <span class="material-symbols-rounded apple-auth-input-icon" aria-hidden="true">mail</span>
                <input type="email" id="drawer-reg-email" class="apple-auth-input" placeholder="<?php echo $is_en ? 'Email Address' : 'ელ.ფოსტა'; ?>" aria-label="<?php echo $is_en ? 'Email Address' : 'ელ.ფოსტა'; ?>" required autocomplete="email">
              </div>

              <div class="apple-auth-field-wrap">
                <span class="material-symbols-rounded apple-auth-input-icon" aria-hidden="true">lock</span>
                <input type="password" id="drawer-reg-pass" class="apple-auth-input" placeholder="<?php echo $is_en ? 'Password' : 'პაროლი'; ?>" aria-label="<?php echo $is_en ? 'Password' : 'პაროლი'; ?>" required autocomplete="new-password">
                <button type="button" class="apple-auth-eye-btn" aria-pressed="false" onclick="togglePasswordVisibility('drawer-reg-pass', this)" aria-label="<?php echo $is_en ? 'Toggle password visibility' : 'პაროლის გამოჩენა ან დამალვა'; ?>">
                  <span class="material-symbols-rounded" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></span>
                </button>
              </div>

              <div class="apple-auth-field-wrap">
                <span class="material-symbols-rounded apple-auth-input-icon" aria-hidden="true">shield</span>
                <input type="password" id="drawer-reg-pass-confirm" class="apple-auth-input" placeholder="<?php echo $is_en ? 'Confirm Password' : 'გაიმეორეთ პაროლი'; ?>" aria-label="<?php echo $is_en ? 'Confirm Password' : 'გაიმეორეთ პაროლი'; ?>" required autocomplete="new-password">
                <button type="button" class="apple-auth-eye-btn" aria-pressed="false" onclick="togglePasswordVisibility('drawer-reg-pass-confirm', this)" aria-label="<?php echo $is_en ? 'Toggle password visibility' : 'პაროლის გამოჩენა ან დამალვა'; ?>">
                  <span class="material-symbols-rounded" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg></span>
                </button>
              </div>

              <div class="apple-auth-field-wrap">
                <span class="material-symbols-rounded apple-auth-input-icon" aria-hidden="true">call</span>
                <input type="tel" id="drawer-reg-phone" class="apple-auth-input" placeholder="<?php echo $is_en ? 'Phone Number (Optional)' : 'ტელეფონის ნომერი (არასავალდებულო)'; ?>" aria-label="<?php echo $is_en ? 'Phone Number (Optional)' : 'ტელეფონის ნომერი (არასავალდებულო)'; ?>" autocomplete="tel">
              </div>

              <div class="apple-auth-options-row">
                <label class="apple-auth-checkbox-label">
                  <input type="checkbox" id="drawer-reg-agree" required>
                  <span><?php echo $is_en ? 'I agree to the <a href="/terms" target="_blank" style="color:var(--primary,#da500b);text-decoration:underline;">Terms of Service</a> and <a href="/privacy" target="_blank" style="color:var(--primary,#da500b);text-decoration:underline;">Privacy Policy</a>' : 'ვეთანხმები <a href="/terms" target="_blank" style="color:var(--primary,#da500b);text-decoration:underline;">წესებს</a> და <a href="/privacy" target="_blank" style="color:var(--primary,#da500b);text-decoration:underline;">კონფიდენციალურობის პოლიტიკას</a>'; ?></span>
                </label>
              </div>

              <div class="apple-auth-options-row">
                <label class="apple-auth-checkbox-label verification-program-optin">
                  <input id="drawer-reg-verification" type="checkbox">
                  <span data-verification-interest><span data-verification-prefix><?php echo $is_en ? 'I would like to take part in the venue' : 'მსურს მონაწილეობა მივიღო ობიექტების'; ?></span> <a data-verification-program href="https://verify.inclusivemap.app/" target="_blank" rel="noopener noreferrer" style="color:var(--primary,#da500b);text-decoration:underline;"><?php echo $is_en ? 'accessibility verification programme' : 'ხელმისაწვდომობის გადამოწმების პროგრამაში'; ?></a> <span data-verification-optional><?php echo $is_en ? '(optional)' : '(არასავალდებულო)'; ?></span></span>
                </label>
              </div>

              <button type="submit" class="apple-auth-submit-btn">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 19px;">how_to_reg</span>
                <span><?php echo $is_en ? 'Create Account' : 'რეგისტრაციის დასრულება'; ?></span>
              </button>
            </form>

            
          </div>
        </div>
      </div>


