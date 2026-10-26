<!-- AI Accessibility Scanner Modal -->
  <div class="scanner-modal-overlay" id="scanner-modal">
    <div class="scanner-modal-content">
      <div class="scanner-header">
        <h3 class="scanner-title" id="txt-scanner-title"><?php echo $is_en ? 'AI Barrier Scanner' : 'AI ბარიერების სკანერი'; ?></h3>
        <button class="scanner-close" onclick="closeAiScanner()">&times;</button>
      </div>
      
      <div style="position: relative; overflow: hidden; border-radius: 16px; margin-bottom: 16px;">
        <video id="scanner-video" autoplay playsinline style="width: 100%; max-height: 320px; object-fit: cover; border-radius: 16px; background: #000; display: block;"></video>
        <canvas id="scanner-canvas" style="display: none;"></canvas>
        <img id="scanner-photo-preview" style="width: 100%; max-height: 320px; object-fit: cover; border-radius: 16px; display: none;" />
      </div>

      <div id="scanner-camera-error" role="alert" style="display: none; margin-bottom: 16px; padding: 12px; border-radius: 12px; background: #fff4ed; color: #8a3b12; font-family: var(--font-firago); font-size: 0.9rem; line-height: 1.5;">
        <span id="scanner-camera-error-text"></span>
        <button type="button" class="scanner-btn scanner-btn-secondary" onclick="openAiScanner()" style="display: block; margin-top: 10px;"><?php echo $is_en ? 'Try again' : 'ხელახლა ცდა'; ?></button>
      </div>

      <button id="scanner-btn-capture" class="scanner-btn scanner-btn-primary" onclick="captureScannerPhoto()">
        <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle; margin-right: 4px;">photo_camera</span> <span><?php echo $is_en ? 'Take Photo' : 'ფოტოს გადაღება'; ?></span>
      </button>

      <div style="display: flex; gap: 8px;">
        <button id="scanner-btn-retake" class="scanner-btn scanner-btn-secondary" onclick="retakeScannerPhoto()" style="display: none; flex: 1;">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle; margin-right: 4px;">refresh</span> <span><?php echo $is_en ? 'Retake Photo' : 'თავიდან გადაღება'; ?></span>
        </button>
        <button id="scanner-btn-analyze" class="scanner-btn scanner-btn-primary" onclick="analyzeScannerPhoto()" style="display: none; flex: 2;">
          <img src="assets/fci/search.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> <span><?php echo $is_en ? 'Analyze' : 'ანალიზი'; ?></span>
        </button>
      </div>

      <div id="scanner-loading" class="scanner-loading" style="display: none;">
        <div class="scanner-spinner"></div>
        <p style="font-size: 0.9rem; color: var(--text-light); font-family: var(--font-firago);"><?php echo $is_en ? 'AI is analyzing the entrance...' : 'ხელოვნური ინტელექტი აანალიზებს შესასვლელს...'; ?></p>
      </div>

      <div id="scanner-result" class="scanner-result-card" style="display: none;">
        <div id="scanner-result-badge" class="scanner-status-badge"></div>
        <p id="scanner-result-text" style="font-size: 0.9rem; line-height: 1.5; color: var(--secondary); margin-bottom: 16px; font-family: var(--font-firago);"></p>
        
        <div class="form-group" style="margin-bottom: 12px;">
          <label id="lbl-scanner-address" style="display:block; font-size: 0.8rem; font-weight: 400; margin-bottom: 4px; color: var(--text-light);"><?php echo $is_en ? 'Address or Venue Name (Optional)' : 'მისამართი ან ობიექტის სახელი (სურვილისამებრ)'; ?></label>
          <input type="text" id="scanner-user-address" style="width:100%; padding: 10px; border-radius: 8px; border: none; background: var(--background); color: var(--text);" placeholder="<?php echo $is_en ? 'e.g. 14 Pekini Ave' : 'მაგ. პეკინის 14'; ?>">
        </div>

        <div class="form-group" style="margin-bottom: 16px;">
          <label id="lbl-scanner-comment" style="display:block; font-size: 0.8rem; font-weight: 400; margin-bottom: 4px; color: var(--text-light);"><?php echo $is_en ? 'Additional Comment (Optional)' : 'დამატებითი კომენტარი (სურვილისამებრ)'; ?></label>
          <textarea id="scanner-user-comment" rows="2" style="width:100%; padding: 10px; border-radius: 8px; border: none; background: var(--background); color: var(--text);" placeholder="<?php echo $is_en ? 'e.g. Wide door, ramp installed next to stairs.' : 'მაგ. კარი გაღებულია, კიბეებთან არის პანდუსი.'; ?>"></textarea>
        </div>

        <button id="scanner-btn-submit" class="scanner-btn scanner-btn-primary" onclick="submitScannerReport()">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle; margin-right: 4px;">send</span> <span><?php echo $is_en ? 'Submit Report' : 'რეპორტის გაგზავნა'; ?></span>
        </button>
      </div>
    </div>
  </div>

  
