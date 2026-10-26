    // Dynamic pixel-perfect alignment of modal content cards to match the dynamic width and position of the dock container
    
    
    
    
    // Standalone Modal Close Functions
    window.closeAuthModal = function() {
      const modal = document.getElementById('auth-modal');
      if (modal) {
        modal.classList.remove('active');
        modal.style.setProperty('display', 'none', 'important');
      }
      if (typeof clearModalError === 'function') clearModalError('auth-modal');
      if (typeof updateDockActiveStates === 'function') updateDockActiveStates();
    };

    window.closeCabinetModal = function() {
      const modal = document.getElementById('cabinet-modal');
      if (modal) {
        modal.classList.remove('active');
        modal.style.setProperty('display', 'none', 'important');
      }
      if (typeof updateDockActiveStates === 'function') updateDockActiveStates();
    };

    window.closeChatModal = function() {
      const modal = document.getElementById('chat-modal');
      if (modal) {
        modal.classList.remove('active');
        modal.style.setProperty('display', 'none', 'important');
      }
      if (typeof updateDockActiveStates === 'function') updateDockActiveStates();
    };

    window.closeChatListModal = function() {
      const modal = document.getElementById('chat-list-modal');
      if (modal) {
        modal.classList.remove('active');
        modal.style.setProperty('display', 'none', 'important');
      }
      if (typeof updateDockActiveStates === 'function') updateDockActiveStates();
    };

    window.closeScannerMenu = function() {
      const overlay = document.getElementById('scanner-menu-overlay');
      const menu = document.getElementById('scanner-selector-menu');
      if (overlay) {
        overlay.classList.remove('active');
        overlay.style.setProperty('display', 'none', 'important');
      }
      if (menu) {
        menu.classList.remove('active');
      }
      if (typeof updateDockActiveStates === 'function') updateDockActiveStates();
    };

        // Master function for Mutually Exclusive Dock Modals
    function closeAllDockModals(exceptId) {
      if (exceptId !== 'auth-modal') window.closeAuthModal();
      if (exceptId !== 'cabinet-modal') window.closeCabinetModal();
      if (exceptId !== 'chat-modal') window.closeChatModal();
      if (exceptId !== 'chat-list-modal') window.closeChatListModal();
      if (exceptId !== 'scanner-menu-overlay') {
        window.closeScannerMenu();
        const sm = document.getElementById('scanner-modal');
        if (sm) {
          sm.classList.remove('active');
          sm.style.setProperty('display', 'none', 'important');
        }
      }
      
      if (exceptId !== 'ai-chat-panel') {
        const panel = document.getElementById('ai-chat-panel');
        if (panel) {
          panel.classList.remove('active');
          panel.style.setProperty('display', 'none', 'important');
        }
        if (typeof aiChatOpen !== 'undefined') aiChatOpen = false;
      }

      if (exceptId !== 'dock-quick-filters-bar') {
        const bar = document.getElementById('dock-quick-filters-bar');
        if (bar) bar.classList.remove('active');
      }

      if (exceptId !== 'dock-popover-favorites') {
        const fav = document.getElementById('dock-popover-favorites');
        if (fav) fav.classList.remove('active');
      }

      if (exceptId !== 'dock-popover-menu') {
        const menu = document.getElementById('dock-popover-menu');
        if (menu) menu.classList.remove('active');
        if (typeof dockMenuOpen !== 'undefined') dockMenuOpen = false;
      }

      if (typeof updateDockActiveStates === 'function') updateDockActiveStates();
    }
    window.closeAllDockModals = closeAllDockModals;
    function alignActiveModalToDock(targetModalId) {
      const elements = document.querySelectorAll('.scanner-modal-content, #ai-chat-panel, #scanner-selector-menu');
      elements.forEach(el => {
        el.style.position = '';
        el.style.left = '';
        el.style.width = '';
        el.style.maxWidth = '';
        el.style.bottom = '';
        el.style.transform = '';
        el.style.margin = '';
      });
      return;
    }
    window.alignActiveModalToDock = alignActiveModalToDock;

    // Toggle active highlighted classes for current active modal triggers
    function updateDockActiveStates() {
      const btnMenu = document.getElementById('dock-btn-menu');
      const btnAssistant = document.getElementById('dock-btn-assistant');
      const btnScanner = document.getElementById('dock-btn-scanner');
      const btnVolunteer = document.getElementById('dock-btn-volunteer');
      const btnCabinet = document.getElementById('dock-btn-cabinet');
      const btnLogin = document.getElementById('dock-btn-login');
      const btnChatUser = document.getElementById('dock-btn-chat');

      // AI Chat / Assistant
      const isChatOpen = document.getElementById('ai-chat-panel')?.classList.contains('active');
      if (btnAssistant) btnAssistant.classList.toggle('active', !!isChatOpen);

      // Scanner
      const isScannerOpen = document.getElementById('scanner-menu-overlay')?.classList.contains('active') ||
                            document.getElementById('scanner-modal')?.classList.contains('active') ||
                            document.getElementById('barrier-report-modal')?.classList.contains('active') ||
                            document.getElementById('voice-describer-modal')?.classList.contains('active');
      if (btnScanner) btnScanner.classList.toggle('active', !!isScannerOpen);

      // Volunteer
      const isVolunteerOpen = document.getElementById('chat-modal')?.classList.contains('active') ||
                              document.getElementById('chat-list-modal')?.classList.contains('active') ||
                              (typeof isVolunteerMode !== 'undefined' && isVolunteerMode);
      if (btnVolunteer) btnVolunteer.classList.toggle('active', !!isVolunteerOpen);

      // Cabinet / Profile
      const isCabinetOpen = document.getElementById('cabinet-modal')?.classList.contains('active');
      if (btnCabinet) btnCabinet.classList.toggle('active', !!isCabinetOpen);

      // Auth / Login
      const isAuthOpen = document.getElementById('auth-modal')?.classList.contains('active');
      if (btnLogin) btnLogin.classList.toggle('active', !!isAuthOpen);

      // Chat User
      if (btnChatUser) btnChatUser.classList.toggle('active', !!isVolunteerOpen);
      const btnNearMe = document.getElementById('dock-btn-near-me');
      if (btnNearMe) btnNearMe.classList.toggle('active', typeof userLocation !== 'undefined' && !!userLocation);
    }

    // Run alignment periodically to capture transitions and window resizing
    window.addEventListener('resize', alignActiveModalToDock);

    // High performance observers to instantly match dock width whenever dock or modals change
    if (window.ResizeObserver) {
      const dockEl = document.querySelector('.dock-container');
      if (dockEl) {
        const ro = new ResizeObserver(() => alignActiveModalToDock());
        ro.observe(dockEl);
      }
    }

    // Observe modal active class changes for instant, lag-free responsive dock alignment
    const modalObserver = new MutationObserver(() => alignActiveModalToDock());
    document.querySelectorAll('.scanner-modal-overlay, #ai-chat-panel, #scanner-menu-overlay').forEach(el => {
      modalObserver.observe(el, { attributes: true, attributeFilter: ['class'] });
    });

