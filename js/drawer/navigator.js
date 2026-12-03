/* ==========================================================================
   SMART WHEELCHAIR NAVIGATOR ENGINE
   ========================================================================== */
let navigatorGpsRevision = 0;
window.navState = {
  mode: 'wheelchair', // Manual and electric wheelchairs share one mode; alternative: 'walking'.
  transport: 'direct',
  terrainPreference: 'shortest',
  slopeLimit: 6,
  origin: null,       // { name, lat, lng }
  destination: null,  // { name, lat, lng }
  waypoints: [],      // Array of { name, lat, lng }
  activeField: null,
  isCalculating: false
};

function handleNavigatorViewOpen(extraData) {
  syncNavigatorTransport();
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  
  if (extraData) {
    if (window.innerWidth <= 768) {
      document.getElementById('drawer-view-saved')?.classList.remove('mobile-dock-window-open');
      document.getElementById('drawer-view-companion')?.classList.remove('mobile-dock-window-open');
      document.getElementById('drawer-view-navigator')?.classList.add('mobile-dock-window-open', 'active');
    }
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
    useCurrentGpsAsOrigin(!!window.navState.destination);
  } else if (window.navState.destination) {
    triggerNavigatorRouteCalculation();
  }
}
window.handleNavigatorViewOpen = handleNavigatorViewOpen;

function setDrawerNavigatorTravelMode(mode) {
  mode = mode === 'walking' ? 'walking' : 'wheelchair';
  window.navState.mode = mode;
  if (mode !== 'walking' && window.navState.transport === 'mixed') window.navState.transport = 'bus';
  syncNavigatorTransport();
  document.querySelectorAll('.drawer-nav-mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-mode') === mode || btn.id === ('nav-mode-btn-' + mode));
  });
  if (window.navState.origin && window.navState.destination) {
    triggerNavigatorRouteCalculation();
  }
}
window.setDrawerNavigatorTravelMode = setDrawerNavigatorTravelMode;

function useCurrentGpsAsOrigin(autoCalculate = false) {
  const revision = ++navigatorGpsRevision;
  const previousOrigin = window.navState.origin;
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  const inp = document.getElementById('nav-input-origin');
  if (inp) inp.value = isEn ? 'Locating GPS...' : 'GPS მდებარეობის დადგენა...';
  const unavailable = () => {
    if (revision !== navigatorGpsRevision || window.navState.origin !== previousOrigin) return;
    if (inp) inp.value = previousOrigin ? previousOrigin.name : '';
    if (typeof showToast === 'function') showToast(isEn
      ? 'Location is unavailable. Choose a starting point.'
      : 'მდებარეობა მიუწვდომელია. აირჩიეთ საწყისი წერტილი.', 'info');
    if (!previousOrigin && inp) inp.focus();
  };

  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (revision !== navigatorGpsRevision || window.navState.origin !== previousOrigin) return;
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
      unavailable,
      { enableHighAccuracy: true, timeout: 8000 }
    );
  } else unavailable();
}
window.useCurrentGpsAsOrigin = useCurrentGpsAsOrigin;

function clearNavStop(stopType) {
  const inp = document.getElementById('nav-input-' + stopType);
  if (inp) inp.value = '';
  if (stopType === 'origin') { navigatorGpsRevision++; window.navState.origin = null; }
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
  if (window.navState.transport !== 'direct') triggerNavigatorRouteCalculation();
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
    const val = transitEscape(wp ? wp.name : '');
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

    const results = [];
    const add = (title, address, lat, lng, icon) => {
      if (!title || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return;
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'drawer-nav-autocomplete-item';
      const artwork = document.createElement('span');
      artwork.className = 'drawer-nav-autocomplete-icon material-symbols-rounded';
      artwork.setAttribute('aria-hidden', 'true');
      artwork.textContent = icon;
      const details = document.createElement('span');
      details.style.minWidth = '0';
      const name = document.createElement('span');
      name.className = 'drawer-nav-autocomplete-title';
      name.textContent = title;
      const location = document.createElement('span');
      location.className = 'drawer-nav-autocomplete-subtitle';
      location.textContent = address || '';
      details.append(name, location);
      item.append(artwork, details);
      item.addEventListener('click', () => selectNavAutocompleteItem(encodeURIComponent(title), Number(lat), Number(lng)));
      results.push(item);
    };
    for (const p of placeMatches) {
      const title = isEn ? (p.titleEN || p.titleGE) : (p.titleGE || p.titleEN);
      const address = isEn ? (p.addressEN || p.addressGE) : (p.addressGE || p.addressEN);
      add(title, address, p.lat, p.lng, 'storefront');
    }
    try {
      const mbToken = typeof mapboxgl !== 'undefined' && mapboxgl.accessToken;
      if (mbToken) {
        const geoUrl = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?country=GE&language=${isEn ? 'en' : 'ka'}&limit=4&access_token=${mbToken}`;
        const res = await fetch(geoUrl);
        const geoData = await res.json();
        for (const f of geoData.features || []) {
          const [lng, lat] = f.center || [];
          add(f.text || f.place_name, f.place_name, lat, lng, 'location_on');
        }
      }
    } catch (_) {}
    listEl.replaceChildren(...results);
    listEl.style.display = results.length ? 'block' : 'none';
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
    if (/crosswalk|crossing/i.test(rawText + ' ' + (step.name || ''))) return 'განაგრძეთ მოძრაობა ქვეითთა გადასასვლელზე';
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
  if (/^continue on the crosswalk/i.test(rawText)) return 'განაგრძეთ მოძრაობა ქვეითთა გადასასვლელზე';
  if (/^continue(?: straight)?[.!]?$/i.test(rawText)) return 'განაგრძეთ მოძრაობა პირდაპირ';
  if (/^continue straight/i.test(rawText)) return 'განაგრძეთ მოძრაობა პირდაპირ';
  if (/arrived at your destination/i.test(rawText)) return 'მიხვედით დანიშნულების ადგილზე';

  return streetFormatted ? `განაგრძეთ მოძრაობა ${streetFormatted}` : (/[ა-ჰ]/.test(rawText) ? rawText : 'განაგრძეთ მოძრაობა პირდაპირ');
}
window.formatNavigatorStepInstruction = formatNavigatorStepInstruction;

let navigatorRouteRevision = 0;
let navigatorRouteController = null, navigatorRouteTimer = null, navigatorRoutePendingResolve = null;
function cancelNavigatorRouteCalculation() {
  clearTimeout(navigatorRouteTimer);navigatorRouteTimer=null;
  navigatorRoutePendingResolve?.();navigatorRoutePendingResolve=null;
  navigatorRouteController?.abort();navigatorRouteController=null;
  navigatorTransitSelection++;
  const loading=document.getElementById('drawer-nav-loading');if(loading)loading.style.display='none';
}
function triggerNavigatorRouteCalculation() {
  const revision=++navigatorRouteRevision;
  cancelNavigatorRouteCalculation();
  const controller=new AbortController();navigatorRouteController=controller;
  return new Promise(resolve=>{
    navigatorRoutePendingResolve=resolve;
    navigatorRouteTimer=setTimeout(()=>{
      navigatorRouteTimer=null;navigatorRoutePendingResolve=null;
      calculateNavigatorRoute(revision,controller.signal).then(resolve,error=>{
        if(!controller.signal.aborted)console.error('Navigator calculation failed:',error);
        resolve();
      });
    },300);
  });
}
let navigatorTransitPlans = [];
let navigatorTransitSelection = 0;
let navigatorTerrainModule=null,navigatorTerrainConfig=null;
let navigatorDirectTerrainChoices=null;
function loadNavigatorTerrain() {
  if(!navigatorTerrainModule)navigatorTerrainModule=import('/js/map/route-terrain.js?v=20261020-cancel').catch(error=>{navigatorTerrainModule=null;throw error;});
  return navigatorTerrainModule;
}
function syncNavigatorTerrain() {
  document.querySelectorAll('[data-terrain-preference]').forEach(button=>{
    button.setAttribute('aria-pressed',String(button.dataset.terrainPreference===window.navState.terrainPreference));
    let detail=button.querySelector('[data-terrain-choice-detail]');
    if(!detail){detail=document.createElement('small');detail.dataset.terrainChoiceDetail='1';detail.style.cssText='display:block;font-size:11px;font-weight:400;';button.append(detail);}
    const choice=window.navState.transport==='direct'?navigatorDirectTerrainChoices?.[button.dataset.terrainPreference]:null;
    detail.textContent=choice?(choice.distance/1000).toFixed(2)+' '+(document.documentElement.lang==='en'?'km':'კმ')+(choice.terrain?.available?' · ↑ '+Math.round(choice.terrain.ascent)+' '+(document.documentElement.lang==='en'?'m':'მ'):''):'';
  });
  const limit=document.getElementById('nav-terrain-limit');if(limit)limit.value=String(window.navState.slopeLimit);
}
function terrainStatus(text) {const el=document.getElementById('nav-terrain-status');if(el)el.textContent=text;}
function showNavigatorTerrain(analysis,message='') {
  const revision=navigatorRouteRevision;
  const en=typeof currentLanguage!=='undefined'&&currentLanguage==='en';
  syncNavigatorTerrain();terrainStatus(message||(en?'Estimated terrain. Yellow: from 3%; red: at or above your selected limit.':'რელიეფის სავარაუდო შეფასება. ყვითელი: 3%-დან; წითელი: არჩეული ზღვარი ან მეტი.'));
  loadNavigatorTerrain().then(tools=>{
    if(revision!==navigatorRouteRevision)return;
    const summary=document.getElementById('nav-terrain-summary');if(summary)summary.innerHTML=tools.summaryHtml(analysis,en);
  }).catch(()=>{});
  const badge=document.getElementById('nav-badge-slope-txt');if(badge)badge.textContent=analysis?.available?(en?'Estimated max. slope: ≈ ':'სავარაუდო მაქს. დახრილობა: ≈ ')+Math.max(analysis.maxUp,analysis.maxDown).toFixed(1)+'%':(en?'Slope: unavailable':'დახრილობა: მონაცემი მიუწვდომელია');
}
function setNavigatorTerrainPreference(preference) {
  if(!['shortest','gentle'].includes(preference))return;
  window.navState.terrainPreference=preference;syncNavigatorTerrain();
  if(window.imvSensoryQuietEnabled?.()){triggerNavigatorRouteCalculation();return;}
  if(window.navState.transport==='direct'&&navigatorDirectTerrainChoices) {
    if(preference==='gentle'&&navigatorDirectTerrainChoices.needsRefinement){triggerNavigatorRouteCalculation();return;}
    const selection=navigatorDirectTerrainChoices[preference]||navigatorDirectTerrainChoices.shortest;
    if(selection){showNavigatorTerrain(selection.terrain,preference==='gentle'&&!navigatorDirectTerrainChoices.gentle?navigatorDirectTerrainChoices.message:'');renderNavigatorDirectRoute(selection,navigatorRouteRevision,document.documentElement.lang==='en');}
  } else if(window.navState.transport!=='direct'&&navigatorTransitPlans.length) selectNavigatorTransitPlan(preferredTransitTerrainPlan());
  else triggerNavigatorRouteCalculation();
}
window.setNavigatorTerrainPreference=setNavigatorTerrainPreference;
function setNavigatorSlopeLimit(limit) {
  if(![3,6,10,15].includes(limit))return;
  window.navState.slopeLimit=limit;syncNavigatorTerrain();triggerNavigatorRouteCalculation();
}
window.setNavigatorSlopeLimit=setNavigatorSlopeLimit;
function preferredTransitTerrainPlan() {
  let selected=0;
  if(window.imvSensoryQuietEnabled?.()&&window.imvSensoryRouteScore){
    const scored=navigatorTransitPlans.map((plan,index)=>{let sum=0,length=0,missing=false;for(const leg of plan.legs.filter(l=>l.mode==='WALK')){const result=window.imvSensoryRouteScore({geometry:{coordinates:decodeTransitPolyline(leg.legPolyline?.encodedValue||'')}});if(!result){missing=true;break;}const d=Number(leg.distance||1);sum+=result.score*d;length+=d;}return {index,score:missing||!length||window.navState.terrainPreference==='gentle'&&(!plan.terrain||plan.terrain.coverage<.95||plan.terrain.steepDistance>0)?Infinity:sum/length};}).sort((a,b)=>a.score-b.score);
    if(Number.isFinite(scored[0]?.score))return scored[0].index;
  }
  const score=plan=>window.navState.terrainPreference==='gentle'?(plan.terrain?.coverage>=.95?(plan.terrain.steepDistance*100+plan.terrain.ascent*5+plan.walkDistance):Infinity):Number(plan.walkDistance||0);
  navigatorTransitPlans.forEach((plan,i)=>{if(score(plan)<score(navigatorTransitPlans[selected]))selected=i;});return selected;
}
async function prepareNavigatorDirectTerrain(routes,revision,signal) {
  const en=document.documentElement.lang==='en',tools=await loadNavigatorTerrain();
  if(signal.aborted||revision!==navigatorRouteRevision)return null;
  terrainStatus(en?'Calculating elevation and comparing routes…':'ითვლება სიმაღლე და შედარდება გზები…');
  let shortest=[...routes].sort((a,b)=>a.distance-b.distance)[0],gentle=null,message='';
  try {
    if(!navigatorTerrainConfig)navigatorTerrainConfig=fetch('/terrain-route.php',{cache:'no-store'}).then(response=>response.json());
    const config=await navigatorTerrainConfig;
    if(signal.aborted||revision!==navigatorRouteRevision)return null;
    if(config.configured) {
      const points=[window.navState.origin,...window.navState.waypoints.filter(Boolean),window.navState.destination].map(point=>[Number(point.lng),Number(point.lat)]);
      const response=await fetch('/terrain-route.php',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({coordinates:points,mobility:window.navState.mode,limit:window.navState.slopeLimit})});
      const data=await response.json();
      if(!response.ok||!data.success)throw Error(data.error||'provider_unavailable');
      if(data.shortest)shortest=tools.normalizeOrs(data.shortest);
      if(data.gentle)gentle=tools.normalizeOrs(data.gentle);
      else message=en?'No route meeting the requested slope setting was found. The shorter route is shown.':'არჩეული დახრილობის პარამეტრით გზა ვერ მოიძებნა. ნაჩვენებია მოკლე ვარიანტი.';
    } else message=en?'Slope-aware alternative routing is temporarily unavailable. The shorter route is shown.':'დახრილობაზე დაფუძნებული ალტერნატიული ძიება დროებით მიუწვდომელია. ნაჩვენებია მოკლე გზა.';
  } catch(error) {
    message=en?'Alternative routing is unavailable right now. The shorter route is shown; terrain analysis remains an estimate.':'ალტერნატიული ძიება ამჟამად მიუწვდომელია. ნაჩვენებია მოკლე გზა; რელიეფის ანალიზი სავარაუდოა.';
  }
  if(revision!==navigatorRouteRevision)return null;
  const token=typeof mapboxgl!=='undefined'?mapboxgl.accessToken:'';
  shortest.terrain=await tools.analyzeLine(shortest.geometry.coordinates,token,window.navState.slopeLimit,signal);shortest.terrainFeatures=shortest.terrain.features;
  if(gentle){gentle.terrain=await tools.analyzeLine(gentle.geometry.coordinates,token,window.navState.slopeLimit,signal);gentle.terrainFeatures=gentle.terrain.features;}
  if(revision!==navigatorRouteRevision)return null;
  const meetsLimit=route=>route?.terrain?.coverage>=.95&&Math.max(route.terrain.maxUp,route.terrain.maxDown)<=window.navState.slopeLimit;
  if(gentle&&meetsLimit(shortest)&&(!meetsLimit(gentle)||(Math.max(shortest.terrain.maxUp,shortest.terrain.maxDown)<=Math.max(gentle.terrain.maxUp,gentle.terrain.maxDown)&&shortest.terrain.ascent<=gentle.terrain.ascent)))gentle=shortest;
  const needsRefinement=!!gentle&&!meetsLimit(gentle)&&window.navState.terrainPreference!=='gentle';
  if(gentle&&!meetsLimit(gentle)&&window.navState.terrainPreference==='gentle') {
    const points=[window.navState.origin,...window.navState.waypoints.filter(Boolean),window.navState.destination].map(point=>[Number(point.lng),Number(point.lat)]),avoid=[];
    let candidate=gentle;
    for(let attempt=0;attempt<2&&!meetsLimit(candidate);attempt++) {
      if(revision!==navigatorRouteRevision)return null;
      terrainStatus(en?'Checking a detour around estimated steep sections…':'მოწმდება ციცაბო მონაკვეთების შემოვლითი გზა…');
      const steep=candidate.terrain.features.filter(feature=>feature.properties.level==='steep').sort((a,b)=>Math.abs(b.properties.grade)-Math.abs(a.properties.grade));
      for(const feature of steep) {
        if(avoid.length>=12)break;
        const coordinate=feature.geometry.coordinates[Math.floor(feature.geometry.coordinates.length/2)];
        if(points.every(point=>tools.distance(point,coordinate)>35)&&avoid.every(point=>tools.distance(point,coordinate)>36))avoid.push(coordinate);
      }
      if(!avoid.length)break;
      try {
        const response=await fetch('/terrain-route.php',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({coordinates:points,mobility:window.navState.mode,limit:window.navState.slopeLimit,avoid})});
        const data=await response.json();if(!response.ok||!data.gentle)break;
        candidate=tools.normalizeOrs(data.gentle);candidate.terrain=await tools.analyzeLine(candidate.geometry.coordinates,token,window.navState.slopeLimit,signal);candidate.terrainFeatures=candidate.terrain.features;
      } catch(error) {break;}
    }
    gentle=meetsLimit(candidate)?candidate:null;
  } else if(gentle&&!meetsLimit(gentle))gentle=null;
  if(!gentle&&!message) {
    message=en?'No alternative within the requested estimated slope limit was found. The shorter route is shown with steep sections marked.':'მოთხოვნილი სავარაუდო დახრილობის ფარგლებში ალტერნატივა ვერ მოიძებნა. ნაჩვენებია მოკლე გზა ციცაბო მონაკვეთების მონიშვნით.';
  }
  if(revision!==navigatorRouteRevision)return null;
  navigatorDirectTerrainChoices={shortest,gentle,message,needsRefinement};
  let selected=window.navState.terrainPreference==='gentle'&&gentle?gentle:shortest;
  if(window.imvSensoryChooseRoute)selected=await window.imvSensoryChooseRoute([...routes,...(gentle?[gentle]:[]),shortest],selected,tools,token,window.navState.slopeLimit,window.navState.mode);
  if(revision!==navigatorRouteRevision)return null;
  const same=gentle&&JSON.stringify(gentle.geometry.coordinates)===JSON.stringify(shortest.geometry.coordinates);
  showNavigatorTerrain(selected.terrain,same?(en?'Both settings found the same route. Terrain values are estimates.':'ორივე პარამეტრმა ერთი და იგივე გზა იპოვა. რელიეფის მაჩვენებლები სავარაუდოა.'):window.navState.terrainPreference==='gentle'?message:'');
  return selected;
}
const transitEscape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function syncNavigatorTransport() {
  document.querySelectorAll('[data-nav-transport]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.navTransport === window.navState.transport));
    if (button.dataset.navTransport === 'mixed') button.disabled = window.navState.mode !== 'walking';
  });
}
function setNavigatorTransport(transport) {
  if (!['direct','bus','mixed'].includes(transport) || (transport === 'mixed' && window.navState.mode !== 'walking')) return;
  window.navState.transport = transport;
  syncNavigatorTransport();
  clearFullNavigatorRoute();
  triggerNavigatorRouteCalculation();
}
window.setNavigatorTransport = setNavigatorTransport;
function decodeTransitPolyline(encoded) {
  const coordinates=[];let index=0,lat=0,lng=0;
  while(index<encoded.length) {
    const read=()=>{let result=0,shift=0,byte;do{if(index>=encoded.length||shift>30)throw Error('Invalid polyline');byte=encoded.charCodeAt(index++)-63;result|=(byte&31)<<shift;shift+=5;}while(byte>=32);return result&1?~(result>>1):result>>1;};
    lat+=read();lng+=read();coordinates.push([lng/1e5,lat/1e5]);
  }
  return coordinates;
}
function selectNavigatorTransitPlan(index) {
  const selection=++navigatorTransitSelection,revision=navigatorRouteRevision;
  const itinerary=navigatorTransitPlans[index],container=document.getElementById('nav-transit-results');
  if(!itinerary||!container)return;
  const en=typeof currentLanguage!=='undefined'&&currentLanguage==='en',t=(ka,eng)=>en?eng:ka,esc=transitEscape;
  const minutes=value=>Math.max(1,Math.ceil(Number(value||0)/60));
  const clock=value=>new Date(value).toLocaleTimeString(en?'en-GB':'ka-GE',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tbilisi'});
  const legs=itinerary.legs||[],rides=legs.filter(leg=>leg.mode!=='WALK');
  showNavigatorTerrain(itinerary.terrain,t('შედარებულია ნაპოვნი ვარიანტების მხოლოდ გაჩერებებამდე გასავლელი მონაკვეთები.','Only walking connections in the available transit alternatives are compared.'));
  const accessibleName=(point,fallback)=>esc(point?.name==='Origin'?window.navState.origin.name:point?.name==='Destination'?window.navState.destination.name:point?.name||fallback);
  container.hidden=false;
  container.innerHTML='<div class="imv-transit-alternatives">'+navigatorTransitPlans.map((plan,i)=>'<button type="button" class="imv-transit-choice" data-transit-plan="'+i+'" aria-pressed="'+(i===index)+'">'+t('ვარიანტი','Option')+' '+(i+1)+' · '+minutes(plan.duration)+' '+t('წთ','min')+'</button>').join('')+'</div>'+
    '<strong>'+clock(itinerary.startTime)+'–'+clock(itinerary.endTime)+' · '+minutes(itinerary.duration)+' '+t('წთ','min')+'</strong>'+
    '<p class="imv-transit-note">'+t('გადაჯდომა: ','Transfers: ')+Math.max(0,rides.length-1)+' · '+t('გაჩერებებს შორის გადასაადგილებელი მანძილი: ','Distance to move between stops: ')+Math.round(itinerary.walkDistance||0)+' '+t('მ','m')+'</p>'+
    legs.map(leg=>{
      const walk=leg.mode==='WALK',metro=leg.mode==='SUBWAY';
      const label=walk?t('გაჩერებამდე / გაჩერებიდან გადაადგილება','Move to / from stop'):metro?t('მეტრო','Metro'):t('ავტობუსი','Bus');
      return '<div class="imv-transit-leg '+(walk?'walk':'')+'"><strong>'+label+(walk?'':' №'+esc(leg.route?.shortName||''))+' · '+minutes(leg.duration)+' '+t('წთ','min')+'</strong>'+
        '<div>'+accessibleName(leg.from,'')+' → '+accessibleName(leg.to,'')+'</div>'+
        (!walk?'<div>'+t('მიმართულება: ','Direction: ')+esc(leg.route?.longName||'')+'</div><div>'+clock(leg.startTime)+'–'+clock(leg.endTime)+' · '+(leg.realTime?t('რეალურ დროზე დაფუძნებული პროგნოზი','Prediction using real-time data'):t('განრიგით','Scheduled'))+'</div>':'<div>'+Math.round(leg.distance||0)+' '+t('მ · მისადგომობა გადასამოწმებელია','m · accessibility not verified')+'</div>')+
        (metro?'<div>'+t('სადგურის უსაფეხურო წვდომა დაუდასტურებელია','Station step-free access is not confirmed')+'</div>':'')+'</div>';
    }).join('')+
    '<p class="imv-transit-note">'+t('ავტობუსები ადაპტირებულია. გაჩერებების, მისასვლელი გზებისა და პანდუსის მიმდინარე მდგომარეობა გადასამოწმებელია. TTC-ის დროები შეიძლება შეიცვალოს.','Buses are adapted. Stop access, connecting paths and the current condition of ramps need verification. TTC times may change.')+'</p>'+
    '<a class="imv-transit-note" href="https://transit.ttc.com.ge/" target="_blank" rel="noopener noreferrer">'+t('წყარო: TTC · ოფიციალური დამგეგმავი','Source: TTC · Official planner')+'</a>'+
    '<div style="margin-top:14px"><button type="button" class="imv-transit-choice" data-transit-share><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 10 6-4m-6 8 6 4"/></svg>'+t('მარშრუტის გაზიარება','Share route')+'</button></div>';
  container.querySelector('[data-transit-share]').onclick=shareCurrentNavigatorRoute;
  container.querySelectorAll('[data-transit-plan]').forEach(button=>button.onclick=()=>selectNavigatorTransitPlan(Number(button.dataset.transitPlan)));
  try {
    const segments=legs.map(leg=>({mode:leg.mode,coordinates:decodeTransitPolyline(leg.legPolyline?.encodedValue||'')})).filter(segment=>segment.coordinates.length>1);
    const coordinates=segments.flatMap(segment=>segment.coordinates);
    const metroStations=[...new Map(legs.filter(leg=>leg.mode==='SUBWAY').flatMap(leg=>[leg.from,...(leg.intermediateStops||[]),leg.to])
      .filter(station=>station&&Number.isFinite(station.lat)&&Number.isFinite(station.lon))
      .map(station=>[station.lat.toFixed(5)+','+station.lon.toFixed(5),station])).values()];
    const draw=(attempt=0)=>{
      if(selection!==navigatorTransitSelection||revision!==navigatorRouteRevision)return;
      if(typeof map==='undefined'||!map||!map.isStyleLoaded?.()) {if(attempt<60)setTimeout(()=>draw(attempt+1),500);return;}
      if(coordinates.length>1)window.drawNavigatorRouteOnMap?.({geometry:{type:'LineString',coordinates},segments,metroStations,terrainFeatures:itinerary.terrain?.features},window.navState.origin,window.navState.destination,[]);
    };
    draw();
  } catch(error) { console.warn('Transit map could not render'); }
}
async function calculateNavigatorTransit(revision,signal) {
  const container=document.getElementById('nav-transit-results'),loading=document.getElementById('drawer-nav-loading');
  const en=typeof currentLanguage!=='undefined'&&currentLanguage==='en',t=(ka,eng)=>en?eng:ka;
  const message=text=>{
    container.hidden=false;container.textContent=text;
    const link=document.createElement('a');link.href='https://transit.ttc.com.ge/';link.target='_blank';link.rel='noopener noreferrer';
    link.textContent=t('TTC-ის დამგეგმავის გახსნა','Open TTC planner');link.style.display='block';link.style.marginTop='12px';container.append(link);
  };
  if((window.navState.waypoints||[]).length){message(t('პირველ ვერსიაში ავტობუსის მარშრუტი ითვლება A-დან B-მდე. დამატებითი წერტილები წაშალეთ ან აირჩიეთ „ტრანსპორტის გარეშე“.','This first version supports transit from A to B. Remove extra waypoints or select Without transport.'));return;}
  if(loading)loading.style.display='flex';
  try {
    const {origin,destination,transport,mode}=window.navState;
    const inTbilisi = ({lat,lng}) => lat>=41.5 && lat<=42 && lng>=44.5 && lng<=45.2;
    if (!inTbilisi(origin) || !inTbilisi(destination)) {
      message(t('საზოგადოებრივი ტრანსპორტი ამ ეტაპზე მხოლოდ თბილისის არეალშია ხელმისაწვდომი. ქალაქგარეთ აირჩიე „ტრანსპორტის გარეშე“.','Transit currently covers the Tbilisi area only. For intercity routes, select Without transport.'));
      return;
    }
    const params=new URLSearchParams({from:origin.lat+','+origin.lng,to:destination.lat+','+destination.lng,lang:en?'en':'ka',metro:transport==='mixed'?'1':'0',mobility:mode});
    const response=await fetch('/transit-route.php?'+params,{cache:'no-store',signal}),data=await response.json();
    if(revision!==navigatorRouteRevision)return;
    if(!response.ok||!data.success){message(data.error==='outside_tbilisi'?t('საზოგადოებრივი ტრანსპორტი ამ ეტაპზე მხოლოდ თბილისის არეალშია ხელმისაწვდომი.','Transit currently covers the Tbilisi area only.'):t('TTC-ის მარშრუტები დროებით ვერ ჩაიტვირთა. სცადეთ ხელახლა ან გახსენით ოფიციალური დამგეგმავი: transit.ttc.com.ge','TTC routes are temporarily unavailable. Try again or visit transit.ttc.com.ge'));return;}
    navigatorTransitPlans=data.itineraries||[];
    if(!navigatorTransitPlans.length){message(t('ამ წერტილებს შორის ავტობუსის შესაბამისი მარშრუტი ვერ მოიძებნა. სცადეთ სხვა წერტილები.','No matching transit route was found. Try different points.'));return;}
    terrainStatus(t('ითვლება გაჩერებებამდე გზების დახრილობა…','Estimating slopes along walking connections…'));
    try {
      const tools=await loadNavigatorTerrain(),token=typeof mapboxgl!=='undefined'?mapboxgl.accessToken:'';
      for(const plan of navigatorTransitPlans) {
        if(signal.aborted||revision!==navigatorRouteRevision)return;
        const analyses=[];
        for(const leg of plan.legs.filter(leg=>leg.mode==='WALK'))analyses.push(await tools.analyzeLine(decodeTransitPolyline(leg.legPolyline?.encodedValue||''),token,window.navState.slopeLimit,signal));
        plan.terrain=tools.combine(analyses);
      }
    } catch(error) { /* A missing terrain service must not remove otherwise usable transit information. */ }
    if(revision!==navigatorRouteRevision)return;
    selectNavigatorTransitPlan(preferredTransitTerrainPlan());
  } catch(error) {if(revision===navigatorRouteRevision)message(t('ტრანსპორტის მონაცემები ვერ ჩაიტვირთა. სცადეთ ხელახლა.','Transit data could not load. Please try again.'));}
  finally {if(revision===navigatorRouteRevision&&loading)loading.style.display='none';}
}
async function calculateNavigatorRoute(revision,signal) {
  if(signal.aborted||revision!==navigatorRouteRevision)return;
  navigatorDirectTerrainChoices=null;navigatorTransitPlans=[];
  syncNavigatorTerrain();
  const terrainSummary=document.getElementById('nav-terrain-summary');if(terrainSummary)terrainSummary.replaceChildren();
  const transitContainer=document.getElementById('nav-transit-results');
  if(transitContainer)transitContainer.hidden=true;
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
  if (window.navState.transport !== 'direct') {
    window.clearNavigatorRouteFromMap?.();
    if(loadingEl)loadingEl.style.display='none';
    return calculateNavigatorTransit(revision,signal);
  }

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

    const url = `https://api.mapbox.com/directions/v5/mapbox/walking/${coords}?geometries=geojson&steps=true&overview=full&alternatives=${window.navState.waypoints.filter(Boolean).length?'false':'true'}&language=${isEn ? 'en' : 'ge'}&access_token=${mbToken}`;
    const res = await fetch(url,{signal});
    const data = await res.json();

    if (revision !== navigatorRouteRevision) return;

    if (!data.routes || data.routes.length === 0) {
      if (loadingEl) loadingEl.style.display = 'none';
      if (typeof showToast === 'function') {
        showToast(isEn ? 'No route found between points' : 'მარშრუტი წერტილებს შორის ვერ მოიძებნა', 'error');
      }
      return;
    }

    // Display the returned road immediately; elevation providers may take longer.
    const preliminary=[...data.routes].sort((a,b)=>a.distance-b.distance)[0];
    renderNavigatorDirectRoute(preliminary,revision,isEn,true);
    terrainStatus(isEn?'Route shown. Comparing slopes…':'გზა ნაჩვენებია. შედარდება დახრილობა…');
    try {
      const route=await prepareNavigatorDirectTerrain(data.routes,revision,signal);
      if(route)renderNavigatorDirectRoute(route,revision,isEn);
    } catch(terrainError) {
      if(revision!==navigatorRouteRevision)return;
      terrainStatus(isEn?'Route shown; terrain analysis is unavailable.':'გზა ნაჩვენებია; რელიეფის ანალიზი მიუწვდომელია.');
    }
  } catch(err) {
    if (revision !== navigatorRouteRevision) return;
    console.error('Navigator route error:', err);
    if (loadingEl) loadingEl.style.display = 'none';
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Failed to calculate route' : 'მარშრუტის გამოთვლა ვერ მოხერხდა', 'error');
    }
  }
}
function renderNavigatorDirectRoute(route,revision,isEn,preliminary=false) {
    if(revision!==navigatorRouteRevision)return;
    const loadingEl=document.getElementById('drawer-nav-loading'),resultEl=document.getElementById('drawer-nav-result-card');
    const distKm = (route.distance / 1000).toFixed(1);
    
    // Wheelchair mode uses a common approximate pace.
    let speedFactor = 1.0;
    if (window.navState.mode === 'wheelchair') speedFactor = 1.35;
    const durMin = Math.max(1, Math.ceil((route.duration / 60) * speedFactor));

    // Update Result card UI
    const timeEl = document.getElementById('nav-stat-time');
    const distEl = document.getElementById('nav-stat-dist');
    if (timeEl) timeEl.textContent = isEn ? `~${durMin} min` : `~${durMin} წთ`;
    if (distEl) distEl.textContent = isEn ? `${distKm} km (${window.navState.mode === 'wheelchair' ? 'Wheelchair pace' : 'Walking'})` : `${distKm} კმ (${window.navState.mode === 'wheelchair' ? 'ეტლის ტემპი' : 'ფეხით'})`;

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
                  <div class="drawer-nav-step-text">${transitEscape(instr)}</div>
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
    if (!preliminary && typeof recordNavigatorRecentHistory === 'function') {
      recordNavigatorRecentHistory(window.navState.origin, window.navState.destination, window.navState.waypoints, window.navState.mode);
    }

}
window.triggerNavigatorRouteCalculation = triggerNavigatorRouteCalculation;

function clearFullNavigatorRoute() {
  navigatorRouteRevision++;
  cancelNavigatorRouteCalculation();
  window.clearPlaceMapSelection?.();
  navigatorDirectTerrainChoices=null;navigatorTransitPlans=[];
  const terrainSummary=document.getElementById('nav-terrain-summary');if(terrainSummary)terrainSummary.replaceChildren();
  terrainStatus(document.documentElement.lang==='en'?'Select endpoints to compare routes and estimate slopes.':'აირჩიეთ წერტილები გზების შესადარებლად და დახრილობის შესაფასებლად.');
  const transitContainer=document.getElementById('nav-transit-results');
  if(transitContainer)transitContainer.hidden=true;
  const loading=document.getElementById('drawer-nav-loading');
  if(loading)loading.style.display='none';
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

  const validPoint=point=>point&&Number.isFinite(Number(point.lat))&&Number.isFinite(Number(point.lng))&&Math.abs(Number(point.lat))<=90&&Math.abs(Number(point.lng))<=180;
  if (!validPoint(orig) || !validPoint(dest)) {
    if (typeof showToast === 'function') {
      showToast(isEn ? 'Please calculate a route first to share' : 'გთხოვთ ჯერ ააგოთ მარშრუტი გასაზიარებლად', 'info');
    }
    return;
  }

  const mode = (window.navState && window.navState.mode) || 'wheelchair';
  const link = new URL(window.location.pathname, window.location.origin);
  link.searchParams.set('nav','1');link.searchParams.set('navv','2');
  link.searchParams.set('orig',`${origLat},${origLng},${origName}`);
  link.searchParams.set('dest',`${destLat},${destLng},${destName}`);
  link.searchParams.set('mode',mode);
  link.searchParams.set('transport',window.navState.transport||'direct');
  link.searchParams.set('terrain',window.navState.terrainPreference||'shortest');
  if(window.imvSensoryQuietEnabled?.())link.searchParams.set('quiet','1');
  link.searchParams.set('slope',String(window.navState.slopeLimit||6));
  const waypoints=(window.navState.waypoints||[]).filter(validPoint).slice(0,2).map(point=>({name:String(point.name||''),lat:Number(point.lat),lng:Number(point.lng)}));
  if(waypoints.length)link.searchParams.set('via',JSON.stringify(waypoints));
  const shareUrl=link.href;
  
  const shareTitle = isEn ? 'Route on Inclusive Map' : 'მარშრუტი ინკლუზიურ რუკაზე';
  const shareText = isEn 
    ? `Here is my route to ${destName || 'destination'} on Inclusive Map. Wheelchair accessibility, steps, slopes and barriers have not been verified:` 
    : `ჩემი მარშრუტი (${destName || 'დანიშნულების ადგილი'}). გზის ეტლით გავლადობა, საფეხურები, დახრილობა და ბარიერები გადამოწმებული არ არის:`;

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

let navigatorSavedRoutes = [];
let navigatorSavedOwner = '';
let navigatorSavedRead = null;
let navigatorSavedWriting = false;

function navigatorSavedUser() {
  return typeof currentUser !== 'undefined' && currentUser?.id ? String(currentUser.id) : '';
}

async function navigatorSavedRequest(body) {
  const response = await fetch('/saved_routes.php', {
    cache: 'no-store',
    ...(body ? {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest'},
      body: JSON.stringify(body)
    } : {})
  });
  const data = await response.json();
  if (!response.ok || !data.ok || !Array.isArray(data.routes)) throw Error('Saved routes unavailable');
  return data.routes;
}

function navigatorRouteIdentity(route) {
  return JSON.stringify([
    [route.origin, ...(route.waypoints || []).filter(Boolean), route.destination].map(point =>
      [Number(Number(point.lat).toFixed(6)), Number(Number(point.lng).toFixed(6))]),
    route.mode === 'walking' ? 'walking' : 'wheelchair',
    route.transport === 'mixed' && route.mode !== 'walking' ? 'bus' : route.transport || 'direct',
    route.terrainPreference === 'gentle' ? 'gentle' : 'shortest',
    route.slopeLimit || 6
  ]);
}

function applyNavigatorSavedRoutes(user, routes) {
  if (user !== navigatorSavedUser()) return;
  navigatorSavedOwner = user;
  navigatorSavedRoutes = routes;
  const route = window.navState;
  const isSaved = !!(route.origin && route.destination &&
    routes.some(item => navigatorRouteIdentity(item) === navigatorRouteIdentity(route)));
  updateNavSaveButtonUI(isSaved);
  renderNavHistoryAndSavedLists();
}

async function refreshNavigatorSavedRoutes() {
  const user = navigatorSavedUser();
  if (!user || navigatorSavedWriting) return;
  if (navigatorSavedRead?.user === user) return navigatorSavedRead.promise;
  const request = {user};
  navigatorSavedRead = request;
  request.promise = (async () => {
    const key = 'inclusivehub_saved_routes_' + user;
    let legacy = [];
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '[]');
      if (Array.isArray(parsed)) legacy = parsed.filter(route =>
        route && [route.origin, route.destination, ...(Array.isArray(route.waypoints) ? route.waypoints : [])]
          .every(point => point && Number.isFinite(Number(point.lat)) &&
            Number.isFinite(Number(point.lng)) && Math.abs(Number(point.lat)) <= 90 &&
            Math.abs(Number(point.lng)) <= 180 && (Number(point.lat) !== 0 || Number(point.lng) !== 0) &&
            typeof point.name === 'string'));
    } catch (_) {}
    let routes;
    for (let start = 0; start < legacy.length; start += 10) {
      if (user !== navigatorSavedUser()) return;
      const batch = legacy.slice(start, start + 10).map(route => ({
        origin: route.origin, destination: route.destination,
        waypoints: Array.isArray(route.waypoints) ? route.waypoints.slice(0, 2) : [],
        mode: route.mode, transport: route.transport,
        terrainPreference: route.terrainPreference, slopeLimit: Number(route.slopeLimit) || 6
      }));
      routes = await navigatorSavedRequest({action: 'import', routes: batch});
    }
    if (user !== navigatorSavedUser()) return;
    try { if (legacy.length) localStorage.removeItem(key); } catch (_) {}
    applyNavigatorSavedRoutes(user, routes ?? await navigatorSavedRequest());
  })();
  try {
    await request.promise;
  } finally {
    if (navigatorSavedRead === request) navigatorSavedRead = null;
  }
}

function navigatorSavedRouteError() {
  const en = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  showToast?.(en ? 'Could not update saved routes. Try again.' : 'მარშრუტები ვერ განახლდა. სცადე ხელახლა.', 'error');
}

async function toggleSaveCurrentNavigatorRoute() {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  const user = navigatorSavedUser();
  if (!user) {
    showToast?.(isEn ? 'Please sign in to save routes to your profile' : 'მარშრუტის შესანახად გთხოვთ გაიაროთ ავტორიზაცია', 'info');
    if (typeof switchDrawerView === 'function') switchDrawerView('auth');
    return;
  }
  const route = window.navState;
  if (!route.origin || !route.destination || navigatorSavedWriting) return;
  let ownsWrite = false;
  try {
    await refreshNavigatorSavedRoutes();
    if (user !== navigatorSavedUser() || navigatorSavedWriting) return;
    navigatorSavedWriting = true;
    ownsWrite = true;
    const existing = navigatorSavedRoutes.find(item => navigatorRouteIdentity(item) === navigatorRouteIdentity(route));
    const body = existing ? {action: 'delete', id: existing.id} : {
      action: 'save',
      route: {
        origin: route.origin, destination: route.destination,
        waypoints: (route.waypoints || []).filter(Boolean),
        mode: route.mode, transport: route.transport,
        terrainPreference: route.terrainPreference, slopeLimit: route.slopeLimit
      }
    };
    applyNavigatorSavedRoutes(user, await navigatorSavedRequest(body));
    if (user === navigatorSavedUser()) showToast?.(existing
      ? (isEn ? 'Route removed from saved' : 'მარშრუტი წაიშალა შენახულებიდან')
      : (isEn ? 'Route saved to your profile' : 'მარშრუტი შენახულია თქვენს კაბინეტში'), 'success');
  } catch (_) {
    if (user === navigatorSavedUser()) navigatorSavedRouteError();
  } finally {
    if (ownsWrite) navigatorSavedWriting = false;
  }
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
      transport: window.navState.transport || 'direct',
      terrainPreference: window.navState.terrainPreference,
      slopeLimit: window.navState.slopeLimit,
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
  const recentHistoryOpen = container.querySelector('.drawer-nav-recent-history')?.open || false;

  let html = '';

  const savedRoutes = navigatorSavedOwner === navigatorSavedUser() ? navigatorSavedRoutes : [];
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
            <div class="drawer-nav-history-text">${transitEscape(r.title)}</div>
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
      <details class="drawer-nav-recent-history" ${recentHistoryOpen ? 'open' : ''}>
      <summary class="drawer-nav-section-title" style="margin-top: ${savedRoutes.length > 0 ? '10px' : '0'};">
        <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; color: #737373;">history</span>
        <span>${isEn ? 'Recent Searches' : 'ბოლოს მოძებნილი'}</span>
      </summary>
      <div class="drawer-nav-history-list">
        ${recentRoutes.map((r, idx) => `
          <div class="drawer-nav-history-item" onclick="loadNavigatorPresetRoute(${idx}, 'recent')">
            <div class="drawer-nav-history-icon"><span class="material-symbols-rounded" style="font-size: 15px;">history</span></div>
            <div class="drawer-nav-history-text">${transitEscape(r.title)}</div>
            <button type="button" class="drawer-nav-history-del" onclick="event.stopPropagation(); deleteNavigatorPresetRoute(${idx}, 'recent')" title="${isEn ? 'Delete' : 'წაშლა'}">&times;</button>
          </div>
        `).join('')}
      </div>
      </details>
    `;
  }

  container.innerHTML = html;
}
window.renderNavHistoryAndSavedLists = renderNavHistoryAndSavedLists;

function loadNavigatorPresetRoute(idx, type) {
  let list = [];
  if (type === 'saved') {
    if (navigatorSavedOwner === navigatorSavedUser()) list = navigatorSavedRoutes;
  } else {
    try { const raw = localStorage.getItem('inclusivehub_recent_routes'); if (raw) list = JSON.parse(raw); } catch(e) {}
  }

  const item = list[idx];
  if (!item) return;

  window.navState.origin = item.origin;
  window.navState.destination = item.destination;
  window.navState.waypoints = item.waypoints || [];
  window.navState.mode = item.mode || 'wheelchair';
  window.navState.transport=['bus','mixed'].includes(item.transport)?item.transport:'direct';
  window.navState.terrainPreference=item.terrainPreference==='gentle'?'gentle':'shortest';
  window.navState.slopeLimit=[3,6,10,15].includes(item.slopeLimit)?item.slopeLimit:6;

  const inpOrig = document.getElementById('nav-input-origin');
  const inpDest = document.getElementById('nav-input-destination');
  if (inpOrig) inpOrig.value = item.origin.name;
  if (inpDest) inpDest.value = item.destination.name;

  setDrawerNavigatorTravelMode(window.navState.mode);
  renderNavWaypoints();
  triggerNavigatorRouteCalculation();
}
window.loadNavigatorPresetRoute = loadNavigatorPresetRoute;

async function deleteNavigatorPresetRoute(idx, type) {
  if (type === 'saved') {
    const user = navigatorSavedUser();
    const route = navigatorSavedOwner === user ? navigatorSavedRoutes[idx] : null;
    if (!route || navigatorSavedWriting) return;
    navigatorSavedWriting = true;
    try {
      if (navigatorSavedRead?.user === user) await navigatorSavedRead.promise;
      if (user !== navigatorSavedUser()) return;
      applyNavigatorSavedRoutes(user, await navigatorSavedRequest({action: 'delete', id: route.id}));
    } catch (_) {
      if (user === navigatorSavedUser()) navigatorSavedRouteError();
    } finally {
      navigatorSavedWriting = false;
    }
    return;
  }
  const key = 'inclusivehub_recent_routes';
  const list = JSON.parse(localStorage.getItem(key) || '[]');
  list.splice(idx, 1);
  localStorage.setItem(key, JSON.stringify(list));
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
      const decodeName=value=>params.get('navv')==='2'?String(value).replace(/[\x00-\x1F\x7F-\x9F\uFFFD]/g,'').trim().slice(0,300):safeDecodeUriComponent(value);
      const oName = decodeName(origParts.slice(2).join(',') || 'საწყისი (A)');

      const dLat = parseFloat(destParts[0]);
      const dLng = parseFloat(destParts[1]);
      const dName = decodeName(destParts.slice(2).join(',') || 'დანიშნულება (B)');
      const mode = params.get('mode') === 'walking' ? 'walking' : 'wheelchair';

      if (Number.isFinite(oLat) && Math.abs(oLat)<=90 && Number.isFinite(oLng) && Math.abs(oLng)<=180 && Number.isFinite(dLat) && Math.abs(dLat)<=90 && Number.isFinite(dLng) && Math.abs(dLng)<=180) {
        window.navState.origin = { name: oName, lat: oLat, lng: oLng };
        window.navState.destination = { name: dName, lat: dLat, lng: dLng };
        window.navState.mode = mode;
        window.navState.terrainPreference=params.get('terrain')==='gentle'?'gentle':'shortest';
        const slope=Number(params.get('slope'));window.navState.slopeLimit=[3,6,10,15].includes(slope)?slope:6;
        const transport=params.get('transport');
        window.navState.transport=['bus','mixed'].includes(transport)?(transport==='mixed'&&mode!=='walking'?'bus':transport):'direct';
        window.navState.waypoints=[];
        try {
          const via=JSON.parse(params.get('via')||'[]');
          if(Array.isArray(via))window.navState.waypoints=via.slice(0,2).filter(point=>point&&typeof point.lat==='number'&&Number.isFinite(point.lat)&&Math.abs(point.lat)<=90&&typeof point.lng==='number'&&Number.isFinite(point.lng)&&Math.abs(point.lng)<=180).map(point=>({name:decodeName(String(point.name||'')),lat:point.lat,lng:point.lng}));
        } catch(error) { /* Malformed optional waypoints do not invalidate the endpoints. */ }

        const executeSharedRouteLaunch = () => {
          if (innerWidth<=768 && typeof window.openMobileRoute==='function') {
            if(!document.getElementById('drawer-view-navigator')?.classList.contains('mobile-dock-window-open'))window.openMobileRoute();
          } else if (typeof switchDrawerView === 'function') {
            switchDrawerView('navigator');
          }
          document.querySelectorAll('.drawer-nav-mode-btn').forEach(button=>button.classList.toggle('active',button.id==='nav-mode-btn-'+mode));
          syncNavigatorTransport();renderNavWaypoints();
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

function initializeNavigator() {
  renderNavHistoryAndSavedLists();
  checkIncomingSharedRouteUrl();
  const refresh = () => refreshNavigatorSavedRoutes().catch(() => {});
  const reset = () => {
    navigatorSavedRead = null;
    navigatorSavedOwner = '';
    navigatorSavedRoutes = [];
    updateNavSaveButtonUI(false);
    renderNavHistoryAndSavedLists();
  };
  window.addEventListener('imv:account-logout', reset);
  window.addEventListener('imv:ai-account-changed', () => {
    reset();
    refresh();
  });
  window.addEventListener('focus', refresh);
  setInterval(() => {
    const drawer = document.getElementById('drawer-view-navigator');
    if (!document.hidden && drawer?.getClientRects().length) refresh();
  }, 12000);
  refresh();
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeNavigator, { once: true });
} else {
  initializeNavigator();
}
