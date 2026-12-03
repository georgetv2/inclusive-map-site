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

let activeRouteGeneration = 0;
let activeRouteController = null;
function clearActiveRoute() {
  ++activeRouteGeneration;
  activeRouteController?.abort();
  activeRouteController = null;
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
  const generation = activeRouteGeneration;
  const controller = activeRouteController = new AbortController();
  
  const start = [startLatLng[1], startLatLng[0]]; // [lng, lat]
  const dest = [destLatLng[1], destLatLng[0]]; // [lng, lat]

  // Draw the meeting point marker (e.g. home icon with a pulsing circle)
  const homeEl = document.createElement('div');
  homeEl.className = 'meeting-home-marker';
  homeEl.title = currentLanguage === 'ge' ? 'შეხვედრის ადგილი' : 'Meeting Point';
  homeEl.style.cursor = 'pointer';
  homeEl.innerHTML = `<div style="
    background: white; 
    border: 2px solid var(--palette-line,#e7e7e4);
    border-radius: 50%; 
    width: 36px; 
    height: 36px; 
    display: flex; 
    align-items: center; 
    justify-content: center; 
    font-size: 1.25rem; 
    box-shadow: 0 4px 10px rgba(190,70,10, 0.4);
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
        <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 6px; color: #be460a; font-weight: 700; font-size: 0.86rem;">
          <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px;">home_pin</span>
          <span>${isEn ? 'Meeting Point (Start)' : 'შეხვედრის ადგილი'}</span>
        </div>
        <div style="font-size: 0.82rem; font-weight: 700; color: #171717; margin-bottom: 8px; line-height: 1.35;">
          ${meetingAddr}
        </div>
        <div style="display: flex; align-items: center; gap: 8px; background: rgba(218,80,11, 0.06); padding: 6px 8px; border-radius: 10px; border: 1px solid var(--palette-line,#e7e7e4);">
          <img src="${userAv}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover; border: 1.5px solid var(--palette-line,#e7e7e4); background: white;" onerror="this.onerror=null; this.src='/hub_logo.png';" />
          <div style="flex: 1; min-width: 0;">
            <div style="font-size: 0.66rem; color: #737373; font-weight: 600;">${isEn ? 'Requester / PwD:' : 'შშმ პირი:'}</div>
            <div style="font-size: 0.82rem; font-weight: 800; color: #171717; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${requesterName}</div>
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
    const response = await fetch(url, { signal: controller.signal });
    const data = await response.json();
    if (data.routes && data.routes.length > 0) {
      coords = data.routes[0].geometry.coordinates;
    }
  } catch (error) {
    if (controller.signal.aborted || generation !== activeRouteGeneration) return;
    console.error("Mapbox Directions API failed, falling back to straight line:", error);
  }

  if (generation !== activeRouteGeneration || controller.signal.aborted) return;
  activeRouteController = null;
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
      'line-color': '#be460a',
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
