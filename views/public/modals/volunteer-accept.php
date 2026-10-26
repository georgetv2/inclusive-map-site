<!-- Help offers use the shared mission drawer. Mounted there on first open. -->
<section id="drawer-view-volunteer-offer" class="drawer-view" data-mobile-window-back=".volunteer-offer-back">
  <div class="volunteer-offer-scroll">
    <button type="button" class="volunteer-offer-back" onclick="closeAcceptRequestModal()"><?php echo $is_en ? '← Back to missions' : '← მისიებში დაბრუნება'; ?></button>
    <div id="volunteer-accept-modal" class="volunteer-offer-content">
      <div id="volunteer-offer-intro">
        <h3 id="volunteer-offer-place" tabindex="-1"></h3>
        <p id="txt-accept-modal-desc"><?php echo $is_en ? 'Check your contact details and read the guidelines before offering help.' : 'დახმარების შეთავაზებამდე გადაამოწმე საკონტაქტო ინფორმაცია და გაეცანი რეკომენდაციებს.'; ?></p>
      </div>
      <div class="modal-error-message" role="alert" style="display:none"></div>
      <form id="volunteer-accept-form" onsubmit="submitAcceptRequest(event)">
        <input type="hidden" id="accept-req-id">
        <div class="form-group">
          <label for="vol-name" id="lbl-vol-name"><?php echo $is_en ? 'Your name' : 'თქვენი სახელი'; ?></label>
          <input type="text" id="vol-name" autocomplete="name" required maxlength="120">
        </div>
        <div class="form-group">
          <label for="vol-phone" id="lbl-vol-phone"><?php echo $is_en ? 'Contact phone number' : 'საკონტაქტო ტელეფონი'; ?></label>
          <input type="tel" id="vol-phone" autocomplete="tel" required maxlength="40">
        </div>
        <div id="volunteer-rules-container"></div>
        <div class="volunteer-offer-agreement">
          <input type="checkbox" id="vol-agree-rules" required onchange="document.getElementById('btn-vol-submit').disabled = !this.checked;">
          <div>
            <label for="vol-agree-rules" id="lbl-vol-agree"><?php echo $is_en ? 'I have read and agree to the assistance guidelines.' : 'გავეცანი დახმარების წესებს და ვეთანხმები.'; ?></label>
            <button type="button" class="volunteer-offer-rules-link" onclick="const rules=document.getElementById('volunteer-offer-rules');rules.open=true;rules.querySelector('summary').focus();rules.scrollIntoView({block:'nearest',behavior:'smooth'});"><?php echo $is_en ? 'Read the guidelines' : 'დახმარების წესების ნახვა'; ?></button>
          </div>
        </div>
        <p class="volunteer-offer-note"><?php echo $is_en ? 'Your offer must be confirmed by the person requesting help. Sending it does not confirm the mission.' : 'შეთავაზება დახმარების მომთხოვნელმა უნდა დაადასტუროს. მხოლოდ გაგზავნა მისიის დადასტურებას არ ნიშნავს.'; ?></p>
        <div class="volunteer-offer-actions">
          <button type="button" class="volunteer-offer-secondary" onclick="closeAcceptRequestModal()" id="btn-vol-cancel"><?php echo $is_en ? 'Cancel' : 'გაუქმება'; ?></button>
          <button type="submit" class="volunteer-offer-primary" id="btn-vol-submit" disabled><?php echo $is_en ? 'Send offer' : 'შეთავაზების გაგზავნა'; ?></button>
        </div>
      </form>
      <div id="volunteer-offer-success" role="status" tabindex="-1" hidden></div>
    </div>
  </div>
</section>
