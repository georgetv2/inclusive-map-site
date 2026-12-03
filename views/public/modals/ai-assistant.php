<!-- AI Accessibility Assistant Chatbot -->
  <button type="button" class="ai-chat-bubble" id="ai-chat-bubble" onclick="toggleAiChat()" aria-controls="ai-chat-panel" aria-expanded="false" title="<?php echo $is_en ? 'AI Assistant' : 'AI ასისტენტი'; ?>" aria-label="<?php echo $is_en ? 'Inclusive Assistant Chat' : 'ინკლუზიური მეგზური ჩატი'; ?>">
    <span class="ai-siri-orb" aria-hidden="true"></span>
    <svg class="ai-chat-mobile-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.8-3.6A8.5 8.5 0 1 1 21 11.5Z"/><path d="M9 11.5h6"/></svg>
  </button>

  <div class="ai-chat-panel" id="ai-chat-panel">
    <div class="ai-chat-header">
      <div class="ai-chat-title-group">
        <div style="width: 8px; height: 8px; background-color: #22c55e; border-radius: 50%; box-shadow: 0 0 8px #22c55e;"></div>
        <div class="ai-chat-title-text">
          <h4 id="txt-ai-chat-title"><?php echo $is_en ? 'Inclusive Assistant' : 'ინკლუზიური მეგზური'; ?></h4>
          <span id="txt-ai-chat-subtitle"><?php echo $is_en ? 'Artificial Intelligence' : 'ხელოვნური ინტელექტი'; ?></span>
        </div>
      </div>
      <button class="ai-chat-close" onclick="toggleAiChat()" aria-label="<?php echo $is_en ? 'Close' : 'დახურვა'; ?>">&times;</button>
    </div>
    <div class="ai-chat-body" id="ai-chat-body">
      <!-- Welcome Message will be inserted here dynamically -->
    </div>
    <form class="ai-chat-footer" onsubmit="sendAiMessage(event)">
      <input type="text" class="ai-chat-input" id="ai-chat-input" placeholder="<?php echo $is_en ? "Ask the AI assistant..." : "ჰკითხეთ ასისტენტს..."; ?>" required autocomplete="off" aria-label="<?php echo $is_en ? 'Ask the assistant' : 'ჰკითხეთ ასისტენტს'; ?>">
      <button type="submit" class="ai-chat-send" aria-label="<?php echo $is_en ? 'Send' : 'გაგზავნა'; ?>">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="22" y1="2" x2="11" y2="13"></line>
          <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
        </svg>
      </button>
    </form>
  </div>

  
