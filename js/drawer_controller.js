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
    places: {
      icon: '<span class="material-symbols-rounded">place</span>',
      title: isEn ? 'Search Places' : 'მოძებნე ობიექტი'
    },
    saved: {
      icon: '<span class="material-symbols-rounded">bookmark</span>',
      title: isEn ? 'Saved Places' : 'შენახული ობიექტები'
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
    auth: {
      icon: '<span class="material-symbols-rounded">login</span>',
      title: isEn ? 'Sign In / Register' : 'ავტორიზაცია / რეგისტრაცია'
    },
    cabinet: {
      icon: '<span class="material-symbols-rounded">person</span>',
      title: isEn ? 'User Profile & Missions' : 'პირადი კაბინეტი და მისიები'
    },
    messages: {
      icon: '<span class="material-symbols-rounded">smart_toy</span>',
      title: isEn ? 'Messages & Live Chat' : 'შეტყობინებები და ჩატი'
    }
  };

  const meta = viewMeta[viewName] || viewMeta.places;
  iconEl.innerHTML = meta.icon;
  titleEl.textContent = meta.title;
}
window.updateDrawerHeader = updateDrawerHeader;

function switchDrawerView(viewName, extraData) {
  const col = document.querySelector('.desktop-left-column');
  if (!col) return;

  // Toggle close if clicking currently active view
  if (currentDrawerView === viewName && !col.classList.contains('drawer-closed') && extraData === undefined) {
    togglePlacesDrawer(false);
    return;
  }

  // Open drawer if closed
  col.classList.remove('drawer-closed');
  currentDrawerView = viewName;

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
    if (typeof renderPlaces === 'function') {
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
        showToast(isEn ? 'Volunteers manage missions in Cabinet' : 'როგორც მოხალისე, თქვენი მისიები პირად კაბინეტშია', 'info');
      }
      switchDrawerView('cabinet');
      return;
    }
    prepareCompanionDrawer(extraData);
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
    handleNavigatorViewOpen(extraData);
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
  const roundedHours = Math.round(diffHours * 10) / 10;
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  durationValEl.textContent = `${roundedHours} ${isEn ? 'hours' : 'საათი'} (${Math.round(roundedHours * 60)} ${isEn ? 'min' : 'წთ'})`;
  window.currentDrawerCalculatedHours = roundedHours;
}
window.updateDrawerCompanionDuration = updateDrawerCompanionDuration;

function prepareCompanionDrawer(placeId) {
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

  const selectedPlaceCard = document.getElementById('drawer-companion-selected-card');
  const pickerCard = document.getElementById('drawer-companion-picker-card');
  const placeNameEl = document.getElementById('drawer-companion-place-name');
  const placeAddrEl = document.getElementById('drawer-companion-place-addr');
  const placeInput = document.getElementById('drawer-req-place-id');
  const placeSelect = document.getElementById('drawer-companion-place-select');
  const customDestInput = document.getElementById('drawer-req-custom-destination');
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  const placesList = (typeof allPlaces !== 'undefined' && Array.isArray(allPlaces) && allPlaces.length > 0)
    ? allPlaces
    : (typeof places !== 'undefined' && Array.isArray(places) ? places : (typeof window.places !== 'undefined' && Array.isArray(window.places) ? window.places : []));

  // Populate placeSelect dropdown if empty
  if (placeSelect && placeSelect.options.length <= 1 && placesList.length > 0) {
    placesList.forEach(p => {
      const pName = p.name || p.titleGE || p.titleEN || p.title || ('ადგილი #' + p.id);
      const pAddr = p.address || p.addressGE || p.addressEN || '';
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = pName + (pAddr ? ' — ' + pAddr : '');
      placeSelect.appendChild(opt);
    });
  }

  if (placeId && placesList.length > 0) {
    const place = placesList.find(p => String(p.id) === String(placeId));
    if (place) {
      const pName = place.name || place.titleGE || place.titleEN || place.title || 'ადგილი';
      const pAddr = place.address || place.addressGE || place.addressEN || '';
      if (placeNameEl) placeNameEl.textContent = pName;
      if (placeAddrEl) placeAddrEl.textContent = pAddr ? (pAddr) : '';
      if (placeInput) placeInput.value = place.id;
      if (placeSelect) placeSelect.value = place.id;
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
  if (placeSelect) placeSelect.value = '';
}
window.prepareCompanionDrawer = prepareCompanionDrawer;

/**
 * Clears current selected place in companion drawer so user can choose another
 */
function clearCompanionSelectedPlace() {
  const selectedPlaceCard = document.getElementById('drawer-companion-selected-card');
  const pickerCard = document.getElementById('drawer-companion-picker-card');
  const placeInput = document.getElementById('drawer-req-place-id');
  const placeSelect = document.getElementById('drawer-companion-place-select');
  const customDestInput = document.getElementById('drawer-req-custom-destination');

  if (selectedPlaceCard) selectedPlaceCard.style.display = 'none';
  if (pickerCard) pickerCard.style.display = 'block';
  if (placeInput) placeInput.value = '';
  if (placeSelect) placeSelect.value = '';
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

/**
 * Redirects user to Places view to select an object visually
 */
function browsePlacesForCompanion() {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  if (typeof showToast === 'function') {
    showToast(isEn ? 'Select a destination and click "Request Companion"' : 'აირჩიეთ სასურველი ობიექტი და დააჭირეთ „მეგზურის გამოძახებას“', 'info');
  }
  switchDrawerView('places');
}
window.browsePlacesForCompanion = browsePlacesForCompanion;

/**
 * Submits companion request from drawer
 */
async function submitCompanionRequestFromDrawer(e) {
  if (e) e.preventDefault();
  
  const name = document.getElementById('drawer-req-name')?.value.trim();
  const phone = document.getElementById('drawer-req-phone')?.value.trim();
  const placeId = document.getElementById('drawer-req-place-id')?.value;
  const customDest = document.getElementById('drawer-req-custom-destination')?.value.trim();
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
  if (!finalPlaceTitle && customDest) {
    finalPlaceTitle = customDest;
  }

  if (!finalPlaceId && !customDest) {
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Please select a destination venue or enter a destination address' : 'გთხოვთ აირჩიოთ დანიშნულების ობიექტი ან ჩაწეროთ მისამართი', 'error');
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
      switchDrawerView('cabinet');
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

/**
 * Populates drawer cabinet view with current user's profile and missions
 */
function populateDrawerCabinet() {
  if(typeof window.loadAccessibilityContributions==='function')window.loadAccessibilityContributions();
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
  loadDrawerMissions();
}

/**
 * Switch Cabinet Drawer tab between 'missions' and 'profile'
 */
function switchCabinetDrawerTab(tab) {
  const missionsPanel = document.getElementById('drawer-cabinet-missions-panel');
  const profilePanel = document.getElementById('drawer-cabinet-profile-panel');
  const editBtnSpan = document.querySelector('.drawer-cabinet-edit-btn span');
  const editBtn = document.querySelector('.drawer-cabinet-edit-btn');

  if (missionsPanel) missionsPanel.style.display = (tab === 'missions') ? 'block' : 'none';
  if (profilePanel) profilePanel.style.display = (tab === 'profile') ? 'block' : 'none';

  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  if (editBtnSpan) {
    if (tab === 'profile') {
      editBtnSpan.textContent = isEn ? 'Missions' : 'მისიები';
      if (editBtn) editBtn.classList.add('active');
    } else {
      editBtnSpan.textContent = isEn ? 'Edit' : 'რედაქტირება';
      if (editBtn) editBtn.classList.remove('active');
    }
  }

  if (tab === 'profile') {
    prefillDrawerEditProfile();
  }
}
window.switchCabinetDrawerTab = switchCabinetDrawerTab;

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

  const isVolunteer = currentUser.role === 'volunteer' || currentUser.is_volunteer;
  const volSection = document.getElementById('drawer-edit-section-volunteer');
  const wheelchairSection = document.getElementById('drawer-edit-section-wheelchair');

  if (isVolunteer) {
    if (volSection) volSection.style.display = 'block';
    if (wheelchairSection) wheelchairSection.style.display = 'none';

    const langInput = document.getElementById('drawer-edit-languages');
    const transportInput = document.getElementById('drawer-edit-transport-type');
    const availInput = document.getElementById('drawer-edit-availability');

    if (langInput) langInput.value = currentUser.languages || '';
    if (transportInput) transportInput.value = currentUser.transport_type || '';
    if (availInput) availInput.value = currentUser.availability_schedule || '';
  } else {
    if (volSection) volSection.style.display = 'none';
    if (wheelchairSection) wheelchairSection.style.display = 'block';

    const disCat = document.getElementById('drawer-edit-disability-category');
    if (disCat && currentUser.disability_category) disCat.value = currentUser.disability_category;

    const usesWheelchair = document.getElementById('drawer-edit-uses-wheelchair');
    const hasWheelchair = !!(currentUser.uses_wheelchair === true || currentUser.uses_wheelchair === 1 || currentUser.uses_wheelchair === '1' || currentUser.disability_category === 'wheelchair');
    if (usesWheelchair) {
      usesWheelchair.checked = hasWheelchair;
      toggleDrawerWheelchairSpecs(hasWheelchair);
    }

    const typeSelect = document.getElementById('drawer-edit-wheelchair-sub-type');
    if (typeSelect && currentUser.wheelchair_sub_type) typeSelect.value = currentUser.wheelchair_sub_type;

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
  const usesWheelchair = document.getElementById('drawer-edit-uses-wheelchair');
  if (cat === 'wheelchair' && usesWheelchair) {
    usesWheelchair.checked = true;
    toggleDrawerWheelchairSpecs(true);
  }
}
window.toggleDrawerDisabilityFields = toggleDrawerDisabilityFields;

/**
 * Shows/hides wheelchair dimensions group
 */
function toggleDrawerWheelchairSpecs(isChecked) {
  const group = document.getElementById('drawer-wheelchair-specs-group');
  if (group) group.style.display = isChecked ? 'block' : 'none';
}
window.toggleDrawerWheelchairSpecs = toggleDrawerWheelchairSpecs;

/**
 * Handle Profile Update submission from Drawer form
 */
async function handleDrawerProfileUpdate(e) {
  if (e) e.preventDefault();
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  const submitBtn = document.getElementById('drawer-edit-submit-btn');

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
    current_password: curPass || '',
    new_password: newPass || '',
    disability_category: document.getElementById('drawer-edit-disability-category')?.value || 'wheelchair',
    uses_wheelchair: document.getElementById('drawer-edit-uses-wheelchair')?.checked || false,
    wheelchair_sub_type: document.getElementById('drawer-edit-wheelchair-sub-type')?.value || 'manual',
    wheelchair_width: document.getElementById('drawer-edit-wheelchair-width')?.value.trim() || '',
    wheelchair_length: document.getElementById('drawer-edit-wheelchair-length')?.value.trim() || '',
    wheelchair_weight: document.getElementById('drawer-edit-wheelchair-weight')?.value.trim() || '',
    wheelchair_max_ramp: document.getElementById('drawer-edit-wheelchair-max-ramp')?.value.trim() || '',
    special_notes: document.getElementById('drawer-edit-special-notes')?.value.trim() || '',
    languages: document.getElementById('drawer-edit-languages')?.value.trim() || '',
    transport_type: document.getElementById('drawer-edit-transport-type')?.value.trim() || '',
    availability_schedule: document.getElementById('drawer-edit-availability')?.value.trim() || ''
  };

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

  const formData = new FormData();
  formData.append('avatar', file);

  try {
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
      showToast(isEn ? 'Avatar upload failed' : 'ფოტოს ატვირთვა ვერ მოხერხდა', 'error');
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
    ramp: isEn ? 'Ramp' : 'პანდუსი',
    toilet: isEn ? 'Restroom' : 'საპირფარეშო',
    parking: isEn ? 'Parking' : 'პარკინგი',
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
  const tabs = ['offered', 'active', 'pending', 'completed'];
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
async function loadDrawerMissions(statusFilter) {
  const container = document.getElementById('drawer-cabinet-missions-list');
  if (!container) return;

  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  container.innerHTML = `<div style="text-align: center; padding: 24px; color: var(--text-light); font-size: 0.82rem;">${isEn ? 'Loading missions...' : 'მისიები იტვირთება...'}</div>`;

  try {
    const res = await fetch('get_requests.php?t=' + Date.now());
    const requests = await res.json();
    
    if (typeof currentUser === 'undefined' || !currentUser) {
      container.innerHTML = `<div style="text-align: center; padding: 24px; color: var(--text-light); font-size: 0.84rem;">${isEn ? 'Please sign in to view missions' : 'გთხოვთ გაიაროთ ავტორიზაცია'}</div>`;
      return;
    }

    const isVolunteer = currentUser.role === 'volunteer' || currentUser.is_volunteer;

    // Filter for current user
    let userRequests = [];
    if (isVolunteer) {
      userRequests = (requests || []).filter(r => r.volunteer_id === currentUser.id || r.status === 'pending');
    } else {
      userRequests = (requests || []).filter(r => r.requester_id === currentUser.id);
    }

    // Separate by status
    const offeredRequests = userRequests.filter(r => r.status === 'offered');
    const activeRequests = userRequests.filter(r => r.status === 'accepted' || r.status === 'confirmed');
    const pendingRequests = userRequests.filter(r => r.status === 'pending');
    const completedRequests = userRequests.filter(r => r.status === 'completed');

    // Update count badges
    const cntOffered = document.getElementById('drawer-cnt-offered');
    const cntActive = document.getElementById('drawer-cnt-active');
    const cntPending = document.getElementById('drawer-cnt-pending');
    const cntCompleted = document.getElementById('drawer-cnt-completed');
    const totalBadge = document.getElementById('drawer-cabinet-missions-total-badge');

    if (cntOffered) cntOffered.textContent = offeredRequests.length;
    if (cntActive) cntActive.textContent = activeRequests.length;
    if (cntPending) cntPending.textContent = pendingRequests.length;
    if (cntCompleted) cntCompleted.textContent = completedRequests.length;
    if (totalBadge) totalBadge.textContent = userRequests.length;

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
    ['offered', 'active', 'pending', 'completed'].forEach(tab => {
      const tabEl = document.getElementById('drawer-subfilter-' + tab);
      if (tabEl) {
        tabEl.classList.toggle('active', tab === currentSub);
        if (tab === 'pending' && isVolunteer) {
          tabEl.style.display = 'none'; // Volunteer doesn't have pending sent requests tab
        } else {
          tabEl.style.display = 'inline-flex';
        }
      }
    });

    // Update hint text
    const hintEl = document.getElementById('drawer-subfilter-hint');
    if (hintEl) {
      if (currentSub === 'offered') {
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
    else if (currentSub === 'completed') filteredList = completedRequests;

    filteredList.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

    if (filteredList.length === 0) {
      container.innerHTML = `
        <div class="drawer-missions-empty">
          <div style="margin-bottom: 6px;"><span class="material-symbols-rounded" style="font-size: 36px; color: #a2a2a2;">folder_open</span></div>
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

    container.innerHTML = filteredList.map(req => {
      const isReqOffered = req.status === 'offered';
      const isReqActive = req.status === 'accepted' || req.status === 'confirmed';
      const isReqPending = req.status === 'pending';
      const isReqCompleted = req.status === 'completed';

      let assistanceTitle = req.assistance_type || (isEn ? 'Companion' : 'თანხლება');
      if (req.assistance_type === 'wheelchair') assistanceTitle = `<span class="material-symbols-rounded" style="font-size: 15px; vertical-align: middle; margin-right: 4px;">accessible</span> ${isEn ? 'Wheelchair Escort' : 'ეტლით თანხლება'}`;
      if (req.assistance_type === 'sight') assistanceTitle = `<span class="material-symbols-rounded" style="font-size: 15px; vertical-align: middle; margin-right: 4px;">visibility</span> ${isEn ? 'Visual Navigation' : 'მხედველობითი ასისტენცია'}`;
      if (req.assistance_type === 'physical') assistanceTitle = `<span class="material-symbols-rounded" style="font-size: 15px; vertical-align: middle; margin-right: 4px;">directions_walk</span> ${isEn ? 'Physical Support' : 'ფიზიკური დახმარება'}`;
      if (req.assistance_type === 'social') assistanceTitle = `<span class="material-symbols-rounded" style="font-size: 15px; vertical-align: middle; margin-right: 4px;">forum</span> ${isEn ? 'Social Companion' : 'კომუნიკაცია / მეგზური'}`;

      let placeObj = null;
      if (req.place_id && typeof allPlaces !== 'undefined' && Array.isArray(allPlaces)) {
        placeObj = allPlaces.find(p => String(p.id) === String(req.place_id));
      }

      const destinationName = req.place_title || req.place_name || placeObj?.name || (isEn ? 'Destination Point' : 'დანიშნულების ადგილი');
      const destinationAddr = placeObj?.address || req.destination_address || '';
      const meetingPoint = req.meeting_point || req.pickup_address || req.address || '';
      const dateTimeStr = req.date_time || [req.date, req.start_time].filter(Boolean).join(' ') || '';
      const durationHours = req.hours_calculated ? `${req.hours_calculated} ${isEn ? 'hrs' : 'სთ'}` : '';
      const commentText = req.comment || req.special_notes || '';

      return `
        <div class="drawer-mission-card ${currentSub}">
          <div class="drawer-mission-top">
            <div class="drawer-mission-title-group">
              <div class="drawer-mission-place-row" onclick="focusMissionOnMap('${req.id}', '${req.place_id || ''}');" style="cursor: pointer;" title="${isEn ? 'View on map' : 'რუკაზე ნახვა'}">
                <h4 class="drawer-mission-title">${destinationName}</h4>
                <span class="drawer-mission-map-badge" title="${isEn ? 'View on map' : 'რუკაზე ნახვა'}"><span class="material-symbols-rounded" style="font-size: 14px; vertical-align: middle;">location_on</span></span>
              </div>
              <div class="drawer-mission-subtags">
                <span class="drawer-mission-type-tag">${assistanceTitle}</span>
                ${durationHours ? `<span class="drawer-mission-duration-tag"><span class="material-symbols-rounded" style="font-size: 13px; vertical-align: middle; margin-right: 2px;">schedule</span> ${durationHours}</span>` : ''}
              </div>
            </div>
            <span class="drawer-mission-status ${currentSub}">
              ${currentSub === 'offered' ? (isEn ? 'Offered' : 'შეთავაზება') : ''}
              ${currentSub === 'active' ? (isEn ? 'Active' : 'დადასტურებული') : ''}
              ${currentSub === 'pending' ? (isEn ? 'Pending' : 'მოლოდინში') : ''}
              ${currentSub === 'completed' ? (isEn ? 'Completed' : 'შესრულებული') : ''}
            </span>
          </div>

          <div class="drawer-mission-details">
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
                <span class="drawer-detail-text">${dateTimeStr}</span>
              </div>
            ` : ''}
            ${req.hours_calculated ? `
              <div class="drawer-mission-detail-row">
                <span class="drawer-detail-icon" style="color: #16a34a;"><span class="material-symbols-rounded">schedule</span></span>
                <span class="drawer-detail-label">${isEn ? 'Duration:' : 'ხანგრძლივობა:'}</span>
                <span class="drawer-detail-text" style="color: #16a34a; font-weight: 700;">${req.hours_calculated} ${isEn ? 'hours' : 'საათი'}</span>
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
                <button type="button" class="drawer-action-btn complete" onclick="confirmCompleteRequest('${req.id}')">
                  <span class="material-symbols-rounded" style="font-size: 15px; vertical-align: middle; margin-right: 2px;">check_circle</span> ${isEn ? 'Complete Mission' : 'დახმარების დასრულება'}
                </button>
              </div>
            </div>
          ` : ''}

          ${isReqPending ? `
            <div class="drawer-mission-pending-box">
              <div class="drawer-mission-pending-text">
                <span class="material-symbols-rounded" style="font-size: 15px; color: #f59e0b; vertical-align: middle;">schedule</span> ${isEn ? 'Searching for a nearby volunteer...' : 'მოხალისის ძიება მიმდინარეობს...'}
              </div>
              <div class="drawer-mission-actions-row">
                <button type="button" class="drawer-action-btn decline full-width" onclick="deleteRequest('${req.id}')">
                  <span class="material-symbols-rounded" style="font-size: 15px; vertical-align: middle; margin-right: 2px;">cancel</span> ${isEn ? 'Cancel Request' : 'მოთხოვნის გაუქმება'}
                </button>
              </div>
            </div>
          ` : ''}

          ${isReqCompleted ? `
            <div class="drawer-mission-completed-box">
              <div class="drawer-mission-completed-text">
                <span class="material-symbols-rounded" style="font-size: 15px; color: #737373; vertical-align: middle;">task_alt</span> ${isEn ? 'Mission completed' : 'მისია დასრულებულია'}
              </div>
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
      showToast(isEn ? 'Please enter email and password' : 'შეიყვანეთ ელფოსტა და პაროლი', 'error');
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

      switchDrawerView('cabinet');
    } else {
      if (typeof showToast === 'function') {
        showToast(data.error || (isEn ? 'Invalid credentials' : 'არასწორი მონაცემები'), 'error');
      }
    }
  } catch(err) {
    console.error('Login error:', err);
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Login failed. Please try again.' : 'ავტორიზაცია ვერ მოხერხდა', 'error');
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
        role: role,
        verification_program_interest: !!document.getElementById('drawer-reg-verification')?.checked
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
      switchDrawerView('cabinet');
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

/**
 * Global AI Assistant focus place handler
 */
window.focusAiPlace = function(placeId) {
  const plList = (typeof window.places !== 'undefined' && Array.isArray(window.places)) 
    ? window.places 
    : ((typeof places !== 'undefined' && Array.isArray(places)) ? places : []);
  const pl = plList.find(p => p.id === placeId);
  if (!pl) return;

  if (typeof window.focusPlace === 'function') {
    window.focusPlace(pl.id, pl.lat, pl.lng, true);
  }
  if (window.innerWidth <= 768) {
    const col = document.querySelector('.desktop-left-column');
    if (col) col.classList.add('drawer-closed');
  }
};

function getCategoryEmoji(cat) {
  const emojis = {
    cafe: '☕', restaurant: '🍽️', pharmacy: '💊', bank: '🏦',
    hotel: '🏨', clinic: '🏥', hospital: '🏥', supermarket: '🛒',
    park: '🌳', museum: '🏛️', education: '🎓', transport: '🚇',
    entertainment: '🎭', public: '🏢', library: '📚'
  };
  return emojis[cat] || '📍';
}

function renderSuggestedPlacesHtml(placeIds, isEn) {
  if (!placeIds || !placeIds.length) return '';
  const plList = (typeof window.places !== 'undefined' && Array.isArray(window.places)) 
    ? window.places 
    : ((typeof places !== 'undefined' && Array.isArray(places)) ? places : []);
  const matched = plList.filter(p => placeIds.includes(p.id)).slice(0, 4);
  if (!matched.length) return '';

  return matched.map(pl => {
    const emoji = getCategoryEmoji(pl.category);
    const title = (isEn ? (pl.titleEN || pl.titleGE) : (pl.titleGE || pl.titleEN)) || 'ობიექტი';
    const addr = (isEn ? (pl.addressEN || pl.addressGE) : (pl.addressGE || pl.addressEN)) || '';
    const feats = pl.features || [];
    const badgesHtml = feats.slice(0, 3).map(f => {
      let fName = f;
      if (f === 'ramp') fName = isEn ? '♿ Ramp' : '♿ პანდუსი';
      else if (f === 'toilet') fName = isEn ? '🚻 Restroom' : '🚻 საპირფარეშო';
      else if (f === 'parking') fName = isEn ? '🅿️ Parking' : '🅿️ პარკინგი';
      else if (f === 'braille') fName = isEn ? '🔠 Braille' : '🔠 ბრაილი';
      return '<span class="ai-suggested-badge">' + fName + '</span>';
    }).join('');

    return '<div class="ai-suggested-place-card" onclick="window.focusAiPlace(' + pl.id + ')" role="button" tabindex="0" title="' + (isEn ? 'View on map' : 'ნახვა რუკაზე') + '">' +
             '<div class="ai-suggested-place-thumb">' + emoji + '</div>' +
             '<div class="ai-suggested-place-info">' +
               '<div class="ai-suggested-place-title">' + title + '</div>' +
               '<div class="ai-suggested-place-address">' + addr + '</div>' +
               '<div class="ai-suggested-place-badges">' + badgesHtml + '</div>' +
             '</div>' +
             '<span class="material-symbols-rounded ai-suggested-place-arrow" aria-hidden="true">arrow_forward</span>' +
           '</div>';
  }).join('');
}

function formatAiText(text) {
  if (!text) return '';
  let formatted = text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/^\* (.*?)$/gm, '• $1')
    .replace(/^- (.*?)$/gm, '• $1')
    .replace(/\n/g, '<br>');
  return formatted;
}

const AI_CHAT_STORAGE_KEY = 'inclusivehub_ai_chat_v1';

/**
 * Save AI chat history and rendered bubbles to localStorage
 */
function saveAiChatToStorage() {
  try {
    const messagesContainer = document.getElementById('drawer-ai-messages');
    if (!messagesContainer) return;
    const data = {
      history: window.drawerAiHistory || [],
      html: messagesContainer.innerHTML,
      savedAt: Date.now()
    };
    localStorage.setItem(AI_CHAT_STORAGE_KEY, JSON.stringify(data));
  } catch(e) {
    console.warn('AI Chat save failed:', e);
  }
}

/**
 * Restore AI chat history and rendered bubbles from localStorage
 */
function restoreAiChatFromStorage() {
  try {
    const raw = localStorage.getItem(AI_CHAT_STORAGE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || !data.html) return false;

    const messagesContainer = document.getElementById('drawer-ai-messages');
    if (!messagesContainer) return false;

    if (Array.isArray(data.history) && data.history.length > 0) {
      window.drawerAiHistory = data.history;
    }
    messagesContainer.innerHTML = data.html;

    // Clean up any lingering typing indicators
    const lingeringTyping = messagesContainer.querySelector('.typing-dots');
    if (lingeringTyping && lingeringTyping.parentElement) {
      lingeringTyping.parentElement.remove();
    }

    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    return true;
  } catch(e) {
    console.warn('AI Chat restore failed:', e);
    return false;
  }
}

/**
 * Reset AI chat, clear localStorage, and start a fresh conversation
 */
function startNewAiChat() {
  try {
    localStorage.removeItem(AI_CHAT_STORAGE_KEY);
  } catch(e) {}
  window.drawerAiHistory = [];
  const messagesContainer = document.getElementById('drawer-ai-messages');
  const input = document.getElementById('drawer-ai-input');
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  if (messagesContainer) {
    const greeting = isEn
      ? "Hello! I am your Inclusive AI Assistant. Ask me anything about accessible venues, ramps, restrooms in Tbilisi, or how to request a companion."
      : "გამარჯობა! მე ვარ ინკლუზიური რუკის AI ასისტენტი. მკითხეთ ნებისმიერი რამ ადაპტირებულ სივრცეებზე, პანდუსებზე ან მეგზურის გამოძახებაზე.";
    messagesContainer.innerHTML = `<div class="drawer-ai-bubble ai">${greeting}</div>`;
  }
  if (input) {
    input.value = '';
    input.focus();
  }
  if (typeof showToast === 'function') {
    showToast(isEn ? 'New chat started' : 'დაიწყო ახალი ჩატი', 'info');
  }
}
window.startNewAiChat = startNewAiChat;
window.saveAiChatToStorage = saveAiChatToStorage;
window.restoreAiChatFromStorage = restoreAiChatFromStorage;

// Multi-turn conversation history
window.drawerAiHistory = window.drawerAiHistory || [];

/**
 * Handle AI Assistant prompt send from drawer
 */
async function sendDrawerAiMessage() {
  const input = document.getElementById('drawer-ai-input');
  const messagesContainer = document.getElementById('drawer-ai-messages');
  if (!input || !messagesContainer) return;

  const text = input.value.trim();
  if (!text) return;

  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  // Append user message
  const userMsg = document.createElement('div');
  userMsg.className = 'drawer-ai-bubble user';
  userMsg.textContent = text;
  messagesContainer.appendChild(userMsg);
  input.value = '';

  // Append AI typing indicator
  const aiMsg = document.createElement('div');
  aiMsg.className = 'drawer-ai-bubble ai';
  aiMsg.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';
  messagesContainer.appendChild(aiMsg);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;

  // Prepare database sample for AI context
  const plList = (typeof window.places !== 'undefined' && Array.isArray(window.places)) 
    ? window.places 
    : ((typeof places !== 'undefined' && Array.isArray(places)) ? places : []);
  
  const queryLower = text.toLowerCase();
  let relevantPlaces = plList.filter(p => {
    const tGe = (p.titleGE || '').toLowerCase();
    const tEn = (p.titleEN || '').toLowerCase();
    const aGe = (p.addressGE || '').toLowerCase();
    const aEn = (p.addressEN || '').toLowerCase();
    const cat = (p.category || '').toLowerCase();
    return tGe.includes(queryLower) || tEn.includes(queryLower) || aGe.includes(queryLower) || aEn.includes(queryLower) || cat.includes(queryLower);
  }).slice(0, 50);

  if (relevantPlaces.length < 25) {
    const filler = plList.slice(0, 60);
    for (const f of filler) {
      if (!relevantPlaces.some(rp => rp.id === f.id)) {
        relevantPlaces.push(f);
      }
      if (relevantPlaces.length >= 60) break;
    }
  }

  const compactPlaces = relevantPlaces.map(p => ({
    id: p.id,
    name: isEn ? (p.titleEN || p.titleGE) : (p.titleGE || p.titleEN),
    addr: isEn ? (p.addressEN || p.addressGE) : (p.addressGE || p.addressEN),
    cat: p.category,
    feats: (p.features || []).join(',')
  }));

  const systemPrompt = `You are the official, expert AI Assistant for "Inclusive Hub Maps" (ინკლუზიური რუკა — https://inclusivemap.app).
You know EVERYTHING about the platform, its mission, features, and venue database.
Current language: ${isEn ? 'English' : 'Georgian (ქართული)'}. Always respond in this language.

=== ABOUT THE PLATFORM & ORGANIZATION ===
- Platform: Inclusive Hub Maps (ინკლუზიური რუკა).
- Operator: Inclusive International Hub.
- Nature: Non-commercial, 100% free community platform empowering Persons with Disabilities (PWDs) through digital accessibility (WCAG), adapted spaces mapping, and social companion support.
- Contact: info@inclusivehub.ge.

=== COMPLETE SITE FEATURES & USER INSTRUCTIONS ===
1. SEARCH & FILTERS:
   - Search input at the top allows searching venues by name, street, or category.
   - Quick filters: ♿ Ramp (პანდუსი), 🚻 Restroom (ადაპტირებული საპირფარეშო), 🅿️ Parking (პარკინგი), 🔠 Braille / Tactile Paving (ბრაილის შრიფტი / ტაქტილური ბილიკი).
   - Clicking any place card centers the map on it and opens full details (photos, hours, reviews).

2. REQUEST A VOLUNTEER COMPANION (მეგზურის გამოძახება):
   - For PWD beneficiaries needing assistance or company for travel/meetups.
   - How to use: Click 'Companion' (მეგზური) in the left menu, select the destination, pick date & time, indicate accessibility needs (wheelchair, blind/low-vision, deaf, etc.), and submit.
   - Safety & Privacy: The beneficiary's contact details (phone number) are masked and strictly protected until a verified volunteer accepts the mission.

3. VOLUNTEER MODE (მოხალისის რეჟიმი):
   - Switcher at the top center floats above the map ("Places" / "Volunteer Mode").
   - Volunteers can view active companion requests on the map and in the list, accept missions, and view route details.
   - Volunteer statistics (hours contributed, missions completed) are tracked in the User Cabinet.

4. REPORT INACCESSIBLE BARRIERS (ბარიერის დაფიქსირება):
   - Users can report broken ramps, blocked sidewalks, or missing lifts by clicking "Add Place / Report Barrier", uploading a photo, and submitting coordinates for municipal and community awareness.

5. REGISTRATION & PROFILES:
   - Users choose their role at the top: Member / PWD (შშმ პირი / წევრი) or Volunteer Companion (მოხალისე მეგზური).
   - Supports Google Sign-In and email registration. Password visibility toggle is available.
   - Profile edit includes "Account Erasure" (Danger Zone) to permanently delete account and data.

6. ACCESSIBILITY SHORTCUTS & TOOLS:
   - Pressing 'Tab' key activates the "Skip to Search & Places" button (WCAG 2.4.1).
   - Hub tools include AI Accessibility Scanner (checks photo compliance), Braille Trainer, Building Audit Calculator, and Workplace Planner.

=== PLACES DATABASE SAMPLE ===
${JSON.stringify(compactPlaces)}

=== RESPONSE INSTRUCTIONS ===
1. If the user asks for instructions, explain clearly step-by-step with bullet points.
2. If the user asks about the organization or founders, answer accurately and politely.
3. If the user asks for place recommendations (e.g. cafes, pharmacies, banks with ramps in Tbilisi, Batumi, etc.), recommend 1 to 4 matching places from the database. Describe their accessibility features clearly.
4. Output your answer strictly as a valid JSON object:
{
  "message": "Your helpful and warm response in the requested language (formatted with markdown: bolding and bullet points).",
  "recommended_place_ids": [id1, id2, ...] (array of numbers from database, or empty if none)
}`;

  try {
    window.drawerAiHistory.push({
      role: 'user',
      parts: [{ text: text }]
    });

    if (window.drawerAiHistory.length > 8) {
      window.drawerAiHistory = window.drawerAiHistory.slice(-8);
    }

    const res = await fetch('/ai_proxy.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: window.drawerAiHistory,
        generationConfig: {
          responseMimeType: 'application/json'
        }
      })
    });

    if (!res.ok) {
      throw new Error('Gemini API returned status ' + res.status);
    }

    const data = await res.json();
    const rawContent = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    let parsed = { message: rawContent, recommended_place_ids: [] };
    try {
      parsed = JSON.parse(rawContent);
    } catch(e) {
      parsed.message = rawContent;
    }

    window.drawerAiHistory.push({
      role: 'model',
      parts: [{ text: parsed.message || rawContent }]
    });

    let html = formatAiText(parsed.message || (isEn ? 'I am here to help you.' : 'მზად ვარ დაგეხმაროთ.'));
    if (parsed.recommended_place_ids && parsed.recommended_place_ids.length > 0) {
      html += renderSuggestedPlacesHtml(parsed.recommended_place_ids, isEn);
    }

    aiMsg.innerHTML = html;
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    saveAiChatToStorage();

  } catch(err) {
    console.warn('AI API error, switching to built-in knowledge engine:', err);

    let fallbackText = '';
    let recIds = [];

    const lower = text.toLowerCase();
    if (lower.includes('მეგზურ') || lower.includes('გამოძახ') || lower.includes('companion')) {
      fallbackText = isEn
        ? "To request a volunteer companion:\n1. Click **'Companion'** in the left menu (or click 'Request Companion' on any venue card).\n2. Select your destination, date, time, and special accessibility needs (wheelchair, blind/low-vision, etc.).\n3. Submit your request. A registered volunteer will be notified and confirm your meetup.\n*Your contact details remain encrypted until a volunteer accepts the mission.*"
        : "მოხალისე მეგზურის გამოსაძახებლად:\n1. გადადით მარცხენა მენიუში **„მეგზური“**-ს ჩანართში (ან რუკაზე სასურველი ობიექტის დეტალებში დააჭირეთ „მეგზურის გამოძახება“).\n2. მიუთითეთ დანიშნულების ადგილი, თარიღი, დრო და თქვენი საჭიროება (ეტლი, უსინათლო, სმენადაქვეითებული და ა.შ.).\n3. გაგზავნეთ მოთხოვნა — მოხალისეები მიიღებენ შეტყობინებას და ერთ-ერთი მათგანი დაგიდასტურებთ შეხვედრას.\n*თქვენი ტელეფონის ნომერი დაშიფრულია და უჩანს მხოლოდ დადასტურებულ მოხალისეს.*";
    } else if (lower.includes('მოხალის') || lower.includes('volunteer')) {
      fallbackText = isEn
        ? "Volunteer Mode:\n- Switch to **Volunteer Mode** using the floating toggle at the top center of the screen.\n- You will see active companion requests from beneficiaries across Georgia.\n- Click on any mission card to view the route, details, and accept the mission.\n- Your volunteer hours and completed missions will be automatically recorded in your Cabinet."
        : "მოხალისის რეჟიმი:\n- გადართეთ ეკრანის ცენტრში ზემოთ არსებული მცურავი გადამრთველი **„მოხალისის რეჟიმზე“**.\n- რუკაზე და სიაში გამოჩნდება ბენეფიციართა აქტიური მოთხოვნები (მისიები).\n- აირჩიეთ ნებისმიერი მისია, გაეცანით მარშრუტს და დააჭირეთ „მისიის აღებას“.\n- თქვენი გატარებული საათები და შესრულებული მისიები ავტომატურად აღირიცხება პირად კაბინეტში.";
    } else if (lower.includes('ჰაბ') || lower.includes('ორგანიზაცი') || lower.includes('hub') || lower.includes('founder') || lower.includes('დამფუძნებელ')) {
      fallbackText = isEn
        ? "**Inclusive Hub International** is a non-commercial, free community platform dedicated to empowering Persons with Disabilities (PWDs) through digital innovation, WCAG accessibility standards, and physical mapping.\n- **Director:** George Tavadze\n- **Co-founder & Legal Advisor:** Leila Khatchapuridze\n- **Contact:** info@inclusivehub.ge, Shalva Nutsubidze St, Tbilisi."
        : "**ინკლუზიური საერთაშორისო ჰაბი (Inclusive Hub International)** არის არაკომერციული საზოგადოებრივი პლატფორმა, რომელიც მიზნად ისახავს შშმ პირთა გაძლიერებას ციფრული ტექნოლოგიებით, WCAG ხელმისაწვდომობის სტანდარტებითა და ფიზიკური ადაპტაციის მონიტორინგით.\n- **დირექტორი:** გიორგი თავაძე\n- **თანადამფუძნებელი და იურიდიული მრჩეველი:** ლეილა ხაჭაპურიძე\n- **კონტაქტი:** info@inclusivehub.ge, შალვა ნუცუბიძის ქ., თბილისი.";
    } else if (lower.includes('რეგისტრაცი') || lower.includes('ავტორიზაცი') || lower.includes('register') || lower.includes('login')) {
      fallbackText = isEn
        ? "To sign in or register:\n1. Click the **Profile** button in the left menu dock.\n2. When registering, select your role at the top: **Member / PWD** or **Volunteer Companion**.\n3. Fill in your details or register with one click using Google Sign-In."
        : "სისტემაში შესვლა და რეგისტრაცია:\n1. დააჭირეთ მარცხენა მენიუში **პროფილის** ღილაკს.\n2. რეგისტრაციისას ფორმის თავშივე აირჩიეთ თქვენი როლი: **„შშმ პირი / წევრი“** ან **„მოხალისე მეგზური“**.\n3. შეავსეთ ველები ან გამოიყენეთ Google-ით სწრაფი რეგისტრაცია.";
    } else if (lower.includes('ბარიერ') || lower.includes('დამატებ') || lower.includes('barrier') || lower.includes('report')) {
      fallbackText = isEn
        ? "To report an inaccessible barrier or broken ramp:\n- Click **'Add Place / Report Barrier'** in the left menu.\n- Upload a photo of the barrier, specify the location, and add notes. Municipal teams and community volunteers use this data to improve urban accessibility."
        : "მიუწვდომელი ბარიერის ან გაუმართავი პანდუსის დასაფიქსირებლად:\n- მარცხენა მენიუში დააჭირეთ **„დაამატე ადგილი / ბარიერის დაფიქსირება“**.\n- ატვირთეთ ფოტო, მიუთითეთ მისამართი და მოკლე აღწერა. ეს მონაცემები აისახება ბაზაში მუნიციპალური რეაგირებისთვის.";
    } else {
      const found = plList.filter(p => {
        const tGe = (p.titleGE || '').toLowerCase();
        const aGe = (p.addressGE || '').toLowerCase();
        const cat = (p.category || '').toLowerCase();
        return tGe.includes(lower) || aGe.includes(lower) || cat.includes(lower);
      }).slice(0, 3);

      if (found.length > 0) {
        recIds = found.map(p => p.id);
        fallbackText = isEn
          ? "Here are accessible places matching your request with ramps and adapted facilities:"
          : "აი თქვენი მოთხოვნის შესაბამისი ადაპტირებული ობიექტები შემოწმებული პანდუსებითა და პირობებით:";
      } else {
        recIds = plList.slice(0, 3).map(p => p.id);
        fallbackText = isEn
          ? "I am your Inclusive AI Assistant. I can guide you through using the map, finding verified venues with ramps, requesting a companion, or volunteering. Here are some popular accessible venues:"
          : "მე ვარ ინკლუზიური რუკის AI ასისტენტი. შემიძლია დაგეხმაროთ რუკის გამოყენებაში, პანდუსიანი ობიექტების პოვნაში, მეგზურის გამოძახებასა და მოხალისეობაში. აი პოპულარული ადაპტირებული ობიექტები:";
      }
    }

    let fallbackHtml = formatAiText(fallbackText);
    if (recIds.length > 0) {
      fallbackHtml += renderSuggestedPlacesHtml(recIds, isEn);
    }
    aiMsg.innerHTML = fallbackHtml;
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    saveAiChatToStorage();
  }
}

// Intercept Desktop calls so they open in Drawer
window.addEventListener('DOMContentLoaded', () => {
  if (typeof restoreAiChatFromStorage === 'function') { restoreAiChatFromStorage(); }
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
  if (typeof renderGoogleIdentityButtons === 'function') {
    renderGoogleIdentityButtons();
    setTimeout(renderGoogleIdentityButtons, 600);
    setTimeout(renderGoogleIdentityButtons, 1800);
  }
});

/**
 * Updates the desktop rail profile card / login button
 */
function updateRailProfileUI() {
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
      if (txtMessages) txtMessages.textContent = isEn ? 'Messages' : 'შეტყობინებები';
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
        <div class="apple-rail-user-card" onclick="switchDrawerView('cabinet')" title="${isEn ? 'Open Profile / Missions' : 'კაბინეტი და მისიები'}">
          <img src="${currentUser.avatar || 'https://www.w3schools.com/howto/img_avatar.png'}" class="apple-rail-user-avatar" alt="Avatar">
          <div class="apple-rail-user-details">
            <div class="apple-rail-user-name">${currentUser.full_name || currentUser.name || currentUser.username || (isEn ? 'User' : 'მომხმარებელი')}</div>
            <div class="apple-rail-user-role">${isVol ? (isEn ? '<span class="material-symbols-rounded" style="font-size: 14px; color: #16a34a; vertical-align: middle;">check_circle</span> Volunteer' : '<span class="material-symbols-rounded" style="font-size: 14px; color: #16a34a; vertical-align: middle;">check_circle</span> მოხალისე') : (isEn ? 'Member' : 'მომხმარებელი')}</div>
          </div>
        </div>
      `;
    }
  } else {
    // Unauthenticated: Keep Saved in top rail, hide Messages & Quick Menu
    if (companionRailBtn) companionRailBtn.style.display = 'flex';
    if (messagesRailBtn) messagesRailBtn.style.display = 'none';
    if (savedRailBtn) savedRailBtn.style.display = 'flex';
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
function updateRailChatBadges(show) {
  const badge = document.getElementById('rail-chat-unread-badge');
  const menuBadge = document.getElementById('rail-auth-menu-msg-badge');
  const dot = document.getElementById('rail-mini-chat-dot');
  if (badge) badge.style.display = show ? 'inline-flex' : 'none';
  if (menuBadge) menuBadge.style.display = show ? 'inline-flex' : 'none';
  if (dot) dot.style.display = show ? 'inline-block' : 'none';
}
window.updateRailChatBadges = updateRailChatBadges;

// Automatically hook into updateDockChatBadge if available
if (typeof window.originalUpdateDockChatBadge === 'undefined' && typeof updateDockChatBadge === 'function') {
  window.originalUpdateDockChatBadge = updateDockChatBadge;
  window.updateDockChatBadge = function(show) {
    window.originalUpdateDockChatBadge(show);
    updateRailChatBadges(show);
  };
}

/**
 * Programmatically renders Google Identity Services buttons in drawer & modal
 */
function renderGoogleIdentityButtons() {
  if (typeof google !== 'undefined' && google.accounts && google.accounts.id) {
    try {
      google.accounts.id.initialize({
        client_id: "228913991198-bs0lv5v1q29maskp68l4alg305vgqtfj.apps.googleusercontent.com",
        callback: window.handleGoogleCredentialResponse,
        auto_prompt: false
      });

      const loginBtn = document.getElementById('drawer-google-btn-login');
      if (loginBtn && !loginBtn.hasChildNodes()) {
        google.accounts.id.renderButton(loginBtn, {
          type: "standard",
          shape: "rectangular",
          theme: "outline",
          text: "continue_with",
          size: "large",
          logo_alignment: "left",
          width: 320
        });
      }

      const regBtn = document.getElementById('drawer-google-btn-reg');
      if (regBtn && !regBtn.hasChildNodes()) {
        google.accounts.id.renderButton(regBtn, {
          type: "standard",
          shape: "rectangular",
          theme: "outline",
          text: "signup_with",
          size: "large",
          logo_alignment: "left",
          width: 320
        });
      }
    } catch (err) {
      console.warn("Google identity renderButton error:", err);
    }
  }
}
window.renderGoogleIdentityButtons = renderGoogleIdentityButtons;

/**
 * -------------------------------------------------------------
 * Messages & Live Chat Controller for Native Left Drawer
 * -------------------------------------------------------------
 */

let activeDrawerChatRequestId = null;
let drawerChatPollingInterval = null;
let drawerChatMessagesSeenCount = 0;

/**
 * Loads and renders the list of active conversations in drawer
 */
async function loadDrawerChatList() {
  if (typeof currentUser === 'undefined' || !currentUser || !currentUser.id) {
    switchDrawerView('auth');
    return;
  }

  // Clear active thread polling if any
  if (drawerChatPollingInterval) {
    clearInterval(drawerChatPollingInterval);
    drawerChatPollingInterval = null;
  }
  activeDrawerChatRequestId = null;

  const listSubview = document.getElementById('drawer-chat-list-subview');
  const threadSubview = document.getElementById('drawer-chat-thread-subview');
  const container = document.getElementById('drawer-chat-list-items');

  if (listSubview) listSubview.style.display = 'flex';
  if (threadSubview) threadSubview.style.display = 'none';

  if (!container) return;
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  container.innerHTML = `
    <div style="text-align: center; padding: 30px 20px; color: var(--text-light); font-family: var(--font-firago);">
      <div class="map-spinner" style="width: 24px; height: 24px; border: 2px solid rgba(172,63,9, 0.15); border-top-color: var(--primary); border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 10px auto;"></div>
      <span style="font-size: 0.82rem;">${isEn ? 'Loading conversations...' : 'ჩატები იტვირთება...'}</span>
    </div>
  `;

  try {
    const res = await fetch('/get_requests.php?t=' + Date.now());
    const requests = await res.json();

    const activeChats = requests.filter(r => r.status === 'accepted' &&
      ((r.requester_id === currentUser.id) || (r.volunteer_id === currentUser.id))
    );

    if (activeChats.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 40px 20px; color: var(--text-light); font-family: var(--font-firago); background: #ffffff; border-radius: 18px; border: 1.5px dashed var(--border, #e7e7e7); margin-top: 10px;">
          <div style="margin-bottom: 10px;"><span class="material-symbols-rounded" style="font-size: 40px; color: #a2a2a2;">chat</span></div>
          <div style="font-size: 0.92rem; font-weight: 700; color: var(--heading); margin-bottom: 6px;">
            ${isEn ? 'No Active Conversations' : 'აქტიური მიმოწერა არ გაქვთ'}
          </div>
          <div style="font-size: 0.78rem; line-height: 1.45; color: #737373;">
            ${isEn ? 'Active chats appear here once a companion request is accepted and confirmed.' : 'ჩატი ხელმისაწვდომი გახდება მაშინ, როდესაც მოხალისე დაადასტურებს მეგზურობის მოთხოვნას.'}
          </div>
        </div>
      `;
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
      const isRequesterRole = currentUser.role === 'requester' || (!currentUser.is_volunteer && currentUser.role !== 'volunteer');
      const otherName = (isRequesterRole && chat.volunteer_name) ? chat.volunteer_name : (chat.user_name || (isEn ? 'User' : 'მომხმარებელი'));
      const otherAvatar = (isRequesterRole && chat.volunteer_avatar) ? chat.volunteer_avatar : (chat.user_avatar || 'https://www.w3schools.com/howto/img_avatar.png');
      const otherLastActive = isRequesterRole ? chat.volunteer_last_active : chat.user_last_active;
      const statusText = formatDrawerActivityStatus(otherLastActive);

      // Read / Unread status check
      const lastMsg = chat.last_message;
      let isUnread = false;
      if (lastMsg && lastMsg.sender_id !== currentUser.id) {
        const lastRead = parseInt(localStorage.getItem('chat_last_read_' + chat.id) || '0', 10);
        if (lastMsg.timestamp > lastRead) {
          isUnread = true;
        }
      }

      const msgPreview = lastMsg
        ? (lastMsg.message ? lastMsg.message : (isEn ? 'Photo' : 'ფოტო'))
        : (isEn ? 'No messages yet' : 'საუბარი ჯერ არ დაწყებულა');
      const truncatedPreview = msgPreview.length > 34 ? msgPreview.substring(0, 34) + '...' : msgPreview;
      const safeOtherName = escapeMissionHtml(otherName);
      const safePlaceTitle = escapeMissionHtml(chat.place_title || '');
      const safeComment = escapeMissionHtml(chat.comment || '');

      html += `
        <div class="drawer-chat-card ${isUnread ? 'unread' : ''}" onclick="openDrawerChatThread('${chat.id}', '${safeOtherName.replace(/'/g, "\\'")}', '${safePlaceTitle.replace(/'/g, "\\'")}', '${otherAvatar}', '${safeComment.replace(/'/g, "\\'")}')">
          <div style="position: relative; flex-shrink: 0;">
            <img src="${otherAvatar}" class="drawer-chat-card-avatar" alt="${safeOtherName}" onerror="this.src='https://www.w3schools.com/howto/img_avatar.png';">
            <span style="position: absolute; bottom: 0; right: 0; width: 10px; height: 10px; border-radius: 50%; background-color: #22c55e; border: 2px solid #ffffff;"></span>
          </div>
          <div class="drawer-chat-card-info">
            <div class="drawer-chat-card-top">
              <span class="drawer-chat-card-name">${safeOtherName}</span>
              ${safePlaceTitle ? `<span class="drawer-chat-card-place" title="${safePlaceTitle}"><span class="material-symbols-rounded" style="font-size: 13px; vertical-align: middle; margin-right: 2px;">location_on</span> ${safePlaceTitle}</span>` : ''}
            </div>
            <div class="drawer-chat-card-bottom">
              <span class="drawer-chat-card-msg">${truncatedPreview}</span>
              <span style="font-size: 0.68rem; color: #a2a2a2; white-space: nowrap; flex-shrink: 0;">${statusText}</span>
              ${isUnread ? '<span style="width: 8px; height: 8px; border-radius: 50%; background-color: var(--primary); box-shadow: 0 0 6px var(--primary); flex-shrink: 0;"></span>' : ''}
            </div>
          </div>
        </div>
      `;
    });

    container.innerHTML = html;
  } catch (err) {
    console.error('Error loading drawer chat list:', err);
    container.innerHTML = `
      <div style="text-align: center; padding: 20px; color: #ef4444; font-size: 0.8rem;">
        ${isEn ? 'Failed to load conversations.' : 'ჩატების ჩატვირთვა ვერ მოხერხდა.'}
      </div>
    `;
  }
}
window.loadDrawerChatList = loadDrawerChatList;

/**
 * Returns from Chat Thread sub-view back to Conversations List
 */
function backToDrawerChatList() {
  if (drawerChatPollingInterval) {
    clearInterval(drawerChatPollingInterval);
    drawerChatPollingInterval = null;
  }
  activeDrawerChatRequestId = null;

  const listSubview = document.getElementById('drawer-chat-list-subview');
  const threadSubview = document.getElementById('drawer-chat-thread-subview');
  if (listSubview) listSubview.style.display = 'flex';
  if (threadSubview) threadSubview.style.display = 'none';

  loadDrawerChatList();
}
window.backToDrawerChatList = backToDrawerChatList;

/**
 * Opens a specific chat conversation thread directly inside the Drawer
 */
async function openDrawerChatThread(requestId, partnerName, placeTitle, partnerAvatar, noteText) {
  if (typeof currentUser === 'undefined' || !currentUser || !currentUser.id) {
    switchDrawerView('auth');
    return;
  }

  activeDrawerChatRequestId = requestId;
  localStorage.setItem('chat_last_read_' + requestId, Math.floor(Date.now() / 1000));
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  // Switch subviews
  const listSubview = document.getElementById('drawer-chat-list-subview');
  const threadSubview = document.getElementById('drawer-chat-thread-subview');
  if (listSubview) listSubview.style.display = 'none';
  if (threadSubview) threadSubview.style.display = 'flex';

  // Update header elements
  const avatarEl = document.getElementById('drawer-thread-avatar');
  const nameEl = document.getElementById('drawer-thread-name');
  const placeBadgeEl = document.getElementById('drawer-thread-place-badge');
  const placeNameEl = document.getElementById('drawer-thread-place-name');
  const noteBannerEl = document.getElementById('drawer-thread-note-banner');
  const noteTextEl = document.getElementById('drawer-thread-note-text');

  if (avatarEl) avatarEl.src = partnerAvatar || 'https://www.w3schools.com/howto/img_avatar.png';
  if (nameEl) nameEl.textContent = partnerName || (isEn ? 'Companion' : 'მეგზური');

  if (placeTitle) {
    if (placeNameEl) placeNameEl.textContent = placeTitle;
    if (placeBadgeEl) placeBadgeEl.style.display = 'inline-flex';
  } else {
    if (placeBadgeEl) placeBadgeEl.style.display = 'none';
  }

  if (noteText) {
    if (noteTextEl) noteTextEl.textContent = noteText;
    if (noteBannerEl) noteBannerEl.style.display = 'flex';
  } else {
    if (noteBannerEl) noteBannerEl.style.display = 'none';
  }

  const container = document.getElementById('drawer-chat-messages-body');
  if (container) {
    container.innerHTML = `
      <div style="text-align: center; padding: 40px 20px; color: var(--text-light); font-family: var(--font-firago);">
        <div class="map-spinner" style="width: 22px; height: 22px; border: 2px solid rgba(172,63,9, 0.15); border-top-color: var(--primary); border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 8px auto;"></div>
        <span style="font-size: 0.8rem;">${isEn ? 'Loading messages...' : 'შეტყობინებები იტვირთება...'}</span>
      </div>
    `;
  }

  // Load messages immediately
  loadDrawerChatMessages(true);

  // Setup 3s polling
  if (drawerChatPollingInterval) clearInterval(drawerChatPollingInterval);
  drawerChatPollingInterval = setInterval(() => {
    loadDrawerChatMessages(false);
  }, 3000);

  // Focus input
  setTimeout(() => {
    const input = document.getElementById('drawer-chat-input');
    if (input) input.focus();
  }, 100);
}
window.openDrawerChatThread = openDrawerChatThread;

/**
 * Opens drawer chat thread by requestId alone (queries requests database)
 */
async function openDrawerChatThreadById(requestId) {
  if (typeof currentUser === 'undefined' || !currentUser || !currentUser.id) {
    switchDrawerView('auth');
    return;
  }

  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  try {
    const res = await fetch('/get_requests.php?t=' + Date.now());
    const requests = await res.json();
    const req = requests.find(r => String(r.id) === String(requestId));
    if (req) {
      const isRequesterRole = currentUser.role === 'requester' || (!currentUser.is_volunteer && currentUser.role !== 'volunteer');
      const otherName = (isRequesterRole && req.volunteer_name) ? req.volunteer_name : (req.user_name || (isEn ? 'User' : 'მომხმარებელი'));
      const otherAvatar = (isRequesterRole && req.volunteer_avatar) ? req.volunteer_avatar : (req.user_avatar || 'https://www.w3schools.com/howto/img_avatar.png');
      openDrawerChatThread(req.id, otherName, req.place_title, otherAvatar, req.comment);
    } else {
      openDrawerChatThread(requestId, isEn ? 'Companion' : 'მეგზური', '', '', '');
    }
  } catch (err) {
    console.error('Error opening chat thread by id:', err);
    openDrawerChatThread(requestId, isEn ? 'Companion' : 'მეგზური', '', '', '');
  }
}
window.openDrawerChatThreadById = openDrawerChatThreadById;

/**
 * Loads messages for the active drawer chat thread
 */
async function loadDrawerChatMessages(scrollToBottom = false) {
  if (!activeDrawerChatRequestId) return;

  const container = document.getElementById('drawer-chat-messages-body');
  if (!container) return;
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  try {
    const res = await fetch(`/chat.php?request_id=${activeDrawerChatRequestId}&t=${Date.now()}`);
    const data = await res.json();

    if (data.success) {
      if (data.messages.length === 0) {
        container.innerHTML = `
          <div style="text-align: center; padding: 40px 16px; color: #737373; font-family: var(--font-firago); font-size: 0.84rem; background: #ffffff; border-radius: 14px; border: 1px solid var(--border, #e7e7e7); margin: 20px 0;">
            <div style="margin-bottom: 6px;"><span class="material-symbols-rounded" style="font-size: 36px; color: #eab308;">waving_hand</span></div>
            <div style="font-weight: 700; color: var(--heading); margin-bottom: 4px;">
              ${isEn ? 'Say hello!' : 'მიესალმეთ ერთმანეთს ჩატში!'}
            </div>
            <div style="font-size: 0.76rem; color: #a2a2a2;">
              ${isEn ? 'Discuss meeting place, arrival time, and accessibility needs.' : 'შეათანხმეთ შეხვედრის ადგილი, დრო და დამატებითი დეტალები.'}
            </div>
          </div>
        `;
        return;
      }

      let html = '';
      data.messages.forEach(msg => {
        const isMe = msg.sender_id === currentUser.id;
        const timeStr = new Date(msg.timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const safeSender = escapeMissionHtml(msg.sender_name || '');
        const safeText = escapeMissionHtml(msg.message || '');
        const imgHtml = msg.image_url 
          ? `<img src="${msg.image_url}" class="drawer-chat-photo-preview" onclick="window.open('${msg.image_url}', '_blank')" alt="Photo" title="${isEn ? 'Click to view full size' : 'სრულად ნახვა'}">` 
          : '';

        html += `
          <div class="drawer-chat-msg-row ${isMe ? 'outgoing' : 'incoming'}">
            <div class="drawer-chat-bubble">
              ${!isMe ? `<div style="font-weight: 700; font-size: 0.72rem; margin-bottom: 3px; opacity: 0.85;">${safeSender}</div>` : ''}
              ${imgHtml}
              ${safeText ? `<div>${safeText}</div>` : ''}
              <div class="drawer-chat-time" style="${isMe ? 'color: rgba(255,255,255,0.75); text-align: right;' : ''}">${timeStr}</div>
            </div>
          </div>
        `;
      });

      container.innerHTML = html;

      if (data.messages.length > 0) {
        const lastMsg = data.messages[data.messages.length - 1];
        localStorage.setItem('chat_last_read_' + activeDrawerChatRequestId, lastMsg.timestamp);
      }

      if (scrollToBottom || data.messages.length !== drawerChatMessagesSeenCount) {
        container.scrollTop = container.scrollHeight;
      }
      drawerChatMessagesSeenCount = data.messages.length;
    }
  } catch (err) {
    console.error('Failed to load drawer chat messages:', err);
  }
}
window.loadDrawerChatMessages = loadDrawerChatMessages;

/**
 * Sends a message from the drawer chat composer
 */
async function sendDrawerChatMessage(e, customImageUrl = null) {
  if (e) e.preventDefault();
  if (!activeDrawerChatRequestId) return;

  const input = document.getElementById('drawer-chat-input');
  const message = input ? input.value.trim() : '';
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  if (!message && !customImageUrl) return;
  if (input) input.value = '';

  try {
    const res = await fetch('/chat.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        request_id: activeDrawerChatRequestId,
        message: message,
        image_url: customImageUrl || ''
      })
    });
    const data = await res.json();
    if (data.success) {
      loadDrawerChatMessages(true);
    } else {
      if (typeof showToast === 'function') {
        showToast(data.error || (isEn ? 'Failed to send message' : 'შეტყობინება ვერ გაიგზავნა'), 'error');
      }
    }
  } catch (err) {
    console.error('Failed to send message:', err);
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Failed to send message' : 'შეტყობინება ვერ გაიგზავნა', 'error');
    }
  }
}
window.sendDrawerChatMessage = sendDrawerChatMessage;

/**
 * Handles photo upload from drawer composer
 */
async function handleDrawerChatPhotoUpload(event) {
  const fileInput = event.target;
  if (!fileInput.files || fileInput.files.length === 0) return;
  const file = fileInput.files[0];
  fileInput.value = '';

  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  if (typeof showToast === 'function') {
    showToast(isEn ? 'Uploading photo...' : 'ფოტო იტვირთება...', 'info');
  }

  const formData = new FormData();
  formData.append('image', file);

  try {
    const res = await fetch('/upload_chat_image.php', {
      method: 'POST',
      body: formData
    });
    const data = await res.json();
    if (data.success && data.image_url) {
      sendDrawerChatMessage(null, data.image_url);
    } else {
      if (typeof showToast === 'function') {
        showToast(data.error || (isEn ? 'Photo upload failed' : 'ფოტოს ატვირთვა ვერ მოხერხდა'), 'error');
      }
    }
  } catch (err) {
    console.error('Photo upload error:', err);
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Photo upload failed' : 'ფოტოს ატვირთვა ვერ მოხერხდა', 'error');
    }
  }
}
window.handleDrawerChatPhotoUpload = handleDrawerChatPhotoUpload;

/**
 * Format activity status helper for chat list
 */
function formatDrawerActivityStatus(lastActiveTimestamp) {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  if (!lastActiveTimestamp) {
    return isEn ? 'offline' : 'ხაზგარეშე';
  }
  const now = Math.floor(Date.now() / 1000);
  const diff = now - lastActiveTimestamp;

  if (diff <= 30) {
    return isEn ? 'Online' : 'ონლაინ';
  }
  if (diff < 60) {
    return isEn ? `Active ${diff}s ago` : `აქტიური იყო ${diff} წამის წინ`;
  }
  const diffMins = Math.floor(diff / 60);
  if (diffMins < 60) {
    return isEn ? `Active ${diffMins}m ago` : `აქტიური იყო ${diffMins} წუთის წინ`;
  }
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) {
    return isEn ? `Active ${diffHours}h ago` : `აქტიური იყო ${diffHours} საათის წინ`;
  }
  const diffDays = Math.floor(diffHours / 24);
  return isEn ? `Active ${diffDays}d ago` : `აქტიური იყო ${diffDays} დღის წინ`;
}
window.formatDrawerActivityStatus = formatDrawerActivityStatus;

/**
 * Toggles the "About Inclusive Map" accordion card in the left rail
 */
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
 * Expanded by default on standard screens (height >= 680px).
 * Automatically collapses only on small screen heights (< 680px) to prevent vertical overflow.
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

  // Small screen heights collapse automatically (< 680px)
  if (window.innerHeight < 680) {
    card.classList.remove('open');
  } else {
    card.classList.add('open');
  }
}
window.initRailAboutCard = initRailAboutCard;

/**
 * Updates About Rail Card text upon language switch
 */
function updateRailAboutLanguage(lang) {
  const isEn = lang === 'en';
  const titleEl = document.getElementById('rail-about-title');
  const descEl = document.getElementById('rail-about-desc');
  const btnTextEl = document.getElementById('rail-about-btn-text');
  const headerEl = document.querySelector('.apple-rail-about-header');

  if (titleEl) titleEl.textContent = isEn ? 'About Inclusive Map' : 'რა არის ინკლუზიური რუკა?';
  if (descEl) {
    descEl.innerHTML = isEn 
      ? 'Inclusive Map was created to help people with disabilities easily find accessible spaces and connect with volunteer companions who can assist them in reaching their destination.<br><br>Volunteers can also join the initiative: register as a guide, assist others with mobility, or mark newly accessible venues on the map.' 
      : 'ინკლუზიური რუკა შეიქმნა იმისათვის, რომ შშმ პირებმა მარტივად მოძებნონ ადაპტირებული, ხელმისაწვდომი სივრცეები და იპოვონ მეგზური, რომელიც დანიშნულების ადგილამდე მისვლაში დაეხმარებათ.<br><br>პროექტში ჩართვა მოხალისეებსაც შეუძლიათ: დარეგისტრირდით მეგზურად, დაეხმარეთ სხვებს გადაადგილებაში ან თავად მონიშნეთ ახალი ადაპტირებული ადგილები რუკაზე.';
  }
  if (btnTextEl) btnTextEl.textContent = isEn ? 'Learn More' : 'გაიგე მეტი';
  if (headerEl) headerEl.title = isEn ? 'About Inclusive Map' : 'რა არის ინკლუზიური რუკა?';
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
  switchDrawerView('auth');
}
window.openAuthFromCompanion = openAuthFromCompanion;

function openVolunteerRegistrationFromCompanion() {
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


/* ==========================================================================
   SMART WHEELCHAIR NAVIGATOR ENGINE
   ========================================================================== */
window.navState = {
  mode: 'wheelchair', // 'wheelchair' | 'electric' | 'walking'
  origin: null,       // { name, lat, lng }
  destination: null,  // { name, lat, lng }
  waypoints: [],      // Array of { name, lat, lng }
  activeField: null,
  isCalculating: false
};

function handleNavigatorViewOpen(extraData) {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  
  if (extraData) {
    // If extraData is a place object or place ID
    let place = extraData;
    if (typeof extraData === 'number' || typeof extraData === 'string') {
      const plList = (typeof window.places !== 'undefined' && Array.isArray(window.places)) ? window.places : [];
      place = plList.find(p => p.id == extraData) || null;
    }
    if (place && place.lat && place.lng) {
      const pName = isEn ? (place.titleEN || place.titleGE) : (place.titleGE || place.titleEN);
      window.navState.destination = {
        name: pName,
        lat: parseFloat(place.lat),
        lng: parseFloat(place.lng)
      };
      const destInp = document.getElementById('nav-input-destination');
      if (destInp) destInp.value = pName;

      // Auto-set origin to GPS if not already set
      if (!window.navState.origin) {
        useCurrentGpsAsOrigin(true);
      } else {
        triggerNavigatorRouteCalculation();
      }
      return;
    }
  }

  // If no origin yet, try to pre-fill GPS
  if (!window.navState.origin) {
    useCurrentGpsAsOrigin(false);
  }
}
window.handleNavigatorViewOpen = handleNavigatorViewOpen;

function setDrawerNavigatorTravelMode(mode) {
  window.navState.mode = mode;
  document.querySelectorAll('.drawer-nav-mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-mode') === mode || btn.id === ('nav-mode-btn-' + mode));
  });
  if (window.navState.origin && window.navState.destination) {
    triggerNavigatorRouteCalculation();
  }
}
window.setDrawerNavigatorTravelMode = setDrawerNavigatorTravelMode;

function useCurrentGpsAsOrigin(autoCalculate = false) {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  const inp = document.getElementById('nav-input-origin');
  if (inp) inp.value = isEn ? 'Locating GPS...' : 'GPS მდებარეობის დადგენა...';

  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        window.navState.origin = {
          name: isEn ? 'My Location (GPS)' : 'ჩემი მდებარეობა (GPS)',
          lat, lng
        };
        if (inp) inp.value = window.navState.origin.name;
        if (autoCalculate && window.navState.destination) {
          triggerNavigatorRouteCalculation();
        }
      },
      (err) => {
        if (typeof map !== 'undefined' && map && map.getCenter) {
          const c = map.getCenter();
          window.navState.origin = {
            name: isEn ? 'Map Center' : 'რუკის ცენტრი',
            lat: c.lat, lng: c.lng
          };
          if (inp) inp.value = window.navState.origin.name;
          if (autoCalculate && window.navState.destination) triggerNavigatorRouteCalculation();
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }
}
window.useCurrentGpsAsOrigin = useCurrentGpsAsOrigin;

function clearNavStop(stopType) {
  const inp = document.getElementById('nav-input-' + stopType);
  if (inp) inp.value = '';
  if (stopType === 'origin') window.navState.origin = null;
  if (stopType === 'destination') window.navState.destination = null;
  clearFullNavigatorRoute();
}
window.clearNavStop = clearNavStop;

function swapNavStops() {
  const temp = window.navState.origin;
  window.navState.origin = window.navState.destination;
  window.navState.destination = temp;

  const inpOrig = document.getElementById('nav-input-origin');
  const inpDest = document.getElementById('nav-input-destination');
  if (inpOrig) inpOrig.value = window.navState.origin ? window.navState.origin.name : '';
  if (inpDest) inpDest.value = window.navState.destination ? window.navState.destination.name : '';

  if (window.navState.origin && window.navState.destination) {
    triggerNavigatorRouteCalculation();
  }
}
window.swapNavStops = swapNavStops;

function addNavWaypoint() {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  if (window.navState.waypoints.length >= 2) {
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Maximum 2 intermediate stops supported' : 'მაქსიმუმ 2 შუალედური გაჩერებაა დაშვებული', 'info');
    }
    return;
  }
  const idx = window.navState.waypoints.length;
  window.navState.waypoints.push(null);
  renderNavWaypoints();
}
window.addNavWaypoint = addNavWaypoint;

function removeNavWaypoint(idx) {
  window.navState.waypoints.splice(idx, 1);
  renderNavWaypoints();
  if (window.navState.origin && window.navState.destination) {
    triggerNavigatorRouteCalculation();
  }
}
window.removeNavWaypoint = removeNavWaypoint;

function renderNavWaypoints() {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  const container = document.getElementById('nav-waypoints-container');
  if (!container) return;

  container.innerHTML = window.navState.waypoints.map((wp, idx) => {
    const char = String.fromCharCode(67 + idx); // 'C', 'D'
    const val = wp ? wp.name : '';
    return `
      <div class="drawer-nav-stop-row" style="margin-top: 4px; margin-bottom: 4px;">
        <div class="drawer-nav-stop-dot waypoint" title="${isEn ? 'Stop ' + char : 'გაჩერება ' + char}">${char}</div>
        <div class="drawer-nav-input-wrap">
          <input type="text" id="nav-input-waypoint-${idx}" class="drawer-nav-input" placeholder="${isEn ? 'Stop ' + char + ' address...' : 'გაჩერება ' + char + '...'}" value="${val}" oninput="handleNavAutocomplete(this, 'waypoint', ${idx})" autocomplete="off">
          <button type="button" class="drawer-nav-btn-clear" onclick="removeNavWaypoint(${idx})" title="${isEn ? 'Remove stop' : 'გაჩერების წაშლა'}">&times;</button>
        </div>
      </div>
    `;
  }).join('');
}

let navAutocompleteTimer = null;
function handleNavAutocomplete(inputEl, fieldType, waypointIdx = null) {
  window.navState.activeField = { fieldType, waypointIdx, inputEl };
  const query = inputEl.value.trim();
  const listEl = document.getElementById('drawer-nav-autocomplete-list');
  if (!listEl) return;

  if (query.length < 2) {
    listEl.style.display = 'none';
    return;
  }

  clearTimeout(navAutocompleteTimer);
  navAutocompleteTimer = setTimeout(async () => {
    const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
    const qLower = query.toLowerCase();

    // 1. Search places database
    const plList = (typeof window.places !== 'undefined' && Array.isArray(window.places)) ? window.places : [];
    const placeMatches = plList.filter(p => {
      const tGe = (p.titleGE || '').toLowerCase();
      const tEn = (p.titleEN || '').toLowerCase();
      const aGe = (p.addressGE || '').toLowerCase();
      const aEn = (p.addressEN || '').toLowerCase();
      return tGe.includes(qLower) || tEn.includes(qLower) || aGe.includes(qLower) || aEn.includes(qLower);
    }).slice(0, 5);

    let html = '';
    placeMatches.forEach(p => {
      const title = isEn ? (p.titleEN || p.titleGE) : (p.titleGE || p.titleEN);
      const addr = isEn ? (p.addressEN || p.addressGE) : (p.addressGE || p.addressEN);
      html += `
        <div class="drawer-nav-autocomplete-item" onclick="selectNavAutocompleteItem('${encodeURIComponent(title)}', ${p.lat}, ${p.lng})">
          <div class="drawer-nav-autocomplete-icon"><span class="material-symbols-rounded" style="font-size: 16px;">storefront</span></div>
          <div style="flex: 1; min-width: 0;">
            <div class="drawer-nav-autocomplete-title">${title}</div>
            <div class="drawer-nav-autocomplete-subtitle">${addr || ''}</div>
          </div>
        </div>
      `;
    });

    // 2. Fetch Mapbox Geocoding for addresses
    try {
      const mbToken = (typeof mapboxgl !== 'undefined' && mapboxgl.accessToken) ? mapboxgl.accessToken : '';
      if (mbToken) {
        const geoUrl = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?country=GE&language=${isEn ? 'en' : 'ka'}&limit=4&access_token=${mbToken}`;
        const res = await fetch(geoUrl);
        const geoData = await res.json();
        if (geoData.features && geoData.features.length > 0) {
          geoData.features.forEach(f => {
            const fTitle = f.text || f.place_name;
            const fAddr = f.place_name || '';
            const [fLng, fLat] = f.center;
            html += `
              <div class="drawer-nav-autocomplete-item" onclick="selectNavAutocompleteItem('${encodeURIComponent(fTitle)}', ${fLat}, ${fLng})">
                <div class="drawer-nav-autocomplete-icon"><span class="material-symbols-rounded" style="font-size: 16px;">location_on</span></div>
                <div style="flex: 1; min-width: 0;">
                  <div class="drawer-nav-autocomplete-title">${fTitle}</div>
                  <div class="drawer-nav-autocomplete-subtitle">${fAddr}</div>
                </div>
              </div>
            `;
          });
        }
      }
    } catch(e) {}

    if (html) {
      listEl.innerHTML = html;
      listEl.style.display = 'block';
    } else {
      listEl.style.display = 'none';
    }
  }, 220);
}
window.handleNavAutocomplete = handleNavAutocomplete;

function selectNavAutocompleteItem(encodedTitle, lat, lng) {
  const title = decodeURIComponent(encodedTitle);
  const active = window.navState.activeField;
  const listEl = document.getElementById('drawer-nav-autocomplete-list');
  if (listEl) listEl.style.display = 'none';

  if (!active) return;
  const item = { name: title, lat: parseFloat(lat), lng: parseFloat(lng) };

  if (active.fieldType === 'origin') {
    window.navState.origin = item;
    const inp = document.getElementById('nav-input-origin');
    if (inp) inp.value = title;
  } else if (active.fieldType === 'destination') {
    window.navState.destination = item;
    const inp = document.getElementById('nav-input-destination');
    if (inp) inp.value = title;
  } else if (active.fieldType === 'waypoint' && active.waypointIdx !== null) {
    window.navState.waypoints[active.waypointIdx] = item;
    const inp = document.getElementById('nav-input-waypoint-' + active.waypointIdx);
    if (inp) inp.value = title;
  }

  if (window.navState.origin && window.navState.destination) {
    triggerNavigatorRouteCalculation();
  }
}
window.selectNavAutocompleteItem = selectNavAutocompleteItem;

function enablePickOnMap(stopType) {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  if (typeof showToast === 'function') {
    showToast(isEn ? 'Click on the map to set location' : 'დააწკაპუნეთ რუკაზე წერტილის ასარჩევად', 'info');
  }
  if (typeof map !== 'undefined' && map && map.once) {
    map.once('click', (e) => {
      const lat = e.lngLat.lat;
      const lng = e.lngLat.lng;
      const name = isEn ? `Selected Point (${lat.toFixed(4)}, ${lng.toFixed(4)})` : `არჩეული წერტილი (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
      selectNavAutocompleteItem(encodeURIComponent(name), lat, lng);
    });
  }
}
window.enablePickOnMap = enablePickOnMap;

/**
 * Translate and format route maneuvers into natural, grammatically correct Georgian instructions
 */
function formatNavigatorStepInstruction(step, isEn) {
  if (isEn) {
    return step.maneuver && step.maneuver.instruction ? step.maneuver.instruction : 'Continue straight';
  }

  const m = step.maneuver || {};
  const type = m.type || '';
  const modifier = m.modifier || '';
  let rawStreet = step.name || '';
  const rawText = m.instruction || '';

  // Dictionary of known English street names in Tbilisi to natural Georgian with postposition (-ზე / -ში)
  const knownStreets = {
    'rustaveli avenue': 'რუსთაველის გამზირზე',
    'shota rustaveli avenue': 'შოთა რუსთაველის გამზირზე',
    'shota rustaveli ave': 'შოთა რუსთაველის გამზირზე',
    'freedom square': 'თავისუფლების მოედანზე',
    'tavisupleba square': 'თავისუფლების მოედანზე',
    'pushkin street': 'პუშკინის ქუჩაზე',
    'baratashvili street': 'ბარათაშვილის ქუჩაზე',
    'chavchavadze avenue': 'ჭავჭავაძის გამზირზე',
    'ilia chavchavadze avenue': 'ილია ჭავჭავაძის გამზირზე',
    'kostava street': 'კოსტავას ქუჩაზე',
    'merab kostava street': 'მერაბ კოსტავას ქუჩაზე',
    'pekini avenue': 'პეკინის გამზირზე',
    'agmashenebeli avenue': 'აღმაშენებლის გამზირზე',
    'david agmashenebeli ave': 'დავით აღმაშენებლის გამზირზე',
    'vazha-pshavela avenue': 'ვაჟა-ფშაველას გამზირზე',
    'alexander kazbegi ave': 'ალექსანდრე ყაზბეგის გამზირზე',
    'kazbegi avenue': 'ყაზბეგის გამზირზე',
    'melikishvili avenue': 'მელიქიშვილის გამზირზე',
    'gorgasali street': 'გორგასლის ქუჩაზე',
    'kote marjanishvili street': 'კოტე მარჯანიშვილის ქუჩაზე',
    'marjanishvili street': 'მარჯანიშვილის ქუჩაზე',
    'tsereteli avenue': 'წერეთლის გამზირზე',
    'akaki tsereteli ave': 'აკაკი წერეთლის გამზირზე',
    'tamarashvili street': 'თამარაშვილის ქუჩაზე',
    'beliashvili street': 'ბელიაშვილის ქუჩაზე',
    'gudiashvili street': 'გუდიაშვილის ქუჩაზე',
    'tabidze street': 'ტაბიძის ქუჩაზე',
    'abashidze street': 'აბაშიძის ქუჩაზე',
    'paliashvili street': 'ფალიაშვილის ქუჩაზე',
    'mosashvili street': 'მოსაშვილის ქუჩაზე',
    'dry bridge': 'მშრალ ხიდზე',
    'peace bridge': 'მშვიდობის ხიდზე'
  };

  function translateStreetName(name) {
    if (!name) return '';
    const cleanLower = name.toLowerCase().trim();
    if (knownStreets[cleanLower]) return knownStreets[cleanLower];

    // If already Georgian, adapt grammatical endings
    if (/[\u10A0-\u10FF]/.test(name)) {
      let n = name.trim();
      if (n.endsWith('გამზირი')) return n.replace(/გამზირი$/, 'გამზირზე');
      if (n.endsWith('ქუჩა')) return n.replace(/ქუჩა$/, 'ქუჩაზე');
      if (n.endsWith('მოედანი')) return n.replace(/მოედანი$/, 'მოედანზე');
      if (n.endsWith('ხიდი')) return n.replace(/ხიდი$/, 'ხიდზე');
      if (n.endsWith('შესახვევი')) return n.replace(/შესახვევი$/, 'შესახვევში');
      if (n.endsWith('ჩიხი')) return n.replace(/ჩიხი$/, 'ჩიხში');
      if (n.endsWith('სანაპირო')) return n.replace(/სანაპირო$/, 'სანაპიროზე');
      if (n.endsWith('გზატკეცილი')) return n.replace(/გზატკეცილი$/, 'გზატკეცილზე');
      if (n.endsWith('აღმართი')) return n.replace(/აღმართი$/, 'აღმართზე');
      if (n.endsWith('დაღმართი')) return n.replace(/დაღმართი$/, 'დაღმართზე');
      return n + '-ზე';
    }

    // Replace common English road terms
    let s = name;
    s = s.replace(/\bAvenue\b|\bAve\.?\b/gi, 'გამზირზე');
    s = s.replace(/\bStreet\b|\bSt\.?\b/gi, 'ქუჩაზე');
    s = s.replace(/\bSquare\b|\bSq\.?\b/gi, 'მოედანზე');
    s = s.replace(/\bLane\b|\bLn\.?\b/gi, 'შესახვევში');
    s = s.replace(/\bHighway\b|\bHwy\.?\b/gi, 'გზატკეცილზე');
    s = s.replace(/\bBridge\b/gi, 'ხიდზე');
    s = s.replace(/\bEmbankment\b/gi, 'სანაპიროზე');
    s = s.replace(/\bAlley\b/gi, 'ხეივანზე');
    return s.trim();
  }

  const streetFormatted = translateStreetName(rawStreet);

  if (type === 'depart') {
    if (streetFormatted) {
      return `დაიწყეთ მოძრაობა ${streetFormatted}`;
    }
    return 'დაიწყეთ მოძრაობა პირდაპირ';
  }

  if (type === 'arrive') {
    return 'მიხვედით დანიშნულების ადგილზე';
  }

  if (type === 'turn') {
    if (modifier === 'right') {
      return streetFormatted ? `მოუხვიეთ მარჯვნივ ${streetFormatted}` : 'მოუხვიეთ მარჯვნივ';
    }
    if (modifier === 'left') {
      return streetFormatted ? `მოუხვიეთ მარცხნივ ${streetFormatted}` : 'მოუხვიეთ მარცხნივ';
    }
    if (modifier === 'slight right') {
      return streetFormatted ? `ოდნავ მოუხვიეთ მარჯვნივ ${streetFormatted}` : 'ოდნავ მოუხვიეთ მარჯვნივ';
    }
    if (modifier === 'slight left') {
      return streetFormatted ? `ოდნავ მოუხვიეთ მარცხნივ ${streetFormatted}` : 'ოდნავ მოუხვიეთ მარცხნივ';
    }
    if (modifier === 'sharp right') {
      return streetFormatted ? `მკვეთრად მოუხვიეთ მარჯვნივ ${streetFormatted}` : 'მკვეთრად მოუხვიეთ მარჯვნივ';
    }
    if (modifier === 'sharp left') {
      return streetFormatted ? `მკვეთრად მოუხვიეთ მარცხნივ ${streetFormatted}` : 'მკვეთრად მოუხვიეთ მარცხნივ';
    }
    if (modifier === 'uturn') {
      return 'მობრუნდით უკან (U-Turn)';
    }
    return streetFormatted ? `მოუხვიეთ ${streetFormatted}` : 'მოუხვიეთ';
  }

  if (type === 'continue') {
    if (modifier === 'slight right') {
      return streetFormatted ? `განაგრძეთ მოძრაობა ოდნავ მარჯვნივ ${streetFormatted}` : 'განაგრძეთ მოძრაობა ოდნავ მარჯვნივ';
    }
    if (modifier === 'slight left') {
      return streetFormatted ? `განაგრძეთ მოძრაობა ოდნავ მარცხნივ ${streetFormatted}` : 'განაგრძეთ მოძრაობა ოდნავ მარცხნივ';
    }
    return streetFormatted ? `განაგრძეთ მოძრაობა ${streetFormatted}` : 'განაგრძეთ მოძრაობა პირდაპირ';
  }

  if (type === 'roundabout' || type === 'rotary') {
    const exitMatch = rawText.match(/(\d+)(st|nd|rd|th)? exit/i);
    const exitNum = exitMatch ? exitMatch[1] : '';
    if (exitNum) {
      return streetFormatted 
        ? `წრიულ მოძრაობაზე გადით მე-${exitNum} გასასვლელით ${streetFormatted}` 
        : `წრიულ მოძრაობაზე გადით მე-${exitNum} გასასვლელით`;
    }
    return 'შედით წრიულ მოძრაობაზე';
  }

  if (type === 'fork') {
    if (modifier === 'right' || modifier === 'slight right') {
      return streetFormatted ? `განშტოებაზე აიღეთ მარჯვენა მხარე ${streetFormatted}` : 'განშტოებაზე აიღეთ მარჯვენა მხარე';
    }
    return streetFormatted ? `განშტოებაზე აიღეთ მარცხენა მხარე ${streetFormatted}` : 'განშტოებაზე აიღეთ მარცხენა მხარე';
  }

  if (type === 'end of road') {
    if (modifier === 'right') {
      return streetFormatted ? `გზის ბოლოს მოუხვიეთ მარჯვნივ ${streetFormatted}` : 'გზის ბოლოს მოუხვიეთ მარჯვნივ';
    }
    return streetFormatted ? `გზის ბოლოს მოუხვიეთ მარცხნივ ${streetFormatted}` : 'გზის ბოლოს მოუხვიეთ მარცხნივ';
  }

  // Fallback regex parsers for raw English instruction text
  if (/^head\b/i.test(rawText)) {
    const mStreet = rawText.replace(/^head\s+\w+\s+on\s+/i, '');
    const trS = translateStreetName(mStreet);
    return trS ? `დაიწყეთ მოძრაობა ${trS}` : 'დაიწყეთ მოძრაობა პირდაპირ';
  }
  if (/^turn right onto\s+(.+)/i.test(rawText)) {
    const mStreet = rawText.replace(/^turn right onto\s+/i, '');
    return `მოუხვიეთ მარჯვნივ ${translateStreetName(mStreet)}`;
  }
  if (/^turn left onto\s+(.+)/i.test(rawText)) {
    const mStreet = rawText.replace(/^turn left onto\s+/i, '');
    return `მოუხვიეთ მარცხნივ ${translateStreetName(mStreet)}`;
  }
  if (/^turn right\b/i.test(rawText)) return 'მოუხვიეთ მარჯვნივ';
  if (/^turn left\b/i.test(rawText)) return 'მოუხვიეთ მარცხნივ';
  if (/^continue onto\s+(.+)/i.test(rawText)) {
    const mStreet = rawText.replace(/^continue onto\s+/i, '');
    return `განაგრძეთ მოძრაობა ${translateStreetName(mStreet)}`;
  }
  if (/^continue straight/i.test(rawText)) return 'განაგრძეთ მოძრაობა პირდაპირ';
  if (/arrived at your destination/i.test(rawText)) return 'მიხვედით დანიშნულების ადგილზე';

  return streetFormatted ? `განაგრძეთ მოძრაობა ${streetFormatted}` : (m.instruction || 'განაგრძეთ მოძრაობა პირდაპირ');
}
window.formatNavigatorStepInstruction = formatNavigatorStepInstruction;

async function triggerNavigatorRouteCalculation() {
  const origin = window.navState.origin;
  const dest = window.navState.destination;
  if (!origin || !dest) return;

  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  const loadingEl = document.getElementById('drawer-nav-loading');
  const resultEl = document.getElementById('drawer-nav-result-card');

  const oLat = parseFloat(origin.lat);
  const oLng = parseFloat(origin.lng);
  const dLat = parseFloat(dest.lat);
  const dLng = parseFloat(dest.lng);

  if (isNaN(oLat) || isNaN(oLng) || isNaN(dLat) || isNaN(dLng)) {
    console.warn('Invalid origin or destination coordinates', origin, dest);
    return;
  }

  if (loadingEl) loadingEl.style.display = 'flex';
  if (resultEl) resultEl.style.display = 'none';

  // Build waypoints string
  let coords = `${oLng},${oLat}`;
  (window.navState.waypoints || []).forEach(wp => {
    if (wp && !isNaN(parseFloat(wp.lat)) && !isNaN(parseFloat(wp.lng))) {
      coords += `;${parseFloat(wp.lng)},${parseFloat(wp.lat)}`;
    }
  });
  coords += `;${dLng},${dLat}`;

  try {
    let mbToken = (typeof mapboxgl !== 'undefined' && mapboxgl.accessToken) ? mapboxgl.accessToken : '';
    if (!mbToken) {
      mbToken = 'pk.eyJ1IjoiaW5jbHVzaXZlaHViIiwiYSI6ImNtcm8xZXdsZDNlajkzMHNlaTE5eGVkc28ifQ.CEx4DWcpAsggvvRoIQj4xA';
      if (typeof mapboxgl !== 'undefined') mapboxgl.accessToken = mbToken;
    }

    const url = `https://api.mapbox.com/directions/v5/mapbox/walking/${coords}?geometries=geojson&steps=true&overview=full&language=${isEn ? 'en' : 'ge'}&access_token=${mbToken}`;
    const res = await fetch(url);
    const data = await res.json();

    if (!data.routes || data.routes.length === 0) {
      if (loadingEl) loadingEl.style.display = 'none';
      if (typeof showToast === 'function') {
        showToast(isEn ? 'No accessible route found between points' : 'მარშრუტი წერტილებს შორის ვერ მოიძებნა', 'error');
      }
      return;
    }

    const route = data.routes[0];
    const distKm = (route.distance / 1000).toFixed(1);
    
    // Calculate wheelchair time (average 3.5 km/h for wheelchair, 5.5 km/h for electric)
    let speedFactor = 1.0;
    if (window.navState.mode === 'wheelchair') speedFactor = 1.35;
    else if (window.navState.mode === 'electric') speedFactor = 0.85;
    const durMin = Math.max(1, Math.ceil((route.duration / 60) * speedFactor));

    // Update Result card UI
    const timeEl = document.getElementById('nav-stat-time');
    const distEl = document.getElementById('nav-stat-dist');
    if (timeEl) timeEl.textContent = isEn ? `${durMin} min` : `${durMin} წთ`;
    if (distEl) distEl.textContent = isEn ? `${distKm} km (${window.navState.mode === 'wheelchair' ? 'Wheelchair pace' : window.navState.mode === 'electric' ? 'Electric wheelchair' : 'Adapted walking'})` : `${distKm} კმ (${window.navState.mode === 'wheelchair' ? 'ეტლის ტემპი' : window.navState.mode === 'electric' ? 'ელექტრო ეტლი' : 'ფეხით'})`;

    // Render Steps
    const stepsListEl = document.getElementById('drawer-nav-steps-list');
    if (stepsListEl && route.legs) {
      let stepCounter = 1;
      let stepsHtml = '';
      route.legs.forEach(leg => {
        if (leg.steps) {
          leg.steps.forEach(st => {
            const instr = formatNavigatorStepInstruction(st, isEn);
            const stepDist = Math.round(st.distance || 0);
            stepsHtml += `
              <div class="drawer-nav-step-item">
                <div class="drawer-nav-step-num">${stepCounter++}</div>
                <div style="flex: 1;">
                  <div class="drawer-nav-step-text">${instr}</div>
                  <div class="drawer-nav-step-dist">${stepDist} ${isEn ? 'm' : 'მ'}</div>
                </div>
              </div>
            `;
          });
        }
      });
      stepsListEl.innerHTML = stepsHtml;
    }

    if (loadingEl) loadingEl.style.display = 'none';
    if (resultEl) resultEl.style.display = 'block';

    // Draw on Mapbox map safely without breaking UI
    try {
      if (typeof window.drawNavigatorRouteOnMap === 'function') {
        window.drawNavigatorRouteOnMap(route, window.navState.origin, window.navState.destination, window.navState.waypoints);
      }
    } catch (drawErr) {
      console.warn('Map rendering deferred:', drawErr);
    }

    // Record recent search in history
    if (typeof recordNavigatorRecentHistory === 'function') {
      recordNavigatorRecentHistory(window.navState.origin, window.navState.destination, window.navState.waypoints, window.navState.mode);
    }

    if (typeof showToast === 'function') {
      showToast(isEn ? 'Accessible route calculated!' : 'ადაპტირებული მარშრუტი წარმატებით აიგო!', 'success');
    }

  } catch(err) {
    console.error('Navigator route error:', err);
    if (loadingEl) loadingEl.style.display = 'none';
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Failed to calculate route' : 'მარშრუტის გამოთვლა ვერ მოხერხდა', 'error');
    }
  }
}
window.triggerNavigatorRouteCalculation = triggerNavigatorRouteCalculation;

function clearFullNavigatorRoute() {
  const resultEl = document.getElementById('drawer-nav-result-card');
  if (resultEl) resultEl.style.display = 'none';
  if (typeof window.clearNavigatorRouteFromMap === 'function') {
    window.clearNavigatorRouteFromMap();
  }
}
window.clearFullNavigatorRoute = clearFullNavigatorRoute;


/* ==========================================================================
   NAVIGATOR SHARING & SAVED ROUTES (WITH AUTH GUARD)
   ========================================================================== */

/**
 * Open Share Route Modal or trigger native Web Share API
 */
function shareCurrentNavigatorRoute() {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  const orig = window.navState ? window.navState.origin : null;
  const dest = window.navState ? window.navState.destination : null;

  let origName = orig ? orig.name : '';
  let destName = dest ? dest.name : '';
  let origLat = orig ? orig.lat : null;
  let origLng = orig ? orig.lng : null;
  let destLat = dest ? dest.lat : null;
  let destLng = dest ? dest.lng : null;

  // Fallback to input values if navState is slightly out of sync
  const inpOrig = document.getElementById('nav-input-origin');
  const inpDest = document.getElementById('nav-input-destination');
  if (inpOrig && !origName) origName = inpOrig.value.trim();
  if (inpDest && !destName) destName = inpDest.value.trim();

  if (!origName && !destName) {
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Please calculate an accessible route first to share' : 'გთხოვთ ჯერ ააგოთ მარშრუტი გასაზიარებლად', 'info');
    }
    return;
  }

  const mode = (window.navState && window.navState.mode) || 'wheelchair';
  const baseUrl = window.location.origin + window.location.pathname;
  let shareUrl = baseUrl;

  if (origLat && destLat) {
    shareUrl += `?nav=1&orig=${origLat},${origLng},${encodeURIComponent(origName)}&dest=${destLat},${destLng},${encodeURIComponent(destName)}&mode=${mode}`;
  } else {
    shareUrl += `?nav=1&destName=${encodeURIComponent(destName || '')}&mode=${mode}`;
  }
  
  const shareTitle = isEn ? 'Accessible Route on Inclusive Hub' : 'ადაპტირებული მარშრუტი ინკლუზიურ რუკაზე';
  const shareText = isEn 
    ? `Hello! Follow my step-free accessible route to ${destName || 'destination'} on Inclusive Hub Maps:` 
    : `გამარჯობა! შეგიძლიათ თვალი ადევნოთ ჩემს ადაპტირებულ მარშრუტს (${destName || 'დანიშნულების ადგილი'}):`;

  window.currentNavigatorShareUrl = shareUrl;
  openShareRouteModal(shareUrl, shareText);
}
window.shareCurrentNavigatorRoute = shareCurrentNavigatorRoute;

function openShareRouteModal(url, text) {
  const modal = document.getElementById('modal-share-route');
  const waBtn = document.getElementById('btn-share-route-whatsapp');
  const urlInp = document.getElementById('txt-share-route-url-input');

  if (urlInp) {
    urlInp.value = url;
  }
  if (waBtn) {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text + '\n' + url)}`;
    waBtn.href = waUrl;
  }
  if (modal) {
    modal.classList.add('active');
    modal.style.display = 'flex';
  }
}
window.openShareRouteModal = openShareRouteModal;

function closeShareRouteModal() {
  const modal = document.getElementById('modal-share-route');
  if (modal) {
    modal.classList.remove('active');
    modal.style.display = 'none';
  }
}
window.closeShareRouteModal = closeShareRouteModal;

function copyNavigatorRouteUrl() {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  const url = window.currentNavigatorShareUrl || (document.getElementById('txt-share-route-url-input') ? document.getElementById('txt-share-route-url-input').value : window.location.href);

  const onCopySuccess = () => {
    const inlineBtn = document.getElementById('btn-share-copy-inline');
    if (inlineBtn) {
      inlineBtn.textContent = isEn ? '✓ Copied!' : '✓ დაკოპირდა!';
      inlineBtn.style.background = '#16a34a';
      setTimeout(() => {
        inlineBtn.textContent = isEn ? 'Copy' : 'კოპირება';
        inlineBtn.style.background = '#da500b';
      }, 2000);
    }
    const lbl = document.getElementById('txt-share-copy-label');
    if (lbl) {
      lbl.textContent = isEn ? '✓ Link Copied!' : '✓ ბმული დაკოპირდა!';
      setTimeout(() => {
        lbl.textContent = isEn ? 'Copy Direct Map Link' : 'ბმულის კოპირება';
      }, 2000);
    }
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Route link copied to clipboard!' : 'მარშრუტის ბმული დაკოპირდა!', 'success');
    }
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(onCopySuccess).catch(() => {
      // Fallback if clipboard API blocked
      fallbackCopyText(url, onCopySuccess);
    });
  } else {
    fallbackCopyText(url, onCopySuccess);
  }
}
window.copyNavigatorRouteUrl = copyNavigatorRouteUrl;

function fallbackCopyText(text, callback) {
  const inp = document.getElementById('txt-share-route-url-input');
  if (inp) {
    inp.focus();
    inp.select();
    try {
      document.execCommand('copy');
      if (callback) callback();
      return;
    } catch(e) {}
  }
  const temp = document.createElement('textarea');
  temp.value = text;
  document.body.appendChild(temp);
  temp.select();
  try {
    document.execCommand('copy');
    if (callback) callback();
  } catch(e) {}
  document.body.removeChild(temp);
}
window.fallbackCopyText = fallbackCopyText;

/**
 * Toggle Save Route with Strict Auth Guard
 */
function toggleSaveCurrentNavigatorRoute() {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  
  // 1. Auth Guard Check
  let user = (typeof currentUser !== 'undefined' && currentUser && currentUser.id) ? currentUser : null;
  if (!user) {
    try {
      const cached = localStorage.getItem('inclusivehub_user');
      if (cached) user = JSON.parse(cached);
    } catch(e) {}
  }

  if (!user || !user.id) {
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Please sign in to save routes to your profile' : 'მარშრუტის შესანახად გთხოვთ გაიაროთ ავტორიზაცია', 'info');
    }
    if (typeof switchDrawerView === 'function') {
      setTimeout(() => switchDrawerView('auth'), 350);
    }
    return;
  }

  const orig = window.navState.origin;
  const dest = window.navState.destination;
  if (!orig || !dest) return;

  const storageKey = 'inclusivehub_saved_routes_' + user.id;
  let savedRoutes = [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) savedRoutes = JSON.parse(raw);
  } catch(e) {}

  const existsIdx = savedRoutes.findIndex(r => r.origin.name === orig.name && r.destination.name === dest.name);

  if (existsIdx !== -1) {
    // Already saved: unsave it
    savedRoutes.splice(existsIdx, 1);
    localStorage.setItem(storageKey, JSON.stringify(savedRoutes));
    updateNavSaveButtonUI(false);
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Route removed from saved' : 'მარშრუტი წაიშალა შენახულებიდან', 'info');
    }
  } else {
    // Save new route
    const newRoute = {
      id: 'route_' + Date.now(),
      title: `${orig.name} ➔ ${dest.name}`,
      origin: orig,
      destination: dest,
      waypoints: window.navState.waypoints || [],
      mode: window.navState.mode || 'wheelchair',
      savedAt: Date.now()
    };
    savedRoutes.unshift(newRoute);
    localStorage.setItem(storageKey, JSON.stringify(savedRoutes));
    updateNavSaveButtonUI(true);
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Route saved to your profile!' : 'მარშრუტი შენახულია თქვენს კაბინეტში!', 'success');
    }
  }

  renderNavHistoryAndSavedLists();
}
window.toggleSaveCurrentNavigatorRoute = toggleSaveCurrentNavigatorRoute;

function updateNavSaveButtonUI(isSaved) {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  const btn = document.getElementById('btn-nav-save-route');
  const lbl = document.getElementById('lbl-nav-save-route');
  if (!btn) return;

  btn.classList.toggle('saved', isSaved);
  const icon = btn.querySelector('.material-symbols-rounded');
  if (icon) {
    icon.textContent = isSaved ? 'bookmark_added' : 'bookmark_add';
  }
  if (lbl) {
    lbl.textContent = isSaved ? (isEn ? 'Saved' : 'შენახულია') : (isEn ? 'Save' : 'შენახვა');
  }
}

/**
 * Sanitize place names from broken percent-encodings, replacement chars () or control bytes
 */
function sanitizePlaceTitle(str) {
  if (!str) return '';
  let s = String(str);
  // Remove Unicode replacement characters ( / \uFFFD)
  s = s.replace(/\uFFFD/g, '');
  // Remove non-printable control characters
  s = s.replace(/[\x00-\x1F\x7F-\x9F]/g, '');
  // Clean raw percent-encoding leftovers like %9pairs, %9things, %XX, etc.
  s = s.replace(/%[0-9A-Fa-f]{1,2}[a-zA-Z0-9_-]*/g, '');
  // Remove stray %
  s = s.replace(/%+/g, '');
  // Collapse whitespace
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}
window.sanitizePlaceTitle = sanitizePlaceTitle;

/**
 * Save to Recent History
 */
function recordNavigatorRecentHistory(origin, dest, waypoints, mode) {
  try {
    const key = 'inclusivehub_recent_routes';
    let recent = [];
    const raw = localStorage.getItem(key);
    if (raw) recent = JSON.parse(raw);

    const cleanOrigName = sanitizePlaceTitle(origin.name);
    const cleanDestName = sanitizePlaceTitle(dest.name);
    if (!cleanOrigName || !cleanDestName) return;

    const item = {
      title: `${cleanOrigName} ➔ ${cleanDestName}`,
      origin: { ...origin, name: cleanOrigName },
      destination: { ...dest, name: cleanDestName },
      waypoints, mode,
      timestamp: Date.now()
    };

    recent = recent.filter(r => {
      const oName = sanitizePlaceTitle(r.origin ? r.origin.name : '');
      const dName = sanitizePlaceTitle(r.destination ? r.destination.name : '');
      return !(oName === cleanOrigName && dName === cleanDestName);
    });
    recent.unshift(item);
    if (recent.length > 4) recent = recent.slice(0, 4);

    localStorage.setItem(key, JSON.stringify(recent));
    renderNavHistoryAndSavedLists();
  } catch(e) {}
}

/**
 * Render Recent and Saved Lists in Drawer
 */
function renderNavHistoryAndSavedLists() {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  const container = document.getElementById('drawer-nav-history-wrapper');
  if (!container) return;

  let html = '';

  // 1. Saved Routes
  let user = (typeof currentUser !== 'undefined' && currentUser && currentUser.id) ? currentUser : null;
  if (!user) {
    try {
      const cached = localStorage.getItem('inclusivehub_user');
      if (cached) user = JSON.parse(cached);
    } catch(e) {}
  }

  let savedRoutes = [];
  if (user && user.id) {
    try {
      const rawSaved = localStorage.getItem('inclusivehub_saved_routes_' + user.id);
      if (rawSaved) {
        const parsed = JSON.parse(rawSaved);
        let needsSave = false;
        savedRoutes = (parsed || []).filter(r => {
          const t = r.title || '';
          const o = (r.origin && r.origin.name) || '';
          const d = (r.destination && r.destination.name) || '';
          if (t.includes('\uFFFD') || o.includes('\uFFFD') || d.includes('\uFFFD') || t.includes('%9') || o.includes('%9') || d.includes('%9')) {
            needsSave = true;
            return false;
          }
          return true;
        }).map(r => {
          r.title = sanitizePlaceTitle(r.title);
          if (r.origin) r.origin.name = sanitizePlaceTitle(r.origin.name);
          if (r.destination) r.destination.name = sanitizePlaceTitle(r.destination.name);
          return r;
        });
        if (needsSave) {
          localStorage.setItem('inclusivehub_saved_routes_' + user.id, JSON.stringify(savedRoutes));
        }
      }
    } catch(e) {}
  }

  if (savedRoutes.length > 0) {
    html += `
      <div class="drawer-nav-section-title">
        <span class="material-symbols-rounded" style="font-size: 16px; color: #da500b;">bookmark</span>
        <span>${isEn ? 'Saved Routes' : 'შენახული მარშრუტები'}</span>
      </div>
      <div class="drawer-nav-history-list">
        ${savedRoutes.map((r, idx) => `
          <div class="drawer-nav-history-item" onclick="loadNavigatorPresetRoute(${idx}, 'saved')">
            <div class="drawer-nav-history-icon"><span class="material-symbols-rounded" style="font-size: 15px;">route</span></div>
            <div class="drawer-nav-history-text">${r.title}</div>
            <button type="button" class="drawer-nav-history-del" onclick="event.stopPropagation(); deleteNavigatorPresetRoute(${idx}, 'saved')" title="${isEn ? 'Delete' : 'წაშლა'}">&times;</button>
          </div>
        `).join('')}
      </div>
    `;
  }

  // 2. Recent Routes (with automatic corruption purge)
  let recentRoutes = [];
  try {
    const rawRec = localStorage.getItem('inclusivehub_recent_routes');
    if (rawRec) {
      const parsed = JSON.parse(rawRec);
      let needsSave = false;
      recentRoutes = (parsed || []).filter(r => {
        const t = r.title || '';
        const o = (r.origin && r.origin.name) || '';
        const d = (r.destination && r.destination.name) || '';
        if (t.includes('\uFFFD') || o.includes('\uFFFD') || d.includes('\uFFFD') || t.includes('%9') || o.includes('%9') || d.includes('%9')) {
          needsSave = true;
          return false;
        }
        return true;
      }).map(r => {
        r.title = sanitizePlaceTitle(r.title);
        if (r.origin) r.origin.name = sanitizePlaceTitle(r.origin.name);
        if (r.destination) r.destination.name = sanitizePlaceTitle(r.destination.name);
        return r;
      });
      if (needsSave) {
        localStorage.setItem('inclusivehub_recent_routes', JSON.stringify(recentRoutes));
      }
    }
  } catch(e) {}

  if (recentRoutes.length > 0) {
    html += `
      <div class="drawer-nav-section-title" style="margin-top: ${savedRoutes.length > 0 ? '10px' : '0'};">
        <span class="material-symbols-rounded" style="font-size: 16px; color: #737373;">history</span>
        <span>${isEn ? 'Recent Searches' : 'ბოლოს მოძებნილი'}</span>
      </div>
      <div class="drawer-nav-history-list">
        ${recentRoutes.map((r, idx) => `
          <div class="drawer-nav-history-item" onclick="loadNavigatorPresetRoute(${idx}, 'recent')">
            <div class="drawer-nav-history-icon"><span class="material-symbols-rounded" style="font-size: 15px;">history</span></div>
            <div class="drawer-nav-history-text">${r.title}</div>
            <button type="button" class="drawer-nav-history-del" onclick="event.stopPropagation(); deleteNavigatorPresetRoute(${idx}, 'recent')" title="${isEn ? 'Delete' : 'წაშლა'}">&times;</button>
          </div>
        `).join('')}
      </div>
    `;
  }

  container.innerHTML = html;
}
window.renderNavHistoryAndSavedLists = renderNavHistoryAndSavedLists;

function loadNavigatorPresetRoute(idx, type) {
  let list = [];
  if (type === 'saved') {
    let user = (typeof currentUser !== 'undefined' && currentUser && currentUser.id) ? currentUser : null;
    if (!user) {
      try { const c = localStorage.getItem('inclusivehub_user'); if (c) user = JSON.parse(c); } catch(e) {}
    }
    if (user && user.id) {
      try { const raw = localStorage.getItem('inclusivehub_saved_routes_' + user.id); if (raw) list = JSON.parse(raw); } catch(e) {}
    }
  } else {
    try { const raw = localStorage.getItem('inclusivehub_recent_routes'); if (raw) list = JSON.parse(raw); } catch(e) {}
  }

  const item = list[idx];
  if (!item) return;

  window.navState.origin = item.origin;
  window.navState.destination = item.destination;
  window.navState.waypoints = item.waypoints || [];
  window.navState.mode = item.mode || 'wheelchair';

  const inpOrig = document.getElementById('nav-input-origin');
  const inpDest = document.getElementById('nav-input-destination');
  if (inpOrig) inpOrig.value = item.origin.name;
  if (inpDest) inpDest.value = item.destination.name;

  setDrawerNavigatorTravelMode(window.navState.mode);
  renderNavWaypoints();
  triggerNavigatorRouteCalculation();
}
window.loadNavigatorPresetRoute = loadNavigatorPresetRoute;

function deleteNavigatorPresetRoute(idx, type) {
  if (type === 'saved') {
    let user = (typeof currentUser !== 'undefined' && currentUser && currentUser.id) ? currentUser : null;
    if (!user) {
      try { const c = localStorage.getItem('inclusivehub_user'); if (c) user = JSON.parse(c); } catch(e) {}
    }
    if (user && user.id) {
      const key = 'inclusivehub_saved_routes_' + user.id;
      let list = JSON.parse(localStorage.getItem(key) || '[]');
      list.splice(idx, 1);
      localStorage.setItem(key, JSON.stringify(list));
    }
  } else {
    const key = 'inclusivehub_recent_routes';
    let list = JSON.parse(localStorage.getItem(key) || '[]');
    list.splice(idx, 1);
    localStorage.setItem(key, JSON.stringify(list));
  }
  renderNavHistoryAndSavedLists();
}
window.deleteNavigatorPresetRoute = deleteNavigatorPresetRoute;

function safeDecodeUriComponent(str) {
  if (!str) return '';
  let res = str;
  try {
    res = decodeURIComponent(str);
  } catch(e) {
    try {
      res = decodeURI(str);
    } catch(e2) {
      res = str;
    }
  }
  return sanitizePlaceTitle(res);
}
window.safeDecodeUriComponent = safeDecodeUriComponent;

// Parse incoming URL share params on page load
function checkIncomingSharedRouteUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('nav') === '1' && params.get('orig') && params.get('dest')) {
      const origRaw = params.get('orig') || '';
      const destRaw = params.get('dest') || '';

      const origParts = origRaw.split(',');
      const destParts = destRaw.split(',');

      const oLat = parseFloat(origParts[0]);
      const oLng = parseFloat(origParts[1]);
      const oName = safeDecodeUriComponent(origParts.slice(2).join(',') || 'საწყისი (A)');

      const dLat = parseFloat(destParts[0]);
      const dLng = parseFloat(destParts[1]);
      const dName = safeDecodeUriComponent(destParts.slice(2).join(',') || 'დანიშნულება (B)');
      const mode = params.get('mode') || 'wheelchair';

      if (!isNaN(oLat) && !isNaN(oLng) && !isNaN(dLat) && !isNaN(dLng)) {
        window.navState.origin = { name: oName, lat: oLat, lng: oLng };
        window.navState.destination = { name: dName, lat: dLat, lng: dLng };
        window.navState.mode = mode;

        const executeSharedRouteLaunch = () => {
          if (typeof switchDrawerView === 'function') {
            switchDrawerView('navigator');
          }
          const inpOrig = document.getElementById('nav-input-origin');
          const inpDest = document.getElementById('nav-input-destination');
          if (inpOrig) inpOrig.value = window.navState.origin.name;
          if (inpDest) inpDest.value = window.navState.destination.name;

          // If map is loaded, calculate right away; otherwise wait for map to load
          if (typeof map !== 'undefined' && map && map.isStyleLoaded && map.isStyleLoaded()) {
            triggerNavigatorRouteCalculation();
          } else if (typeof map !== 'undefined' && map && map.once) {
            map.once('style.load', () => triggerNavigatorRouteCalculation());
            map.once('load', () => triggerNavigatorRouteCalculation());
            setTimeout(() => triggerNavigatorRouteCalculation(), 1200);
          } else {
            setTimeout(() => triggerNavigatorRouteCalculation(), 800);
          }
        };

        // Delay slightly for initial DOM & scripts to settle
        setTimeout(executeSharedRouteLaunch, 300);
      }
    }
  } catch(e) {
    console.error('checkIncomingSharedRouteUrl error:', e);
  }
}
window.checkIncomingSharedRouteUrl = checkIncomingSharedRouteUrl;

window.addEventListener('DOMContentLoaded', () => {
  renderNavHistoryAndSavedLists();
  checkIncomingSharedRouteUrl();
});
