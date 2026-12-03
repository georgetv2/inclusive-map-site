<!-- MODAL: GOOGLE ROLE SELECTION FOR NEW USERS -->
  <div class="scanner-modal-overlay" id="google-role-modal" style="display: none;">
    <div class="scanner-modal-content" style="max-width: 440px; padding: 24px 20px; border-radius: 24px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
        <h3 style="margin: 0; font-size: 1.05rem; font-weight: 500; color: var(--heading, #171717); font-family: var(--font-firago);"><?php echo $is_en ? 'Welcome! Select Your Role' : 'მოგესალმებით! აირჩიეთ სტატუსი'; ?></h3>
        <button class="scanner-close" onclick="closeGoogleRoleModal()" style="font-size: 1.5rem; background: none; border: none; cursor: pointer; color: var(--text-light);">&times;</button>
      </div>
      <p style="font-size: 0.8rem; color: var(--text-light, #737373); margin-bottom: 16px; font-family: var(--font-firago); line-height: 1.4;">
        <?php echo $is_en ? 'To complete Google registration, please specify your primary role on the platform:' : 'Google-ით რეგისტრაციის დასასრულებლად გთხოვთ მიუთითოთ, თუ რა სტატუსით გსურთ პლატფორმის გამოყენება:'; ?>
      </p>

      <form id="form-google-role" onsubmit="handleGoogleRoleSubmit(event)">
        <input type="hidden" id="google-reg-role" value="requester" />

        <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px;">
          <!-- Card 1: Requester (შშმ პირი) -->
          <div id="card-role-requester" onclick="selectGoogleRole('requester')" style="display: flex; align-items: center; gap: 12px; padding: 14px; border-radius: 16px; border: 2px solid var(--palette-line,#e7e7e4); background: rgba(218,80,11, 0.05); cursor: pointer; transition: all 0.2s;">
            <div style="flex-shrink: 0;"><span class="a11y-icon" aria-hidden="true" style="font-size: 32px; color: var(--primary, #da500b);" data-a11y-icon="universal-access"></span></div>
            <div style="flex: 1;">
              <div style="font-weight: 500; font-size: 0.88rem; color: var(--heading, #171717); font-family: var(--font-firago);"><?php echo $is_en ? 'PWD / User' : 'შშმ პირი / მომხმარებელი'; ?></div>
              <div style="font-size: 0.72rem; color: var(--text-light, #737373); font-family: var(--font-firago); margin-top: 2px;"><?php echo $is_en ? 'Requires accessible spaces and companion assistance' : 'საჭიროებს ადაპტირებულ გარემოსა და მეგზურის დახმარებას'; ?></div>
            </div>
            <div id="check-role-requester" style="font-size: 1.2rem; color: var(--primary, #da500b); font-weight: 500;"><img src="assets/fci/approval.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /></div>
          </div>

          <!-- Card 2: Volunteer (მოხალისე მეგზური) -->
          <div id="card-role-volunteer" onclick="selectGoogleRole('volunteer')" style="display: flex; align-items: center; gap: 12px; padding: 14px; border-radius: 16px; border: none; background: #ffffff; cursor: pointer; transition: all 0.2s;">
            <div style="font-size: 1.8rem; flex-shrink: 0;"><img src="assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /></div>
            <div style="flex: 1;">
              <div style="font-weight: 500; font-size: 0.88rem; color: var(--heading, #171717); font-family: var(--font-firago);"><?php echo $is_en ? 'Volunteer Companion' : 'მოხალისე მეგზური'; ?></div>
              <div style="font-size: 0.72rem; color: var(--text-light, #737373); font-family: var(--font-firago); margin-top: 2px;"><?php echo $is_en ? 'Ready to accompany and assist persons with disabilities' : 'მზად არის დაეხმაროს შშმ პირებს გადაადგილებაში'; ?></div>
            </div>
            <div id="check-role-volunteer" style="font-size: 1.2rem; color: #22c55e; font-weight: 500; display: none;"><img src="assets/fci/approval.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /></div>
          </div>
        </div>

        <div class="form-group" style="margin-bottom: 16px;">
          <label style="display:block; font-size: 0.76rem; font-weight: 400; margin-bottom: 4px; color: var(--text-light); font-family: var(--font-firago);"><?php echo $is_en ? 'Phone Number (Optional)' : 'ტელეფონის ნომერი (არასავალდებულო)'; ?></label>
          <input type="tel" id="google-reg-phone" placeholder="<?php echo $is_en ? 'e.g. 599 123 456' : 'მაგ. 599 123 456'; ?>" style="width:100%; height: 42px; padding: 0 12px; font-size: 16px !important; border-radius: 12px; border: none; background: var(--background); color: var(--text); box-sizing: border-box;">
        </div>

            <div class="form-group verification-program-optin" style="margin-bottom: 16px; display: flex; align-items: flex-start; gap: 8px;">
              <input type="checkbox" id="google-reg-verification" style="margin-top: 3px; cursor: pointer; width: 16px; height: 16px; accent-color: var(--primary);">
              <label for="google-reg-verification" data-verification-interest style="font-size: 0.76rem; color: var(--text); cursor: pointer; line-height: 1.4; font-family: var(--font-firago);"><span data-verification-prefix><?php echo $is_en ? 'I would like to take part in the venue' : 'მსურს მონაწილეობა მივიღო ობიექტების'; ?></span> <a data-verification-program href="https://verify.inclusivemap.app/" target="_blank" rel="noopener noreferrer" style="color:var(--primary,#da500b);text-decoration:underline;"><?php echo $is_en ? 'accessibility verification programme' : 'ხელმისაწვდომობის გადამოწმების პროგრამაში'; ?></a> <span data-verification-optional><?php echo $is_en ? '(optional)' : '(არასავალდებულო)'; ?></span></label>
            </div>
        <button type="submit" id="btn-google-role-submit" class="scanner-btn scanner-btn-primary" style="margin: 0; width: 100%; height: 44px; font-size: 0.88rem; font-weight: 500; border-radius: 14px; font-family: var(--font-firago); background: var(--primary, #da500b); border: none; color: #fff; cursor: pointer; box-shadow: 0 4px 14px rgba(218,80,11, 0.3);"><img src="assets/fci/mind_map.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block; " alt="" /> <?php echo $is_en ? 'Complete Registration' : 'რეგისტრაციის დასრულება'; ?></button>
      </form>
    </div>
  </div>

  