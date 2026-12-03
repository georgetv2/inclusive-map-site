(function () {
  'use strict';

  const overlaySelector = '.scanner-modal-overlay:not(#ar-modal):not(#chat-lightbox-modal):not(#reviews-list-modal), .modal-overlay';
  const drawerSelector = '.desktop-left-column .drawer-view:not(#drawer-view-auth):not(#drawer-view-tourism)';
  const closeSelector = '.scanner-close, .modal-close-btn, .mobile-missions-close, .route-mobile-close, .companion-mobile-close, .public-person-mobile-header button, [data-mobile-window-close]';
  const drawerNames = {
    places: ['ობიექტები', 'Places'], tourism: ['ტურიზმი', 'Tourism'], saved: ['შენახული', 'Saved'], training: ['მოხალისის კურსი', 'Volunteer course'],
    filters: ['ფილტრები', 'Filters'], navigator: ['შშმპ ადაპტირებული მარშრუტი', 'Accessible route'], companion: ['მეგზური', 'Companion'],
    scanner: ['სკანერი', 'Scanner'], assistant: ['ასისტენტი', 'Assistant'], cabinet: ['პროფილი', 'Profile'], statistics: ['ქალაქების სტატისტიკა', 'City statistics'],
    'public-profile': ['საჯარო პროფილი', 'Public profile'], messages: ['ჩატი', 'Chat'],
    information: ['ინფორმაცია', 'Information'], hub: ['სერვისები', 'Services'], projects: ['პროექტები', 'Projects']
  };
  const modalNames = {
    'auth-modal': ['შესვლა / რეგისტრაცია', 'Sign in / Register'],
    'cabinet-modal': ['ჩემი პროფილი', 'My profile'],
    'barrier-report-modal': ['ბარიერის შეტყობინება', 'Barrier report'],
    'google-role-modal': ['როლის არჩევა', 'Choose a role'],
    'chat-modal': ['ჩატი', 'Chat'],
    'modal-share-route': ['მარშრუტის გაზიარება', 'Share route']
  };

  function isEnglish() { return window.currentLanguage === 'en'; }
  function usable(element, root) {
    for (let node = element; node && node !== root; node = node.parentElement) {
      if (node.hidden || node.style.display === 'none' || node.getAttribute('aria-hidden') === 'true') return false;
    }
    return true;
  }
  function panelFor(root) {
    if (root.id === 'drawer-view-places') return root.querySelector('#sidebar');
    if (root.classList.contains('drawer-view')) return root;
    return Array.from(root.children).find(child => child.matches('.scanner-modal-content, .modal-content'));
  }
  function originalClose(root) {
    return Array.from(root.querySelectorAll(closeSelector)).find(button => !button.closest('.mobile-window-bar')) ||
      Array.from(root.querySelectorAll('button[onclick^="close"]')).find(button => !button.closest('.mobile-window-bar'));
  }
  function backAction(root) {
    if (root.id === 'chat-modal') {
      const back = root.querySelector('.chat-return-list');
      if (back && usable(back, root)) return () => back.click();
    }
    if (root.id === 'drawer-view-public-profile') return () => window.closePublicProfileModal?.();
    if (root.id === 'drawer-view-messages') {
      const thread = root.querySelector('#drawer-chat-thread-subview');
      if (thread && usable(thread, root)) return () => window.backToDrawerChatList?.();
    }
    if (root.id === 'drawer-view-cabinet') {
      const edit = root.querySelector('#drawer-cabinet-profile-panel');
      if (edit && usable(edit, root)) return () => window.switchCabinetDrawerTab?.('missions');
    }
    if (root.id === 'barrier-report-modal' && !root.querySelector('#barrier-form-view')?.hidden) return () => window.showBarrierReportsPage?.();
    if (root.id === 'companion-request-modal') {
      const button = root.querySelector('#btn-req-back');
      const step = root.querySelector('.companion-step.active');
      if (button && step && step.dataset.requestStep !== '1' && button.style.visibility !== 'hidden') return () => button.click();
    }
    const selector = root.getAttribute('data-mobile-window-back');
    const button = selector && root.querySelector(selector);
    return button && usable(button, root) ? () => button.click() : null;
  }
  function closeAction(root) {
    if (root.id === 'drawer-view-training') return () => root.querySelector('.imv-training-mobile-header button')?.click();
    if (root.id === 'drawer-view-places') return () => { window.toggleMobileView?.(true); window.togglePlacesDrawer?.(false); };
    if (root.id === 'drawer-view-public-profile') return () => window.closePublicProfileModal?.();
    if (root.id === 'drawer-view-saved' && root.classList.contains('mobile-dock-window-open')) return () => window.openMobileSavedPlaces?.();
    if (root.id === 'drawer-view-companion' && root.classList.contains('mobile-dock-window-open')) return () => window.closeMobileCompanion?.();
    if (root.id === 'drawer-view-navigator' && root.classList.contains('mobile-dock-window-open')) return () => window.closeMobileRoute?.();
    if (root.classList.contains('drawer-view')) return () => window.togglePlacesDrawer?.(false);
    const button = originalClose(root);
    return button ? () => button.click() : null;
  }
  function titleFor(root) {
    if (root.hasAttribute('data-mobile-window-title')) return root.getAttribute('data-mobile-window-title');
    if (root.classList.contains('drawer-view')) {
      const name = root.id.replace('drawer-view-', '');
      return drawerNames[name]?.[isEnglish() ? 1 : 0] || (isEnglish() ? 'Window' : 'ფანჯარა');
    }
    if (root.id === 'chat-modal') {
      const chatTitle = root.querySelector('#chat-title')?.textContent.trim();
      if (chatTitle) return chatTitle;
    }
    if (modalNames[root.id]) return modalNames[root.id][isEnglish() ? 1 : 0];
    const heading = Array.from(root.querySelectorAll('.scanner-header h3, .modal-header h3, .mobile-missions-header h3, #pub-profile-modal-title'))
      .find(item => usable(item, root));
    if (heading) {
      const copy = heading.cloneNode(true);
      copy.querySelectorAll('.material-symbols-rounded').forEach(icon => icon.remove());
      return copy.textContent.trim();
    }
    const labelled = root.getAttribute('aria-labelledby');
    return (labelled && document.getElementById(labelled)?.textContent.trim()) || root.getAttribute('aria-label') || (isEnglish() ? 'Window' : 'ფანჯარა');
  }
  function sync(root) {
    const bar = root.querySelector('.mobile-window-bar');
    if (!bar) return;
    const title = bar.querySelector('.mobile-window-bar-title'), text = titleFor(root);
    if (title.textContent !== text) title.textContent = text;
    const back = bar.querySelector('.mobile-window-bar-back');
    back.hidden = !backAction(root);
    back.setAttribute('aria-label', isEnglish() ? 'Back' : 'უკან');
    bar.querySelector('.mobile-window-bar-close').setAttribute('aria-label', isEnglish() ? 'Close' : 'დახურვა');
  }
  function attach(root) {
    if (root.dataset.mobileWindowBarReady) return;
    const panel = panelFor(root);
    if (!panel) return;
    const source = root.classList.contains('drawer-view') ? null : originalClose(root);
    if (!root.classList.contains('drawer-view') && !source) return;
    root.dataset.mobileWindowBarReady = '1';
    root.classList.add('mobile-window-has-bar');
    const bar = document.createElement('div');
    bar.className = 'mobile-window-bar';
    bar.innerHTML = '<button type="button" class="mobile-window-bar-back" hidden><span aria-hidden="true">‹</span><span></span></button><strong class="mobile-window-bar-title"></strong><button type="button" class="mobile-window-bar-close" aria-label="Close">×</button>';
    bar.querySelector('.mobile-window-bar-back span:last-child').textContent = isEnglish() ? 'Back' : 'უკან';
    bar.querySelector('.mobile-window-bar-back').addEventListener('click', () => backAction(root)?.());
    bar.querySelector('.mobile-window-bar-close').addEventListener('click', () => closeAction(root)?.());
    panel.prepend(bar);
    root.querySelectorAll(closeSelector).forEach(button => { if (!button.closest('.mobile-window-bar')) button.classList.add('mobile-window-original-close'); });
    if (source) {
      source.classList.add('mobile-window-original-close');
      const sourceHeader = source.parentElement;
      if (sourceHeader && sourceHeader !== panel && sourceHeader.querySelector('h2, h3, h4, strong') &&
          sourceHeader.querySelectorAll('button').length === 1) sourceHeader.classList.add('mobile-window-source-header');
      root.querySelectorAll('.scanner-header, .modal-header, .mobile-missions-header, .public-person-mobile-header').forEach(header => {
        if (header.querySelector('h3, h2, h4, strong') && header.querySelectorAll('button').length === 1 &&
            header.querySelector('.mobile-window-original-close')) header.classList.add('mobile-window-source-header');
      });
    }
    if (root.id === 'drawer-view-public-profile') root.querySelector('.public-person-origin-back')?.classList.add('mobile-window-original-back');
    if (root.id === 'drawer-view-messages') root.querySelector('.drawer-thread-back-btn')?.classList.add('mobile-window-original-back');
    if (root.id === 'drawer-view-public-profile') root.querySelector('.public-person-mobile-header')?.classList.add('mobile-window-source-header');
    if (root.id === 'drawer-view-navigator') root.querySelector('.route-mobile-header')?.classList.add('mobile-window-source-header');
    if (root.id === 'drawer-view-cabinet') root.querySelector('.drawer-cabinet-profile-back-bar')?.classList.add('mobile-window-original-back');
    sync(root);
    let pending = false;
    const observer = new MutationObserver(records => {
      if (records.every(record => record.target.closest?.('.mobile-window-bar'))) return;
      if (pending) return;
      pending = true;
      queueMicrotask(() => { pending = false; sync(root); });
    });
    observer.observe(root, {subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'], childList: true});
  }
  function attachAll(scope) {
    if (scope.matches?.(overlaySelector + ', ' + drawerSelector)) attach(scope);
    scope.querySelectorAll?.(overlaySelector + ', ' + drawerSelector).forEach(attach);
  }
  function start() {
    attachAll(document.body);
    const animationSlot = document.querySelector('#drawer-companion-form [data-drawer-step="1"] > .drawer-req-icon');
    if (animationSlot) animationSlot.classList.add('imv-companion-animation');
    if (animationSlot && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const fallback = animationSlot.querySelector('span, svg');
      const video = document.createElement('video');
      video.className = 'imv-wheelchair-animation';
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'none';
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.setAttribute('aria-hidden', 'true');
      video.hidden = true;
      let visible = false;
      const syncVideo = () => {
        if (visible && !document.hidden) {
          if (!video.getAttribute('src')) video.src = '/images/companion-cafe-preview.mp4';
          video.play().catch(() => {});
        } else video.pause();
      };
      video.addEventListener('loadeddata', () => { video.hidden = false; if (fallback) fallback.hidden = true; });
      video.addEventListener('error', () => { video.hidden = true; if (fallback) fallback.hidden = false; });
      animationSlot.prepend(video);
      new IntersectionObserver(entries => { visible = entries[0].isIntersecting; syncVideo(); }, {threshold: .2}).observe(animationSlot);
      document.addEventListener('visibilitychange', syncVideo);
    }
    const tourismIntro = document.querySelector('#drawer-view-tourism .tm-adaptation-info');
    if (tourismIntro && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const video = document.createElement('video');
      video.className = 'imv-tourism-animation';
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'none';
      video.setAttribute('aria-hidden', 'true');
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      tourismIntro.querySelector('p')?.before(video);
      let visible = false;
      const desktop = matchMedia('(min-width:769px)');
      const sync = () => {
        if (visible && desktop.matches && !document.hidden) {
          if (!video.getAttribute('src')) video.src = '/images/tourism-beach-preview.mp4';
          video.play().catch(() => {});
        } else video.pause();
      };
      new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); }, {threshold: .2}).observe(video);
      desktop.addEventListener('change', sync);
      document.addEventListener('visibilitychange', sync);
    }
    // Let the sheet finish sliding toward the dock before existing close handlers hide it.
    let replaying = false;
    let dismissing = false;
    const motionPanels = '.scanner-modal-overlay.active > .scanner-modal-content, .modal-overlay.active > .modal-content, #mobile-missions-modal.active > .mobile-missions-panel, .drawer-view.mobile-dock-window-open, #drawer-view-projects.active, #drawer-view-tourism.active, #sidebar:not(.maps-hidden), #place-details-overlay.active .place-details-panel, #ai-chat-panel.active';
    function visibleMotionPanels() {
      return Array.from(document.querySelectorAll(motionPanels)).filter(panel => {
        const rect = panel.getBoundingClientRect();
        const style = getComputedStyle(panel);
        return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
      });
    }
    document.addEventListener('click', event => {
      if (replaying || innerWidth > 768 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const button = event.target.closest?.('button, a');
      const fromDock = button?.closest('.mobile-nav-bar');
      const isClose = button?.matches('.mobile-window-bar-close, .scanner-close, .modal-close-btn, .mobile-missions-close, .place-details-close, .ai-chat-close, .community-projects-close, .tm-integrated-close, [data-mobile-window-close]');
      if (!fromDock && !isClose) return;
      // Let the dock close the previous surface and open chat on the same tap.
      if (button?.id === 'mobile-chat-btn' &&
          !document.querySelector('#chat-list-modal.active, #chat-modal.active')) return;
      let panels = visibleMotionPanels();
      if (isClose) panels = panels.filter(panel => panel.contains(button));
      if (!panels.length) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (dismissing) return;
      dismissing = true;
      const animations = panels.map(panel => {
        const current = getComputedStyle(panel);
        const first = {translate: current.translate === 'none' ? '0 0' : current.translate, opacity: current.opacity};
        panel.getAnimations().forEach(animation => {
          if (animation.animationName === 'imv-mobile-sheet-enter') animation.cancel();
        });
        return panel.animate([first, {translate: '0 100%', opacity: .85}], {
          duration: 420, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards'
        });
      });
      Promise.all(animations.map(animation => animation.finished.catch(() => {}))).then(() => {
        replaying = true;
        try { if (button.isConnected) button.click(); }
        finally {
          replaying = false;
          dismissing = false;
          animations.forEach(animation => animation.cancel());
        }
      });
    }, true);
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) if (node.nodeType === 1) attachAll(node);
    }).observe(document.body, {childList: true, subtree: true});
    document.addEventListener('click', event => {
      const root = event.target.closest?.(overlaySelector + ', ' + drawerSelector);
      if (root?.dataset.mobileWindowBarReady) queueMicrotask(() => sync(root));
    }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
  else start();
})();
