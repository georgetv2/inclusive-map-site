// Global Password Visibility Toggle
window.togglePasswordVisibility = function(inputId, btnEl) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const isPass = (input.type === 'password');
  input.type = isPass ? 'text' : 'password';
  const icon = btnEl ? btnEl.querySelector('.material-symbols-rounded') : null;
  if (icon) {
    icon.textContent = isPass ? 'visibility_off' : 'visibility';
  }
};

window.selectDrawerAuthRole = function(role, tileEl) {
  const container = document.getElementById('drawer-reg-role-selector');
  if (container) {
    container.querySelectorAll('.apple-role-tile').forEach(t => t.classList.remove('active'));
  }
  if (tileEl) tileEl.classList.add('active');
  const roleInput = document.getElementById('drawer-reg-role');
  if (roleInput) roleInput.value = role;
  window.selectedDrawerRegRole = role;
};

window.selectModalAuthRole = function(role, tileEl) {
  const container = document.getElementById('modal-reg-role-selector');
  if (container) {
    container.querySelectorAll('.apple-role-tile').forEach(t => t.classList.remove('active'));
  }
  if (tileEl) tileEl.classList.add('active');
  const roleInput = document.getElementById('reg-role');
  if (roleInput) roleInput.value = role;
  window.selectedModalRegRole = role;
};


// ==========================================
// LIVE REAL-TIME NOTIFICATIONS SYSTEM
// ==========================================
function playNotificationSound() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    
    // Pleasant two-tone chime (587.33Hz D5 -> 880Hz A5)
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
    
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.38);
    
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.38);
  } catch (e) {}
}

function showLiveNotificationToast(title, body, actionLabel = null, onAction = null) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  
  playNotificationSound();
  
  const toast = document.createElement('div');
  toast.className = 'live-notification-toast';
  toast.style.cssText = `
    background: var(--card-bg, #ffffff);
    color: var(--heading, #0f172a);
    border: 1px solid var(--border, #e2e8f0);
    border-radius: 18px;
    padding: 14px 18px;
    box-shadow: 0 12px 35px rgba(0,0,0,0.15);
    display: flex;
    flex-direction: column;
    gap: 8px;
    pointer-events: auto;
    font-family: var(--font-firago, sans-serif);
    animation: slideInToast 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    transition: opacity 0.3s, transform 0.3s;
    min-width: 280px;
  `;
  
  toast.innerHTML = `
    <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;">
      <div style="display: flex; align-items: center; gap: 8px;">
        <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; vertical-align: middle;">notifications</span>
        <strong style="font-size: 0.92rem; color: var(--primary, #0284c7); font-weight: 600;">${title}</strong>
      </div>
      <button onclick="this.closest('.live-notification-toast').remove()" style="background: none; border: none; font-size: 1.2rem; cursor: pointer; color: var(--text-light, #94a3b8); line-height: 1;">&times;</button>
    </div>
    <p style="margin: 0; font-size: 0.84rem; color: var(--text, #334155); line-height: 1.4;">${body}</p>
    ${actionLabel ? `
      <div style="margin-top: 4px; display: flex; justify-content: flex-end;">
        <button class="toast-action-btn" style="background: var(--primary, #0284c7); color: white; border: none; padding: 6px 14px; border-radius: 10px; font-size: 0.8rem; font-weight: 600; cursor: pointer;">${actionLabel}</button>
      </div>
    ` : ''}
  `;
  
  if (actionLabel && onAction) {
    const btn = toast.querySelector('.toast-action-btn');
    if (btn) {
      btn.addEventListener('click', () => {
        onAction();
        toast.remove();
      });
    }
  }
  
  container.appendChild(toast);
  
  setTimeout(() => {
    if (toast.parentNode) {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-10px)';
      setTimeout(() => toast.remove(), 300);
    }
  }, 7000);
  
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, { body: body, icon: '/favicon.ico' });
    } catch (e) {}
  }
}


let cabinetModalsLoadingPromise = null;
async function ensureCabinetChatModals() {
  if (document.getElementById('cabinet-modal')) {
    return Promise.resolve();
  }
  if (cabinetModalsLoadingPromise) return cabinetModalsLoadingPromise;
  
  cabinetModalsLoadingPromise = fetch('modals_auth_cabinet.php')
    .then(res => {
      if (!res.ok) throw new Error(`Cabinet modals failed: ${res.status}`);
      return res.text();
    })
    .then(html => {
      if (document.getElementById('cabinet-modal')) {
        cabinetModalsLoadingPromise = null;
        return;
      }
      const container = document.createElement('div');
      container.innerHTML = html;
      while (container.firstChild) {
        const child = container.firstChild;
        if (child.nodeType === 1 && child.id && document.getElementById(child.id)) {
          child.remove();
        } else {
          document.body.appendChild(child);
        }
      }
      if (typeof window.syncMobileMissionsLayout === 'function') window.syncMobileMissionsLayout();
      cabinetModalsLoadingPromise = null;
    })
    .catch(err => {
      console.error('Failed to load cabinet modals:', err);
      cabinetModalsLoadingPromise = null;
    });
  return cabinetModalsLoadingPromise;
}

// ==========================================
// AUTH & CABINET SYSTEM HANDLERS
// ==========================================
let currentUser = null;
try {
  const cachedUser = localStorage.getItem('inclusivehub_user');
  if (cachedUser) {
    currentUser = JSON.parse(cachedUser);
  }
} catch (e) {
  console.error("Failed to parse cached user:", e);
}
let authActiveTab = 'login';

let seenOfferedRequestIds = [];
try {
  const cached = localStorage.getItem('seen_offered_requests');
  if (cached) seenOfferedRequestIds = JSON.parse(cached);
} catch (e) {}

let seenAcceptedRequestIds = [];
try {
  const cached = localStorage.getItem('seen_accepted_requests');
  if (cached) seenAcceptedRequestIds = JSON.parse(cached);
} catch (e) {}

function markRequestsAsSeen(requests) {
  if (!currentUser) return;
  if (currentUser.role === 'requester') {
    const myOfferedIds = requests.filter(r => r.requester_id === currentUser.id && r.status === 'offered').map(r => r.id);
    myOfferedIds.forEach(id => {
      if (!seenOfferedRequestIds.includes(id)) {
        seenOfferedRequestIds.push(id);
      }
    });
    localStorage.setItem('seen_offered_requests', JSON.stringify(seenOfferedRequestIds));
  } else if (currentUser.role === 'volunteer') {
    const myAcceptedIds = requests.filter(r => r.volunteer_id === currentUser.id && r.status === 'accepted').map(r => r.id);
    myAcceptedIds.forEach(id => {
      if (!seenAcceptedRequestIds.includes(id)) {
        seenAcceptedRequestIds.push(id);
      }
    });
    localStorage.setItem('seen_accepted_requests', JSON.stringify(seenAcceptedRequestIds));
  }
  updateCabinetBadge(false);
}

function getAuthEndpoint(action) {
  const path = window.location.pathname;
  if (/^\/(?:en\/)?(?:u|v|projects)(?:\/|$)/.test(path)) {
    return '/auth.php?action=' + action;
  }
  let base = path.endsWith('/') ? path : path.replace(/\/[^\/]*$/, '/');
  return base + 'auth.php?action=' + action;
}

async function checkAuthStatus() {
  try {
    const res = await fetch(getAuthEndpoint('status'));
    const data = await res.json();
    if (data.logged_in) {
      currentUser = data.user;
      localStorage.setItem('inclusivehub_user', JSON.stringify(currentUser));
      updateAuthProfileUI();
      startNotificationPolling();
      if (typeof syncGuestSavedPlacesOnLogin === 'function') {
        syncGuestSavedPlacesOnLogin();
      }
      if (currentUser.role === 'volunteer') {
        toggleVolunteerMode(true);
      } else {
        toggleVolunteerMode(false);
      }
      if (typeof checkProfileCompletionHint === 'function') {
        checkProfileCompletionHint();
      }
    } else {
      currentUser = null;
      localStorage.removeItem('inclusivehub_user');
      updateAuthProfileUI();
      toggleVolunteerMode(false);
    }
    if (typeof checkUrlProfileRoute === 'function') {
      checkUrlProfileRoute();
    }
  } catch (err) {
    console.error("Auth status check failed:", err);
  }
}

function updateAuthProfileUI() {
  if (typeof window.syncMobileMenuAuth === 'function') window.syncMobileMenuAuth();
  if (typeof updatePublicProfileLanguage === 'function') updatePublicProfileLanguage();
  if (typeof updatePublicPersonFriendNotice === 'function') updatePublicPersonFriendNotice();
  const area = document.getElementById('auth-profile-area');
  const dockArea = document.getElementById('dock-auth-profile-area');
  const mobileArea = document.getElementById('mobile-auth-profile-area');
  const mobileChatBtn = document.getElementById('mobile-chat-btn');
  
  if (area) {
    if (currentUser) {
      area.innerHTML = `
        <div style="display: flex; gap: 6px; align-items: center; box-sizing: border-box;">
          <button onclick="openChatListModal()" class="btn-back" style="cursor: pointer; height: 38px; font-family: var(--font-firago); font-weight: 500; display: inline-flex; align-items: center; gap: 6px; position: relative; color: var(--primary); border-color: rgba(0, 172, 236, 0.2);" title="${currentLanguage === 'ge' ? 'ჩატი' : 'Chat'}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
            <span class="btn-auth-text" style="color: var(--primary);">${currentLanguage === 'ge' ? 'ჩატი' : 'Chat'}</span>
            <span class="apple-rail-badge" id="chat-dot-desktop" style="display: none;">0</span>
          </button>
          <button onclick="openCabinetModal()" class="btn-back" style="cursor: pointer; height: 38px; font-family: var(--font-firago); font-weight: 600; display: inline-flex; align-items: center; gap: 8px; position: relative; padding: 0 14px; border-radius: 20px; background: rgba(0, 172, 236, 0.08); border: 1.5px solid var(--primary); color: var(--primary);">
            <img src="${currentUser.avatar || 'https://www.w3schools.com/howto/img_avatar.png'}" style="width: 20px; height: 20px; border-radius: 50%; object-fit: cover; border: 1.5px solid var(--primary); flex-shrink: 0;">
            <span class="btn-auth-text">${currentLanguage === 'ge' ? 'კაბინეტი' : 'Profile'}</span>
            <span class="notification-dot" id="cabinet-dot-desktop" style="top: -2px; right: -2px;"></span>
          </button>
          <button onclick="logoutUser()" class="btn-back" style="cursor: pointer; padding: 0; width: 38px; height: 38px; display: inline-flex; align-items: center; justify-content: center; color: #ef4444; border-color: rgba(239, 68, 68, 0.2); flex-shrink: 0;" title="${currentLanguage === 'ge' ? 'გასვლა' : 'Logout'}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
          </button>
        </div>
      `;
    } else {
      area.innerHTML = `
        <button class="btn-back" id="btn-auth-trigger" onclick="openAuthModal()" style="cursor: pointer; height: 38px; font-family: var(--font-firago); font-weight: 600; display: inline-flex; align-items: center; gap: 6px; border-radius: 20px; padding: 0 14px; background: var(--primary); border: 1.5px solid var(--primary); color: white;">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><polyline points="10 17 15 12 10 7"></polyline><line x1="15" y1="12" x2="3" y2="12"></line></svg>
          <span class="btn-auth-text">${currentLanguage === 'ge' ? 'შესვლა' : 'Login'}</span>
        </button>
      `;
    }
  }

  if (dockArea) {
    if (currentUser) {
      dockArea.innerHTML = `
        <div style="display: flex; gap: 8px; align-items: center; box-sizing: border-box;">
          <button onclick="openChatListModal()" class="dock-btn-secondary" title="${currentLanguage === 'ge' ? 'ჩატი' : 'Chat'}" style="padding: 6px 10px; border-radius: 9999px; display: flex; align-items: center; justify-content: center;">
            <img src="/assets/fci/voice_presentation.svg" style="width: 32px; height: 32px; display: block;" alt="Chat">
            <span class="apple-rail-badge" id="dock-chat-dot" style="display: none; top: -2px; right: -2px;">0</span>
          </button>
          <button onclick="openCabinetModal()" class="dock-btn-secondary" title="${currentLanguage === 'ge' ? 'კაბინეტი' : 'Profile'}" style="padding: 3px; border-radius: 9999px; display: flex; align-items: center; justify-content: center;">
            <img src="${currentUser.avatar || 'https://www.w3schools.com/howto/img_avatar.png'}" class="dock-avatar" referrerpolicy="no-referrer" onerror="this.onerror=null; this.src='/hub_logo.png';" style="width: 38px; height: 38px; border-radius: 50%; object-fit: cover; border: 2px solid var(--primary, #0284c7); box-shadow: 0 2px 8px rgba(2, 132, 199, 0.25);">
            <span class="notification-dot" id="dock-cabinet-dot" style="top: -2px; right: -2px;"></span>
          </button>
          <button onclick="logoutUser()" class="dock-btn-logout" title="${currentLanguage === 'ge' ? 'გასვლა' : 'Logout'}" style="padding: 6px; display: flex; align-items: center; justify-content: center;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
          </button>
        </div>
      `;
    } else {
      dockArea.innerHTML = `
        <button onclick="openAuthModal()" class="dock-btn-secondary" id="dock-btn-login" title="${typeof currentLanguage !== 'undefined' && currentLanguage === 'ge' ? 'შესვლა' : 'Login'}" style="padding: 4px 8px; border-radius: 9999px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 32px; pointer-events: none;">login</span>
        </button>
      `;
    }
  }

  if (mobileArea) {
    const mobileSavedBtn = document.getElementById('mobile-saved-btn');
    if (currentUser) {
      ensureCabinetChatModals();
      mobileArea.innerHTML = `
        <div class="mobile-nav-icon" style="position: relative; display: flex; align-items: center; justify-content: center; height: 24px;">
          <svg class="imv-dock-icon-static imv-hugeicon" data-icon="user-round" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" > <path data-motion="path" d="M19 20.5C19 16.634 15.866 13.5 12 13.5C8.13401 13.5 5 16.634 5 20.5" stroke-linecap="round" stroke-linejoin="round" /> <path data-motion="circle" d="M17 8.5C17 5.73858 14.7614 3.5 12 3.5C9.23858 3.5 7 5.73858 7 8.5C7 11.2614 9.23858 13.5 12 13.5C14.7614 13.5 17 11.2614 17 8.5Z" stroke-linecap="round" stroke-linejoin="round" /> </svg>
          <span class="notification-dot" id="cabinet-dot-mobile" style="top: -3px; right: -3px;"></span>
        </div>
        <span class="mobile-nav-label">${currentLanguage === 'ge' ? (currentUser.role === 'volunteer' ? 'პროფილი' : 'კაბინეტი') : 'Profile'}</span>
      `;
      mobileArea.setAttribute('onclick', 'openCabinetModal()');
      if (mobileChatBtn) mobileChatBtn.style.display = 'flex';
      if (mobileSavedBtn) mobileSavedBtn.style.display = 'none';
    } else {
      mobileArea.innerHTML = `
        <div class="mobile-nav-icon" style="display: flex; align-items: center; justify-content: center; height: 24px; color: var(--primary);">
          <svg class="imv-dock-icon-static imv-hugeicon" data-icon="user-round" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" > <path data-motion="path" d="M19 20.5C19 16.634 15.866 13.5 12 13.5C8.13401 13.5 5 16.634 5 20.5" stroke-linecap="round" stroke-linejoin="round" /> <path data-motion="circle" d="M17 8.5C17 5.73858 14.7614 3.5 12 3.5C9.23858 3.5 7 5.73858 7 8.5C7 11.2614 9.23858 13.5 12 13.5C14.7614 13.5 17 11.2614 17 8.5Z" stroke-linecap="round" stroke-linejoin="round" /> </svg>
        </div>
        <span class="mobile-nav-label">${currentLanguage === 'ge' ? 'შესვლა' : 'Login'}</span>
      `;
      mobileArea.setAttribute('onclick', 'openAuthModal()');
      if (mobileChatBtn) mobileChatBtn.style.display = 'none';
      if (mobileSavedBtn) mobileSavedBtn.style.display = 'flex';
    }
  }

  if (typeof updateRailProfileUI === 'function') {
    updateRailProfileUI();
  }
  if (typeof window.syncMobileMissionsLayout === 'function') window.syncMobileMissionsLayout();
  window.refreshVolunteerTraining?.();
}

function updateAuthModalLanguage(lang) {
  const isEn = lang === 'en';
  
  const modalTitle = document.getElementById('txt-auth-title');
  if (modalTitle) {
    const isLogin = (typeof authActiveTab !== 'undefined' ? authActiveTab : 'login') === 'login';
    modalTitle.textContent = isEn ? (isLogin ? 'Login' : 'Registration') : (isLogin ? 'ავტორიზაცია' : 'რეგისტრაცია');
  }

  const txtOr = document.getElementById('txt-auth-or');
  if (txtOr) txtOr.textContent = isEn ? 'OR' : 'ან';

  const tabLogin = document.getElementById('tab-auth-login');
  if (tabLogin) tabLogin.textContent = isEn ? 'Login' : 'შესვლა';

  const tabRegister = document.getElementById('tab-auth-register');
  if (tabRegister) tabRegister.textContent = isEn ? 'Register' : 'რეგისტრაცია';

  const lblLoginUser = document.getElementById('lbl-login-username');
  if (lblLoginUser) lblLoginUser.textContent = isEn ? 'Email' : 'ელფოსტა';

  const loginUser = document.getElementById('login-username');
  if (loginUser) loginUser.placeholder = isEn ? 'Email' : 'ელფოსტა';

  const lblLoginPass = document.getElementById('lbl-login-password');
  if (lblLoginPass) lblLoginPass.textContent = isEn ? 'Password' : 'პაროლი';

  const loginPass = document.getElementById('login-password');
  if (loginPass) loginPass.placeholder = isEn ? 'Password' : 'პაროლი';

  const lblRemember = document.getElementById('lbl-login-remember-me');
  if (lblRemember) lblRemember.textContent = isEn ? 'Remember me' : 'დამახსოვრება';

  const btnLogin = document.getElementById('btn-login-submit');
  if (btnLogin) btnLogin.textContent = isEn ? 'Log In' : 'შესვლა';

  const lblRegFullname = document.getElementById('lbl-reg-fullname');
  if (lblRegFullname) lblRegFullname.textContent = isEn ? 'Full Name' : 'სრული სახელი';

  const regFullname = document.getElementById('reg-fullname');
  if (regFullname) regFullname.placeholder = isEn ? 'Full Name' : 'სახელი და გვარი';

  const lblRegPhone = document.getElementById('lbl-reg-phone');
  if (lblRegPhone) lblRegPhone.textContent = isEn ? 'Phone Number' : 'ტელეფონის ნომერი';

  const regPhone = document.getElementById('reg-phone');
  if (regPhone) regPhone.placeholder = isEn ? 'Phone Number (Optional)' : 'ტელეფონის ნომერი (არასავალდებულო)';

  const lblRegEmail = document.getElementById('lbl-reg-email');
  if (lblRegEmail) lblRegEmail.textContent = isEn ? 'Email' : 'ელფოსტა';

  const regEmail = document.getElementById('reg-email');
  if (regEmail) regEmail.placeholder = isEn ? 'Email Address' : 'ელფოსტა';

  const lblRegAge = document.getElementById('lbl-reg-age');
  if (lblRegAge) lblRegAge.textContent = isEn ? 'Age' : 'ასაკი';

  const regAge = document.getElementById('reg-age');
  if (regAge) regAge.placeholder = ' ';

  const lblRegUser = document.getElementById('lbl-reg-username');
  if (lblRegUser) lblRegUser.textContent = isEn ? 'Username' : 'მომხმარებლის სახელი';

  const lblRegPass = document.getElementById('lbl-reg-password');
  if (lblRegPass) lblRegPass.textContent = isEn ? 'Password' : 'პაროლი';

  const lblRegRole = document.getElementById('lbl-reg-role');
  if (lblRegRole) lblRegRole.textContent = isEn ? 'Registration Type' : 'რეგისტრაციის ტიპი';

  const regRoleSelect = document.getElementById('reg-role');
  if (regRoleSelect && regRoleSelect.options.length >= 2) {
    regRoleSelect.options[0].textContent = isEn ? 'Request assistance (PWD user)' : 'მსურს დახმარების მოთხოვნა (შშმ პირი)';
    regRoleSelect.options[1].textContent = isEn ? 'Volunteer' : 'ვარ მოხალისე';
  }

  const lblTerms = document.getElementById('lbl-reg-agree-terms');
  if (lblTerms) {
    lblTerms.innerHTML = isEn 
      ? 'I agree to the <a href="#" onclick="openTermsModal(event)" style="color: var(--primary); font-weight: 700; text-decoration: underline;">Terms and Conditions</a>'
      : 'ვეთანხმები <a href="#" onclick="openTermsModal(event)" style="color: var(--primary); font-weight: 700; text-decoration: underline;">წესებს და პირობებს</a>';
  }

  const btnRegister = document.getElementById('btn-register-submit');
  if (btnRegister) btnRegister.textContent = isEn ? 'Register' : 'რეგისტრაცია';

  // Right Column Info translations
  const rightTitle = document.getElementById('txt-auth-right-title');
  if (rightTitle) rightTitle.textContent = isEn ? 'Who can register?' : 'ვის შეუძლია რეგისტრაცია?';

  const rightSubtitle = document.getElementById('txt-auth-right-subtitle');
  if (rightSubtitle) rightSubtitle.textContent = isEn ? 'Registration is open for everyone' : 'პლატფორმაზე რეგისტრაცია ღიაა ყველასთვის';

  const role1Title = document.getElementById('txt-auth-role1-title');
  if (role1Title) role1Title.textContent = isEn ? 'For Persons with Disabilities' : 'შშმ პირებისთვის';

  const role1Desc = document.getElementById('txt-auth-role1-desc');
  if (role1Desc) {
    role1Desc.innerHTML = isEn 
      ? '• Find accessible venues tailored to your needs.<br>• Request a personal volunteer guide for mobility.<br>• Leave reviews and share your experience.'
      : '• იპოვეთ თქვენზე მორგებული ადაპტირებული ობიექტები.<br>• მოითხოვეთ პირადი მოხალისე მეგზური გადაადგილებისთვის.<br>• დატოვეთ შეფასებები და გაუზიარეთ გამოცდილება.';
  }

  const role2Title = document.getElementById('txt-auth-role2-title');
  if (role2Title) role2Title.textContent = isEn ? 'For Volunteers' : 'მოხალისეებისთვის';

  const role2Desc = document.getElementById('txt-auth-role2-desc');
  if (role2Desc) {
    role2Desc.innerHTML = isEn
      ? '• Provide real assistance to PWDs in the city.<br>• Gain volunteer status and an active badge.<br>• Contribute to creating an inclusive environment.'
      : '• გაუწიეთ რეალური დახმარება შშმ პირებს ქალაქში.<br>• მიიღეთ მოხალისის სტატუსი და აქტიური ნიშნული.<br>• შეიტანეთ წვლილი თანაბარი გარემოს შექმნაში.';
  }

  const summaryTitle = document.getElementById('txt-auth-summary-title');
  if (summaryTitle) summaryTitle.textContent = isEn ? 'Why Register?' : 'რატომ უნდა დარეგისტრირდეთ?';

  const summaryDesc = document.getElementById('txt-auth-summary-desc');
  if (summaryDesc) {
    summaryDesc.textContent = isEn
      ? 'Registration gives you full access to online chat, AI assistant, adding places, and volunteer requests.'
      : 'რეგისტრაცია გაძლევთ წვდომას ონლაინ ჩატზე, AI ასისტენტზე, ობიექტების დამატებაზე და მოხალისეთა სისტემაზე.';
  }

  const footerWm = document.getElementById('txt-auth-footer-watermark');
  if (footerWm) {
    footerWm.textContent = isEn
      ? 'InclusiveHub — Built for equal opportunities'
      : 'InclusiveHub — შექმნილია თანაბარი შესაძლებლობებისთვის';
  }

  // Drawer Auth elements localization
  const drTabLogin = document.getElementById('drawer-tab-login');
  if (drTabLogin) drTabLogin.textContent = isEn ? 'Sign In' : 'შესვლა';
  const drTabReg = document.getElementById('drawer-tab-reg');
  if (drTabReg) drTabReg.textContent = isEn ? 'Register' : 'რეგისტრაცია';
}
window.updateAuthModalLanguage = updateAuthModalLanguage;

function openAuthModal() {
  if (window.innerWidth <= 768 && typeof toggleMobileView === 'function') {
    toggleMobileView(true);
    document.getElementById('sidebar')?.classList.add('maps-hidden');
  }
  const modal = document.getElementById('auth-modal');
  if (modal) {
    modal.classList.remove('active');
    modal.style.display = 'none';
  }
  if (typeof switchDrawerView === 'function') {
    switchDrawerView('auth');
    const col = document.querySelector('.desktop-left-column');
    if (col) col.classList.remove('drawer-closed');
    return;
  }
}

function closeAuthModal() {
  if (window.innerWidth <= 768) {
    if (typeof toggleMobileView === 'function') toggleMobileView(true);
    document.getElementById('sidebar')?.classList.add('maps-hidden');
  }
  const modal = document.getElementById('auth-modal');
  if (modal) {
    modal.classList.remove('active');
    modal.style.display = 'none';
  }
  clearModalError('auth-modal');
  const formLogin = document.getElementById('form-auth-login');
  if (formLogin) formLogin.reset();
  const formRegister = document.getElementById('form-auth-register');
  if (formRegister) formRegister.reset();
}

function switchAuthTab(tab) {
  authActiveTab = tab;
  clearModalError('auth-modal');
  const tabLogin = document.getElementById('tab-auth-login');
  const tabRegister = document.getElementById('tab-auth-register');
  const formLogin = document.getElementById('form-auth-login');
  const formRegister = document.getElementById('form-auth-register');
  const modalTitle = document.getElementById('txt-auth-title');

  const isLogin = (tab === 'login');

  if (tabLogin) {
    tabLogin.className = isLogin ? 'auth-tab-btn active' : 'auth-tab-btn';
    tabLogin.style.background = isLogin ? '#ffffff' : 'transparent';
    tabLogin.style.color = isLogin ? '#0284c7' : '#64748b';
    tabLogin.style.boxShadow = isLogin ? '0 2px 6px rgba(0,0,0,0.08)' : 'none';
  }

  if (tabRegister) {
    tabRegister.className = isLogin ? 'auth-tab-btn' : 'auth-tab-btn active';
    tabRegister.style.background = isLogin ? 'transparent' : '#ffffff';
    tabRegister.style.color = isLogin ? '#64748b' : '#0284c7';
    tabRegister.style.boxShadow = isLogin ? 'none' : '0 2px 6px rgba(0,0,0,0.08)';
  }

  if (modalTitle) {
    modalTitle.textContent = (currentLanguage === 'ge') ? (isLogin ? 'ავტორიზაცია' : 'რეგისტრაცია') : (isLogin ? 'Login' : 'Registration');
  }

  if (formLogin) formLogin.style.display = isLogin ? 'block' : 'none';
  if (formRegister) formRegister.style.display = isLogin ? 'none' : 'block';
}

window.openAuthModal = openAuthModal;
window.closeAuthModal = closeAuthModal;
window.switchAuthTab = switchAuthTab;

let pendingGooglePayload = null;
let pendingFacebookRegistration = false;

async function handleGoogleCredentialResponse(response) {
  if (!response || !response.credential) return;
  
  try {
    const res = await fetch(getAuthEndpoint('google_login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_token: response.credential })
    });
    const data = await res.json();
    
    if (data.success) {
      if (data.require_role) {
        pendingFacebookRegistration = false;
        pendingGooglePayload = data.google_payload;
        closeAuthModal();
        openGoogleRoleModal();
      } else if (data.user) {
        currentUser = data.user;
        localStorage.setItem('inclusivehub_user', JSON.stringify(currentUser));
        updateAuthProfileUI();
        closeAuthModal();
        startNotificationPolling();
        if (currentUser.role === 'volunteer') {
          toggleVolunteerMode(true);
        } else {
          if (isVolunteerMode) toggleVolunteerMode(false);
        }
        if (typeof switchDrawerView === 'function' && window.innerWidth > 768) {
          switchDrawerView('cabinet');
        }
      }
    } else {
      showModalError('auth-modal', data.error || (currentLanguage === 'ge' ? 'Google ავტორიზაცია ვერ მოხერხდა' : 'Google login failed'));
    }
  } catch (err) {
    console.error("Google Auth failed:", err);
    showModalError('auth-modal', currentLanguage === 'ge' ? 'Google ავტორიზაცია ვერ მოხერხდა' : 'Google login failed');
  }
}

function openGoogleRoleModal() {
  if (typeof closeAuthModal === 'function') closeAuthModal();
  const modal = document.getElementById('google-role-modal');
  if (modal) {
    modal.classList.add('active');
    modal.style.display = 'flex';
    modal.style.zIndex = '300000';
  }
}

function selectGoogleRole(role) {
  const hiddenInput = document.getElementById('google-reg-role');
  if (hiddenInput) hiddenInput.value = role;

  const reqCard = document.getElementById('card-role-requester');
  const volCard = document.getElementById('card-role-volunteer');
  const reqCheck = document.getElementById('check-role-requester');
  const volCheck = document.getElementById('check-role-volunteer');

  if (role === 'volunteer') {
    if (volCard) {
      volCard.style.borderColor = '#22c55e';
      volCard.style.background = 'rgba(34, 197, 94, 0.05)';
    }
    if (reqCard) {
      reqCard.style.borderColor = 'var(--border, #e2e8f0)';
      reqCard.style.background = '#ffffff';
    }
    if (volCheck) volCheck.style.display = 'block';
    if (reqCheck) reqCheck.style.display = 'none';
  } else {
    if (reqCard) {
      reqCard.style.borderColor = 'var(--primary, #0284c7)';
      reqCard.style.background = 'rgba(2, 132, 199, 0.05)';
    }
    if (volCard) {
      volCard.style.borderColor = 'var(--border, #e2e8f0)';
      volCard.style.background = '#ffffff';
    }
    if (reqCheck) reqCheck.style.display = 'block';
    if (volCheck) volCheck.style.display = 'none';
  }
}
window.selectGoogleRole = selectGoogleRole;

function closeGoogleRoleModal() {
  const modal = document.getElementById('google-role-modal');
  if (modal) {
    modal.classList.remove('active');
    modal.style.display = 'none';
  }
  pendingGooglePayload = null;
  pendingFacebookRegistration = false;
}

async function handleGoogleRoleSubmit(e) {
  e.preventDefault();
  if (!pendingGooglePayload) {
    closeGoogleRoleModal();
    return;
  }
  
  const role = document.getElementById('google-reg-role').value;
  const phone = document.getElementById('google-reg-phone').value.trim();
  
  try {
    const res = await fetch(getAuthEndpoint(pendingFacebookRegistration ? 'complete_facebook_register' : 'complete_google_register'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        google_id: pendingGooglePayload.google_id,
        email: pendingGooglePayload.email,
        full_name: pendingGooglePayload.full_name,
        picture: pendingGooglePayload.picture,
        role: role,
        phone: phone
      })
    });
    const data = await res.json();
    if (data.success && data.user) {
      currentUser = data.user;
      localStorage.setItem('inclusivehub_user', JSON.stringify(currentUser));
      updateAuthProfileUI();
      closeGoogleRoleModal();
      startNotificationPolling();
      showToast(currentLanguage === 'ge' ? 'რეგისტრაცია წარმატებით დასრულდა!' : 'Registration complete!', 'success');
      if (currentUser.role === 'volunteer') {
        toggleVolunteerMode(true);
      } else {
        if (isVolunteerMode) toggleVolunteerMode(false);
      }
      if (typeof switchDrawerView === 'function' && window.innerWidth > 768) {
        switchDrawerView('cabinet');
      }
    } else {
      showToast(data.error || 'შეცდომა', 'error');
    }
  } catch (err) {
    console.error("Google reg completion failed:", err);
    showToast('შეცდომა რეგისტრაციისას', 'error');
  }
}

window.addEventListener('DOMContentLoaded', async () => {
  const url=new URL(location.href), result=url.searchParams.get('facebook_auth');if(!result)return;
  url.searchParams.delete('facebook_auth');history.replaceState(history.state,'',url.pathname+url.search+url.hash);
  if(result==='register'){
    try{const response=await fetch(getAuthEndpoint('facebook_registration_status'),{cache:'no-store'}),data=await response.json();if(!data.pending)throw Error('expired');pendingFacebookRegistration=true;pendingGooglePayload={};openGoogleRoleModal();const text=document.querySelector('#google-role-modal .scanner-modal-content > p');if(text)text.textContent=currentLanguage==='ge'?'Facebook-ით რეგისტრაციის დასასრულებლად აირჩიე სტატუსი. ელფოსტის დასადასტურებლად კოდს მიიღებ.':'Choose your role and verify your email to finish Facebook registration.';}catch{showToast(currentLanguage==='ge'?'თავიდან შედი Facebook-ით.':'Sign in with Facebook again.','error');}
  }else if(result==='signed_in'){await checkAuthStatus();}
  else if(result!=='cancelled')showToast(currentLanguage==='ge'?(result==='missing_email'?'Facebook-მა ელფოსტა არ მოგვაწოდა. გადაამოწმე Facebook-ის ელფოსტა და ნებართვა.':'Facebook-ით შესვლა ვერ მოხერხდა. სცადე ხელახლა.'):'Facebook login failed. Check that Facebook can share your email and try again.','error');
});
window.handleGoogleCredentialResponse = handleGoogleCredentialResponse;
window.closeGoogleRoleModal = closeGoogleRoleModal;
window.handleGoogleRoleSubmit = handleGoogleRoleSubmit;

async function handleLoginSubmit(e) {
  e.preventDefault();
  clearModalError('auth-modal');
  const user = document.getElementById('login-username').value.trim();
  const pass = document.getElementById('login-password').value;
  const rememberMe = document.getElementById('login-remember-me')?.checked;
  
  if (rememberMe) {
    localStorage.setItem('inclusivehub_remembered_username', user);
  } else {
    localStorage.removeItem('inclusivehub_remembered_username');
  }
  
  try {
    const res = await fetch(getAuthEndpoint('login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: user, password: pass })
    });
    const data = await res.json();
    if (data.success) {
      currentUser = data.user;
      localStorage.setItem('inclusivehub_user', JSON.stringify(currentUser));
      updateAuthProfileUI();
      closeAuthModal();
      startNotificationPolling();
      if (currentUser.role === 'volunteer') {
        toggleVolunteerMode(true);
      } else {
        if (isVolunteerMode) toggleVolunteerMode(false);
      }
      if (isVolunteerMode) {
        await fetchVolunteerRequests();
        renderVolunteerRequests();
      }
      if (typeof populateDrawerCabinet === 'function') {
        populateDrawerCabinet();
      }
      if (typeof renderCabinet === 'function') {
        renderCabinet();
      }
    } else {
      showModalError('auth-modal', data.error);
    }
  } catch (err) {
    console.error("Login failed:", err);
    showModalError('auth-modal', currentLanguage === 'ge' ? 'ავტორიზაცია ვერ მოხერხდა' : 'Login failed');
  }
}

async function handleRegisterSubmit(e) {
  e.preventDefault();
  clearModalError('auth-modal');
  
  const agreeTerms = document.getElementById('reg-agree-terms');
  if (agreeTerms && !agreeTerms.checked) {
    showModalError('auth-modal', currentLanguage === 'ge' ? 'გთხოვთ დაეთანხმოთ წესებს და პირობებს' : 'Please agree to the Terms and Conditions');
    return;
  }

  const agreeHealth = document.getElementById('reg-agree-health');
  if (agreeHealth && !agreeHealth.checked) {
    showModalError('auth-modal', currentLanguage === 'ge' ? 'გთხოვთ დაადასტუროთ თანხმობა ჯანმრთელობისა და ადაპტაციის მონაცემების დამუშავებაზე' : 'Please agree to the processing of health and accessibility data');
    return;
  }

  const fullName = document.getElementById('reg-fullname')?.value.trim();
  const phone = document.getElementById('reg-phone')?.value.trim() || '599000000';
  const email = document.getElementById('reg-email')?.value.trim();
  const age = document.getElementById('reg-age')?.value.trim() || 25;
  const username = document.getElementById('reg-username')?.value.trim() || (email ? email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') : 'user');
  const password = document.getElementById('reg-password')?.value;
  const passwordConfirm = document.getElementById('reg-password-confirm')?.value;
  const roleSelect = window.selectedModalRegRole || document.getElementById('reg-role')?.value || 'beneficiary';
  const role = (roleSelect === 'volunteer') ? 'volunteer' : 'requester';

  if (passwordConfirm && password !== passwordConfirm) {
    showModalError('auth-modal', currentLanguage === 'ge' ? 'პაროლები არ ემთხვევა ერთმანეთს' : 'Passwords do not match');
    return;
  }
  
  try {
    const res = await fetch(getAuthEndpoint('register'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: fullName,
        phone: phone,
        email: email,
        age: age,
        username: username,
        password: password,
        role: role
      })
    });
    const data = await res.json();
    if (data.success) {
      currentUser = data.user;
      localStorage.setItem('inclusivehub_user', JSON.stringify(currentUser));
      updateAuthProfileUI();
      closeAuthModal();
      startNotificationPolling();
      showToast(currentLanguage === 'ge' ? 'რეგისტრაცია წარმატებით დასრულდა!' : 'Registered successfully!', 'success');
      if (currentUser.role === 'volunteer') {
        toggleVolunteerMode(true);
      } else {
        if (isVolunteerMode) toggleVolunteerMode(false);
      }
      if (isVolunteerMode) {
        await fetchVolunteerRequests();
        renderVolunteerRequests();
      }
    } else {
      showModalError('auth-modal', data.error);
    }
  } catch (err) {
    console.error("Registration failed:", err);
    showModalError('auth-modal', currentLanguage === 'ge' ? 'რეგისტრაცია ვერ მოხერხდა' : 'Registration failed');
  }
}

async function logoutUser() {
  if (typeof closeCabinetModal === 'function') closeCabinetModal();
  if (typeof closeChatModal === 'function') closeChatModal();
  if (typeof closeChatListModal === 'function') closeChatListModal();
  if (typeof switchDrawerView === 'function' && window.innerWidth > 768) {
    switchDrawerView('places');
  }

  try {
    currentUser = null;
    localStorage.removeItem('inclusivehub_user');
    
    // Clear remember_user_id and session cookies in browser JS
    document.cookie = "remember_user_id=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.inclusivehub.ge;";
    document.cookie = "remember_user_id=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    document.cookie = "PHPSESSID=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.inclusivehub.ge;";
    document.cookie = "PHPSESSID=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";

    await fetch(getAuthEndpoint('logout'));
    
    if (notificationPollInterval) {
      clearInterval(notificationPollInterval);
      notificationPollInterval = null;
    }
    updateAuthProfileUI();
    closeCabinetModal();
    if (typeof isVolunteerMode !== 'undefined' && isVolunteerMode) {
      toggleVolunteerMode(false);
    }
  } catch (err) {
    console.error("Logout failed:", err);
  }
}

window.openCabinetModal = async function() {
  await ensureCabinetChatModals();
  if (window.innerWidth <= 768 && typeof window.ensureCabinetStylesLoaded === 'function') {
    await window.ensureCabinetStylesLoaded().catch(() => {});
  }
  if (typeof window.closeMobileMissions === 'function') window.closeMobileMissions();
  if (typeof aiChatOpen !== 'undefined' && aiChatOpen) {
    toggleAiChat();
  }
  if (document.getElementById('auth-modal')?.classList.contains('active') && typeof closeAuthModal === 'function') {
    closeAuthModal();
  }
  const modal = document.getElementById('cabinet-modal');
  if (modal) {
    modal.classList.add('active');
  }
  if (window.innerWidth <= 768 && typeof toggleCabinetMobileOverview === 'function') toggleCabinetMobileOverview('cabinet-mobile-friends');
  if (typeof updateCabinetBadge === 'function') updateCabinetBadge(false);
  renderCabinet();
};

window.closeCabinetModal = function() {
  const modal = document.getElementById('cabinet-modal');
  if (modal) {
    modal.classList.remove('active');
    modal.removeAttribute('inert');
    modal.style.removeProperty('pointer-events');
    const panel = modal.querySelector('.cabinet-modal-panel');
    panel?.style.removeProperty('pointer-events');
  }
};

window.cabinetMainTab = window.cabinetMainTab || 'missions';
window.cabinetRequestsData = null;

window.switchCabinetMainTab = function(tabName) {
  window.cabinetMainTab = tabName;
  const profileSec = document.getElementById('cabinet-section-profile');
  const missionsSec = document.getElementById('cabinet-section-missions');
  const tabProfileBtn = document.getElementById('cabinet-main-tab-profile');
  const tabMissionsBtn = document.getElementById('cabinet-main-tab-missions');

  if (window.innerWidth <= 768 && document.getElementById('mobile-missions-modal')?.contains(missionsSec)) {
    window.cabinetMainTab = 'profile';
    if (profileSec) profileSec.style.display = 'flex';
    if (missionsSec) missionsSec.style.display = 'block';
    return;
  }

  if (tabName === 'profile') {
    if (profileSec) profileSec.style.display = 'flex';
    if (missionsSec) missionsSec.style.display = 'none';
    if (tabProfileBtn) {
      tabProfileBtn.style.background = 'var(--primary)';
      tabProfileBtn.style.color = '#ffffff';
      tabProfileBtn.style.boxShadow = '0 2px 6px rgba(0, 172, 236, 0.25)';
    }
    if (tabMissionsBtn) {
      tabMissionsBtn.style.background = 'transparent';
      tabMissionsBtn.style.color = 'var(--text)';
      tabMissionsBtn.style.boxShadow = 'none';
    }
  } else {
    if (profileSec) profileSec.style.display = 'none';
    if (missionsSec) missionsSec.style.display = 'block';
    if (tabMissionsBtn) {
      tabMissionsBtn.style.background = 'var(--primary)';
      tabMissionsBtn.style.color = '#ffffff';
      tabMissionsBtn.style.boxShadow = '0 2px 6px rgba(0, 172, 236, 0.25)';
    }
    if (tabProfileBtn) {
      tabProfileBtn.style.background = 'transparent';
      tabProfileBtn.style.color = 'var(--text)';
      tabProfileBtn.style.boxShadow = 'none';
    }
  }
};

window.setCabinetFilterCategory = function(cat) {
  window.cabinetFilterCategory = cat;
  renderCabinet();
};

window.setCabinetMissionsSubFilter = function(filter) {
  window.cabinetMissionsSubFilter = filter;
  renderCabinet();
};
