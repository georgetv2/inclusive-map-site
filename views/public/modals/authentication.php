<!-- MODAL: AUTHENTICATION (LOGIN/REGISTER) -->
  <div class="scanner-modal-overlay" id="auth-modal">
    <div class="scanner-modal-content">
      <div class="auth-split-layout">
        
        <!-- LEFT COLUMN: FORMS & GOOGLE SIGN-IN -->
        <div class="auth-left-form">
          <div class="scanner-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
            <h3 class="scanner-title" id="txt-auth-title" style="margin: 0; font-size: 1.1rem; font-weight: 700; color: #0f172a; font-family: var(--font-firago);"><?php echo $is_en ? 'Authorization' : 'ავტორიზაცია'; ?></h3>
            <button class="scanner-close" onclick="closeAuthModal()" style="font-size: 1.5rem; background: none; border: none; cursor: pointer; color: var(--text-light); line-height: 1;">&times;</button>
          </div>
          
          <div class="modal-error-message" style="display: none; color: #ef4444; background: rgba(239, 68, 68, 0.05); border: none; padding: 10px 12px; border-radius: 10px; font-size: 0.76rem; margin-bottom: 12px; text-align: left; font-weight: 500; font-family: var(--font-firago);"></div>

          <!-- GOOGLE SIGN-IN BUTTON -->
          <div style="margin-bottom: 12px; display: flex; justify-content: center; width: 100%;">
            <div id="g_id_onload"
                 data-client_id="228913991198-bs0lv5v1q29maskp68l4alg305vgqtfj.apps.googleusercontent.com"
                 data-context="signin"
                 data-ux_mode="popup"
                 data-callback="handleGoogleCredentialResponse"
                 data-auto_prompt="false">
            </div>
            <div class="g_id_signin"
                 data-locale="<?php echo $is_en ? 'en' : 'ka'; ?>"
                 data-type="standard"
                 data-shape="rectangular"
                 data-theme="outline"
                 data-text="signin_with"
                 data-size="large"
                 data-logo_alignment="left"
                 data-width="320">
            </div>
          </div>

          <?php if (!empty($facebookLoginEnabled)): ?><a class="facebook-login-button" href="/facebook-auth.php?start=1"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#1877f2" d="M24 12a12 12 0 1 0-13.875 11.854v-8.385H7.078V12h3.047V9.356c0-3.007 1.792-4.669 4.533-4.669 1.313 0 2.686.235 2.686.235v2.953h-1.513c-1.49 0-1.956.925-1.956 1.874V12h3.328l-.532 3.469h-2.796v8.385A12 12 0 0 0 24 12z"/></svg><span><?php echo $is_en ? 'Continue with Facebook' : 'Facebook-ით გაგრძელება'; ?></span></a><?php endif; ?>

          <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
            <div style="flex: 1; height: 1px; background: var(--border);"></div>
            <span id="txt-auth-or" style="font-size: 0.74rem; color: var(--text-light); font-family: var(--font-firago); font-weight: 500;"><?php echo $is_en ? 'or' : 'ან'; ?></span>
            <div style="flex: 1; height: 1px; background: var(--border);"></div>
          </div>

          <!-- Tab Selectors -->
          <div class="auth-tab-bar" style="display: flex; background: #f1f5f9; padding: 4px; border-radius: 12px; margin-bottom: 16px;">
            <button type="button" onclick="switchAuthTab('login')" id="tab-auth-login" class="auth-tab-btn active" style="flex: 1; padding: 8px 12px; background: #ffffff; color: #0284c7; border: none; border-radius: 9px; cursor: pointer; font-size: 0.8rem; box-shadow: 0 2px 6px rgba(0,0,0,0.08); transition: all 0.2s ease;">
              <?php echo $is_en ? 'Login' : 'შესვლა'; ?>
            </button>
            <button type="button" onclick="switchAuthTab('register')" id="tab-auth-register" class="auth-tab-btn" style="flex: 1; padding: 8px 12px; background: transparent; color: #64748b; border: none; border-radius: 9px; cursor: pointer; font-size: 0.8rem; box-shadow: none; transition: all 0.2s ease;">
              <?php echo $is_en ? 'Register' : 'რეგისტრაცია'; ?>
            </button>
          </div>

          <!-- LOGIN FORM -->
          <form id="form-auth-login" onsubmit="handleLoginSubmit(event)" style="display: block;">
            <div class="input-group">
              <input type="email" id="login-username" required placeholder=" " autocomplete="username">
              <label for="login-username" id="lbl-login-username"><?php echo $is_en ? 'Email' : 'ელფოსტა'; ?></label>
            </div>
            <div class="input-group">
              <input type="password" id="login-password" required placeholder=" " autocomplete="current-password">
              <label for="login-password" id="lbl-login-password"><?php echo $is_en ? 'Password' : 'პაროლი'; ?></label>
            </div>
            <div class="form-group" style="margin-bottom: 16px; display: flex; align-items: center; gap: 8px;">
              <input type="checkbox" id="login-remember-me" checked style="cursor: pointer; width: 16px; height: 16px; accent-color: var(--primary);">
              <label for="login-remember-me" id="lbl-login-remember-me" style="font-size: 0.76rem; color: var(--text); cursor: pointer; font-family: var(--font-firago); font-weight: 500;">
                <?php echo $is_en ? 'Remember me' : 'დამახსოვრება'; ?>
              </label>
            </div>
            <button type="submit" id="btn-login-submit" class="scanner-btn scanner-btn-primary" style="margin: 0; width: 100%; height: 44px; font-size: 0.84rem; font-weight: 600; border-radius: 12px; border: none !important; font-family: var(--font-firago); background: var(--primary, #0284c7); color: #ffffff; cursor: pointer;"><?php echo $is_en ? 'Sign In' : 'შესვლა'; ?></button>
          </form>

          <!-- REGISTER FORM -->
          <form id="form-auth-register" onsubmit="handleRegisterSubmit(event)" style="display: none;">
            <div class="input-group">
              <input type="text" id="reg-fullname" required placeholder=" " autocomplete="name">
              <label for="reg-fullname" id="lbl-reg-fullname"><?php echo $is_en ? 'Full Name' : 'სრული სახელი'; ?></label>
            </div>
            <div class="input-group">
              <input type="tel" id="reg-phone" required placeholder=" " autocomplete="tel">
              <label for="reg-phone" id="lbl-reg-phone"><?php echo $is_en ? 'Phone Number' : 'ტელეფონის ნომერი'; ?></label>
            </div>
            <div class="input-group">
              <input type="email" id="reg-email" required placeholder=" " autocomplete="email">
              <label for="reg-email" id="lbl-reg-email"><?php echo $is_en ? 'Email' : 'ელფოსტა'; ?></label>
            </div>
            <div class="input-group">
              <input type="number" id="reg-age" required min="1" max="120" placeholder=" " autocomplete="off">
              <label for="reg-age" id="lbl-reg-age"><?php echo $is_en ? 'Age' : 'ასაკი'; ?></label>
            </div>
            <div class="input-group">
              <input type="text" id="reg-username" required placeholder=" " autocomplete="off">
              <label for="reg-username" id="lbl-reg-username"><?php echo $is_en ? 'Username' : 'მომხმარებლის სახელი'; ?></label>
            </div>
            <div class="input-group">
              <input type="password" id="reg-password" required placeholder=" " autocomplete="new-password">
              <label for="reg-password" id="lbl-reg-password"><?php echo $is_en ? 'Password' : 'პაროლი'; ?></label>
            </div>
            <div id="password-strength-container" style="margin-top: 6px; margin-bottom: 12px; display: none;">
              <div style="display: flex; gap: 4px; height: 4px; margin-bottom: 4px;">
                <div id="pass-bar-1" style="flex: 1; height: 100%; border-radius: 2px; background: #e2e8f0; transition: background 0.2s;"></div>
                <div id="pass-bar-2" style="flex: 1; height: 100%; border-radius: 2px; background: #e2e8f0; transition: background 0.2s;"></div>
                <div id="pass-bar-3" style="flex: 1; height: 100%; border-radius: 2px; background: #e2e8f0; transition: background 0.2s;"></div>
                <div id="pass-bar-4" style="flex: 1; height: 100%; border-radius: 2px; background: #e2e8f0; transition: background 0.2s;"></div>
              </div>
              <div id="pass-strength-text" style="font-size: 0.72rem; color: var(--text-light); font-family: var(--font-firago);"></div>
              <div id="pass-breached-warning" style="display: none; font-size: 0.72rem; color: #ef4444; margin-top: 2px; font-family: var(--font-firago);"></div>
            </div>
            <div class="input-group">
              <select id="reg-role" required>
                <option value="requester"><?php echo $is_en ? 'I need assistance (PWD)' : 'მსურს დახმარების მოთხოვნა (შშმ პირი)'; ?></option>
                <option value="volunteer"><?php echo $is_en ? 'I am a volunteer' : 'ვარ მოხალისე'; ?></option>
              </select>
              <label for="reg-role" id="lbl-reg-role"><?php echo $is_en ? 'Registration Role' : 'რეგისტრაციის ტიპი'; ?></label>
            </div>
            <div class="form-group" style="margin-bottom: 16px; display: flex; align-items: flex-start; gap: 8px;">
              <input type="checkbox" id="reg-agree-terms" required style="margin-top: 3px; cursor: pointer; width: 16px; height: 16px; accent-color: var(--primary);">
              <label for="reg-agree-terms" id="lbl-reg-agree-terms" style="font-size: 0.76rem; color: var(--text); cursor: pointer; line-height: 1.4; font-family: var(--font-firago);">
                <?php echo $is_en ? 'I agree to the' : 'ვეთანხმები'; ?> <a href="#" onclick="openTermsModal(event)" style="color: var(--primary); font-weight: 500; text-decoration: underline;"><?php echo $is_en ? 'Terms and Conditions' : 'წესებს და პირობებს'; ?></a>
              </label>
            </div>

            <div class="form-group" style="margin-bottom: 16px; display: flex; align-items: flex-start; gap: 8px;">
              <input type="checkbox" id="reg-agree-health" required style="margin-top: 3px; cursor: pointer; width: 16px; height: 16px; accent-color: var(--primary);">
              <label for="reg-agree-health" id="lbl-reg-agree-health" style="font-size: 0.76rem; color: var(--text); cursor: pointer; line-height: 1.4; font-family: var(--font-firago);">
                <?php echo $is_en ? 'I explicitly consent to the processing of my health and accessibility data for service delivery.' : 'ვაცხადებ თანხმობას ჯანმრთელობისა და ადაპტაციის საჭიროებების შესახებ ჩემი მონაცემების დამუშავებაზე მომსახურების მიღების მიზნით.'; ?>
              </label>
            </div>
            <button type="submit" id="btn-register-submit" class="scanner-btn scanner-btn-primary" style="margin: 0; width: 100%; height: 44px; font-size: 0.84rem; font-weight: 600; border-radius: 12px; border: none !important; font-family: var(--font-firago); background: var(--primary, #0284c7); color: #ffffff; cursor: pointer;"><?php echo $is_en ? 'Sign Up' : 'რეგისტრაცია'; ?></button>
          </form>
        </div>

        <!-- RIGHT COLUMN: WHY REGISTER & ROLE BENEFITS -->
        <div class="auth-right-info">
          <div>
            <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 16px;">
              <div style="width: 38px; height: 38px; border-radius: 12px; background: rgba(2, 132, 199, 0.1); display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                <img src="assets/fci/approval.svg" style="width: 20px; height: 20px;" alt="" />
              </div>
              <div>
                <h4 id="txt-auth-right-title" style="margin: 0; font-size: 1.02rem; font-weight: 700; color: #0f172a; font-family: var(--font-firago);"><?php echo $is_en ? 'Who can register?' : 'ვის შეუძლია რეგისტრაცია?'; ?></h4>
                <p id="txt-auth-right-subtitle" style="margin: 2px 0 0 0; font-size: 0.76rem; color: #64748b; font-family: var(--font-firago);"><?php echo $is_en ? 'Platform registration is open to all' : 'პლატფორმაზე რეგისტრაცია ღიაა ყველასთვის'; ?></p>
              </div>
            </div>

            <!-- Role 1: PWD / Requester -->
            <div style="background: #ffffff; border-radius: 14px; padding: 12px 14px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03); border: 1px solid #f1f5f9;">
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
                <span class="a11y-icon" aria-hidden="true" style="font-size: 24px; color: var(--primary, #0284c7);" data-a11y-icon="universal-access"></span>
                <h5 id="txt-auth-role1-title" style="margin: 0; font-size: 0.86rem; font-weight: 700; color: #0f172a; font-family: var(--font-firago);"><?php echo $is_en ? 'For PWD Users' : 'შშმ პირებისთვის'; ?></h5>
              </div>
              <p id="txt-auth-role1-desc" style="margin: 0; font-size: 0.75rem; color: #64748b; line-height: 1.45; font-family: var(--font-firago);">
                <?php echo $is_en ? '• Discover accessible venues tailored to your needs.<br>• Request a personal volunteer companion for mobility.<br>• Leave reviews and share your feedback.' : '• იპოვეთ თქვენზე მორგებული ადაპტირებული ობიექტები.<br>• მოითხოვეთ პირადი მოხალისე მეგზური გადაადგილებისთვის.<br>• დატოვეთ შეფასებები და გაუზიარეთ გამოცდილება.'; ?>
              </p>
            </div>

            <!-- Role 2: Volunteer -->
            <div style="background: #ffffff; border-radius: 14px; padding: 12px 14px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.03); border: 1px solid #f1f5f9;">
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 24px; color: #2563eb;">volunteer_activism</span>
                <h5 id="txt-auth-role2-title" style="margin: 0; font-size: 0.86rem; font-weight: 700; color: #0f172a; font-family: var(--font-firago);"><?php echo $is_en ? 'For Volunteers' : 'მოხალისეებისთვის'; ?></h5>
              </div>
              <p id="txt-auth-role2-desc" style="margin: 0; font-size: 0.75rem; color: #64748b; line-height: 1.45; font-family: var(--font-firago);">
                <?php echo $is_en ? '• Provide real, impactful assistance in the city.<br>• Earn verified volunteer status and badges.<br>• Contribute directly to an inclusive society.' : '• გაუწიეთ რეალური დახმარება შშმ პირებს ქალაქში.<br>• მიიღეთ მოხალისის სტატუსი და აქტიური ნიშნული.<br>• შეიტანეთ წვლილი თანაბარი გარემოს შექმნაში.'; ?>
              </p>
            </div>

            <!-- Why Register Summary -->
            <div style="background: rgba(2, 132, 199, 0.06); border-radius: 12px; padding: 10px 12px; border: 1px solid rgba(2, 132, 199, 0.15);">
              <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; color: #f59e0b;">star</span>
                <strong id="txt-auth-summary-title" style="font-size: 0.78rem; color: #0284c7; font-family: var(--font-firago);"><?php echo $is_en ? 'Why register?' : 'რატომ უნდა დარეგისტრირდეთ?'; ?></strong>
              </div>
              <p id="txt-auth-summary-desc" style="margin: 0; font-size: 0.73rem; color: #334155; line-height: 1.35; font-family: var(--font-firago);">
                <?php echo $is_en ? 'Registration gives you access to online chat, AI Assistant, adding venues, and the companion ecosystem.' : 'რეგისტრაცია გაძლევთ წვდომას ონლაინ ჩატზე, AI ასისტენტზე, ობიექტების დამატებაზე და მოხალისეთა სისტემაზე.'; ?>
              </p>
            </div>
          </div>

          <div style="margin-top: 14px; padding-top: 10px; border-top: 1px dashed #cbd5e1; display: flex; align-items: center; gap: 8px;">
            <img src="/hub_logo.png" style="height: 20px; width: auto; opacity: 0.85;" alt="" onerror="this.style.display='none';" />
            <span id="txt-auth-footer-watermark" style="font-size: 0.68rem; color: #64748b; font-weight: 500; font-family: var(--font-firago);"><?php echo $is_en ? 'InclusiveHub — Built for equal opportunities' : 'InclusiveHub — შექმნილია თანაბარი შესაძლებლობებისთვის'; ?></span>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>

  
