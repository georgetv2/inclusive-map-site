// Immediate labels for the optional icon-only desktop rail, outside its scroll clipping.
function initPaletteRailHints() {
  const rail = document.getElementById('apple-desktop-rail');
  if (!rail || rail.dataset.paletteHintsReady) return;
  rail.dataset.paletteHintsReady = '1';
  const selector = '.apple-rail-item,.apple-rail-auth-menu-item,.apple-rail-auth-btn,.apple-rail-user-card,.apple-rail-theme-btn,.apple-rail-lang-btn,.imv-notify-button,#rail-volunteer-training';
  let active = null;
  const hint = document.createElement('div');
  hint.id = 'palette-rail-tooltip';
  hint.setAttribute('role', 'tooltip');
  hint.hidden = true;
  document.body.append(hint);
  function hide() {
    hint.hidden = true;
    if (!active) return;
    const { button, title, description, label } = active;
    if (title !== null) button.setAttribute('title', title);
    if (description === null) button.removeAttribute('aria-describedby');
    else button.setAttribute('aria-describedby', description);
    if (label === null) button.removeAttribute('aria-label');
    active = null;
  }
  function show(button) {
    const accountControl = button.matches('.imv-notify-button,#rail-auth-menu-messages,#rail-btn-messages,.apple-rail-user-card');
    const accountWindowOpen = document.querySelector('.imv-notification-panel[open],#chat-list-modal.active,#chat-modal.active,#rail-account-menu:not([hidden]),#rail-settings-menu:not([hidden]),.desktop-left-column:not(.drawer-closed) #drawer-view-cabinet.active');
    if (accountControl && accountWindowOpen) { hide(); return; }
    if (rail.classList.contains('palette-rail-expanded') || innerWidth <= 768 || getComputedStyle(document.documentElement).getPropertyValue('--palette-single-pane').trim() !== '1') return;
    if (active?.button === button) return;
    hide();
    const title = button.getAttribute('title');
    const label = button.getAttribute('aria-label');
    const text = (title || label || (button.matches('.imv-notify-button') ? button.querySelector('span')?.textContent : button.textContent) || '').trim();
    if (!text) return;
    active = { button, title, label, description: button.getAttribute('aria-describedby') };
    if (title !== null) button.removeAttribute('title');
    if (label === null) button.setAttribute('aria-label', text);
    button.setAttribute('aria-describedby', [active.description, hint.id].filter(Boolean).join(' '));
    hint.textContent = text;
    hint.hidden = false;
    const rect = button.getBoundingClientRect();
    const top = Math.max(8, Math.min(rect.top + (rect.height - hint.offsetHeight) / 2, innerHeight - hint.offsetHeight - 8));
    hint.style.left = Math.min(rect.right + 10, innerWidth - hint.offsetWidth - 8) + 'px';
    hint.style.top = top + 'px';
    hint.style.setProperty('--rail-hint-arrow-y', Math.max(9, Math.min(rect.top + rect.height / 2 - top, hint.offsetHeight - 9)) + 'px');
  }
  rail.addEventListener('pointerover', event => {
    const button = event.target.closest(selector);
    if (button && event.pointerType !== 'touch') show(button);
  });
  rail.addEventListener('pointerout', event => {
    if (active && !active.button.contains(event.relatedTarget) && document.activeElement !== active.button) hide();
  });
  rail.addEventListener('focusin', event => { const button = event.target.closest(selector); if (button) show(button); });
  rail.addEventListener('focusout', hide);
  rail.addEventListener('click', hide);
  addEventListener('scroll', hide, true);
  addEventListener('resize', hide);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && active) { hide(); event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPaletteRailHints);
else initPaletteRailHints();

// Desktop settings use the same compact callout layout as the account menu.
function initRailSettingsMenu() {
  const strip = document.querySelector('#apple-desktop-rail .apple-rail-settings-bar');
  if (!strip || document.getElementById('rail-settings-toggle')) return;
  const trigger = document.createElement('button');
  trigger.id = 'rail-settings-toggle'; trigger.type = 'button';
  trigger.className = 'apple-rail-theme-btn';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', 'rail-settings-menu');
  trigger.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 3-.5 2a8 8 0 0 0-2 1.2L4.5 6 3 8.6 4.4 10a8 8 0 0 0 0 2L3 13.4 4.5 16l2-.2a8 8 0 0 0 2 1.2l.5 2h3l.5-2a8 8 0 0 0 2-1.2l2 .2 1.5-2.6-1.4-1.4a8 8 0 0 0 0-2L18 8.6 16.5 6l-2 .2a8 8 0 0 0-2-1.2L12 3Z"/><circle cx="10.5" cy="11" r="3"/></svg>';
  const triggerLabel = document.createElement('span'); triggerLabel.className = 'apple-rail-item-label'; trigger.append(triggerLabel);
  strip.append(trigger);
  const menu = document.createElement('div'); menu.id = 'rail-settings-menu';
  menu.hidden = true; menu.setAttribute('role', 'dialog'); document.body.append(menu);
  const svg = path => '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
  function close(focus = false) { menu.hidden = true; trigger.setAttribute('aria-expanded','false'); if (focus) trigger.focus(); }
  function labels() {
    const en = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
    triggerLabel.textContent = en ? 'Settings' : 'პარამეტრები';
    trigger.setAttribute('aria-label', triggerLabel.textContent);
    menu.setAttribute('aria-label', en ? 'Settings' : 'პარამეტრები');
    return en;
  }
  function render() {
    const en = labels(), dark = document.body.classList.contains('dark-theme');
    menu.innerHTML = '<button type="button" data-setting="statistics">'+svg('<path d="M4 21h16M6 17v-6m6 6V4m6 13V8"/>')+'<span>'+(en?'Statistics':'სტატისტიკა')+'</span></button>'+
      '<a data-setting="business" href="'+(en?'/en/business':'/business')+'" target="_blank" rel="noopener noreferrer">'+svg('<path d="M4 10v11h16V10M3 10l2-7h14l2 7M8 21v-7h8v7M3 10q3 4 6 0 3 4 6 0 3 4 6 0"/>')+'<span>'+(en?'For businesses':'ბიზნესისთვის')+'</span></a>'+
      '<div class="rail-settings-divider"></div><button type="button" data-setting="theme" role="switch" aria-checked="'+dark+'">'+svg('<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>')+'<span>'+(en?'Dark mode':'მუქი რეჟიმი')+'</span><span class="rail-settings-switch" aria-hidden="true"></span></button>'+
      '<div class="rail-settings-language">'+svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a18 18 0 0 1 0 18 18 18 0 0 1 0-18Z"/>')+'<span>'+(en?'Language':'ენა')+'</span><div role="group" aria-label="'+(en?'Language':'ენა')+'"><button type="button" data-language="ge" aria-pressed="'+!en+'">GE</button><button type="button" data-language="en" aria-pressed="'+en+'">EN</button></div></div>';
  }
  function position() {
    const r = trigger.getBoundingClientRect();
    const top = Math.max(16, Math.min(r.top, innerHeight-menu.offsetHeight-16));
    const railRight = document.getElementById('apple-desktop-rail').getBoundingClientRect().right;
    menu.style.left = Math.min(railRight+10, innerWidth-menu.offsetWidth-16)+'px';
    menu.style.top = top+'px';
    menu.style.setProperty('--account-arrow-y',Math.max(18,Math.min(r.top+r.height/2-top,menu.offsetHeight-18))+'px');
  }
  trigger.addEventListener('click', event => {
    event.stopPropagation(); if (!menu.hidden) { close(); return; }
    window.closeRailAccountMenu?.(); window.closeNotificationCenter?.();
    window.closeChatListModal?.(); window.closeChatModal?.();
    render(); menu.hidden = false; trigger.setAttribute('aria-expanded','true'); position(); menu.querySelector('button').focus();
  });
  menu.addEventListener('click', event => {
    const item = event.target.closest('[data-setting],[data-language]'); if (!item) return;
    if (item.dataset.language) {
      switchLanguage(item.dataset.language); render(); position(); menu.querySelector('[data-language="'+item.dataset.language+'"]').focus();
    } else if (item.dataset.setting === 'theme') {
      toggleTheme(); render(); position(); menu.querySelector('[data-setting="theme"]').focus();
    } else { close(); if (item.dataset.setting === 'statistics') switchDrawerView('statistics'); }
  });
  document.addEventListener('click', event => { if (!menu.contains(event.target) && !trigger.contains(event.target)) close(); }, true);
  document.addEventListener('keydown', event => {
    if (menu.hidden) return;
    if (event.key === 'Escape') { event.preventDefault(); close(true); }
    if (['ArrowDown','ArrowUp','Home','End'].includes(event.key) && menu.contains(event.target)) {
      event.preventDefault(); const items = [...menu.querySelectorAll('button,a')], i = items.indexOf(document.activeElement);
      items[event.key==='Home'?0:event.key==='End'?items.length-1:(i+(event.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();
    }
  });
  menu.addEventListener('focusout', () => { setTimeout(() => { if (!menu.contains(document.activeElement) && document.activeElement !== trigger) close(); },0); });
  addEventListener('resize', () => { close(); labels(); }); labels();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initRailSettingsMenu);
else initRailSettingsMenu();

function toggleRailAboutCard() {
  const card = document.getElementById('rail-about-card');
  if (!card) return;
  card.classList.toggle('open');
  const isOpen = card.classList.contains('open');
  try {
    sessionStorage.setItem('rail_about_opened', isOpen ? '1' : '0');
  } catch(e) {}
}
window.toggleRailAboutCard = toggleRailAboutCard;

/**
 * Initializes the About Inclusive Map rail card state.
 * Expanded by default on large desktop screens.
 * Automatically collapses on compact desktop screens to prevent vertical overflow.
 * User manual toggle takes precedence within session.
 */
function initRailAboutCard() {
  const card = document.getElementById('rail-about-card');
  if (!card) return;

  let userChoice = null;
  try {
    userChoice = sessionStorage.getItem('rail_about_opened');
  } catch(e) {}

  if (userChoice !== null) {
    card.classList.toggle('open', userChoice === '1');
    return;
  }

  const largeDesktop = window.innerWidth >= 1366 && window.innerHeight >= 780;
  card.classList.toggle('open', largeDesktop);
}
window.initRailAboutCard = initRailAboutCard;

/**
 * Updates About Rail Card text upon language switch
 */
function updateRailAboutLanguage(lang) {
  const isEn = lang === 'en';
  const titleEl = document.getElementById('rail-about-title');
  const descEl = document.getElementById('rail-about-desc');
  const mainGroupEl = document.getElementById('rail-group-main-label');
  const smartGroupEl = document.getElementById('rail-group-smart-label');
  if (titleEl) titleEl.textContent = isEn ? 'Inclusive Map' : 'ინკლუზიური რუკა';
  if (descEl) descEl.textContent = isEn ? 'See how the platform works' : 'ნახე, როგორ მუშაობს პლატფორმა';
  if (mainGroupEl) mainGroupEl.textContent = isEn ? 'Main' : 'მთავარი';
  if (smartGroupEl) smartGroupEl.textContent = isEn ? 'Smart services' : 'ჭკვიანი სერვისები';
}
window.updateRailAboutLanguage = updateRailAboutLanguage;

// Hook into switchLanguage cleanly
function hookRailAboutLanguage() {
  if (typeof window.originalSwitchLanguage === 'undefined' && typeof window.switchLanguage === 'function') {
    window.originalSwitchLanguage = window.switchLanguage;
    window.switchLanguage = function(lang) {
      window.originalSwitchLanguage(lang);
      if (typeof updateRailAboutLanguage === 'function') {
        updateRailAboutLanguage(lang);
      }
    };
  }
}

// Initialize on DOMContentLoaded and handle window resize
window.addEventListener('DOMContentLoaded', () => {
  initRailAboutCard();
  hookRailAboutLanguage();
});

window.addEventListener('load', () => {
  initRailAboutCard();
  hookRailAboutLanguage();
});

window.addEventListener('resize', () => {
  // Only auto-adjust if user hasn't explicitly clicked toggle this session
  try {
    if (sessionStorage.getItem('rail_about_opened') === null) {
      initRailAboutCard();
    }
  } catch(e) {}
});



/**
 * Fetches user's current GPS location and fills reverse-geocoded address into pickup input
 */
let companionPickupMarker = null;
let companionPickupCoordinates = null;
let companionPickupObserver = null;
function updateCompanionPickupMarker(lat, lng) {
  if (typeof map === 'undefined' || !map || typeof mapboxgl === 'undefined') return;
  companionPickupCoordinates = [lng, lat];
  companionPickupMarker?.remove();
  const pin = document.createElement('div');
  pin.className = 'companion-pickup-home-pin';
  pin.title = typeof currentLanguage !== 'undefined' && currentLanguage === 'en' ? 'Pickup address' : 'წამოყვანის მისამართი';
  pin.setAttribute('role', 'img');
  pin.setAttribute('aria-label', pin.title);
  pin.style.cssText = 'width:38px;height:38px;display:flex;align-items:center;justify-content:center;border:3px solid #fff;border-radius:50%;background:#0284c7;color:#fff;box-shadow:0 3px 10px rgba(15,23,42,.3);box-sizing:border-box;';
  pin.innerHTML = '<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10 12 3l9 7M5 9v12h14V9M9 21v-8h6v8"/></svg>';
  companionPickupMarker = new mapboxgl.Marker({element:pin}).setLngLat(companionPickupCoordinates).addTo(map);
  map.flyTo({center:companionPickupCoordinates,zoom:Math.max(map.getZoom(),14)});
  if (!companionPickupObserver) {
    const view = document.getElementById('drawer-view-companion');
    if (view) {
      companionPickupObserver = new MutationObserver(() => {
        if (!view.classList.contains('active')) companionPickupMarker?.remove();
        else if (companionPickupCoordinates) companionPickupMarker?.addTo(map);
      });
      companionPickupObserver.observe(view,{attributes:true,attributeFilter:['class']});
    }
    const clearPickup = () => {companionPickupMarker?.remove();companionPickupMarker=null;companionPickupCoordinates=null;};
    document.getElementById('drawer-req-pickup')?.addEventListener('input',clearPickup);
    document.getElementById('drawer-companion-form')?.addEventListener('reset',clearPickup);
  }
}

async function useCurrentLocationForPickup() {
  const pickupInput = document.getElementById('drawer-req-pickup');
  const btn = document.getElementById('drawer-pickup-geo-btn');
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  if (!navigator.geolocation) {
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Geolocation is not supported by your browser' : 'თქვენს მოწყობილობას არ აქვს გეოლოკაციის მხარდაჭერა', 'error');
    }
    return;
  }

  const origContent = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<span class="material-symbols-rounded" style="font-size: 15px; vertical-align: middle; animation: spin 1s linear infinite;">progress_activity</span> <span>${isEn ? 'Detecting...' : 'განისაზღვრება...'}</span>`;
  }

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      updateCompanionPickupMarker(lat, lng);

      try {
        const langCode = isEn ? 'en' : 'ka';
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=${langCode}`, {
          headers: { 'Accept': 'application/json' }
        });
        const data = await res.json();

        let detectedAddress = '';
        if (data && data.address) {
          const addr = data.address;
          const road = addr.road || addr.pedestrian || addr.street || addr.footway || addr.path || '';
          const houseNumber = addr.house_number || '';
          const suburb = addr.suburb || addr.neighbourhood || addr.city_district || '';
          const city = addr.city || addr.town || addr.village || (isEn ? 'Tbilisi' : 'თბილისი');

          if (road && houseNumber) {
            detectedAddress = `${road} №${houseNumber}${suburb ? ', ' + suburb : ''}${city ? ', ' + city : ''}`;
          } else if (road) {
            detectedAddress = `${road}${suburb ? ', ' + suburb : ''}${city ? ', ' + city : ''}`;
          } else if (data.display_name) {
            const parts = data.display_name.split(',').map(s => s.trim());
            detectedAddress = parts.slice(0, 3).join(', ');
          }
        }

        if (!detectedAddress) {
          detectedAddress = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        }

        if (pickupInput) {
          pickupInput.value = detectedAddress;
          pickupInput.focus();
          pickupInput.classList.add('drawer-input-highlight');
          setTimeout(() => pickupInput.classList.remove('drawer-input-highlight'), 1500);
        }

        if (typeof showToast === 'function') {
          showToast(isEn ? 'Location detected! You can edit this address if needed.' : 'ჩემი ლოკაცია ჩაიწერა! შეგიძლიათ თავისუფლად შეცვალოთ.', 'success');
        }
      } catch (err) {
        console.error('Reverse geocode error:', err);
        if (pickupInput) {
          pickupInput.value = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
          pickupInput.focus();
        }
        if (typeof showToast === 'function') {
          showToast(isEn ? 'Coordinates detected. You can edit the address.' : 'კოორდინატები განისაზღვრა. შეგიძლიათ ჩაწეროთ მისამართი.', 'info');
        }
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = origContent;
        }
      }
    },
    (err) => {
      console.warn('Geolocation error:', err);
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origContent;
      }
      let msg = isEn ? 'Unable to retrieve your location' : 'თქვენი ლოკაციის განსაზღვრა ვერ მოხერხდა';
      if (err.code === 1) {
        msg = isEn ? 'Location permission was denied in browser' : 'ლოკაციაზე წვდომა უარყოფილია ბრაუზერში';
      }
      if (typeof showToast === 'function') {
        showToast(msg, 'warning');
      }
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
  );
}
window.useCurrentLocationForPickup = useCurrentLocationForPickup;

function openAuthFromCompanion() {
  if (window.innerWidth <= 768) {
    const modal = document.getElementById('auth-modal');
    if (modal) {
      if (typeof window.closeMobileCompanion === 'function') window.closeMobileCompanion();
      modal.style.display = 'flex';
      modal.classList.add('active');
      if (typeof window.mountMobileAuthDrawer === 'function') window.mountMobileAuthDrawer();
      if (typeof updateAuthModalLanguage === 'function') updateAuthModalLanguage(typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge');
      if (typeof switchAuthTab === 'function') switchAuthTab('login');
      if (typeof renderGoogleIdentityButtons === 'function') setTimeout(renderGoogleIdentityButtons, 80);
      return;
    }
  }
  switchDrawerView('auth');
  if (typeof switchDrawerAuthTab === 'function') {
    switchDrawerAuthTab('login');
  }
}
window.openAuthFromCompanion = openAuthFromCompanion;

function openVolunteerRegistrationFromCompanion() {
  if (window.innerWidth <= 768 && document.getElementById('auth-modal')) {
    openAuthFromCompanion();
    if (typeof switchDrawerAuthTab === 'function') switchDrawerAuthTab('register');
    const mobileRoleTile = document.querySelector('#drawer-reg-role-selector [data-role="volunteer"]');
    if (typeof selectDrawerAuthRole === 'function') selectDrawerAuthRole('volunteer', mobileRoleTile);
    return;
  }
  switchDrawerView('auth');
  if (typeof switchDrawerAuthTab === 'function') {
    switchDrawerAuthTab('register');
  }
  const roleSelect = document.getElementById('drawer-reg-role');
  if (roleSelect) {
    roleSelect.value = 'volunteer';
  }
}
window.openVolunteerRegistrationFromCompanion = openVolunteerRegistrationFromCompanion;


/**
 * Automatically pre-fills companion request name and phone from authenticated user profile
 */
function prefillCompanionUserData() {
  let activeUser = (typeof currentUser !== 'undefined' && currentUser && currentUser.id) ? currentUser : null;
  if (!activeUser) {
    try {
      const cached = localStorage.getItem('inclusivehub_user');
      if (cached) activeUser = JSON.parse(cached);
    } catch(e) {}
  }
  if (!activeUser) return;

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
window.prefillCompanionUserData = prefillCompanionUserData;

/**
 * ==========================================================================
 * GOOGLE-MAPS STYLE FLOATING FILTER CHIPS CONTROLLER
 * ==========================================================================
 */

function toggleMapChipFeature(feature) {
  if (typeof window.toggleFeatureFilter === 'function') {
    window.toggleFeatureFilter(feature);
  }
  if (typeof window.updateFiltersBtnState === 'function') {
    window.updateFiltersBtnState();
  }
}
window.toggleMapChipFeature = toggleMapChipFeature;

function syncDesktopMapSearch(value) {
  const search = document.getElementById('search-input');
  if (!search) return;
  const column = document.querySelector('.desktop-left-column');
  const placesView = document.getElementById('drawer-view-places');
  if (value && column && placesView &&
      (column.classList.contains('drawer-closed') || !placesView.classList.contains('active')) &&
      typeof window.switchDrawerView === 'function') {
    window.switchDrawerView('places');
  }
  search.value = value;
  if (typeof window.handleSearch === 'function') window.handleSearch();
}
window.syncDesktopMapSearch = syncDesktopMapSearch;

function toggleDesktopMapFilterMenu(kind) {
  const bar = document.getElementById('map-floating-filter-bar');
  if (!bar) return;
  bar.classList.remove('location-menu-open');
  bar.querySelector('.desktop-map-location-tab')?.setAttribute('aria-expanded', 'false');
  const next = bar.classList.contains('filter-menu-' + kind) ? '' : kind;
  bar.classList.toggle('filter-menu-features', next === 'features');
  bar.classList.toggle('filter-menu-categories', next === 'categories');
  bar.querySelectorAll('.desktop-map-accessibility-tab, .desktop-map-category-tab').forEach((button, index) => {
    button.setAttribute('aria-expanded', String(next === (index === 0 ? 'features' : 'categories')));
  });
}
window.toggleDesktopMapFilterMenu = toggleDesktopMapFilterMenu;

function syncDesktopMapRadius() {
  const slider = document.getElementById('desktop-map-radius-slider');
  const output = document.getElementById('desktop-map-radius-value');
  if (!slider || !output) return;
  const radius = Math.max(0.5, Math.min(8, Number(nearMeRadiusKm) || 2));
  slider.value = String(radius);
  output.textContent = radius < 1 ? '500 ' + (currentLanguage === 'ge' ? 'მ' : 'm') : radius + ' ' + (currentLanguage === 'ge' ? 'კმ' : 'km');
  slider.style.setProperty('--radius-fill', ((radius - 0.5) / 7.5 * 100) + '%');
}

function toggleDesktopMapLocationMenu() {
  const bar = document.getElementById('map-floating-filter-bar');
  if (!bar) return;
  const opening = !bar.classList.contains('location-menu-open');
  bar.classList.remove('filter-menu-features', 'filter-menu-categories');
  bar.querySelectorAll('.desktop-map-accessibility-tab, .desktop-map-category-tab').forEach(button => button.setAttribute('aria-expanded', 'false'));
  bar.classList.toggle('location-menu-open', opening);
  bar.querySelector('.desktop-map-location-tab')?.setAttribute('aria-expanded', String(opening));
  if (opening) {
    if (!userLocation && typeof window.toggleNearMe === 'function') window.toggleNearMe();
    if (nearMeRadiusKm > 8 && typeof window.setNearMeRadius === 'function') window.setNearMeRadius(8);
    syncDesktopMapRadius();
  }
}
window.toggleDesktopMapLocationMenu = toggleDesktopMapLocationMenu;

function setDesktopMapRadius(value) {
  if (typeof window.setNearMeRadius === 'function') window.setNearMeRadius(value);
  syncDesktopMapRadius();
}
window.setDesktopMapRadius = setDesktopMapRadius;

function disableDesktopMapLocation() {
  if (userLocation && typeof window.toggleNearMe === 'function') window.toggleNearMe();
  const bar = document.getElementById('map-floating-filter-bar');
  if (bar) {
    bar.classList.remove('location-menu-open');
    bar.querySelector('.desktop-map-location-tab')?.setAttribute('aria-expanded', 'false');
  }
}
window.disableDesktopMapLocation = disableDesktopMapLocation;

document.addEventListener('click', function (event) {
  const bar = document.getElementById('map-floating-filter-bar');
  if (!bar || bar.contains(event.target)) return;
  bar.classList.remove('filter-menu-features', 'filter-menu-categories');
  bar.classList.remove('location-menu-open');
  bar.querySelector('.desktop-map-location-tab')?.setAttribute('aria-expanded', 'false');
  bar.querySelectorAll('.desktop-map-filter-tab').forEach(button => button.setAttribute('aria-expanded', 'false'));
});

function toggleMapChipCategory(catId) {
  const currentCat = (typeof window.getActiveCategory === 'function') ? window.getActiveCategory() : 'all';
  if (currentCat === catId) {
    if (typeof window.selectCategory === 'function') window.selectCategory('all');
  } else {
    if (typeof window.selectCategory === 'function') window.selectCategory(catId);
  }
  if (typeof window.updateFiltersBtnState === 'function') {
    window.updateFiltersBtnState();
  }
}
window.toggleMapChipCategory = toggleMapChipCategory;

function toggleMapAllFiltersDropdown() {
  const col = document.querySelector('.desktop-left-column');
  if (col && col.classList.contains('drawer-closed')) {
    if (typeof switchDrawerView === 'function') switchDrawerView('places');
  }
  const dropdown = document.getElementById('filters-dropdown');
  const btn = document.getElementById('btn-toggle-filters');
  if (dropdown) {
    const isOpen = dropdown.classList.contains('open') || dropdown.classList.contains('active');
    if (isOpen) {
      dropdown.classList.remove('open', 'active');
      if (btn) btn.classList.remove('active');
    } else {
      dropdown.classList.add('open', 'active');
      if (btn) btn.classList.add('active');
    }
  }
}
window.toggleMapAllFiltersDropdown = toggleMapAllFiltersDropdown;

function initMapFilterChipsScroll() {
  const track = document.getElementById('map-filter-chips-track');
  if (!track) return;

  let isDown = false;
  let startX = 0;
  let scrollLeft = 0;
  let hasDragged = false;

  track.addEventListener('mousedown', (e) => {
    isDown = true;
    hasDragged = false;
    startX = e.pageX - track.offsetLeft;
    scrollLeft = track.scrollLeft;
    track.style.cursor = 'grabbing';
    track.style.userSelect = 'none';
  });

  window.addEventListener('mouseleave', () => {
    if (isDown) {
      isDown = false;
      track.style.cursor = 'grab';
    }
  });

  window.addEventListener('mouseup', () => {
    if (isDown) {
      isDown = false;
      track.style.cursor = 'grab';
    }
  });

  track.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - track.offsetLeft;
    const walk = (x - startX) * 1.5;
    if (Math.abs(walk) > 4) {
      hasDragged = true;
    }
    track.scrollLeft = scrollLeft - walk;
  });

  track.addEventListener('click', (e) => {
    if (hasDragged) {
      e.stopPropagation();
      e.preventDefault();
      hasDragged = false;
    }
  }, true);

  track.addEventListener('wheel', (e) => {
    if (e.deltaY !== 0) {
      e.preventDefault();
      track.scrollLeft += e.deltaY * 0.9;
    }
  }, { passive: false });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMapFilterChipsScroll);
} else {
  initMapFilterChipsScroll();
}



function updateRailStatistics(attempt){const placesEl=document.getElementById('rail-stat-places');const categoriesEl=document.getElementById('rail-stat-categories');if(!placesEl||!categoriesEl)return;const list=Array.isArray(window.places)?window.places:[];if(list.length){placesEl.textContent=new Intl.NumberFormat().format(list.length);categoriesEl.textContent=new Intl.NumberFormat().format(new Set(list.map(function(place){return place&&place.category;}).filter(Boolean)).size);return;}if((attempt||0)<8)window.setTimeout(function(){updateRailStatistics((attempt||0)+1);},500);}window.updateRailStatistics=updateRailStatistics;window.addEventListener('load',function(){updateRailStatistics(0);});

function toggleRailSecondaryMenu(name){
  const rail=document.getElementById('apple-desktop-rail');
  if(!rail)return;
  if(rail.classList.contains('collapsed')){
    if(typeof window.toggleAppleRailCollapse==='function')window.toggleAppleRailCollapse();
    window.setTimeout(function(){toggleRailSecondaryMenu(name);},240);
    return;
  }
  const target=document.getElementById('rail-inline-'+name);
  const trigger=document.getElementById('rail-btn-'+name);
  if(!target||!trigger)return;
  const shouldOpen=!target.classList.contains('open');
  document.querySelectorAll('.rail-inline-submenu.open').forEach(function(menu){menu.classList.remove('open');});
  document.querySelectorAll('.rail-secondary-trigger.submenu-open').forEach(function(button){button.classList.remove('submenu-open');button.setAttribute('aria-expanded','false');});
  if(shouldOpen){target.classList.add('open');trigger.classList.add('submenu-open');trigger.setAttribute('aria-expanded','true');}
}
window.toggleRailSecondaryMenu=toggleRailSecondaryMenu;

/* rail-weather-widget-v2 */
function initRailWeather(){
  const card=document.getElementById('rail-weather-card');
  if(!card)return;
  const lang=card.dataset.lang==='en'?'en':'ka';
  const tempEl=document.getElementById('rail-weather-temp');
  const conditionEl=document.getElementById('rail-weather-condition');
  const rangeEl=document.getElementById('rail-weather-range');
  const iconEl=document.getElementById('rail-weather-icon');
  const labels={
    ka:{clear:'მზიანი',partly:'ნაწილობრივ ღრუბლიანი',cloudy:'ღრუბლიანი',fog:'ნისლი',drizzle:'ჟინჟღლი',rain:'წვიმა',snow:'თოვლი',storm:'ჭექა-ქუხილი',unknown:'ამინდი მიუწვდომელია'},
    en:{clear:'Sunny',partly:'Partly cloudy',cloudy:'Cloudy',fog:'Fog',drizzle:'Drizzle',rain:'Rain',snow:'Snow',storm:'Thunderstorm',unknown:'Forecast unavailable'}
  };
  function describe(code){
    if(code===0)return ['clear','clear_day'];
    if(code===1||code===2)return ['partly','partly_cloudy_day'];
    if(code===3)return ['cloudy','cloud'];
    if(code===45||code===48)return ['fog','foggy'];
    if(code>=51&&code<=57)return ['drizzle','rainy_light'];
    if((code>=61&&code<=67)||(code>=80&&code<=82))return ['rain','rainy'];
    if((code>=71&&code<=77)||(code>=85&&code<=86))return ['snow','weather_snowy'];
    if(code>=95)return ['storm','thunderstorm'];
    return ['unknown','partly_cloudy_day'];
  }
  function render(data){
    const current=data&&data.current?data.current:{};
    const daily=data&&data.daily?data.daily:{};
    const code=Number(current.weather_code);
    const state=describe(code);
    const temp=Number(current.temperature_2m);
    const high=Number(Array.isArray(daily.temperature_2m_max)?daily.temperature_2m_max[0]:NaN);
    const low=Number(Array.isArray(daily.temperature_2m_min)?daily.temperature_2m_min[0]:NaN);
    if(tempEl&&Number.isFinite(temp))tempEl.textContent=Math.round(temp)+'°';
    if(conditionEl)conditionEl.textContent=labels[lang][state[0]];
    if(iconEl)iconEl.textContent=state[1];
    card.classList.remove('weather-clear','weather-partly','weather-cloudy','weather-fog','weather-drizzle','weather-rain','weather-snow','weather-storm','weather-unknown');
    card.classList.add('weather-'+state[0]);
    if(rangeEl&&Number.isFinite(high)&&Number.isFinite(low))rangeEl.innerHTML='<span>↑ '+Math.round(high)+'°</span><span>↓ '+Math.round(low)+'°</span>';
  }
  function fail(){if(conditionEl)conditionEl.textContent=labels[lang].unknown;}
  try{
    const cacheKey='inclusivehub-rail-weather-v1';
    const cached=JSON.parse(localStorage.getItem(cacheKey)||'null');
    if(cached&&Date.now()-cached.savedAt<900000&&cached.data){render(cached.data);return;}
    fetch('https://api.open-meteo.com/v1/forecast?latitude=41.7151&longitude=44.8271&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FTbilisi&forecast_days=1')
      .then(function(response){if(!response.ok)throw new Error('weather');return response.json();})
      .then(function(data){render(data);try{localStorage.setItem(cacheKey,JSON.stringify({savedAt:Date.now(),data:data}));}catch(ignore){}})
      .catch(fail);
  }catch(error){fail();}
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',initRailWeather);}else{initRailWeather();}
window.initRailWeather=initRailWeather;

// Desktop search explains map filtering with the same focus hint as mobile.
(function initDesktopSearchMapHint(){
  function start(){
    if(document.getElementById('desktop-search-map-hint'))return;
    const hint=document.createElement('div');hint.id='desktop-search-map-hint';hint.hidden=true;hint.setAttribute('role','note');
    hint.textContent=document.documentElement.lang==='en'?'As you type, only matching pins remain on the map.':'ჩაწერისას რუკაზე მხოლოდ ძიების შესაბამისი პინები დარჩება.';
    document.body.append(hint);let field=null;
    function position(){
      if(!field||hint.hidden)return;
      if(innerWidth<=768||!field.getClientRects().length){hide();return;}
      const rect=(field.closest('.desktop-map-search')||field).getBoundingClientRect();
      hint.style.left=Math.max(16,rect.left)+'px';hint.style.top=(rect.bottom+6)+'px';hint.style.width=Math.min(rect.width,innerWidth-Math.max(16,rect.left)-16)+'px';
    }
    const observer=new ResizeObserver(position);
    function hide(){
      hint.hidden=true;observer.disconnect();
      if(field){const ids=(field.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id&&id!==hint.id);if(ids.length)field.setAttribute('aria-describedby',ids.join(' '));else field.removeAttribute('aria-describedby');}
      field=null;
    }
    document.addEventListener('focusin',event=>{
      if(innerWidth<=768||!event.target.matches('#desktop-map-search-input,#tm-header-search'))return;
      hide();field=event.target;hint.hidden=false;
      field.setAttribute('aria-describedby',((field.getAttribute('aria-describedby')||'')+' '+hint.id).trim());
      observer.observe(field.closest('.desktop-map-search')||field);position();
    });
    document.addEventListener('focusout',event=>{if(event.target===field)hide();});
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&field)hide();});
    addEventListener('resize',position);addEventListener('scroll',position,true);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
