<?php $t=static function($ka,$english)use($is_en){return $is_en?$english:$ka;}; ?>
<div class="drawer-view" id="drawer-view-auth">
 <div class="drawer-view-scroll v2-auth-content">
  <div id="drawer-auth-login-section">
   <h1><?= $t('მოგესალმებით','Welcome back') ?></h1>
   <p><?= $t('შედით თქვენს ანგარიშში და გააგრძელეთ ინკლუზიური რუკის გამოყენება.','Sign in to continue exploring Inclusive Map.') ?></p>
   <form id="drawer-login-form" onsubmit="handleDrawerLogin(event)" class="v2-form">
    <label for="drawer-login-user"><?= $t('ელფოსტა','Email') ?> *</label>
    <input type="email" id="drawer-login-user" required autocomplete="username">
    <label for="drawer-login-pass"><?= $t('პაროლი','Password') ?> *</label>
    <div class="v2-password"><input id="drawer-login-pass" type="password" required autocomplete="current-password"><button type="button" data-v2-password="drawer-login-pass" aria-label="<?= $t('პაროლის ჩვენება','Show password') ?>">◉</button></div>
    <label class="v2-check"><input type="checkbox" id="drawer-login-remember" checked> <?= $t('დამახსოვრება','Remember me') ?></label>
    <button class="v2-submit" type="submit"><?= $t('შესვლა','Sign in') ?> <span aria-hidden="true">→</span></button>
   </form>
   <div class="v2-or"><span><?= $t('ან','or') ?></span></div>
   <div id="drawer-google-btn-login" class="v2-google"></div>
   <div class="v2-create"><h2><?= $t('ჯერ არ გაქვთ ანგარიში?','New to Inclusive Map?') ?></h2><p><?= $t('შემოგვიერთდით როგორც შშმ პირი ან მოხალისე.','Join as a member or volunteer.') ?></p><button type="button" id="drawer-tab-reg" onclick="switchDrawerAuthTab('register')"><?= $t('ანგარიშის შექმნა','Create account') ?> <span aria-hidden="true">→</span></button></div>
  </div>
  <div id="drawer-auth-reg-section" style="display:none">
   <h1><?= $t('ანგარიშის შექმნა','Create account') ?></h1><p><?= $t('ერთად შევქმნათ ყველასთვის ხელმისაწვდომი გარემო.','Help make places accessible for everyone.') ?></p>
   <div id="drawer-google-btn-reg" class="v2-google"></div><div class="v2-or"><span><?= $t('ან ელ.ფოსტით','or with email') ?></span></div>
   <form id="drawer-register-form" onsubmit="handleDrawerRegister(event)" class="v2-form">
    <label for="drawer-reg-role"><?= $t('თქვენი როლი','Your role') ?></label><select id="drawer-reg-role"><option value="beneficiary"><?= $t('შშმ პირი / წევრი','Member / PWD') ?></option><option value="volunteer"><?= $t('მოხალისე მეგზური','Volunteer companion') ?></option></select>
    <label for="drawer-reg-name"><?= $t('სახელი და გვარი','Full name') ?> *</label><input id="drawer-reg-name" required autocomplete="name">
    <label for="drawer-reg-email"><?= $t('ელ.ფოსტა','Email') ?> *</label><input id="drawer-reg-email" type="email" required autocomplete="email">
    <label for="drawer-reg-phone"><?= $t('ტელეფონი (არასავალდებულო)','Phone (optional)') ?></label><input id="drawer-reg-phone" type="tel" autocomplete="tel">
    <div class="v2-form-columns"><div><label for="drawer-reg-pass"><?= $t('პაროლი','Password') ?> *</label><input id="drawer-reg-pass" type="password" required autocomplete="new-password"></div><div><label for="drawer-reg-pass-confirm"><?= $t('გაიმეორეთ პაროლი','Confirm password') ?> *</label><input id="drawer-reg-pass-confirm" type="password" required autocomplete="new-password"></div></div>
    <label class="v2-check"><input id="drawer-reg-agree" type="checkbox" required><span><?= $t('ვეთანხმები','I agree to the') ?> <a href="/info-v2.php?page=terms" target="_blank"><?= $t('წესებს','Terms') ?></a> <?= $t('და','and') ?> <a href="/info-v2.php?page=privacy" target="_blank"><?= $t('კონფიდენციალურობის პოლიტიკას','Privacy Policy') ?></a></span></label>
    <label class="v2-check verification-program-optin"><input id="drawer-reg-verification" type="checkbox"><span data-verification-interest><span data-verification-prefix><?php echo $is_en ? 'I would like to take part in the venue' : 'მსურს მონაწილეობა მივიღო ობიექტების'; ?></span> <a data-verification-program href="https://verify.inclusivemap.app/" target="_blank" rel="noopener noreferrer" style="color:var(--primary,#da500b);text-decoration:underline;"><?php echo $is_en ? 'accessibility verification programme' : 'ხელმისაწვდომობის გადამოწმების პროგრამაში'; ?></a> <span data-verification-optional><?php echo $is_en ? '(optional)' : '(არასავალდებულო)'; ?></span></span></label>
    <button class="v2-submit" type="submit"><?= $t('რეგისტრაცია','Create account') ?> <span aria-hidden="true">→</span></button>
   </form>
   <button type="button" id="drawer-tab-login" class="v2-text-button" onclick="switchDrawerAuthTab('login')"><?= $t('უკვე გაქვთ ანგარიში? შესვლა','Already have an account? Sign in') ?></button>
  </div>
 </div>
</div>
