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

/**
 * Drawer Multi-View Controller for Desktop
 * Manages tabbed/drawer views: Places, Filters, Companion, Scanner, Assistant, Hub, Auth, Cabinet
 */

let currentDrawerView = 'places';

function updateDrawerHeader(viewName) {

  const iconEl = document.getElementById('drawer-header-icon');
  const titleEl = document.getElementById('drawer-header-title');
  if (!iconEl || !titleEl) return;

  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  const viewMeta = {
    'volunteer-offer': {
      icon: '<span class="material-symbols-rounded">volunteer_activism</span>',
      title: isEn ? 'Offer help' : 'დახმარების შეთავაზება'
    },
    places: {
      icon: '<span class="material-symbols-rounded">place</span>',
      title: typeof isVolunteerMode !== 'undefined' && isVolunteerMode
        ? (isEn ? 'Missions' : 'მისიები')
        : (isEn ? 'Accessible places' : 'შშმ პირთათვის ადაპტირებული ობიექტები')
    },
    saved: {
      icon: '<span class="material-symbols-rounded">bookmark</span>',
      title: isEn ? 'Saved Places' : 'შენახული ობიექტები'
    },
    projects: {
      icon: '<span class="material-symbols-rounded">diversity_3</span>',
      title: isEn ? 'Community projects' : 'ერთობლივი პროექტები'
    },
    statistics: {
      icon: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20h16M6 16v-5m6 5V4m6 12V8"/></svg>',
      title: isEn ? 'City statistics' : 'ქალაქების სტატისტიკა'
    },
    tourism: {
      icon: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z"/></svg>',
      title: isEn ? 'Inclusive tourism' : 'ინკლუზიური ტურიზმი'
    },
    training: {
      icon: '<span class="material-symbols-rounded">school</span>',
      title: isEn ? 'Volunteer course' : 'მოხალისის კურსი'
    },
    navigator: {
      icon: '<span class="material-symbols-rounded">alt_route</span>',
      title: isEn ? 'Smart Navigator' : 'ჭკვიანი ნავიგატორი'
    },
    filters: {
      icon: '<span class="material-symbols-rounded">tune</span>',
      title: isEn ? 'Filter Options' : 'ადაპტაციის ფილტრები'
    },
    companion: {
      icon: '<span class="material-symbols-rounded">volunteer_activism</span>',
      title: isEn ? 'Request Companion' : 'მეგზურის მოთხოვნა'
    },
    scanner: {
      icon: '<span class="material-symbols-rounded">document_scanner</span>',
      title: isEn ? 'AI Accessibility Scanner' : 'AI სკანერი და ბარიერები'
    },
    assistant: {
      icon: '<span class="material-symbols-rounded">smart_toy</span>',
      title: isEn ? 'AI Assistant' : 'AI ინკლუზიური ასისტენტი'
    },
    hub: {
      icon: '<span class="material-symbols-rounded">public</span>',
      title: isEn ? 'Inclusive Hub Services' : 'ჰაბის სერვისები'
    },
    information: {
      icon: '<span class="material-symbols-rounded">info</span>',
      title: isEn ? 'Information' : 'ინფორმაცია'
    },
    auth: {
      icon: '<span class="material-symbols-rounded">login</span>',
      title: isEn ? 'Sign In / Register' : 'ავტორიზაცია / რეგისტრაცია'
    },
    cabinet: {
      icon: '<span class="material-symbols-rounded">person</span>',
      title: window.innerWidth > 768 ? (isEn ? 'Profile' : 'პროფილი') : (isEn ? 'User Profile & Missions' : 'პირადი კაბინეტი და მისიები')
    },
    'my-missions': {
      icon: '<span class="material-symbols-rounded">assignment</span>',
      title: isEn ? 'My missions' : 'ჩემი მისიები'
    },
    'public-profile': {
      icon: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
      title: isEn ? 'Public profile' : 'საჯარო პროფილი'
    },
    messages: {
      icon: '<span class="material-symbols-rounded">smart_toy</span>',
      title: isEn ? 'Chat' : 'ჩატი'
    }
  };

  const meta = viewMeta[viewName] || viewMeta.places;
  iconEl.innerHTML = meta.icon;
  titleEl.textContent = meta.title;
  const totalBadge = document.getElementById('drawer-cabinet-missions-total-badge');
  if (totalBadge) {
    let home = document.getElementById('drawer-missions-total-home');
    if (!home) { home = document.createElement('span'); home.id = 'drawer-missions-total-home'; home.hidden = true; totalBadge.before(home); }
    if (viewName === 'my-missions' && innerWidth > 768) titleEl.after(totalBadge);
    else home.after(totalBadge);
  }
  const expandButton = document.getElementById('drawer-expand-btn');
  if (expandButton && (viewName === 'places' || viewName === 'my-missions' || viewName === 'cabinet' || viewName === 'public-profile' || viewName === 'companion')) {
    expandButton.dataset.expandLabel = viewName === 'my-missions' ? (isEn ? 'Expand missions' : 'მისიების გადიდება') : viewName === 'companion'
      ? (isEn ? 'Expand companion request' : 'მეგზურის მოთხოვნის გადიდება')
      : viewName !== 'places'
      ? (isEn ? 'Expand profile' : 'პროფილის გადიდება')
      : (isEn ? 'Expand places' : 'სიის გადიდება');
    expandButton.dataset.restoreLabel = viewName === 'my-missions' ? (isEn ? 'Restore missions' : 'მისიების დაპატარავება') : viewName === 'companion'
      ? (isEn ? 'Restore companion request' : 'მეგზურის მოთხოვნის დაპატარავება')
      : viewName !== 'places'
      ? (isEn ? 'Restore profile' : 'პროფილის დაპატარავება')
      : (isEn ? 'Restore places' : 'სიის დაპატარავება');
    const label = expandButton.getAttribute('aria-pressed') === 'true'
      ? expandButton.dataset.restoreLabel : expandButton.dataset.expandLabel;
    expandButton.setAttribute('aria-label', label);
    expandButton.title = label;
  }
}
window.updateDrawerHeader = updateDrawerHeader;

function switchDrawerView(viewName, extraData) {
  if (viewName !== 'places' && document.body.classList.contains('place-details-open')) window.closePlaceDetails?.();
  window.closeRailAccountMenu?.();
  if (viewName === 'my-missions') {
    if (typeof currentUser === 'undefined' || !currentUser?.id) viewName = 'auth';
    else if (innerWidth <= 768) viewName = 'cabinet';
  }
  window.syncDesktopMissionPanel?.();
  if (viewName === 'my-missions') document.getElementById('drawer-cabinet-missions-panel').style.display = 'block';
  if (viewName === 'messages' && !extraData && window.innerWidth > 768 &&
      getComputedStyle(document.documentElement).getPropertyValue('--palette-single-pane').trim() === '1' &&
      typeof currentUser !== 'undefined' && currentUser?.id && typeof openChatListModal === 'function') {
    openChatListModal();
    return;
  }
  if (viewName === 'statistics' && document.getElementById('ai-chat-panel')?.classList.contains('active')) window.toggleAiChat?.();
  if (document.getElementById('barrier-report-modal')?.classList.contains('active') || window.isSelectingBarrierLocation) window.closeBarrierReportModal?.();
  if(viewName==='tourism')window.setTourismMode?.(true,{open:false});
  if(viewName==='places'&&extraData?.source==='mobile-menu')window.setTourismMode?.(false,{open:false});
  if (viewName === 'assistant' && window.innerWidth > 768 && typeof window.toggleAiChat === 'function') {
    window.toggleAiChat();
    return;
  }
  if (viewName === 'auth' && window.innerWidth <= 768 && typeof window.mountMobileAuthDrawer === 'function' &&
      !(typeof currentUser !== 'undefined' && currentUser && currentUser.id)) {
    if (!document.getElementById('auth-modal')?.classList.contains('active')) window.openAuthModal();
    return;
  }
  window.companionMapPickActive = false;
  const col = document.querySelector('.desktop-left-column');
  if (!col) return;
  if (viewName === 'cabinet' && window.innerWidth <= 768 &&
      !window.cabinetStylesReady && !window.cabinetStylesLoadFailed) {
    if (window.cabinetDrawerOpenPending) return;
    window.cabinetDrawerOpenPending = true;
    window.ensureCabinetStylesLoaded().catch(() => {}).then(() => {
      window.cabinetDrawerOpenPending = false;
      switchDrawerView(viewName, extraData);
    });
    return;
  }
  const previousView = currentDrawerView;
  if (previousView === 'navigator' && viewName !== 'navigator' && !(viewName === 'tourism' && extraData?.preserveNavigatorRoute === true)) window.clearFullNavigatorRoute?.();

  // Toggle close if clicking currently active view
  if (currentDrawerView === viewName && !col.classList.contains('drawer-closed') && extraData === undefined) {
    togglePlacesDrawer(false);
    return;
  }

  // Open drawer if closed
  col.classList.remove('drawer-closed');
  currentDrawerView = viewName;
  if (previousView !== viewName && col.classList.contains('places-expanded')) setPlacesDrawerExpanded(false);

  // Update Rail active states
  document.querySelectorAll('.apple-rail-item').forEach(item => item.classList.remove('active'));
  const railBtn = document.getElementById('rail-btn-' + viewName);
  if (railBtn) railBtn.classList.add('active');

  // Update drawer views
  document.querySelectorAll('.drawer-view').forEach(view => view.classList.remove('active'));
  const activeView = document.getElementById('drawer-view-' + viewName);
  if (activeView) activeView.classList.add('active');

  // Update drawer header icon and title
  updateDrawerHeader(viewName);

  // View specific handlers
  if (viewName === 'places') {
    if ((previousView !== 'places' || !document.getElementById('places-list')?.children.length) && typeof renderPlaces === 'function') {
      renderPlaces();
    }
  } else if (viewName === 'saved') {
    if (typeof window.renderSavedPlacesList === 'function') {
      window.renderSavedPlacesList('drawer-saved-places-list');
    }
  } else if (viewName === 'companion') {
    if (typeof currentUser !== 'undefined' && currentUser && (currentUser.role === 'volunteer' || currentUser.is_volunteer)) {
      const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
      if (typeof showToast === 'function') {
        showToast(isEn ? 'Volunteers manage missions in My missions' : 'როგორც მოხალისე, თქვენი მისიები ჩანართში „ჩემი მისიები“ არის', 'info');
      }
      switchDrawerView(innerWidth > 768 ? 'my-missions' : 'cabinet');
      return;
    }
    prepareCompanionDrawer(extraData);
  } else if (viewName === 'my-missions') {
    loadDrawerMissions();
  } else if (viewName === 'cabinet') {
    populateDrawerCabinet();
  } else if (viewName === 'auth') {
    // If user is already logged in, redirect to cabinet view
    if (typeof currentUser !== 'undefined' && currentUser && currentUser.id) {
      switchDrawerView('cabinet');
      return;
    }
    if (typeof renderGoogleIdentityButtons === 'function') {
      setTimeout(renderGoogleIdentityButtons, 80);
    }
  } else if (viewName === 'navigator') {
    window.ensureNavigatorLoaded().then(() => {
      if (currentDrawerView === 'navigator') handleNavigatorViewOpen(extraData);
    }).catch(() => {
      if (typeof showToast === 'function') showToast(
        currentLanguage === 'en' ? 'Navigator could not load. Please try again.' : 'ნავიგატორი ვერ ჩაიტვირთა. სცადეთ ხელახლა.',
        'error'
      );
    });
  } else if (viewName === 'scanner') {
    window.ensureDrawerScannerLoaded().catch(() => {
      if (typeof showToast === 'function') showToast(
        currentLanguage === 'en' ? 'Scanner could not load. Please try again.' : 'სკანერი ვერ ჩაიტვირთა. სცადეთ ხელახლა.',
        'error'
      );
    });
  } else if (viewName === 'assistant') {
    restoreAiChatFromStorage();
    const aiInp = document.getElementById('drawer-ai-input');
    if (aiInp) setTimeout(() => aiInp.focus(), 150);
  } else if (viewName === 'messages') {
    // STRICT AUTH GUARD: Chat is strictly hidden & forbidden for unauthenticated users!
    if (typeof currentUser === 'undefined' || !currentUser || !currentUser.id) {
      switchDrawerView('auth');
      return;
    }
    if (extraData) {
      openDrawerChatThreadById(extraData);
    } else {
      loadDrawerChatList();
    }
  }
}

function togglePlacesDrawer(forceState) {
  const col = document.querySelector('.desktop-left-column');
  if (!col) return;

  const isClosed = typeof forceState === 'boolean' 
    ? !forceState 
    : !col.classList.contains('drawer-closed');


  col.classList.toggle('drawer-closed', isClosed);

  // Update rail active state
  document.querySelectorAll('.apple-rail-item').forEach(btn => {
    btn.classList.toggle('active', !isClosed && btn.id === ('rail-btn-' + currentDrawerView));
  });
}

function setPlacesDrawerExpanded(expanded) {
  const drawer = document.querySelector('.desktop-left-column');
  const button = document.getElementById('drawer-expand-btn');
  if (!drawer || !button) return;
  drawer.classList.toggle('places-expanded', expanded && window.innerWidth > 768);
  const active = drawer.classList.contains('places-expanded');
  const label = active ? button.dataset.restoreLabel : button.dataset.expandLabel;
  button.setAttribute('aria-pressed', String(active));
  button.setAttribute('aria-label', label);
  button.title = label;
  button.querySelector('.drawer-expand-icon path').setAttribute('d', active
    ? 'M21 3l-7 7M14 4v6h6M3 21l7-7M4 14h6v6'
    : 'M15 3h6v6M21 3l-7 7M9 21H3v-6M3 21l7-7');
}

function togglePlacesDrawerSize() {
  const drawer = document.querySelector('.desktop-left-column');
  const expand = !drawer?.classList.contains('places-expanded');
  if (expand && document.body.classList.contains('place-details-open') && typeof closePlaceDetails === 'function') closePlaceDetails();
  setPlacesDrawerExpanded(expand);
}

window.addEventListener('resize', () => {
  if (window.innerWidth <= 768 && document.querySelector('.desktop-left-column.places-expanded')) setPlacesDrawerExpanded(false);
});

/**
 * Prepares the companion request view inside the drawer
 */

/**
 * Calculates live duration in hours between start and end time in Companion Drawer
 */
function updateDrawerCompanionDuration() {
  const startTime = document.getElementById('drawer-req-start-time')?.value || '14:00';
  const endTime = document.getElementById('drawer-req-end-time')?.value || '16:00';
  const durationValEl = document.getElementById('drawer-req-duration-value');
  if (!durationValEl) return;

  const [h1, m1] = startTime.split(':').map(Number);
  const [h2, m2] = endTime.split(':').map(Number);

  let minutes1 = (isNaN(h1) ? 14 : h1) * 60 + (isNaN(m1) ? 0 : m1);
  let minutes2 = (isNaN(h2) ? 16 : h2) * 60 + (isNaN(m2) ? 0 : m2);

  if (minutes2 <= minutes1) {
    minutes2 += 24 * 60;
  }

  const diffHours = (minutes2 - minutes1) / 60;
  const roundedHours = Math.round(diffHours * 100) / 100;
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  durationValEl.textContent = `${roundedHours} ${isEn ? 'hours' : 'საათი'} (${minutes2 - minutes1} ${isEn ? 'min' : 'წთ'})`;
  window.currentDrawerCalculatedHours = roundedHours;
}
window.updateDrawerCompanionDuration = updateDrawerCompanionDuration;

let companionVenueItems = [];
let companionVenueOffset = 0;

function closeCompanionVenueList() {
  const list = document.getElementById('drawer-comp-venue-list');
  const trigger = document.getElementById('drawer-comp-venue-trigger');
  if (list) list.hidden = true;
  if (trigger) trigger.setAttribute('aria-expanded', 'false');
}

function loadCompanionVenueListOnScroll(list) {
  if (!list || list.hidden || list.scrollTop + list.clientHeight < list.scrollHeight - 60) return;
  const end = Math.min(companionVenueOffset + 40, companionVenueItems.length);
  const fragment = document.createDocumentFragment();
  for (let index = companionVenueOffset; index < end; index++) {
    const place = companionVenueItems[index];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'drawer-comp-venue-option';
    const name = document.createElement('strong');
    name.textContent = place.name || place.titleGE || place.titleEN || place.title || ('ადგილი #' + place.id);
    button.appendChild(name);
    const address = place.address || place.addressGE || place.addressEN || '';
    if (address) {
      const detail = document.createElement('small');
      detail.textContent = address;
      button.appendChild(detail);
    }
    button.addEventListener('click', () => onCompanionSelectPlaceChange(place.id));
    fragment.appendChild(button);
  }
  list.appendChild(fragment);
  companionVenueOffset = end;
}
window.loadCompanionVenueListOnScroll = loadCompanionVenueListOnScroll;

function toggleCompanionVenueList() {
  const list = document.getElementById('drawer-comp-venue-list');
  const trigger = document.getElementById('drawer-comp-venue-trigger');
  if (!list || !trigger) return;
  list.hidden = !list.hidden;
  trigger.setAttribute('aria-expanded', String(!list.hidden));
  if (!list.hidden && !companionVenueOffset) {
    if (companionVenueItems.length) loadCompanionVenueListOnScroll(list);
    else list.textContent = typeof currentLanguage !== 'undefined' && currentLanguage === 'en' ? 'No venues available yet' : 'ობიექტები ჯერ არ არის ხელმისაწვდომი';
  }
}
window.toggleCompanionVenueList = toggleCompanionVenueList;

function setupCompanionGuestMedia() {
  const card = document.getElementById('drawer-companion-guest-card');
  if (!card || card.dataset.animationReady) return;
  card.dataset.animationReady = '1';
  const videos = [...card.querySelectorAll('[data-companion-animation]')], visible = new Set();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sync = () => videos.forEach(video => {
    if (visible.has(video) && !document.hidden && !reduced.matches) {
      video.muted = true;
      if (!video.getAttribute('src')) video.src = video.dataset.src;
      video.play().catch(() => {});
    } else video.pause();
  });
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => { if (entry.isIntersecting && entry.intersectionRatio > .15) visible.add(entry.target); else visible.delete(entry.target); });
    sync();
  }, {threshold:[0,.15]});
  videos.forEach(video => observer.observe(video));
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
}

function prepareCompanionDrawer(placeId) {
  setupCompanionGuestMedia();
  syncAccessibilityNeedIcon('drawer-req-type');
  let activeUser = (typeof currentUser !== 'undefined' && currentUser && currentUser.id) ? currentUser : null;
  if (!activeUser) {
    try {
      const cached = localStorage.getItem('inclusivehub_user');
      if (cached) activeUser = JSON.parse(cached);
    } catch(e) {}
  }

  const isLogged = !!(activeUser && activeUser.id);
  const isVol = isLogged && (activeUser.role === 'volunteer' || activeUser.is_volunteer);

  const guestCard = document.getElementById('drawer-companion-guest-card');
  const volCard = document.getElementById('drawer-companion-volunteer-card');
  const memberArea = document.getElementById('drawer-companion-member-area');

  // Case 1: Unauthorized / Guest User
  if (!isLogged) {
    if (guestCard) guestCard.style.display = 'block';
    if (volCard) volCard.style.display = 'none';
    if (memberArea) memberArea.style.display = 'none';
    return;
  }

  // Case 2: Logged-in Volunteer
  if (isVol) {
    if (guestCard) guestCard.style.display = 'none';
    if (volCard) volCard.style.display = 'block';
    if (memberArea) memberArea.style.display = 'none';
    return;
  }

  // Case 3: Logged-in Member / PwD Beneficiary
  if (guestCard) guestCard.style.display = 'none';
  if (volCard) volCard.style.display = 'none';
  if (memberArea) memberArea.style.display = 'block';

  // ALWAYS PRE-FILL USER PROFILE DATA (NAME & PHONE)
  if (activeUser) {
    const nameInput = document.getElementById('drawer-req-name');
    const phoneInput = document.getElementById('drawer-req-phone');
    const profileName = activeUser.full_name || activeUser.name || activeUser.displayName || activeUser.username || '';
    const profilePhone = activeUser.phone || activeUser.user_phone || activeUser.tel || activeUser.phoneNumber || '';

    if (nameInput && profileName) {
      nameInput.value = profileName;
    }
    if (phoneInput && profilePhone) {
      phoneInput.value = profilePhone;
    }
  }

  // Default date and default start/end times in Asia/Tbilisi
  try {
    const tbilisiStr = new Date().toLocaleString('en-US', { timeZone: 'Asia/Tbilisi' });
    const tbilisiNow = new Date(tbilisiStr);
    const pad = n => String(n).padStart(2, '0');
    const dateStr = `${tbilisiNow.getFullYear()}-${pad(tbilisiNow.getMonth() + 1)}-${pad(tbilisiNow.getDate())}`;
    const startStr = `${pad(tbilisiNow.getHours())}:${pad(tbilisiNow.getMinutes())}`;
    const endObj = new Date(tbilisiNow.getTime() + 2 * 60 * 60 * 1000);
    const endStr = `${pad(endObj.getHours())}:${pad(endObj.getMinutes())}`;

    const dateInput = document.getElementById('drawer-req-date');
    if (dateInput && !dateInput.value) dateInput.value = dateStr;
    const startInput = document.getElementById('drawer-req-start-time');
    if (startInput && !startInput.value) startInput.value = startStr;
    const endInput = document.getElementById('drawer-req-end-time');
    if (endInput && !endInput.value) endInput.value = endStr;
  } catch(e) {
    const dateInput = document.getElementById('drawer-req-date');
    if (dateInput && !dateInput.value) dateInput.value = new Date().toISOString().split('T')[0];
  }
  updateDrawerCompanionDuration();
  initializeDrawerCompanionWizard();

  const selectedPlaceCard = document.getElementById('drawer-companion-selected-card');
  const pickerCard = document.getElementById('drawer-companion-picker-card');
  const placeNameEl = document.getElementById('drawer-companion-place-name');
  const placeAddrEl = document.getElementById('drawer-companion-place-addr');
  const placeInput = document.getElementById('drawer-req-place-id');
  const venueList = document.getElementById('drawer-comp-venue-list');
  const customDestInput = document.getElementById('drawer-req-custom-destination');
  const placesList = (typeof allPlaces !== 'undefined' && Array.isArray(allPlaces) && allPlaces.length > 0)
    ? allPlaces
    : (typeof places !== 'undefined' && Array.isArray(places) ? places : (typeof window.places !== 'undefined' && Array.isArray(window.places) ? window.places : []));

  companionVenueItems = placesList.filter(canRequestPlaceCompanion);
  companionVenueOffset = 0;
  if (venueList) venueList.replaceChildren();
  closeCompanionVenueList();

  if (placeId && placesList.length > 0) {
    const place = placesList.find(p => String(p.id) === String(placeId));
    if (place) {
      const pName = place.name || place.titleGE || place.titleEN || place.title || 'ადგილი';
      const pAddr = place.address || place.addressGE || place.addressEN || '';
      if (placeNameEl) placeNameEl.textContent = pName;
      if (placeAddrEl) placeAddrEl.textContent = pAddr ? (pAddr) : '';
      if (placeInput) placeInput.value = place.id;
      if (customDestInput) customDestInput.value = '';
      if (selectedPlaceCard) selectedPlaceCard.style.display = 'block';
      if (pickerCard) pickerCard.style.display = 'none';
      return;
    }
  }

  // If no place is pre-selected
  if (selectedPlaceCard) selectedPlaceCard.style.display = 'none';
  if (pickerCard) pickerCard.style.display = 'block';
  if (placeInput) placeInput.value = '';
}
window.prepareCompanionDrawer = prepareCompanionDrawer;

/**
 * Clears current selected place in companion drawer so user can choose another
 */
function clearCompanionSelectedPlace() {
  const selectedPlaceCard = document.getElementById('drawer-companion-selected-card');
  const pickerCard = document.getElementById('drawer-companion-picker-card');
  const placeInput = document.getElementById('drawer-req-place-id');
  const customDestInput = document.getElementById('drawer-req-custom-destination');

  if (selectedPlaceCard) selectedPlaceCard.style.display = 'none';
  if (pickerCard) pickerCard.style.display = 'block';
  if (placeInput) placeInput.value = '';
  closeCompanionVenueList();
  if (customDestInput) customDestInput.value = '';
}
window.clearCompanionSelectedPlace = clearCompanionSelectedPlace;

/**
 * Triggered when user selects a place from the dropdown inside companion drawer
 */
function onCompanionSelectPlaceChange(selectedId) {
  if (!selectedId) return;
  prepareCompanionDrawer(selectedId);
}
window.onCompanionSelectPlaceChange = onCompanionSelectPlaceChange;

/** Let the requester select a destination by tapping its map marker. */
function browsePlacesForCompanion() {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  window.companionMapPickActive = true;
  document.getElementById('drawer-view-companion')?.classList.remove('mobile-dock-window-open');
  document.querySelector('.desktop-left-column')?.classList.add('drawer-closed');
  if (typeof toggleMobileView === 'function' && window.matchMedia('(max-width: 768px)').matches) toggleMobileView(true);
  if (typeof showToast === 'function') {
    showToast(isEn ? 'Tap a place marker on the map' : 'რუკაზე შეეხეთ სასურველი ობიექტის ნიშნულს', 'info');
  }
}
window.browsePlacesForCompanion = browsePlacesForCompanion;

function selectCompanionPlaceFromMap(placeId) {
  if (!window.companionMapPickActive) return;
  window.companionMapPickActive = false;
  switchDrawerView('companion', placeId);
  if (window.matchMedia('(max-width: 768px)').matches) {
    document.getElementById('drawer-view-companion')?.classList.add('mobile-dock-window-open');
    document.querySelector('.desktop-left-column')?.classList.remove('drawer-closed');
    if (typeof window.syncMobileDockPill === 'function') window.syncMobileDockPill(document.getElementById('mobile-nav-toggle'));
  }
}
window.selectCompanionPlaceFromMap = selectCompanionPlaceFromMap;

/**
 * Submits companion request from drawer
 */
async function submitCompanionRequestFromDrawer(e) {
  if (e) e.preventDefault();
  
  const name = document.getElementById('drawer-req-name')?.value.trim();
  const phone = document.getElementById('drawer-req-phone')?.value.trim();
  const placeId = document.getElementById('drawer-req-place-id')?.value;
  const assistType = document.getElementById('drawer-req-type')?.value;
  const reqDate = document.getElementById('drawer-req-date')?.value;
  const startTime = document.getElementById('drawer-req-start-time')?.value;
  const endTime = document.getElementById('drawer-req-end-time')?.value;
  const pickupAddress = document.getElementById('drawer-req-pickup')?.value.trim();
  const notes = document.getElementById('drawer-req-notes')?.value.trim();
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  if (!name || !phone) {
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Please provide your name and phone number' : 'გთხოვთ შეიყვანოთ სახელი და ტელეფონის ნომერი', 'error');
    }
    return;
  }

  let finalPlaceTitle = '';
  let finalPlaceId = placeId ? parseInt(placeId, 10) : 0;

  let finalPlaceLat = 0;
  let finalPlaceLng = 0;
  const placesList = (typeof allPlaces !== 'undefined' && Array.isArray(allPlaces) && allPlaces.length > 0)
    ? allPlaces
    : (typeof places !== 'undefined' && Array.isArray(places) ? places : (typeof window.places !== 'undefined' && Array.isArray(window.places) ? window.places : []));

  if (finalPlaceId && placesList.length > 0) {
    const p = placesList.find(pl => String(pl.id) === String(finalPlaceId));
    if (p) {
      if (!finalPlaceTitle) finalPlaceTitle = p.name || p.titleGE || p.titleEN || p.title || '';
      finalPlaceLat = parseFloat(p.lat || 0);
      finalPlaceLng = parseFloat(p.lng || 0);
    }
  }
  if (!finalPlaceId) {
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Please select a destination venue' : 'გთხოვთ აირჩიოთ დანიშნულების ობიექტი', 'error');
    }
    return;
  }

  const hoursCalculated = window.currentDrawerCalculatedHours || 1.0;
  const payload = {
    user_name: name,
    user_phone: phone,
    place_id: finalPlaceId || 0,
    place_title: finalPlaceTitle,
    lat: finalPlaceLat,
    lng: finalPlaceLng,
    assistance_type: assistType,
    date_time: `${reqDate} (${startTime || '14:00'} - ${endTime || '16:00'}, ${hoursCalculated} ${isEn ? 'hrs' : 'სთ'})`,
    start_time: startTime || '14:00',
    end_time: endTime || '16:00',
    hours_calculated: hoursCalculated,
    meeting_point: pickupAddress || (isEn ? 'Location specified by requester' : 'მითითებულია ბენეფიციარის მიერ'),
    comment: notes || '',
    contact_method: document.getElementById('drawer-req-contact')?.value || 'call',
    communication_language: document.getElementById('drawer-req-language')?.value || 'ka',
    wheelchair_type: document.getElementById('drawer-req-wheelchair')?.value || 'none',
    adapted_vehicle: document.getElementById('drawer-req-vehicle')?.value || 'no',
    assistance_animal: document.getElementById('drawer-req-animal')?.value || 'no',
    sign_language: document.getElementById('drawer-req-sign')?.value || 'no',
    time_flexibility: document.getElementById('drawer-req-time-flexibility')?.value || 'fixed',
    urgency: document.getElementById('drawer-req-urgency')?.value || 'normal',
    user_id: (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : null
  };

  try {
    const res = await fetch('submit_request.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (result.success) {
      if (typeof showToast === 'function') {
        showToast(isEn ? 'Companion request submitted successfully!' : 'მეგზურის მოთხოვნა წარმატებით გაიგზავნა!', 'success');
      }
      if (window.innerWidth <= 768) {
        window.cabinetMissionsSubFilter = 'pending';
        await window.openMobileMissions?.(true);
      } else switchDrawerView('my-missions');
    } else {
      if (typeof showToast === 'function') {
        showToast(result.error || (isEn ? 'Failed to submit request' : 'მოთხოვნის გაგზავნა ვერ მოხერხდა'), 'error');
      }
    }
  } catch(err) {
    console.error('Submit error:', err);
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Submission error. Please try again.' : 'შეცდომა გაგზავნისას. სცადეთ თავიდან.', 'error');
    }
  }
}

let drawerProfileSocialProfile = null;
let drawerProfileSocialUser = '';
let drawerProfileSocialRequest = 0;
let drawerProfileSocialActive = 'friends';
let drawerProfileSocialAnimation = 0;

function updateDrawerProfileSocialArrows() {
  const list = document.getElementById('drawer-cabinet-social-list');
  const carousel = list?.parentElement;
  if (!carousel) return;
  const max = Math.max(0, list.scrollWidth - list.clientWidth);
  carousel.classList.toggle('is-static', max <= 1);
  carousel.querySelector('[data-social-direction="-1"]').disabled = list.scrollLeft <= 1;
  carousel.querySelector('[data-social-direction="1"]').disabled = list.scrollLeft >= max - 1;
}

function slideDrawerProfileSocial(direction) {
  const list = document.getElementById('drawer-cabinet-social-list');
  if (!list) return;
  cancelAnimationFrame(drawerProfileSocialAnimation);
  list.style.scrollSnapType = 'none';
  const start = list.scrollLeft;
  const end = Math.max(0, Math.min(list.scrollWidth - list.clientWidth, start + direction * Math.max(90, Math.round(list.clientWidth * .72))));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { list.scrollLeft = end; list.style.scrollSnapType = ''; updateDrawerProfileSocialArrows(); return; }
  const begun = performance.now();
  const frame = now => {
    const progress = Math.min(1, (now - begun) / 420);
    list.scrollLeft = start + (end - start) * (1 - Math.cos(Math.PI * progress)) / 2;
    if (progress < 1) drawerProfileSocialAnimation = requestAnimationFrame(frame);
    else { list.style.scrollSnapType = ''; updateDrawerProfileSocialArrows(); }
  };
  drawerProfileSocialAnimation = requestAnimationFrame(frame);
}

function switchDrawerProfileSocial(kind) {
  if (kind !== 'friends' && kind !== 'visits') return;
  drawerProfileSocialActive = kind;
  const list = document.getElementById('drawer-cabinet-social-list');
  if (!list) return;
  cancelAnimationFrame(drawerProfileSocialAnimation);
  if (!list.dataset.carouselBound) {
    list.addEventListener('scroll', updateDrawerProfileSocialArrows, {passive: true});
    list.addEventListener('pointerdown', () => { cancelAnimationFrame(drawerProfileSocialAnimation); list.style.scrollSnapType = ''; }, {passive: true});
    list.dataset.carouselBound = '1';
  }
  list.parentElement.querySelector('[data-social-direction="-1"]').setAttribute('aria-label', currentLanguage === 'en' ? 'Previous' : 'წინა');
  list.parentElement.querySelector('[data-social-direction="1"]').setAttribute('aria-label', currentLanguage === 'en' ? 'Next' : 'შემდეგი');
  for (const name of ['friends', 'visits']) {
    const tab = document.getElementById('drawer-cabinet-social-' + name);
    if (tab) tab.setAttribute('aria-selected', String(name === kind));
  }
  list.setAttribute('aria-labelledby', 'drawer-cabinet-social-' + kind);
  list.style.scrollSnapType = '';
  list.replaceChildren();
  list.scrollLeft = 0;
  const isEn = currentLanguage === 'en';
  const profile = drawerProfileSocialUser === String(currentUser?.id || '') ? drawerProfileSocialProfile : null;
  if (!profile) { requestAnimationFrame(updateDrawerProfileSocialArrows); return; }
  const social = profile.social || {};
  const friends = social.friends || [];
  const visitIds = [...new Set([...Object.keys(social.visits || {}), ...(social.place_reviews || []).map(review => String(review.place_id))])];
  document.querySelector('#drawer-cabinet-social-friends strong').textContent = String(friends.length);
  document.querySelector('#drawer-cabinet-social-visits strong').textContent = String(visitIds.length);
  document.querySelector('#drawer-cabinet-social-friends span').textContent = isEn ? 'Friends' : 'მეგობრები';
  document.querySelector('#drawer-cabinet-social-visits span').textContent = isEn ? 'Visits' : 'ვიზიტები';
  const items = kind === 'friends' ? friends : visitIds.map(id => ({id, ...(social.places?.[id] || {})}));
  if (!items.length) {
    const empty = document.createElement('p');
    empty.textContent = kind === 'friends' ? (isEn ? 'Friends will appear here.' : 'მეგობრები აქ გამოჩნდებიან.') : (isEn ? 'Visits will appear here.' : 'ვიზიტები აქ გამოჩნდება.');
    list.append(empty);
    requestAnimationFrame(updateDrawerProfileSocialArrows);
    return;
  }
  for (const item of items) {
    const card = document.createElement(kind === 'friends' && item.code ? 'button' : 'div');
    card.className = 'drawer-cabinet-social-item';
    if (card.tagName === 'BUTTON') {
      card.type = 'button';
      card.addEventListener('click', () => openPublicProfile(item.code));
    }
    const avatar = document.createElement('span');
    avatar.className = 'drawer-cabinet-social-avatar';
    const photo = kind === 'friends' ? item.avatar : item.photo;
    const url = photo && typeof safePublicProfileImage === 'function' ? safePublicProfileImage(photo) : '';
    const title = kind === 'friends' ? (item.name || '?') : ((isEn ? item.titleEN || item.titleGE : item.titleGE || item.titleEN) || (isEn ? 'Place' : 'ადგილი') + ' #' + item.id);
    if (url) {
      const img = document.createElement('img');
      img.src = url;
      img.alt = '';
      img.loading = 'lazy';
      avatar.append(img);
    } else avatar.textContent = Array.from(title)[0] || '?';
    const label = document.createElement('span');
    label.className = 'drawer-cabinet-social-name';
    label.textContent = title;
    card.append(avatar, label);
    list.append(card);
  }
  requestAnimationFrame(updateDrawerProfileSocialArrows);
}

async function loadDrawerProfileSocial() {
  const section = document.getElementById('drawer-cabinet-social');
  const userId = String(currentUser?.id || '');
  if (!section || !userId || window.innerWidth <= 768) return;
  if (drawerProfileSocialUser !== userId) section.hidden = true;
  const request = ++drawerProfileSocialRequest;
  try {
    const response = await fetch(`/get_public_profile.php?code=${encodeURIComponent(userId)}`, {cache: 'no-store'});
    const data = await response.json();
    if (request !== drawerProfileSocialRequest || String(currentUser?.id || '') !== userId) return;
    if (!data.success || !data.profile?.is_own) return;
    drawerProfileSocialUser = userId;
    drawerProfileSocialProfile = data.profile;
    section.hidden = false;
    switchDrawerProfileSocial(drawerProfileSocialActive);
  } catch (_) {
    if (request === drawerProfileSocialRequest) section.hidden = true;
  }
}

/**
 * Populates drawer cabinet view with current user's profile and missions
 */
function populateDrawerCabinet() {
  if (typeof currentUser === 'undefined' || !currentUser || !currentUser.id) {
    switchDrawerView('auth');
    return;
  }

  const avatarImg = document.getElementById('drawer-cabinet-avatar');
  const nameEl = document.getElementById('drawer-cabinet-name');
  const roleEl = document.getElementById('drawer-cabinet-role');
  const volToggle = document.getElementById('drawer-cabinet-vol-toggle');
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  if (avatarImg) avatarImg.src = currentUser.avatar || 'https://www.w3schools.com/howto/img_avatar.png';
  applyDrawerCoverTheme(currentUser.cover_theme);
  const userDisplayName = currentUser.full_name || currentUser.name || currentUser.username || (isEn ? 'User' : 'მომხმარებელი');
  if (nameEl) nameEl.textContent = userDisplayName;
  
  const isVol = currentUser.role === 'volunteer' || currentUser.is_volunteer;
  if (roleEl) {
    roleEl.innerHTML = isVol ? (isEn ? '<span class="material-symbols-rounded" style="font-size: 14px; color: #16a34a; vertical-align: middle;">check_circle</span> Volunteer' : '<span class="material-symbols-rounded" style="font-size: 14px; color: #16a34a; vertical-align: middle;">check_circle</span> მოხალისე') : (isEn ? 'Member' : 'მომხმარებელი');
    roleEl.className = 'drawer-cabinet-badge ' + (isVol ? 'vol' : 'member');
  }

  if (volToggle) {
    volToggle.checked = !!(typeof isVolunteerMode !== 'undefined' && isVolunteerMode);
  }

  // Populate volunteer statistics cards if user is a volunteer
  const volStatsEl = document.getElementById('drawer-cabinet-volunteer-stats');
  if (volStatsEl) {
    if (isVol) {
      volStatsEl.style.display = 'block';
      const hoursEl = document.getElementById('drawer-cab-vol-hours');
      const missionsEl = document.getElementById('drawer-cab-vol-missions');
      if (hoursEl) hoursEl.textContent = currentUser.volunteer_hours || 0;
      if (missionsEl) missionsEl.textContent = currentUser.completed_missions || 0;
    } else {
      volStatsEl.style.display = 'none';
    }
  }

  // Pre-fill profile edit fields
  if (typeof prefillDrawerEditProfile === 'function') {
    prefillDrawerEditProfile();
  }

  // Load user missions
  window.refreshVolunteerTraining?.();
  loadDrawerProfileSocial();
  if (innerWidth <= 768) loadDrawerMissions();
}

function switchDrawerProfileFormTab(tab) {
  ['personal', 'needs', 'password'].forEach(name => {
    const button = document.getElementById('drawer-profile-tab-' + name);
    const panel = document.getElementById('drawer-profile-panel-' + name);
    const active = name === tab;
    if (button) {
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
      button.tabIndex = active ? 0 : -1;
    }
    if (panel) panel.hidden = !active;
  });
}
window.switchDrawerProfileFormTab = switchDrawerProfileFormTab;

function handleDrawerProfileTabKeydown(event) {
  const tabs = Array.from(event.currentTarget.querySelectorAll('[role="tab"]'));
  const current = tabs.indexOf(event.target.closest('[role="tab"]'));
  if (current < 0) return;
  let next = current;
  if (event.key === 'ArrowRight') next = (current + 1) % tabs.length;
  else if (event.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = tabs.length - 1;
  else return;
  event.preventDefault();
  tabs[next].focus();
  switchDrawerProfileFormTab(tabs[next].id.replace('drawer-profile-tab-', ''));
}
window.handleDrawerProfileTabKeydown = handleDrawerProfileTabKeydown;

/**
 * Switch Cabinet Drawer tab between 'missions' and 'profile'
 */
function switchCabinetDrawerTab(tab) {
  const missionsPanel = document.getElementById('drawer-cabinet-missions-panel');
  const profilePanel = document.getElementById('drawer-cabinet-profile-panel');
  const editBtnSpan = document.querySelector('.drawer-cabinet-edit-label');
  const editBtn = document.querySelector('.drawer-cabinet-edit-btn');

  if (missionsPanel) missionsPanel.style.display = (tab === 'missions') ? 'block' : 'none';
  if (profilePanel) profilePanel.style.display = (tab === 'profile') ? 'block' : 'none';

  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  if (editBtnSpan) {
    if (tab === 'profile') {
      editBtnSpan.textContent = innerWidth > 768 ? (isEn ? 'Profile' : 'პროფილი') : (isEn ? 'Missions' : 'მისიები');
      if (editBtn) {
        editBtn.classList.add('active');
        editBtn.setAttribute('aria-label', innerWidth > 768 ? (isEn ? 'Back to profile' : 'უკან პროფილზე') : (isEn ? 'Back to missions' : 'უკან მისიებზე'));
        editBtn.dataset.tooltip = isEn ? 'Missions' : 'მისიები';
      }
    } else {
      editBtnSpan.textContent = isEn ? 'Edit' : 'რედაქტირება';
      if (editBtn) {
        editBtn.classList.remove('active');
        editBtn.setAttribute('aria-label', isEn ? 'Edit profile' : 'პროფილის რედაქტირება');
        editBtn.dataset.tooltip = isEn ? 'Edit profile' : 'რედაქტირება';
      }
    }
  }

  if (tab === 'profile') {
    switchDrawerProfileFormTab('personal');
    prefillDrawerEditProfile();
  } else if (typeof currentUser !== 'undefined' && currentUser) {
    applyDrawerCoverTheme(currentUser.cover_theme);
  }
}
window.switchCabinetDrawerTab = switchCabinetDrawerTab;

function applyDrawerCoverTheme(theme) {
  const cover = document.getElementById('drawer-cabinet-cover');
  const drawer = document.getElementById('drawer-view-cabinet');
  const value = Number(theme);
  if (drawer) drawer.dataset.coverRole = currentUser?.role === 'volunteer' ? 'volunteer' : 'requester';
  if (cover) cover.dataset.coverTheme = Number.isInteger(value) && value >= 1 && value <= 10 ? String(value) : '1';
}

async function selectDrawerCoverTheme(theme) {
  if (typeof currentUser === 'undefined' || !currentUser?.id) return;
  const previousTheme = Number(currentUser.cover_theme) || 1;
  const options = document.querySelectorAll('input[name="drawer-profile-cover"]');
  applyDrawerCoverTheme(theme);
  options.forEach(option => { option.disabled = true; });
  try {
    const response = await fetch('update_profile.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_cover', cover_theme: Number(theme) })
    });
    const data = await response.json();
    if (!data.success || !data.user) throw new Error(data.error || 'Cover update failed');
    currentUser = data.user;
    try { localStorage.setItem('inclusivehub_user', JSON.stringify(currentUser)); } catch (e) {}
    if (typeof showToast === 'function') showToast((typeof currentLanguage !== 'undefined' && currentLanguage === 'en') ? 'Cover updated' : 'ქავერი შენახულია', 'success');
  } catch (error) {
    applyDrawerCoverTheme(previousTheme);
    const previousOption = document.querySelector('input[name="drawer-profile-cover"][value="' + previousTheme + '"]');
    if (previousOption) previousOption.checked = true;
    if (typeof showToast === 'function') showToast(error.message, 'error');
  } finally {
    options.forEach(option => { option.disabled = false; });
  }
}
window.selectDrawerCoverTheme = selectDrawerCoverTheme;

function openDrawerCoverOptions() {
  const picker = document.getElementById('drawer-cover-options-group');
  const button = document.getElementById('drawer-cover-change-btn');
  if (!picker || !button) return;
  picker.hidden = !picker.hidden;
  button.setAttribute('aria-expanded', String(!picker.hidden));
  if (!picker.hidden) document.querySelector('#drawer-view-cabinet .drawer-view-scroll')?.scrollTo({ top: 0, behavior: 'smooth' });
}
window.openDrawerCoverOptions = openDrawerCoverOptions;

/**
 * Quick toggle to show/hide profile edit form
 */
function toggleDrawerEditProfile(force) {
  const profilePanel = document.getElementById('drawer-cabinet-profile-panel');
  const isProfileVisible = profilePanel && profilePanel.style.display === 'block';
  const show = (typeof force === 'boolean') ? force : !isProfileVisible;
  switchCabinetDrawerTab(show ? 'profile' : 'missions');
}
window.toggleDrawerEditProfile = toggleDrawerEditProfile;

/** Show the current avatar at its natural size without opening the file picker. */
function openDrawerAvatarPreview() {
  const avatar = document.getElementById('drawer-cabinet-avatar');
  if (!avatar || !avatar.src) return;

  const previous = document.getElementById('drawer-avatar-preview');
  if (previous) previous.remove();

  const overlay = document.createElement('div');
  overlay.id = 'drawer-avatar-preview';
  overlay.className = 'drawer-avatar-preview';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', (typeof currentLanguage !== 'undefined' && currentLanguage === 'en') ? 'Profile photo' : 'პროფილის ფოტო');

  const photo = document.createElement('img');
  photo.src = avatar.src;
  photo.alt = avatar.alt;
  photo.className = 'drawer-avatar-preview-image';
  photo.addEventListener('click', event => event.stopPropagation());

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'drawer-avatar-preview-close';
  close.textContent = '×';
  close.setAttribute('aria-label', (typeof currentLanguage !== 'undefined' && currentLanguage === 'en') ? 'Close photo' : 'ფოტოს დახურვა');

  const closePreview = () => {
    document.removeEventListener('keydown', onKeydown);
    overlay.remove();
    avatar.focus();
  };
  const onKeydown = event => { if (event.key === 'Escape') closePreview(); };
  close.addEventListener('click', event => { event.stopPropagation(); closePreview(); });
  overlay.addEventListener('click', closePreview);
  overlay.append(photo, close);
  document.body.appendChild(overlay);
  document.addEventListener('keydown', onKeydown);
  close.focus();
}
window.openDrawerAvatarPreview = openDrawerAvatarPreview;

/**
 * Focuses a mission on the map directly from the cabinet card
 */
function focusMissionOnMap(reqId, placeId) {
  if (typeof closeDrawer === 'function') {
    closeDrawer();
  }
  if (typeof focusRequest === 'function') {
    focusRequest(reqId);
  } else if (typeof focusPlace === 'function' && placeId) {
    focusPlace(placeId);
  }
}
window.focusMissionOnMap = focusMissionOnMap;

/**
 * Pre-fills the profile edit form inside the drawer from currentUser
 */
function prefillDrawerEditProfile() {
  if (typeof currentUser === 'undefined' || !currentUser) return;

  const fullNameInput = document.getElementById('drawer-edit-fullname');
  const phoneInput = document.getElementById('drawer-edit-phone');
  const ageInput = document.getElementById('drawer-edit-age');
  const emailInput = document.getElementById('drawer-edit-email');
  const bioInput = document.getElementById('drawer-edit-bio');

  if (fullNameInput) fullNameInput.value = currentUser.full_name || currentUser.name || currentUser.username || '';
  if (phoneInput) phoneInput.value = currentUser.phone || '';
  if (ageInput) ageInput.value = currentUser.age || '';
  if (emailInput) emailInput.value = currentUser.email || currentUser.username || '';
  if (bioInput) bioInput.value = currentUser.bio || '';
  const coverTheme = Number(currentUser.cover_theme) || 1;
  const coverOption = document.querySelector('input[name="drawer-profile-cover"][value="' + coverTheme + '"]');
  if (coverOption) coverOption.checked = true;
  applyDrawerCoverTheme(coverTheme);

  const isVolunteer = currentUser.role === 'volunteer' || currentUser.is_volunteer;
  const volSection = document.getElementById('drawer-edit-section-volunteer');
  const wheelchairSection = document.getElementById('drawer-edit-section-wheelchair');
  const needsTabLabel = document.getElementById('drawer-profile-needs-tab-label');
  const needsTabIcon = document.querySelector('#drawer-profile-tab-needs .material-symbols-rounded, #drawer-profile-tab-needs .a11y-icon');
  if (needsTabLabel) {
    const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
    needsTabLabel.textContent = isVolunteer ? (isEn ? 'Volunteering' : 'მოხალისე') : (isEn ? 'Needs' : 'საჭიროებები');
  }
  if (needsTabIcon) {
    needsTabIcon.className = isVolunteer ? 'material-symbols-rounded' : 'a11y-icon';
    needsTabIcon.textContent = isVolunteer ? 'volunteer_activism' : '';
    if (isVolunteer) delete needsTabIcon.dataset.a11yIcon;
    else needsTabIcon.dataset.a11yIcon = 'universal-access';
  }

  if (isVolunteer) {
    if (volSection) volSection.style.display = '';
    if (wheelchairSection) wheelchairSection.style.display = 'none';

    const langInput = document.getElementById('drawer-edit-languages');
    const transportInput = document.getElementById('drawer-edit-transport-type');
    const availInput = document.getElementById('drawer-edit-availability');

    if (langInput) langInput.value = currentUser.languages || '';
    if (transportInput) transportInput.value = currentUser.transport_type || '';
    if (availInput) availInput.value = currentUser.availability_schedule || '';
  } else {
    if (volSection) volSection.style.display = 'none';
    if (wheelchairSection) wheelchairSection.style.display = '';

    const disCat = document.getElementById('drawer-edit-disability-category');
    if (disCat) disCat.value = currentUser.disability_category || '';
    toggleDrawerDisabilityFields();

    const usesWheelchair = document.getElementById('drawer-edit-uses-wheelchair');
    const hasWheelchair = Object.prototype.hasOwnProperty.call(currentUser, 'uses_wheelchair')
      ? (currentUser.uses_wheelchair === true || currentUser.uses_wheelchair === 1 || currentUser.uses_wheelchair === '1')
      : currentUser.disability_category === 'wheelchair';
    if (usesWheelchair) {
      usesWheelchair.checked = hasWheelchair;
      toggleDrawerWheelchairSpecs(hasWheelchair);
    }

    const typeSelect = document.getElementById('drawer-edit-wheelchair-sub-type');
    if (typeSelect && currentUser.wheelchair_sub_type) typeSelect.value = currentUser.wheelchair_sub_type;
    const blindTypeSelect = document.getElementById('drawer-edit-blind-sub-type');
    if (blindTypeSelect) blindTypeSelect.value = currentUser.blind_sub_type || 'cane';
    syncAccessibilityNeedIcon('drawer-edit-blind-sub-type');
    const otherNeedsInput = document.getElementById('drawer-edit-other-disability-text');
    if (otherNeedsInput) otherNeedsInput.value = currentUser.other_disability_text || '';

    const widthInput = document.getElementById('drawer-edit-wheelchair-width');
    const lengthInput = document.getElementById('drawer-edit-wheelchair-length');
    const weightInput = document.getElementById('drawer-edit-wheelchair-weight');
    const rampInput = document.getElementById('drawer-edit-wheelchair-max-ramp');
    const notesInput = document.getElementById('drawer-edit-special-notes');

    if (widthInput) widthInput.value = currentUser.wheelchair_width || '';
    if (lengthInput) lengthInput.value = currentUser.wheelchair_length || '';
    if (weightInput) weightInput.value = currentUser.wheelchair_weight || '';
    if (rampInput) rampInput.value = currentUser.wheelchair_max_ramp || '';
    if (notesInput) notesInput.value = currentUser.special_notes || '';
  }
}
window.prefillDrawerEditProfile = prefillDrawerEditProfile;

/**
 * Handles disability category change
 */
function toggleDrawerDisabilityFields() {
  const cat = document.getElementById('drawer-edit-disability-category')?.value;
  syncAccessibilityNeedIcon('drawer-edit-disability-category');
  const blindGroup = document.getElementById('drawer-blind-specs-group');
  const otherGroup = document.getElementById('drawer-other-needs-group');
  if (blindGroup) blindGroup.style.display = cat === 'visually_impaired' ? 'flex' : 'none';
  if (otherGroup) otherGroup.style.display = cat === 'other' ? 'flex' : 'none';
}
window.toggleDrawerDisabilityFields = toggleDrawerDisabilityFields;

/**
 * Shows/hides wheelchair dimensions group
 */
function toggleDrawerWheelchairSpecs(isChecked) {
  const group = document.getElementById('drawer-wheelchair-specs-group');
  if (group) group.style.display = isChecked ? 'flex' : 'none';
}
window.toggleDrawerWheelchairSpecs = toggleDrawerWheelchairSpecs;

/**
 * Handle Profile Update submission from Drawer form
 */
async function handleDrawerProfileUpdate(e) {
  if (e) e.preventDefault();
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  const submitBtn = document.getElementById('drawer-edit-submit-btn');
  const form = document.getElementById('drawer-edit-profile-form');
  const invalidField = form?.querySelector(':invalid');
  if (invalidField) {
    switchDrawerProfileFormTab('personal');
    invalidField.focus();
    invalidField.reportValidity();
    return;
  }

  const fullName = document.getElementById('drawer-edit-fullname')?.value.trim();
  const phone = document.getElementById('drawer-edit-phone')?.value.trim();
  const email = document.getElementById('drawer-edit-email')?.value.trim();
  const age = document.getElementById('drawer-edit-age')?.value;
  const bio = document.getElementById('drawer-edit-bio')?.value.trim();
  const curPass = document.getElementById('drawer-edit-current-password')?.value;
  const newPass = document.getElementById('drawer-edit-new-password')?.value;

  if (!fullName || !phone || !email) {
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Please fill in required fields (Name, Phone, Email)' : 'გთხოვთ შეავსოთ სავალდებულო ველები (სახელი, ტელეფონი, ელფოსტა)', 'error');
    }
    return;
  }

  const payload = {
    full_name: fullName,
    phone: phone,
    email: email,
    age: age ? parseInt(age, 10) : null,
    bio: bio,
    cover_theme: Number(document.querySelector('input[name="drawer-profile-cover"]:checked')?.value || 1),
    current_password: curPass || '',
    new_password: newPass || ''
  };
  if (currentUser && currentUser.role !== 'volunteer') {
    payload.disability_category = document.getElementById('drawer-edit-disability-category')?.value || '';
    payload.uses_wheelchair = document.getElementById('drawer-edit-uses-wheelchair')?.checked === true;
    payload.wheelchair_sub_type = document.getElementById('drawer-edit-wheelchair-sub-type')?.value || 'manual';
    payload.blind_sub_type = document.getElementById('drawer-edit-blind-sub-type')?.value || 'cane';
    payload.other_disability_text = document.getElementById('drawer-edit-other-disability-text')?.value.trim() || '';
    payload.wheelchair_width = document.getElementById('drawer-edit-wheelchair-width')?.value.trim() || '';
    payload.wheelchair_length = document.getElementById('drawer-edit-wheelchair-length')?.value.trim() || '';
    payload.wheelchair_weight = document.getElementById('drawer-edit-wheelchair-weight')?.value.trim() || '';
    payload.wheelchair_max_ramp = document.getElementById('drawer-edit-wheelchair-max-ramp')?.value.trim() || '';
    payload.special_notes = document.getElementById('drawer-edit-special-notes')?.value.trim() || '';
  } else {
    payload.languages = document.getElementById('drawer-edit-languages')?.value.trim() || '';
    payload.transport_type = document.getElementById('drawer-edit-transport-type')?.value.trim() || '';
    payload.availability_schedule = document.getElementById('drawer-edit-availability')?.value.trim() || '';
  }

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="material-symbols-rounded" style="font-size: 16px; vertical-align: middle; margin-right: 4px;">schedule</span> <span>${isEn ? 'Saving...' : 'ინახება...'}</span>`;
  }

  try {
    const res = await fetch('update_profile.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      currentUser = data.user;
      try { localStorage.setItem('inclusivehub_user', JSON.stringify(currentUser)); } catch(e){}

      // Clear password inputs
      if (document.getElementById('drawer-edit-current-password')) document.getElementById('drawer-edit-current-password').value = '';
      if (document.getElementById('drawer-edit-new-password')) document.getElementById('drawer-edit-new-password').value = '';

      // Update cabinet views & headers
      populateDrawerCabinet();
      if (typeof updateAuthProfileUI === 'function') updateAuthProfileUI();
      if (typeof updateRailProfileUI === 'function') updateRailProfileUI();

      if (typeof showToast === 'function') {
        showToast(isEn ? 'Profile updated successfully!' : 'პროფილი წარმატებით განახლდა!', 'success');
      }

      // Switch back to missions tab
      switchCabinetDrawerTab('missions');
    } else {
      if (typeof showToast === 'function') {
        showToast(data.error || (isEn ? 'Failed to update profile' : 'პროფილის განახლება ვერ მოხერხდა'), 'error');
      }
    }
  } catch(err) {
    console.error("Drawer profile update error:", err);
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Connection error' : 'კავშირის შეცდომა', 'error');
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<span class="material-symbols-rounded" style="font-size: 16px; vertical-align: middle; margin-right: 4px;">save</span> ${isEn ? 'Save Profile' : 'მონაცემების შენახვა'}`;
    }
  }
}
window.handleDrawerProfileUpdate = handleDrawerProfileUpdate;

/**
 * Handle Avatar image file upload from Drawer cabinet card
 */
async function handleDrawerAvatarUpload(e) {
  const fileInput = e.target;
  if (!fileInput || !fileInput.files || fileInput.files.length === 0) return;
  const file = fileInput.files[0];
  fileInput.value = '';
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  if (typeof showToast === 'function') {
    showToast(isEn ? 'Uploading profile photo...' : 'პროფილის ფოტო იტვირთება...', 'info');
  }

  try {
    const formData = new FormData();
    formData.append('avatar', await prepareAvatarUpload(file));
    const res = await fetch('upload_avatar.php', {
      method: 'POST',
      body: formData
    });
    const data = await res.json();
    if (data.success) {
      if (typeof currentUser !== 'undefined' && currentUser) {
        currentUser.avatar = data.avatar_url;
        try { localStorage.setItem('inclusivehub_user', JSON.stringify(currentUser)); } catch(e){}
      }
      const avatarImg = document.getElementById('drawer-cabinet-avatar');
      if (avatarImg) avatarImg.src = data.avatar_url;

      if (typeof updateAuthProfileUI === 'function') updateAuthProfileUI();
      if (typeof updateRailProfileUI === 'function') updateRailProfileUI();

      if (typeof showToast === 'function') {
        showToast(isEn ? 'Profile photo updated successfully!' : 'პროფილის ფოტო წარმატებით განახლდა!', 'success');
      }
    } else {
      if (typeof showToast === 'function') {
        showToast(data.error || (isEn ? 'Failed to upload photo' : 'ფოტოს ატვირთვა ვერ მოხერხდა'), 'error');
      }
    }
  } catch(err) {
    console.error("Avatar upload failed:", err);
    if (typeof showToast === 'function') {
      showToast(err.message || (isEn ? 'Avatar upload failed' : 'ფოტოს ატვირთვა ვერ მოხერხდა'), 'error');
    }
  }
}
window.handleDrawerAvatarUpload = handleDrawerAvatarUpload;

/**
 * Update Drawer Filters UI & Active Filters Summary Bar
 */
function updateDrawerFiltersUI() {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  const activeFeaturesList = (typeof activeFeatures !== 'undefined' && Array.isArray(activeFeatures)) ? activeFeatures : [];
  const activeCategoriesList = (typeof window.activeCategories !== 'undefined' && Array.isArray(window.activeCategories)) ? window.activeCategories : [];

  // Update feature chips
  document.querySelectorAll('.drawer-chip-btn[data-feature]').forEach(btn => {
    const feat = btn.getAttribute('data-feature');
    const isActive = activeFeaturesList.includes(feat);
    btn.classList.toggle('active', isActive);
  });

  // Update category chips
  document.querySelectorAll('.drawer-chip-btn[data-category]').forEach(btn => {
    const cat = btn.getAttribute('data-category');
    let isActive = false;
    if (cat === 'all') {
      isActive = activeCategoriesList.length === 0 || activeCategoriesList.includes('all');
    } else {
      isActive = activeCategoriesList.includes(cat);
    }
    btn.classList.toggle('active', isActive);
  });

  // Update Active Filters Summary Bar
  const summaryBar = document.getElementById('drawer-active-filters-summary');
  const chipsContainer = document.getElementById('drawer-active-chips-container');
  const badgeCnt = document.getElementById('drawer-active-filters-badge-cnt');

  const featureLabels = {
    wheelchair: isEn ? 'Wheelchair-accessible entrance' : 'ეტლით ხელმისაწვდომი შესასვლელი',
    ramp: isEn ? 'Ramp' : 'პანდუსი',
    toilet: isEn ? 'Accessible restroom' : 'ადაპტირებული საპირფარეშო',
    parking: isEn ? 'Wheelchair-accessible car park' : 'ობიექტის შშმ პარკინგი',
    path: isEn ? 'Path' : 'ბილიკი',
    braille: isEn ? 'Path' : 'ბილიკი',
    elevator: isEn ? 'Elevator' : 'ლიფტი',
    entrance: isEn ? 'Step-Free' : 'უსაფეხურო'
  };

  const categoryLabels = {
    cafe: isEn ? 'Cafe' : 'კაფე',
    pharmacy: isEn ? 'Pharmacy' : 'აფთიაქი',
    clinic: isEn ? 'Clinic' : 'კლინიკა',
    bank: isEn ? 'Bank' : 'ბანკი',
    shop: isEn ? 'Shop' : 'მაღაზია',
    mall: isEn ? 'Mall' : 'მოლი',
    park: isEn ? 'Park' : 'პარკი',
    hotel: isEn ? 'Hotel' : 'სასტუმრო',
    museum: isEn ? 'Museum' : 'მუზეუმი',
    metro: isEn ? 'Metro' : 'მეტრო',
    notary: isEn ? 'Notary' : 'სანოტარო',
    beauty: isEn ? 'Beauty' : 'სილამაზე',
    school: isEn ? 'School' : 'სკოლა'
  };

  const activeItems = [];
  activeFeaturesList.forEach(feat => {
    activeItems.push({
      type: 'feature',
      id: feat,
      label: featureLabels[feat] || feat
    });
  });

  activeCategoriesList.forEach(cat => {
    if (cat && cat !== 'all') {
      activeItems.push({
        type: 'category',
        id: cat,
        label: categoryLabels[cat] || cat
      });
    }
  });

  if (badgeCnt) badgeCnt.textContent = activeItems.length;

  if (summaryBar && chipsContainer) {
    if (activeItems.length > 0) {
      summaryBar.style.display = 'block';
      chipsContainer.innerHTML = activeItems.map(item => `
        <span class="drawer-active-tag">
          <span>${item.label}</span>
          <button type="button" class="drawer-active-tag-remove" onclick="${item.type === 'feature' ? `toggleFeatureFilter('${item.id}')` : `toggleCategoryFilter('${item.id}')`}" title="${isEn ? 'Remove' : 'წაშლა'}">✕</button>
        </span>
      `).join('');
    } else {
      summaryBar.style.display = 'none';
      chipsContainer.innerHTML = '';
    }
  }

  // Sync Left Rail badge
  const railBadge = document.getElementById('rail-filters-count-badge');
  if (railBadge) {
    if (activeItems.length > 0) {
      railBadge.textContent = activeItems.length;
      railBadge.style.display = 'inline-flex';
    } else {
      railBadge.style.display = 'none';
    }
  }
}
window.updateDrawerFiltersUI = updateDrawerFiltersUI;

/**
 * Set subfilter for Drawer Cabinet missions (offered | active | pending | completed)
 */
function setDrawerCabinetSubFilter(filterStatus) {
  window.cabinetMissionsSubFilter = filterStatus;
  
  // Highlight active tab
  const tabs = ['offered', 'active', 'pending', 'friends', 'tours', 'completed'];
  tabs.forEach(tab => {
    const tabEl = document.getElementById('drawer-subfilter-' + tab);
    if (tabEl) {
      tabEl.classList.toggle('active', tab === filterStatus);
    }
  });

  loadDrawerMissions(filterStatus);
}
window.setDrawerCabinetSubFilter = setDrawerCabinetSubFilter;

/**
 * Loads user missions into the drawer cabinet missions container with full status filtering
 */
let drawerMissionCompletionTimer;
async function loadDrawerMissions(statusFilter, more = false, quiet = false) {
  clearTimeout(drawerMissionCompletionTimer);
  const container = document.getElementById('drawer-cabinet-missions-list');
  if (!container) return;

  const expandedMissionInfo = new Set([...container.querySelectorAll('.drawer-mission-extra[open]')].map(el => el.dataset.missionId));
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  if (!quiet) container.innerHTML = `<div style="text-align: center; padding: 24px; color: var(--text-light); font-size: 0.82rem;">${isEn ? 'Loading missions...' : 'მისიები იტვირთება...'}</div>`;

  try {
    const filterToStatus={active:'accepted',offered:'offered',pending:'pending',friends:'friends',tours:'tours',completed:'completed'};
    let chosen=statusFilter||window.cabinetMissionsSubFilter;
    if(!chosen){const first=await window.loadOutingMissionFeed({feed:'mine',limit:1},'drawer-counts');chosen=first.counts.offered?'offered':first.counts.accepted?'active':first.counts.pending&&currentUser?.role!=='volunteer'?'pending':first.counts.friends?'friends':first.counts.tours?'tours':'completed';}
    const scope=String(currentUser?.id)+':'+chosen;if(window.drawerMissionFeedScope!==scope){window.drawerMissionFeedScope=scope;window.drawerMissionFeedLimit=30;}if(more)window.drawerMissionFeedLimit+=30;
    const feed=await window.loadOutingMissionFeed({feed:'mine',status:filterToStatus[chosen]||'accepted',limit:window.drawerMissionFeedLimit},'drawer-missions:'+scope);
    const requests=feed.rows;window.cabinetMissionsSubFilter=chosen;
    
    if (typeof currentUser === 'undefined' || !currentUser) {
      container.innerHTML = `<div style="text-align: center; padding: 24px; color: var(--text-light); font-size: 0.84rem;">${isEn ? 'Please sign in to view missions' : 'გთხოვთ გაიაროთ ავტორიზაცია'}</div>`;
      return;
    }

    const isVolunteer = currentUser.role === 'volunteer' || currentUser.is_volunteer;

    // Filter for current user
    let userRequests = [];
    if (isVolunteer) {
      userRequests = (requests || []).filter(r => r.volunteer_id === currentUser.id || r.status === 'pending' || (r.status === 'tours' && r.requester_id === currentUser.id));
    } else {
      userRequests = (requests || []).filter(r => r.requester_id === currentUser.id);
    }

    // Separate by status
    const offeredRequests = userRequests.filter(r => r.status === 'offered');
    const activeRequests = userRequests.filter(r => r.status === 'accepted' || r.status === 'confirmed');
    const pendingRequests = userRequests.filter(r => r.status === 'pending');
    const friendsRequests = userRequests.filter(r => r.status === 'friends');
    const toursRequests = userRequests.filter(r => r.status === 'tours');
    const completedRequests = userRequests.filter(r => r.status === 'completed');

    // Update count badges
    const cntOffered = document.getElementById('drawer-cnt-offered');
    const cntActive = document.getElementById('drawer-cnt-active');
    const cntPending = document.getElementById('drawer-cnt-pending');
    const cntCompleted = document.getElementById('drawer-cnt-completed');
    const totalBadge = document.getElementById('drawer-cabinet-missions-total-badge');

    if (cntOffered) cntOffered.textContent = feed.counts.offered||0;
    if (cntActive) cntActive.textContent = feed.counts.accepted||0;
    if (cntPending) cntPending.textContent = feed.counts.pending||0;
    if (cntCompleted) cntCompleted.textContent = feed.counts.completed||0;
    if (totalBadge) totalBadge.textContent = Object.values(feed.counts).reduce((n,c)=>n+c,0);

    // Synchronize volunteer cabinet header stats in real-time
    if (isVolunteer) {
      const hoursEl = document.getElementById('drawer-cab-vol-hours');
      const missionsEl = document.getElementById('drawer-cab-vol-missions');
      if (hoursEl && typeof currentUser.volunteer_hours !== 'undefined') {
        hoursEl.textContent = currentUser.volunteer_hours;
      }
      if (missionsEl) {
        const cCount = Math.max(Number(currentUser.completed_missions || 0), completedRequests.length);
        missionsEl.textContent = cCount;
      }
    }

    // Determine current active subfilter
    let currentSub = statusFilter || window.cabinetMissionsSubFilter;
    if (!currentSub) {
      if (offeredRequests.length > 0) currentSub = 'offered';
      else if (activeRequests.length > 0) currentSub = 'active';
      else if (!isVolunteer && pendingRequests.length > 0) currentSub = 'pending';
      else currentSub = 'offered';
    }
    window.cabinetMissionsSubFilter = currentSub;

    // Update tab active state
    ['offered', 'active', 'pending', 'friends', 'tours', 'completed'].forEach(tab => {
      const tabEl = document.getElementById('drawer-subfilter-' + tab);
      if (tabEl) {
        tabEl.classList.toggle('active', tab === currentSub);
        if ((tab === 'pending' || tab === 'friends') && isVolunteer) {
          tabEl.style.display = 'none'; // Volunteer doesn't have pending sent requests tab
        } else {
          tabEl.style.display = 'inline-flex';
        }
      }
    });

    // Update hint text
    const hintEl = document.getElementById('drawer-subfilter-hint');
    if (hintEl) {
      if (currentSub === 'tours') {
        hintEl.textContent = isEn ? 'Your saved sightseeing tours' : 'შენ მიერ შენახული ტურისტული ტურები';
      } else if (currentSub === 'friends') {
        hintEl.textContent = isEn ? 'Invitations from friends awaiting your response' : 'მეგობრების მოწვევები, რომლებიც თქვენს პასუხს ელოდება';
      } else if (currentSub === 'offered') {
        hintEl.innerHTML = `<span class="material-symbols-rounded" style="font-size: 16px; color: #f59e0b; vertical-align: middle;">lightbulb</span> <span>${isVolunteer 
          ? (isEn ? 'Offers sent to users awaiting confirmation' : 'შეთავაზებები, რომლებიც გაუგზავნეთ შშმ პირს და ელოდებით დასტურს') 
          : (isEn ? 'Volunteer offers awaiting your confirmation' : 'მოხალისეების შემოთავაზებები, რომლებიც ელოდება თქვენს დადასტურებას')}</span>`;
      } else if (currentSub === 'active') {
        hintEl.innerHTML = `<span class="material-symbols-rounded" style="font-size: 16px; color: #f59e0b; vertical-align: middle;">lightbulb</span> <span>${isEn ? 'Mutually confirmed active missions' : 'მისიები, რომლებიც არის ორმხრივად დადასტურებული'}</span>`;
      } else if (currentSub === 'pending') {
        hintEl.innerHTML = `<span class="material-symbols-rounded" style="font-size: 16px; color: #f59e0b; vertical-align: middle;">lightbulb</span> <span>${isEn ? 'Requests waiting for an escort volunteer' : 'მისიები, სადაც გაგზავნილია მოთხოვნა და ველოდებით მოხალისეს'}</span>`;
      } else if (currentSub === 'completed') {
        hintEl.innerHTML = `<span class="material-symbols-rounded" style="font-size: 16px; color: #f59e0b; vertical-align: middle;">lightbulb</span> <span>${isEn ? 'Completed assistance missions' : 'მისიები, რომლებიც უკვე წარმატებით დასრულდა'}</span>`;
      }
    }

    // Select filtered items
    let filteredList = [];
    if (currentSub === 'offered') filteredList = offeredRequests;
    else if (currentSub === 'active') filteredList = activeRequests;
    else if (currentSub === 'pending') filteredList = pendingRequests;
    else if (currentSub === 'friends') filteredList = friendsRequests;
    else if (currentSub === 'tours') filteredList = toursRequests;
    else if (currentSub === 'completed') filteredList = completedRequests;

    filteredList.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

    if (filteredList.length === 0) {
      container.innerHTML = `
        <div class="drawer-missions-empty">
          <div style="margin-bottom: 6px;"><span class="material-symbols-rounded" style="font-size: 36px; color: #94a3b8;">folder_open</span></div>
          <div style="font-weight: 600; font-size: 0.88rem; color: var(--heading); margin-bottom: 4px;">
            ${isEn ? 'No missions in this section' : 'ამ სტატუსით მისიები არ არის'}
          </div>
          <div style="font-size: 0.78rem; color: var(--text-light); max-width: 260px; line-height: 1.4;">
            ${isEn ? 'New requests or offers will appear here automatically.' : 'ახალი მოთხოვნები ან შეთავაზებები ავტომატურად გამოჩნდება ამ განყოფილებაში.'}
          </div>
        </div>
      `;
      return;
    }

    let nextCompletionAt = Infinity;
    container.innerHTML = filteredList.map(req => {
      const isReqOffered = !req.outing_readonly && (req.status === 'offered');
      const isReqActive = !req.outing_readonly && (req.status === 'accepted' || req.status === 'confirmed');
      const datePart = String(req.date_time || '').match(/^\d{4}-\d{2}-\d{2}/)?.[0];
      const scheduledEnd = datePart && req.end_time ? Date.parse(`${datePart}T${req.end_time}:00+04:00`) : NaN;
      if (isReqActive && Number.isFinite(scheduledEnd) && scheduledEnd > Date.now()) nextCompletionAt = Math.min(nextCompletionAt, scheduledEnd);
      const completionReady = Number.isFinite(scheduledEnd) && Date.now() >= scheduledEnd;
      const alreadyConfirmed = isVolunteer ? req.volunteer_confirmed_complete : req.requester_confirmed_complete;
      const isReqPending = !req.outing_readonly && (req.status === 'pending');
      const isReqCompleted = !req.outing_readonly && (req.status === 'completed');

      let assistanceTitle = req.assistance_type || (isEn ? 'Companion' : 'თანხლება');
      if (req.assistance_type === 'wheelchair') assistanceTitle = isEn ? 'Wheelchair Escort' : 'ეტლით თანხლება';
      if (req.assistance_type === 'sight') assistanceTitle = isEn ? 'Visual Navigation' : 'მხედველობითი ასისტენცია';
      if (req.assistance_type === 'physical') assistanceTitle = isEn ? 'Physical Support' : 'ფიზიკური დახმარება';
      if (req.assistance_type === 'social') assistanceTitle = isEn ? 'Social Companion' : 'კომუნიკაცია / მეგზური';

      let placeObj = null;
      if (req.place_id && typeof allPlaces !== 'undefined' && Array.isArray(allPlaces)) {
        placeObj = allPlaces.find(p => String(p.id) === String(req.place_id));
      }

      const destinationName = req.place_title || req.place_name || placeObj?.name || (isEn ? 'Destination Point' : 'დანიშნულების ადგილი');
      const destinationAddr = placeObj?.address || req.destination_address || '';
      const meetingPoint = req.meeting_point || req.pickup_address || req.address || '';
      const dateTimeStr = req.date_time || [req.date, req.start_time].filter(Boolean).join(' ') || '';
      const commentText = req.comment || req.special_notes || '';
      const additionalInfo = (typeof renderRequestNeeds === 'function' ? renderRequestNeeds(req) : '')
        + (typeof renderRequesterProfileNeeds === 'function' ? renderRequesterProfileNeeds(req) : '');
      const missionInfoId = encodeURIComponent(String(req.id));

      return `
        <div class="drawer-mission-card ${currentSub}">
          <div class="drawer-mission-top">
            <div class="drawer-mission-title-group">
              <div class="drawer-mission-place-row" onclick="focusMissionOnMap('${req.id}', '${req.place_id || ''}');" style="cursor: pointer;" title="${isEn ? 'View on map' : 'რუკაზე ნახვა'}">
                <h4 class="drawer-mission-title">${destinationName}</h4>
              </div>
            </div>
            <span class="drawer-mission-status ${currentSub}">
              ${currentSub === 'offered' ? (isEn ? 'Offered' : 'შეთავაზება') : ''}
              ${currentSub === 'active' ? (isEn ? 'Active' : 'დადასტურებული') : ''}
              ${currentSub === 'pending' ? (isEn ? 'Pending' : 'მოლოდინში') : ''}
              ${currentSub === 'friends' ? (isEn ? 'Friends' : 'მეგობრები') : ''}
              ${currentSub === 'tours' ? (isEn ? 'Tour' : 'ტური') : ''}
              ${currentSub === 'completed' ? (isEn ? 'Completed' : 'შესრულებული') : ''}
            </span>
          </div>

          ${window.renderOutingMissionTags?.(req) || ''}
          <div class="drawer-mission-details">
            <div class="drawer-mission-detail-row drawer-mission-subtags">
              <span class="drawer-detail-icon">${req.assistance_type === 'physical' || req.assistance_type === 'social' ? `<span class="material-symbols-rounded">${req.assistance_type === 'physical' ? 'directions_walk' : 'forum'}</span>` : accessibilityIcon(req.assistance_type, 18)}</span>
              <span class="drawer-detail-label">${isEn ? 'Special need:' : 'სპეციალური საჭიროება:'}</span>
              <span class="drawer-detail-text">${assistanceTitle}</span>
            </div>
            <div class="drawer-mission-detail-row">
              <span class="drawer-detail-icon"><span class="material-symbols-rounded">place</span></span>
              <span class="drawer-detail-label">${isEn ? 'Meeting Point:' : 'შეხვედრის ადგილი:'}</span>
              <span class="drawer-detail-text">${meetingPoint || (isEn ? 'Location specified on map' : 'მითითებულია რუკაზე')}</span>
            </div>
            ${destinationAddr ? `
              <div class="drawer-mission-detail-row">
                <span class="drawer-detail-icon"><span class="material-symbols-rounded">flag</span></span>
                <span class="drawer-detail-label">${isEn ? 'Destination:' : 'დანიშნულება:'}</span>
                <span class="drawer-detail-text">${destinationAddr}</span>
              </div>
            ` : ''}
            ${dateTimeStr ? `
              <div class="drawer-mission-detail-row">
                <span class="drawer-detail-icon"><span class="material-symbols-rounded">calendar_today</span></span>
                <span class="drawer-detail-label">${isEn ? 'Date & Time:' : 'თარიღი & დრო:'}</span>
                <span class="drawer-detail-text">${formatMissionDateTime(dateTimeStr)}</span>
              </div>
            ` : ''}
            ${req.hours_calculated ? `
              <div class="drawer-mission-detail-row">
                <span class="drawer-detail-icon"><span class="material-symbols-rounded">schedule</span></span>
                <span class="drawer-detail-label">${isEn ? 'Duration:' : 'ხანგრძლივობა:'}</span>
                <span class="drawer-detail-text">${Math.round(Number(req.hours_calculated) * 60)} ${isEn ? 'min' : 'წთ'}</span>
              </div>
            ` : ''}
            ${commentText ? `
              <div class="drawer-mission-comment-box">
                <div class="drawer-comment-header">
                  <span class="drawer-comment-icon"><span class="material-symbols-rounded">edit_note</span></span>
                  <span class="drawer-comment-label">${isEn ? 'Important Note / Instructions:' : 'მნიშვნელოვანი შენიშვნა მეგზურისთვის:'}</span>
                </div>
                <div class="drawer-comment-text">${typeof escapeMissionHtml === 'function' ? escapeMissionHtml(commentText) : commentText}</div>
              </div>
            ` : ''}
          </div>

          ${additionalInfo ? (window.innerWidth > 768 ? `
            <details class="drawer-mission-extra" data-mission-id="${missionInfoId}"${expandedMissionInfo.has(missionInfoId) ? ' open' : ''}>
              <summary>${isEn ? 'Additional information' : 'დამატებითი ინფორმაცია'}</summary>
              <div class="drawer-mission-extra-content">${additionalInfo}</div>
            </details>
          ` : additionalInfo) : ''}

          ${window.renderOutingMissionActions?.(req) || ''}
          ${isReqOffered ? `
            <div class="drawer-mission-offer-box">
              ${!isVolunteer ? `
                <div class="drawer-mission-counterpart">
                  <img src="${req.volunteer_avatar || '/hub_logo.png'}" class="drawer-mission-user-avatar" onerror="this.src='/hub_logo.png';" alt="" />
                  <div>
                    <div class="drawer-counterpart-name">${req.volunteer_name || (isEn ? 'Volunteer' : 'მოხალისე')}</div>
                    <div class="drawer-counterpart-sub"><span class="material-symbols-rounded" style="font-size: 15px; color: #16a34a; vertical-align: middle;">verified</span> ${isEn ? 'Verified Volunteer' : 'ვერიფიცირებული მოხალისე'}</div>
                  </div>
                </div>
                <div class="drawer-mission-actions-row">
                  <button type="button" class="drawer-action-btn accept" onclick="confirmOffer('${req.id}')">
                    <span class="material-symbols-rounded" style="font-size: 15px; vertical-align: middle; margin-right: 2px;">check</span> ${isEn ? 'Accept Offer' : 'დათანხმება'}
                  </button>
                  <button type="button" class="drawer-action-btn decline" onclick="declineOffer('${req.id}')">
                    <span class="material-symbols-rounded" style="font-size: 15px; vertical-align: middle; margin-right: 2px;">close</span> ${isEn ? 'Decline' : 'უარყოფა'}
                  </button>
                  <button type="button" class="drawer-action-btn chat" onclick="openChatModal('${req.id}')">
                    <span class="material-symbols-rounded" style="font-size: 16px; vertical-align: middle; margin-right: 3px;">chat</span> ${isEn ? 'Chat' : 'ჩატი'}
                  </button>
                </div>
              ` : `
                <div class="drawer-mission-counterpart">
                  <img src="${req.user_avatar || '/hub_logo.png'}" class="drawer-mission-user-avatar" onerror="this.src='/hub_logo.png';" alt="" />
                  <div>
                    <div class="drawer-counterpart-name">${req.user_name || (isEn ? 'Member' : 'მომხმარებელი')}</div>
                    <div class="drawer-counterpart-sub"><span class="material-symbols-rounded" style="font-size: 15px; color: #eab308; vertical-align: middle;">schedule</span> ${isEn ? 'Awaiting Member Confirmation' : 'ველოდებით ბენეფიციარის დასტურს'}</div>
                  </div>
                </div>
                <div class="drawer-mission-actions-row">
                  <button type="button" class="drawer-action-btn chat full-width" onclick="openChatModal('${req.id}')">
                    <span class="material-symbols-rounded" style="font-size: 16px; vertical-align: middle; margin-right: 3px;">chat</span> ${isEn ? 'Chat' : 'ჩატის გახსნა'}
                  </button>
                </div>
              `}
            </div>
          ` : ''}

          ${isReqActive ? `
            <div class="drawer-mission-active-box">
              <div class="drawer-mission-counterpart">
                <img src="${(isVolunteer ? req.user_avatar : req.volunteer_avatar) || '/hub_logo.png'}" class="drawer-mission-user-avatar" onerror="this.src='/hub_logo.png';" alt="" />
                <div>
                  <div class="drawer-counterpart-name">${(isVolunteer ? req.user_name : req.volunteer_name) || (isEn ? 'Companion' : 'მეგზური')}</div>
                  <div class="drawer-counterpart-sub"><span class="material-symbols-rounded" style="font-size: 15px; vertical-align: middle;">call</span> ${(isVolunteer ? req.user_phone : req.volunteer_phone) || (isEn ? 'Phone shared' : 'ნომერი გაზიარებულია')}</div>
                </div>
              </div>
              <div class="drawer-mission-actions-row">
                <button type="button" class="drawer-action-btn chat" onclick="openChatModal('${req.id}')">
                  <span class="material-symbols-rounded" style="font-size: 16px; vertical-align: middle; margin-right: 3px;">chat</span> ${isEn ? 'Open Chat' : 'ჩატი'}
                </button>
                ${completionReady && !alreadyConfirmed ? `<button type="button" class="drawer-action-btn complete" onclick="confirmCompleteRequest('${req.id}')">
                  <span class="material-symbols-rounded" style="font-size: 15px; vertical-align: middle; margin-right: 2px;">check_circle</span> ${isEn ? 'Complete' : 'დასრულება'}
                </button>` : ''}
              </div>
              ${completionReady && alreadyConfirmed ? `<div style="margin-top:8px;color:#16a34a;font-size:12px;">${isEn ? 'You confirmed completion. Waiting for the other participant.' : 'დასრულება დაადასტურეთ. ველოდებით მეორე მხარეს.'}</div>` : ''}
            </div>
          ` : ''}

          ${isReqPending ? `
            <div class="drawer-mission-pending-box">
              <div class="drawer-mission-pending-text">
                <span class="material-symbols-rounded" style="font-size: 15px; color: #f59e0b; vertical-align: middle;">schedule</span> ${req.outing_plan?.guide?.waiting_for_members ? (isEn ? 'Awaiting friends’ responses' : 'მეგობრების პასუხის მოლოდინში') : (isEn ? 'Searching for a nearby volunteer...' : 'მოხალისის ძიება მიმდინარეობს...')}
              </div>
              <div class="drawer-mission-actions-row">
                <button type="button" class="drawer-action-btn decline full-width" onclick="deleteRequest('${req.id}')">
                  <span class="material-symbols-rounded" style="font-size: 15px; vertical-align: middle; margin-right: 2px;">cancel</span> ${isEn ? 'Cancel Request' : 'მოთხოვნის გაუქმება'}
                </button>
              </div>
            </div>
          ` : ''}

          ${isReqCompleted&&!req.outing_id&&typeof renderMissionPlaceReviewButton==='function'?renderMissionPlaceReviewButton(req,'drawer-action-btn review full-width'):''}
          ${isReqCompleted && !isVolunteer && (!req.rating || req.rating === 0) && typeof openVolunteerReviewModal === 'function' ? `
            <div class="drawer-mission-completed-box">
              ${(!isVolunteer && (!req.rating || req.rating === 0) && typeof openVolunteerReviewModal === 'function') ? `
                <button type="button" class="drawer-action-btn review full-width" onclick="openVolunteerReviewModal('${req.id}', '${req.volunteer_id}')">
                  <span class="material-symbols-rounded" style="font-size: 15px; color: #f59e0b; vertical-align: middle;">star</span> ${isEn ? 'Rate Volunteer' : 'შეაფასეთ მოხალისე'}
                </button>
              ` : ''}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
    window.compactMissionCards?.(container,filteredList);
    window.attachFeedMore(container,feed.has_more,()=>loadDrawerMissions(chosen,true));
    if (nextCompletionAt < Infinity && nextCompletionAt - Date.now() < 2147483000) {
      drawerMissionCompletionTimer = setTimeout(() => loadDrawerMissions(chosen, false, true), Math.max(0, nextCompletionAt - Date.now() + 1000));
    }

  } catch(e) {
    console.error("loadDrawerMissions error:", e);
    container.innerHTML = `<div style="text-align: center; padding: 20px; color: #ef4444; font-size: 0.82rem;">${isEn ? 'Error loading missions' : 'მისიების ჩატვირთვა ვერ მოხერხდა'}</div>`;
  }
}
window.loadDrawerMissions = loadDrawerMissions;

// Wrap renderCabinet to keep drawer missions synchronized
if (typeof window.originalRenderCabinet === 'undefined' && typeof renderCabinet === 'function') {
  window.originalRenderCabinet = renderCabinet;
  window.renderCabinet = async function() {
    await window.originalRenderCabinet.apply(this, arguments);
    if (typeof loadDrawerMissions === 'function') {
      loadDrawerMissions();
    }
  };
}

/**
 * Handle Auth Login inside drawer
 */
async function handleDrawerLogin(e) {
  if (e) e.preventDefault();
  const user = document.getElementById('drawer-login-user')?.value.trim();
  const pass = document.getElementById('drawer-login-pass')?.value;
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  if (!user || !pass) {
    if (typeof showToast === 'function') {
      window.imvFormError?.('drawer-login-form',!user?'drawer-login-user':'drawer-login-pass',isEn ? 'Enter your email and password' : 'შეიყვანე ელფოსტა და პაროლი');
    }
    return;
  }

  try {
    const res = await fetch('auth.php?action=login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: user, password: pass })
    });
    const data = await res.json();
    if (data.success) {
      currentUser = data.user;
      try { localStorage.setItem('inclusivehub_user', JSON.stringify(currentUser)); } catch(e){}
      if (typeof updateAuthProfileUI === 'function') updateAuthProfileUI();
      if (typeof toggleVolunteerMode === 'function') {
        toggleVolunteerMode(currentUser.role === 'volunteer' || !!currentUser.is_volunteer);
      }

      if (window.innerWidth <= 768) {
        if (typeof closeAuthModal === 'function') closeAuthModal();
        if (typeof openCabinetModal === 'function') openCabinetModal();
      } else switchDrawerView('cabinet');
    } else {
      if (typeof showToast === 'function') {
        window.imvFormError?.('drawer-login-form','drawer-login-pass',data.error || (isEn ? 'Check your email and password' : 'შეამოწმე ელფოსტა და პაროლი'));
      }
    }
  } catch(err) {
    console.error('Login error:', err);
    if (typeof showToast === 'function') {
      window.imvFormError?.('drawer-login-form','',isEn ? 'Login failed. Please try again.' : 'შესვლა ვერ მოხერხდა. სცადე ხელახლა.');
    }
  }
}

/**
 * Handle Auth Registration inside drawer
 */
async function handleDrawerRegister(e) {
  if (e) e.preventDefault();
  const name = document.getElementById('drawer-reg-name')?.value.trim();
  const email = document.getElementById('drawer-reg-email')?.value.trim();
  const pass = document.getElementById('drawer-reg-pass')?.value;
  const passConfirm = document.getElementById('drawer-reg-pass-confirm')?.value;
  const phone = document.getElementById('drawer-reg-phone')?.value.trim();
  const roleSelect = window.selectedDrawerRegRole || document.getElementById('drawer-reg-role')?.value || 'beneficiary';
  const role = (roleSelect === 'volunteer') ? 'volunteer' : 'requester';
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  if (passConfirm && pass !== passConfirm) {
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Passwords do not match' : 'პაროლები არ ემთხვევა ერთმანეთს', 'error');
    }
    return;
  }

  const agreeCheck = document.getElementById('drawer-reg-agree');
  if (agreeCheck && !agreeCheck.checked) {
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Please agree to the Terms of Service and Privacy Policy' : 'გთხოვთ დაეთანხმოთ წესებს და კონფიდენციალურობის პოლიტიკას', 'error');
    }
    return;
  }

  if (!name || !email || !pass) {
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Please fill in all required fields' : 'შეავსეთ ყველა სავალდებულო ველი', 'error');
    }
    return;
  }

  const baseUser = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') || 'user';

  try {
    const res = await fetch('auth.php?action=register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: baseUser,
        full_name: name,
        email: email,
        password: pass,
        phone: phone || '599000000',
        age: 25,
        role: role
      })
    });
    const data = await res.json();
    if (data.success) {
      currentUser = data.user;
      try { localStorage.setItem('inclusivehub_user', JSON.stringify(currentUser)); } catch(e){}
      if (typeof updateAuthProfileUI === 'function') updateAuthProfileUI();
      if (typeof showToast === 'function') {
        showToast(isEn ? 'Registration successful!' : 'რეგისტრაცია წარმატებით დასრულდა!', 'success');
      }
      if (currentUser.role === 'volunteer') {
        if (typeof toggleVolunteerMode === 'function') toggleVolunteerMode(true);
      }
      if (window.innerWidth <= 768) {
        if (typeof closeAuthModal === 'function') closeAuthModal();
        if (typeof openCabinetModal === 'function') openCabinetModal();
      } else switchDrawerView('cabinet');
    } else {
      if (typeof showToast === 'function') {
        showToast(data.error || (isEn ? 'Registration failed' : 'რეგისტრაცია ვერ მოხერხდა'), 'error');
      }
    }
  } catch(err) {
    console.error('Register error:', err);
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Registration error' : 'შეცდომა რეგისტრაციისას', 'error');
    }
  }
}

/**
 * Switch Auth Subtab (Login vs Register) inside drawer
 */
function switchDrawerAuthTab(tab) {
  const loginForm = document.getElementById('drawer-auth-login-section');
  const regForm = document.getElementById('drawer-auth-reg-section');
  const loginTabBtn = document.getElementById('drawer-tab-login');
  const regTabBtn = document.getElementById('drawer-tab-reg');

  if (tab === 'login') {
    if (loginForm) loginForm.style.display = 'block';
    if (regForm) regForm.style.display = 'none';
    if (loginTabBtn) loginTabBtn.classList.add('active');
    if (regTabBtn) regTabBtn.classList.remove('active');
  } else {
    if (loginForm) loginForm.style.display = 'none';
    if (regForm) regForm.style.display = 'block';
    if (loginTabBtn) loginTabBtn.classList.remove('active');
    if (regTabBtn) regTabBtn.classList.add('active');
  }

  if (typeof renderGoogleIdentityButtons === 'function') {
    setTimeout(renderGoogleIdentityButtons, 80);
  }
}


let drawerCompanionStep=1;
const drawerCompanionTitles={ge:['ადგილები','თანამგზავრები','დრო','დახმარება','საჭიროებები','კონტაქტი','გადამოწმება'],en:['Places','Company','Time','Assistance','Needs','Contact','Review']};
const drawerCompanionShortTitles={ge:['ადგილები','მეგობრები','დრო','დახმარება','საჭიროებები','კონტაქტი','შეჯამება'],en:['Places','Friends','Time','Help','Needs','Contact','Review']};
function syncDrawerCompanionStepTrack(step){const en=typeof currentLanguage!=='undefined'&&currentLanguage==='en';document.querySelectorAll('#drawer-companion-form .companion-step-track li').forEach(function(item){const number=Number(item.dataset.step);item.classList.toggle('is-current',number===step);item.classList.toggle('is-complete',number<step);item.querySelector('.companion-step-label').textContent=drawerCompanionShortTitles[en?'en':'ge'][number-1];if(number===step)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current')})}
function initializeDrawerCompanionWizard(){drawerCompanionStep=1;showDrawerCompanionStep(1)}
function validateDrawerCompanionStep(step){if(step===1&&!document.getElementById('drawer-req-place-id')?.value){if(typeof showToast==='function')showToast((typeof currentLanguage!=='undefined'&&currentLanguage==='en')?'Please select a destination venue':'გთხოვთ აირჩიოთ დანიშნულების ობიექტი','error');return false}let ids=[];if(step===3)ids=['drawer-req-pickup','drawer-req-date','drawer-req-start-time','drawer-req-end-time'];if(step===6)ids=['drawer-req-name','drawer-req-phone'];for(const id of ids){const e=document.getElementById(id);if(!e||!String(e.value||'').trim()){if(e&&e.closest('.drawer-req-step')?.classList.contains('active'))e.focus();if(typeof showToast==='function')showToast((typeof currentLanguage!=='undefined'&&currentLanguage==='en')?'Please complete this field':'გთხოვთ შეავსოთ მონიშნული ველი','error');return false}}return true}
function changeDrawerCompanionStep(d){if(d>0&&!validateDrawerCompanionStep(drawerCompanionStep))return;drawerCompanionStep=Math.max(1,Math.min(7,drawerCompanionStep+d));showDrawerCompanionStep(drawerCompanionStep)}
function drawerSelectedText(id){const e=document.getElementById(id);return e&&e.options[e.selectedIndex]?e.options[e.selectedIndex].textContent.trim():''}
function drawerEsc(v){const e=document.createElement('div');e.textContent=v==null?'':String(v);return e.innerHTML}
function showDrawerCompanionStep(step){drawerCompanionStep=step;document.querySelectorAll('#drawer-companion-form .drawer-req-step').forEach(function(e){e.classList.toggle('active',Number(e.dataset.drawerStep)===step)});const en=typeof currentLanguage!=='undefined'&&currentLanguage==='en',c=document.getElementById('drawer-req-step-count'),n=document.getElementById('drawer-req-step-name'),p=document.getElementById('drawer-req-progress'),b=document.getElementById('drawer-req-back'),next=document.getElementById('drawer-req-next'),submit=document.getElementById('drawer-req-submit');if(c)c.textContent=en?'Step '+step+' of 7':'ნაბიჯი '+step+' / 7';if(n)n.textContent=drawerCompanionTitles[en?'en':'ge'][step-1];if(p)p.style.width=(step*100/7)+'%';syncDrawerCompanionStepTrack(step);if(b)b.style.display=step===1?'none':'inline-flex';if(next)next.style.display=step===7?'none':'';if(submit)submit.style.display=step===7?'inline-flex':'none';if(step===7)renderDrawerCompanionReview();const view=document.getElementById('drawer-view-companion');if(view)view.scrollTo({top:0,behavior:'smooth'})}
function renderDrawerCompanionReview() {
  const box = document.getElementById('drawer-req-review');
  if (!box) return;
  const en = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  const value = id => document.getElementById(id)?.value || '';
  const place = document.getElementById('drawer-companion-place-name')?.textContent || value('drawer-req-custom-destination');
  const dateTime = formatMissionDateTime(value('drawer-req-date') + ' ' + value('drawer-req-start-time'), en ? 'en' : 'ge');
  const rows = [
    [en ? 'Route' : 'მარშრუტი', ''],
    [en ? 'Date and time' : 'თარიღი და დრო', dateTime],
    [en ? 'Assistance' : 'დახმარება', drawerSelectedText('drawer-req-type')],
    [en ? 'Needs' : 'საჭიროებები', ''],
    [en ? 'Contact and priority' : 'დაკავშირება და პრიორიტეტი', drawerSelectedText('drawer-req-contact') + ' · ' + drawerSelectedText('drawer-req-urgency')]
  ];
  const note = value('drawer-req-notes').trim();
  if (note) rows.push([en ? 'Additional information' : 'დამატებითი ინფორმაცია', note]);
  box.innerHTML = rows.map(function(row, index) {
    if (index === 0) {
      const stops = [
        [en ? 'Starting point' : 'საწყისი წერტილი', value('drawer-req-pickup'), 'radio_button_checked'],
        [en ? 'Destination' : 'საბოლოო წერტილი', place, 'location_on']
      ];
      return '<div class="drawer-review-row drawer-review-route"><small>' + drawerEsc(row[0]) + '</small>' + stops.map(stop =>
        '<div class="drawer-review-stop">' + (stop[2] === 'radio_button_checked' ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" style="color:var(--primary,#0284c7);margin-top:3px;display:block"><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>' : '<span class="material-symbols-rounded" aria-hidden="true">' + stop[2] + '</span>') + '<div><small>' + drawerEsc(stop[0]) + '</small><strong>' + drawerEsc(stop[1]) + '</strong></div></div>'
      ).join('') + '</div>';
    }
    if (index === 3) {
      const needs = [
        ['language', en ? 'Communication language' : 'კომუნიკაციის ენა'],
        ['wheelchair', en ? 'Wheelchair' : 'ეტლი'],
        ['vehicle', en ? 'Vehicle' : 'ავტომობილი'],
        ['animal', en ? 'Assistance animal' : 'დამხმარე ცხოველი'],
        ['sign', en ? 'Sign language' : 'ჟესტური ენის ცოდნა']
      ];
      return '<div class="drawer-review-row"><small>' + accessibilityIcon('other', 16) + drawerEsc(row[0]) + '</small>' + needs.map(need =>
        '<div style="font-size:13px;line-height:1.5;margin-top:4px;overflow-wrap:anywhere"><span style="color:var(--text-light)">' + drawerEsc(need[1]) + ': </span><span style="color:var(--heading)">' + drawerEsc(drawerSelectedText('drawer-req-' + need[0])) + '</span></div>'
      ).join('') + '</div>';
    }
    const icon = index === 2 ? (accessibilityIcon(value('drawer-req-type'), 16) || '<span class="material-symbols-rounded" aria-hidden="true">volunteer_activism</span>') : '';
    const extra = index === 1 ? '<span class="drawer-review-time-extra">' + drawerEsc((en ? 'Until ' : 'დასრულება: ') + value('drawer-req-end-time') + (en ? '' : ' სთ.') ) + '</span>' : '';
    return '<div class="drawer-review-row"><small>' + icon + drawerEsc(row[0]) + '</small><strong>' + drawerEsc(row[1]) + '</strong>' + extra + '</div>';
  }).join('');
}
window.initializeDrawerCompanionWizard=initializeDrawerCompanionWizard;window.changeDrawerCompanionStep=changeDrawerCompanionStep;window.showDrawerCompanionStep=showDrawerCompanionStep;
