function getMapboxInstance() {
  if (typeof window.map !== 'undefined' && window.map && typeof window.map.getCanvasContainer === 'function') {
    return window.map;
  }
  if (typeof map !== 'undefined' && map && typeof map.getCanvasContainer === 'function') {
    return map;
  }
  return null;
}


// Privacy helpers for unauthorized request cards
function formatVolunteerCardLocation(addressStr, isAuthorized, isGe) {
  if (!addressStr) return isGe ? 'თბილისი' : 'Tbilisi';
  if (isAuthorized) return addressStr;
  const lower = addressStr.toLowerCase();
  if (lower.includes('ბათუმ') || lower.includes('batumi')) return isGe ? 'ბათუმი' : 'Batumi';
  if (lower.includes('ქუთაის') || lower.includes('kutaisi')) return isGe ? 'ქუთაისი' : 'Kutaisi';
  if (lower.includes('რუსთავ') || lower.includes('rustavi')) return isGe ? 'რუსთავი' : 'Rustavi';
  if (lower.includes('თელავ') || lower.includes('telavi')) return isGe ? 'თელავი' : 'Telavi';
  if (lower.includes('გორი') || lower.includes('gori')) return isGe ? 'გორი' : 'Gori';
  if (lower.includes('ზუგდიდ') || lower.includes('zugdidi')) return isGe ? 'ზუგდიდი' : 'Zugdidi';
  if (lower.includes('ფოთ') || lower.includes('poti')) return isGe ? 'ფოთი' : 'Poti';
  return isGe ? 'თბილისი' : 'Tbilisi';
}

function formatVolunteerCardDate(dateTimeStr, isAuthorized, isGe) {
  if (!dateTimeStr) return '';
  if (isAuthorized) return dateTimeStr;

  const geMonths = ['', 'იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'];
  const enMonths = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const isoMatch = dateTimeStr.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const month = parseInt(isoMatch[2], 10);
    const day = parseInt(isoMatch[3], 10);
    return isGe ? `${day} ${geMonths[month] || month}` : `${enMonths[month] || month} ${day}`;
  }

  const slashMatch = dateTimeStr.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (slashMatch) {
    const day = parseInt(slashMatch[1], 10);
    const month = parseInt(slashMatch[2], 10);
    return isGe ? `${day} ${geMonths[month] || month}` : `${enMonths[month] || month} ${day}`;
  }

  return dateTimeStr.split('(')[0].split(' ')[0].trim();
}


function clearVolunteerMarkers() {
  if (Array.isArray(volunteerMarkers)) {
    volunteerMarkers.forEach(m => { try { if (m && typeof m.remove === 'function') m.remove(); } catch(e){} });
  }
  if (typeof volunteerMarkersMap === 'object' && volunteerMarkersMap) {
    Object.values(volunteerMarkersMap).forEach(m => { try { if (m && typeof m.remove === 'function') m.remove(); } catch(e){} });
  }
  volunteerMarkers = [];
  volunteerMarkersMap = {};
  if (typeof activeRouteLine !== 'undefined' && activeRouteLine) {
    clearActiveRoute();
  }
}
window.clearVolunteerMarkers = clearVolunteerMarkers;

// ==========================================
// VOLUNTEER & COMPANION SYSTEM HANDLERS
// ==========================================
let volunteerRequests = [];
let volunteerMarkers = [];
let volunteerMarkersMap = {};
let autocompleteTimeout = null;
let activeRouteLine = null;
let activeMeetingMarker = null;
let activeStartPopup = null;
let activeDestPopup = null;

// Open Request Companion Modal
function updateCompanionRequestModalLanguage(lang) {
  const isEn = lang === 'en';
  
  const title = document.getElementById('txt-request-modal-title');
  if (title) title.innerHTML = isEn ? '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Request a Companion Guide' : '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> მეგზურის მოთხოვნა';

  const desc = document.getElementById('txt-request-modal-desc');
  if (desc) desc.textContent = isEn 
    ? 'Fill out the request form so a volunteer can assist you in reaching and navigating this location.' 
    : 'შეავსეთ განაცხადი, რათა მოხალისე დაგეხმაროთ ამ ადგილზე მისვლასა და ადაპტაციაში.';

  const lblName = document.getElementById('lbl-req-name');
  if (lblName) lblName.textContent = isEn ? 'Your Name' : 'თქვენი სახელი';

  const nameInput = document.getElementById('req-user-name');
  if (nameInput) nameInput.placeholder = isEn ? 'e.g. Alex' : 'მაგ. გიორგი';

  const lblPhone = document.getElementById('lbl-req-phone');
  if (lblPhone) lblPhone.textContent = isEn ? 'Phone Number (for volunteer)' : 'ტელეფონის ნომერი (მოხალისისთვის)';

  const phoneInput = document.getElementById('req-user-phone');
  if (phoneInput) phoneInput.placeholder = isEn ? 'e.g. +995 599 123 456' : 'მაგ. 599 123 456';

  const lblType = document.getElementById('lbl-req-type');
  if (lblType) lblType.textContent = isEn ? 'Type of Assistance' : 'დახმარების ტიპი';

  const typeSelect = document.getElementById('req-assistance-type');
  if (typeSelect && typeSelect.options.length >= 3) {
    typeSelect.options[0].textContent = isEn ? 'Social Companion / Friendly Guide' : 'სოციალური კომპანიონი / მეგობარი';
    typeSelect.options[1].textContent = isEn ? 'Wheelchair Pushing / Mobility Support' : 'ეტლის ტარება / გადაადგილება';
    typeSelect.options[2].textContent = isEn ? 'Orientation / Visual Assistance' : 'ორიენტაცია / მხედველობის დახმარება';
  }

  const lblDate = document.getElementById('lbl-req-date');
  if (lblDate) lblDate.textContent = isEn ? 'Date' : 'თარიღი';

  const lblTime = document.getElementById('lbl-req-time');
  if (lblTime) lblTime.textContent = isEn ? 'Time' : 'დრო';

  const lblMeeting = document.getElementById('lbl-req-meeting');
  if (lblMeeting) lblMeeting.textContent = isEn ? 'Pickup Location (Where to meet you)' : 'საწყისი მისამართი (საიდან წაგიყვანოთ)';

  const meetingInput = document.getElementById('req-meeting-point');
  if (meetingInput) meetingInput.placeholder = isEn ? 'e.g. Near Rustaveli Metro' : 'მაგ. მეტრო რუსთაველთან';

  const currentLocSpan = document.getElementById('lbl-req-current-location');
  if (currentLocSpan) currentLocSpan.textContent = isEn ? 'My Location' : 'ჩემი ლოკაცია';

  const lblComment = document.getElementById('lbl-req-comment');
  if (lblComment) lblComment.textContent = isEn ? 'Additional Note / Comment (Optional)' : 'დამატებითი შენიშვნა / კომენტარი (სურვილისამებრ)';

  const commentInput = document.getElementById('req-comment');
  if (commentInput) commentInput.placeholder = isEn ? 'e.g. I have a guide dog, or need help with stairs...' : 'მაგ. მყავს გიდი ძაღლი, ან მჭირდება დახმარება კიბეზე ჩასვლისას...';

  const btnCancel = document.getElementById('btn-req-cancel');
  if (btnCancel) btnCancel.textContent = isEn ? 'Cancel' : 'გაუქმება';

  const btnSubmit = document.getElementById('btn-req-submit');
  if (btnSubmit) btnSubmit.textContent = isEn ? 'Send Request' : 'გაგზავნა';
}
window.updateCompanionRequestModalLanguage = updateCompanionRequestModalLanguage;

function updateAcceptRequestModalLanguage(lang) {
  const isEn = lang === 'en';
  
  const title = document.getElementById('txt-accept-modal-title');
  if (title) title.innerHTML = isEn ? '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Volunteer Confirmation' : '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> მოხალისის დადასტურება';

  const desc = document.getElementById('txt-accept-modal-desc');
  if (desc) desc.textContent = isEn 
    ? 'Provide your name and phone number to contact the requester.' 
    : 'მიუთითეთ თქვენი სახელი და ნომერი, რათა დაუკავშირდეთ მომხმარებელს.';

  const lblName = document.getElementById('lbl-vol-name');
  if (lblName) lblName.textContent = isEn ? 'Your Name' : 'თქვენი სახელი';

  const nameInput = document.getElementById('vol-name');
  if (nameInput) nameInput.placeholder = isEn ? 'e.g. Alexander' : 'მაგ. ალექსანდრე';

  const lblPhone = document.getElementById('lbl-vol-phone');
  if (lblPhone) lblPhone.textContent = isEn ? 'Contact Phone Number' : 'საკონტაქტო ტელეფონი';

  const phoneInput = document.getElementById('vol-phone');
  if (phoneInput) phoneInput.placeholder = isEn ? 'e.g. +995 599 987 654' : 'მაგ. 599 987 654';

  const lblAgree = document.getElementById('lbl-vol-agree');
  if (lblAgree) lblAgree.textContent = isEn ? 'I have read and agree to the assistance guidelines' : 'გავეცანი დახმარების წესებს და ვეთანხმები';

  const btnCancel = document.getElementById('btn-vol-cancel');
  if (btnCancel) btnCancel.textContent = isEn ? 'Cancel' : 'გაუქმება';

  const btnSubmit = document.getElementById('btn-vol-submit');
  if (btnSubmit) btnSubmit.textContent = isEn ? 'Confirm' : 'დადასტურება';
}
window.updateAcceptRequestModalLanguage = updateAcceptRequestModalLanguage;

function openRequestCompanionModal(placeId) {
  if (!currentUser) {
    openAuthModal();
    showModalError('auth-modal', currentLanguage === 'ge' ? 'მოთხოვნის გასაგზავნად გთხოვთ ჯერ გაიაროთ ავტორიზაცია' : 'Please log in to request a guide');
    return;
  }
  
  const modal = document.getElementById('companion-request-modal');
  modal.classList.add('active');
  clearModalError('companion-request-modal');
  updateCompanionRequestModalLanguage(currentLanguage);

  if (currentUser.role !== 'requester') {
    showModalError('companion-request-modal', currentLanguage === 'ge' ? 'დახმარების მოთხოვნა შეუძლიათ მხოლოდ მომთხოვნებს' : 'Only requesters can request assistance');
    const form = document.getElementById('companion-request-form');
    form.style.opacity = '0.5';
    form.querySelectorAll('input, select, button').forEach(el => el.disabled = true);
    return;
  }
  
  const place = places.find(p => p.id === placeId);
  if (!place) return;
  
  document.getElementById('req-place-id').value = place.id;
  document.getElementById('req-place-title').value = place.titleGE || place.titleEN || '';
  document.getElementById('req-lat').value = place.lat;
  document.getElementById('req-lng').value = place.lng;
  
  document.getElementById('req-user-name').value = currentUser.full_name || '';
  document.getElementById('req-user-phone').value = currentUser.phone || '';
  
  document.getElementById('req-meeting-point').value = '';
  document.getElementById('req-start-lat').value = '';
  document.getElementById('req-start-lng').value = '';
  
  // Set current date & default start/end times (2 hour duration) in Asia/Tbilisi
  const tbilisiStr = new Date().toLocaleString('en-US', { timeZone: 'Asia/Tbilisi' });
  const tbilisiNow = new Date(tbilisiStr);
  const pad = n => String(n).padStart(2, '0');
  const dateStr = `${tbilisiNow.getFullYear()}-${pad(tbilisiNow.getMonth() + 1)}-${pad(tbilisiNow.getDate())}`;
  const startStr = `${pad(tbilisiNow.getHours())}:${pad(tbilisiNow.getMinutes())}`;
  
  const endObj = new Date(tbilisiNow.getTime() + 2 * 60 * 60 * 1000);
  const endStr = `${pad(endObj.getHours())}:${pad(endObj.getMinutes())}`;
  
  document.getElementById('req-date').value = dateStr;
  document.getElementById('req-time').value = startStr;
  if (document.getElementById('req-end-time')) {
    document.getElementById('req-end-time').value = endStr;
  }
  updateCompanionRequestDuration();
}

function updateCompanionRequestDuration() {
  const startTime = document.getElementById('req-time') ? document.getElementById('req-time').value : '';
  const endTime = document.getElementById('req-end-time') ? document.getElementById('req-end-time').value : '';
  const durationValEl = document.getElementById('req-duration-value');
  
  if (!startTime || !endTime || !durationValEl) return;

  const [h1, m1] = startTime.split(':').map(Number);
  const [h2, m2] = endTime.split(':').map(Number);

  let minutes1 = h1 * 60 + m1;
  let minutes2 = h2 * 60 + m2;

  if (minutes2 <= minutes1) {
    minutes2 += 24 * 60;
  }

  const diffHours = (minutes2 - minutes1) / 60;
  const roundedHours = Math.round(diffHours * 10) / 10;

  const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
  durationValEl.textContent = `${roundedHours} ${isGe ? 'საათი' : 'hours'} (${Math.round(roundedHours * 60)} ${isGe ? 'წთ' : 'min'})`;
  window.currentRequestCalculatedHours = roundedHours;
}
window.updateCompanionRequestDuration = updateCompanionRequestDuration;

function closeRequestCompanionModal() {
  const modal = document.getElementById('companion-request-modal');
  modal.classList.remove('active');
  clearModalError('companion-request-modal');
  const form = document.getElementById('companion-request-form');
  form.reset();
  form.style.opacity = '1';
  form.querySelectorAll('input, select, button').forEach(el => el.disabled = false);
  hideAutocompleteDropdown();
}

async function submitCompanionRequest(event) {
  event.preventDefault();
  clearModalError('companion-request-modal');
  
  const submitBtn = document.getElementById('btn-req-submit');
  const originalText = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = currentLanguage === 'ge' ? 'იგზავნება...' : 'Sending...';

  const userName = document.getElementById('req-user-name').value.trim();
  const userPhone = document.getElementById('req-user-phone').value.trim();
  const startTime = document.getElementById('req-time').value;
  const endTime = document.getElementById('req-end-time') ? document.getElementById('req-end-time').value : '';

  const payload = {
    place_id: document.getElementById('req-place-id').value,
    place_title: document.getElementById('req-place-title').value,
    user_name: userName,
    user_phone: userPhone,
    lat: document.getElementById('req-lat').value,
    lng: document.getElementById('req-lng').value,
    meeting_point: document.getElementById('req-meeting-point').value.trim(),
    start_lat: document.getElementById('req-start-lat').value,
    start_lng: document.getElementById('req-start-lng').value,
    assistance_type: document.getElementById('req-assistance-type').value,
    date_time: document.getElementById('req-date').value + ' (' + startTime + ' - ' + endTime + ')',
    start_time: startTime,
    end_time: endTime,
    hours_calculated: window.currentRequestCalculatedHours || 1.0
  };

  try {
    const res = await fetch('/submit_request.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    
    const data = await res.json();
    if (data.success) {
      closeRequestCompanionModal();
      showToast(currentLanguage === 'ge' ? 'მოთხოვნა წარმატებით გაიგზავნა!' : 'Request sent successfully!', 'success');
      if (document.getElementById('cabinet-modal').classList.contains('active')) {
        renderCabinet();
      }
    } else {
      throw new Error(data.error);
    }
  } catch (err) {
    console.error("Companion request failed:", err);
    showModalError('companion-request-modal', err.message || (currentLanguage === 'ge' ? 'გაგზავნა ვერ მოხერხდა' : 'Request failed'));
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalText;
  }
}

async function useCurrentLocationForStart() {
  const meetingInput = document.getElementById('req-meeting-point');
  const latInput = document.getElementById('req-start-lat');
  const lngInput = document.getElementById('req-start-lng');
  
  meetingInput.value = currentLanguage === 'ge' ? 'მისამართის დადგენა...' : 'Resolving address...';
  
  const resolveAddressAndFill = async (lat, lng) => {
    latInput.value = lat;
    lngInput.value = lng;
    const resolvedAddress = await reverseGeocode(lat, lng);
    if (resolvedAddress) {
      meetingInput.value = resolvedAddress;
    } else {
      meetingInput.value = currentLanguage === 'ge' ? 'ჩემი მიმდინარე ლოკაცია' : 'My Current Location';
    }
  };

  if (userLocation) {
    await resolveAddressAndFill(userLocation.lat, userLocation.lng);
  } else if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      async position => {
        userLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        await resolveAddressAndFill(userLocation.lat, userLocation.lng);
      },
      err => {
        console.error("Geolocation failed:", err);
        meetingInput.value = '';
        showModalError('companion-request-modal', currentLanguage === 'ge' ? 'ლოკაცია ვერ მოიძებნა. გთხოვთ ჩაწეროთ მისამართი ხელით.' : 'Location not found. Please enter address manually.');
      }
    );
  } else {
    meetingInput.value = '';
    showModalError('companion-request-modal', currentLanguage === 'ge' ? 'თქვენს ბრაუზერს არ აქვს გეოლოკაციის მხარდაჭერა.' : 'Geolocation is not supported by your browser.');
  }
}

// Floating Apple Segmented Mode Switcher (Places vs Volunteer Mode)
window.switchMapMode = function(mode) {
  const isVol = (mode === 'volunteer');
  toggleVolunteerMode(isVol);
};

window.syncMapModePill = function(isVol) {
  const btnPlaces = document.getElementById('btn-mode-places');
  const btnVol = document.getElementById('btn-mode-volunteer');
  if (btnPlaces) {
    btnPlaces.classList.toggle('active', !isVol);
    btnPlaces.setAttribute('aria-selected', !isVol ? 'true' : 'false');
  }
  if (btnVol) {
    btnVol.classList.toggle('active', !!isVol);
    btnVol.setAttribute('aria-selected', !!isVol ? 'true' : 'false');
  }
};

// Toggle Volunteer Mode
async function toggleVolunteerMode(active) {
  isVolunteerMode = active;
  
  // Update toggle visual state
  const volBtn = document.getElementById('btn-volunteer-toggle');
  const volIcon = document.getElementById('btn-volunteer-toggle-icon');
  if (volBtn) {
    if (active) {
      volBtn.classList.add('active');
      volBtn.style.backgroundColor = '#16a34a';
      volBtn.style.borderColor = '#15803d';
      volBtn.style.color = 'white';
      if (volIcon) volIcon.style.filter = 'none';
    } else {
      volBtn.classList.remove('active');
      volBtn.style.backgroundColor = 'rgba(34, 197, 94, 0.05)';
      volBtn.style.borderColor = 'rgba(34, 197, 94, 0.3)';
      volBtn.style.color = '#166534';
      if (volIcon) volIcon.style.filter = 'grayscale(70%) opacity(0.75)';
    }
  }

  const dockVolBtn = document.getElementById('dock-btn-volunteer');
  if (dockVolBtn) {
    if (active) {
      dockVolBtn.classList.add('active');
    } else {
      dockVolBtn.classList.remove('active');
    }
  }

  const railVolBtn = document.getElementById('rail-btn-volunteer-toggle');
  if (railVolBtn) {
    if (active) {
      railVolBtn.classList.add('active');
    } else {
      railVolBtn.classList.remove('active');
    }
  }

  const railVolCheckbox = document.getElementById('rail-vol-toggle-checkbox');
  if (railVolCheckbox && railVolCheckbox.checked !== active) {
    railVolCheckbox.checked = active;
  }
  const railVolCard = document.getElementById('apple-rail-vol-toggle-card') || document.querySelector('.apple-rail-vol-toggle-card');
  if (railVolCard) {
    if (active) {
      railVolCard.classList.add('is-active');
    } else {
      railVolCard.classList.remove('is-active');
    }
  }
  const railVolStatus = document.getElementById('apple-rail-vol-status-text');
  if (railVolStatus) {
    const isEn = (typeof currentLanguage !== 'undefined' && currentLanguage === 'en');
    railVolStatus.textContent = active 
      ? (isEn ? 'Active' : 'აქტიური')
      : (isEn ? 'Inactive' : 'გამორთული');
  }

  // Sync Floating Apple Segmented Map Mode Switcher
  if (typeof window.syncMapModePill === 'function') {
    window.syncMapModePill(active);
  }

  const drawerVolToggle = document.getElementById('drawer-cabinet-vol-toggle');
  if (drawerVolToggle && drawerVolToggle.checked !== active) {
    drawerVolToggle.checked = active;
  }
  
  const sidebarSubtitle = document.getElementById('txt-sidebar-subtitle');
  
  if (active) {
    if (sidebarSubtitle) {
      sidebarSubtitle.textContent = currentLanguage === 'ge' 
        ? 'აქტიური მოთხოვნები (მოხალისის რეჟიმი)' 
        : 'Active Requests (Volunteer Mode)';
    }

    // Hide standard WebGL layers immediately
    if (typeof map !== 'undefined' && map) {
      if (map.getLayer('clusters')) map.setLayoutProperty('clusters', 'visibility', 'none');
      if (map.getLayer('cluster-count')) map.setLayoutProperty('cluster-count', 'visibility', 'none');
      if (map.getLayer('unclustered-point')) map.setLayoutProperty('unclustered-point', 'visibility', 'none');
    }

    // Instantly clear standard HTML markers & reset map source via renderPlaces
    if (typeof window.renderPlaces === 'function') { window.renderPlaces(); } else if (typeof renderPlaces === 'function') { renderPlaces(); }
    
    // Fetch active requests
    await fetchVolunteerRequests();
    
    // Render request markers & sidebar requests
    renderVolunteerRequests();
  } else {
    if (sidebarSubtitle) {
      sidebarSubtitle.textContent = t[currentLanguage].catalogSubtitle;
    }
    
    clearActiveRoute();
    
    // Clear volunteer request markers
    volunteerMarkers.forEach(m => m.remove());
    volunteerMarkers = [];

    // Show Mapbox standard layers again
    if (typeof map !== 'undefined' && map) {
      if (map.getLayer('clusters')) map.setLayoutProperty('clusters', 'visibility', 'visible');
      if (map.getLayer('cluster-count')) map.setLayoutProperty('cluster-count', 'visibility', 'visible');
      if (map.getLayer('unclustered-point')) map.setLayoutProperty('unclustered-point', 'visibility', 'visible');
    }
    
    // Restore standard markers & list
    if (typeof window.renderPlaces === 'function') { window.renderPlaces(); } else if (typeof renderPlaces === 'function') { renderPlaces(); }
  }
}

// Fetch active volunteer requests from API
async function fetchVolunteerRequests() {
  try {
    const res = await fetch('/get_requests.php?t=' + Date.now());
    volunteerRequests = await res.json();
    window.lastVolunteerRequestsJson = JSON.stringify(volunteerRequests);
  } catch (err) {
    console.error("Failed to fetch requests:", err);
    volunteerRequests = [];
  }
}

// Render volunteer requests list & map markers
function renderVolunteerRequests() {
  // Clear old request markers
  volunteerMarkers.forEach(m => m.remove());
  volunteerMarkers = [];
  volunteerMarkersMap = {};
  
  if (!isVolunteerMode) {
    return;
  }
  
  const listContainer = document.getElementById('places-list');
  if (!listContainer) return;
  
  if (volunteerRequests.length === 0) {
    listContainer.innerHTML = `
      <div style="padding: 24px; text-align: center; color: var(--text-light); font-family: var(--font-firago);">
        ${currentLanguage === 'ge' 
          ? 'დახმარების აქტიური მოთხოვნები არ არის.' 
          : 'No active help requests found.'}
      </div>
    `;
    return;
  }

  const isUserAuthorized = typeof currentUser !== 'undefined' && currentUser && currentUser.role === 'volunteer';

  let myConfirmed = [];
  let myOffered = [];
  let myCompleted = [];
  let otherCompleted = [];
  let lookingForVolunteer = [];

  volunteerRequests.forEach(req => {
    if (isUserAuthorized) {
      if (req.status === 'accepted' && req.volunteer_id === currentUser.id) {
        myConfirmed.push(req);
      } else if (req.status === 'offered' && req.volunteer_id === currentUser.id) {
        myOffered.push(req);
      } else if (req.status === 'completed' && req.volunteer_id === currentUser.id) {
        myCompleted.push(req);
      } else if (req.status === 'completed') {
        otherCompleted.push(req);
      } else {
        lookingForVolunteer.push(req);
      }
    } else {
      // Not logged in or requester: show active requests
      if (req.status === 'pending' || req.status === 'offered' || req.status === 'accepted') {
        lookingForVolunteer.push(req);
      }
    }
  });

  let html = '';

  const requestCoordOccurrences = {};

  function renderGroupCards(groupList, categoryNameGE, categoryNameEN, colorCode, defaultEmoji) {
    if (groupList.length === 0) return '';

    const categoryTitle = currentLanguage === 'ge' ? categoryNameGE : categoryNameEN;
    
    let groupHtml = `
      <div class="volunteer-section-header" style="margin-top: 20px; margin-bottom: 12px; font-family: var(--font-firago); font-weight: 800; font-size: 0.85rem; color: var(--heading); display: flex; align-items: center; gap: 8px; border-bottom: 2px solid var(--border); padding-bottom: 6px; box-sizing: border-box;">
        <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: ${colorCode}; box-shadow: 0 0 8px ${colorCode}80;"></span>
        <span style="letter-spacing: 0.2px;">${categoryTitle}</span>
        <span style="background: var(--border); color: var(--text-light); font-size: 0.72rem; padding: 2px 7px; border-radius: 10px; font-weight: 800; margin-left: auto; font-family: var(--font-firago);">${groupList.length}</span>
      </div>
    `;

    groupList.forEach(req => {
      // Determine lat & lng with fallback to place object
      let reqLat = parseFloat(req.lat);
      let reqLng = parseFloat(req.lng);
      if ((!reqLat || !reqLng) && typeof places !== 'undefined' && Array.isArray(places)) {
        const matchingPlace = places.find(p => String(p.id) === String(req.place_id));
        if (matchingPlace) {
          reqLat = parseFloat(matchingPlace.lat);
          reqLng = parseFloat(matchingPlace.lng);
          req.lat = reqLat;
          req.lng = reqLng;
          if (!req.place_title) {
            req.place_title = matchingPlace.titleGE || matchingPlace.titleEN || '';
          }
        }
      }
      if ((!reqLat || !reqLng) && req.start_lat && req.start_lng) {
        reqLat = parseFloat(req.start_lat);
        reqLng = parseFloat(req.start_lng);
        req.lat = reqLat;
        req.lng = reqLng;
      }

      // Slightly offset if multiple requests are at the exact same location
      let markerLat = reqLat;
      let markerLng = reqLng;
      if (reqLat && reqLng) {
        const coordKey = `${reqLat.toFixed(5)}_${reqLng.toFixed(5)}`;
        if (requestCoordOccurrences[coordKey] === undefined) {
          requestCoordOccurrences[coordKey] = 0;
        } else {
          requestCoordOccurrences[coordKey]++;
          const offsetIdx = requestCoordOccurrences[coordKey];
          const angle = (offsetIdx * 1.57); // 90 deg steps
          const delta = 0.00018; // ~15 meters
          markerLat = reqLat + Math.sin(angle) * delta;
          markerLng = reqLng + (Math.cos(angle) * delta) / Math.cos(markerLat * Math.PI / 180);
        }
      }

      // Create pulsing marker on map
      let markerClass = 'request-marker';
      if (req.status === 'accepted') {
        markerClass = 'request-marker accepted';
      } else if (req.status === 'offered') {
        markerClass = 'request-marker offered';
      } else if (req.status === 'completed') {
        markerClass = 'request-marker completed';
      }

      const el = document.createElement('div');
      el.className = 'request-pulse-container';
      el.innerHTML = `<div class="${markerClass}" title="${req.place_title}">${defaultEmoji}</div>`;
      el.style.width = '32px';
      el.style.height = '32px';
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.justifyContent = 'center';

      // Ensure active/confirmed missions have highest click priority in the DOM stacking order
      const isMyConfirmedMission = (req.status === 'accepted' && typeof currentUser !== 'undefined' && currentUser && req.volunteer_id === currentUser.id);
      const isMyOfferedMission = (req.status === 'offered' && typeof currentUser !== 'undefined' && currentUser && req.volunteer_id === currentUser.id);

      if (isMyConfirmedMission) {
        el.style.zIndex = '1000';
      } else if (isMyOfferedMission) {
        el.style.zIndex = '800';
      } else if (req.status === 'accepted') {
        el.style.zIndex = '600';
      } else if (req.status === 'offered') {
        el.style.zIndex = '400';
      } else if (req.status === 'completed') {
        el.style.zIndex = '100';
      } else {
        el.style.zIndex = '300';
      }

      // Privacy check: only logged in users can view details, open popups, or click markers
      const isUserAuthorized = (typeof currentUser !== 'undefined' && currentUser && currentUser.id);
      const isCompleted = req.status === 'completed';

      if (!isUserAuthorized) {
        el.style.cursor = 'default';
        el.style.pointerEvents = 'none'; // Unclickable on map for unauthorized users
        el.title = currentLanguage === 'ge' ? 'მოთხოვნა (დეტალებისთვის გაიარეთ ავტორიზაცია)' : 'Request (Log in to view details)';
      } else {
        el.style.cursor = isCompleted ? 'default' : 'pointer';
        el.style.pointerEvents = 'auto';
      }

      const targetMapInstance = getMapboxInstance();

      let marker = null;
      if (markerLat && markerLng && targetMapInstance) {
        marker = new mapboxgl.Marker({ element: el })
          .setLngLat([markerLng, markerLat])
          .addTo(targetMapInstance);

        volunteerMarkersMap[req.id] = marker;
        if (marker) volunteerMarkers.push(marker);
      }

      const typeLabel = req.assistance_type === 'wheelchair' 
        ? (currentLanguage === 'ge' ? 'ეტლის ტარება' : 'Wheelchair')
        : req.assistance_type === 'vision'
          ? (currentLanguage === 'ge' ? '<img src="/assets/fci/search.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> ორიენტაცია' : '<img src="/assets/fci/search.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Vision')
          : (currentLanguage === 'ge' ? '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> კომპანიონი' : '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Companion');

      const displayTitle = (req.place_title && req.place_title !== 'null' && req.place_title !== 'undefined')
        ? req.place_title
        : (typeof places !== 'undefined' && Array.isArray(places) && places.find(p => String(p.id) === String(req.place_id))?.titleGE) || (currentLanguage === 'ge' ? 'ობიექტი' : 'Destination');

      if (!isCompleted && isUserAuthorized) {
        const liveUserAvatar = (currentUser && (currentUser.id === req.requester_id || currentUser.username === req.requester_id) && currentUser.avatar) ? currentUser.avatar : (req.user_avatar || '/hub_logo.png');
        const liveVolAvatar = (currentUser && (currentUser.id === req.volunteer_id || currentUser.username === req.volunteer_id) && currentUser.avatar) ? currentUser.avatar : (req.volunteer_avatar || '/hub_logo.png');

        const popupHtml = `
          <div style="font-family: var(--font-firago); padding: 6px; max-width: 250px;">
            <h4 style="margin: 0 0 8px; font-size: 0.95rem; color: var(--secondary); font-weight: 700;"><img src="/assets/fci/radar.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> ${displayTitle}</h4>
            
            <!-- Requester Avatar & Name -->
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; background: rgba(2, 132, 199, 0.05); padding: 6px 8px; border-radius: 10px; border: 1px solid rgba(2, 132, 199, 0.15);">
              <img src="${liveUserAvatar}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover; border: 1.5px solid #0284c7; cursor: pointer; background: white;" onclick="openPublicProfile('${req.requester_id || req.user_name}')" onerror="this.onerror=null; this.src='/hub_logo.png';" />
              <div style="flex: 1; min-width: 0;">
                <div style="font-size: 0.68rem; color: #64748b; font-weight: 600;">${currentLanguage === 'ge' ? 'შშმ პირი / მომხმარებელი:' : 'Requester:'}</div>
                <div style="font-size: 0.82rem; font-weight: 800; color: #0f172a; cursor: pointer; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;" onclick="openPublicProfile('${req.requester_id || req.user_name}')">${req.user_name}</div>
              </div>
            </div>

            ${req.volunteer_name ? `
            <!-- Volunteer Avatar & Name -->
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; background: rgba(34, 197, 94, 0.05); padding: 6px 8px; border-radius: 10px; border: 1px solid rgba(34, 197, 94, 0.15);">
              <img src="${liveVolAvatar}" referrerpolicy="no-referrer" style="width: 28px; height: 28px; border-radius: 50%; object-fit: cover; border: 1.5px solid #22c55e; cursor: pointer; background: white;" onclick="openPublicProfile('${req.volunteer_id || req.volunteer_name}')" onerror="this.onerror=null; this.src='/hub_logo.png';" />
              <div style="flex: 1; min-width: 0;">
                <div style="font-size: 0.68rem; color: #166534; font-weight: 600;">${currentLanguage === 'ge' ? 'მოხალისე:' : 'Volunteer:'}</div>
                <div style="font-size: 0.80rem; font-weight: 800; color: #0f172a; cursor: pointer; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;" onclick="openPublicProfile('${req.volunteer_id || req.volunteer_name}')">${req.volunteer_name}</div>
              </div>
            </div>
            ` : ''}

            <div style="font-size: 0.78rem; margin-bottom: 4px;"><strong>${currentLanguage === 'ge' ? 'დახმარება:' : 'Type:'}</strong> ${typeLabel}</div>
            <div style="font-size: 0.78rem; margin-bottom: 4px;"><strong>${currentLanguage === 'ge' ? 'დრო:' : 'Time:'}</strong> ${req.date_time}</div>
            ${req.hours_calculated ? `
            <div style="font-size: 0.78rem; color: #16a34a; font-weight: 700; margin-bottom: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; vertical-align: middle;">schedule</span> <strong>${currentLanguage === 'ge' ? 'ხანგრძლივობა:' : 'Duration:'}</strong> ${req.hours_calculated} ${currentLanguage === 'ge' ? 'საათი' : 'hours'}</div>
            ` : ''}
            <div style="font-size: 0.78rem; margin-bottom: 8px;"><strong>${currentLanguage === 'ge' ? 'საიდან:' : 'From:'}</strong> ${req.meeting_point || (currentLanguage === 'ge' ? 'მისამართი მითითებული არ არის' : 'Not specified')}</div>
            ${req.user_phone ? `
            <div style="margin-bottom: 8px;">
              <a href="tel:${req.user_phone}" style="display: inline-flex; align-items: center; gap: 5px; color: #16a34a; font-weight: 700; text-decoration: none; font-size: 0.8rem; background: rgba(34, 197, 94, 0.08); padding: 4px 8px; border-radius: 8px;">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px;">call</span>
                <span>${req.user_phone}</span>
              </a>
            </div>
            ` : ''}
            ${req.comment ? `
            <div style="margin-top: 6px; margin-bottom: 8px; background: rgba(2, 132, 199, 0.08); border-left: 3px solid #0284c7; padding: 6px 8px; border-radius: 6px; font-size: 0.75rem; line-height: 1.35; color: #0f172a;">
              <strong style="color: #0284c7; display: block; font-size: 0.70rem; margin-bottom: 2px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">edit_note</span> ${currentLanguage === 'ge' ? 'შენიშვნა / კომენტარი:' : 'Note / Comment:'}</strong>
              ${req.comment}
            </div>
            ` : ''}
            ${req.status === 'accepted'
              ? `<div style="color: #22c55e; font-weight: 700; font-size: 0.85rem; text-align: center; padding: 4px; background: rgba(34,197,94,0.1); border-radius: 8px;"><img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> ${currentLanguage === 'ge' ? 'დადასტურებულია' : 'Confirmed'}</div>`
              : req.status === 'offered'
                ? `<div style="color: #eab308; font-weight: 700; font-size: 0.85rem; text-align: center; padding: 4px; background: rgba(234,179,8,0.1); border-radius: 8px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">schedule</span> ${currentLanguage === 'ge' ? 'ელოდება დასტურს' : 'Waiting for confirmation'}</div>`
                : req.status === 'completed'
                  ? `<div style="color: #6b7280; font-weight: 700; font-size: 0.85rem; text-align: center; padding: 4px; background: rgba(107,114,128,0.1); border-radius: 8px;"><img src="/assets/fci/approval.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> ${currentLanguage === 'ge' ? 'დასრულებულია' : 'Completed'}</div>`
                  : `<button onclick="openAcceptRequestModal('${req.id}')" style="width: 100%; padding: 6px 12px; border-radius: 8px; border: none; background: #22c55e; color: white; font-weight: 700; cursor: pointer; text-align: center; font-size: 0.8rem;">
                      ${currentLanguage === 'ge' ? 'დავეხმარები' : 'I will help'}
                     </button>`
            }
          </div>
        `;

        const popup = new mapboxgl.Popup({ offset: 15, closeOnClick: false, closeButton: true })
          .setHTML(popupHtml);

        if (marker) {
          marker.getPopup = () => popup;
        }

        el.addEventListener('click', (e) => {
          if (e && typeof e.stopPropagation === 'function') {
            e.stopPropagation();
          }
          if (req.status === 'accepted' && req.start_lat && req.start_lng) {
            drawRouteLine([req.start_lat, req.start_lng], [req.lat, req.lng], req);
          } else {
            clearActiveRoute();
          }

          if (typeof activePopup !== 'undefined' && activePopup && activePopup !== popup) {
            activePopup.remove();
          }
          activePopup = popup;
          popup.setLngLat([markerLng, markerLat]).addTo(targetMapInstance);
        });
      } else if (marker) {
        marker.getPopup = () => null;
      }

      // Privacy-protected card fields
      const requesterDisplayName = isUserAuthorized 
        ? req.user_name 
        : (currentLanguage === 'ge' ? 'შშმ პირი' : 'Requester');
      
      const requesterAvatar = isUserAuthorized
        ? ((currentUser && (currentUser.id === req.requester_id || currentUser.username === req.requester_id || currentUser.full_name === req.user_name) && currentUser.avatar) ? currentUser.avatar : (req.user_avatar || '/hub_logo.png'))
        : '/hub_logo.png';

      const requesterClickAction = isUserAuthorized
        ? `onclick="event.stopPropagation(); openPublicProfile('${req.requester_id || req.user_name}')"`
        : `onclick="event.stopPropagation(); openAuthModal();"`;

      // Card HTML structure
      groupHtml += `
        <div class="volunteer-request-card" onclick="focusRequest('${req.id}')" style="border-left: 5px solid ${colorCode}; border-radius: 16px; border-top: 1px solid var(--border); border-right: 1px solid var(--border); border-bottom: 1px solid var(--border);">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px;">
            <h4 style="margin: 0; font-size: 0.95rem; font-weight: 700; color: var(--secondary); font-family: var(--font-firago);">${displayTitle}</h4>
            <span style="font-size: 0.72rem; padding: 2px 6px; border-radius: 20px; background: rgba(34, 197, 94, 0.1); color: #22c55e; font-weight: 700;">
              ${typeLabel}
            </span>
          </div>
          
          <div style="font-size: 0.8rem; color: var(--text-light); margin-bottom: 4px;">
            <strong>${currentLanguage === 'ge' ? 'საიდან:' : 'From:'}</strong> ${isUserAuthorized ? req.meeting_point : formatVolunteerCardLocation(req.meeting_point, false, currentLanguage === 'ge')}
          </div>
          <div style="font-size: 0.8rem; color: var(--text-light); margin-bottom: 4px;">
            <strong>${currentLanguage === 'ge' ? (isUserAuthorized ? 'თარიღი/დრო:' : 'თარიღი:') : (isUserAuthorized ? 'Date/Time:' : 'Date:')}</strong> ${isUserAuthorized ? req.date_time : formatVolunteerCardDate(req.date_time, false, currentLanguage === 'ge')}
          </div>
          ${(isUserAuthorized && req.hours_calculated) ? `
          <div style="font-size: 0.8rem; color: #16a34a; font-weight: 700; margin-bottom: 8px; display: flex; align-items: center; gap: 4px;">
            <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px;">schedule</span>
            <span>${currentLanguage === 'ge' ? 'ხანგრძლივობა:' : 'Duration:'} ${req.hours_calculated} ${currentLanguage === 'ge' ? 'საათი' : 'hours'}</span>
          </div>
          ` : ''}
          ${req.comment ? `
          <div style="margin-top: 6px; margin-bottom: 10px; background: rgba(2, 132, 199, 0.08); border-left: 3px solid #0284c7; padding: 8px 10px; border-radius: 8px; font-size: 0.78rem; line-height: 1.4; color: var(--heading); font-family: var(--font-firago);">
            <strong style="color: var(--primary); display: flex; align-items: center; gap: 4px; font-size: 0.73rem; margin-bottom: 3px;">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">edit_note</span> ${currentLanguage === 'ge' ? 'შშმ პირის დამატებითი შენიშვნა:' : 'Requester Note / Special Instructions:'}
            </strong>
            <span style="color: var(--text); font-weight: 500;">
              ${isUserAuthorized ? req.comment : `<em style="color: #64748b;">🔒 ${currentLanguage === 'ge' ? 'დეტალების სანახავად გაიარეთ ავტორიზაცია' : 'Log in to view details'}</em>`}
            </span>
          </div>
          ` : ''}
          
          <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed var(--border); padding-top: 10px;">
            <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;">
              <img src="${requesterAvatar}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover; border: 1.5px solid #0284c7; cursor: ${isUserAuthorized ? 'pointer' : 'default'}; flex-shrink: 0; background: white;" ${requesterClickAction} onerror="this.onerror=null; this.src='/hub_logo.png';" />
              <div style="display: flex; flex-direction: column; min-width: 0;">
                <span style="font-size: 0.68rem; color: var(--text-light); font-weight: 600;">${currentLanguage === 'ge' ? 'მთხოვნელი:' : 'Requester:'}</span>
                <span style="font-size: 0.82rem; font-weight: 800; color: var(--heading); cursor: ${isUserAuthorized ? 'pointer' : 'default'}; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;" ${requesterClickAction}>${requesterDisplayName}</span>
              </div>
            </div>
            
            ${req.status === 'accepted'
              ? `<span style="color: #22c55e; font-weight: 700; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">check_circle</span> ${currentLanguage === 'ge' ? 'დადასტურებულია' : 'Confirmed'}</span>`
              : req.status === 'offered'
                ? `<span style="color: #eab308; font-weight: 700; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">schedule</span> ${currentLanguage === 'ge' ? 'ელოდება დასტურს' : 'Waiting for confirmation'}</span>`
                : req.status === 'completed'
                  ? `<span style="color: #6b7280; font-weight: 700; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">task_alt</span> ${currentLanguage === 'ge' ? 'დასრულებულია' : 'Completed'}</span>`
                  : `<button onclick="event.stopPropagation(); openAcceptRequestModal('${req.id}')" style="padding: 6px 12px; border-radius: 8px; border: none; background: #22c55e; color: white; font-weight: 700; cursor: pointer; font-size: 0.75rem; display: inline-flex; align-items: center; gap: 4px;">
                      ${isUserAuthorized 
                        ? (currentLanguage === 'ge' ? 'დავეხმარები' : 'I will help') 
                        : `<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px;">lock</span> ${currentLanguage === 'ge' ? 'ავტორიზაცია' : 'Log in'}`}
                     </button>`
            }
          </div>
        </div>
      `;
    });

    return groupHtml;
  }

  // Render all grouped sections
  html += renderGroupCards(myConfirmed, 'ჩემი მისიები (ორმხრივად დადასტურებული)', 'My Missions (Confirmed)', '#22c55e', '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" />');
  html += renderGroupCards(myOffered, 'გაგზავნილი შეთავაზებები (ელოდება დასტურს)', 'Sent Offers (Waiting for confirmation)', '#eab308', '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" />');
  html += renderGroupCards(myCompleted, 'ჩემი შესრულებული მისიები', 'My Completed Missions', '#94a3b8', '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" />');
  html += renderGroupCards(otherCompleted, 'დასრულებული მისიები', 'Closed Missions', '#6b7280', '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" />');
  html += renderGroupCards(lookingForVolunteer, 'ეძებენ მოხალისეს', 'Looking for Volunteer', '#ef4444', '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" />');

  // Check if we rendered any content at all
  if (html.trim() === '') {
    listContainer.innerHTML = `
      <div style="padding: 24px; text-align: center; color: var(--text-light); font-family: var(--font-firago);">
        ${currentLanguage === 'ge' 
          ? 'დახმარების აქტიური მოთხოვნები არ არის.' 
          : 'No active help requests found.'}
      </div>
    `;
  } else {
    listContainer.innerHTML = html;
  }
}

function focusRequest(reqId) {
  const req = volunteerRequests.find(r => r.id === reqId);
  if (!req) return;

  if (window.innerWidth <= 768 && typeof toggleMobileView !== 'undefined') {
    toggleMobileView(true); // force show map
  }

  const targetMap = getMapboxInstance();
  const marker = volunteerMarkersMap[reqId];

  let targetLng = 0;
  let targetLat = 0;

  // 1. Try exact coordinates from the map marker
  if (marker && typeof marker.getLngLat === 'function') {
    const lngLat = marker.getLngLat();
    if (lngLat && lngLat.lng && lngLat.lat) {
      targetLng = lngLat.lng;
      targetLat = lngLat.lat;
    }
  }

  // 2. Fallback to request destination coordinates
  if (!targetLng || !targetLat) {
    if (req.lng && req.lat) {
      targetLng = parseFloat(req.lng);
      targetLat = parseFloat(req.lat);
    }
  }

  // 3. Fallback to matched place from places directory
  if ((!targetLng || !targetLat) && typeof places !== 'undefined' && Array.isArray(places)) {
    const matchingPlace = places.find(p => String(p.id) === String(req.place_id));
    if (matchingPlace) {
      targetLng = parseFloat(matchingPlace.lng);
      targetLat = parseFloat(matchingPlace.lat);
    }
  }

  // 4. Fallback to meeting point start coordinates
  if (!targetLng || !targetLat) {
    if (req.start_lng && req.start_lat) {
      targetLng = parseFloat(req.start_lng);
      targetLat = parseFloat(req.start_lat);
    }
  }

  if (targetMap && targetLng && targetLat && !isNaN(targetLng) && !isNaN(targetLat) && targetLng !== 0 && targetLat !== 0) {
    targetMap.flyTo({
      center: [targetLng, targetLat],
      zoom: 16,
      essential: true
    });

    const isUserAuthorized = (typeof currentUser !== 'undefined' && currentUser && currentUser.id);
    if (isUserAuthorized && marker) {
      setTimeout(() => {
        const popup = (typeof marker.getPopup === 'function') ? marker.getPopup() : null;
        if (popup) {
          if (typeof activePopup !== 'undefined' && activePopup) {
            activePopup.remove();
          }
          activePopup = popup;
          popup.setLngLat([targetLng, targetLat]).addTo(targetMap);
        }
      }, 700);
    }
  }

  // Draw route line only if logged in, status is confirmed/accepted and both start and destination are valid coordinates
  const isUserAuthorized = typeof currentUser !== 'undefined' && currentUser;
  const sLat = parseFloat(req.start_lat);
  const sLng = parseFloat(req.start_lng);
  if (isUserAuthorized && req.status === 'accepted' && sLat > 0 && sLng > 0 && targetLat > 0 && targetLng > 0) {
    drawRouteLine([sLat, sLng], [targetLat, targetLng], req);
  } else {
    clearActiveRoute();
  }
}

// Open Volunteer Accept Modal
function openAcceptRequestModal(requestId) {
  if (!currentUser) {
    openAuthModal();
    showModalError('auth-modal', currentLanguage === 'ge' ? 'მოთხოვნის დასადასტურებლად გთხოვთ ჯერ გაიაროთ ავტორიზაცია' : 'Please log in to accept requests');
    return;
  }

  const modal = document.getElementById('volunteer-accept-modal');
  modal.classList.add('active');
  clearModalError('volunteer-accept-modal');
  updateAcceptRequestModalLanguage(currentLanguage);

  if (currentUser.role !== 'volunteer') {
    showModalError('volunteer-accept-modal', currentLanguage === 'ge' ? 'დახმარების შეთავაზება შეუძლიათ მხოლოდ მოხალისეებს' : 'Only volunteers can accept requests');
    const form = document.getElementById('volunteer-accept-form');
    form.style.opacity = '0.5';
    form.querySelectorAll('input, select, button, checkbox').forEach(el => el.disabled = true);
    return;
  }

  document.getElementById('accept-req-id').value = requestId;
  if (document.getElementById('vol-name')) document.getElementById('vol-name').value = currentUser.full_name || '';
  if (document.getElementById('vol-phone')) document.getElementById('vol-phone').value = currentUser.phone || '';
  
  const req = volunteerRequests.find(r => r.id === requestId);
  const rulesContainer = document.getElementById('volunteer-rules-container');
  const submitBtn = document.getElementById('btn-vol-submit');
  
  submitBtn.disabled = true;
  document.getElementById('vol-agree-rules').checked = false;
  
  if (req && rulesContainer) {
    let rulesHtml = '';
    if (req.assistance_type === 'wheelchair') {
      rulesHtml = currentLanguage === 'ge' ? `
        <strong style="color: #2563eb; display: block; margin-bottom: 6px;">ეტლით მოსარგებლის დახმარების წესები:</strong>
        1. ყოველთვის ჰკითხეთ მომხმარებელს, სანამ მის ეტლს შეეხებით ან გადაადგილებას დაიწყებთ.<br>
        2. მოერიდეთ ეტლის მკვეთრ ან უეცარ მოძრაობას. დაღმართებზე იმოძრავეთ ძალიან ნელა.<br>
        3. საუბრისას ეცადეთ იყოთ თვალის სიმაღლეზე (ჩაიმუხლეთ ან ჩამოჯექით).
      ` : `
        <strong style="color: #2563eb; display: block; margin-bottom: 6px;">Wheelchair Assistance Rules:</strong>
        1. Always ask the user before touching their wheelchair or starting to push.<br>
        2. Avoid sudden or sharp movements. Go very slowly down slopes.<br>
        3. Try to be at eye level when speaking (kneel or sit).
      `;
    } else if (req.assistance_type === 'vision') {
      rulesHtml = currentLanguage === 'ge' ? `
        <strong style="color: #2563eb; display: block; margin-bottom: 6px;"><img src="/assets/fci/search.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> უსინათლო / მცირემხედველის დახმარების წესები:</strong>
        1. შესთავაზეთ თქვენი მკლავი (იდაყვი) საყრდენად, ნუ მოჰკიდებთ ხელს თქვენ თვითონ.<br>
        2. აღწერეთ გარემო და დაბრკოლებები წინასწარ (მაგ. „წინ კიბეა ჩასასვლელი“).<br>
        3. ნუ დატოვებთ მას მარტო წინასწარი გაფრთხილების გარეშე.
      ` : `
        <strong style="color: #2563eb; display: block; margin-bottom: 6px;"><img src="/assets/fci/search.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Visually Impaired Assistance Rules:</strong>
        1. Offer your arm (elbow) for support; do not grab or pull them yourself.<br>
        2. Describe the surroundings and any obstacles in advance.<br>
        3. Do not leave them alone without warning in advance.
      `;
    } else {
      rulesHtml = currentLanguage === 'ge' ? `
        <strong style="color: #2563eb; display: block; margin-bottom: 6px;"><img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> სოციალური მეგზურის წესები:</strong>
        1. იყავით ყურადღებიანი, თავაზიანი და პატივი ეცით მომხმარებლის პირად სივრცეს.<br>
        2. წინასწარ შეთანხმდით მარშრუტსა და შეხვედრის დროსა და ადგილზე.<br>
        3. დახმარება უნდა იყოს მეგობრული და ურთიერთთანამშრომლობაზე დამყარებული.
      ` : `
        <strong style="color: #2563eb; display: block; margin-bottom: 6px;"><img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Social Companion Rules:</strong>
        1. Be attentive, polite, and respect the user's personal space.<br>
        2. Agree on the route and meeting time/place in advance.<br>
        3. Assistance should be friendly and collaborative.
      `;
    }
    rulesContainer.innerHTML = rulesHtml;
  }
}

function closeAcceptRequestModal() {
  const modal = document.getElementById('volunteer-accept-modal');
  modal.classList.remove('active');
  clearModalError('volunteer-accept-modal');
  const form = document.getElementById('volunteer-accept-form');
  form.reset();
  form.style.opacity = '1';
  form.querySelectorAll('input, select, button, checkbox').forEach(el => el.disabled = false);
}

// Submit Volunteer Confirmation
async function submitAcceptRequest(event) {
  event.preventDefault();
  clearModalError('volunteer-accept-modal');
  
  const submitBtn = document.getElementById('btn-vol-submit');
  const originalText = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = currentLanguage === 'ge' ? 'მიმდინარეობს...' : 'Confirming...';

  const payload = {
    request_id: document.getElementById('accept-req-id').value,
    volunteer_name: document.getElementById('vol-name').value.trim(),
    volunteer_phone: document.getElementById('vol-phone').value.trim()
  };

  try {
    const res = await fetch('/accept_request.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    
    const data = await res.json();
    if (data.code === 'training_required') {
      closeAcceptRequestModal();
      window.openVolunteerTraining?.();
      if(typeof showToast==='function')showToast(currentLanguage==='en'?'Complete the basic course before offering help.':'დახმარების შეთავაზებამდე გაიარე საბაზისო კურსი.','info');
      return;
    }
    if (data.success) {
      closeAcceptRequestModal();

      if (typeof activePopup !== 'undefined' && activePopup) {
        activePopup.remove();
        activePopup = null;
      }
      
      if (typeof showToast === 'function') {
        showToast(currentLanguage === 'ge' 
          ? 'შეთავაზება გაიგზავნა! შშმ პირი მიიღებს შეტყობინებას და დაადასტურებს' 
          : 'Help offer sent! Requester will be notified to confirm', 'success');
      }

      const reqId = payload.request_id;

      await fetchVolunteerRequests();
      if (typeof toggleVolunteerMode === 'function') {
        toggleVolunteerMode(true);
      } else {
        renderVolunteerRequests();
      }

      // Re-open updated popup on pin with "💛 ელოდება დასტურს" status
      setTimeout(() => {
        if (typeof volunteerMarkersMap !== 'undefined' && volunteerMarkersMap && volunteerMarkersMap[reqId]) {
          const marker = volunteerMarkersMap[reqId];
          if (typeof marker.getPopup === 'function') {
            const newPopup = marker.getPopup();
            if (newPopup) {
              const targetMapInstance = getMapboxInstance();
              const req = Array.isArray(volunteerRequests) ? volunteerRequests.find(r => r.id === reqId) : null;
              if (req && targetMapInstance) {
                let reqLat = parseFloat(req.lat);
                let reqLng = parseFloat(req.lng);
                newPopup.setLngLat([reqLng, reqLat]).addTo(targetMapInstance);
                activePopup = newPopup;
              }
            }
          }
        }
      }, 100);
    } else {
      throw new Error(data.error);
    }
  } catch (err) {
    console.error("Volunteer assignment failed:", err);
    showModalError('volunteer-accept-modal', err.message || (currentLanguage === 'ge' ? "დადასტურება ვერ მოხერხდა" : "Confirmation failed"));
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalText;
  }
}

// ==========================================
// REVERSE GEOCODING
// ==========================================
async function reverseGeocode(lat, lng) {
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=${currentLanguage}`);
    const data = await response.json();
    if (data && data.address) {
      const addr = data.address;
      const road = addr.road || addr.street || addr.suburb || '';
      const houseNumber = addr.house_number || '';
      if (road) {
        return houseNumber ? `${road} ${houseNumber}` : road;
      }
      return data.display_name.split(',')[0];
    }
  } catch (err) {
    console.error("Reverse geocoding failed:", err);
  }
  return null;
}

// ==========================================
// ADDRESS AUTOCOMPLETE
// ==========================================
function initAddressAutocomplete() {
  const input = document.getElementById('req-meeting-point');
  if (!input) return;
  
  input.addEventListener('input', () => {
    clearTimeout(autocompleteTimeout);
    const val = input.value.trim();
    if (val.length < 3) {
      hideAutocompleteDropdown();
      return;
    }
    autocompleteTimeout = setTimeout(() => fetchAddressSuggestions(val), 300);
  });

  document.addEventListener('click', (e) => {
    if (!input.contains(e.target) && !document.getElementById('autocomplete-results').contains(e.target)) {
      hideAutocompleteDropdown();
    }
  });
}

function hideAutocompleteDropdown() {
  const resultsDiv = document.getElementById('autocomplete-results');
  if (resultsDiv) {
    resultsDiv.style.display = 'none';
    resultsDiv.innerHTML = '';
  }
}

async function fetchAddressSuggestions(query) {
  const resultsDiv = document.getElementById('autocomplete-results');
  if (!resultsDiv) return;

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=ge&q=${encodeURIComponent(query)}&accept-language=${currentLanguage}`;
    const res = await fetch(url);
    const data = await res.json();
    
    if (data && data.length > 0) {
      resultsDiv.innerHTML = data.map(item => {
        const cleanName = item.display_name;
        const safeName = cleanName.replace(/'/g, "\\'");
        return `
          <div class="autocomplete-item" onclick="selectAddressSuggestion('${safeName}', ${item.lat}, ${item.lon})" style="padding: 10px 12px; cursor: pointer; font-size: 0.8rem; border-bottom: 1px solid var(--border); color: var(--text); text-align: left; font-family: var(--font-firago); font-weight: 500; transition: background 0.15s;">
            <img src="/assets/fci/radar.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> ${cleanName}
          </div>
        `;
      }).join('');
      resultsDiv.style.display = 'block';

      document.querySelectorAll('.autocomplete-item').forEach(el => {
        el.addEventListener('mouseenter', () => el.style.backgroundColor = 'var(--border)');
        el.addEventListener('mouseleave', () => el.style.backgroundColor = 'transparent');
      });
    } else {
      hideAutocompleteDropdown();
    }
  } catch (err) {
    console.error("Autocomplete fetch failed:", err);
  }
}

function selectAddressSuggestion(name, lat, lng) {
  const input = document.getElementById('req-meeting-point');
  const startLat = document.getElementById('req-start-lat');
  const startLng = document.getElementById('req-start-lng');
  
  if (input && startLat && startLng) {
    input.value = name;
    startLat.value = lat;
    startLng.value = lng;
  }
  hideAutocompleteDropdown();
}

function clearActiveRoute() {
  if (activeRouteLine) {
    if (map.getLayer('route-line-layer')) map.removeLayer('route-line-layer');
    if (map.getSource('route-line-source')) map.removeSource('route-line-source');
    activeRouteLine = null;
  }
  if (activeMeetingMarker) {
    activeMeetingMarker.remove();
    activeMeetingMarker = null;
  }
  if (activeStartPopup) {
    activeStartPopup.remove();
    activeStartPopup = null;
  }
  if (activeDestPopup) {
    activeDestPopup.remove();
    activeDestPopup = null;
  }
}

// Draw a route line on the map between two coordinates
async function drawRouteLine(startLatLng, destLatLng, req) {
  clearActiveRoute();
  
  const start = [startLatLng[1], startLatLng[0]]; // [lng, lat]
  const dest = [destLatLng[1], destLatLng[0]]; // [lng, lat]

  // Draw the meeting point marker (e.g. home icon with a pulsing circle)
  const homeEl = document.createElement('div');
  homeEl.className = 'meeting-home-marker';
  homeEl.title = currentLanguage === 'ge' ? 'შეხვედრის ადგილი' : 'Meeting Point';
  homeEl.style.cursor = 'pointer';
  homeEl.innerHTML = `<div style="
    background: white; 
    border: 2px solid #2563eb; 
    border-radius: 50%; 
    width: 36px; 
    height: 36px; 
    display: flex; 
    align-items: center; 
    justify-content: center; 
    font-size: 1.25rem; 
    box-shadow: 0 4px 10px rgba(37, 99, 235, 0.4);
    animation: heartpulse 1.5s infinite;
    box-sizing: border-box;
  "><img src="/assets/fci/home.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block; " alt="" /></div>`;

  activeMeetingMarker = new mapboxgl.Marker({ element: homeEl })
    .setLngLat(start)
    .addTo(getMapboxInstance() || map);

  if (req) {
    const isEn = currentLanguage === 'en';
    const requesterName = req.user_name || (isEn ? 'Beneficiary' : 'შშმ პირი');
    const meetingAddr = req.meeting_point || req.pickup_address || (isEn ? 'Meeting Point' : 'შეხვედრის ადგილი');
    const userAv = req.user_avatar || '/hub_logo.png';
    const phoneHtml = req.user_phone ? `
      <div style="margin-top: 6px;">
        <a href="tel:${req.user_phone}" style="display: inline-flex; align-items: center; gap: 5px; color: #16a34a; font-weight: 700; text-decoration: none; font-size: 0.8rem; background: rgba(34, 197, 94, 0.08); padding: 4px 8px; border-radius: 8px;">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px;">call</span>
          <span>${req.user_phone}</span>
        </a>
      </div>
    ` : '';

    const startPopupHtml = `
      <div style="font-family: var(--font-firago); padding: 8px; max-width: 250px;">
        <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 6px; color: #2563eb; font-weight: 700; font-size: 0.86rem;">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px;">home_pin</span>
          <span>${isEn ? 'Meeting Point (Start)' : 'შეხვედრის ადგილი'}</span>
        </div>
        <div style="font-size: 0.82rem; font-weight: 700; color: #0f172a; margin-bottom: 8px; line-height: 1.35;">
          ${meetingAddr}
        </div>
        <div style="display: flex; align-items: center; gap: 8px; background: rgba(2, 132, 199, 0.06); padding: 6px 8px; border-radius: 10px; border: 1px solid rgba(2, 132, 199, 0.15);">
          <img src="${userAv}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover; border: 1.5px solid #0284c7; background: white;" onerror="this.onerror=null; this.src='/hub_logo.png';" />
          <div style="flex: 1; min-width: 0;">
            <div style="font-size: 0.66rem; color: #64748b; font-weight: 600;">${isEn ? 'Requester / PwD:' : 'შშმ პირი:'}</div>
            <div style="font-size: 0.82rem; font-weight: 800; color: #0f172a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${requesterName}</div>
          </div>
        </div>
        ${phoneHtml}
      </div>
    `;
    const startPopup = new mapboxgl.Popup({ offset: 15 }).setHTML(startPopupHtml);
    activeMeetingMarker.setPopup(startPopup);
  }

  let coords = [start, dest];

  try {
    const token = mapboxgl.accessToken || 'pk.eyJ1IjoiaW5jbHVzaXZlaHViIiwiYSI6ImNtcm8xZXdsZDNlajkzMHNlaTE5eGVkc28ifQ.CEx4DWcpAsggvvRoIQj4xA';
    const url = `https://api.mapbox.com/directions/v5/mapbox/walking/${start[0]},${start[1]};${dest[0]},${dest[1]}?geometries=geojson&access_token=${token}`;
    const response = await fetch(url);
    const data = await response.json();
    if (data.routes && data.routes.length > 0) {
      coords = data.routes[0].geometry.coordinates;
    }
  } catch (error) {
    console.error("Mapbox Directions API failed, falling back to straight line:", error);
  }

  map.addSource('route-line-source', {
    type: 'geojson',
    data: {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'LineString',
        coordinates: coords
      }
    }
  });

  map.addLayer({
    id: 'route-line-layer',
    type: 'line',
    source: 'route-line-source',
    layout: {
      'line-join': 'round',
      'line-cap': 'round'
    },
    paint: {
      'line-color': '#2563eb',
      'line-width': 4,
      'line-dasharray': [2, 2]
    }
  });
  activeRouteLine = true;
  
  // Center map bounds to show all coordinates of the walking route
  const bounds = new mapboxgl.LngLatBounds();
  coords.forEach(coord => bounds.extend(coord));
  map.fitBounds(bounds, { padding: 50 });
}

// Automatically fetch and render volunteer requests on page load if volunteer mode active
if (typeof window !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    if (typeof syncMapModePill === 'function') {
      syncMapModePill(!!isVolunteerMode);
    }
    fetchVolunteerRequests().then(() => {
      if (isVolunteerMode && typeof renderVolunteerRequests === 'function') {
        renderVolunteerRequests();
      }
    }).catch(err => console.error("Initial volunteer requests load error:", err));
  });
}
