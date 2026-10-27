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

