<!-- View 9: Messages & Live Chat Drawer View -->
      <div class="drawer-view" id="drawer-view-messages">
        
        <!-- SUB-VIEW A: Conversations List -->
        <div id="drawer-chat-list-subview" class="drawer-chat-subview">
          <div id="drawer-chat-list-items" class="drawer-chat-list-container">
            <!-- Dynamically populated via loadDrawerChatList() -->
          </div>
        </div>

        <!-- SUB-VIEW B: Active Chat Conversation Thread -->
        <div id="drawer-chat-thread-subview" class="drawer-chat-subview" style="display: none;">
          <!-- Thread Top Bar -->
          <div class="drawer-thread-header">
            <button type="button" class="drawer-thread-back-btn" onclick="backToDrawerChatList()" title="<?php echo $is_en ? 'Back to Conversations' : 'ჩატების სიაში დაბრუნება'; ?>">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
              <span><?php echo $is_en ? 'Chats' : 'ჩატები'; ?></span>
            </button>
            <div class="drawer-thread-partner-info">
              <img id="drawer-thread-avatar" src="https://www.w3schools.com/howto/img_avatar.png" class="drawer-thread-avatar" alt="Avatar">
              <div class="drawer-thread-partner-text">
                <div id="drawer-thread-name" class="drawer-thread-name">Partner Name</div>
                <div id="drawer-thread-status" class="drawer-thread-status"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; color: #16a34a; vertical-align: middle; margin-right: 3px;">check_circle</span> <?php echo $is_en ? 'Active' : 'აქტიური'; ?></div>
              </div>
            </div>
            <div id="drawer-thread-place-badge" class="drawer-thread-place-badge" title="<?php echo $is_en ? 'Destination' : 'დანიშნულების ადგილი'; ?>">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; vertical-align: middle; margin-right: 3px;">place</span> <span id="drawer-thread-place-name"><?php echo $is_en ? 'Place' : 'ადგილი'; ?></span>
            </div>
          </div>

          <!-- Optional Special Instructions/Note Banner -->
          <div id="drawer-thread-note-banner" class="drawer-thread-note-banner" style="display: none;">
            <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">edit_note</span>
            <div style="flex: 1; min-width: 0;">
              <strong id="drawer-thread-note-label"><?php echo $is_en ? 'Mission Note:' : 'შენიშვნა მეგზურისთვის:'; ?></strong>
              <span id="drawer-thread-note-text"></span>
            </div>
          </div>

          <!-- Messages Container -->
          <div id="drawer-chat-messages-body" class="drawer-chat-messages-body">
            <!-- Messages inserted dynamically -->
          </div>

          <!-- Composer Bar -->
          <form id="drawer-chat-composer" class="drawer-chat-composer" onsubmit="sendDrawerChatMessage(event)">
            <input type="file" id="drawer-chat-photo-input" accept="image/*" style="display: none;" onchange="handleDrawerChatPhotoUpload(event)">
            <button type="button" class="drawer-chat-photo-btn" onclick="document.getElementById('drawer-chat-photo-input').click()" title="<?php echo $is_en ? 'Send Photo' : 'ფოტოს გაგზავნა'; ?>">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">photo_camera</span>
            </button>
            <input type="text" id="drawer-chat-input" class="drawer-chat-input" placeholder="<?php echo $is_en ? 'Type a message...' : 'ჩაწერეთ შეტყობინება...'; ?>" required autocomplete="off">
            <button type="submit" class="drawer-chat-send-btn" title="<?php echo $is_en ? 'Send' : 'გაგზავნა'; ?>">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
            </button>
          </form>
        </div>

      </div>


    </div> <!-- End desktop-left-column -->
    
    