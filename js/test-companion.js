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
function openRequestCompanionModal(placeId) {
  if (!currentUser) {
    openAuthModal();
    showModalError('auth-modal', currentLanguage === 'ge' ? 'მოთხოვნის გასაგზავნად გთხოვთ ჯერ გაიაროთ ავტორიზაცია' : 'Please log in to request a guide');
    return;
  }
  
  const modal = document.getElementById('companion-request-modal');
  modal.classList.add('active');
  clearModalError('companion-request-modal');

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
  
  // Set current date & time
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().substring(0, 5);
  
  document.getElementById('req-date').value = dateStr;
  document.getElementById('req-time').value = timeStr;
}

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
    date_time: document.getElementById('req-date').value + ' ' + document.getElementById('req-time').value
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
  
  meetingInput.value = currentLanguage === 'ge' ? '⏳ მისამართის დადგენა...' : '⏳ Resolving address...';
  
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

// Toggle Volunteer Mode
async function toggleVolunteerMode(active) {
  isVolunteerMode = active;
  
  // Update toggle visual state
  const volBtn = document.getElementById('btn-volunteer-toggle');
  if (volBtn) {
    if (active) {
      volBtn.classList.add('active');
      volBtn.style.backgroundColor = '#22c55e';
      volBtn.style.borderColor = '#22c55e';
      volBtn.style.color = 'white';
    } else {
      volBtn.classList.remove('active');
      volBtn.style.backgroundColor = 'rgba(34, 197, 94, 0.05)';
      volBtn.style.borderColor = 'rgba(34, 197, 94, 0.3)';
      volBtn.style.color = '#166534';
    }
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
    renderPlaces();
    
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
    renderPlaces();
  }
}

// Fetch active volunteer requests from API
async function fetchVolunteerRequests() {
  try {
    const res = await fetch('/get_requests.php?t=' + Date.now());
    volunteerRequests = await res.json();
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
  
  let html = '';
  
  volunteerRequests.forEach(req => {
    // Create pulsing heart marker on map (green if accepted, yellow if offered, gray if completed)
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
    el.innerHTML = `<div class="${markerClass}" title="${req.place_title}">🤝</div>`;
    el.style.width = '32px';
    el.style.height = '32px';
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';

    const isCompleted = req.status === 'completed';
    el.style.cursor = isCompleted ? 'default' : 'pointer';

    const marker = new mapboxgl.Marker({ element: el })
      .setLngLat([parseFloat(req.lng), parseFloat(req.lat)])
      .addTo(map);

    volunteerMarkersMap[req.id] = marker;

    const typeLabel = req.assistance_type === 'wheelchair' 
      ? (currentLanguage === 'ge' ? '♿ ეტლის ტარება' : '♿ Wheelchair')
      : req.assistance_type === 'vision'
        ? (currentLanguage === 'ge' ? '👁️ ორიენტაცია' : '👁️ Vision')
        : (currentLanguage === 'ge' ? '🤝 კომპანიონი' : '🤝 Companion');

    if (!isCompleted) {
      // Draw route line when volunteer marker is clicked
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const isUserAuthorized = typeof currentUser !== 'undefined' && currentUser;
        if (isUserAuthorized && req.status === 'accepted' && req.start_lat && req.start_lng) {
          drawRouteLine([req.start_lat, req.start_lng], [req.lat, req.lng]);
        } else {
          clearActiveRoute();
        }
      });
      
      const popupHtml = `
        <div style="font-family: var(--font-firago); padding: 4px; max-width: 240px;">
          <h4 style="margin: 0 0 6px; font-size: 0.95rem; color: var(--secondary); font-weight: 700;">${req.place_title}</h4>
          <div style="font-size: 0.8rem; margin-bottom: 4px;"><strong>${currentLanguage === 'ge' ? 'მომხმარებელი:' : 'User:'}</strong> ${req.user_name}</div>
          <div style="font-size: 0.8rem; margin-bottom: 4px;"><strong>${currentLanguage === 'ge' ? 'დახმარება:' : 'Type:'}</strong> ${typeLabel}</div>
          <div style="font-size: 0.8rem; margin-bottom: 4px;"><strong>${currentLanguage === 'ge' ? 'დრო:' : 'Time:'}</strong> ${req.date_time}</div>
          <div style="font-size: 0.8rem; margin-bottom: 8px;"><strong>${currentLanguage === 'ge' ? 'შეხვედრა:' : 'Meeting:'}</strong> ${req.meeting_point}</div>
          ${req.status === 'accepted'
            ? `<div style="color: #22c55e; font-weight: 700; font-size: 0.85rem; text-align: center; padding: 4px; background: rgba(34,197,94,0.1); border-radius: 8px;">🤝 ${currentLanguage === 'ge' ? 'დადასტურებულია' : 'Confirmed'}</div>`
            : req.status === 'offered'
              ? `<div style="color: #eab308; font-weight: 700; font-size: 0.85rem; text-align: center; padding: 4px; background: rgba(234,179,8,0.1); border-radius: 8px;">💛 ${currentLanguage === 'ge' ? 'მოთხოვნა გაგზავნილია' : 'Offer Sent'}</div>`
              : req.status === 'completed'
                ? `<div style="color: #6b7280; font-weight: 700; font-size: 0.85rem; text-align: center; padding: 4px; background: rgba(107,114,128,0.1); border-radius: 8px;">✅ ${currentLanguage === 'ge' ? 'დასრულებულია' : 'Completed'}</div>`
                : `<button onclick="openAcceptRequestModal('${req.id}')" style="width: 100%; padding: 6px 12px; border-radius: 8px; border: none; background: #22c55e; color: white; font-weight: 700; cursor: pointer; text-align: center; font-size: 0.8rem;">
                    ${currentLanguage === 'ge' ? 'დავეხმარები' : 'I will help'}
                   </button>`
          }
        </div>
      `;
      
      const popup = new mapboxgl.Popup({ offset: 15, closeOnClick: true })
        .setHTML(popupHtml);
      marker.setPopup(popup);
    }
    
    volunteerMarkers.push(marker);
    
    // Add to sidebar list
    html += `
      <div class="volunteer-request-card" onclick="focusRequest('${req.id}')">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px;">
          <h4 style="margin: 0; font-size: 0.95rem; font-weight: 700; color: var(--secondary); font-family: var(--font-firago);">${req.place_title}</h4>
          <span style="font-size: 0.72rem; padding: 2px 6px; border-radius: 20px; background: rgba(34, 197, 94, 0.1); color: #22c55e; font-weight: 700;">
            ${typeLabel}
          </span>
        </div>
        
        <div style="font-size: 0.8rem; color: var(--text-light); margin-bottom: 4px;">
          <strong>${currentLanguage === 'ge' ? 'შეხვედრა:' : 'Meeting:'}</strong> ${req.meeting_point}
        </div>
        <div style="font-size: 0.8rem; color: var(--text-light); margin-bottom: 12px;">
          <strong>${currentLanguage === 'ge' ? 'თარიღი/დრო:' : 'Date/Time:'}</strong> ${req.date_time}
        </div>
        
        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed var(--border); padding-top: 10px;">
          <span style="font-size: 0.78rem; color: var(--text-light);">
            🙋‍♂️ ${currentLanguage === 'ge' ? 'მთხოვნელი:' : 'Requester:'} <strong>${req.user_name}</strong>
          </span>
          
          ${req.status === 'accepted'
            ? `<span style="color: #22c55e; font-weight: 700; font-size: 0.8rem;">🤝 ${currentLanguage === 'ge' ? 'დადასტურებულია' : 'Confirmed'}</span>`
            : req.status === 'offered'
              ? `<span style="color: #eab308; font-weight: 700; font-size: 0.8rem;">💛 ${currentLanguage === 'ge' ? 'მოთხოვნა გაგზავნილია' : 'Offer Sent'}</span>`
              : req.status === 'completed'
                ? `<span style="color: #6b7280; font-weight: 700; font-size: 0.8rem;">✅ ${currentLanguage === 'ge' ? 'დასრულებულია' : 'Completed'}</span>`
                : `<button onclick="event.stopPropagation(); openAcceptRequestModal('${req.id}')" style="padding: 6px 12px; border-radius: 8px; border: none; background: #22c55e; color: white; font-weight: 700; cursor: pointer; font-size: 0.75rem;">
                    ${currentLanguage === 'ge' ? 'დავეხმარები' : 'I will help'}
                   </button>`
          }
        </div>
      </div>
    `;
  });
  
  listContainer.innerHTML = html;
}

function focusRequest(reqId) {
  const req = volunteerRequests.find(r => r.id === reqId);
  if (!req) return;
  
  const marker = volunteerMarkersMap[reqId];
  if (marker) {
    map.flyTo({
      center: [req.lng, req.lat],
      zoom: 16,
      essential: true
    });
    setTimeout(() => {
      const popup = marker.getPopup();
      if (popup) {
        if (typeof activePopup !== 'undefined' && activePopup) {
          activePopup.remove();
        }
        activePopup = popup;
        popup.addTo(map);
      }
    }, 1100);
  }
  
  // Draw route line only if logged in, status is confirmed/accepted and start coordinates are set
  const isUserAuthorized = typeof currentUser !== 'undefined' && currentUser;
  if (isUserAuthorized && req.status === 'accepted' && req.start_lat && req.start_lng) {
    drawRouteLine([req.start_lat, req.start_lng], [req.lat, req.lng]);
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
        <strong style="color: #2563eb; display: block; margin-bottom: 6px;">♿ ეტლით მოსარგებლის დახმარების წესები:</strong>
        1. ყოველთვის ჰკითხეთ მომხმარებელს, სანამ მის ეტლს შეეხებით ან გადაადგილებას დაიწყებთ.<br>
        2. მოერიდეთ ეტლის მკვეთრ ან უეცარ მოძრაობას. დაღმართებზე იმოძრავეთ ძალიან ნელა.<br>
        3. საუბრისას ეცადეთ იყოთ თვალის სიმაღლეზე (ჩაიმუხლეთ ან ჩამოჯექით).
      ` : `
        <strong style="color: #2563eb; display: block; margin-bottom: 6px;">♿ Wheelchair Assistance Rules:</strong>
        1. Always ask the user before touching their wheelchair or starting to push.<br>
        2. Avoid sudden or sharp movements. Go very slowly down slopes.<br>
        3. Try to be at eye level when speaking (kneel or sit).
      `;
    } else if (req.assistance_type === 'vision') {
      rulesHtml = currentLanguage === 'ge' ? `
        <strong style="color: #2563eb; display: block; margin-bottom: 6px;">👁️ უსინათლო / მცირემხედველის დახმარების წესები:</strong>
        1. შესთავაზეთ თქვენი მკლავი (იდაყვი) საყრდენად, ნუ მოჰკიდებთ ხელს თქვენ თვითონ.<br>
        2. აღწერეთ გარემო და დაბრკოლებები წინასწარ (მაგ. „წინ კიბეა ჩასასვლელი“).<br>
        3. ნუ დატოვებთ მას მარტო წინასწარი გაფრთხილების გარეშე.
      ` : `
        <strong style="color: #2563eb; display: block; margin-bottom: 6px;">👁️ Visually Impaired Assistance Rules:</strong>
        1. Offer your arm (elbow) for support; do not grab or pull them yourself.<br>
        2. Describe the surroundings and any obstacles in advance.<br>
        3. Do not leave them alone without warning in advance.
      `;
    } else {
      rulesHtml = currentLanguage === 'ge' ? `
        <strong style="color: #2563eb; display: block; margin-bottom: 6px;">🤝 სოციალური მეგზურის წესები:</strong>
        1. იყავით ყურადღებიანი, თავაზიანი და პატივი ეცით მომხმარებლის პირად სივრცეს.<br>
        2. წინასწარ შეთანხმდით მარშრუტსა და შეხვედრის დროსა და ადგილზე.<br>
        3. დახმარება უნდა იყოს მეგობრული და ურთიერთთანამშრომლობაზე დამყარებული.
      ` : `
        <strong style="color: #2563eb; display: block; margin-bottom: 6px;">🤝 Social Companion Rules:</strong>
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
    if (data.success) {
      closeAcceptRequestModal();
      
      // Refresh list
      if (isVolunteerMode) {
        await fetchVolunteerRequests();
        renderVolunteerRequests();
      }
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
            📍 ${cleanName}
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
async function drawRouteLine(startLatLng, destLatLng) {
  clearActiveRoute();
  
  const start = [startLatLng[1], startLatLng[0]]; // [lng, lat]
  const dest = [destLatLng[1], destLatLng[0]]; // [lng, lat]

  // Draw the meeting point marker (e.g. 🏠 with a pulsing circle)
  const homeEl = document.createElement('div');
  homeEl.className = 'meeting-home-marker';
  homeEl.title = currentLanguage === 'ge' ? 'საწყისი მარშრუტი' : 'Starting Route';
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
  ">🏠</div>`;

  activeMeetingMarker = new mapboxgl.Marker({ element: homeEl })
    .setLngLat(start)
    .addTo(map);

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

  // Add Starting Route popup (hint)
  activeStartPopup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: [0, -22] })
    .setLngLat(start)
    .setHTML(`<div style="font-family: var(--font-firago); font-size: 0.72rem; font-weight: 700; color: #1e3a8a; padding: 2px 4px;">${currentLanguage === 'ge' ? 'საწყისი მარშრუტი' : 'Starting Route'}</div>`)
    .addTo(map);

  // Add Destination popup (hint)
  activeDestPopup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: [0, -42] })
    .setLngLat(dest)
    .setHTML(`<div style="font-family: var(--font-firago); font-size: 0.72rem; font-weight: 700; color: #166534; padding: 2px 4px;">${currentLanguage === 'ge' ? 'დანიშნულების ადგილი' : 'Destination'}</div>`)
    .addTo(map);
  
  // Center map bounds to show all coordinates of the walking route
  const bounds = new mapboxgl.LngLatBounds();
  coords.forEach(coord => bounds.extend(coord));
  map.fitBounds(bounds, { padding: 50 });
}
