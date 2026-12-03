// Intercept Desktop calls so they open in Drawer
window.addEventListener('DOMContentLoaded', () => {
  // Override openAuthModal on desktop
  const origOpenAuthModal = window.openAuthModal;
  window.openAuthModal = function() {
    if (window.innerWidth > 768) {
      switchDrawerView('auth');
    } else if (typeof origOpenAuthModal === 'function') {
      origOpenAuthModal();
    }
  };

  // Override openCabinetModal on desktop
  const origOpenCabinetModal = window.openCabinetModal;
  window.openCabinetModal = function() {
    if (window.innerWidth > 768) {
      switchDrawerView('cabinet');
    } else if (typeof origOpenCabinetModal === 'function') {
      origOpenCabinetModal();
    }
  };

  // Override openRequestCompanionModal on desktop
  const origOpenRequestCompanionModal = window.openRequestCompanionModal;
  window.openRequestCompanionModal = function(placeId) {
    const requested=typeof places!=='undefined'&&Array.isArray(places)?places.find(place=>String(place.id)===String(placeId)):null;
    if(requested&&!canRequestPlaceCompanion(requested)){window.showToast?.(currentLanguage==='en'?'Companion requests are not available for parking areas.':'პარკირების ადგილებზე მეგზურის მოთხოვნა არ არის ხელმისაწვდომი.','info');return;}
    if (window.innerWidth > 768) {
      switchDrawerView('companion', placeId);
    } else if (typeof origOpenRequestCompanionModal === 'function') {
      origOpenRequestCompanionModal(placeId);
    }
  };

  // Override openChatModal on desktop (Strict Auth Guard)
  const origOpenChatModal = window.openChatModal;
  window.openChatModal = function(requestId, partnerName, placeTitle, partnerAvatar, noteText) {
    if (window.innerWidth > 768) {
      if (typeof currentUser === 'undefined' || !currentUser || !currentUser.id) {
        switchDrawerView('auth');
        return;
      }
      if (getComputedStyle(document.documentElement).getPropertyValue('--palette-single-pane').trim() === '1' && typeof origOpenChatModal === 'function') {
        return origOpenChatModal(requestId, partnerName, placeTitle);
      }
      switchDrawerView('messages', requestId);
      if (partnerName) {
        openDrawerChatThread(requestId, partnerName, placeTitle, partnerAvatar, noteText);
      }
    } else if (typeof origOpenChatModal === 'function') {
      origOpenChatModal(requestId, partnerName, placeTitle, partnerAvatar, noteText);
    }
  };

  // Override openChatListModal on desktop (Strict Auth Guard)
  const origOpenChatListModal = window.openChatListModal;
  window.openChatListModal = function() {
    if (window.innerWidth > 768) {
      if (typeof currentUser === 'undefined' || !currentUser || !currentUser.id) {
        switchDrawerView('auth');
        return;
      }
      if (getComputedStyle(document.documentElement).getPropertyValue('--palette-single-pane').trim() === '1' && typeof origOpenChatListModal === 'function') {
        origOpenChatListModal();
        return;
      }
      switchDrawerView('messages');
    } else if (typeof origOpenChatListModal === 'function') {
      origOpenChatListModal();
    }
  };

  // Wrap updateAuthProfileUI to also update desktop rail profile box
  const origUpdateAuthProfileUI = window.updateAuthProfileUI;
  window.updateAuthProfileUI = function() {
    if (typeof origUpdateAuthProfileUI === 'function') {
      origUpdateAuthProfileUI();
    }
    updateRailProfileUI();
  };

    const railVolCheckbox = document.getElementById('rail-vol-toggle-checkbox');
  if (railVolCheckbox) {
    const isVol = !!(typeof isVolunteerMode !== 'undefined' && isVolunteerMode);
    railVolCheckbox.checked = isVol;
    const railVolCard = document.getElementById('apple-rail-vol-toggle-card') || document.querySelector('.apple-rail-vol-toggle-card');
    if (railVolCard) {
      if (isVol) railVolCard.classList.add('is-active');
      else railVolCard.classList.remove('is-active');
    }
    const railVolStatus = document.getElementById('apple-rail-vol-status-text');
    if (railVolStatus) {
      const isEn = (typeof currentLanguage !== 'undefined' && currentLanguage === 'en');
      railVolStatus.textContent = isVol 
        ? (isEn ? 'Active • Ready' : 'აქტიური • მზადყოფნაში')
        : (isEn ? 'Inactive' : 'გამორთული');
    }
  }

  updateRailProfileUI();
});

/**
 * Updates the desktop rail profile card / login button
 */
function updateRailProfileUI() {
  closeRailAccountMenu();
  const area = document.getElementById('rail-auth-profile-area');
  const quickMenu = document.getElementById('rail-auth-quick-menu');
  const messagesRailBtn = document.getElementById('rail-btn-messages');
  const savedRailBtn = document.getElementById('rail-btn-saved');
  const companionRailBtn = document.getElementById('rail-btn-companion');
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  if (typeof currentUser !== 'undefined' && currentUser && currentUser.id) {
    const isVol = currentUser.role === 'volunteer' || currentUser.is_volunteer;
    
    // Hide Companion Request tab for Volunteers
    if (companionRailBtn) {
      companionRailBtn.style.display = isVol ? 'none' : 'flex';
    }

    // When authorized: Messages and Saved move to the quick menu between toggle and user card!
    // Top Messages rail button is hidden, and top Saved rail button is hidden on authorized.
    if (messagesRailBtn) messagesRailBtn.style.display = 'none';
    if (savedRailBtn) savedRailBtn.style.display = 'none';

    // Show quick menu
    if (quickMenu) {
      quickMenu.style.display = 'flex';
      // Localize quick menu labels if needed
      const txtMissions = document.getElementById('rail-auth-txt-missions');
      if (txtMissions) txtMissions.textContent = isEn ? 'My Missions' : 'ჩემი მისიები';
      const txtMessages = document.getElementById('rail-auth-txt-messages');
      if (txtMessages) txtMessages.textContent = isEn ? 'Chat' : 'ჩატი';
      const txtSaved = document.getElementById('rail-auth-txt-saved');
      if (txtSaved) txtSaved.textContent = isEn ? 'Saved' : 'შენახული';
      const txtProfile = document.getElementById('rail-auth-txt-profile');
      if (txtProfile) txtProfile.textContent = isEn ? 'Profile' : 'პროფილი';
      const txtLogout = document.getElementById('rail-auth-txt-logout');
      if (txtLogout) txtLogout.textContent = isEn ? 'Logout' : 'გასვლა';
    }

    prefillCompanionUserData();
    if (area) {
      const isVol = currentUser.role === 'volunteer' || currentUser.is_volunteer;
      area.innerHTML = `
        <div class="apple-rail-user-card" role="button" tabindex="0" aria-haspopup="menu" aria-controls="rail-account-menu" aria-expanded="false" onclick="toggleRailAccountMenu(event)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleRailAccountMenu(event);}" aria-label="${isEn ? 'Account menu' : 'პროფილის მენიუ'}">
          <img src="${currentUser.avatar || 'https://www.w3schools.com/howto/img_avatar.png'}" class="apple-rail-user-avatar" alt="Avatar">
          <div class="apple-rail-user-details">
            <div class="apple-rail-user-name">${currentUser.full_name || currentUser.name || currentUser.username || (isEn ? 'User' : 'მომხმარებელი')}</div>
            <div class="apple-rail-user-role">${isVol ? (isEn ? '<span class="material-symbols-rounded" style="font-size: 14px; color: #16a34a; vertical-align: middle;">check_circle</span> Volunteer' : '<span class="material-symbols-rounded" style="font-size: 14px; color: #16a34a; vertical-align: middle;">check_circle</span> მოხალისე') : (isEn ? 'Member' : 'მომხმარებელი')}</div>
          </div>
        </div>
      `;
    }
  } else {
    // Guests use sign-in to save places; keep account shortcuts hidden.
    if (companionRailBtn) companionRailBtn.style.display = 'flex';
    if (messagesRailBtn) messagesRailBtn.style.display = 'none';
    if (savedRailBtn) savedRailBtn.style.display = 'none';
    if (quickMenu) quickMenu.style.display = 'none';

    if (area) {
      area.innerHTML = `
        <button class="apple-rail-auth-btn" id="rail-btn-auth" onclick="switchDrawerView('auth')" title="${isEn ? 'Login / Profile' : 'შესვლა / კაბინეტი'}">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><polyline points="10 17 15 12 10 7"></polyline><line x1="15" y1="12" x2="3" y2="12"></line></svg>
          <span class="apple-rail-auth-text">${isEn ? 'Login' : 'შესვლა'}</span>
        </button>
      `;
    }
  }
}

/**
 * Escapes HTML characters for mission comments and strings
 */
function escapeMissionHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
window.escapeMissionHtml = escapeMissionHtml;

/**
 * Updates rail chat notification badge and mini profile dot
 */
function updateRailChatBadges(count) {
  const badge = document.getElementById('rail-chat-unread-badge');
  const menuBadge = document.getElementById('rail-auth-menu-msg-badge');
  const dot = document.getElementById('rail-mini-chat-dot');
  const number = Number(count) || 0;
  for (const element of [badge, menuBadge]) {
    if (!element) continue;
    const text = number > 99 ? '99+' : String(number), display = number > 0 ? 'inline-flex' : 'none';
    if (element.textContent !== text) element.textContent = text;
    if (element.style.display !== display) element.style.display = display;
  }
  const display = number > 0 ? 'inline-block' : 'none';
  if (dot && dot.style.display !== display) dot.style.display = display;
}
window.updateRailChatBadges = updateRailChatBadges;

/**
 * Programmatically renders Google Identity Services buttons in drawer & modal
 */
function renderGoogleIdentityButtons() {
  if (typeof google === 'undefined' || !google.accounts || !google.accounts.id) {
    if (window.__inclusiveHubGoogleIdentityLoading) return;
    window.__inclusiveHubGoogleIdentityLoading = true;
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client?hl=' + (document.documentElement.lang === 'en' ? 'en' : 'ka');
    script.async = true;
    script.onload = () => {
      window.__inclusiveHubGoogleIdentityLoading = false;
      renderGoogleIdentityButtons();
    };
    script.onerror = () => { window.__inclusiveHubGoogleIdentityLoading = false; };
    document.head.appendChild(script);
    return;
  }
  if (typeof google !== 'undefined' && google.accounts && google.accounts.id) {
    try {
      if (!window.__inclusiveHubGoogleIdentityInitialized) {
        google.accounts.id.initialize({
          client_id: "228913991198-bs0lv5v1q29maskp68l4alg305vgqtfj.apps.googleusercontent.com",
          callback: window.handleGoogleCredentialResponse,
          auto_prompt: false
        });
        window.__inclusiveHubGoogleIdentityInitialized = true;
      }

      const loginBtn = document.getElementById('drawer-google-btn-login');
      if (loginBtn && !loginBtn.hasChildNodes()) {
        const buttonWidth = window.innerWidth <= 768 ? Math.min(320, Math.max(200, loginBtn.clientWidth || document.getElementById('drawer-view-auth')?.clientWidth || window.innerWidth - 58)) : 320;
        loginBtn.dataset.googleWidth = String(buttonWidth);
        google.accounts.id.renderButton(loginBtn, {
          locale: document.documentElement.lang === 'en' ? 'en' : 'ka',
          type: "standard",
          shape: "rectangular",
          theme: "outline",
          text: "continue_with",
          size: "large",
          logo_alignment: "left",
          width: buttonWidth
        });
      }

      const regBtn = document.getElementById('drawer-google-btn-reg');
      if (regBtn && !regBtn.hasChildNodes()) {
        const buttonWidth = window.innerWidth <= 768 ? Math.min(320, Math.max(200, regBtn.clientWidth || document.getElementById('drawer-view-auth')?.clientWidth || window.innerWidth - 58)) : 320;
        regBtn.dataset.googleWidth = String(buttonWidth);
        google.accounts.id.renderButton(regBtn, {
          locale: document.documentElement.lang === 'en' ? 'en' : 'ka',
          type: "standard",
          shape: "rectangular",
          theme: "outline",
          text: "signup_with",
          size: "large",
          logo_alignment: "left",
          width: buttonWidth
        });
      }
    } catch (err) {
      console.warn("Google identity renderButton error:", err);
    }
  }
}
window.renderGoogleIdentityButtons = renderGoogleIdentityButtons;

// Prepare the mobile sign-in buttons before the user opens the form.
window.addEventListener('DOMContentLoaded', () => {
  if (window.innerWidth <= 768) renderGoogleIdentityButtons();
});

/* Desktop account navigation: reuse the existing missions panel without duplicate IDs. */
function syncDesktopMissionPanel() {
  const panel = document.getElementById('drawer-cabinet-missions-panel');
  if (!panel) return;
  let marker = document.getElementById('desktop-missions-home');
  if (!marker) { marker = document.createElement('span'); marker.id = 'desktop-missions-home'; marker.hidden = true; panel.before(marker); }
  let view = document.getElementById('drawer-view-my-missions');
  if (innerWidth > 768) {
    if (!view) { view = document.createElement('div'); view.id = 'drawer-view-my-missions'; view.className = 'drawer-view'; view.innerHTML = '<div class="drawer-view-scroll"></div>'; document.getElementById('drawer-view-cabinet').after(view); }
    view.querySelector('.drawer-view-scroll').append(panel);
  } else if (panel.parentElement !== marker.parentElement) {
    marker.after(panel); panel.style.display = 'block';
    if (typeof currentDrawerView !== 'undefined' && currentDrawerView === 'my-missions') switchDrawerView('cabinet', {source:'resize'});
  }
  const back = document.querySelector('.drawer-cabinet-profile-back-bar button');
  if (back) { const text = back.querySelector('span:last-child'); if (text) text.textContent = innerWidth > 768 ? (currentLanguage === 'en' ? 'Back to profile' : 'უკან პროფილზე') : (currentLanguage === 'en' ? 'Back to Missions' : 'უკან მისიებზე'); }
}
window.syncDesktopMissionPanel = syncDesktopMissionPanel;
function closeRailAccountMenu(restoreFocus = false) {
  const menu = document.getElementById('rail-account-menu');
  if (menu) menu.hidden = true;
  const trigger = document.querySelector('#rail-auth-profile-area .apple-rail-user-card');
  trigger?.setAttribute('aria-expanded', 'false');
  if (restoreFocus) trigger?.focus();
}
window.closeRailAccountMenu = closeRailAccountMenu;
function toggleRailAccountMenu(event) {
  if (innerWidth <= 768) { switchDrawerView('cabinet'); return; }
  if (typeof currentUser === 'undefined' || !currentUser?.id) return;
  event?.stopPropagation();
  let menu = document.getElementById('rail-account-menu');
  if (menu && !menu.hidden) { closeRailAccountMenu(); return; }
  window.closeNotificationCenter?.();
  window.closeChatListModal?.();
  window.closeChatModal?.();
  if (!menu) { menu = document.createElement('div'); menu.id = 'rail-account-menu'; menu.setAttribute('role','menu'); document.body.append(menu); }
  const en = currentLanguage === 'en';
  menu.setAttribute('aria-label', en ? 'Account menu' : 'პროფილის მენიუ');
  const items = [
    ['cabinet', en ? 'Profile' : 'პროფილი', '<circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'],
    ['my-missions', en ? 'My missions' : 'ჩემი მისიები', '<path d="M9 3H5v18h14V3h-4M9 2h6v4H9V2m-1 9 2 2 5-5M8 17h8"/>'],
    ['saved', en ? 'Favorites' : 'ფავორიტები', '<path d="M6 3h12v18l-6-4-6 4V3z"/>'],
    ['logout', en ? 'Log out' : 'გასვლა', '<path d="M9 4H4v16h5m5-13 5 5-5 5M8 12h11"/>']
  ];
  if(document.body.classList.contains('desktop-command-shell')){
    const index=items.findIndex(item=>item[0]==='my-missions');if(index>=0)items.splice(index,1);
    if(currentUser.role==='volunteer')items.splice(1,0,['training',en?'Learning module':'სასწავლო მოდული','<path d="m2 8 10-5 10 5-10 5L2 8Zm4 3v6c4 3 8 3 12 0v-6M22 8v8"/>']);
  }
  menu.replaceChildren();
  items.forEach(([view,label,path]) => {
    const button = document.createElement('button'); button.type = 'button'; button.setAttribute('role','menuitem');
    button.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg><span>'+label+'</span>';
    button.dataset.accountView = view;
    button.onclick = () => { closeRailAccountMenu(); if (view === 'logout') logoutUser(); else if(view === 'training')window.openVolunteerTraining?.(); else switchDrawerView(view, {source:'account-menu'}); };
    menu.append(button);
  });
  const trigger = document.querySelector('#rail-auth-profile-area .apple-rail-user-card'),rect = trigger.getBoundingClientRect();
  menu.hidden = false; trigger.setAttribute('aria-expanded','true');
  const left = Math.min(rect.right + 10, innerWidth - menu.offsetWidth - 16);
  const top = Math.max(16, Math.min(rect.top, innerHeight - menu.offsetHeight - 16));
  menu.style.left = left+'px'; menu.style.top = top+'px'; menu.style.setProperty('--account-arrow-y', Math.max(18, Math.min(rect.top+rect.height/2-top, menu.offsetHeight-18))+'px');
  menu.firstElementChild.focus();
}
window.toggleRailAccountMenu = toggleRailAccountMenu;
document.addEventListener('click', event => { if (!event.target.closest('#rail-account-menu,#rail-auth-profile-area')) closeRailAccountMenu(); });
document.addEventListener('keydown', event => {
  const menu = document.getElementById('rail-account-menu'); if (!menu || menu.hidden) return;
  if (event.key === 'Escape') { event.preventDefault(); closeRailAccountMenu(true); }
  if (['ArrowDown','ArrowUp','Home','End'].includes(event.key)) {
    event.preventDefault(); const items = [...menu.querySelectorAll('button')],index = items.indexOf(document.activeElement);
    items[event.key === 'Home' ? 0 : event.key === 'End' ? items.length-1 : (index+(event.key === 'ArrowDown' ? 1 : -1)+items.length)%items.length].focus();
  }
});
addEventListener('resize', () => { closeRailAccountMenu(); syncDesktopMissionPanel(); });
addEventListener('DOMContentLoaded', syncDesktopMissionPanel);
