<!-- Barrier Selection Helper Banner -->
  <div id="barrier-selection-banner" style="display: none; position: fixed; top: 80px; left: 50%; transform: translateX(-50%); background: rgba(239, 68, 68, 0.95); color: #fff; padding: 12px 24px; border-radius: 12px; z-index: 99999; font-family: var(--font-firago); font-weight: 500; font-size: 0.88rem; box-shadow: 0 4px 12px rgba(0,0,0,0.15); align-items: center; gap: 12px; box-sizing: border-box; text-align: center;">
    <span style="font-size: 1.1rem;"><img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /></span>
    <span id="txt-barrier-banner-msg"><?php echo $is_en ? 'Click on the map at the exact barrier location' : 'დააწკაპუნეთ რუკაზე ბარიერის ზუსტ ადგილას'; ?></span>
    <button type="button" onclick="cancelBarrierLocationSelection()" style="background: rgba(255,255,255,0.2); border: none; color: #fff; padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 500; cursor: pointer; transition: background 0.15s; font-family: var(--font-firago);" onmouseover="this.style.background='rgba(255,255,255,0.3)'" onmouseout="this.style.background='rgba(255,255,255,0.2)'"><?php echo $is_en ? 'Cancel' : 'გაუქმება'; ?></button>
  </div>

  <div class="scanner-modal-overlay" id="barrier-report-modal">
    <div class="scanner-modal-content" style="max-width: 560px;">
      <div id="barrier-list-view">
        <div class="scanner-header barrier-page-header">
          <div><span class="barrier-eyebrow"><?php echo $is_en ? 'INCLUSIVE MAP · BARRIERS' : 'INCLUSIVE MAP · ბარიერები'; ?></span>
            <h3 class="scanner-title"><?php echo $is_en ? 'Reported barriers' : 'შეტყობინებული ბარიერები'; ?></h3></div>
          <button class="scanner-close" type="button" onclick="closeBarrierReportModal()" aria-label="<?php echo $is_en ? 'Close' : 'დახურვა'; ?>">&times;</button>
        </div>
        <p class="barrier-intro"><?php echo $is_en ? 'See reported accessibility barriers and the current review status of each report.' : 'იხილეთ მომხმარებლების მიერ შეტყობინებული ბარიერები და თითოეულის განხილვის სტატუსი.'; ?></p>
        <div id="barrier-submit-success" class="barrier-success" role="status" hidden><?php echo $is_en ? 'Your report was sent. Check its status on this page.' : 'განაცხადი გაიგზავნა. მისი სტატუსი ამ გვერდზე შეამოწმეთ.'; ?></div>
        <div class="barrier-list-actions">
          <button type="button" id="barrier-my-button" class="barrier-filter-button" onclick="showMyBarrierReports()"><?php echo $is_en ? 'My reports' : 'ჩემი შეტყობინებები'; ?></button>
          <button type="button" class="barrier-new-button" onclick="startNewBarrierReport()"><span class="material-symbols-rounded" aria-hidden="true">add</span><?php echo $is_en ? 'Report a new barrier' : 'ახალი ბარიერის შეტყობინება'; ?></button>
        </div>
        <div class="barrier-list-heading"><strong id="barrier-list-title"><?php echo $is_en ? 'All reports' : 'ყველა შეტყობინება'; ?></strong><span id="barrier-list-count"></span></div>
        <div id="barrier-public-list" class="barrier-public-list" aria-live="polite"></div>
        <button type="button" id="barrier-more-button" class="barrier-more-button" onclick="loadPublicBarrierReports(true)" hidden><?php echo $is_en ? 'Show more' : 'მეტის ნახვა'; ?></button>
      </div>
      <div id="barrier-form-view" hidden>
      <div class="scanner-header">
        <div><span class="barrier-eyebrow"><?php echo $is_en ? 'NEW REPORT' : 'ახალი შეტყობინება'; ?></span><h3 class="scanner-title" id="txt-barrier-modal-title"><?php echo $is_en ? 'Report a barrier' : 'შეატყობინეთ ბარიერი'; ?></h3></div>
        <button class="scanner-close" type="button" onclick="closeBarrierReportModal()" aria-label="<?php echo $is_en ? 'Close' : 'დახურვა'; ?>">&times;</button>
      </div>
      <p style="margin: 0 0 16px; color: var(--text-light); font-size: .82rem; line-height: 1.5; font-family: var(--font-firago);"><?php echo $is_en ? 'Mark the exact location and add a photo. Your report will appear in the public list with an awaiting-review status.' : 'მონიშნეთ ზუსტი ადგილი და დაამატეთ ფოტო. განაცხადი საერთო სიაში გამოჩნდება სტატუსით „განხილვაშია“.'; ?></p>
      <button type="button" id="barrier-choose-location" class="barrier-choose-location" onclick="chooseBarrierLocationFromForm()" hidden><span class="material-symbols-rounded" aria-hidden="true">location_on</span><?php echo $is_en ? 'Choose location on map' : 'ადგილის არჩევა რუკაზე'; ?></button>
      <form id="barrier-report-form" onsubmit="submitBarrierReport(event)">
        <input type="hidden" id="barrier-lat">
        <input type="hidden" id="barrier-lng">
        
        <div style="margin-bottom: 16px;">
          <label id="lbl-barrier-category-title" style="display:block; font-size: 0.8rem; font-weight: 400; margin-bottom: 6px; color: var(--text-light); font-family: var(--font-firago);"><?php echo $is_en ? 'Barrier Type' : 'დაბრკოლების ტიპი'; ?></label>
          <select id="barrier-category" required style="width:100%; padding: 10px; border-radius: 8px; border: none; background: var(--background); color: var(--text); font-family: var(--font-firago); font-size: 0.88rem;">
            <option value="stairs_no_ramp"><?php echo $is_en ? 'Stairs without ramp' : 'კიბე პანდუსის გარეშე'; ?></option>
            <option value="blocked_path"><?php echo $is_en ? 'Blocked tactile paving / sidewalk' : 'ჩახერგილი ტაქტილური ბილიკი / ტროტუარი'; ?></option>
            <option value="damaged_ramp"><?php echo $is_en ? 'Damaged / steep / narrow ramp' : 'დაზიანებული / ვიწრო პანდუსი'; ?></option>
            <option value="broken_traffic_light"><?php echo $is_en ? 'Malfunctioning acoustic traffic light' : 'გაუმართავი ხმოვანი შუქნიშანი'; ?></option>
            <option value="inaccessible_door"><?php echo $is_en ? 'Inaccessible entrance door' : 'არაადაპტირებული შესასვლელი კარი'; ?></option>
            <option value="inaccessible_toilet"><?php echo $is_en ? 'Inaccessible restroom' : 'არაადაპტირებული საპირფარეშო'; ?></option>
            <option value="other_barrier"><?php echo $is_en ? 'Other physical obstacle' : 'სხვა ფიზიკური ბარიერი'; ?></option>
          </select>
        </div>

        <div style="margin-bottom: 16px;">
          <label id="lbl-barrier-severity-title" style="display:block; font-size: 0.8rem; font-weight: 400; margin-bottom: 6px; color: var(--text-light); font-family: var(--font-firago);"><?php echo $is_en ? 'Severity' : 'კლასიფიკაცია'; ?></label>
          <div style="display: flex; gap: 10px;">
            <label style="flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; border-radius: 8px; border: none; cursor: pointer; font-size: 0.82rem; font-weight: 500; font-family: var(--font-firago);" id="lbl-severity-critical">
              <input type="radio" name="barrier-severity" value="critical" checked style="accent-color: #ef4444;">
              <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #ef4444;"></span>
              <span id="txt-severity-critical"><?php echo $is_en ? 'Critical' : 'კრიტიკული'; ?></span>
            </label>
            <label style="flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; border-radius: 8px; border: none; cursor: pointer; font-size: 0.82rem; font-weight: 500; font-family: var(--font-firago);" id="lbl-severity-warning">
              <input type="radio" name="barrier-severity" value="warning" style="accent-color: #eab308;">
              <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #eab308;"></span>
              <span id="txt-severity-warning"><?php echo $is_en ? 'Partial' : 'ნაწილობრივი'; ?></span>
            </label>
          </div>
        </div>

        <div style="margin-bottom: 16px;">
          <label id="lbl-barrier-address-title" style="display:block; font-size: 0.8rem; font-weight: 400; margin-bottom: 6px; color: var(--text-light); font-family: var(--font-firago);"><?php echo $is_en ? 'Address or Description' : 'მისამართი ან აღწერა'; ?></label>
          <input type="text" id="barrier-address" required style="width:100%; padding: 10px; border-radius: 8px; border: none; background: var(--background); color: var(--text); font-family: var(--font-firago); font-size: 0.88rem;" placeholder="<?php echo $is_en ? 'e.g. 12 Rustaveli Ave' : 'მაგ. რუსთაველის გამზირი 12'; ?>">
        </div>

        <div style="margin-bottom: 16px;">
          <label id="lbl-barrier-photo-title" style="display:block; font-size: 0.8rem; font-weight: 400; margin-bottom: 6px; color: var(--text-light); font-family: var(--font-firago);"><?php echo $is_en ? 'Upload / Take Photo' : 'ფოტოს ატვირთვა / გადაღება'; ?></label>
          <div style="position: relative;">
            <label class="scanner-btn scanner-btn-secondary" style="margin: 0; width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer;">
              <span id="txt-barrier-photo-label"><?php echo $is_en ? 'Take Photo / Choose File' : 'ფოტოს გადაღება / ფაილის არჩევა'; ?></span>
              <input type="file" id="barrier-photo-input" accept="image/*" capture="environment" onchange="handleBarrierPhotoChange(event)" style="display: none;">
            </label>
            <div id="barrier-photo-preview-container" style="display: none; margin-top: 10px; position: relative;">
              <img id="barrier-photo-preview" style="width: 100%; max-height: 200px; object-fit: cover; border-radius: 8px; border: none;">
              <button type="button" onclick="removeBarrierPhoto()" style="position: absolute; top: 6px; right: 6px; background: rgba(0,0,0,0.6); color: #fff; border: none; width: 28px; height: 28px; border-radius: 50%; font-size: 1.1rem; cursor: pointer; display: flex; align-items: center; justify-content: center;">&times;</button>
            </div>
          </div>
        </div>

        <div style="margin-bottom: 20px;">
          <label id="lbl-barrier-comment-title" style="display:block; font-size: 0.8rem; font-weight: 400; margin-bottom: 6px; color: var(--text-light); font-family: var(--font-firago);"><?php echo $is_en ? 'Additional Details' : 'დამატებითი აღწერა'; ?></label>
          <div style="position: relative; display: flex; align-items: stretch; gap: 8px;">
            <textarea id="barrier-comment" rows="2" style="width:100%; padding: 10px 42px 10px 10px; border-radius: 8px; border: none; background: var(--background); color: var(--text); font-family: var(--font-firago); font-size: 0.88rem; box-sizing: border-box;" placeholder="<?php echo $is_en ? 'e.g. Sidewalk completely blocked by construction debris...' : 'მაგ. ტროტუარი სრულად გადაკეტილია სამშენებლო მასალით...'; ?>"></textarea>
            <button type="button" id="btn-barrier-voice" onclick="toggleVoiceInput()" style="position: absolute; right: 8px; bottom: 8px; background: none; border: none; font-size: 1.25rem; color: var(--text-light); cursor: pointer; display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 50%; transition: all 0.2s;" title="<?php echo $is_en ? 'Voice Input' : 'ხმოვანი შეყვანა'; ?>">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">mic</span>
            </button>
          </div>
          <div id="voice-recording-status" style="display: none; align-items: center; gap: 8px; margin-top: 6px; font-size: 0.75rem; color: #ef4444; font-weight: 500; font-family: var(--font-firago);">
            <span class="recording-pulse-dot"></span>
            <span id="txt-recording-status"><?php echo $is_en ? 'Listening... please speak' : 'გადმოცემული ხმის ამოცნობა... ისაუბრეთ'; ?></span>
          </div>
        </div>

        <div style="display: flex; gap: 10px; margin-top: 24px;">
          <button type="button" class="scanner-btn scanner-btn-secondary" onclick="showBarrierReportsPage()" style="margin: 0; flex: 1;" id="btn-barrier-cancel"><?php echo $is_en ? 'Back' : 'უკან'; ?></button>
          <button type="submit" class="scanner-btn scanner-btn-primary" style="margin: 0; flex: 2;" id="btn-barrier-submit"><?php echo $is_en ? 'Submit Barrier' : 'გაგზავნა'; ?></button>
        </div>
      </form>
      </div>
    </div>
  </div>

  <style>
    @media (max-width: 768px) {
      #barrier-selection-banner {
        top: calc(var(--mobile-shell-window-top, 180px) + 8px) !important;
        left: 12px !important;
        right: 12px !important;
        width: auto !important;
        max-width: none !important;
        transform: none !important;
        padding: 11px 12px !important;
        gap: 9px !important;
        z-index: 250000 !important;
        font-size: .8rem !important;
        line-height: 1.35 !important;
      }
      #barrier-selection-banner #txt-barrier-banner-msg { flex: 1; min-width: 0; }
      #barrier-selection-banner button { flex: none; }
    }
    #barrier-report-modal [hidden] { display: none !important; }
    #barrier-report-modal .scanner-modal-content { font-family: var(--font-firago); color: #0f172a; }
    #barrier-report-modal .barrier-page-header, #barrier-report-modal #barrier-form-view > .scanner-header { display:flex; align-items:flex-start; justify-content:space-between; gap:14px; margin-bottom:14px; }
    #barrier-report-modal .scanner-title { margin:5px 0 0; color:#0f172a; font-size:1.25rem; font-weight:700; line-height:1.3; }
    #barrier-report-modal .barrier-eyebrow { color:#0284c7; font-size:.7rem; font-weight:700; letter-spacing:.07em; }
    #barrier-report-modal .scanner-close { flex:none; width:36px; height:36px; border-radius:50%; background:#f1f5f9; color:#334155; border:0; font-size:1.35rem; cursor:pointer; }
    #barrier-report-modal .barrier-intro { margin:0 0 18px; color:#64748b; font-size:.84rem; line-height:1.55; }
    #barrier-report-modal .barrier-list-actions { display:grid; grid-template-columns:1fr 1.5fr; gap:9px; margin-bottom:20px; }
    #barrier-report-modal .barrier-list-actions button, #barrier-report-modal .barrier-more-button { min-height:44px; border-radius:12px; border:1px solid #dbe3eb; padding:8px 11px; font-family:inherit; font-size:.79rem; font-weight:700; cursor:pointer; line-height:1.3; }
    #barrier-report-modal .barrier-filter-button { background:#f8fafc; color:#0f172a; }
    #barrier-report-modal .barrier-filter-button.active { background:#e0f2fe; border-color:#7dd3fc; color:#0369a1; }
    #barrier-report-modal .barrier-new-button { display:flex; align-items:center; justify-content:center; gap:4px; background:#0284c7; color:#fff; border-color:#0284c7 !important; }
    #barrier-report-modal .barrier-new-button .material-symbols-rounded { font-size:19px; }
    #barrier-report-modal .barrier-list-heading { display:flex; align-items:center; justify-content:space-between; color:#0f172a; font-size:.85rem; padding:0 2px 10px; }
    #barrier-report-modal .barrier-list-heading span { color:#64748b; font-size:.75rem; }
    #barrier-report-modal .barrier-public-list { display:grid; gap:10px; }
    #barrier-report-modal .barrier-card { display:grid; grid-template-columns:82px minmax(0,1fr); gap:12px; padding:10px; border:1px solid #e2e8f0; border-radius:16px; background:#fff; box-shadow:0 3px 12px rgba(15,23,42,.04); }
    #barrier-report-modal .barrier-card img, #barrier-report-modal .barrier-card-photo { width:82px; height:82px; object-fit:cover; border-radius:10px; background:#f1f5f9; }
    #barrier-report-modal .barrier-card-info { min-width:0; }
    #barrier-report-modal .barrier-card-top { display:flex; justify-content:space-between; gap:5px; align-items:start; }
    #barrier-report-modal .barrier-card strong { font-size:.82rem; line-height:1.35; color:#0f172a; }
    #barrier-report-modal .barrier-card-badge { flex:none; border-radius:20px; padding:4px 7px; font-size:.66rem; font-weight:700; background:#fef3c7; color:#92400e; }
    #barrier-report-modal .barrier-card-badge[data-status="verified"] { background:#dbeafe; color:#1d4ed8; }
    #barrier-report-modal .barrier-card-badge[data-status="in_progress"] { background:#e0f2fe; color:#0369a1; }
    #barrier-report-modal .barrier-card-badge[data-status="resolved"] { background:#dcfce7; color:#166534; }
    #barrier-report-modal .barrier-card-badge[data-status="rejected"] { background:#f1f5f9; color:#475569; }
    #barrier-report-modal .barrier-card address { display:block; margin-top:5px; font-style:normal; color:#475569; font-size:.76rem; line-height:1.4; overflow-wrap:anywhere; }
    #barrier-report-modal .barrier-card small { display:block; margin-top:6px; color:#94a3b8; font-size:.69rem; }
    #barrier-report-modal .barrier-card p { grid-column:1/-1; margin:0; color:#475569; font-size:.76rem; line-height:1.45; overflow-wrap:anywhere; }
    #barrier-report-modal .barrier-success { margin-bottom:14px; padding:12px; border-radius:12px; background:#ecfdf5; color:#166534; font-size:.82rem; font-weight:600; }
    #barrier-report-modal .barrier-empty { padding:27px 16px; border:1px dashed #cbd5e1; border-radius:14px; text-align:center; color:#64748b; font-size:.82rem; line-height:1.5; }
    #barrier-report-modal .barrier-more-button { display:block; margin:15px auto 0; background:#fff; color:#0284c7; }
    #barrier-report-modal #barrier-form-view > p { margin:0 0 18px !important; }
    #barrier-report-modal .barrier-choose-location { display:flex; align-items:center; justify-content:center; gap:6px; width:100%; min-height:44px; margin-bottom:16px; border:1px solid #7dd3fc; border-radius:12px; background:#eff8ff; color:#0369a1; font:700 .82rem var(--font-firago); cursor:pointer; }
    #barrier-report-modal #barrier-report-form > div { margin-bottom:16px !important; }
    #barrier-report-modal #barrier-report-form label:not([id^="lbl-severity"]) { font-size:.78rem !important; color:#475569 !important; font-weight:600 !important; }
    #barrier-report-modal #barrier-report-form select, #barrier-report-modal #barrier-report-form input[type="text"], #barrier-report-modal #barrier-report-form textarea { width:100% !important; box-sizing:border-box !important; border:1px solid #cbd5e1 !important; background:#f8fafc !important; border-radius:12px !important; color:#0f172a !important; font-size:.9rem !important; padding:12px !important; outline:0 !important; }
    #barrier-report-modal #barrier-report-form select, #barrier-report-modal #barrier-report-form input[type="text"] { min-height:48px !important; }
    #barrier-report-modal #barrier-report-form textarea { min-height:86px !important; padding-right:44px !important; resize:vertical; }
    #barrier-report-modal #barrier-report-form select:focus, #barrier-report-modal #barrier-report-form input[type="text"]:focus, #barrier-report-modal #barrier-report-form textarea:focus { background:#fff !important; border-color:#0284c7 !important; box-shadow:0 0 0 3px rgba(2,132,199,.12) !important; }
    #barrier-report-modal #lbl-severity-critical, #barrier-report-modal #lbl-severity-warning { background:#f8fafc; border:1px solid #e2e8f0 !important; border-radius:12px !important; }
    #barrier-report-modal #lbl-severity-critical:has(input:checked), #barrier-report-modal #lbl-severity-warning:has(input:checked) { border-color:#0284c7 !important; background:#eff8ff !important; }
    #barrier-report-modal #barrier-report-form .scanner-btn { border-radius:12px !important; min-height:46px; font-family:inherit; font-weight:700; }
    #barrier-report-modal #barrier-report-form .scanner-btn-primary { background:#0284c7 !important; color:#fff !important; }
    #barrier-report-modal #barrier-report-form .scanner-btn:disabled { opacity:.6; cursor:wait; }
    @media(max-width:480px) { #barrier-report-modal .barrier-list-actions { grid-template-columns:1fr; } #barrier-report-modal .barrier-card { grid-template-columns:72px minmax(0,1fr); } #barrier-report-modal .barrier-card img, #barrier-report-modal .barrier-card-photo { width:72px; height:72px; } }
  </style>
