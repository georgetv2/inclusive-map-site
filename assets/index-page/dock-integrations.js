    // Intercept and wrap updateAuthProfileUI to restore pill layout with professional SVG icons
    const originalUpdateAuthProfileUI = window.updateAuthProfileUI;
    window.updateAuthProfileUI = function() {
      // First let the original run to generate default mobile elements and values
      if (originalUpdateAuthProfileUI) originalUpdateAuthProfileUI();
      
            // Now redefine the dockArea innerHTML to use ICON-ONLY layout for Chat and Cabinet
      const dockArea = document.getElementById('dock-auth-profile-area');
      if (dockArea) {
        if (currentUser) {
          dockArea.innerHTML = `
            <div style="display: flex; gap: 8px; align-items: center; box-sizing: border-box;">
              <button onclick="openChatListModal()" class="dock-btn-secondary" id="dock-btn-chat" aria-label="ჩატი / Chat" style="position: relative; padding: 6px 10px; border-radius: 9999px; display: flex; align-items: center; justify-content: center;" title="${currentLanguage === 'ge' ? 'ჩატი' : 'Chat'}">
                <img src="assets/fci/voice_presentation.svg" style="width: 32px; height: 32px; display: block;" alt="Chat">
                <span class="notification-dot" id="dock-chat-dot" style="display: none; top: -3px; right: -3px;"></span>
              </button>
              
              <button onclick="openCabinetModal()" class="dock-btn-secondary" id="dock-btn-cabinet" style="padding: 3px; border-radius: 9999px; display: flex; align-items: center; justify-content: center;" title="${currentLanguage === 'ge' ? 'კაბინეტი' : 'Profile'}">
                <img src="${currentUser.avatar || 'https://www.w3schools.com/howto/img_avatar.png'}" class="dock-avatar" style="width: 38px; height: 38px; border-radius: 50%; object-fit: cover; border: 2px solid var(--primary, #0284c7); box-shadow: 0 2px 8px rgba(2, 132, 199, 0.25);">
                <span class="notification-dot" id="dock-cabinet-dot" style="top: -2px; right: -2px;"></span>
              </button>
              
              <button onclick="logoutUser()" class="dock-btn-logout" title="${currentLanguage === 'ge' ? 'გასვლა' : 'Logout'}" style="padding: 6px; display: flex; align-items: center; justify-content: center;">
                <img src="assets/fci/leave.svg" style="width: 26px; height: 26px; display: block;" alt="Logout">
              </button>
            </div>
          `;
        } else {
          dockArea.innerHTML = `
            <button class="dock-btn-secondary" id="dock-btn-login" onclick="openAuthModal()" onmouseenter="const p=this.querySelector('lottie-player'); if(p) p.play();" onmouseleave="const p=this.querySelector('lottie-player'); if(p){ p.stop(); p.seek(0); }" style="padding: 4px 8px; border-radius: 9999px; display: flex; align-items: center; justify-content: center; cursor: pointer;" title="${currentLanguage === 'ge' ? 'შესვლა' : 'Login'}">
              <lottie-player src="assets/lottie_auth_icon.json" background="transparent" speed="1" style="width: 32px; height: 32px; pointer-events: none;" loop></lottie-player>
            </button>
          `;
        }
      }
      
      // Update unread notification dots on dock
      const chatDot = document.getElementById('dock-chat-dot');
      const desktopChatDot = document.getElementById('chat-dot-desktop');
      if (chatDot && desktopChatDot) {
        chatDot.style.display = desktopChatDot.style.display;
      }
      
      const cabinetDot = document.getElementById('dock-cabinet-dot');
      const desktopCabinetDot = document.getElementById('cabinet-dot-desktop');
      if (cabinetDot && desktopCabinetDot) {
        cabinetDot.style.display = desktopCabinetDot.style.display;
      }
    };

    // Keep the same assistant and conversation in the floating panel on all screens.
    let mobileAiHome = null;
    window.mountMobileAiDrawer = function() {
      const panel = document.getElementById('ai-chat-panel');
      const drawer = document.getElementById('drawer-view-assistant');
      if (!panel || !drawer) return false;
      if (!mobileAiHome) mobileAiHome = { parent: drawer.parentNode, next: drawer.nextSibling };
      panel.classList.add('mobile-ai-shared');
      panel.classList.add('floating-ai-shared');
      if (drawer.parentNode !== panel) panel.appendChild(drawer);
      return true;
    };
    // Intercept and wrap toggleAiChat, openAuthModal, openCabinetModal, openChatModal, openChatListModal to support dock wrapper
    window.toggleAiChat = function() {
      const panel = document.getElementById('ai-chat-panel');
      const isOpening = !panel || (!panel.classList.contains('active') && panel.style.display !== 'flex');
      if (isOpening) {
        if (typeof window.closeAllDockModals === 'function') {
          window.closeAllDockModals('ai-chat-panel');
        }
        if (panel) {
          panel.classList.add('active');
          panel.style.setProperty('display', 'flex', 'important');
        }
      } else {
        if (panel) {
          panel.classList.remove('active');
          panel.style.setProperty('display', 'none', 'important');
        }
      }
      if (window.mountMobileAiDrawer()) {
        if (isOpening && !window.mobileAiHistoryRestored) {
          if (typeof restoreAiChatFromStorage === 'function') restoreAiChatFromStorage();
          window.mobileAiHistoryRestored = true;
        }
        if (typeof updateDockActiveStates === 'function') updateDockActiveStates();
      } else if (typeof window.originalToggleAiChat === 'function') {
        window.originalToggleAiChat();
      }
      const trigger = document.getElementById('ai-chat-bubble');
      trigger?.setAttribute('aria-expanded', String(isOpening));
      if (isOpening && window.innerWidth > 768) {
        document.getElementById('drawer-ai-input')?.focus({ preventScroll: true });
      }
      if (window.innerWidth <= 768) alignActiveModalToDock('ai-chat-panel');
    };

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && document.getElementById('ai-chat-panel')?.classList.contains('active')) {
        window.toggleAiChat();
        if (window.innerWidth > 768) document.getElementById('ai-chat-bubble')?.focus();
      }
    });

    let mobileAuthHome = null;
    window.mountMobileAuthDrawer = function() {
      if (window.innerWidth > 768) return;
      const modal = document.getElementById('auth-modal');
      const content = modal?.querySelector('.scanner-modal-content');
      const drawer = document.getElementById('drawer-view-auth');
      if (!content || !drawer) return;
      if (!mobileAuthHome) mobileAuthHome = { parent: drawer.parentNode, next: drawer.nextSibling };
      modal.classList.add('mobile-auth-shared');
      if (!content.querySelector('.mobile-auth-shared-head')) {
        const head = document.createElement('div');
        head.className = 'mobile-auth-shared-head';
        const title = document.createElement('strong');
        const close = document.createElement('button');
        close.type = 'button';
        close.textContent = '×';
        close.onclick = () => window.closeAuthModal();
        head.append(title, close);
        content.appendChild(head);
      }
      const en = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
      content.querySelector('.mobile-auth-shared-head strong').textContent = en ? 'Sign In / Register' : 'ავტორიზაცია / რეგისტრაცია';
      content.querySelector('.mobile-auth-shared-head button').setAttribute('aria-label', en ? 'Close' : 'დახურვა');
      if (drawer.parentNode !== content) {
        content.appendChild(drawer);
        const googleWidth = Math.min(320, Math.max(200, drawer.clientWidth));
        drawer.querySelectorAll('#drawer-google-btn-login, #drawer-google-btn-reg').forEach(button => {
          if (button.hasChildNodes() && Number(button.dataset.googleWidth) !== googleWidth) button.replaceChildren();
        });
      }
      if (typeof switchDrawerAuthTab === 'function') switchDrawerAuthTab('login');
    };
    window.addEventListener('resize', () => {
      if (window.innerWidth <= 768 || !mobileAuthHome) return;
      const drawer = document.getElementById('drawer-view-auth');
      const modal = document.getElementById('auth-modal');
      const wasOpen = modal?.classList.contains('active');
      mobileAuthHome.parent.insertBefore(drawer, mobileAuthHome.next);
      mobileAuthHome = null;
      modal?.classList.remove('mobile-auth-shared');
      if (wasOpen) {
        window.closeAuthModal();
        switchDrawerView('auth', { source: 'auth-resize' });
      }
    });

    window.openAuthModal = function() {
      window.rememberPlaceForAuth?.();
      const modalCheck = document.getElementById('auth-modal');
      if (modalCheck && (modalCheck.classList.contains('active') || modalCheck.style.display === 'flex')) {
        if (typeof window.closeAuthModal === 'function') {
          window.closeAuthModal();
        } else {
          modalCheck.classList.remove('active');
          modalCheck.style.display = 'none';
        }
        return;
      }
      if (typeof window.closeAllDockModals === 'function') window.closeAllDockModals('auth-modal');
      alignActiveModalToDock('auth-modal');
      
      const modal = document.getElementById('auth-modal');
      if (modal) {
        modal.classList.add('active');
        modal.style.setProperty('display', 'flex', 'important');
      }
      clearModalError('auth-modal');
      switchAuthTab('login');
      if (window.innerWidth <= 768) window.mountMobileAuthDrawer();
      
      const rememberedUser = localStorage.getItem('inclusivehub_remembered_username');
      const userField = document.getElementById('login-username');
      const rememberCb = document.getElementById('login-remember-me');
      if (rememberedUser && userField) {
        userField.value = rememberedUser;
        if (rememberCb) rememberCb.checked = true;
      }
      alignActiveModalToDock('auth-modal');
    };

    window.openCabinetModal = function() {
      if (window.innerWidth <= 768 && !window.cabinetStylesReady && !window.cabinetStylesLoadFailed) {
        if (window.cabinetModalOpenPending) return;
        window.cabinetModalOpenPending = true;
        window.ensureCabinetStylesLoaded().catch(() => {}).then(() => {
          window.cabinetModalOpenPending = false;
          window.openCabinetModal();
        });
        return;
      }
      const drawerProfile = document.getElementById('drawer-view-cabinet');
      if (window.innerWidth <= 768 && drawerProfile?.classList.contains('active')) {
        window.togglePlacesDrawer?.(false);
        drawerProfile.classList.remove('active');
      }
      const modalCheck = document.getElementById('cabinet-modal');
      if (modalCheck && (modalCheck.classList.contains('active') || modalCheck.style.display === 'flex')) {
        if (typeof window.closeCabinetModal === 'function') {
          window.closeCabinetModal();
        } else {
          modalCheck.classList.remove('active');
          modalCheck.style.display = 'none';
        }
        return;
      }
      if (typeof window.closeAllDockModals === 'function') window.closeAllDockModals('cabinet-modal');
      alignActiveModalToDock('cabinet-modal');

      const modal = document.getElementById('cabinet-modal');
      if (modal) {
        modal.classList.add('active');
        modal.style.setProperty('display', 'flex', 'important');
      }
      if (typeof updateCabinetBadge === 'function') updateCabinetBadge(false);
      
      requestAnimationFrame(() => {
        if (typeof renderCabinet === 'function') renderCabinet();
        alignActiveModalToDock('cabinet-modal');
      });
    };

    const originalOpenChatModal = window.openChatModal;
    window.openChatModal = function(requestId, requesterName, volunteerName) {
      if (typeof window.closeAllDockModals === 'function') window.closeAllDockModals('chat-modal');
      if (originalOpenChatModal) originalOpenChatModal(requestId, requesterName, volunteerName);
      alignActiveModalToDock('chat-modal');
    };

    const originalOpenChatListModal = window.openChatListModal;
    window.openChatListModal = function() {
      if (typeof window.closeAllDockModals === 'function') window.closeAllDockModals('chat-list-modal');
      if (originalOpenChatListModal) originalOpenChatListModal();
      alignActiveModalToDock('chat-list-modal');
    };

    window.toggleScannerMenu = function(event) {
      if (event && event.stopPropagation) event.stopPropagation();
      const overlay = document.getElementById('scanner-menu-overlay');
      const menu = document.getElementById('scanner-selector-menu');
      if (!overlay) return;

      const isCurrentlyOpen = overlay.classList.contains('active') || overlay.style.display === 'flex';

      if (!isCurrentlyOpen) {
        if (typeof window.closeAllDockModals === 'function') {
          window.closeAllDockModals('scanner-menu-overlay');
        }
        overlay.classList.add('active');
        overlay.style.setProperty('display', 'flex', 'important');
        if (menu) menu.classList.add('active');
      } else {
        window.closeScannerMenu();
      }
      if (typeof alignActiveModalToDock === 'function') {
        alignActiveModalToDock('scanner-menu-overlay');
      }
    };

    function openDockModal(id) {
      if (dockMenuOpen) toggleDockMenu();
      const modal = document.getElementById(id);
      if (modal) {
        modal.classList.add('active');
        modal.style.display = 'flex';
      }
    }

    function closeDockModal(id) {
      const modal = document.getElementById(id);
      if (modal) {
        modal.classList.remove('active');
        modal.style.display = 'none';
      }
    };
