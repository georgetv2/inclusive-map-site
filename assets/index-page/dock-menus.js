let dockMenuOpen = false;

    function openHubWebsite() {
      const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
      const targetUrl = isEn ? 'https://inclusivehub.ge/en' : 'https://inclusivehub.ge';
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }

    
    let quickFilterHoverTimeout = null;

    function showQuickFiltersBar() {
      if (quickFilterHoverTimeout) {
        clearTimeout(quickFilterHoverTimeout);
        quickFilterHoverTimeout = null;
      }
      const filterStrip = document.getElementById('dock-quick-filters-bar');
      if (filterStrip && !filterStrip.classList.contains('active')) {
        if (typeof closeAllDockModals === 'function') closeAllDockModals('dock-quick-filters-bar');
        filterStrip.classList.add('active');
      }
    }

    function hideQuickFiltersBarWithDelay() {
      if (quickFilterHoverTimeout) clearTimeout(quickFilterHoverTimeout);
      quickFilterHoverTimeout = setTimeout(() => {
        const filterStrip = document.getElementById('dock-quick-filters-bar');
        if (filterStrip) filterStrip.classList.remove('active');
      }, 300);
    }

    document.addEventListener('DOMContentLoaded', function() {
      const filterBtn = document.getElementById('dock-btn-quick-filters');
      const filterStrip = document.getElementById('dock-quick-filters-bar');

      if (filterBtn) {
        filterBtn.addEventListener('mouseenter', showQuickFiltersBar);
        filterBtn.addEventListener('mouseleave', hideQuickFiltersBarWithDelay);
      }
      if (filterStrip) {
        filterStrip.addEventListener('mouseenter', showQuickFiltersBar);
        filterStrip.addEventListener('mouseleave', hideQuickFiltersBarWithDelay);
      }
    });

    function toggleQuickFiltersDockBar(event) {
      if (event) event.stopPropagation();
      const filterStrip = document.getElementById('dock-quick-filters-bar');
      if (!filterStrip) return;
      
      const isCurrentlyActive = filterStrip.classList.contains('active');
      if (!isCurrentlyActive) {
        if (typeof closeAllDockModals === 'function') closeAllDockModals('dock-quick-filters-bar');
        filterStrip.classList.add('active');
      } else {
        filterStrip.classList.remove('active');
      }
    }

    // Close quick filters strip when clicking outside
    document.addEventListener('click', function(e) {
      const filterStrip = document.getElementById('dock-quick-filters-bar');
      const filterBtn = document.getElementById('dock-btn-quick-filters');
      if (filterStrip && filterStrip.classList.contains('active')) {
        if (!filterStrip.contains(e.target) && !filterBtn?.contains(e.target)) {
          filterStrip.classList.remove('active');
        }
      }
    });
    
    function toggleDockMenu() {
      const popover = document.getElementById('dock-popover-menu');
      const favPopover = document.getElementById('dock-popover-favorites');
      if (favPopover) favPopover.classList.remove('active');
      const filterStrip = document.getElementById('dock-quick-filters-bar');
      if (filterStrip) filterStrip.classList.remove('active');

      dockMenuOpen = !dockMenuOpen;
      if (dockMenuOpen) {
        popover.classList.add('active');
        if (typeof toggleAiChat === 'function') {
          if (typeof aiChatOpen !== 'undefined' && aiChatOpen) {
            toggleAiChat();
          }
        }
        if (typeof closeAuthModal === 'function') closeAuthModal();
        if (typeof closeCabinetModal === 'function') closeCabinetModal();
        if (typeof closeChatModal === 'function') closeChatModal();
        if (typeof closeChatListModal === 'function') closeChatListModal();
        if (typeof closeScannerMenu === 'function') closeScannerMenu();
      } else {
        popover.classList.remove('active');
      }
      alignActiveModalToDock(); requestAnimationFrame(() => alignActiveModalToDock());
    }

