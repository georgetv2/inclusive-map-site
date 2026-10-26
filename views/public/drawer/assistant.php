<!-- View 5: AI Assistant Drawer View -->
      <div class="drawer-view" id="drawer-view-assistant">
        <div class="drawer-ai-wrapper">
          <div class="drawer-ai-top-bar">
            <div class="drawer-ai-status">
              <span class="drawer-ai-status-dot"></span>
              <span class="drawer-ai-status-text"><?php echo $is_en ? 'AI Guide Online' : 'AI მეგზური აქტიურია'; ?></span>
            </div>
            <button type="button" class="drawer-ai-new-chat-btn" onclick="startNewAiChat()" title="<?php echo $is_en ? 'Start New Chat' : 'ახალი ჩატის დაწყება'; ?>" aria-label="<?php echo $is_en ? 'New Chat' : 'ახალი ჩატი'; ?>">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px;">edit_square</span>
              <span><?php echo $is_en ? 'New Chat' : 'ახალი ჩატი'; ?></span>
            </button>
          </div>

          <div class="drawer-ai-messages" id="drawer-ai-messages" role="log" aria-live="polite" aria-relevant="additions text">
            <div class="drawer-ai-bubble ai">
              <?php echo $is_en 
                ? "Hello! I am your Inclusive AI Assistant. Ask me anything about accessible venues, ramps, restrooms in Tbilisi, or how to request a companion." 
                : "გამარჯობა! მე ვარ ინკლუზიური რუკის AI ასისტენტი. მკითხეთ ნებისმიერი რამ ადაპტირებულ სივრცეებზე, პანდუსებზე ან მეგზურის გამოძახებაზე."; ?>
            </div>
          </div>

          <div class="drawer-ai-prompts">
            <button class="drawer-prompt-chip" onclick="document.getElementById('drawer-ai-input').value = this.querySelector('.prompt-question').textContent.trim(); sendDrawerAiMessage();">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; vertical-align: middle; margin-right: 4px;">local_cafe</span> <span class="prompt-question"><?php echo $is_en ? 'Accessible cafes in Tbilisi' : 'ადაპტირებული კაფეები თბილისში'; ?></span>
            </button>
            <button class="drawer-prompt-chip" onclick="document.getElementById('drawer-ai-input').value = this.querySelector('.prompt-question').textContent.trim(); sendDrawerAiMessage();">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; vertical-align: middle; margin-right: 4px;">volunteer_activism</span> <span class="prompt-question"><?php echo $is_en ? 'How to request a companion?' : 'როგორ გამოვიძახო მეგზური?'; ?></span>
            </button>
            <button class="drawer-prompt-chip" onclick="document.getElementById('drawer-ai-input').value = this.querySelector('.prompt-question').textContent.trim(); sendDrawerAiMessage();">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; vertical-align: middle; margin-right: 4px;">published_with_changes</span> <span class="prompt-question"><?php echo $is_en ? 'How volunteer mode works?' : 'როგორ მუშაობს მოხალისის რეჟიმი?'; ?></span>
            </button>
            <button class="drawer-prompt-chip" onclick="document.getElementById('drawer-ai-input').value = this.querySelector('.prompt-question').textContent.trim(); sendDrawerAiMessage();">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; vertical-align: middle; margin-right: 4px;">info</span> <span class="prompt-question"><?php echo $is_en ? 'About Inclusive Hub' : 'ინკლუზიური ჰაბის შესახებ'; ?></span>
            </button>
          </div>

          <div class="drawer-ai-input-bar">
            <input type="text" id="drawer-ai-input" maxlength="2000" autocomplete="off" aria-label="<?php echo $is_en ? 'Ask the assistant' : 'ჰკითხეთ ასისტენტს'; ?>" class="drawer-ai-input" placeholder="<?php echo $is_en ? 'Ask a question...' : 'დასვით კითხვა...'; ?>" onkeydown="if(event.key==='Enter') sendDrawerAiMessage();">
            <button class="drawer-ai-send-btn" onclick="sendDrawerAiMessage()" title="<?php echo $is_en ? 'Send' : 'გაგზავნა'; ?>">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
            </button>
          </div>
        </div>
      </div>

      