<!-- MODAL: ACTIVE CHATS LIST -->
  <div class="scanner-modal-overlay" id="chat-list-modal">
    <div class="scanner-modal-content" style="max-width: 480px; max-height: 80vh; display: flex; flex-direction: column;">
      <div class="scanner-header">
        <h3 class="scanner-title" style="font-family: var(--font-firago); font-weight: 500;" id="chat-list-modal-title"><img src="assets/fci/voice_presentation.svg" style="width: 24px; height: 24px; vertical-align: middle; display: inline-block; margin-right: 6px;" alt="" /><?php echo $is_en ? 'Chat' : 'ჩატი'; ?></h3>
        <button class="scanner-close" onclick="closeChatListModal()">&times;</button>
      </div>
      <div id="chat-list-container" style="flex: 1; overflow-y: auto; padding: 16px 0; display: flex; flex-direction: column; gap: 12px;">
      </div>
    </div>
  </div>

  