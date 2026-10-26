<!-- MODAL: CHAT IMAGE LIGHTBOX PREVIEW -->
  <div class="scanner-modal-overlay" id="chat-lightbox-modal" onclick="closeChatImageLightbox()" style="z-index: 999999; background: rgba(15, 23, 42, 0.92); backdrop-filter: blur(8px);">
    <div style="position: relative; max-width: 90vw; max-height: 90vh; display: flex; flex-direction: column; align-items: center; justify-content: center; box-sizing: border-box;" onclick="event.stopPropagation()">
      <button onclick="closeChatImageLightbox()" style="position: absolute; top: -45px; right: 0; background: rgba(255,255,255,0.15); border: none; color: white; width: 36px; height: 36px; border-radius: 50%; font-size: 1.4rem; cursor: pointer; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); transition: background 0.2s;" title="<?php echo $is_en ? 'Close' : 'დახურვა'; ?>">&times;</button>
      <img id="chat-lightbox-img" src="" alt="Enlarged Preview" style="max-width: 90vw; max-height: 80vh; border-radius: 16px; object-fit: contain; box-shadow: 0 20px 40px rgba(0,0,0,0.5); border: 1px solid rgba(255,255,255,0.1);">
      <div style="margin-top: 14px; display: flex; gap: 10px;">
        <a id="chat-lightbox-download" href="" download target="_blank" style="padding: 8px 18px; background: rgba(255,255,255,0.15); color: white; border-radius: 20px; font-size: 0.82rem; font-family: var(--font-firago); text-decoration: none; font-weight: 400; display: inline-flex; align-items: center; gap: 6px; backdrop-filter: blur(4px); transition: background 0.2s;">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle; margin-right: 4px;">download</span> <span><?php echo $is_en ? 'Download' : 'ჩამოტვირთვა'; ?></span>
        </a>
      </div>
    </div>
  </div>

  