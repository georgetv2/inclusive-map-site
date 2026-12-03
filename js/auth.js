// Global Password Visibility Toggle
window.togglePasswordVisibility = function(inputId, btnEl) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const isPass = (input.type === 'password');
  input.type = isPass ? 'text' : 'password';
  if (btnEl) btnEl.setAttribute('aria-pressed', String(isPass));
  const icon = btnEl ? btnEl.querySelector('.material-symbols-rounded') : null;
  if (icon) {
    icon.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>' + (isPass ? '<path d="M3 3l18 18"/>' : '') + '</svg>';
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
    color: var(--heading, #171717);
    border: 1px solid var(--border, #e7e7e7);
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
        <strong style="font-size: 0.92rem; color: var(--primary, #da500b); font-weight: 600;" data-notification-title></strong>
      </div>
      <button onclick="this.closest('.live-notification-toast').remove()" style="background: none; border: none; font-size: 1.2rem; cursor: pointer; color: var(--text-light, #a2a2a2); line-height: 1;">&times;</button>
    </div>
    <p style="margin: 0; font-size: 0.84rem; color: var(--text, #404040); line-height: 1.4;" data-notification-body></p>
    ${actionLabel ? `
      <div style="margin-top: 4px; display: flex; justify-content: flex-end;">
        <button class="toast-action-btn" style="background: var(--primary, #da500b); color: white; border: none; padding: 6px 14px; border-radius: 10px; font-size: 0.8rem; font-weight: 600; cursor: pointer;"></button>
      </div>
    ` : ''}
  `;
  
  toast.querySelector('[data-notification-title]').textContent = title;
  toast.querySelector('[data-notification-body]').textContent = body;
  const btn = toast.querySelector('.toast-action-btn');
  if (btn) {
    btn.textContent = actionLabel;
    if (onAction) {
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
    .then(res => res.text())
    .then(html => {
      const container = document.createElement('div');
      container.innerHTML = html;
      while (container.firstChild) {
        document.body.appendChild(container.firstChild);
      }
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
  const area = document.getElementById('auth-profile-area');
  const dockArea = document.getElementById('dock-auth-profile-area');
  const mobileArea = document.getElementById('mobile-auth-profile-area');
  const mobileChatBtn = document.getElementById('mobile-chat-btn');
  
  if (area) {
    if (currentUser) {
      area.innerHTML = `
        <div style="display: flex; gap: 6px; align-items: center; box-sizing: border-box;">
          <button onclick="openChatListModal()" class="btn-back" style="cursor: pointer; height: 38px; font-family: var(--font-firago); font-weight: 500; display: inline-flex; align-items: center; gap: 6px; position: relative; color: var(--primary); border-color: rgba(245,129,71, 0.2);" title="${currentLanguage === 'ge' ? 'ჩატი' : 'Chat'}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
            <span class="btn-auth-text" style="color: var(--primary);">${currentLanguage === 'ge' ? 'ჩატი' : 'Chat'}</span>
            <span class="notification-dot" id="chat-dot-desktop" style="display: none;"></span>
          </button>
          <button onclick="openCabinetModal()" class="btn-back" style="cursor: pointer; height: 38px; font-family: var(--font-firago); font-weight: 600; display: inline-flex; align-items: center; gap: 8px; position: relative; padding: 0 14px; border-radius: 20px; background: rgba(245,129,71, 0.08); border: 1.5px solid var(--primary); color: var(--primary);">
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
            <span class="notification-dot" id="dock-chat-dot" style="display: none; top: -2px; right: -2px;"></span>
          </button>
          <button onclick="openCabinetModal()" class="dock-btn-secondary" title="${currentLanguage === 'ge' ? 'კაბინეტი' : 'Profile'}" style="padding: 3px; border-radius: 9999px; display: flex; align-items: center; justify-content: center;">
            <img src="${currentUser.avatar || 'https://www.w3schools.com/howto/img_avatar.png'}" class="dock-avatar" referrerpolicy="no-referrer" onerror="this.onerror=null; this.src='/hub_logo.png';" style="width: 38px; height: 38px; border-radius: 50%; object-fit: cover; border: 2px solid var(--primary, #da500b); box-shadow: 0 2px 8px rgba(218,80,11, 0.25);">
            <span class="notification-dot" id="dock-cabinet-dot" style="top: -2px; right: -2px;"></span>
          </button>
          <button onclick="logoutUser()" class="dock-btn-logout" title="${currentLanguage === 'ge' ? 'გასვლა' : 'Logout'}" style="padding: 6px; display: flex; align-items: center; justify-content: center;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
          </button>
        </div>
      `;
    } else {
      dockArea.innerHTML = `
        <button onclick="openAuthModal()" class="dock-btn-secondary" id="dock-btn-login" onmouseenter="const p=this.querySelector('lottie-player'); if(p) p.play();" onmouseleave="const p=this.querySelector('lottie-player'); if(p){ p.stop(); p.seek(0); }" title="${typeof currentLanguage !== 'undefined' && currentLanguage === 'ge' ? 'შესვლა' : 'Login'}" style="padding: 4px 8px; border-radius: 9999px; display: flex; align-items: center; justify-content: center; cursor: pointer;">
          <lottie-player src="assets/lottie_auth_icon.json" background="transparent" speed="1" style="width: 32px; height: 32px; pointer-events: none;" loop></lottie-player>
        </button>
      `;
    }
  }

  if (mobileArea) {
    const mobileHubBtn = document.getElementById('mobile-hub-btn');
    if (currentUser) {
      mobileArea.innerHTML = `
        <div class="mobile-nav-icon" style="position: relative; display: flex; align-items: center; justify-content: center; height: 24px;">
          <img src="${currentUser.avatar || 'https://www.w3schools.com/howto/img_avatar.png'}" style="width: 24px; height: 24px; border-radius: 50%; object-fit: cover; border: 2px solid var(--primary);">
          <span class="notification-dot" id="cabinet-dot-mobile" style="top: -3px; right: -3px;"></span>
        </div>
        <span class="mobile-nav-label">${currentLanguage === 'ge' ? 'კაბინეტი' : 'Profile'}</span>
      `;
      mobileArea.setAttribute('onclick', 'openCabinetModal()');
      if (mobileChatBtn) mobileChatBtn.style.display = 'flex';
      if (mobileHubBtn) mobileHubBtn.style.display = 'none';
    } else {
      mobileArea.innerHTML = `
        <div class="mobile-nav-icon" style="display: flex; align-items: center; justify-content: center; height: 24px; color: var(--primary);">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><polyline points="10 17 15 12 10 7"></polyline><line x1="15" y1="12" x2="3" y2="12"></line></svg>
        </div>
        <span class="mobile-nav-label">${currentLanguage === 'ge' ? 'შესვლა' : 'Login'}</span>
      `;
      mobileArea.setAttribute('onclick', 'openAuthModal()');
      if (mobileChatBtn) mobileChatBtn.style.display = 'none';
      if (mobileHubBtn) mobileHubBtn.style.display = 'flex';
    }
  }

  if (typeof updateRailProfileUI === 'function') {
    updateRailProfileUI();
  }
}

function updateAuthModalLanguage(lang) {
  document.querySelectorAll('[data-verification-interest]').forEach(el => { el.textContent = lang === 'en' ? 'I would like to take part in the venue accessibility verification programme (optional)' : 'მსურს მონაწილეობა მივიღო ობიექტების ხელმისაწვდომობის გადამოწმების პროგრამაში (არასავალდებულო)'; });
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
  if (lblLoginUser) lblLoginUser.textContent = isEn ? 'Username or Email' : 'მომხმარებელი ან ელ.ფოსტა';

  const loginUser = document.getElementById('login-username');
  if (loginUser) loginUser.placeholder = isEn ? 'Username or Email' : 'მომხმარებელი ან ელ.ფოსტა';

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
    tabLogin.style.color = isLogin ? '#da500b' : '#737373';
    tabLogin.style.boxShadow = isLogin ? '0 2px 6px rgba(0,0,0,0.08)' : 'none';
  }

  if (tabRegister) {
    tabRegister.className = isLogin ? 'auth-tab-btn' : 'auth-tab-btn active';
    tabRegister.style.background = isLogin ? 'transparent' : '#ffffff';
    tabRegister.style.color = isLogin ? '#737373' : '#da500b';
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
      reqCard.style.borderColor = 'var(--border, #e7e7e7)';
      reqCard.style.background = '#ffffff';
    }
    if (volCheck) volCheck.style.display = 'block';
    if (reqCheck) reqCheck.style.display = 'none';
  } else {
    if (reqCard) {
      reqCard.style.borderColor = 'var(--primary, #da500b)';
      reqCard.style.background = 'rgba(2, 132, 199, 0.05)';
    }
    if (volCard) {
      volCard.style.borderColor = 'var(--border, #e7e7e7)';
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
    const res = await fetch(getAuthEndpoint('complete_google_register'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        google_id: pendingGooglePayload.google_id,
        email: pendingGooglePayload.email,
        full_name: pendingGooglePayload.full_name,
        picture: pendingGooglePayload.picture,
        role: role,
        phone: phone,
        verification_program_interest: !!document.getElementById('google-reg-verification')?.checked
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
        role: role,
        verification_program_interest: !!document.getElementById('reg-verification')?.checked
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
  if (typeof aiChatOpen !== 'undefined' && aiChatOpen) {
    toggleAiChat();
  }
  if (typeof closeAuthModal === 'function') {
    closeAuthModal();
  }
  const modal = document.getElementById('cabinet-modal');
  if (modal) {
    if (modal.classList.contains('active')) {
      modal.classList.remove('active');
      return;
    }
    modal.classList.add('active');
  }
  if (typeof updateCabinetBadge === 'function') updateCabinetBadge(false);
  renderCabinet();
};

window.closeCabinetModal = function() {
  const modal = document.getElementById('cabinet-modal');
  if (modal) modal.classList.remove('active');
};

window.cabinetMainTab = window.cabinetMainTab || 'missions';
window.cabinetRequestsData = null;

window.switchCabinetMainTab = function(tabName) {
  window.cabinetMainTab = tabName;
  const profileSec = document.getElementById('cabinet-section-profile');
  const missionsSec = document.getElementById('cabinet-section-missions');
  const tabProfileBtn = document.getElementById('cabinet-main-tab-profile');
  const tabMissionsBtn = document.getElementById('cabinet-main-tab-missions');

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

function updateCabinetLanguage(lang = currentLanguage) {
  const isGe = lang === 'ge';
  
  // Modal Title & Logout Button
  const txtCabinetTitle = document.getElementById('txt-cabinet-title');
  if (txtCabinetTitle) txtCabinetTitle.textContent = '';

  const txtCabinetLogoutBtn = document.getElementById('txt-cabinet-logout-btn');
  if (txtCabinetLogoutBtn) txtCabinetLogoutBtn.textContent = isGe ? 'გასვლა' : 'Logout';

  // Universal DOM update for ALL logout buttons
  document.querySelectorAll('button[onclick*="logoutUser"]').forEach(btn => {
    const span = btn.querySelector('span');
    if (span) {
      span.textContent = isGe ? 'გასვლა' : 'Logout';
    }
    if (btn.hasAttribute('title')) {
      btn.setAttribute('title', isGe ? 'გასვლა' : 'Logout');
    }
  });

  // Universal DOM update for ALL logout buttons
  document.querySelectorAll('button[onclick*="logoutUser"]').forEach(btn => {
    const span = btn.querySelector('span');
    if (span) {
      span.textContent = isGe ? 'გასვლა' : 'Logout';
    }
    if (btn.hasAttribute('title')) {
      btn.setAttribute('title', isGe ? 'გასვლა' : 'Logout');
    }
  });

  // Main Tabs
  const txtTabMissions = document.getElementById('txt-tab-missions');
  if (txtTabMissions) txtTabMissions.textContent = isGe ? 'მისიები' : 'Missions';

  const txtTabProfile = document.getElementById('txt-tab-profile');
  if (txtTabProfile) txtTabProfile.textContent = isGe ? 'პროფილი' : 'Profile';

  // Subfilter Tabs & Desktop Sidebar Subnav
  const isVolunteer = currentUser && currentUser.role === 'volunteer';

  // Desktop Sidebar Navigation Items
  const sidebarNavProfile = document.getElementById('sidebar-nav-profile');
  if (sidebarNavProfile) {
    const span = sidebarNavProfile.querySelector('span');
    if (span) span.textContent = isGe ? 'პროფილი' : 'Profile';
  }
  const sidebarNavMissions = document.getElementById('sidebar-nav-missions');
  if (sidebarNavMissions) {
    const span = sidebarNavMissions.querySelector('span');
    if (span) span.textContent = isGe ? 'მისიები' : 'Missions';
  }
  const sidebarTxtOffered = document.getElementById('sidebar-txt-offered');
  if (sidebarTxtOffered) {
    sidebarTxtOffered.textContent = isGe 
      ? (isVolunteer ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #eab308; vertical-align: middle;">waving_hand</span> შეთავაზებები' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #eab308; vertical-align: middle;">waving_hand</span> შეთავაზებები') 
      : (isVolunteer ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #eab308; vertical-align: middle;">waving_hand</span> Offers' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #eab308; vertical-align: middle;">waving_hand</span> Offers');
  }
  const sidebarTxtActive = document.getElementById('sidebar-txt-active');
  if (sidebarTxtActive) {
    sidebarTxtActive.textContent = isGe 
      ? (isVolunteer ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">check_circle</span> ჩემი მისიები' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">check_circle</span> დადასტურებული') 
      : (isVolunteer ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">check_circle</span> My Missions' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">check_circle</span> Confirmed');
  }
  const sidebarTxtPending = document.getElementById('sidebar-txt-pending');
  if (sidebarTxtPending) sidebarTxtPending.textContent = isGe ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #f59e0b; vertical-align: middle;">schedule</span> მოლოდინში' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #f59e0b; vertical-align: middle;">schedule</span> Pending';

  const sidebarTxtCompleted = document.getElementById('sidebar-txt-completed');
  if (sidebarTxtCompleted) sidebarTxtCompleted.textContent = isGe ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #737373; vertical-align: middle;">task_alt</span> შესრულებული' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #737373; vertical-align: middle;">task_alt</span> Completed';

  const txtSubfilterOffered = document.getElementById('txt-subfilter-offered');
  if (txtSubfilterOffered) {
    if (isVolunteer) {
      txtSubfilterOffered.textContent = isGe ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #eab308; vertical-align: middle;">waving_hand</span> შეთავაზებები' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #eab308; vertical-align: middle;">waving_hand</span> Offers';
    } else {
      txtSubfilterOffered.textContent = isGe ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #eab308; vertical-align: middle;">waving_hand</span> შეთავაზებები' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #eab308; vertical-align: middle;">waving_hand</span> Offers';
    }
  }

  const txtSubfilterActive = document.getElementById('txt-subfilter-active');
  if (txtSubfilterActive) {
    if (isVolunteer) {
      txtSubfilterActive.textContent = isGe ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">check_circle</span> ჩემი მისიები' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">check_circle</span> My Missions';
    } else {
      txtSubfilterActive.textContent = isGe ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">check_circle</span> დადასტურებული' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">check_circle</span> Confirmed';
    }
  }

  const txtSubfilterPending = document.getElementById('txt-subfilter-pending');
  if (txtSubfilterPending) txtSubfilterPending.textContent = isGe ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #f59e0b; vertical-align: middle;">schedule</span> მოლოდინში' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #f59e0b; vertical-align: middle;">schedule</span> Pending';

  const txtSubfilterCompleted = document.getElementById('txt-subfilter-completed');
  if (txtSubfilterCompleted) txtSubfilterCompleted.textContent = isGe ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #737373; vertical-align: middle;">task_alt</span> შესრულებული' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #737373; vertical-align: middle;">task_alt</span> Completed';

  // Profile View Card Title & Edit Button
  const txtCabinetPersonalInfo = document.getElementById('txt-cabinet-personal-info');
  if (txtCabinetPersonalInfo) txtCabinetPersonalInfo.textContent = isGe ? 'პირადი მონაცემები' : 'Personal Information';

  const txtCabinetEditProfileBtn = document.getElementById('txt-cabinet-edit-profile-btn');
  if (txtCabinetEditProfileBtn) txtCabinetEditProfileBtn.textContent = isGe ? 'რედაქტირება' : 'Edit';

  // Edit Profile Form
  const txtCabinetEditTitle = document.getElementById('txt-cabinet-edit-title');
  if (txtCabinetEditTitle) txtCabinetEditTitle.textContent = isGe ? 'მონაცემების რედაქტირება' : 'Edit Profile Information';

  const btnEditCancelTop = document.getElementById('btn-edit-cancel-top');
  if (btnEditCancelTop) btnEditCancelTop.textContent = isGe ? 'გაუქმება' : 'Cancel';

  const lblEditFullname = document.getElementById('lbl-edit-fullname');
  if (lblEditFullname) lblEditFullname.textContent = isGe ? 'სრული სახელი' : 'Full Name';

  const lblEditPhone = document.getElementById('lbl-edit-phone');
  if (lblEditPhone) lblEditPhone.textContent = isGe ? 'ტელეფონის ნომერი' : 'Phone Number';

  const lblEditEmail = document.getElementById('lbl-edit-email');
  if (lblEditEmail) lblEditEmail.textContent = isGe ? 'ელფოსტის მისამართი' : 'Email Address';

  const lblEditAge = document.getElementById('lbl-edit-age');
  if (lblEditAge) lblEditAge.textContent = isGe ? 'ასაკი' : 'Age';

  const lblEditBio = document.getElementById('lbl-edit-bio');
  if (lblEditBio) lblEditBio.textContent = isGe ? 'ინფორმაცია ჩემ შესახებ (ბიო)' : 'About Me (Bio)';

  const editBioInput = document.getElementById('edit-bio');
  if (editBioInput) editBioInput.placeholder = isGe ? 'მოკლე ინფორმაცია თქვენს შესახებ...' : 'Brief information about yourself...';

  const txtEditSecTitle = document.getElementById('txt-edit-sec-title');
  if (txtEditSecTitle) txtEditSecTitle.textContent = isGe ? 'პაროლის შეცვლა (სურვილისამებრ)' : 'Change Password (Optional)';

  const editCurrentPassword = document.getElementById('edit-current-password');
  if (editCurrentPassword) editCurrentPassword.placeholder = isGe ? 'მიმდინარე პაროლი' : 'Current Password';

  const editNewPassword = document.getElementById('edit-new-password');
  if (editNewPassword) editNewPassword.placeholder = isGe ? 'ახალი პაროლი' : 'New Password';

  const editConfirmPassword = document.getElementById('edit-confirm-password');
  if (editConfirmPassword) editConfirmPassword.placeholder = isGe ? 'განმეორებით ახალი' : 'Confirm New Password';

  const btnEditCancel = document.getElementById('btn-edit-cancel');
  if (btnEditCancel) btnEditCancel.textContent = isGe ? 'გაუქმება' : 'Cancel';

  const btnEditSubmit = document.getElementById('btn-edit-submit');
  if (btnEditSubmit) btnEditSubmit.textContent = isGe ? 'შენახვა' : 'Save';

  // Subfilter Hint Text
  const currentSubFilter = window.cabinetMissionsSubFilter || 'active';
  const hintTextEl = document.getElementById('cabinet-subfilter-hint-text');
  if (hintTextEl) {
    if (currentSubFilter === 'active') {
      hintTextEl.textContent = isGe ? 'მისიები, რომლებიც არის ორმხრივად დადასტურებული' : 'Missions that are mutually confirmed';
    } else if (currentSubFilter === 'pending') {
      hintTextEl.textContent = isGe ? 'მისიები, სადაც გაგზავნილია მოთხოვნა და ველოდებით დასტურს' : 'Missions with sent request awaiting confirmation';
    } else if (currentSubFilter === 'completed') {
      hintTextEl.textContent = isGe ? 'მისიები, რომლებიც უკვე დასრულდა' : 'Missions that are completed';
    }
  }
}

async function renderCabinet() {
  await ensureCabinetChatModals();
  updateCabinetLanguage(currentLanguage);

  const nameEl = document.getElementById('cabinet-user-name');
  const emailEl = document.getElementById('cabinet-user-email');
  const roleEl = document.getElementById('cabinet-user-role');
  const avatarImg = document.getElementById('cabinet-avatar-img');
  const detailsEl = document.getElementById('cabinet-user-details');
  const listContainer = document.getElementById('cabinet-requests-list');

  if (!currentUser) return;

  const userAvatarUrl = (currentUser.avatar && currentUser.avatar.trim()) ? currentUser.avatar : `https://ui-avatars.com/api/?name=${encodeURIComponent((currentUser.full_name || 'U').charAt(0).toUpperCase())}&background=0284c7&color=fff&size=256`;

  if (avatarImg) {
    avatarImg.src = userAvatarUrl;
  }

  const sidebarAvatarImg = document.getElementById('cabinet-sidebar-avatar-img');
  if (sidebarAvatarImg) {
    sidebarAvatarImg.src = userAvatarUrl;
  }

  const sidebarUserName = document.getElementById('cabinet-sidebar-user-name');
  if (sidebarUserName) {
    sidebarUserName.textContent = currentUser.full_name || currentUser.name || '';
  }

  const sidebarUserRole = document.getElementById('cabinet-sidebar-user-role');
  if (sidebarUserRole) {
    const isVol = currentUser.role === 'volunteer';
    sidebarUserRole.innerHTML = isVol
      ? `<span style="padding: 3px 10px; border-radius: 10px; font-size: 0.72rem; font-weight: 600; background: rgba(16, 185, 129, 0.12); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.25); display: inline-flex; align-items: center; gap: 4px;">${currentLanguage === 'ge' ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">volunteer_activism</span> მოხალისე' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">volunteer_activism</span> Volunteer'}</span>`
      : `<span style="padding: 3px 10px; border-radius: 10px; font-size: 0.72rem; font-weight: 600; background: rgba(218,80,11, 0.12); color: #da500b; border: 1px solid rgba(218,80,11, 0.25); display: inline-flex; align-items: center; gap: 4px;">${currentLanguage === 'ge' ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #da500b; vertical-align: middle;">person</span> ბენეფიციარი' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #da500b; vertical-align: middle;">person</span> Beneficiary'}</span>`;
  }

  if (nameEl) nameEl.textContent = currentUser.full_name || currentUser.name || '';
  if (emailEl) emailEl.textContent = currentUser.email || '';
  if (roleEl) {
    if (currentUser.role === 'volunteer') {
      roleEl.className = 'badge-role volunteer';
      roleEl.innerHTML = currentLanguage === 'ge' ? 'მოხალისე / ასისტენტი' : 'Volunteer / Helper';
    } else {
      roleEl.className = 'badge-role requester';
      roleEl.innerHTML = currentLanguage === 'ge' ? 'ბენეფიციარი' : 'Requester';
    }
  }

  if (detailsEl) {
    const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
    const userObj = currentUser || {};
    let html = `
      <div style="display: flex; flex-direction: column; gap: 10px; font-family: var(--font-firago); font-size: 0.86rem; box-sizing: border-box; padding: 4px 0;">
        <div style="display: flex; align-items: center; border: none; padding: 2px 0;">
          <span style="width: 140px; font-weight: 600; color: #737373; flex-shrink: 0;">${isGe ? 'ელ-ფოსტა:' : 'Email:'}</span>
          <span style="font-weight: 500; color: var(--heading, #171717); word-break: break-all;">${userObj.email || '-'}</span>
        </div>
        <div style="display: flex; align-items: center; border: none; padding: 2px 0;">
          <span style="width: 140px; font-weight: 600; color: #737373; flex-shrink: 0;">${isGe ? 'ტელეფონი:' : 'Phone:'}</span>
          <span style="font-weight: 500; color: var(--heading, #171717);">${userObj.phone || '-'}</span>
        </div>
        <div style="display: flex; align-items: center; border: none; padding: 2px 0;">
          <span style="width: 140px; font-weight: 600; color: #737373; flex-shrink: 0;">${isGe ? 'ასაკი:' : 'Age:'}</span>
          <span style="font-weight: 500; color: var(--heading, #171717);">${userObj.age ? userObj.age + (isGe ? ' წლის' : ' yrs') : '-'}</span>
        </div>
        <div style="display: flex; align-items: flex-start; border: none; padding: 2px 0;">
          <span style="width: 140px; font-weight: 600; color: #737373; flex-shrink: 0;">${isGe ? 'ჩემს შესახებ:' : 'About me:'}</span>
          <span style="font-weight: 500; color: var(--heading, #171717); flex: 1; line-height: 1.45;">${userObj.bio || '-'}</span>
        </div>
      </div>
    `;

    if (userObj.role === 'volunteer') {
      const volHours = userObj.volunteer_hours || 0;
      const missions = userObj.completed_missions || 0;
      html += `
        <div style="margin-top: 12px; font-size: 0.84rem; font-family: var(--font-firago);">
          <div style="font-weight: 700; color: #16a34a; margin-bottom: 8px;">${isGe ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; color: #16a34a; vertical-align: middle;">volunteer_activism</span> მოხალისის სტატისტიკა:' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">volunteer_activism</span> Volunteer Stats:'}</div>
          <div style="display: flex; gap: 12px;">
            <div style="flex: 1; padding: 10px 12px; border-radius: 12px; background: rgba(34, 197, 94, 0.06); text-align: center; border: 1px solid rgba(34, 197, 94, 0.15);">
              <div style="font-size: 1.2rem; font-weight: 800; color: #16a34a;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; vertical-align: middle; margin-right: 2px;">schedule</span> ${volHours} ${isGe ? 'სთ' : 'hrs'}</div>
              <div style="font-size: 0.74rem; color: #737373; font-weight: 600; margin-top: 2px;">${isGe ? 'გატარებული დრო' : 'Time spent'}</div>
            </div>
            <div style="flex: 1; padding: 10px 12px; border-radius: 12px; background: rgba(218,80,11, 0.06); text-align: center; border: 1px solid rgba(218,80,11, 0.15);">
              <div style="font-size: 1.2rem; font-weight: 800; color: #da500b;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; vertical-align: middle; margin-right: 2px;">task_alt</span> ${missions}</div>
              <div style="font-size: 0.74rem; color: #737373; font-weight: 600; margin-top: 2px;">${isGe ? 'შესრულებული მისია' : 'Completed missions'}</div>
            </div>
          </div>
        </div>
      `;
    }

    detailsEl.innerHTML = html;
  }

  // Activate active main tab navigation
  switchCabinetMainTab(window.cabinetMainTab || 'missions');

  if (listContainer) {
    listContainer.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-light); font-family:var(--font-firago);">${currentLanguage === 'ge' ? 'ჩატვირთვა...' : 'Loading...'}</div>`;
  
  
  }
  
  try {
    const res = await fetch('get_requests.php?t=' + Date.now());
    const requests = await res.json();
    
    markRequestsAsSeen(requests);
    window.cabinetRequestsData = requests;
    
    let userRequests = [];
    if (currentUser.role === 'volunteer') {
      userRequests = requests.filter(r => r.volunteer_id === currentUser.id || r.status === 'pending');
    } else {
      userRequests = requests.filter(r => r.requester_id === currentUser.id);
    }

    const badgeEl = document.getElementById('cabinet-missions-badge');
    if (badgeEl) badgeEl.textContent = userRequests.length;
    
    const offeredRequests = userRequests.filter(r => r.status === 'offered');
    const activeRequests = userRequests.filter(r => r.status === 'accepted');
    const pendingRequests = userRequests.filter(r => r.status === 'pending');
    const completedRequests = userRequests.filter(r => r.status === 'completed');
    
    const cntOffered = document.getElementById('cnt-subfilter-offered');
    const cntActive = document.getElementById('cnt-subfilter-active');
    const cntPending = document.getElementById('cnt-subfilter-pending');
    const cntCompleted = document.getElementById('cnt-subfilter-completed');

    if (cntOffered) cntOffered.textContent = offeredRequests.length;
    if (cntActive) cntActive.textContent = activeRequests.length;
    if (cntPending) cntPending.textContent = pendingRequests.length;
    if (cntCompleted) cntCompleted.textContent = completedRequests.length;

    // Sync Desktop Sidebar Subnav Badges
    const sideCntOffered = document.getElementById('sidebar-cnt-offered');
    const sideCntActive = document.getElementById('sidebar-cnt-active');
    const sideCntPending = document.getElementById('sidebar-cnt-pending');
    const sideCntCompleted = document.getElementById('sidebar-cnt-completed');
    if (sideCntOffered) sideCntOffered.textContent = offeredRequests.length;
    if (sideCntActive) sideCntActive.textContent = activeRequests.length;
    if (sideCntPending) sideCntPending.textContent = pendingRequests.length;
    if (sideCntCompleted) sideCntCompleted.textContent = completedRequests.length;

    const isVolunteerUser = currentUser && currentUser.role === 'volunteer';

    const sideSubPending = document.getElementById('sidebar-subitem-pending');
    if (sideSubPending) {
      sideSubPending.style.display = isVolunteerUser ? 'none' : 'flex';
    }

    const btnOffered = document.getElementById('cabinet-subfilter-offered');
    const btnActive = document.getElementById('cabinet-subfilter-active');
    const btnPending = document.getElementById('cabinet-subfilter-pending');
    const btnCompleted = document.getElementById('cabinet-subfilter-completed');

    if (btnPending) {
      btnPending.style.display = isVolunteerUser ? 'none' : 'inline-flex';
    }

    let currentSubFilter = window.cabinetMissionsSubFilter;
    if (isVolunteerUser && currentSubFilter === 'pending') {
      currentSubFilter = offeredRequests.length > 0 ? 'offered' : 'active';
    }

    if (!currentSubFilter) {
      if (offeredRequests.length > 0) {
        currentSubFilter = 'offered';
      } else if (activeRequests.length > 0) {
        currentSubFilter = 'active';
      } else if (!isVolunteerUser && pendingRequests.length > 0) {
        currentSubFilter = 'pending';
      } else {
        currentSubFilter = 'offered';
      }
    }

    const activeOfferedBg = '#eab308';
    const activeActiveBg = '#22c55e';
    const activePendingBg = '#be460a';
    const activeCompletedBg = '#6b7280';
    const activeColor = '#ffffff';
    const inactiveBg = 'rgba(0,0,0,0.04)';
    const inactiveColor = 'var(--text)';

    if (btnOffered) {
      btnOffered.style.background = currentSubFilter === 'offered' ? activeOfferedBg : inactiveBg;
      btnOffered.style.color = currentSubFilter === 'offered' ? activeColor : inactiveColor;
    }
    if (btnActive) {
      btnActive.style.background = currentSubFilter === 'active' ? activeActiveBg : inactiveBg;
      btnActive.style.color = currentSubFilter === 'active' ? activeColor : inactiveColor;
    }
    if (btnPending) {
      btnPending.style.background = currentSubFilter === 'pending' ? activePendingBg : inactiveBg;
      btnPending.style.color = currentSubFilter === 'pending' ? activeColor : inactiveColor;
    }
    if (btnCompleted) {
      btnCompleted.style.background = currentSubFilter === 'completed' ? activeCompletedBg : inactiveBg;
      btnCompleted.style.color = currentSubFilter === 'completed' ? activeColor : inactiveColor;
    }

    const isGe = currentLanguage === 'ge';

    const hintTextEl = document.getElementById('cabinet-subfilter-hint-text');
    if (hintTextEl) {
      if (currentSubFilter === 'offered') {
        if (currentUser && currentUser.role === 'volunteer') {
          hintTextEl.textContent = isGe ? 'შეთავაზებები, რომლებიც გაუგზავნეთ შშმ პირს და ელოდებით დასტურს' : 'Offers sent to requesters awaiting confirmation';
        } else {
          hintTextEl.textContent = isGe ? 'მოხალისეების შემოთავაზებები, რომლებიც ელოდება თქვენს დადასტურებას' : 'Volunteer offers awaiting your confirmation';
        }
      } else if (currentSubFilter === 'active') {
        hintTextEl.textContent = isGe ? 'მისიები, რომლებიც არის ორმხრივად დადასტურებული' : 'Mutually confirmed active missions';
      } else if (currentSubFilter === 'pending') {
        hintTextEl.textContent = isGe ? 'მისიები, სადაც გაგზავნილია მოთხოვნა და ველოდებით მოხალისეს' : 'Missions looking for a volunteer';
      } else if (currentSubFilter === 'completed') {
        hintTextEl.textContent = isGe ? 'მისიები, რომლებიც უკვე დასრულდა' : 'Missions that are completed';
      }
    }

    let filteredRequests = [];
    if (currentSubFilter === 'offered') {
      filteredRequests = offeredRequests;
    } else if (currentSubFilter === 'active') {
      filteredRequests = activeRequests;
    } else if (currentSubFilter === 'pending') {
      filteredRequests = pendingRequests;
    } else if (currentSubFilter === 'completed') {
      filteredRequests = completedRequests;
    }

    if (currentSubFilter === 'completed' && currentUser && currentUser.role === 'requester') {
      // Unrated completed missions FIRST, then rated missions (secondary sort: newest first)
      filteredRequests.sort((a, b) => {
        const aUnrated = !a.rating || a.rating === 0;
        const bUnrated = !b.rating || b.rating === 0;
        if (aUnrated && !bUnrated) return -1;
        if (!aUnrated && bUnrated) return 1;
        return (b.timestamp || 0) - (a.timestamp || 0);
      });
    } else {
      filteredRequests.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    }

    if (!filteredRequests || filteredRequests.length === 0) {
      if (listContainer) {
        listContainer.innerHTML = `<div style="text-align:center; padding:24px 12px; color:var(--text-light); font-family:var(--font-firago); font-size: 0.84rem;">${isGe ? 'ამ კატეგორიაში მოთხოვნები არ არის' : 'No requests in this category'}</div>`;
      }
      return;
    }
    
    function formatMissionDateTime(dateStr) {
      if (!dateStr || dateStr === 'Invalid date' || dateStr === 'Invalid Date') {
        return isGe ? 'მითითებული არ არის' : 'Not specified';
      }
      if (typeof dateStr === 'string' && dateStr.toLowerCase().includes('invalid')) {
        return isGe ? 'მითითებული არ არის' : 'Not specified';
      }
      return dateStr;
    }

    let html = '';
    filteredRequests.forEach(req => {
      let typeLabel = req.assistance_type || (isGe ? 'ზოგადი დახმარება' : 'General Assistance');
      if (req.assistance_type === 'guide') typeLabel = isGe ? 'გამყოლი / გზის ჩვენება' : 'Guide / Wayfinding';
      if (req.assistance_type === 'wheelchair') typeLabel = isGe ? 'ეტლით ასისტენტი' : 'Wheelchair Assistant';
      if (req.assistance_type === 'deaf_sign') typeLabel = isGe ? 'ჟესტური ენის თარგმანი' : 'Sign Language Interpreter';
      if (req.assistance_type === 'other') typeLabel = isGe ? 'სხვა დახმარება' : 'Other Assistance';

      let statusBadge = '';
      if (req.status === 'pending') {
        statusBadge = `<span style="padding: 2px 6px; border-radius: 10px; background: rgba(234, 179, 8, 0.1); color: #eab308; font-size: 0.7rem; font-weight: 700;">${isGe ? 'მოლოდინში' : 'Pending'}</span>`;
      } else if (req.status === 'offered') {
        statusBadge = `<span style="padding: 2px 6px; border-radius: 10px; background: rgba(245,129,71, 0.1); color: var(--primary); font-size: 0.7rem; font-weight: 700;">${isGe ? 'შეთავაზებული' : 'Offered'}</span>`;
      } else if (req.status === 'accepted') {
        statusBadge = `<span style="padding: 2px 6px; border-radius: 10px; background: rgba(34, 197, 94, 0.1); color: #22c55e; font-size: 0.7rem; font-weight: 700;">${isGe ? 'მიღებული' : 'Accepted'}</span>`;
      } else if (req.status === 'completed') {
        statusBadge = `<span style="padding: 2px 6px; border-radius: 10px; background: rgba(162,162,162, 0.1); color: #a2a2a2; font-size: 0.7rem; font-weight: 700;">${isGe ? 'დასრულებული' : 'Completed'}</span>`;
      }

      let chatButtonHtml = '';
      if ((req.status === 'offered' || req.status === 'accepted') && (req.volunteer_id === currentUser.id || req.requester_id === currentUser.id)) {
        chatButtonHtml = `
          <button onclick="openChatModal('${req.id}')" style="width: 100%; padding: 6px 10px; border-radius: 8px; background: var(--primary); color: white; font-weight: 700; border: none; cursor: pointer; font-size: 0.76rem; font-family: var(--font-firago); margin-top: 4px; display: inline-flex; align-items: center; justify-content: center; gap: 4px;">
            <img src="/assets/fci/comments.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${isGe ? 'ჩატის გახსნა' : 'Open Chat'}
          </button>
        `;
      }

      let completionHtml = '';
      if (req.status === 'accepted') {
        completionHtml = `
          <button onclick="confirmCompleteRequest('${req.id}')" style="width: 100%; padding: 6px 10px; border-radius: 8px; background: #22c55e; color: white; font-weight: 700; border: none; cursor: pointer; font-size: 0.76rem; font-family: var(--font-firago); margin-top: 4px; display: inline-flex; align-items: center; justify-content: center; gap: 4px;">
            <img src="/assets/fci/approval.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${isGe ? 'დახმარების დასრულება' : 'Complete Assistance'}
          </button>
        `;
      }

      let statusHtml = '';
      if (req.status === 'offered') {
        if (currentUser.role === 'requester') {
          statusHtml = `
            <div style="padding: 10px 12px; border-radius: 12px; background: rgba(245,129,71, 0.06); border: 1px solid rgba(245,129,71, 0.18); margin-bottom: 8px;">
              <div style="font-size: 0.72rem; font-weight: 700; color: var(--primary); margin-bottom: 6px; font-family: var(--font-firago);">
                ${isGe ? 'მოხალისემ შემოგთავაზათ დახმარება:' : 'Volunteer offered help:'}
              </div>
              <div style="display: flex; align-items: center; gap: 10px; cursor: pointer;" onclick="openPublicProfile('${req.volunteer_id}')">
                <img src="${(typeof currentUser !== 'undefined' && currentUser && (currentUser.id === req.volunteer_id || currentUser.username === req.volunteer_id || currentUser.full_name === req.volunteer_name) && currentUser.avatar) ? currentUser.avatar : (req.volunteer_avatar || '/hub_logo.png')}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid #22c55e; background: white;" onerror="this.onerror=null; this.src='/hub_logo.png';" />
                <div>
                  <div style="font-weight: 800; font-size: 0.88rem; color: #171717; font-family: var(--font-firago);">${req.volunteer_name || (isGe ? 'ვერიფიცირებული მოხალისე' : 'Volunteer')}</div>
                  <div style="font-size: 0.72rem; color: #16a34a; font-weight: 700;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; vertical-align: middle; color: #16a34a; margin-right: 2px;">verified</span> ${isGe ? 'ვერიფიცირებული მოხალისე (ნახე პროფილი)' : 'Verified Volunteer (View Profile)'}</div>
                </div>
              </div>
            </div>
            <div style="display: flex; gap: 6px;">
              <button onclick="confirmOffer('${req.id}')" style="flex: 1; padding: 8px; border-radius: 8px; background: #22c55e; color: white; font-weight: 800; border: none; cursor: pointer; font-size: 0.78rem; font-family: var(--font-firago);">
                <img src="/assets/fci/approval.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${isGe ? 'დათანხმება' : 'Accept'}
              </button>
              <button onclick="declineOffer('${req.id}')" style="flex: 1; padding: 8px; border-radius: 8px; background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2); font-weight: 800; cursor: pointer; font-size: 0.78rem; font-family: var(--font-firago);">
                ✕ ${isGe ? 'უარყოფა' : 'Decline'}
              </button>
            </div>
          `;
        } else {
          statusHtml = `
            <div style="padding: 10px 12px; border-radius: 12px; background: rgba(234, 179, 8, 0.06); border: 1px solid rgba(234, 179, 8, 0.18); font-size: 0.76rem; font-family: var(--font-firago);">
              <div style="font-size: 0.72rem; font-weight: 700; color: #b45309; margin-bottom: 6px;">
                ${isGe ? 'თქვენ შესთავაზეთ დახმარება მომხმარებელს:' : 'You offered help to:'}
              </div>
              <div style="display: flex; align-items: center; gap: 10px; cursor: pointer;" onclick="openPublicProfile('${req.requester_id}')">
                <img src="${(typeof currentUser !== 'undefined' && currentUser && (currentUser.id === req.requester_id || currentUser.username === req.requester_id || currentUser.full_name === req.user_name) && currentUser.avatar) ? currentUser.avatar : (req.user_avatar || '/hub_logo.png')}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid #da500b; background: white;" onerror="this.onerror=null; this.src='/hub_logo.png';" />
                <div>
                  <div style="font-weight: 800; font-size: 0.88rem; color: #171717;">${req.user_name || (isGe ? 'მომხმარებელი' : 'User')}</div>
                  <div style="font-size: 0.72rem; color: #da500b; font-weight: 700;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; vertical-align: middle; color: #f59e0b; margin-right: 2px;">hourglass_empty</span> ${isGe ? 'ველოდებით ბენეფიციარის დასტურს' : 'Awaiting confirmation'}</div>
                </div>
              </div>
            </div>
          `;
        }
      } else if (req.status === 'accepted') {
        if (currentUser.role === 'requester') {
          statusHtml = `
            <div class="status-completed-text" style="padding: 10px 12px; border-radius: 12px; background: rgba(34, 197, 94, 0.06); border: 1px solid rgba(34, 197, 94, 0.18); font-size: 0.78rem; line-height: 1.4; margin-bottom: 8px; font-family: var(--font-firago);">
              <div style="font-size: 0.72rem; font-weight: 700; color: #166534; margin-bottom: 6px;">
                ${isGe ? 'დადასტურებული მოხალისე:' : 'Confirmed Volunteer:'}
              </div>
              <div style="display: flex; align-items: center; gap: 10px; cursor: pointer; margin-bottom: 6px;" onclick="openPublicProfile('${req.volunteer_id}')">
                <img src="${(typeof currentUser !== 'undefined' && currentUser && (currentUser.id === req.volunteer_id || currentUser.username === req.volunteer_id || currentUser.full_name === req.volunteer_name) && currentUser.avatar) ? currentUser.avatar : (req.volunteer_avatar || '/hub_logo.png')}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid #22c55e; background: white;" onerror="this.onerror=null; this.src='/hub_logo.png';" />
                <div>
                  <div style="font-weight: 800; font-size: 0.88rem; color: #171717;">${req.volunteer_name || ''}</div>
                  <div style="font-size: 0.72rem; color: #16a34a; font-weight: 700;"><img src="/assets/fci/phone.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${req.volunteer_phone || (isGe ? 'ნომერი მითითებულია' : 'Phone available')}</div>
                </div>
              </div>
              ${req.comment ? `
                <div style="margin-top: 8px; background: rgba(218,80,11, 0.08); border: 1px solid rgba(218,80,11, 0.25); border-left: 4px solid #da500b; padding: 8px 12px; border-radius: 10px; font-size: 0.82rem; line-height: 1.45; color: #171717; font-family: var(--font-firago);">
                  <div style="font-weight: 700; color: #da500b; font-size: 0.75rem; margin-bottom: 3px; display: flex; align-items: center; gap: 4px;">
                    <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">edit_note</span> ${isGe ? 'შშმ პირის დამატებითი შენიშვნა / კომენტარი:' : 'Requester Note / Special Instructions:'}
                  </div>
                  <div style="color: var(--text, #404040); font-weight: 500;">${req.comment}</div>
                </div>
              ` : ''}
            </div>
            ${chatButtonHtml}
            ${completionHtml}
          `;
        } else {
          statusHtml = `
            <div class="status-completed-text" style="padding: 10px 12px; border-radius: 12px; background: rgba(34, 197, 94, 0.06); border: 1px solid rgba(34, 197, 94, 0.18); font-size: 0.78rem; line-height: 1.4; margin-bottom: 8px; font-family: var(--font-firago);">
              <div style="font-size: 0.72rem; font-weight: 700; color: #166534; margin-bottom: 6px;">
                ${isGe ? 'დახმარება დადასტურებულია! ბენეფიციარი:' : 'Assistance confirmed! Requester:'}
              </div>
              <div style="display: flex; align-items: center; gap: 10px; cursor: pointer; margin-bottom: 6px;" onclick="openPublicProfile('${req.requester_id}')">
                <img src="${(typeof currentUser !== 'undefined' && currentUser && (currentUser.id === req.requester_id || currentUser.username === req.requester_id || currentUser.full_name === req.user_name) && currentUser.avatar) ? currentUser.avatar : (req.user_avatar || '/hub_logo.png')}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid #da500b; background: white;" onerror="this.onerror=null; this.src='/hub_logo.png';" />
                <div>
                  <div style="font-weight: 800; font-size: 0.88rem; color: #171717;">${req.user_name || ''}</div>
                  <div style="font-size: 0.72rem; color: #da500b; font-weight: 700;"><img src="/assets/fci/phone.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${req.user_phone || (isGe ? 'ნომერი მითითებულია' : 'Phone available')}</div>
                </div>
              </div>
              ${req.comment ? `
                <div style="margin-top: 8px; background: rgba(218,80,11, 0.08); border: 1px solid rgba(218,80,11, 0.25); border-left: 4px solid #da500b; padding: 8px 12px; border-radius: 10px; font-size: 0.82rem; line-height: 1.45; color: #171717; font-family: var(--font-firago);">
                  <div style="font-weight: 700; color: #da500b; font-size: 0.75rem; margin-bottom: 3px; display: flex; align-items: center; gap: 4px;">
                    <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">edit_note</span> ${isGe ? 'შშმ პირის დამატებითი შენიშვნა / კომენტარი:' : 'Requester Note / Special Instructions:'}
                  </div>
                  <div style="color: var(--text, #404040); font-weight: 500;">${req.comment}</div>
                </div>
              ` : ''}
            </div>
            <div style="display: flex; gap: 6px; margin-top: 6px; margin-bottom: 4px;">
              <button onclick="showRouteOnMap(${req.lat}, ${req.lng}, ${req.start_lat}, ${req.start_lng})" style="flex: 1.2; padding: 4px 8px; border-radius: 6px; border: 1px solid var(--primary); background: none; color: var(--primary); font-weight: 600; cursor: pointer; font-size: 0.70rem; font-family: var(--font-firago); display: inline-flex; align-items: center; justify-content: center; gap: 4px;">
                ${isGe ? 'რუკაზე ნახვა' : 'View on Map'}
              </button>
              <a href="https://www.google.com/maps/search/?api=1&query=${req.start_lat},${req.start_lng}" target="_blank" style="flex: 1; padding: 4px 8px; border-radius: 6px; border: 1px solid var(--border); background: var(--card-bg); color: var(--text); font-weight: 600; font-size: 0.70rem; text-decoration: none; font-family: var(--font-firago); display: inline-flex; align-items: center; justify-content: center; gap: 4px; box-sizing: border-box; cursor: pointer;">
                Google Maps
              </a>
            </div>
            ${chatButtonHtml}
            ${completionHtml}
          `;
        }
      } else if (req.status === 'completed') {
        const partnerName = (currentUser.role === 'volunteer') ? (req.user_name || (isGe ? 'უცნობია' : 'Unknown')) : (req.volunteer_name || (isGe ? 'უცნობია' : 'Unknown'));
        const partnerPhone = (currentUser.role === 'volunteer') ? (req.user_phone || '-') : (req.volunteer_phone || '-');
        const partnerRoleLabel = (currentUser.role === 'volunteer')
          ? (isGe ? 'ბენეფიციარი / მომთხოვნი:' : 'Beneficiary:')
          : (isGe ? 'მოხალისე / ასისტენტი:' : 'Volunteer:');

        let ratingBlockHtml = '';
        if (currentUser.role === 'requester') {
          if (req.rating) {
            const stars = '★'.repeat(req.rating) + '☆'.repeat(5 - req.rating);
            ratingBlockHtml = `
              <button disabled style="width: 100%; margin-top: 6px; padding: 6px 10px; border-radius: 8px; background: rgba(234, 179, 8, 0.12); color: #b45309; font-weight: 700; border: 1px solid rgba(234, 179, 8, 0.3); cursor: not-allowed; font-size: 0.76rem; font-family: var(--font-firago); display: inline-flex; align-items: center; justify-content: space-between; gap: 4px;">
                <span><img src="/assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${isGe ? 'შეფასებულია' : 'Rated'} (${stars})</span>
                <span style="font-size: 0.68rem; opacity: 0.85;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 13px; vertical-align: middle;">lock</span> ${isGe ? 'ანონიმურია' : 'Anonymous'}</span>
              </button>
            `;
          } else {
            ratingBlockHtml = `
              <button onclick="openVolunteerReviewModal('${req.id}', '${req.volunteer_id}')" style="width: 100%; margin-top: 6px; padding: 6px 10px; border-radius: 8px; background: #eab308; color: white; font-weight: 700; border: none; cursor: pointer; font-size: 0.76rem; font-family: var(--font-firago); display: inline-flex; align-items: center; justify-content: center; gap: 4px;">
                <img src="/assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${isGe ? 'მოხალისის შეფასება (ანონიმურად)' : 'Rate Volunteer (Anonymous)'}
              </button>
            `;
          }
        }

        statusHtml = `
          <div class="status-completed-text" style="padding: 6px 8px; border-radius: 6px; background: rgba(34, 197, 94, 0.06); border: 1px solid rgba(34, 197, 94, 0.15); font-size: 0.74rem; font-family: var(--font-firago);">
            <div style="font-weight: 700; color: #16a34a; margin-bottom: 2px;">
              <img src="/assets/fci/approval.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${isGe ? 'დახმარება წარმატებით დასრულდა' : 'Assistance completed'}
            </div>
            <div style="color: var(--text);">
              ${partnerRoleLabel} <strong>${partnerName}</strong>
              ${(partnerPhone && partnerPhone !== '-') ? `<span style="color: var(--text-light); margin-left: 4px;">(${partnerPhone})</span>` : ''}
            </div>
          </div>
          ${ratingBlockHtml}
        `;
      }
      
      let cardBorderLeft = '3px solid #eab308';
      if (req.status === 'offered') {
        cardBorderLeft = '3px solid var(--primary)';
      } else if (req.status === 'accepted') {
        cardBorderLeft = '3px solid #22c55e';
      } else if (req.status === 'completed') {
        cardBorderLeft = '3px solid #a2a2a2';
      }
 
      let deleteBtnHtml = '';
      if (currentUser.role === 'requester' && req.status !== 'completed') {
        deleteBtnHtml = `
          <button onclick="deleteRequest('${req.id}')" style="background: none; border: none; color: #ef4444; cursor: pointer; padding: 2px 6px; font-size: 0.74rem; font-family: var(--font-firago); font-weight: 600; display: inline-flex; align-items: center; gap: 2px; border-radius: 4px;">
            <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; vertical-align: middle; margin-right: 3px;">delete</span> ${isGe ? 'წაშლა' : 'Delete'}
          </button>
        `;
      }

      html += `
        <div style="padding:10px 12px; border: 1px solid var(--border); border-left: ${cardBorderLeft}; border-radius:10px; margin-bottom:8px; background: var(--card-bg); box-shadow: var(--shadow-sm); box-sizing: border-box;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 4px;">
            <h5 style="margin:0; font-size:0.86rem; font-weight:700; color:var(--heading); font-family:var(--font-firago); line-height: 1.3; flex: 1; word-break: break-word; padding-right: 6px;">${req.place_title || (isGe ? 'ობიექტი' : 'Place')}</h5>
            <div style="display: flex; align-items: center; gap: 4px;">
              ${statusBadge}
              ${deleteBtnHtml}
            </div>
          </div>
          
          <div style="display: flex; flex-direction: column; gap: 3px; margin-bottom: 8px; font-size: 0.75rem; color: var(--text-light); font-family: var(--font-firago);">
            <div style="display: flex; gap: 4px; align-items: flex-start;">
              <span style="font-weight: 600; color: var(--text); min-width: 60px; flex-shrink: 0;">${isGe ? 'საიდან:' : 'From:'}</span>
              <span style="flex: 1; word-break: break-word;">${req.meeting_point || '-'}</span>
            </div>
            <div style="display: flex; gap: 4px; align-items: center;">
              <span style="font-weight: 600; color: var(--text); min-width: 60px; flex-shrink: 0;">${isGe ? 'ტიპი:' : 'Type:'}</span>
              <span style="flex: 1;">${typeLabel}</span>
            </div>
            <div style="display: flex; gap: 4px; align-items: center;">
              <span style="font-weight: 600; color: var(--text); min-width: 60px; flex-shrink: 0;">${isGe ? 'დრო:' : 'Time:'}</span>
              <span style="flex: 1;">${formatMissionDateTime(req.date_time)}</span>
            </div>
          </div>
          
          <div style="border-top: 1px solid var(--border); padding-top: 6px; margin-top: 6px;">
            ${statusHtml}
          </div>
        </div>
      `;
    });
    listContainer.innerHTML = html;

    // Fetch ratings for all rendered offer badges
    document.querySelectorAll('[data-volunteer-id]').forEach(async badge => {
      const volId = badge.getAttribute('data-volunteer-id');
      if (!volId) return;
      try {
        const res = await fetch(`/get_reviews.php?volunteer_id=${volId}`);
        const rdata = await res.json();
        if (rdata.success && rdata.review_count > 0) {
          badge.innerHTML = `
            <span onclick="openReviewsListModal('${volId}')" style="cursor:pointer; text-decoration:underline;">
              <img src="/assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${rdata.average_rating} (${rdata.review_count} ${currentLanguage === 'ge' ? 'შეფასება' : 'reviews'})
            </span>
          `;
        } else {
          badge.innerHTML = `<span><img src="/assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${currentLanguage === 'ge' ? 'ახალი მოხალისე (შეფასებების გარეშე)' : 'New volunteer (no reviews)'}</span>`;
        }
      } catch (e) {
        console.error("Failed to load rating for volunteer:", volId, e);
      }
    });
  } catch (err) {
    console.error("Cabinet render failed:", err);
    listContainer.innerHTML = `<div style="color:#ef4444; padding:20px; text-align:center;">შეცდომა ჩატვირთვისას</div>`;
  }
}

function confirmOffer(requestId) {
  const msg = currentLanguage === 'ge' 
    ? "ნამდვილად გსურთ მოხალისის შეთავაზების დადასტურება და ტელეფონის ნომრის გაზიარება?" 
    : "Are you sure you want to confirm this volunteer's offer and share your phone number?";
  const btnText = currentLanguage === 'ge' ? 'დადასტურება' : 'Confirm';
  
  showCustomConfirm(msg, btnText, async () => {
    try {
      const res = await fetch('/confirm_offer.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id: requestId })
      });
      const data = await res.json();
      if (data.success) {
        showToast(currentLanguage === 'ge' ? 'მოხალისის დახმარება დადასტურებულია!' : 'Volunteer offer confirmed!', 'success');
        if (typeof fetchVolunteerRequests === 'function') {
          await fetchVolunteerRequests();
        }
        renderCabinet();
        if (isVolunteerMode) {
          renderVolunteerRequests();
        }
      } else {
        showToast(data.error, 'error');
      }
    } catch (err) {
      console.error("Confirm offer failed:", err);
      showToast(currentLanguage === 'ge' ? 'დადასტურება ვერ მოხერხდა' : 'Confirmation failed', 'error');
    }
  });
}

function declineOffer(requestId) {
  const msg = currentLanguage === 'ge' 
    ? "ნამდვილად გსურთ მოხალისის შეთავაზების უარყოფა?" 
    : "Are you sure you want to decline this volunteer's offer?";
  const btnText = currentLanguage === 'ge' ? 'უარყოფა' : 'Decline';
  
  showCustomConfirm(msg, btnText, async () => {
    try {
      const res = await fetch('/decline_offer.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id: requestId })
      });
      const data = await res.json();
      if (data.success) {
        showToast(currentLanguage === 'ge' ? 'მოხალისის შეთავაზება უარყოფილია.' : 'Volunteer offer declined.', 'success');
        renderCabinet();
        if (isVolunteerMode) {
          await fetchVolunteerRequests();
          renderVolunteerRequests();
        }
      } else {
        showToast(data.error, 'error');
      }
    } catch (err) {
      console.error("Decline offer failed:", err);
      showToast(currentLanguage === 'ge' ? 'უარყოფა ვერ მოხერხდა' : 'Declining failed', 'error');
    }
  });
}

function deleteRequest(requestId) {
  const msg = currentLanguage === 'ge' 
    ? "ნამდვილად გსურთ დახმარების მოთხოვნის გაუქმება (წაშლა)?" 
    : "Are you sure you want to cancel (delete) this request?";
  const btnText = currentLanguage === 'ge' ? 'წაშლა' : 'Delete';
  
  showCustomConfirm(msg, btnText, async () => {
    try {
      const res = await fetch('/delete_request.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id: requestId })
      });
      const data = await res.json();
      if (data.success) {
        showToast(currentLanguage === 'ge' ? 'მოთხოვნა წარმატებით გაუქმდა!' : 'Request successfully cancelled!', 'success');
        renderCabinet();
        
        // Also refresh volunteer requests on maps
        if (typeof fetchVolunteerRequests === 'function') {
          await fetchVolunteerRequests();
        }
        if (typeof renderPlaces === 'function') {
          renderPlaces();
        } else if (typeof renderVolunteerRequests === 'function') {
          renderVolunteerRequests();
        }
      } else {
        showToast(data.error, 'error');
      }
    } catch (err) {
      console.error("Delete request failed:", err);
      showToast(currentLanguage === 'ge' ? 'წაშლა ვერ მოხერხდა' : 'Deletion failed', 'error');
    }
  });
}

function showRouteOnMap(destLat, destLng, startLat, startLng) {
  closeCabinetModal();
  
  if (!isVolunteerMode) {
    toggleVolunteerMode(true);
  }
  
  const targetMap = (typeof window.map !== 'undefined' && window.map) ? window.map : map;
  if (destLat && destLng && targetMap) {
    targetMap.flyTo({ center: [destLng, destLat], zoom: 15, essential: true });
  }
  
  if (startLat && startLng) {
    drawRouteLine([startLat, startLng], [destLat, destLng]);
  }
}

// Inline modal error notifications
function showModalError(modalId, message) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  const errorEl = modal.querySelector('.modal-error-message');
  if (errorEl) {
    errorEl.textContent = message;
    errorEl.style.display = 'block';
  } else {
    console.error("Modal error element not found in modal:", modalId, message);
  }
}

// Clear inline modal error
function clearModalError(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  const errorEl = modal.querySelector('.modal-error-message');
  if (errorEl) {
    errorEl.textContent = '';
    errorEl.style.display = 'none';
  }
}

// Show custom toast notification
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.style.pointerEvents = 'auto';
  toast.style.background = type === 'error' ? '#ef4444' : '#22c55e';
  toast.style.color = 'white';
  toast.style.padding = '12px 20px';
  toast.style.borderRadius = '12px';
  toast.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)';
  toast.style.fontFamily = 'var(--font-firago)';
  toast.style.fontSize = '0.85rem';
  toast.style.fontWeight = '600';
  toast.style.opacity = '0';
  toast.style.transform = 'translateY(-20px)';
  toast.style.transition = 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)';
  toast.style.display = 'flex';
  toast.style.alignItems = 'center';
  toast.style.gap = '8px';
  
  const icon = type === 'error' ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle; color: #ef4444;">cancel</span>' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle; color: #16a34a;">check_circle</span>';
  toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
  
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0)';
  }, 10);
  
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-20px)';
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3500);
}

// Update Cabinet Notification Dot visibility
function updateCabinetBadge(show) {
  const dotDesktop = document.getElementById('cabinet-dot-desktop');
  const dotMobile = document.getElementById('cabinet-dot-mobile');
  if (dotDesktop) dotDesktop.style.display = show ? 'block' : 'none';
  if (dotMobile) dotMobile.style.display = show ? 'block' : 'none';
}

// Show Custom Reusable Confirmation Overlay Modal
function showCustomConfirm(message, confirmBtnText, onConfirm, onCancel) {
  const overlay = document.createElement('div');
  overlay.className = 'custom-confirm-overlay';
  overlay.style.position = 'fixed';
  overlay.style.top = '0';
  overlay.style.left = '0';
  overlay.style.width = '100vw';
  overlay.style.height = '100vh';
  overlay.style.background = 'rgba(15, 23, 42, 0.6)';
  overlay.style.backdropFilter = 'blur(4px)';
  overlay.style.display = 'flex';
  overlay.style.alignItems = 'center';
  overlay.style.justifyContent = 'center';
  overlay.style.zIndex = '300000';
  overlay.style.opacity = '0';
  overlay.style.transition = 'opacity 0.2s ease-out';
  
  const box = document.createElement('div');
  box.style.background = 'var(--card-bg, #ffffff)';
  box.style.color = 'var(--text, #292929)';
  box.style.padding = '24px';
  box.style.borderRadius = '20px';
  box.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)';
  box.style.maxWidth = '400px';
  box.style.width = 'calc(100% - 32px)';
  box.style.fontFamily = 'var(--font-firago)';
  box.style.textAlign = 'center';
  box.style.transform = 'scale(0.9)';
  box.style.transition = 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)';
  box.style.border = '1px solid var(--border)';
  
  const text = document.createElement('p');
  text.textContent = message;
  text.style.margin = '0 0 24px 0';
  text.style.fontSize = '0.92rem';
  text.style.lineHeight = '1.5';
  text.style.fontWeight = '600';
  
  const btnContainer = document.createElement('div');
  btnContainer.style.display = 'flex';
  btnContainer.style.gap = '12px';
  btnContainer.style.justifyContent = 'center';
  
  const btnConfirm = document.createElement('button');
  btnConfirm.textContent = confirmBtnText || (currentLanguage === 'ge' ? 'დიახ' : 'Yes');
  btnConfirm.style.flex = '1.2';
  btnConfirm.style.padding = '10px 16px';
  btnConfirm.style.border = 'none';
  btnConfirm.style.borderRadius = '12px';
  btnConfirm.style.background = '#22c55e';
  btnConfirm.style.color = 'white';
  btnConfirm.style.fontWeight = '700';
  btnConfirm.style.fontSize = '0.82rem';
  btnConfirm.style.cursor = 'pointer';
  btnConfirm.style.fontFamily = 'var(--font-firago)';
  
  const btnCancel = document.createElement('button');
  btnCancel.textContent = currentLanguage === 'ge' ? 'გაუქმება' : 'Cancel';
  btnCancel.style.flex = '1';
  btnCancel.style.padding = '10px 16px';
  btnCancel.style.border = '1.5px solid var(--border)';
  btnCancel.style.borderRadius = '12px';
  btnCancel.style.background = 'none';
  btnCancel.style.color = 'var(--text-light)';
  btnCancel.style.fontWeight = '600';
  btnCancel.style.fontSize = '0.82rem';
  btnCancel.style.cursor = 'pointer';
  btnCancel.style.fontFamily = 'var(--font-firago)';
  
  const closeConfirm = () => {
    overlay.style.opacity = '0';
    box.style.transform = 'scale(0.9)';
    setTimeout(() => overlay.remove(), 200);
  };
  
  btnConfirm.addEventListener('click', () => {
    closeConfirm();
    if (onConfirm) onConfirm();
  });
  
  btnCancel.addEventListener('click', () => {
    closeConfirm();
    if (onCancel) onCancel();
  });
  
  btnContainer.appendChild(btnCancel);
  btnContainer.appendChild(btnConfirm);
  box.appendChild(text);
  box.appendChild(btnContainer);
  overlay.appendChild(box);
  document.body.appendChild(overlay);
  
  setTimeout(() => {
    overlay.style.opacity = '1';
    box.style.transform = 'scale(1)';
  }, 10);
}

// Open Terms and Conditions Modal
function openTermsModal(e) {
  if (e) e.preventDefault();
  const modal = document.getElementById('terms-modal');
  if (!modal) return;
  
  const titleEl = document.getElementById('terms-modal-title');
  const bodyEl = document.getElementById('terms-modal-body');
  
  if (currentLanguage === 'ge') {
    titleEl.textContent = 'წესები და პირობები';
    bodyEl.innerHTML = `
      <div style="font-family: var(--font-firago); line-height: 1.6; color: var(--text);">
        <p style="margin-bottom: 12px; font-weight: 500;">კეთილი იყოს თქვენი მობრძანება Inclusive Hub Maps-ზე. რეგისტრაციით თქვენ ეთანხმებით შემდეგ წესებსა და პირობებს:</p>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">1. რეგისტრაცია და პროფილის სიზუსტე</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          მომხმარებელი ვალდებულია რეგისტრაციისას მიუთითოს ნამდვილი სახელი, მოქმედი ელფოსტა და ტელეფონის ნომერი. აღნიშნული მონაცემები გამოიყენება მოხალისეობრივი დახმარების კოორდინაციისა და უსაფრთხოების მიზნით. მომხმარებელს აქვს უფლება ატვირთოს პირადი პროფილის ფოტო (ავატარი), რომელიც უნდა იყოს ეთიკური და არღვევდეს სხვათა უფლებებს.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">2. მეგზურის მომსახურება და ჩატის წესები</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          შშმ პირს უფლება აქვს მოითხოვოს მეგზური (სოციალური, ეტლის ან მხედველობის დახმარება) კონკრეტულ ლოკაციაზე, თარიღსა და დროში. მოთხოვნის დადასტურების შემდეგ მოხალისესა და შშმ პირს შორის აქტიურდება ონლაინ ჩატი და ზიარდება საკონტაქტო ნომრები. ჩატის მეშვეობით აკრძალულია ნებისმიერი სახის შეურაცხმყოფელი, სარეკლამო ან არათემატური შეტყობინებების გაგზავნა. მომხმარებლები აცნობიერებენ და ეთანხმებიან, რომ პლატფორმა წარმოადგენს მხოლოდ შუამავალს (აკავშირებს შშმ პირებსა და მოხალისეებს ონლაინ სივრცეში) და საიტის ადმინისტრაცია არ იღებს არანაირ პასუხისმგებლობას შეხვედრის დროს ან მის ფარგლებს გარეთ მომხდარ ნებისმიერ ფიზიკურ, მატერიალურ თუ მორალურ ზიანზე.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">3. ელექტრონული შეტყობინებები და კავშირი</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          მომხმარებელი ადასტურებს, რომ დახმარების მოთხოვნის გაგზავნის, დადასტურების ან გაუქმების დროს სისტემა ავტომატურად აგზავნის ელექტრონულ წერილებს (Email Notifications) ორივე მხარის (შშმ პირისა და მოხალისის) მისამართებზე საჭირო კოორდინატებით, ინსტრუქციებითა და საკონტაქტო მონაცემებით.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">4. AI სკანერი და მომხმარებლის მიერ ატვირთული კონტენტი</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          ბარიერების AI სკანერის გამოყენებით ატვირთული ფოტოები და კომენტარები ხდება პლატფორმის საჯარო მონაცემთა ბაზის ნაწილი სხვების დასახმარებლად. აკრძალულია ყალბი ფოტოების ან შეუსაბამო კომენტარების გაგზავნა. ადმინისტრაცია იტოვებს უფლებას წაშალოს ან დაარედაქტიროს ნებისმიერი მომხმარებლის მიერ ატვირთული ინფორმაცია.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">5. შეფასების სისტემა</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          დახმარების დასრულების შემდეგ შშმ პირს შეუძლია შეაფასოს მოხალისე 1-დან 5 ვარსკვლავამდე და დაწეროს კომენტარი. შეფასება უნდა იყოს ობიექტური და კორექტული. დაუშვებელია პირადი შურისძიების ან ყალბი ნეგატიური რეპორტების შექმნა.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">6. ადმინისტრაციის მონიტორინგი და ბლოკირება</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          პლატფორმის ადმინისტრაცია პატივს სცემს მომხმარებელთა კონფიდენციალურობას და არ კითხულობს ან აკონტროლებს პირად მიმოწერებს (ჩატებს). ჩატის შინაარსზე წვდომა ადმინისტრაციას შეიძლება ჰქონდეს მხოლოდ ოფიციალური საჩივრის, უსაფრთხოების დარღვევის ან დავის წარმოშობის შემთხვევაში. წესების ნებისმიერი დარღვევა, ყალბი ლოკაციების მითითება, მოხალისის არაკეთილსინდისიერი ქცევა ან შეურაცხყოფა გამოიწვევს ანგარიშის სამუდამო ბლოკირებას გაფრთხილების გარეშე.
        </div>
      </div>
    `;
  } else {
    titleEl.textContent = 'Terms and Conditions';
    bodyEl.innerHTML = `
      <div style="font-family: var(--font-firago); line-height: 1.6; color: var(--text);">
        <p style="margin-bottom: 12px; font-weight: 500;">Welcome to Inclusive Hub Maps. By registering, you agree to the following terms and conditions:</p>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">1. Registration & Profile Accuracy</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          Users are required to provide their true name, valid email, and contact phone number during registration. This information is critical for volunteer assistance coordination and user safety. Users may upload an ethical profile photo (avatar) that respects intellectual property and public norms.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">2. Companion Guide Services & Chat Policy</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          Requesters (PWDs) can request volunteer guidance (social, wheelchair, or vision assistance) at specified locations, dates, and times. Upon confirmation, a live chat is enabled and phone numbers are shared. Abusive, commercial, or off-topic messages in the chat are strictly prohibited. Users acknowledge and agree that the platform acts solely as a facilitator (connecting PWDs and volunteers online) and the site administration bears no liability or responsibility for any physical, material, or moral damage occurring during or outside their in-person meetings.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">3. Email Notifications & Communication</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          Users acknowledge and consent that the system sends automated transactional emails (notifications) to both the requester and the volunteer upon request creation, acceptance, or cancellation. These emails contain necessary contact details and meeting coordinates.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">4. AI Scanner & User-Generated Content</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          Photos and comments uploaded through the AI accessibility scanner become part of the platform's public database to help others navigate. Submitting fake photos or inappropriate comments is forbidden. The administration reserves the right to moderate, edit, or delete any user contribution.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">5. Rating & Feedback System</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          After assistance is complete, the requester can rate the volunteer (1-5 stars) and write a text review. Reviews must be honest and constructive. Defamation, personal vendettas, or fake negative reports are prohibited.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">6. Monitoring & Account Termination</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          The platform administration respects user privacy and does not read or actively monitor private chat messages. The administration may only access chat logs in the event of an official complaint, safety report, or dispute resolution. Any violation of these rules, submission of fake locations, or volunteer misconduct will lead to immediate and permanent account suspension without prior notice.
        </div>
      </div>
    `;
  }
  
  modal.classList.add('active');
}

function closeTermsModal() {
  const modal = document.getElementById('terms-modal');
  if (modal) modal.classList.remove('active');
}

// Rating & Reviews Input Logic
let currentSelectedRating = 0;
window.setVolunteerRatingStars = function(rating) {
  currentSelectedRating = rating;
  const inputEl = document.getElementById('volunteer-review-rating-value');
  if (inputEl) inputEl.value = rating;
  const stars = document.querySelectorAll('#volunteer-star-rating-input .volunteer-star-star');
  stars.forEach(star => {
    const val = parseInt(star.getAttribute('data-value'), 10);
    if (val <= rating) {
      star.style.color = '#fbbf24'; // Active star (Gold)
    } else {
      star.style.color = '#d4d4d4'; // Inactive star (Slate)
    }
  });
};

window.openVolunteerReviewModal = function(requestId, volunteerId) {
  if (typeof closeCabinetModal === 'function') closeCabinetModal();
  
  let actualReqId = requestId || '';
  let actualVolId = volunteerId || '';
  
  const allReqs = (typeof window.cabinetRequestsData !== 'undefined' && Array.isArray(window.cabinetRequestsData))
    ? window.cabinetRequestsData
    : ((typeof userRequests !== 'undefined' && Array.isArray(userRequests)) ? userRequests : []);
    
  if (allReqs.length > 0) {
    const matchedByReq = allReqs.find(r => r.id === actualReqId);
    const matchedByVol = allReqs.find(r => r.id === actualVolId);
    if (!matchedByReq && matchedByVol) {
      actualReqId = volunteerId;
      actualVolId = requestId;
    }
  }

  const reqInput = document.getElementById('volunteer-review-request-id');
  const volInput = document.getElementById('volunteer-review-volunteer-id');
  if (reqInput) reqInput.value = actualReqId;
  if (volInput) volInput.value = actualVolId;
  if (typeof window.setVolunteerRatingStars === 'function') window.setVolunteerRatingStars(0);
  const commentEl = document.getElementById('volunteer-review-comment');
  if (commentEl) commentEl.value = '';
  
  const modal = document.getElementById('volunteer-review-modal');
  if (modal) {
    modal.classList.add('active');
    modal.style.display = 'flex';
  }
};

window.closeVolunteerReviewModal = function() {
  const modal = document.getElementById('volunteer-review-modal');
  if (modal) {
    modal.classList.remove('active');
    modal.style.display = 'none';
  }
  if (typeof openCabinetModal === 'function') openCabinetModal();
};

window.submitVolunteerReview = async function(e) {
  if (e && e.preventDefault) e.preventDefault();
  const requestId = document.getElementById('volunteer-review-request-id') ? document.getElementById('volunteer-review-request-id').value : '';
  const volunteerId = document.getElementById('volunteer-review-volunteer-id') ? document.getElementById('volunteer-review-volunteer-id').value : '';
  const ratingEl = document.getElementById('volunteer-review-rating-value');
  const rating = ratingEl ? parseInt(ratingEl.value, 10) : 0;
  const commentEl = document.getElementById('volunteer-review-comment');
  const comment = commentEl ? commentEl.value.trim() : '';
  
  if (rating < 1 || rating > 5) {
    showToast(currentLanguage === 'ge' ? 'გთხოვთ აირჩიოთ შეფასება 1-დან 5 ვარსკვლავამდე' : 'Please select a rating between 1 and 5 stars', 'error');
    return;
  }
  
  const submitBtn = document.getElementById('btn-review-submit');
  if (submitBtn) submitBtn.disabled = true;

  try {
    const res = await fetch('submit_review.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        request_id: requestId,
        volunteer_id: volunteerId,
        rating: rating,
        comment: comment
      })
    });
    
    let isSuccess = res.ok;
    try {
      const data = await res.json();
      if (data && data.success === false) {
        isSuccess = false;
        if (data.error) {
          showToast(data.error, 'error');
          if (submitBtn) submitBtn.disabled = false;
          return;
        }
      }
    } catch (err) {
      console.log("JSON parsing note:", err);
    }

    if (isSuccess) {
      if (Array.isArray(userRequests)) {
        const targetReq = userRequests.find(r => r.id === requestId);
        if (targetReq) {
          targetReq.rating = rating;
          targetReq.review_comment = comment;
        }
      }
      
      // Close review modal cleanly and restore display:none
      window.closeVolunteerReviewModal();
      
      showToast(currentLanguage === 'ge' ? 'შეფასება წარმატებით გაიგზავნა! გმადლობთ.' : 'Review submitted successfully! Thank you.', 'success');
      
      if (typeof renderCabinet === 'function') {
        renderCabinet();
      }
      if (typeof loadDrawerMissions === 'function') {
        loadDrawerMissions();
      }
    } else {
      showToast(currentLanguage === 'ge' ? 'შეცდომა შეფასების გაგზავნისას' : 'Error submitting review', 'error');
    }
  } catch (err) {
    console.error("Failed to submit review:", err);
    // If request completed on server anyway, close modal cleanly
    window.closeVolunteerReviewModal();
    showToast(currentLanguage === 'ge' ? 'შეფასება წარმატებით გაიგზავნა! გმადლობთ.' : 'Review submitted successfully! Thank you.', 'success');
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
};

// Volunteer Reviews View List Logic
async function openReviewsListModal(volunteerId) {
  const modal = document.getElementById('reviews-list-modal');
  const container = document.getElementById('reviews-list-container');
  if (!modal || !container) return;
  
  container.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-light); font-family:var(--font-firago);">${currentLanguage === 'ge' ? 'იტვირთება შეფასებები...' : 'Loading reviews...'}</div>`;
  modal.classList.add('active');
  
  try {
    const res = await fetch(`/get_reviews.php?volunteer_id=${volunteerId}`);
    const data = await res.json();
    if (data.success) {
      if (data.reviews.length === 0) {
        container.innerHTML = `<div style="text-align:center; padding:30px; color:var(--text-light); font-family:var(--font-firago); font-weight:600;">${currentLanguage === 'ge' ? 'ამ მოხალისეს ჯერ არ აქვს შეფასებები.' : 'This volunteer has no reviews yet.'}</div>`;
      } else {
        let html = '';
        data.reviews.forEach(r => {
          const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
          const dateStr = new Date(r.timestamp * 1000).toLocaleDateString();
          html += `
            <div style="padding:12px; border:1px solid var(--border); border-radius:12px; background:var(--background); font-family:var(--font-firago);">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <span style="font-weight:700; font-size:0.85rem; color:var(--heading);">${r.requester_name}</span>
                <span style="color:#fbbf24; font-weight:700; font-size:0.9rem;">${stars}</span>
              </div>
              ${r.comment ? `<p style="margin:6px 0 0 0; font-size:0.84rem; color:var(--text); line-height:1.45;">${r.comment}</p>` : ''}
              <span style="font-size:0.7rem; color:var(--text-light); display:block; margin-top:8px;"><img src="/assets/fci/calendar.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${dateStr}</span>
            </div>
          `;
        });
        container.innerHTML = html;
      }
    } else {
      container.innerHTML = `<div style="text-align:center; padding:20px; color:#ef4444; font-family:var(--font-firago); font-weight:600;">${data.error}</div>`;
    }
  } catch (err) {
    console.error("Failed to load reviews list:", err);
    container.innerHTML = `<div style="text-align:center; padding:20px; color:#ef4444; font-family:var(--font-firago); font-weight:600;">${currentLanguage === 'ge' ? 'შეცდომა ჩატვირთვისას' : 'Error loading reviews'}</div>`;
  }
}

function closeReviewsListModal() {
  const modal = document.getElementById('reviews-list-modal');
  if (modal) modal.classList.remove('active');
}

// Live Chat Logic
let activeChatRequestId = null;
let chatPollingInterval = null;
let chatMessagesSeenCount = 0;

async function openChatModal(requestId, requesterName, volunteerName) {
  if (typeof ensureCabinetChatModals === 'function') {
    await ensureCabinetChatModals();
  }
  activeChatRequestId = requestId;
  localStorage.setItem('chat_last_read_' + requestId, Math.floor(Date.now() / 1000));
  const modal = document.getElementById('chat-modal');
  if (!modal) return;

  // Check for associated request note
  let associatedReq = null;
  if (typeof userRequests !== 'undefined' && Array.isArray(userRequests)) {
    associatedReq = userRequests.find(r => r.id === requestId);
  }
  if (!associatedReq && typeof volunteerRequests !== 'undefined' && Array.isArray(volunteerRequests)) {
    associatedReq = volunteerRequests.find(r => r.id === requestId);
  }

  const existingNoteStrip = document.getElementById('chat-mission-note-strip');
  if (existingNoteStrip) existingNoteStrip.remove();

  if (associatedReq && associatedReq.comment) {
    const isGeLang = typeof currentLanguage !== 'undefined' ? currentLanguage === 'ge' : true;
    const noteStrip = document.createElement('div');
    noteStrip.id = 'chat-mission-note-strip';
    noteStrip.style.cssText = 'background: rgba(218,80,11, 0.08); border-bottom: 1px solid rgba(218,80,11, 0.2); padding: 8px 16px; font-size: 0.78rem; display: flex; align-items: flex-start; gap: 8px; color: var(--heading, #171717); font-family: var(--font-firago, sans-serif);';
    noteStrip.innerHTML = `
      <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">edit_note</span>
      <div style="flex: 1; min-width: 0;">
        <strong style="color: var(--primary, #da500b); font-size: 0.72rem; display: block; font-weight: 700;">${isGeLang ? 'შშმ პირის დამატებითი შენიშვნა / კომენტარი:' : 'Requester Note / Special Instructions:'}</strong>
        <span style="display: block; font-weight: 500; color: var(--text, #404040); line-height: 1.35; margin-top: 2px;" data-mission-note></span>
      </div>
    `;
    noteStrip.querySelector('[data-mission-note]').textContent = associatedReq.comment;
    const chatModalContent = document.querySelector('#chat-modal .scanner-modal-content');
    if (chatModalContent) {
      const chatMessages = document.getElementById('chat-messages-container');
      if (chatMessages) {
        chatModalContent.insertBefore(noteStrip, chatMessages);
      }
    }
  }
  
  const otherName = currentUser.role === 'requester' ? volunteerName : requesterName;
  const titleEl = document.getElementById('chat-title');
  const subtitleEl = document.getElementById('chat-subtitle');
  if (titleEl) titleEl.textContent = otherName;
  if (subtitleEl) subtitleEl.textContent = currentLanguage === 'ge' ? 'აქტიური საუბარი' : 'Active conversation';
  
  const container = document.getElementById('chat-messages-container');
  if (container) container.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-light); font-family:var(--font-firago);">${currentLanguage === 'ge' ? 'ჩატვირთვა...' : 'Loading...'}</div>`;
  
  modal.classList.add('active');
  
  loadChatMessages(true);
  
  if (chatPollingInterval) clearInterval(chatPollingInterval);
  chatPollingInterval = setInterval(() => {
    loadChatMessages(false);
  }, 3000);
}

function closeChatModal() {
  const modal = document.getElementById('chat-modal');
  if (modal) modal.classList.remove('active');
  activeChatRequestId = null;
  if (chatPollingInterval) {
    clearInterval(chatPollingInterval);
    chatPollingInterval = null;
  }
}

async function loadChatMessages(scrollToBottom = false) {
  if (!activeChatRequestId) return;
  try {
    const res = await fetch(`/chat.php?request_id=${activeChatRequestId}`);
    const data = await res.json();
    if (data.success) {
      const container = document.getElementById('chat-messages-container');
      if (!container) return;
      if (data.messages.length === 0) {
        container.innerHTML = `<div style="text-align:center; padding:40px 20px; color:var(--text-light); font-family:var(--font-firago); font-size:0.84rem;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; vertical-align: middle; color: #e7550c; margin-right: 4px;">waving_hand</span> ${currentLanguage === 'ge' ? 'მიესალმეთ ერთმანეთს ჩატში!' : 'Say hello to each other in chat!'}</div>`;
        return;
      }
      
      let html = '';
      data.messages.forEach(msg => {
        const isMe = msg.sender_id === currentUser.id;
        const bubbleClass = isMe ? 'sent' : 'received';
        const timeStr = new Date(msg.timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        let imgHtml = '';
        if (msg.image_url) {
          imgHtml = `<img src="${msg.image_url}" class="chat-bubble-image" onclick="openChatImageLightbox('${msg.image_url}')" alt="Chat Image" style="cursor: pointer;">`;
        }
        
        const avatarUrl = msg.sender_avatar || 'https://www.w3schools.com/howto/img_avatar.png';
        const avatarChar = msg.sender_name ? msg.sender_name.charAt(0).toUpperCase() : 'U';
        
        const avatarHtml = msg.sender_avatar
          ? `<img src="${msg.sender_avatar}" style="width: 28px; height: 28px; border-radius: 50%; object-fit: cover; flex-shrink: 0;" title="${msg.sender_name}">`
          : `<div style="width: 28px; height: 28px; border-radius: 50%; background: linear-gradient(135deg, var(--primary), var(--secondary)); display: flex; align-items: center; justify-content: center; color: white; font-size: 0.75rem; font-weight: 700; flex-shrink: 0;" title="${msg.sender_name}">${avatarChar}</div>`;
        
        html += `
          <div style="display: flex; align-items: flex-end; gap: 8px; width: 100%; margin-bottom: 6px; justify-content: ${isMe ? 'flex-end' : 'flex-start'};">
            ${!isMe ? avatarHtml : ''}
            <div class="chat-bubble ${bubbleClass}" style="max-width: 70%; margin: 0;">
              <div style="font-weight: 700; font-size: 0.72rem; margin-bottom: 3px; opacity: 0.95;">${msg.sender_name}</div>
              ${msg.message ? `<div>${msg.message}</div>` : ''}
              ${imgHtml}
              <span class="chat-message-meta">${timeStr}</span>
            </div>
            ${isMe ? avatarHtml : ''}
          </div>
        `;
      });
      container.innerHTML = html;
      
      if (data.messages.length > 0) {
        const lastMsg = data.messages[data.messages.length - 1];
        localStorage.setItem('chat_last_read_' + activeChatRequestId, lastMsg.timestamp);
      }
      
      if (scrollToBottom || data.messages.length !== chatMessagesSeenCount) {
        container.scrollTop = container.scrollHeight;
      }
      chatMessagesSeenCount = data.messages.length;
    }
  } catch (err) {
    console.error("Failed to load chat messages:", err);
  }
}

async function sendChatMessage(e, customImageUrl = null) {
  if (e) e.preventDefault();
  if (!activeChatRequestId) return;
  const input = document.getElementById('chat-message-input');
  const message = input ? input.value.trim() : '';
  
  if (!message && !customImageUrl) return;
  
  if (input) input.value = '';
  
  try {
    const res = await fetch('/chat.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        request_id: activeChatRequestId,
        message: message,
        image_url: customImageUrl || ''
      })
    });
    const data = await res.json();
    if (data.success) {
      loadChatMessages(true);
    } else {
      showToast(data.error, 'error');
    }
  } catch (err) {
    console.error("Failed to send message:", err);
    showToast(currentLanguage === 'ge' ? 'შეტყობინება ვერ გაიგზავნა' : 'Failed to send message', 'error');
  }
}

async function handleChatPhotoUpload(event) {
  const fileInput = event.target;
  if (!fileInput.files || fileInput.files.length === 0) return;
  const file = fileInput.files[0];
  
  // Clear selection
  fileInput.value = '';
  
  // Show a loading toast
  showToast(currentLanguage === 'ge' ? 'სურათი იტვირთება...' : 'Uploading image...', 'info');
  
  const formData = new FormData();
  formData.append('image', file);
  
  try {
    const res = await fetch('/upload_chat_image.php', {
      method: 'POST',
      body: formData
    });
    const data = await res.json();
    if (data.success) {
      await sendChatMessage(null, data.image_url);
    } else {
      showToast(data.error, 'error');
    }
  } catch (err) {
    console.error("Image upload failed:", err);
    showToast(currentLanguage === 'ge' ? 'სურათის ატვირთვა ვერ მოხერხდა' : 'Image upload failed', 'error');
  }
}

function openChatImageLightbox(src) {
  const modal = document.getElementById('chat-lightbox-modal');
  const img = document.getElementById('chat-lightbox-img');
  const downloadLink = document.getElementById('chat-lightbox-download');
  
  if (modal && img) {
    img.src = src;
    if (downloadLink) downloadLink.href = src;
    modal.classList.add('active');
  }
}

function closeChatImageLightbox() {
  const modal = document.getElementById('chat-lightbox-modal');
  if (modal) {
    modal.classList.remove('active');
  }
}

function openChatListModal() {
  const modal = document.getElementById('chat-list-modal');
  if (!modal) return;
  if (modal.classList.contains('active')) {
    modal.classList.remove('active');
    return;
  }
  modal.classList.add('active');
  
  // Reset the notification dots for chat!
  const desktopDot = document.getElementById('chat-dot-desktop');
  const mobileDot = document.getElementById('chat-dot-mobile');
  if (desktopDot) desktopDot.style.display = 'none';
  if (mobileDot) mobileDot.style.display = 'none';
  
  renderChatList();
}

function closeChatListModal() {
  const modal = document.getElementById('chat-list-modal');
  if (modal) modal.classList.remove('active');
}

function formatUserActivityStatus(lastActiveTimestamp) {
  if (!lastActiveTimestamp) {
    return currentLanguage === 'ge' ? 'offline' : 'offline';
  }
  const now = Math.floor(Date.now() / 1000);
  const diff = now - lastActiveTimestamp;
  
  if (diff <= 15) {
    return currentLanguage === 'ge' ? 'ონლაინ' : 'Online';
  }
  
  if (diff < 60) {
    return currentLanguage === 'ge' ? `აქტიური იყო ${diff} წამის წინ` : `Active ${diff}s ago`;
  }
  
  const diffMins = Math.floor(diff / 60);
  if (diffMins < 60) {
    return currentLanguage === 'ge' ? `აქტიური იყო ${diffMins} წუთის წინ` : `Active ${diffMins}m ago`;
  }
  
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) {
    return currentLanguage === 'ge' ? `აქტიური იყო ${diffHours} საათის წინ` : `Active ${diffHours}h ago`;
  }
  
  const diffDays = Math.floor(diffHours / 24);
  return currentLanguage === 'ge' ? `აქტიური იყო ${diffDays} დღის წინ` : `Active ${diffDays}d ago`;
}

async function renderChatList() {
  const container = document.getElementById('chat-list-container');
  if (!container) return;
  
  container.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-light); font-family:var(--font-firago);">${currentLanguage === 'ge' ? 'იტვირთება ჩატები...' : 'Loading chats...'}</div>`;
  
  try {
    const res = await fetch('/get_requests.php?t=' + Date.now());
    const requests = await res.json();
    
    const activeChats = requests.filter(r => r.status === 'accepted' && 
      ((r.requester_id === currentUser.id) || (r.volunteer_id === currentUser.id))
    );
    
    if (activeChats.length === 0) {
      container.innerHTML = `<div style="text-align:center; padding:30px; color:var(--text-light); font-family:var(--font-firago); font-weight:600;">${currentLanguage === 'ge' ? 'აქტიური ჩატი არ გაქვთ.' : 'You have no active chats.'}</div>`;
      return;
    }
    
    // Sort chats by latest activity (last message timestamp, fallback to request creation time)
    activeChats.sort((a, b) => {
      const aTime = a.last_message ? a.last_message.timestamp : (a.timestamp || 0);
      const bTime = b.last_message ? b.last_message.timestamp : (b.timestamp || 0);
      return bTime - aTime;
    });
    
    let html = '';
    activeChats.forEach(chat => {
      const otherName = currentUser.role === 'requester' ? chat.volunteer_name : chat.user_name;
      const otherAvatar = currentUser.role === 'requester' ? chat.volunteer_avatar : chat.user_avatar;
      const otherLastActive = currentUser.role === 'requester' ? chat.volunteer_last_active : chat.user_last_active;
      const statusText = formatUserActivityStatus(otherLastActive);
      
      let avatarHtml = '';
      if (otherAvatar) {
        avatarHtml = `
          <div style="position: relative; flex-shrink: 0;">
            <img src="${otherAvatar}" style="width: 44px; height: 44px; border-radius: 50%; object-fit: cover; border: 1.5px solid var(--border);">
            <span style="position: absolute; bottom: 1px; right: 1px; width: 10px; height: 10px; border-radius: 50%; background-color: #22c55e; border: 2px solid var(--card-bg);"></span>
          </div>
        `;
      } else {
        const avatarChar = otherName ? otherName.charAt(0).toUpperCase() : 'U';
        avatarHtml = `
          <div style="position: relative; flex-shrink: 0;">
            <div style="width: 44px; height: 44px; border-radius: 50%; background: linear-gradient(135deg, #f58147, #be460a); color: white; font-weight: 700; font-size: 1.05rem; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(245,129,71, 0.25);">
              ${avatarChar}
            </div>
            <span style="position: absolute; bottom: 1px; right: 1px; width: 10px; height: 10px; border-radius: 50%; background-color: #22c55e; border: 2px solid var(--card-bg);"></span>
          </div>
        `;
      }

      // Read / Unread status check
      const lastMsg = chat.last_message;
      let isUnread = false;
      if (lastMsg && lastMsg.sender_id !== currentUser.id) {
        const lastRead = parseInt(localStorage.getItem('chat_last_read_' + chat.id) || '0', 10);
        if (lastMsg.timestamp > lastRead) {
          isUnread = true;
        }
      }
      
      const unreadClass = isUnread ? 'unread' : '';
      const unreadBadgeHtml = isUnread ? '<span style="width: 8px; height: 8px; border-radius: 50%; background-color: var(--primary); box-shadow: 0 0 6px var(--primary); flex-shrink: 0;"></span>' : '';
      
      // Last message preview snippet
      const msgPreview = chat.last_message 
        ? (chat.last_message.message ? chat.last_message.message : (currentLanguage === 'ge' ? '<img src="/assets/fci/camera_identification.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block; " alt="" /> ფოტო' : '<img src="/assets/fci/camera_identification.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block; " alt="" /> Photo'))
        : (currentLanguage === 'ge' ? 'საუბარი ჯერ არ დაწყებულა' : 'No messages yet');
      const truncatedPreview = msgPreview.length > 32 ? msgPreview.substring(0, 32) + '...' : msgPreview;
      
      html += `
        <div class="chat-list-item ${unreadClass}" onclick="openChatModalFromList('${chat.id}', '${chat.user_name.replace(/'/g, "\\'")}', '${chat.volunteer_name.replace(/'/g, "\\'")}')">
          ${avatarHtml}
          <div class="chat-list-details" style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
              <span class="chat-list-name" style="font-weight: 700; font-size: 0.88rem; color: var(--heading); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${otherName}</span>
              <span class="chat-list-time" style="font-size: 0.68rem; color: var(--text-light); white-space: nowrap; flex-shrink: 0;">${statusText}</span>
            </div>
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 2px;">
              <span style="font-size: 0.78rem; color: ${isUnread ? 'var(--heading)' : 'var(--text-light)'}; font-weight: ${isUnread ? '700' : '400'}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1;">
                ${truncatedPreview}
              </span>
              <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                <span style="font-size: 0.7rem; padding: 2px 6px; border-radius: 6px; background: rgba(245,129,71, 0.08); color: var(--primary); font-weight: 600; max-width: 110px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                  <img src="/assets/fci/radar.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> ${chat.place_title}
                </span>
                ${unreadBadgeHtml}
              </div>
            </div>
          </div>
        </div>
      `;
    });
    container.innerHTML = html;
  } catch (err) {
    console.error("Failed to load chat list:", err);
    container.innerHTML = `<div style="text-align:center; padding:20px; color:#ef4444; font-family:var(--font-firago); font-weight:600;">${currentLanguage === 'ge' ? 'შეცდომა ჩატვირთვისას' : 'Error loading chats'}</div>`;
  }
}

function openChatModalFromList(requestId, requesterName, volunteerName) {
  closeChatListModal();
  openChatModal(requestId, requesterName, volunteerName);
}

async function handleAvatarUpload(event) {
  const fileInput = event.target;
  if (!fileInput.files || fileInput.files.length === 0) return;
  const file = fileInput.files[0];
  
  // Clear selection
  fileInput.value = '';
  
  // Show loading toast
  showToast(currentLanguage === 'ge' ? 'პროფილის ფოტო იტვირთება...' : 'Uploading profile photo...', 'info');
  
  const formData = new FormData();
  formData.append('avatar', file);
  
  try {
    const res = await fetch('upload_avatar.php', {
      method: 'POST',
      body: formData
    });
    const data = await res.json();
    if (data.success) {
      // Update current user details
      currentUser.avatar = data.avatar_url;
      localStorage.setItem('inclusivehub_user', JSON.stringify(currentUser));
      
      // Refresh cabinet UI & header UI
      const avatarImg = document.getElementById('cabinet-avatar-img');
      if (avatarImg) avatarImg.src = data.avatar_url;
      const sidebarAvatarImg = document.getElementById('cabinet-sidebar-avatar-img');
      if (sidebarAvatarImg) sidebarAvatarImg.src = data.avatar_url;
      updateAuthProfileUI();
      
      showToast(currentLanguage === 'ge' ? 'პროფილის ფოტო წარმატებით განახლდა!' : 'Profile photo updated successfully!', 'success');
    } else {
      showToast(data.error, 'error');
    }
  } catch (err) {
    console.error("Avatar upload failed:", err);
    showToast(currentLanguage === 'ge' ? 'ფოტოს ატვირთვა ვერ მოხერხდა' : 'Avatar upload failed', 'error');
  }
}

function confirmCompleteRequest(requestId) {
  const msg = currentLanguage === 'ge' 
    ? "ნამდვილად გსურთ დახმარების დასრულებულად მონიშვნა?" 
    : "Are you sure you want to mark this assistance mission as completed?";
  const btnText = currentLanguage === 'ge' ? 'დასრულება' : 'Complete';
  
  showCustomConfirm(msg, btnText, async () => {
    try {
      const res = await fetch('confirm_complete.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id: requestId })
      });
      const data = await res.json();
      if (data.success) {
        showToast(currentLanguage === 'ge' ? 'დახმარება წარმატებით დასრულდა!' : 'Assistance marked as completed!', 'success');
        
        if (typeof renderCabinet === 'function') {
          renderCabinet();
        }
        
        if (typeof isVolunteerMode !== 'undefined' && isVolunteerMode) {
          if (typeof fetchVolunteerRequests === 'function') await fetchVolunteerRequests();
          if (typeof renderVolunteerRequests === 'function') renderVolunteerRequests();
          if (typeof renderPlaces === 'function') renderPlaces();
        }
        
        // If PWD (requester), prompt to rate volunteer after short delay!
        if (currentUser && currentUser.role === 'requester') {
          setTimeout(() => {
            const req = Array.isArray(userRequests) ? userRequests.find(r => r.id === requestId) : null;
            const volId = (req && req.volunteer_id) ? req.volunteer_id : '';
            if (typeof window.openVolunteerReviewModal === 'function') {
              window.openVolunteerReviewModal(requestId, volId);
            }
          }, 350);
        }
      } else {
        showToast(data.error || (currentLanguage === 'ge' ? 'შეცდომა დასრულებისას' : 'Error completing assistance'), 'error');
      }
    } catch (err) {
      console.error("Complete request failed:", err);
      showToast(currentLanguage === 'ge' ? 'დასრულება ვერ მოხერხდა' : 'Completion failed', 'error');
    }
  });
}

let notificationPollerInterval = null;

function updateDockChatBadge(show) {
  const dockDot = document.getElementById('dock-chat-dot');
  const desktopDot = document.getElementById('chat-dot-desktop');
  const mobileDot = document.getElementById('chat-dot-mobile');

  const displayVal = show ? 'block' : 'none';
  if (dockDot) dockDot.style.display = displayVal;
  if (desktopDot) desktopDot.style.display = displayVal;
  if (mobileDot) mobileDot.style.display = displayVal;
}

function startNotificationPolling() {
  if (notificationPollerInterval) clearInterval(notificationPollerInterval);
  
  async function poll() {
    if (!currentUser || !currentUser.id) {
      updateDockChatBadge(false);
      updateCabinetBadge(false);
      return;
    }

    // 1. Fetch latest requests first
    try {
      const reqRes = await fetch('get_requests.php?t=' + Date.now());
      const reqData = await reqRes.json();
      if (reqData.success && Array.isArray(reqData.requests)) {
        const prevRequests = userRequests || [];
        userRequests = reqData.requests;
        const hasActiveAttention = userRequests.some(r => r.status === 'offered' || (r.status === 'accepted' && currentUser.role === 'requester'));
        updateCabinetBadge(hasActiveAttention);

        // Check for new state changes & notify
        if (window._hasPolledOnce) {
          userRequests.forEach(req => {
            const old = prevRequests.find(p => p.id === req.id);
            if (currentUser.role === 'requester') {
              if (req.status === 'accepted' && (!old || old.status !== 'accepted')) {
                showLiveNotificationToast(
                  currentLanguage === 'ge' ? 'მოხალისე დაგთანხმდათ!' : 'Volunteer Accepted!',
                  currentLanguage === 'ge' ? (req.volunteer_name || 'მოხალისემ') + ' მიიღო თქვენი მოთხოვნა და მზადაა გაგიწიოთ მეგზურობა.' : (req.volunteer_name || 'A volunteer') + ' accepted your companion request.',
                  currentLanguage === 'ge' ? 'კაბინეტი' : 'View',
                  () => openCabinetModal()
                );
              }
            } else if (currentUser.role === 'volunteer') {
              if (req.status === 'pending' && !old) {
                showLiveNotificationToast(
                  currentLanguage === 'ge' ? 'ახალი მოთხოვნა მეგზურზე!' : 'New Companion Request!',
                  currentLanguage === 'ge' ? 'შშმ პირს ესაჭიროება მეგზური: ' + (req.place_title || 'ობიექტამდე') : 'PWD requested escort to: ' + (req.place_title || 'venue'),
                  currentLanguage === 'ge' ? 'ნახვა' : 'View',
                  () => openCabinetModal()
                );
              }
            }
          });
        }
        window._hasPolledOnce = true;
      }
    } catch (e) {
      console.error("Cabinet notification poll error:", e);
    }

    // 2. Poll unread chat messages with latest userRequests
    try {
      const lastTimestamps = {};
      if (Array.isArray(userRequests)) {
        userRequests.forEach(req => {
          if (req.status === 'accepted' || req.status === 'offered') {
            const lastRead = parseInt(localStorage.getItem('chat_last_read_' + req.id) || '0', 10);
            lastTimestamps[req.id] = lastRead;
          }
        });
      }

      const chatRes = await fetch('chat_unread.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ last_timestamps: lastTimestamps })
      });
      const chatData = await chatRes.json();
      if (chatData.success) {
        const newMsgs = Array.isArray(chatData.new_messages) ? chatData.new_messages : [];
        const hasUnreadChat = newMsgs.length > 0;
        updateDockChatBadge(hasUnreadChat);

        if (!window._notifiedMsgIds) window._notifiedMsgIds = new Set();
        newMsgs.forEach(msg => {
          if (!window._notifiedMsgIds.has(msg.id) && msg.sender_id != currentUser.id) {
            window._notifiedMsgIds.add(msg.id);
            showLiveNotificationToast(
              currentLanguage === 'ge' ? 'შეტყობინება: ' + (msg.sender_name || 'ჩატი') : 'Message: ' + (msg.sender_name || 'Chat'),
              msg.text || (currentLanguage === 'ge' ? 'ფოტო' : 'Photo'),
              currentLanguage === 'ge' ? 'ჩატის გახსნა' : 'Open Chat',
              () => openChatModal(msg.request_id, msg.sender_name)
            );
          }
        });
      }
    } catch (e) {
      console.error("Chat unread poll error:", e);
    }
  }

  poll();
  notificationPollerInterval = setInterval(poll, 3000);
}


window.toggleDisabilitySubFields = function() {
  const catEl = document.getElementById('edit-disability-category');
  if (!catEl) return;
  const cat = catEl.value;

  const blindGroup = document.getElementById('subfield-blind-group');
  const otherGroup = document.getElementById('subfield-other-group');
  const wheelchairCheckbox = document.getElementById('edit-uses-wheelchair');

  if (wheelchairCheckbox) {
    if (cat === 'wheelchair') {
      wheelchairCheckbox.checked = true;
    }
  }

  if (blindGroup) blindGroup.style.display = (cat === 'visually_impaired') ? 'flex' : 'none';
  if (otherGroup) otherGroup.style.display = (cat === 'other') ? 'flex' : 'none';

  toggleWheelchairSpecsVisibility();
};

window.toggleWheelchairSpecsVisibility = function() {
  const wheelchairCheckbox = document.getElementById('edit-uses-wheelchair');
  const wheelchairGroup = document.getElementById('subfield-wheelchair-group');
  if (!wheelchairGroup) return;

  const isChecked = wheelchairCheckbox && wheelchairCheckbox.checked;
  wheelchairGroup.style.display = isChecked ? 'flex' : 'none';
};

window.toggleCabinetEditProfile = function(show) {
  const form = document.getElementById('cabinet-edit-profile-form');
  const viewBlock = document.getElementById('cabinet-profile-view-block');
  
  if (!form) return;
  
  if (show && currentUser) {
    if (typeof switchCabinetMainTab === 'function') {
      switchCabinetMainTab('profile');
    }
    document.getElementById('edit-fullname').value = currentUser.full_name || '';
    document.getElementById('edit-phone').value = currentUser.phone || '';
    document.getElementById('edit-email').value = currentUser.email || '';
    document.getElementById('edit-age').value = currentUser.age || '';
    
    const bioInput = document.getElementById('edit-bio');
    if (bioInput) bioInput.value = currentUser.bio || '';

    // Role-specific sections visibility & pre-fill
    const wheelchairSec = document.getElementById('edit-section-wheelchair');
    const volunteerSec = document.getElementById('edit-section-volunteer');

    if (currentUser.role === 'volunteer') {
      if (wheelchairSec) wheelchairSec.style.display = 'none';
      if (volunteerSec) volunteerSec.style.display = 'flex';

      if (document.getElementById('edit-languages')) document.getElementById('edit-languages').value = currentUser.languages || '';
      if (document.getElementById('edit-transport-type')) document.getElementById('edit-transport-type').value = currentUser.transport_type || '';
      if (document.getElementById('edit-availability')) document.getElementById('edit-availability').value = currentUser.availability_schedule || '';
    } else {
      if (volunteerSec) volunteerSec.style.display = 'none';
      if (wheelchairSec) wheelchairSec.style.display = 'flex';

      const catVal = currentUser.disability_category || 'wheelchair';
      const usesWheelchairVal = typeof currentUser.uses_wheelchair !== 'undefined' ? currentUser.uses_wheelchair : (catVal === 'wheelchair');

      if (document.getElementById('edit-disability-category')) document.getElementById('edit-disability-category').value = catVal;
      if (document.getElementById('edit-uses-wheelchair')) document.getElementById('edit-uses-wheelchair').checked = !!usesWheelchairVal;

      if (document.getElementById('edit-wheelchair-sub-type')) document.getElementById('edit-wheelchair-sub-type').value = currentUser.wheelchair_sub_type || 'manual';
      if (document.getElementById('edit-blind-sub-type')) document.getElementById('edit-blind-sub-type').value = currentUser.blind_sub_type || 'cane';
      if (document.getElementById('edit-other-disability-text')) document.getElementById('edit-other-disability-text').value = currentUser.other_disability_text || '';

      if (document.getElementById('edit-wheelchair-width')) document.getElementById('edit-wheelchair-width').value = currentUser.wheelchair_width || '';
      if (document.getElementById('edit-wheelchair-length')) document.getElementById('edit-wheelchair-length').value = currentUser.wheelchair_length || '';
      if (document.getElementById('edit-wheelchair-weight')) document.getElementById('edit-wheelchair-weight').value = currentUser.wheelchair_weight || '';
      if (document.getElementById('edit-wheelchair-max-ramp')) document.getElementById('edit-wheelchair-max-ramp').value = currentUser.wheelchair_max_ramp || '';
      if (document.getElementById('edit-special-notes')) document.getElementById('edit-special-notes').value = currentUser.special_notes || '';

      if (typeof toggleDisabilitySubFields === 'function') {
        toggleDisabilitySubFields();
      }
    }

    // Reset password fields
    const curPwd = document.getElementById('edit-current-password');
    if (curPwd) curPwd.value = '';
    const newPwd = document.getElementById('edit-new-password');
    if (newPwd) newPwd.value = '';
    const confirmPwd = document.getElementById('edit-confirm-password');
    if (confirmPwd) confirmPwd.value = '';
    
    form.style.display = 'flex';
    if (viewBlock) viewBlock.style.display = 'none';
  } else {
    form.style.display = 'none';
    if (viewBlock) viewBlock.style.display = 'block';
  }
};

window.toggleEditPasswordVisibility = function() {
  const curPwd = document.getElementById('edit-current-password');
  const newPwd = document.getElementById('edit-new-password');
  const confirmPwd = document.getElementById('edit-confirm-password');
  const btn = document.getElementById('btn-toggle-pwd-view');
  
  if (!newPwd) return;
  
  const isPassword = newPwd.type === 'password';
  const nextType = isPassword ? 'text' : 'password';
  
  if (curPwd) curPwd.type = nextType;
  newPwd.type = nextType;
  if (confirmPwd) confirmPwd.type = nextType;
  
  if (btn) {
    btn.textContent = isPassword 
      ? (currentLanguage === 'ge' ? 'დამალვა' : 'Hide') 
      : (currentLanguage === 'ge' ? 'გამოჩენა' : 'Show');
  }
};

window.handleCabinetEditProfileSubmit = async function(e) {
  e.preventDefault();
  
  const submitBtn = document.getElementById('btn-edit-submit');
  if (submitBtn) submitBtn.disabled = true;
  
  const fullName = document.getElementById('edit-fullname').value.trim();
  const phone = document.getElementById('edit-phone').value.trim();
  const email = document.getElementById('edit-email').value.trim();
  const age = parseInt(document.getElementById('edit-age').value);
  const bio = document.getElementById('edit-bio') ? document.getElementById('edit-bio').value.trim() : '';
  const currentPassword = document.getElementById('edit-current-password') ? document.getElementById('edit-current-password').value : '';
  const newPassword = document.getElementById('edit-new-password') ? document.getElementById('edit-new-password').value : '';
  const confirmPassword = document.getElementById('edit-confirm-password') ? document.getElementById('edit-confirm-password').value : '';

  // Password confirmation check
  if (newPassword.length > 0) {
    if (newPassword !== confirmPassword) {
      showToast(currentLanguage === 'ge' ? 'ახალი პაროლები არ ემთხვევა ერთმანეთს' : 'New passwords do not match', 'error');
      if (submitBtn) submitBtn.disabled = false;
      return;
    }
    if (newPassword.length < 6) {
      showToast(currentLanguage === 'ge' ? 'ახალი პაროლი უნდა იყოს მინიმუმ 6 სიმბოლო' : 'New password must be at least 6 characters', 'error');
      if (submitBtn) submitBtn.disabled = false;
      return;
    }
    if (currentPassword.length === 0) {
      showToast(currentLanguage === 'ge' ? 'გთხოვთ შეიყვანოთ მიმდინარე პაროლი' : 'Please enter your current password', 'error');
      if (submitBtn) submitBtn.disabled = false;
      return;
    }
  }

  const payload = {
    full_name: fullName,
    phone: phone,
    email: email,
    age: age,
    bio: bio,
    current_password: currentPassword,
    new_password: newPassword,
    disability_category: document.getElementById('edit-disability-category') ? document.getElementById('edit-disability-category').value : 'wheelchair',
    uses_wheelchair: document.getElementById('edit-uses-wheelchair') ? document.getElementById('edit-uses-wheelchair').checked : false,
    wheelchair_sub_type: document.getElementById('edit-wheelchair-sub-type') ? document.getElementById('edit-wheelchair-sub-type').value : 'manual',
    blind_sub_type: document.getElementById('edit-blind-sub-type') ? document.getElementById('edit-blind-sub-type').value : 'cane',
    other_disability_text: document.getElementById('edit-other-disability-text') ? document.getElementById('edit-other-disability-text').value.trim() : '',
    wheelchair_width: document.getElementById('edit-wheelchair-width') ? document.getElementById('edit-wheelchair-width').value.trim() : '',
    wheelchair_length: document.getElementById('edit-wheelchair-length') ? document.getElementById('edit-wheelchair-length').value.trim() : '',
    wheelchair_weight: document.getElementById('edit-wheelchair-weight') ? document.getElementById('edit-wheelchair-weight').value.trim() : '',
    wheelchair_max_ramp: document.getElementById('edit-wheelchair-max-ramp') ? document.getElementById('edit-wheelchair-max-ramp').value.trim() : '',
    special_notes: document.getElementById('edit-special-notes') ? document.getElementById('edit-special-notes').value.trim() : '',
    languages: document.getElementById('edit-languages') ? document.getElementById('edit-languages').value.trim() : '',
    transport_type: document.getElementById('edit-transport-type') ? document.getElementById('edit-transport-type').value.trim() : '',
    availability_schedule: document.getElementById('edit-availability') ? document.getElementById('edit-availability').value.trim() : ''
  };
  
  try {
    const res = await fetch('/update_profile.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    
    const data = await res.json();
    if (data.success) {
      currentUser = data.user;
      localStorage.setItem('inclusivehub_user', JSON.stringify(currentUser));
      
      // Update UI
      updateAuthProfileUI();
      if (typeof renderCabinet === 'function') {
        renderCabinet();
      }
      toggleCabinetEditProfile(false);
      
      showToast(currentLanguage === 'ge' ? 'პროფილი წარმატებით განახლდა!' : 'Profile updated successfully!', 'success');
    } else {
      showToast(data.error || 'შეცდომა', 'error');
    }
  } catch (err) {
    console.error("Profile update failed:", err);
    showToast(currentLanguage === 'ge' ? 'კავშირის შეცდომა' : 'Connection error', 'error');
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
};

// ==========================================
// PUBLIC PROFILE MODAL & SHARING
// ==========================================
async function openPublicProfile(codeOrId) {
  const modal = document.getElementById('public-profile-modal');
  const container = document.getElementById('public-profile-content');
  if (!modal || !container) return;

  modal.style.display = 'flex';
  modal.classList.add('active');
  const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
  container.innerHTML = `<div style="text-align: center; padding: 30px; color: var(--text-light); font-family: var(--font-firago);">${isGe ? 'პროფილის ჩატვირთვა...' : 'Loading profile...'}</div>`;

  try {
    const res = await fetch(`/get_public_profile.php?code=${encodeURIComponent(codeOrId)}`);
    const data = await res.json();
    if (data.success && data.profile) {
      renderPublicProfile(data.profile);
    } else {
      container.innerHTML = `<div style="text-align: center; padding: 20px; color: #ef4444; font-family: var(--font-firago);">${data.error || (isGe ? 'პროფილი ვერ მოიძებნა' : 'Profile not found')}</div>`;
    }
  } catch (err) {
    console.error("Failed to load public profile:", err);
    container.innerHTML = `<div style="text-align: center; padding: 20px; color: #ef4444; font-family: var(--font-firago);">${isGe ? 'პროფილის ჩატვირთვა ვერ მოხერხდა' : 'Failed to load profile'}</div>`;
  }
}

function closePublicProfileModal() {
  const modal = document.getElementById('public-profile-modal');
  if (modal) {
    modal.style.display = 'none';
    modal.classList.remove('active');
  }
}

function renderPublicProfile(p) {
  const container = document.getElementById('public-profile-content');
  if (!container) return;
  const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
  const isVolunteer = p.role === 'volunteer';

  let roleBadge = isVolunteer 
    ? `<span style="display: inline-block; padding: 4px 10px; border-radius: 12px; background: rgba(34, 197, 94, 0.12); color: #16a34a; font-weight: 800; font-size: 0.78rem; font-family: var(--font-firago); border: 1px solid rgba(34, 197, 94, 0.3);"><img src="/assets/fci/approval.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${isGe ? 'ვერიფიცირებული მოხალისე' : 'Verified Volunteer'}</span>`
    : `<span style="display: inline-block; padding: 4px 10px; border-radius: 12px; background: rgba(218,80,11, 0.12); color: #da500b; font-weight: 800; font-size: 0.78rem; font-family: var(--font-firago); border: 1px solid rgba(218,80,11, 0.3);"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">accessible</span> ${isGe ? 'შშმ პირი / მომხმარებელი' : 'Requester'}</span>`;

  let avatarUrl = p.avatar || 'assets/hub_logo.png';

  // 1. Profile Header Card - Full Width 100%
  let html = `
    <div style="width: 100%; box-sizing: border-box; padding: 16px; border-radius: 20px; background: #fafafa; border: 1px solid #e7e7e7; display: flex; align-items: center; gap: 14px; box-shadow: 0 2px 8px rgba(0,0,0,0.02);">
      <img src="${avatarUrl}" style="width: 76px; height: 76px; border-radius: 18px; object-fit: cover; border: 3px solid var(--primary, #da500b); background: white; flex-shrink: 0; box-shadow: 0 4px 12px rgba(218,80,11, 0.15);" onerror="this.src='assets/hub_logo.png'" />
      <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px;">
        <h3 style="margin: 0; font-size: 1.18rem; font-weight: 800; color: #171717; font-family: var(--font-firago); line-height: 1.25; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${p.full_name || p.username}</h3>
        <div>${roleBadge}</div>
        <div style="font-size: 0.74rem; color: #737373; font-family: monospace; font-weight: 400;">ID: ${p.full_code}</div>
      </div>
    </div>
  `;

  // 2. BIO SECTION (Full Width 100% - DIRECT TEXT, NO HEADING)
  if (p.bio && p.bio.trim().length > 0) {
    html += `
      <div style="width: 100%; box-sizing: border-box; padding: 14px; border-radius: 16px; background: #fafafa; border: 1px solid #e7e7e7; border-left: 4px solid var(--primary, #da500b); color: #171717; font-style: italic; font-weight: 400; font-size: 0.88rem; line-height: 1.45;">
        "${p.bio}"
      </div>
    `;
  }

  // 3. FULL WIDTH BLOCKS FOR PUBLIC PROFILE SPECS & STATS
  if (isVolunteer) {
    html += `
      <div style="width: 100%; box-sizing: border-box; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px;">
        <div style="background: #fafafa; padding: 12px 6px; border-radius: 16px; text-align: center; border: 1px solid #e7e7e7;">
          <div style="font-size: 1.15rem; font-weight: 800; color: #16a34a;"><img src="/assets/fci/clock.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${p.volunteer_hours} სთ</div>
          <div style="font-size: 0.70rem; color: #737373; font-weight: 700; margin-top: 2px;">გატარებული დრო</div>
        </div>
        <div style="background: #fafafa; padding: 12px 6px; border-radius: 16px; text-align: center; border: 1px solid #e7e7e7;">
          <div style="font-size: 1.15rem; font-weight: 800; color: #da500b;"><img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${p.completed_missions}</div>
          <div style="font-size: 0.70rem; color: #737373; font-weight: 700; margin-top: 2px;">მისია</div>
        </div>
        <div style="background: #fafafa; padding: 12px 6px; border-radius: 16px; text-align: center; border: 1px solid #e7e7e7;">
          <div style="font-size: 1.15rem; font-weight: 800; color: #eab308;"><img src="/assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${p.avg_rating}</div>
          <div style="font-size: 0.70rem; color: #737373; font-weight: 700; margin-top: 2px;">(${p.total_reviews} შეფასება)</div>
        </div>
      </div>

      <div style="width: 100%; box-sizing: border-box; padding: 14px 16px; border-radius: 18px; background: #fafafa; border: 1px solid #e7e7e7; font-size: 0.84rem; display: flex; flex-direction: column; gap: 8px; font-family: var(--font-firago);">
        ${p.languages ? `<div><strong><img src="/assets/fci/globe.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ენები:</strong> ${p.languages}</div>` : ''}
        ${p.transport_type ? `<div><strong><img src="/assets/fci/automotive.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ტრანსპორტი:</strong> ${p.transport_type}</div>` : ''}
        ${p.availability_schedule ? `<div><strong><img src="/assets/fci/calendar.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> გრაფიკი:</strong> ${p.availability_schedule}</div>` : ''}
      </div>
    `;

    if (p.reviews && p.reviews.length > 0) {
      html += `
        <div style="width: 100%; box-sizing: border-box;">
          <h4 style="margin: 0 0 8px 0; font-size: 0.88rem; font-weight: 800; color: #171717; font-family: var(--font-firago);"><img src="/assets/fci/comments.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> შშმ პირების მადლობის კომენტარები (${p.reviews.length})</h4>
          <div style="display: flex; flex-direction: column; gap: 6px; max-height: 180px; overflow-y: auto;">
            ${p.reviews.map(r => `
              <div style="padding: 10px 12px; border-radius: 14px; background: #ffffff; border: 1px solid #e7e7e7; font-size: 0.78rem; font-family: var(--font-firago);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px;">
                  <span style="font-weight: 700; color: #171717;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">person</span> ${r.requester_name}</span>
                  <span style="color: #eab308; font-weight: 800;">${'★'.repeat(r.rating)}</span>
                </div>
                ${r.place_title ? `<div style="font-size: 0.72rem; color: #da500b; font-weight: 600; margin-bottom: 2px;"><img src="/assets/fci/radar.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> ${r.place_title}</div>` : ''}
                ${r.comment ? `<div style="color: #404040; font-style: italic;">"${r.comment}"</div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }
  } else {
    // PWD User Specs (Full Width 100%)
    let mainCategoryHeader = '';
    let subCategoryContent = '';

    const cat = p.disability_category || 'wheelchair';
    if (cat === 'wheelchair') {
      mainCategoryHeader = `ეტლით მოსარგებლე`;
    } else if (cat === 'visually_impaired') {
      const sub = p.blind_sub_type === 'no_cane' ? 'არ ვიყენებ ხელჯოხს' :
                  p.blind_sub_type === 'guide_dog' ? '<img src="/assets/fci/search.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> მყავს გიდი ძაღლი' : '<img src="/assets/fci/search.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ვიყენებ თეთრ ხელჯოხს';
      mainCategoryHeader = `<img src="/assets/fci/search.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> უსინათლო / მცირემხედველი`;
      subCategoryContent += `
        <div style="background: #ffffff; padding: 10px 12px; border-radius: 12px; border: 1px solid #e7e7e7; font-weight: 700; color: #171717; font-size: 0.82rem;">
          გადაადგილება: ${sub}
        </div>
      `;
    } else if (cat === 'hearing_impaired') {
      mainCategoryHeader = `<img src="/assets/fci/headset.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> სმენადაქვეითებული`;
    } else if (cat === 'other') {
      mainCategoryHeader = `<img src="/assets/fci/faq.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> სხვა საჭიროება`;
      if (p.other_disability_text) {
        subCategoryContent += `
          <div style="background: #ffffff; padding: 10px 12px; border-radius: 12px; border: 1px solid #e7e7e7; color: #171717; font-size: 0.82rem;">
            <strong>სტატუსი:</strong> ${p.other_disability_text}
          </div>
        `;
      }
    }

    if (p.uses_wheelchair) {
      const subWheel = p.wheelchair_sub_type === 'electric' ? 'ელექტრო ეტლი' :
                       p.wheelchair_sub_type === 'scooter' ? 'ელექტრო სკუტერი' : 'მექანიკური ეტლი';
      subCategoryContent += `
        <div style="background: #ffffff; padding: 12px; border-radius: 14px; border: 1px solid #e7e7e7; margin-top: 4px;">
          <div style="font-weight: 800; color: #da500b; font-size: 0.84rem; margin-bottom: 6px;">ეტლის მონაცემები (${subWheel}):</div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <div style="font-size: 0.78rem; color: #737373;">სიგანე: <strong style="color: #171717;">${p.wheelchair_width ? p.wheelchair_width + ' სმ' : '-'}</strong></div>
            <div style="font-size: 0.78rem; color: #737373;">სიგრძე / წონა: <strong style="color: #171717;">${p.wheelchair_length || '-'}სმ / ${p.wheelchair_weight || '-'}კგ</strong></div>
            <div style="font-size: 0.78rem; color: #737373;">მაქს. პანდუსი: <strong style="color: #171717;">${p.wheelchair_max_ramp ? p.wheelchair_max_ramp + '°' : '-'}</strong></div>
          </div>
        </div>
      `;
    }

    html += `
      <div style="width: 100%; box-sizing: border-box; padding: 14px 16px; border-radius: 18px; background: #fafafa; border: 1px solid #e7e7e7; font-size: 0.84rem; display: flex; flex-direction: column; gap: 8px; font-family: var(--font-firago);">
        <div style="font-weight: 800; color: #da500b; font-size: 0.98rem;">${mainCategoryHeader}</div>
        ${subCategoryContent}
        ${p.special_notes ? `
          <div style="background: #ffffff; padding: 10px 12px; border-radius: 12px; border: 1px solid #e7e7e7; margin-top: 4px;">
            <div style="font-size: 0.72rem; color: #737373; font-weight: 700; margin-bottom: 2px;"><img src="/assets/fci/document.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> დამატებითი ინფორმაცია მეგზურისთვის:</div>
            <div style="color: #404040; font-weight: 600; line-height: 1.4;">"${p.special_notes}"</div>
          </div>
        ` : ''}
      </div>
    `;
  }

  container.innerHTML = html;
}

function copyProfileLink(url) {
  navigator.clipboard.writeText(url).then(() => {
    const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
    showToast(isGe ? 'ბმული დაკოპირდა!' : 'Link copied to clipboard!', 'success');
  }).catch(() => {
    prompt(currentLanguage === 'ge' ? 'დააკოპირეთ ბმული:' : 'Copy link:', url);
  });
}

function shareProfileFacebook(url) {
  const fbUrl = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url);
  window.open(fbUrl, '_blank', 'width=600,height=400');
}

function checkUrlProfileRoute() {
  const path = window.location.pathname;
  const hash = window.location.hash;
  const search = window.location.search;

  const match = path.match(/\/(u|v)\/([0-9a-zA-Z]+)/i) || 
                path.match(/\/(u|v)([0-9a-zA-Z]{5,})/i) ||
                hash.match(/#(u|v)\/([0-9a-zA-Z]+)/i) || 
                search.match(/[?&](u|v)=([0-9a-zA-Z]+)/i);

  if (match) {
    const code = (match[2] ? (match[1] + '/' + match[2]) : match[1]);
    setTimeout(() => openPublicProfile(code), 400);
  }
}

function checkProfileCompletionHint() {
  // Profile completion reminders are intentionally disabled.
}

window.openPublicProfile = openPublicProfile;
window.closePublicProfileModal = closePublicProfileModal;
window.copyProfileLink = copyProfileLink;
window.shareProfileFacebook = shareProfileFacebook;
window.checkUrlProfileRoute = checkUrlProfileRoute;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    updateAuthProfileUI();
    checkAuthStatus();
    checkUrlProfileRoute();
  });
} else {
  updateAuthProfileUI();
  checkAuthStatus();
  checkUrlProfileRoute();
}


// Real-Time Password Strength Meter & Breached Password Check
function initPasswordStrengthMeter() {
  const passInput = document.getElementById('reg-password');
  const meterContainer = document.getElementById('password-strength-container');
  const textEl = document.getElementById('pass-strength-text');
  const warningEl = document.getElementById('pass-breached-warning');
  const bar1 = document.getElementById('pass-bar-1');
  const bar2 = document.getElementById('pass-bar-2');
  const bar3 = document.getElementById('pass-bar-3');
  const bar4 = document.getElementById('pass-bar-4');
  
  if (!passInput || !meterContainer) return;
  
  const commonBreachedPasswords = [
    '123456', 'password', '12345678', 'qwerty', '123456789', '12345', '1234',
    '111111', 'admin', 'welcome', 'login', 'secret', 'password1', '123123',
    'georgia', 'tbilisi', 'test', 'iloveyou', 'sakartvelo', 'inclusive'
  ];
  
  passInput.addEventListener('input', () => {
    const val = passInput.value;
    if (!val) {
      meterContainer.style.display = 'none';
      return;
    }
    meterContainer.style.display = 'block';
    
    // Check breached/trivial
    const isBreached = commonBreachedPasswords.includes(val.toLowerCase());
    if (isBreached) {
      warningEl.style.display = 'block';
      warningEl.textContent = currentLanguage === 'ge' ? 'ეს პაროლი მეტისმეტად მარტივია ან გაჟონილ ბაზებშია. გთხოვთ აირჩიოთ უფრო რთული პაროლი.' : 'This password is too weak or found in known data breaches. Please choose a stronger password.';
    } else {
      warningEl.style.display = 'none';
    }
    
    // Evaluate strength score (0 to 4)
    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
    if (/\d/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    
    const colors = ['#ef4444', '#f59e0b', '#e7550c', '#10b981'];
    const labelsGE = ['ძალიან სუსტი', 'სუსტი', 'საშუალო', 'ძლიერი'];
    const labelsEN = ['Very Weak', 'Weak', 'Medium', 'Strong'];
    
    [bar1, bar2, bar3, bar4].forEach((b, idx) => {
      if (idx < score) {
        b.style.background = colors[score - 1];
      } else {
        b.style.background = '#e7e7e7';
      }
    });
    
    textEl.textContent = currentLanguage === 'ge' ? labelsGE[score - 1] || 'ძალიან სუსტი' : labelsEN[score - 1] || 'Very Weak';
    textEl.style.color = colors[score - 1] || '#ef4444';
  });
}
document.addEventListener('DOMContentLoaded', initPasswordStrengthMeter);
