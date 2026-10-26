<!-- View 4: AI Accessibility Scanner Drawer View -->
<div class="drawer-view" id="drawer-view-scanner">
  <div class="drawer-view-scroll">
    <!-- Intro Card -->
    <div class="drawer-section-card">
      <div class="drawer-section-title">
        <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; vertical-align: middle; color: var(--primary);">photo_camera</span>
        <h4><?php echo $is_en ? 'AI Accessibility Vision' : 'AI ფოტო-ანალიზი და შემოწმება'; ?></h4>
      </div>
      <p class="drawer-section-desc"><?php echo $is_en ? 'Upload or capture a photo of an entrance, ramp, or curb. AI will instantly detect slope, door width, and barriers.' : 'ატვირთეთ შესასვლელის, პანდუსის ან ტროტუარის ფოტო. ხელოვნური ინტელექტი მომენტალურად შეაფასებს ადაპტაციის ხარისხს.'; ?></p>
    </div>

    <!-- Upload & Preview Card -->
    <div class="drawer-scanner-upload-card">
      <input type="file" id="drawer-scanner-file-input" accept="image/*" capture="environment" style="display: none;" onchange="handleScannerUpload(this.files[0]);">

      <!-- Upload Dropzone (when no image chosen) -->
      <div id="drawer-scanner-dropzone" class="drawer-upload-box" onclick="document.getElementById('drawer-scanner-file-input').click()">
        <div class="drawer-upload-icon"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 38px; color: var(--primary);">add_photo_alternate</span></div>
        <div class="drawer-upload-title"><?php echo $is_en ? 'Choose Photo or Take Picture' : 'გადაუღე ფოტო ან ატვირთე'; ?></div>
        <div class="drawer-upload-sub"><?php echo $is_en ? 'Click to browse • PNG, JPG, WebP' : 'დააჭირეთ ასარჩევად • PNG, JPG, WebP'; ?></div>
      </div>

      <!-- Preview Box (visible when image chosen) -->
      <div id="drawer-scanner-preview-box" class="drawer-scanner-preview-box" style="display: none;">
        <div class="drawer-scanner-img-wrap">
          <img id="drawer-scanner-preview-img" src="" alt="Scan Target">
          <button type="button" class="drawer-scanner-repick-btn" onclick="document.getElementById('drawer-scanner-file-input').click()" title="<?php echo $is_en ? 'Change Photo' : 'ფოტოს შეცვლა'; ?>">
            <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px;">edit</span> <span><?php echo $is_en ? 'Change' : 'შეცვლა'; ?></span>
          </button>
        </div>
      </div>
    </div>

    <!-- Focus Area Selection -->
    <div class="drawer-section-card" id="drawer-scanner-focus-section">
      <div class="drawer-section-title">
        <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle; color: #64748b;">center_focus_strong</span>
        <h4><?php echo $is_en ? 'Scan Focus Area' : 'რა ობიექტს ამოწმებთ?'; ?></h4>
      </div>
      <div class="drawer-chips-grid">
        <button type="button" class="drawer-chip-btn active" data-focus="ramp" onclick="setDrawerScannerFocus(this, 'ramp')"><span class="a11y-icon" aria-hidden="true" style="font-size: 16px; vertical-align: middle; margin-right: 3px;" data-a11y-icon="wheelchair"></span> <?php echo $is_en ? 'Entrance & Ramp' : 'შესასვლელი / პანდუსი'; ?></button>
        <button type="button" class="drawer-chip-btn" data-focus="toilet" onclick="setDrawerScannerFocus(this, 'toilet')"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; vertical-align: middle; margin-right: 3px;">wc</span> <?php echo $is_en ? 'Restroom' : 'საპირფარეშო'; ?></button>
        <button type="button" class="drawer-chip-btn" data-focus="tactile" onclick="setDrawerScannerFocus(this, 'tactile')"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; vertical-align: middle; margin-right: 3px;">route</span> <?php echo $is_en ? 'Tactile Paving' : 'ტაქტილური ბილიკი'; ?></button>
        <button type="button" class="drawer-chip-btn" data-focus="parking" onclick="setDrawerScannerFocus(this, 'parking')"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; vertical-align: middle; margin-right: 3px;">local_parking</span> <?php echo $is_en ? 'PWD Parking' : 'შშმ პარკინგი'; ?></button>
      </div>
    </div>

    <!-- Compact, Balanced Action Button -->
    <div class="drawer-scanner-btn-row">
      <button type="button" id="drawer-scanner-start-btn" class="drawer-scanner-action-btn" onclick="triggerDrawerScannerScan()">
        <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">auto_awesome</span>
        <span id="drawer-scanner-btn-label"><?php echo $is_en ? 'Start AI Scan' : 'სკანირების დაწყება'; ?></span>
      </button>
    </div>

    <!-- Loading State Card -->
    <div id="drawer-scanner-loading" class="drawer-scanner-loading-card" style="display: none;">
      <div class="drawer-scanner-spinner-wrap">
        <span class="material-symbols-rounded drawer-scanner-spinner">progress_activity</span>
      </div>
      <h5 class="drawer-scanner-loading-title"><?php echo $is_en ? 'AI Vision is analyzing the image...' : 'ხელოვნური ინტელექტი აანალიზებს ფოტოს...'; ?></h5>
      <p class="drawer-scanner-loading-sub"><?php echo $is_en ? 'Detecting incline, width, barriers and accessibility standards' : 'მოწმდება დახრილობა, სიგანე, ბარიერები და ადაპტაციის სტანდარტები'; ?></p>
    </div>

    <!-- AI Scan Result Card -->
    <div id="drawer-scanner-result" class="drawer-scanner-result-card" style="display: none;">
      <div class="drawer-scanner-result-header">
        <div id="drawer-scanner-status-badge" class="drawer-scanner-status-badge accessible">
          <span class="material-symbols-rounded" aria-hidden="true" id="drawer-scanner-status-icon">check_circle</span>
          <span id="drawer-scanner-status-text">Accessible</span>
        </div>
        <span class="drawer-scanner-ai-tag">Gemini Vision AI</span>
      </div>

      <h4 id="drawer-scanner-result-title" class="drawer-scanner-result-title"></h4>
      <div id="drawer-scanner-result-addr" class="drawer-scanner-result-addr"></div>

      <!-- Detected Features -->
      <div id="drawer-scanner-features-list" class="drawer-scanner-features-list"></div>

      <!-- Assessment text -->
      <div class="drawer-scanner-analysis-box">
        <div class="drawer-scanner-analysis-head">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 17px; color: var(--primary);">summarize</span>
          <span><?php echo $is_en ? 'Accessibility Assessment' : 'ადაპტაციის შეფასება:'; ?></span>
        </div>
        <p id="drawer-scanner-result-analysis" class="drawer-scanner-analysis-text"></p>
      </div>

      <!-- Post-Scan Actions -->
      <div class="drawer-scanner-result-actions">
        <button type="button" class="drawer-btn-secondary" onclick="resetDrawerScanner()" style="flex: 1;">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px;">refresh</span> <?php echo $is_en ? 'New Scan' : 'ახალი სკანირება'; ?>
        </button>
        <button type="button" id="drawer-scanner-report-btn" class="drawer-btn-primary" onclick="reportBarrierFromDrawerScan()" style="flex: 1.3;">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px;">flag</span> <?php echo $is_en ? 'Report Barrier' : 'ბარიერის შეტყობინება'; ?>
        </button>
      </div>
    </div>

    <!-- Barrier Info Banner -->
    <div class="drawer-info-banner" style="margin-top: 14px;">
      <div class="drawer-info-icon"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; color: #f59e0b;">info</span></div>
      <div>
        <div class="drawer-info-title"><?php echo $is_en ? 'Found an inaccessible barrier?' : 'შეამჩნიეთ მიუწვდომელი ბარიერი?'; ?></div>
        <div class="drawer-info-desc"><?php echo $is_en ? 'Report inaccessible curbs or broken lifts to help municipal teams fix them.' : 'დააფიქსირეთ გაუმართავი პანდუსი ან ჩახერგილი ტროტუარი ბაზაში ასახვისთვის.'; ?></div>
      </div>
    </div>

  </div>
</div>

