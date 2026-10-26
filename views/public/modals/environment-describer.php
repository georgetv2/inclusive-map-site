<!-- MODAL: AI ENVIRONMENT DESCRIBER -->
  <div class="scanner-modal-overlay" id="voice-describer-modal">
    <div class="scanner-modal-content" style="max-width: 440px;">
      <div class="scanner-header">
        <h3 class="scanner-title" id="txt-describer-title"><?php echo $is_en ? 'AI Scene Describer' : 'AI გარემოს აღმწერი'; ?></h3>
        <button class="scanner-close" onclick="closeVoiceDescriber()">&times;</button>
      </div>
      
      <div style="position: relative; overflow: hidden; border-radius: 16px; margin-bottom: 16px;">
        <video id="describer-video" autoplay playsinline style="width: 100%; max-height: 320px; object-fit: cover; border-radius: 16px; background: #000; display: block;"></video>
        <canvas id="describer-canvas" style="display: none;"></canvas>
        <img id="describer-photo-preview" style="width: 100%; max-height: 320px; object-fit: cover; border-radius: 16px; display: none;" />
      </div>

      <button id="describer-btn-capture" class="scanner-btn scanner-btn-primary" onclick="captureDescriberPhoto()" style="display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%;">
        <span id="txt-describer-btn"><?php echo $is_en ? 'Capture & Describe Scene' : 'გადაღება და გარემოს აღწერა'; ?></span>
      </button>

      <div id="describer-loading" class="scanner-loading" style="display: none;">
        <div class="scanner-spinner"></div>
        <p id="txt-describer-loading" style="font-size: 0.9rem; color: var(--text-light); font-family: var(--font-firago);"><?php echo $is_en ? 'AI is analyzing surrounding environment...' : 'ხელოვნური ინტელექტი აანალიზებს გარემოს...'; ?></p>
      </div>

      <div id="describer-result" class="scanner-result-card" style="display: none; margin-top: 16px;">
        <p id="describer-result-text" style="font-size: 0.95rem; line-height: 1.5; color: var(--text); font-family: var(--font-firago); font-weight: 500;"></p>
        
        <div style="display: flex; gap: 8px; margin-top: 16px;">
          <button class="scanner-btn scanner-btn-secondary" onclick="playDescriberVoice()" style="margin: 0; flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px;">
            <span id="txt-describer-play"><?php echo $is_en ? 'Listen' : 'მოსმენა'; ?></span>
          </button>
          <button class="scanner-btn scanner-btn-primary" onclick="resetDescriberCamera()" style="margin: 0; flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px;">
            <span id="txt-describer-again"><?php echo $is_en ? 'Again' : 'თავიდან'; ?></span>
          </button>
        </div>
      </div>
    </div>
  </div>



  