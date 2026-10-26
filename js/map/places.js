// Match the three-state catalogue interpretation used by city statistics.
function placeAccessStatus(place, feature) {
  const profile = {wheelchair:'entrance',ramp:'ramp',toilet:'toilet',parking:'parking'};
  const google = {wheelchair:'entrance',toilet:'restroom',parking:'parking'};
  const value = place.accessProfile?.[profile[feature]], imported = place.googleAccessibility?.[google[feature]];
  const yes = (Array.isArray(place.features) && place.features.includes(feature)) || value === 'yes' || imported === true;
  const no = value === 'no' || imported === false;
  return yes && no ? 'unknown' : yes ? 'yes' : no ? 'no' : 'unknown';
}
function renderPlaceAccessFeatures(place, showLabels = false, afterPrimary = '') {
  const en = currentLanguage === 'en';
  const labels = {
    wheelchair:['ადაპტირებული შესასვლელი','Accessible entrance'], toilet:['ადაპტირებული საპირფარეშო','Accessible toilet'], parking:['შშმპ პარკინგი','Accessible parking'],
    ramp:['პანდუსი','Ramp'],seating:['ადაპტირებული დასაჯდომი','Accessible seating'],path:['ადაპტირებული ბილიკი','Accessible path'],braille:['ბრაილი','Braille']
  };
  const primary = showLabels ? ['wheelchair','ramp','toilet','parking'] : ['wheelchair','toilet','parking'];
  const features = [...primary,...(Array.isArray(place.features) ? place.features : []).filter(f=>labels[f] && !primary.includes(f))];
  return [...new Set(features)].map((feature,index)=>{
    const state = placeAccessStatus(place,feature), label = labels[feature][en ? 1 : 0];
    const status = en ? {yes:'Available',no:'Not available',unknown:'Information unknown'} : {yes:'არის',no:'არ არის',unknown:'მონაცემი უცნობია'};
    const hint = escapeCategoryText(label + ' - ' + status[state]);
    return `<button type="button" class="place-access-feature" data-access-state="${state}" data-place-access-hint="${hint}" aria-label="${hint}">${accessibilityIcon(feature,18)}${showLabels ? `<span class="place-access-label">${escapeCategoryText(label)}</span>` : ''}<span class="place-access-state" aria-hidden="true">${state === 'yes' ? '✓' : state === 'no' ? '−' : '?'}</span></button>` + (index === primary.length - 1 ? afterPrimary : '');
  }).join('');
}
let placeAccessHint, placeAccessHintOwner;
function hidePlaceAccessHint() {
  if(placeAccessHint)placeAccessHint.hidden=true;
  placeAccessHintOwner?.removeAttribute('aria-describedby');placeAccessHintOwner=null;
}
function showPlaceAccessHint(button) {
  if(!placeAccessHint){
    placeAccessHint=document.createElement('div');placeAccessHint.id='place-access-hint';placeAccessHint.className='place-access-hint';placeAccessHint.setAttribute('role','tooltip');document.body.appendChild(placeAccessHint);
  }
  hidePlaceAccessHint();placeAccessHintOwner=button;button.setAttribute('aria-describedby',placeAccessHint.id);
  placeAccessHint.textContent=button.dataset.placeAccessHint;placeAccessHint.hidden=false;
  const rect=button.getBoundingClientRect(),hint=placeAccessHint.getBoundingClientRect();
  placeAccessHint.style.left=Math.max(10,Math.min(innerWidth-hint.width-10,rect.left+rect.width/2-hint.width/2))+'px';
  placeAccessHint.style.top=(rect.top>=hint.height+18 ? rect.top-hint.height-8 : Math.min(innerHeight-hint.height-10,rect.bottom+8))+'px';
}
// Delegation works for lazy-loaded cards without rescanning the page on map movement.
document.addEventListener('pointerover',event=>{
  const button=event.target.closest?.('#places-list .place-access-feature, #place-details-overlay .place-access-feature, #mobile-place-preview .place-access-feature, #drawer-saved-places-list .place-access-feature');
  if(button && event.pointerType!=='touch' && !button.contains(event.relatedTarget))showPlaceAccessHint(button);
});
document.addEventListener('pointerout',event=>{
  if(event.pointerType!=='touch' && placeAccessHintOwner?.contains(event.target) && !placeAccessHintOwner.contains(event.relatedTarget))hidePlaceAccessHint();
});
document.addEventListener('focusin',event=>{const button=event.target.closest?.('#places-list .place-access-feature, #place-details-overlay .place-access-feature, #mobile-place-preview .place-access-feature, #drawer-saved-places-list .place-access-feature');if(button)showPlaceAccessHint(button);});
document.addEventListener('focusout',event=>{if(placeAccessHintOwner?.contains(event.target))hidePlaceAccessHint();});
document.addEventListener('click',event=>{
  const button=event.target.closest?.('#places-list .place-access-feature, #place-details-overlay .place-access-feature, #mobile-place-preview .place-access-feature, #drawer-saved-places-list .place-access-feature');
  if(button){event.preventDefault();event.stopImmediatePropagation();showPlaceAccessHint(button);}else hidePlaceAccessHint();
},true);
document.addEventListener('scroll',hidePlaceAccessHint,true);
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && placeAccessHint && !placeAccessHint.hidden){event.preventDefault();event.stopImmediatePropagation();hidePlaceAccessHint();}
},true);
window.addEventListener('resize',hidePlaceAccessHint);

function canRequestPlaceCompanion(place) {
  return !!place && place.category !== 'parking' && place.companionEnabled !== false;
}
window.canRequestPlaceCompanion=canRequestPlaceCompanion;
function parkingSpacesLabel(place) {
  const count=Number(place.accessibleParkingSpaces);
  return Number.isInteger(count)&&count>0?(currentLanguage==='ge'?'შშმ ადგილები: ':'Accessible spaces: ')+count:'';
}
// Populate the UGC form select dropdown dynamically
    function populateCategoryDropdown() {
      const select = document.getElementById('place-category');
      if (select) {
        select.innerHTML = rawCategories.map(c => `
          <option value="${c.id}">${c.emoji} ${currentLanguage === 'ge' ? getCategoryLabelWithoutEmoji(c.nameGE) : getCategoryLabelWithoutEmoji(c.nameEN)}</option>
        `).join('');
      }
    }

    // Helper to get category name without emoji
    function getCategoryLabelWithoutEmoji(label) {
      return label.replace(/^[\s\p{Emoji}\u200d\uFE0F]+\s*/u, '');
    }

    // Helper to calculate and return place opening hours configuration
    function getPlaceOpeningHours(place) {
      if (place.openingHoursSchedule) {
        return { schedule: place.openingHoursSchedule, textGE: place.hoursTextGE || 'სამუშაო საათები', textEN: place.hoursTextEN || 'Opening hours' };
      }
      if (place.openingHoursUnknown) {
        return { schedule: {}, textGE: 'სამუშაო საათები უცნობია', textEN: 'Opening hours unknown', unknown: true };
      }
      const cat = place.category;
      const title = (place.titleGE || '').toLowerCase();
      
      // 24/7 pharmacies
      if (cat === 'pharmacy' && (title.includes('პსპ') || title.includes('ავერსი') || title.includes('ჯიპისი') || title.includes('psp') || title.includes('aversi') || title.includes('gpc'))) {
        return {
          textGE: "24/7 (ყოველდღე)",
          textEN: "24/7 (Every day)",
          schedule: { 0: [0, 24], 1: [0, 24], 2: [0, 24], 3: [0, 24], 4: [0, 24], 5: [0, 24], 6: [0, 24] }
        };
      }
      
      if (cat === 'pharmacy') {
        return {
          textGE: "09:00 - 22:00 (ყოველდღე)",
          textEN: "09:00 - 22:00 (Every day)",
          schedule: { 0: [9, 22], 1: [9, 22], 2: [9, 22], 3: [9, 22], 4: [9, 22], 5: [9, 22], 6: [9, 22] }
        };
      }
      
      if (cat === 'cafe' || cat === 'restaurant') {
        return {
          textGE: "10:00 - 23:00 (ყოველდღე)",
          textEN: "10:00 - 23:00 (Every day)",
          schedule: { 0: [10, 23], 1: [10, 23], 2: [10, 23], 3: [10, 23], 4: [10, 23], 5: [10, 23], 6: [10, 23] }
        };
      }
      
      if (cat === 'bank') {
        return {
          textGE: "10:00 - 18:00 (ორშ-პარ), 10:00 - 14:00 (შაბ)",
          textEN: "10:00 - 18:00 (Mon-Fri), 10:00 - 14:00 (Sat)",
          schedule: { 1: [10, 18], 2: [10, 18], 3: [10, 18], 4: [10, 18], 5: [10, 18], 6: [10, 14] }
        };
      }
      
      if (cat === 'park') {
        return {
          textGE: "24/7 (ყოველდღე)",
          textEN: "24/7 (Every day)",
          schedule: { 0: [0, 24], 1: [0, 24], 2: [0, 24], 3: [0, 24], 4: [0, 24], 5: [0, 24], 6: [0, 24] }
        };
      }
      
      if (cat === 'museum') {
        return {
          textGE: "10:00 - 18:00 (სამ-კვირა)",
          textEN: "10:00 - 18:00 (Tue-Sun, Mon closed)",
          schedule: { 0: [10, 18], 2: [10, 18], 3: [10, 18], 4: [10, 18], 5: [10, 18], 6: [10, 18] }
        };
      }
      if (cat === 'shop' || cat === 'supermarket' || cat === 'mall') {
        return {
          textGE: "09:30 - 22:00 (ყოველდღე)",
          textEN: "09:30 - 22:00 (Every day)",
          schedule: { 0: [9.5, 22], 1: [9.5, 22], 2: [9.5, 22], 3: [9.5, 22], 4: [9.5, 22], 5: [9.5, 22], 6: [9.5, 22] }
        };
      }
      if (cat === 'school' || cat === 'university' || cat === 'education') {
        return {
          textGE: "09:00 - 19:00 (ორშ-შაბ)",
          textEN: "09:00 - 19:00 (Mon-Sat)",
          schedule: { 1: [9, 19], 2: [9, 19], 3: [9, 19], 4: [9, 19], 5: [9, 19], 6: [9, 19] }
        };
      }
      if (cat === 'clinic' || cat === 'hospital') {
        return {
          textGE: "24/7 (სასწრაფო მიღება)",
          textEN: "24/7 (Emergency Service)",
          schedule: { 0: [0, 24], 1: [0, 24], 2: [0, 24], 3: [0, 24], 4: [0, 24], 5: [0, 24], 6: [0, 24] }
        };
      }
      if (cat === 'theatre' || cat === 'cinema' || cat === 'entertainment') {
        return {
          textGE: "11:00 - 23:00 (ყოველდღე)",
          textEN: "11:00 - 23:00 (Every day)",
          schedule: { 0: [11, 23], 1: [11, 23], 2: [11, 23], 3: [11, 23], 4: [11, 23], 5: [11, 23], 6: [11, 23] }
        };
      }
      if (cat === 'transport' || cat === 'subway' || cat === 'train_station') {
        return {
          textGE: "06:00 - 00:00 (ყოველდღე)",
          textEN: "06:00 - 00:00 (Every day)",
          schedule: { 0: [6, 24], 1: [6, 24], 2: [6, 24], 3: [6, 24], 4: [6, 24], 5: [6, 24], 6: [6, 24] }
        };
      }
      return {
        textGE: "09:00 - 18:00 (ორშ-პარ)",
        textEN: "09:00 - 18:00 (Mon-Fri)",
        schedule: { 1: [9, 18], 2: [9, 18], 3: [9, 18], 4: [9, 18], 5: [9, 18] }
      };
    }

    // Helper to evaluate if place is currently open
    function checkIfOpen(place) {
      const now = new Date();
      const day = now.getDay();
      const hour = now.getHours() + now.getMinutes() / 60;
      
      const hoursInfo = getPlaceOpeningHours(place);
      if (hoursInfo.unknown) return { open: null, text: hoursInfo[currentLanguage === 'ge' ? 'textGE' : 'textEN'] };
      const hoursToday = hoursInfo.schedule[day];
      
      const previousHours = hoursInfo.schedule[(day + 6) % 7];
      const isOpen = Boolean((hoursToday && hour >= hoursToday[0] && hour < hoursToday[1]) ||
        (previousHours && previousHours[1] > 24 && hour < previousHours[1] - 24));
      return {
        open: isOpen,
        text: hoursInfo[currentLanguage === 'ge' ? 'textGE' : 'textEN']
      };
    }

    // Category colors & icons configurations (loaded dynamically from categories.json)
    let categoryConfig = {};
    let rawCategories = [];

    // Calculate distance between two points in km (Haversine formula)
    function calculateDistance(lat1, lon1, lat2, lon2) {
      const R = 6371; // Radius of the earth in km
      const dLat = deg2rad(lat2 - lat1);
      const dLon = deg2rad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const d = R * c; // Distance in km
      return d;
    }


    /* mobile-radius-runtime */
    let nearbyRadiusKm = 2;
    function createUserRadiusGeoJSONCircle(center, radiusInKm, points = 64) {
      const lat = center[1], lon = center[0], dx = radiusInKm / (111.32 * Math.cos(lat * Math.PI / 180)), dy = radiusInKm / 110.57, ring = [];
      for (let i = 0; i < points; i++) { const theta = (i / points) * (2 * Math.PI); ring.push([lon + dx * Math.cos(theta), lat + dy * Math.sin(theta)]); }
      ring.push(ring[0]); return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] } };
    }

    function syncNearbyRadiusControl() {
      const control = document.getElementById('mobile-radius-control');
      if (control) control.classList.toggle('nearby-radius-active', !!userLocation);
    }

    function setNearbyRadius(value) {
      nearbyRadiusKm = Math.max(0.5, Math.min(5, Number(value) || 2));
      nearMeRadiusKm = nearbyRadiusKm;
      syncNearMeRadiusControl();
      const slider = document.getElementById('mobile-radius-slider');
      if (slider) { const pct = ((nearbyRadiusKm - 0.5) / 4.5) * 100; slider.style.background = 'linear-gradient(90deg,#0284c7 0%,#0284c7 ' + pct + '%,#dcecf2 ' + pct + '%,#dcecf2 100%)'; }
      const output = document.getElementById('mobile-radius-value');
      if (output) output.textContent = nearbyRadiusKm + ' ' + (currentLanguage === 'ge' ? 'კმ' : 'km');
      if (userLocation && map && map.getSource('user-circle')) map.getSource('user-circle').setData(createUserRadiusGeoJSONCircle([userLocation.lng, userLocation.lat], nearbyRadiusKm));
      syncNearbyRadiusControl();
      syncNearbyRadiusControl();
      if (typeof renderPlaces === 'function') renderPlaces();
    }

    function deg2rad(deg) {
      return deg * (Math.PI / 180);
    }

    function createNearMeGeoJSONCircle(center, radiusInKm, points = 64) {
      const latitude = center[1];
      const longitude = center[0];
      const ret = [];
      const distanceX = radiusInKm / (111.32 * Math.cos(latitude * Math.PI / 180));
      const distanceY = radiusInKm / 110.57;
      for (let i = 0; i < points; i++) {
        const theta = (i / points) * (2 * Math.PI);
        ret.push([longitude + distanceX * Math.cos(theta), latitude + distanceY * Math.sin(theta)]);
      }
      ret.push(ret[0]);
      return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [ret] } };
    }

    function formatNearMeRadius(radius, isGe) {
      if (radius < 1) return Math.round(radius * 1000) + (isGe ? ' მ' : ' m');
      const rounded = Number.isInteger(radius) ? radius.toFixed(0) : radius.toFixed(1);
      return rounded + (isGe ? ' კმ' : ' km');
    }

    function syncNearMeRadiusControl() {
      const input = document.getElementById('near-me-radius-input');
      const value = document.getElementById('near-me-radius-value');
      if (input) {
        input.value = String(nearMeRadiusKm);
        input.setAttribute('aria-valuetext', formatNearMeRadius(nearMeRadiusKm, currentLanguage === 'ge'));
      }
      if (value) value.textContent = formatNearMeRadius(nearMeRadiusKm, currentLanguage === 'ge');
    }

    function setNearMeRadius(value) {
      const parsed = Number(value);
      if (!Number.isFinite(parsed)) return;
      nearMeRadiusKm = Math.max(0.5, Math.min(20, Math.round(parsed * 2) / 2));
      try { localStorage.setItem('inclusivehub_near_me_radius_km', String(nearMeRadiusKm)); } catch (ignore) {}
      syncNearMeRadiusControl();
      updateNearMeButtonText();
      if (userLocation && map) {
        const source = map.getSource('user-circle');
        if (source && typeof source.setData === 'function') source.setData(createNearMeGeoJSONCircle([userLocation.lng, userLocation.lat], nearMeRadiusKm));
        clearTimeout(nearMeRadiusRenderTimer);
        nearMeRadiusRenderTimer = setTimeout(renderPlaces, 100);
      }
    }

    function adjustNearMeRadius(delta) { setNearMeRadius(nearMeRadiusKm + Number(delta || 0)); }
    function initNearMeRadiusControl() { syncNearMeRadiusControl(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initNearMeRadiusControl);
    else initNearMeRadiusControl();
    // Geolocation toggle handler
    function toggleNearMe() {
      aiRecommendedPlaceIds = null;
      const btn = document.getElementById('btn-near-me');
      
      if (userLocation) {
        // Disable Near Me
        userLocation = null;
        window.imvLocationState?.('off');
        btn.classList.remove('active');
        if (userLocationMarker) {
          userLocationMarker.remove();
          userLocationMarker = null;
        }
        if (map.getLayer('user-circle-layer')) map.removeLayer('user-circle-layer');
        if (map.getLayer('user-circle-outline')) map.removeLayer('user-circle-outline');
        if (map.getSource('user-circle')) map.removeSource('user-circle');
        userLocationCircle = null;
        updateNearMeButtonText();
        syncNearbyRadiusControl();
        renderPlaces();
      } else {
        // Enable Near Me
        setNearbyRadius(2);
        if (navigator.geolocation) {
          btn.innerHTML = `<span>⏳</span> <span>${currentLanguage === 'ge' ? 'გეოლოკაცია...' : 'Locating...'}</span>`;
          window.imvLocationState?.('finding');
          navigator.geolocation.getCurrentPosition(
            position => {
              window.imvLocationState?.('found');
              userLocation = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
              };
              btn.classList.add('active');
              updateNearMeButtonText();
              syncNearbyRadiusControl();
              
              if (userLocationMarker) {
                userLocationMarker.remove();
              }
              if (map.getLayer('user-circle-layer')) map.removeLayer('user-circle-layer');
              if (map.getLayer('user-circle-outline')) map.removeLayer('user-circle-outline');
              if (map.getSource('user-circle')) map.removeSource('user-circle');
              
              // Pulsing blue dot for user location in Mapbox GL JS
              const pulsingEl = document.createElement('div');
              pulsingEl.className = 'user-location-marker';
              pulsingEl.innerHTML = `<div style="
                width: 16px;
                height: 16px;
                background: #2563eb;
                border: 3px solid white;
                border-radius: 50%;
                box-shadow: 0 0 0 6px rgba(37, 99, 235, 0.4);
              "></div>`;
              
              userLocationMarker = new mapboxgl.Marker({ element: pulsingEl })
                .setLngLat([userLocation.lng, userLocation.lat])
                .addTo(map);
              
              // Draw the selected radius around the user
              function createGeoJSONCircle(center, radiusInKm, points = 64) {
                const coords = {
                  latitude: center[1],
                  longitude: center[0]
                };
                const km = radiusInKm;
                const ret = [];
                const distanceX = km / (111.32 * Math.cos(coords.latitude * Math.PI / 180));
                const distanceY = km / 110.57;

                for (let i = 0; i < points; i++) {
                  const theta = (i / points) * (2 * Math.PI);
                  const x = distanceX * Math.cos(theta);
                  const y = distanceY * Math.sin(theta);
                  ret.push([coords.longitude + x, coords.latitude + y]);
                }
                ret.push(ret[0]); // close the polygon

                return {
                  type: 'Feature',
                  geometry: {
                    type: 'Polygon',
                    coordinates: [ret]
                  }
                };
              }

              map.addSource('user-circle', {
                type: 'geojson',
                data: createNearMeGeoJSONCircle([userLocation.lng, userLocation.lat], nearMeRadiusKm)
              });

              map.addLayer({
                id: 'user-circle-layer',
                type: 'fill',
                source: 'user-circle',
                layout: {},
                paint: {
                  'fill-color': '#2563eb',
                  'fill-opacity': 0.08
                }
              });

              map.addLayer({
                id: 'user-circle-outline',
                type: 'line',
                source: 'user-circle',
                layout: {},
                paint: {
                  'line-color': '#2563eb',
                  'line-width': 1.5
                }
              });

              userLocationCircle = true; // Mark as loaded

              // Fly to user location
              map.flyTo({
                center: [userLocation.lng, userLocation.lat],
                zoom: 14,
                essential: true,
                duration: 1500
              });
              
              renderPlaces();
            },
            error => {
              window.imvLocationState?.('unavailable');
              console.error("Error getting geolocation:", error);

              btn.classList.remove('active');
              updateNearMeButtonText();
            }, {timeout:12000,maximumAge:60000,enableHighAccuracy:false}
          );
        } else {
          window.imvLocationState?.('unavailable');
        }
      }
    }

    function updateNearMeButtonText() {
      const isGe = currentLanguage === 'ge';
      const baseText = isGe ? 'ჩემთან ახლოს' : 'Near Me';
      const text = userLocation ? baseText + ' · ' + formatNearMeRadius(nearMeRadiusKm, isGe) : baseText;
      
      const btn = document.getElementById('btn-near-me');
      if (btn) {
        btn.title = text;
        btn.setAttribute('aria-label', text);
        btn.innerHTML = `
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
          <span class="btn-label-desktop" id="lbl-near-me-text" style="font-size: 0.76rem; font-weight: 400;">${text}</span>
        `;
        btn.classList.toggle('active', !!userLocation);
      }

      const dockBtn = document.getElementById('dock-btn-near-me');
      const dockLabel = document.getElementById('lbl-dock-near-me');
      if (dockLabel) dockLabel.textContent = text;
      if (dockBtn) {
        dockBtn.title = text;
        dockBtn.setAttribute('aria-label', text);
        dockBtn.classList.toggle('active', !!userLocation);
      }
    }

    function toggleFiltersDropdown() {
      const dropdown = document.getElementById('filters-dropdown');
      const btn = document.getElementById('btn-toggle-filters');
      if (!dropdown || !btn) return;
      
      const isOpen = dropdown.classList.toggle('active');
      btn.classList.toggle('active', isOpen);
    }

    function updateFiltersBtnState() {
      const btn = document.getElementById('btn-toggle-filters');
      const hasActiveFeatures = activeFeatures.length > 0;
      const hasActiveCategory = activeCategory !== 'all';
      const isFiltered = hasActiveFeatures || hasActiveCategory || !!activeCity;
      
      const totalFiltersCount = activeFeatures.length + (hasActiveCategory ? 1 : 0) + (activeCity ? 1 : 0);
      
      if (btn) btn.classList.toggle('filtered', isFiltered);
      
      const countBadge = document.getElementById('filters-count-badge');
      if (countBadge) {
        if (isFiltered) {
          countBadge.textContent = totalFiltersCount;
          countBadge.style.display = 'inline-flex';
        } else {
          countBadge.style.display = 'none';
        }
      }

      // Update Google-Maps Style Floating Filter Chips on Top of Map
      const mapChipBadge = document.getElementById('map-chip-count-badge');
      if (mapChipBadge) {
        if (isFiltered) {
          mapChipBadge.textContent = totalFiltersCount;
          mapChipBadge.style.display = 'inline-flex';
        } else {
          mapChipBadge.style.display = 'none';
        }
      }

      document.querySelectorAll('.map-filter-chip.feature-chip').forEach(chip => {
        const feat = chip.getAttribute('data-feature');
        if (activeFeatures.includes(feat)) {
          chip.classList.add('active');
        } else {
          chip.classList.remove('active');
        }
      });

      document.querySelectorAll('.map-filter-chip.cat-chip').forEach(chip => {
        const cat = chip.getAttribute('data-category');
        if (activeCategory === cat) {
          chip.classList.add('active');
        } else {
          chip.classList.remove('active');
        }
      });
    }

    function toggleFeatureFilter(feature) {
      aiRecommendedPlaceIds = null;
      const idx = activeFeatures.indexOf(feature);
      if (idx > -1) {
        activeFeatures.splice(idx, 1);
      } else {
        activeFeatures.push(feature);
      }
      
      document.querySelectorAll(`.feature-filter-btn[data-feature="${feature}"]`).forEach(btn => {
        if (activeFeatures.includes(feature)) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });

      // Update badge on dock quick filter button
      const badge = document.getElementById('dock-filters-count-badge');
      const btnQuickFilters = document.getElementById('dock-btn-quick-filters');
      if (badge) {
        if (activeFeatures.length > 0) {
          badge.textContent = activeFeatures.length;
          badge.style.display = 'inline-flex';
          if (btnQuickFilters) btnQuickFilters.classList.add('active');
        } else {
          badge.style.display = 'none';
          if (btnQuickFilters) btnQuickFilters.classList.remove('active');
        }
      }
      
      updateFiltersBtnState();
      renderPlaces();
    }

    function createMapboxMarkerElement(place, isSelected) {
      const el = document.createElement('div');
      el.className = 'custom-marker-container';
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      
      const config = categoryConfig[place.category] || { color: '#6b7280', emoji: '🏢' };
      const title = (currentLanguage === 'ge') ? (place.titleGE || place.title || '') : (place.titleEN || place.titleGE || place.title || '');
      el.setAttribute('aria-label', `${title} (${config.emoji || ''})`);
      
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          el.click();
        }
      });
      
      updateMapboxMarkerStyle({ getElement: () => el }, place, isSelected);
      return el;
    }

    function updateMapboxMarkerStyle(marker, place, isSelected) {
      const el = marker.getElement();
      const config = categoryConfig[place.category] || { color: '#6b7280', emoji: '🏢' };
      const markerColor = config.color;
      const markerEmoji = config.emoji;
      const markerSize = isSelected ? 42 : 34;
      const borderStyle = isSelected ? '3px solid #fff' : '2.5px solid #fff';
      const shadowStyle = isSelected ? '0 8px 20px rgba(0,0,0,0.3)' : '0 4px 10px rgba(0,0,0,0.15)';
      const zIndex = isSelected ? 9999 : 100;
      el.style.zIndex = String(zIndex);
      
      el.innerHTML = `<div class="marker-pin" style="
        width: ${markerSize}px;
        height: ${markerSize}px;
        background: ${markerColor};
        border: ${borderStyle};
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        box-shadow: ${shadowStyle};
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        z-index: ${zIndex};
      ">
        <div style="
          transform: rotate(45deg);
          color: white;
          font-size: ${isSelected ? '17px' : '14px'};
          display: flex;
          align-items: center;
          justify-content: center;
          user-select: none;
        ">
          ${markerEmoji}
        </div>
      </div>`;
    }

    // Populate Categories
    function populateCategories() {
      const catsContainer = document.getElementById('categories-list');
      const cats = [
        { id: 'all', label: t[currentLanguage].catAll },
        ...rawCategories.map(c => ({
          id: c.id,
          label: currentLanguage === 'ge' ? c.nameGE : c.nameEN
        }))
      ];

      catsContainer.innerHTML = cats.map(c => `
        <button class="category-btn ${activeCategory === c.id ? 'active' : ''}" onclick="selectCategory('${c.id}')">
          ${c.label}
        </button>
      `).join('');

      // The floating search bar starts with common categories in PHP. Add any
      // newer database categories that actually have places on the map.
      const track = document.getElementById('map-filter-chips-track');
      if (!track) return;
      const available = new Set(places.map(place => place.category));
      const icons = {
        cinema: '<path d="M3 8h18v13H3zM3 3h18v5H3zM7 3l3 5m3-5 3 5"/>',
        theatre: '<path d="M3 3c4 2 7 2 11 0v7a6 6 0 0 1-11 0V3Z"/><path d="M6 8h1m3 0h1m-5 4c2 2 4 2 6 0M15 7l6-2v10a6 6 0 0 1-8 6m3-9h1m1 5-3-1"/>',
        kids_activity: '<circle cx="12" cy="13" r="7"/><circle cx="6" cy="5" r="3"/><circle cx="18" cy="5" r="3"/><path d="M9 12h.01M15 12h.01M10 16c1 1 3 1 4 0"/>',
        entertainment: '<circle cx="12" cy="10" r="8"/><circle cx="12" cy="10" r="2"/><path d="M12 2v6m8 2h-6m-2 2v6m-8-8h6m0 0-4 12m8-12 4 12M5 22h14"/>',
        beauty: '<path d="M12 21C3 19 2 11 3 8c5 0 8 4 9 13Zm0 0c9-2 10-10 9-13-5 0-8 4-9 13Zm0-3C6 10 9 4 12 2c3 2 6 8 0 16Z"/>',
        electronics: '<rect x="2" y="3" width="14" height="11" rx="1"/><path d="M6 18h6m-3-4v4"/><rect x="17" y="8" width="5" height="13" rx="1"/><path d="M19 18h1"/>'
      };
      rawCategories.forEach(category => {
        if (!available.has(category.id)) return;
        let chip = Array.from(track.querySelectorAll('.cat-chip')).find(item => item.dataset.category === category.id);
        if (!chip) {
          chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'map-filter-chip cat-chip';
          chip.dataset.category = category.id;
          const icon = document.createElement('span');
          icon.className = 'map-chip-icon';
          icon.innerHTML = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:block;flex-shrink:0">' + (icons[category.id] || '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>') + '</svg>';
          const label = document.createElement('span');
          label.className = 'map-chip-label';
          const close = document.createElement('span');
          close.className = 'map-chip-close';
          close.textContent = '✕';
          chip.append(icon, label, close);
          chip.addEventListener('click', () => toggleMapChipCategory(category.id));
          track.appendChild(chip);
        }
        chip.querySelector('.map-chip-label').textContent = getCategoryLabelWithoutEmoji(currentLanguage === 'ge' ? category.nameGE : category.nameEN);
        chip.classList.toggle('active', activeCategory === category.id);
      });
    }

    // Category Selector
    let categoryBrowseOrigin = false;
    let categoryBrowseScrollTop = 0;
    function selectCategory(catId, fromCategoryBrowse = false) {
      aiRecommendedPlaceIds = null;
      showFlatPlacesForMapSelection = false;
      categoryBrowseOrigin = fromCategoryBrowse;
      activeCategory = catId;
      populateCategories();
      updateFiltersBtnState();
      renderPlaces();
    }

    // Search input handler (debounced for maximum performance)
    let searchTimeout = null;
    let searchDebounceTimer = null;
    function handleSearchDebounced() {
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(handleSearch, 200);
    }
    function handleSearch() {
      aiRecommendedPlaceIds = null;
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        searchQuery = document.getElementById('search-input').value.toLowerCase();
        renderPlaces();
      }, 150);
    }

    const placeBrands = [
      { id: 'mcdonalds', title: "McDonald's", ge: 'მაკდონალდსი', en: "McDonald's" },
      { id: 'wendys', title: "Wendy's", ge: 'ვენდისი', en: "Wendy's" },
      { id: 'dunkin', title: 'Dunkin', ge: 'დანკინი', en: 'Dunkin' },
      { id: 'tbc', title: 'TBC Bank', ge: 'თიბისი', en: 'TBC Bank' },
      { id: 'bog', title: 'Bank of Georgia', ge: 'საქართველოს ბანკი', en: 'Bank of Georgia' },
      { id: 'liberty', title: 'Liberty Bank', ge: 'ლიბერთი', en: 'Liberty Bank' },
      { id: 'nikora', title: 'Nikora', ge: 'ნიკორა', en: 'Nikora' },
      { id: 'carrefour', title: 'Carrefour', ge: 'კარფური', en: 'Carrefour' },
      { id: 'aversi', title: 'Aversi', ge: 'ავერსი', en: 'Aversi' },
      { id: 'psp', title: 'PSP', ge: 'პსპ', en: 'PSP' },
      { id: 'gpc', title: 'GPC', ge: 'ჯიპისი', en: 'GPC' },
      { id: 'pharmadepot', title: 'Pharmadepot', ge: 'ფარმადეპო', en: 'Pharmadepot' },
      { id: 'agrohub', title: 'AgroHub', ge: 'აგროჰაბი', en: 'AgroHub' },
      { id: 'goodwill', title: 'Goodwill', ge: 'გუდვილი', en: 'Goodwill' },
      { id: 'zoommer', title: 'Zoommer', ge: 'ზუმერი', en: 'Zoommer' },
      { id: 'alta', title: 'Alta', ge: 'ალტა', en: 'Alta' },
      { id: 'spar', title: 'Spar', ge: 'სპარი', en: 'Spar' },
      { id: 'europroduct', title: 'Europroduct', ge: 'ევროპროდუქტი', en: 'Europroduct' }
    ];
    let activePlaceBrand = '';

    const rowScrollAnimations = new WeakMap();
    function slidePlaceRow(row, direction) {
      if (!row) return;
      const step = Math.round(row.clientWidth * .78);
      const max = Math.max(0, row.scrollWidth - row.clientWidth);
      const previous = rowScrollAnimations.get(row);
      if (previous) cancelAnimationFrame(previous.frame);
      const from = row.scrollLeft;
      const base = previous ? previous.target : from;
      const target = Math.max(0, Math.min(max, base + direction * step));
      if (target === from) return;
      const started = performance.now();
      const animation = { target, frame: 0 };
      rowScrollAnimations.set(row, animation);
      function frame(now) {
        const progress = Math.min(1, (now - started) / 620);
        const eased = 1 - (1 - progress) ** 3;
        row.scrollLeft = from + (target - from) * eased;
        if (progress < 1) animation.frame = requestAnimationFrame(frame);
        else {
          row.scrollLeft = target;
          rowScrollAnimations.delete(row);
        }
      }
      animation.frame = requestAnimationFrame(frame);
    }

    function renderPlaceBrands() {
      const strip = document.getElementById('place-brands');
      if (!strip || !Array.isArray(places) || !places.length) return;
      if (strip.dataset.language !== currentLanguage || strip.dataset.placeCount !== String(places.length)) {
        const counts = new Map();
        places.forEach(place => counts.set(place.titleEN, (counts.get(place.titleEN) || 0) + 1));
        strip.innerHTML = `<div class="place-brands-heading"><strong>${currentLanguage === 'en' ? 'Brands' : 'ბრენდები'}</strong><div class="place-row-actions"><button type="button" class="place-brands-clear" ${activePlaceBrand ? '' : 'hidden'}>${currentLanguage === 'en' ? 'Show all' : 'ყველას ნახვა'}</button><span class="place-row-nav"><button type="button" class="place-row-arrow" data-brand-scroll="-1" aria-label="${currentLanguage === 'en' ? 'Previous brands' : 'წინა ბრენდები'}">‹</button><button type="button" class="place-row-arrow" data-brand-scroll="1" aria-label="${currentLanguage === 'en' ? 'Next brands' : 'შემდეგი ბრენდები'}">›</button></span></div></div><div class="place-brands-list">${placeBrands.filter(brand => counts.has(brand.title)).map(brand => `<button type="button" class="place-brand" data-brand="${brand.id}" aria-pressed="false" aria-label="${currentLanguage === 'en' ? brand.en : brand.ge}: ${counts.get(brand.title)}"><span class="place-brand-logo"><img src="assets/brands/${brand.id}.${['carrefour', 'agrohub', 'goodwill', 'zoommer', 'alta', 'spar', 'europroduct'].includes(brand.id) ? 'svg' : 'png'}" alt="" width="48" height="48" loading="lazy"></span><span class="place-brand-name">${currentLanguage === 'en' ? brand.en : brand.ge}</span><span class="place-brand-count">${counts.get(brand.title)}</span></button>`).join('')}</div>`;
        if (!strip.dataset.bound) {
          strip.addEventListener('click', event => {
            const scrollButton = event.target.closest('[data-brand-scroll]');
            if (scrollButton) {
              const row = strip.querySelector('.place-brands-list');
              slidePlaceRow(row, Number(scrollButton.dataset.brandScroll));
              return;
            }
            const brandButton = event.target.closest('[data-brand]');
            if (!brandButton && !event.target.closest('.place-brands-clear')) return;
            activePlaceBrand = brandButton && activePlaceBrand !== brandButton.dataset.brand ? brandButton.dataset.brand : '';
            showFlatPlacesForMapSelection = false;
            categoryBrowseOrigin = false;
            aiRecommendedPlaceIds = null;
            renderPlaces();
            document.getElementById('places-list')?.scrollTo({ top: 0 });
          });
          strip.dataset.bound = 'true';
        }
        strip.dataset.language = currentLanguage;
        strip.dataset.placeCount = String(places.length);
      }
      strip.querySelectorAll('[data-brand]').forEach(button => {
        const active = button.dataset.brand === activePlaceBrand;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      strip.querySelector('.place-brands-clear').hidden = !activePlaceBrand;
    }

    // Cities are inferred from addresses; coordinates cover older records with street-only addresses.
    const cityNames = [
      ['Tbilisi', 'თბილისი'], ['Batumi', 'ბათუმი'], ['Kutaisi', 'ქუთაისი'],
      ['Rustavi', 'რუსთავი'], ['Gori', 'გორი'], ['Zugdidi', 'ზუგდიდი'],
      ['Poti', 'ფოთი'], ['Kobuleti', 'ქობულეთი'], ['Akhaltsikhe', 'ახალციხე'],
      ['Telavi', 'თელავი'], ['Kvareli', 'ყვარელი'], ['Gurjaani', 'გურჯაანი'],
      ['Bolnisi', 'ბოლნისი'], ['Khashuri', 'ხაშური'], ['Samtredia', 'სამტრედია'],
      ['Tskaltubo', 'წყალტუბო'], ['Khoni', 'ხონი'], ['Khobi', 'ხობი'],
      ['Akhmeta', 'ახმეტა'], ['Tsalka', 'წალკა'], ['Bakuriani', 'ბაკურიანი'],
      ['Marneuli', 'მარნეული'], ['Gardabani', 'გარდაბანი'], ['Kaspi', 'კასპი'],
      ['Kareli', 'ქარელი'], ['Borjomi', 'ბორჯომი'], ['Mestia', 'მესტია'],
      ['Martvili', 'მარტვილი'], ['Lagodekhi', 'ლაგოდეხი'], ['Ozurgeti', 'ოზურგეთი'],
      ['Senaki', 'სენაკი'], ['Zestaphoni', 'ზესტაფონი'], ['Sagarejo', 'საგარეჯო'],
      ['Signaghi', 'სიღნაღი'], ['Stepantsminda', 'სტეფანწმინდა'],
      ['Dedoplistskaro', 'დედოფლისწყარო'], ['Dusheti', 'დუშეთი'],
      ['Sachkhere', 'საჩხერე'], ['Vani', 'ვანი'], ['Lanchkhuti', 'ლანჩხუთი'],
      ['Ureki', 'ურეკი'], ['Shekvetili', 'შეკვეთილი'], ['Tsvermaghala', 'წვერმაღალა'],
      ['Abasha', 'აბაშა'], ['Khulo', 'ხულო'], ['Terjola', 'თერჯოლა'],
      ['Baghdati', 'ბაღდათი'], ['Akhalkalaki', 'ახალქალაქი'], ['Aspindza', 'ასპინძა']
    ];
    let cityIndexPlaces = null;
    let cityIndexCount = 0;
    let cityIndexLanguage = '';

    function detectAddressCity(place) {
      if (place.city) {
        const explicit = cityNames.find(([en, ge]) => en.toLowerCase() === String(place.city).toLowerCase() || ge === place.city);
        if (explicit) return explicit[0];
      }
      const address = [place.addressEN, place.addressGE].filter(Boolean).join(', ');
      const parts = address.split(',').map(part => part.trim().replace(/\s+\d{4}$/, ''));
      for (const part of parts.slice(-4)) {
        const match = cityNames.find(([en, ge]) => part.toLowerCase() === en.toLowerCase() || part === ge || (en === 'Tbilisi' && part === "T'bilisi"));
        if (match) return match[0];
      }
      return '';
    }

    function preparePlaceCities() {
      if (cityIndexPlaces === places && cityIndexCount === places.length && cityIndexLanguage === currentLanguage) return;
      cityIndexPlaces = places;
      cityIndexCount = places.length;
      cityIndexLanguage = currentLanguage;
      const located = [];
      places.forEach(place => {
        place._filterCity = detectAddressCity(place);
        if (place._filterCity && Number.isFinite(Number(place.lat)) && Number.isFinite(Number(place.lng))) located.push(place);
      });
      places.forEach(place => {
        if (place._filterCity || place.category !== 'bank' || !Number.isFinite(Number(place.lat)) || !Number.isFinite(Number(place.lng))) return;
        let nearest = null;
        let distance = Infinity;
        located.forEach(candidate => {
          const km = calculateDistance(Number(place.lat), Number(place.lng), Number(candidate.lat), Number(candidate.lng));
          if (km < distance) { distance = km; nearest = candidate; }
        });
        if (nearest && distance <= (nearest._filterCity === 'Tbilisi' ? 15 : 8)) place._filterCity = nearest._filterCity;
      });
      const available = new Set(places.map(place => place._filterCity).filter(Boolean));
      const sortedCities = cityNames.filter(([en]) => available.has(en)).sort((a, b) => (currentLanguage === 'ge' ? a[1] : a[0]).localeCompare(currentLanguage === 'ge' ? b[1] : b[0], currentLanguage === 'ge' ? 'ka' : 'en'));
      ['desktop-city-menu', 'mobile-city-menu'].forEach(id => {
        const menu = document.getElementById(id);
        const list = menu?.querySelector('.city-filter-options');
        if (!list) return;
        list.replaceChildren();
        [['', currentLanguage === 'ge' ? 'ყველა ქალაქი' : 'All cities'], ...sortedCities.map(([en, ge]) => [en, currentLanguage === 'ge' ? ge : en])].forEach(([city, label]) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'city-filter-option';
          button.dataset.city = city;
          button.textContent = label;
          button.addEventListener('click', () => setPlaceCity(city));
          list.appendChild(button);
        });
      });
      updateCityMenuSelection();
    }

    function updateCityMenuSelection() {
      const label = activeCity ? cityNames.find(([en]) => en === activeCity)?.[currentLanguage === 'ge' ? 1 : 0] : (currentLanguage === 'ge' ? 'ქალაქი' : 'City');
      ['desktop-map-city-button', 'mobile-map-city-button'].forEach(id => {
        const button = document.getElementById(id);
        if (!button) return;
        button.querySelector('.city-button-label').textContent = label || activeCity;
        button.classList.toggle('active', !!activeCity);
      });
      document.querySelectorAll('.city-filter-option').forEach(button => {
        const selected = button.dataset.city === activeCity;
        button.classList.toggle('selected', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
    }

    function closeCityMenus() {
      ['desktop', 'mobile'].forEach(view => {
        const menu = document.getElementById(view + '-city-menu');
        const button = document.getElementById(view + '-map-city-button');
        if (menu) menu.hidden = true;
        if (button) button.setAttribute('aria-expanded', 'false');
      });
    }

    function toggleCityMenu(view) {
      const menu = document.getElementById(view + '-city-menu');
      const button = document.getElementById(view + '-map-city-button');
      if (!menu || !button) return;
      const opening = menu.hidden;
      closeCityMenus();
      if (!opening) return;
      const bar = document.getElementById('map-floating-filter-bar');
      if (bar) {
        bar.classList.remove('location-menu-open', 'filter-menu-features', 'filter-menu-categories');
        bar.querySelectorAll('.desktop-map-location-tab, .desktop-map-accessibility-tab, .desktop-map-category-tab').forEach(item => item.setAttribute('aria-expanded', 'false'));
      }
      menu.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      const search = menu.querySelector('input');
      if (search) { search.value = ''; filterCityChoices(search); search.focus(); }
    }
    window.toggleCityMenu = toggleCityMenu;

    function filterCityChoices(input) {
      const menu = input.closest('.city-filter-menu');
      if (!menu) return;
      const query = input.value.trim().toLocaleLowerCase();
      let shown = 0;
      menu.querySelectorAll('.city-filter-option').forEach(button => {
        button.hidden = !!query && !button.textContent.toLocaleLowerCase().includes(query);
        if (!button.hidden) shown++;
      });
      const empty = menu.querySelector('.city-filter-empty');
      if (empty) empty.hidden = shown > 0;
    }
    window.filterCityChoices = filterCityChoices;

    document.addEventListener('click', event => {
      if (!event.target.closest('.desktop-city-filter, .mobile-city-filter')) closeCityMenus();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeCityMenus();
    });

    function setPlaceCity(city) {
      activeCity = city;
      aiRecommendedPlaceIds = null;
      showFlatPlacesForMapSelection = false;
      categoryBrowseOrigin = false;
      updateCityMenuSelection();
      closeCityMenus();
      renderPlaces();
      updateFiltersBtnState();
      const matches = getFilteredPlaces().filter(place => Number.isFinite(Number(place.lat)) && Number.isFinite(Number(place.lng)));
      if (city && matches.length && map && typeof map.fitBounds === 'function') {
        const bounds = matches.reduce((range, place) => range.extend([Number(place.lng), Number(place.lat)]), new mapboxgl.LngLatBounds());
        map.fitBounds(bounds, { padding: 70, maxZoom: 13, duration: 350 });
      }
    }
    window.setPlaceCity = setPlaceCity;

    // Filter places based on search + category
    function getFilteredPlaces() {
      if (aiRecommendedPlaceIds && aiRecommendedPlaceIds.length > 0) {
        return places.filter(place => aiRecommendedPlaceIds.includes(place.id) && (!window.imvPlaceInBounds || window.imvPlaceInBounds(place)) && (!window.imvSensoryMatches || window.imvSensoryMatches(place)) && (!activeCity || place._filterCity === activeCity));
      }
      let filtered = places.filter(place => {
        const matchesBrand = !activePlaceBrand || place.titleEN === placeBrands.find(brand => brand.id === activePlaceBrand)?.title;
        const matchesCategory = activeCategory === 'all' || place.category === activeCategory;
        
        const title = (currentLanguage === 'ge' ? place.titleGE : place.titleEN).toLowerCase();
        const address = (currentLanguage === 'ge' ? place.addressGE : place.addressEN).toLowerCase();
        const matchesSearch = title.includes(searchQuery) || address.includes(searchQuery);

        const matchesFeatures = activeFeatures.length === 0 || activeFeatures.every(f => (place.features || []).includes(f));

        return (!window.imvSensoryMatches || window.imvSensoryMatches(place)) && matchesBrand && matchesCategory && matchesSearch && matchesFeatures && (!activeCity || place._filterCity === activeCity);
      });

      if (userLocation) {
        filtered.forEach(place => {
          place.distance = calculateDistance(userLocation.lat, userLocation.lng, place.lat, place.lng);
        });
        filtered = filtered.filter(place => place.distance <= nearMeRadiusKm);
        filtered.sort((a, b) => a.distance - b.distance);
      }

      return filtered.filter(place => !window.imvPlaceInBounds || window.imvPlaceInBounds(place));
    }

    let renderedPlacesCount = 40;
    let currentFilteredPlaces = [];
    let placeCardCovers = {};
    let placeCardCoversRequested = false;

    function venuePhotoUrl(place) {
      const url = place?.venuePhotoUrl || '';
      if (place?.category === 'parking' && url === 'images/accessible-parking.webp') return url;
      if (!/^https:\/\/lh3\.googleusercontent\.com\/[A-Za-z0-9_./=\-]+$/.test(url)) return '';
      return url.replace(/=w(\d+)-h(\d+)-k-no$/, (size, width, height) => {
        const scale = Math.min(1, 240 / Math.max(Number(width), Number(height)));
        return `=w${Math.max(1, Math.round(width * scale))}-h${Math.max(1, Math.round(height * scale))}-k-no`;
      });
    }

    function placeCardCoverHtml(placeId) {
      const src = placeCardCovers[placeId] || venuePhotoUrl(places.find(place => String(place.id) === String(placeId)));
      return src ? `<div class="place-card-cover"><img src="${src}" alt="" loading="lazy" decoding="async" width="480" height="270"></div>` : '';
    }

    function loadPlaceCardCovers() {
      if (placeCardCoversRequested) return;
      placeCardCoversRequested = true;
      fetch('api/v1/place-photos/?covers=1', { credentials: 'same-origin' })
        .then(response => response.ok ? response.json() : Promise.reject(new Error('Photo list unavailable')))
        .then(data => {
          if (!data.ok || !data.covers || typeof data.covers !== 'object') return;
          Object.entries(data.covers).forEach(([id, src]) => {
            if (/^\d+$/.test(id) && /^uploads\/place-photos\/[a-f0-9]{32}-thumb\.(webp|jpg)$/.test(src)) placeCardCovers[id] = src;
          });
          document.querySelectorAll('#places-list .place-card, #drawer-saved-places-list .place-card').forEach(card => {
            const id = card.id.match(/^place-card-(\d+)$/)?.[1];
            if (id && placeCardCovers[id]) {
              card.querySelector('.place-card-cover')?.remove();
              card.insertAdjacentHTML('afterbegin', placeCardCoverHtml(id));
            }
          });
          document.querySelectorAll('#places-list .place-category-card[data-place-id]').forEach(card => {
            const src = placeCardCovers[card.dataset.placeId];
            if (src) card.querySelector('.place-category-media').innerHTML = `<img src="${src}" alt="" loading="lazy" decoding="async">`;
          });
          const preview = document.getElementById('mobile-place-preview');
          const previewCover = preview && placeCardCovers[preview.dataset.placeId];
          if (previewCover) preview.querySelector('.mobile-place-preview-photo').innerHTML = `<img src="${previewCover}" alt="" loading="lazy" decoding="async">`;
          document.querySelectorAll('.desktop-pin-card[data-place-id]').forEach(card => {
            const src = placeCardCovers[card.dataset.placeId];
            if (src && !card.querySelector('.desktop-pin-photo')) card.insertAdjacentHTML('afterbegin', `<button type="button" class="desktop-pin-photo-button" onclick="openPlaceDetails(${Number(card.dataset.placeId)})" aria-label="${currentLanguage === 'ge' ? 'ობიექტის დეტალურად ნახვა' : 'View place details'}"><img class="desktop-pin-photo" src="${src}" alt="" decoding="async"></button>`);
          });
        }).catch(() => {});
    }

    // Render single place card HTML string
    function renderPlaceCardHtml(place) {
      // Lazy transliterate Georgian titles and addresses to English on render
      if (currentLanguage === 'en') {
        if (place.addressGE && (!place.addressEN || place.addressEN === place.addressGE || /[ა-ჰ]/.test(place.addressEN))) {
          place.addressEN = transliterateGeorgianToEnglish(place.addressGE);
        }
        if (place.titleGE && (!place.titleEN || place.titleEN === place.titleGE || /[ა-ჰ]/.test(place.titleEN))) {
          place.titleEN = transliterateGeorgianToEnglish(place.titleGE);
        }
      }

      const title = currentLanguage === 'ge' ? place.titleGE : place.titleEN;
      const address = currentLanguage === 'ge' ? place.addressGE : place.addressEN;
      const catKey = 'cat' + place.category.charAt(0).toUpperCase() + place.category.slice(1);
      const catLabel = t[currentLanguage][catKey] || (place.category==='parking'?(currentLanguage==='ge'?'შშმპ პარკირება':'Accessible parking'):place.category) || '';
      const config = categoryConfig[place.category] || { color: '#6b7280', emoji: '🏢' };
      const cleanCatLabel = getCategoryLabelWithoutEmoji(catLabel);
      
      const verifiedHtml = place.verified ? `
        <div class="verified-badge" title="${currentLanguage === 'ge' ? 'ვერიფიცირებულია Inclusive Hub-ის მიერ' : 'Verified by Inclusive Hub'}">
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="color: #22c55e;"><polyline points="20 6 9 17 4 12"/></svg>
          <span>${currentLanguage === 'ge' ? 'ვერიფიცირებული' : 'Verified'}</span>
        </div>
      ` : '';
      
      const distanceHtml = (place.distance !== undefined) ? `
        <span class="feature-badge" style="background-color: rgba(37, 99, 235, 0.08); border: none; color: #2563eb; font-weight: 400;">
          <img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> ${place.distance < 1 
            ? Math.round(place.distance * 1000) + (currentLanguage === 'ge' ? ' მეტრი' : ' m')
            : place.distance.toFixed(1) + (currentLanguage === 'ge' ? ' კმ' : ' km')}
        </span>
      ` : '';

      const featuresHtml = renderPlaceAccessFeatures(place);

      const reviews = getPlaceAccessibilityDetails(place);
      const rampPercent = reviews.rampTotal > 0 ? Math.round((reviews.ramp / reviews.rampTotal) * 100) : null;
      const toiletPercent = reviews.toiletTotal > 0 ? Math.round((reviews.toilet / reviews.toiletTotal) * 100) : null;
      const spacePercent = reviews.spaceTotal > 0 ? Math.round((reviews.space / reviews.spaceTotal) * 100) : null;

      const breakdownHtml = activePlaceId === place.id ? `
        <div class="accessibility-breakdown-card" style="margin-top: 12px; border-top: 1px dashed var(--border); padding-top: 10px; display: flex; flex-direction: column; gap: 6px; font-size: 0.78rem;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="display: inline-flex; align-items: center; gap: 4px;"><span class="a11y-icon" aria-hidden="true" style="font-size: 15px; color: #0284c7;" aria-hidden="true" data-a11y-icon="wheelchair"></span> ${currentLanguage === 'ge' ? 'პანდუსი / შესასვლელი' : 'Entrance / Ramp'}</span>
            <strong style="color: ${rampPercent === null ? 'var(--text-light)' : rampPercent >= 70 ? '#22c55e' : rampPercent >= 40 ? '#eab308' : '#ef4444'}">${rampPercent === null ? (currentLanguage === 'ge' ? 'უცნობია' : 'Unknown') : rampPercent + '%'}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #0284c7;" aria-hidden="true">wc</span> ${currentLanguage === 'ge' ? 'საპირფარეშო' : 'Restroom'}</span>
            <strong style="color: ${toiletPercent === null ? 'var(--text-light)' : toiletPercent >= 70 ? '#22c55e' : toiletPercent >= 40 ? '#eab308' : '#ef4444'}">${toiletPercent === null ? (currentLanguage === 'ge' ? 'უცნობია' : 'Unknown') : toiletPercent + '%'}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #0284c7;" aria-hidden="true">chair</span> ${currentLanguage === 'ge' ? 'შიდა სივრცე' : 'Interior Space'}</span>
            <strong style="color: ${spacePercent === null ? 'var(--text-light)' : spacePercent >= 70 ? '#22c55e' : spacePercent >= 40 ? '#eab308' : '#ef4444'}">${spacePercent === null ? (currentLanguage === 'ge' ? 'უცნობია' : 'Unknown') : spacePercent + '%'}</strong>
          </div>
        </div>
      ` : '';

      const hoursInfo = getPlaceOpeningHours(place);
      const todayHours = hoursInfo.schedule[new Date().getDay()];
      const formatHour = hour => `${String(Math.floor(hour) % 24).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`;
      const hoursText = todayHours
        ? (todayHours[0] === 0 && todayHours[1] === 24 ? '24/7' : `${formatHour(todayHours[0])}–${formatHour(todayHours[1])}`)
        : '—';

      return `
        <div 
          class="place-card ${activePlaceId === place.id ? 'active' : ''}" 
          id="place-card-${place.id}"
          onclick="openPlaceDetails(${place.id})"
        >
          ${placeCardCoverHtml(place.id)}
          <div class="place-header">
            <h3 class="place-title">${title}</h3>
            <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
              <span class="place-tag" style="background-color: ${config.color}10; color: ${config.color}; border: none;">
                ${cleanCatLabel}
              </span>
              <button class="btn-action btn-action-secondary btn-action-icon-only" data-save-place-id="${place.id}" onclick="event.stopPropagation(); toggleSavePlace(${place.id}, event)" aria-label="${isPlaceSaved(place.id) ? (currentLanguage === 'ge' ? 'შენახულია' : 'Saved') : (currentLanguage === 'ge' ? 'შენახვა' : 'Save')}" style="width: 26px; height: 26px; flex-shrink: 0; padding: 0; border-radius: 8px; color: #475569; border: none; background: ${isPlaceSaved(place.id) ? 'rgba(234, 179, 8, 0.15)' : '#ffffff'}; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; box-sizing: border-box; transition: all 0.2s;">
                <img src="assets/fci/bookmark.svg" style="width: 15px; height: 15px; vertical-align: middle; display: inline-block; filter: ${isPlaceSaved(place.id) ? 'none' : 'grayscale(100%) opacity(0.45)'};" alt="" alt="" aria-hidden="true" /></button>
            </div>
          </div>
          ${verifiedHtml ? `<div class="place-verified-row">${verifiedHtml}</div>` : ''}
          ${window.imvSensoryVenueBadge ? window.imvSensoryVenueBadge(place) : ''}
          <div class="place-location-hours">
            <div class="place-address"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"/><circle cx="12" cy="10" r="3"/></svg><span>${address}</span></div>
            <span class="place-hours" title="${hoursInfo[currentLanguage === 'ge' ? 'textGE' : 'textEN']}" aria-label="${hoursInfo.unknown ? (currentLanguage === 'ge' ? 'სამუშაო საათები უცნობია' : 'Opening hours unknown') : todayHours ? (currentLanguage === 'ge' ? 'დღევანდელი სამუშაო საათები' : 'Today’s hours') + ': ' + hoursText : (currentLanguage === 'ge' ? 'დღეს დაკეტილია' : 'Closed today')}">${hoursText}</span>
          </div>

                    <!-- Features Left, Rating + Rate Button Right (Strict Single Unbroken Row) -->
          <div class="place-rating-section" style="display: flex; align-items: center; justify-content: space-between; flex-wrap: nowrap; gap: 6px; margin-top: 4px; padding-top: 4px; border-top: 1px dashed rgba(226, 232, 240, 0.7); overflow: hidden; box-sizing: border-box; width: 100%;">
            <div class="place-features-strip" style="display: flex; align-items: center; gap: 4px; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; min-width: 0; flex: 1;">
              ${distanceHtml}
              ${featuresHtml}
            </div>
            
            <div style="display: flex; align-items: center; gap: 5px; flex-shrink: 0; margin-left: auto;">
              ${Number.isFinite(Number(place.rating)) && place.rating !== null ? `<div class="rating-badge-container" title="${currentLanguage === 'ge' ? 'ადაპტაციის რეიტინგი' : 'Accessibility Rating'}" style="display: flex; align-items: center; gap: 3px;"><span class="star filled" style="color: #f59e0b; font-size: 0.82rem; line-height: 1;">★</span><span class="rating-score-text" style="font-weight: 700; font-size: 0.78rem;">${Number(place.rating).toFixed(1)}</span></div>` : ''}
              
              <button 
                class="btn-action btn-action-rate" 
                onclick="event.stopPropagation(); openReviewModal(${place.id})"
                style="padding: 0 7px; font-size: 0.70rem; font-weight: 500; border-radius: 8px; border: none; background: #f1f5f9; color: var(--text, #334155); cursor: pointer; display: inline-flex; align-items: center; gap: 3px; height: 25px; font-family: var(--font-firago); box-sizing: border-box; white-space: nowrap; flex-shrink: 0;"
                aria-label="${currentLanguage === 'ge' ? 'შეაფასე ობიექტის ხელმისაწვდომობა' : 'Rate Place Accessibility'}"
              >
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; opacity: 0.75;" aria-hidden="true">rate_review</span> <span aria-hidden="true">${currentLanguage === 'ge' ? 'შეაფასე' : 'Rate'}</span>
              </button>
            </div>
          </div>

          ${breakdownHtml}

          ${place.category==='parking'?`<p style="font-size:13px;color:var(--primary)">${escapeCategoryText(parkingSpacesLabel(place))}</p>`:''}
          ${canRequestPlaceCompanion(place)?`<div class="place-actions" style="margin-top: 6px; padding-top: 6px; border-top: 1px solid rgba(226, 232, 240, 0.7);">
            <button class="btn-action btn-action-companion place-list-companion" onclick="event.stopPropagation(); openRequestCompanionModal(${place.id})" aria-label="${currentLanguage === 'ge' ? 'მეგზურის მოთხოვნა' : 'Request a companion'}">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 17px;">volunteer_activism</span>
              <span>${currentLanguage === 'ge' ? 'მეგზურის მოთხოვნა' : 'Request a companion'}</span>
            </button>
          </div>`:''}
        </div>
      `;
    }

    let showFlatPlacesForMapSelection = false;
    function isGroupedPlacesView() {
      return !showFlatPlacesForMapSelection && !searchQuery && !activeCity && activeCategory === 'all' && !activeFeatures.length && !activePlaceBrand && !userLocation && !(aiRecommendedPlaceIds && aiRecommendedPlaceIds.length);
    }

    function escapeCategoryText(value) {
      return String(value || '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
    }

    function renderPlaceCategorySections(filtered, start = 0, count = 4) {
      const groups = new Map();
      filtered.forEach(place => {
        if (!groups.has(place.category)) groups.set(place.category, []);
        groups.get(place.category).push(place);
      });
      const names = {
        cafe: ['კვება', 'Food & drink'],
        bank: ['ბანკები', 'Banks'],
        shop: ['სუპერმარკეტები', 'Supermarkets']
      };
      return [...groups].slice(start, start + count).map(([category, categoryPlaces]) => {
        const label = names[category]?.[currentLanguage === 'ge' ? 0 : 1] || getCategoryLabelWithoutEmoji((rawCategories.find(item => item.id === category) || {})[currentLanguage === 'ge' ? 'nameGE' : 'nameEN'] || category);
        return `<section class="place-category-section"><div class="place-category-heading"><button type="button" class="place-category-title" data-category-all="${escapeCategoryText(category)}">${escapeCategoryText(label)} <span>${categoryPlaces.length}</span></button><span class="place-row-actions">${categoryPlaces.length > 20 ? `<button type="button" class="place-category-more" data-category-all="${escapeCategoryText(category)}">${currentLanguage === 'ge' ? 'ყველა ობიექტი' : 'All places'}</button>` : ''}<span class="place-row-nav"><button type="button" class="place-row-arrow" data-category-scroll="-1" aria-label="${currentLanguage === 'ge' ? 'წინა ობიექტები' : 'Previous places'}">‹</button><button type="button" class="place-row-arrow" data-category-scroll="1" aria-label="${currentLanguage === 'ge' ? 'შემდეგი ობიექტები' : 'Next places'}">›</button></span></span></div><div class="place-category-row">${categoryPlaces.slice(0, 20).map(place => {
          const brand = placeBrands.find(item => item.title === place.titleEN);
          const cover = placeCardCovers[place.id] || venuePhotoUrl(place);
          const fallback = brand ? `<img class="place-category-brand" src="assets/brands/${brand.id}.${['carrefour', 'agrohub', 'goodwill', 'zoommer', 'alta', 'spar', 'europroduct'].includes(brand.id) ? 'svg' : 'png'}" alt="" loading="lazy">` : `<span class="material-symbols-rounded" aria-hidden="true">place</span>`;
          const title = currentLanguage === 'ge' ? place.titleGE : place.titleEN;
          const address = currentLanguage === 'ge' ? place.addressGE : place.addressEN;
          const featureBadges = renderPlaceAccessFeatures(place);
          return `<div class="place-category-card" data-place-id="${place.id}" id="place-card-${place.id}"><button type="button" class="place-category-open" aria-label="${escapeCategoryText(title)}"><span class="place-category-media">${cover ? `<img src="${cover}" alt="" loading="lazy" decoding="async">` : fallback}</span><span class="place-category-card-title">${escapeCategoryText(title)}</span><span class="place-category-card-address">${escapeCategoryText(address)}</span></button>${window.imvSensoryVenueBadge ? window.imvSensoryVenueBadge(place) : ''}${featureBadges ? `<span class="place-category-features">${featureBadges}</span>` : ''}${place.category==='parking'?`<span style="font-size:12px;padding:0 10px 10px;color:var(--primary)">${escapeCategoryText(parkingSpacesLabel(place))}</span>`:''}${canRequestPlaceCompanion(place)?`<button type="button" class="place-category-companion" aria-label="${currentLanguage === 'ge' ? 'მეგზურის მოთხოვნა' : 'Request a companion'}"><span class="material-symbols-rounded" aria-hidden="true">volunteer_activism</span><span>${currentLanguage === 'ge' ? 'მეგზურის მოთხოვნა' : 'Request a companion'}</span></button>`:""}</div>`;
        }).join('')}</div></section>`;
      }).join('');
    }

    // Attach scroll listener to sidebar for infinite scroll batches
    function setupInfiniteScrollListener(listContainer) {
      listContainer.onscroll = () => {
        if (isGroupedPlacesView()) return;
        if (listContainer.scrollTop + listContainer.clientHeight >= listContainer.scrollHeight - 200) {
          if (renderedPlacesCount < currentFilteredPlaces.length) {
            const nextBatch = currentFilteredPlaces.slice(renderedPlacesCount, renderedPlacesCount + 40);
            renderedPlacesCount += 40;

            const injected = listContainer.querySelector('[data-map-selection-injected]');
            if (injected && nextBatch.some(place => String(place.id) === injected.dataset.placeId)) {
              injected.remove();
            }
            
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = nextBatch.map(place => renderPlaceCardHtml(place)).join('');
            while (tempDiv.firstChild) {
              listContainer.appendChild(tempDiv.firstChild);
            }
          }
        }
      };
    }

    // Render Places list and Map markers
    function renderPlaces() {
      window.renderPlaces = renderPlaces;
      // If in volunteer mode, places list displays active volunteer requests instead
      if (isVolunteerMode) {
        updateVisibleMarkers();
        renderVolunteerRequests();
        return;
      }

      const listContainer = document.getElementById('places-list');
      if (!listContainer) return;
      listContainer.classList.toggle('category-grid-view', activeCategory !== 'all' || !!activePlaceBrand);
      listContainer.classList.toggle('category-selected-view', activeCategory !== 'all');
      if (!listContainer.dataset.categoryBound) {
        listContainer.addEventListener('click', event => {
          if (event.target.closest('[data-category-back]')) {
            selectCategory('all');
            listContainer.scrollTop = categoryBrowseScrollTop;
            return;
          }
          const scrollButton = event.target.closest('[data-category-scroll]');
          if (scrollButton) {
            const row = scrollButton.closest('.place-category-section')?.querySelector('.place-category-row');
            slidePlaceRow(row, Number(scrollButton.dataset.categoryScroll));
            return;
          }
          const categoryButton = event.target.closest('[data-category-all]');
          if (categoryButton) {
            showFlatPlacesForMapSelection = false;
            categoryBrowseScrollTop = listContainer.scrollTop;
            selectCategory(categoryButton.dataset.categoryAll, true);
            listContainer.scrollTop = 0;
            return;
          }
          const tile = event.target.closest('.place-category-card[data-place-id]');
          if (tile && event.target.closest('.place-category-companion')) {
            openRequestCompanionModal(Number(tile.dataset.placeId));
            return;
          }
          if (tile) openPlaceDetails(Number(tile.dataset.placeId));
        });
        listContainer.dataset.categoryBound = 'true';
      }

      // If places database is still loading, show animated skeleton loader
      if (typeof places === 'undefined' || !places || places.length === 0) {
        listContainer.innerHTML = `
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px 20px; gap: 12px; color: var(--text-light); font-family: var(--font-firago);">
            <div class="typing-dots" style="margin-bottom: 4px;"><span></span><span></span><span></span></div>
            <span style="font-size: 0.82rem;">${currentLanguage === 'en' ? 'Loading accessible places...' : 'იტვირთება ადაპტირებული ობიექტები...'}</span>
          </div>
        `;
        return;
      }

      preparePlaceCities();
      renderPlaceBrands();
      loadPlaceCardCovers();
      const filtered = getFilteredPlaces();
      currentFilteredPlaces = filtered;
      
      // Clear markers
      Object.keys(markersOnScreen).forEach(id => {
        if (markersOnScreen[id]) markersOnScreen[id].remove();
      });
      placeMarkers = {};
      markersOnScreen = {};

      if (filtered.length === 0) {
        updateVisibleMarkers();
        listContainer.innerHTML = `
          <div class="no-results">
            <svg aria-hidden="true" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
            <p>${t[currentLanguage].noResults}</p>
          </div>
        `;
        return;
      }

      if (isGroupedPlacesView()) {
        listContainer.innerHTML = renderPlaceCategorySections(filtered);
        let renderedSections = 4;
        listContainer.onscroll = () => {
          if (!isGroupedPlacesView() || listContainer.scrollTop + listContainer.clientHeight < listContainer.scrollHeight - 400) return;
          const nextSections = renderPlaceCategorySections(currentFilteredPlaces, renderedSections);
          if (!nextSections) {
            listContainer.onscroll = null;
            return;
          }
          listContainer.insertAdjacentHTML('beforeend', nextSections);
          renderedSections += 4;
        };
        updateVisibleMarkers();
        return;
      }

      // Reset scroll rendering batch size
      renderedPlacesCount = 40;
      const initialBatch = filtered.slice(0, renderedPlacesCount);
      listContainer.innerHTML = (categoryBrowseOrigin ? `<button type="button" class="place-category-back" data-category-back><span aria-hidden="true">←</span> ${currentLanguage === 'ge' ? 'უკან კატეგორიებზე' : 'Back to categories'}</button>` : '') + initialBatch.map(place => renderPlaceCardHtml(place)).join('');
      
      // Setup infinite scroll
      setupInfiniteScrollListener(listContainer);

      // Render visible Map Markers
      updateVisibleMarkers();
    }

    let activePopup = null;
    let placePopupRevision = 0;
    window.clearPlaceMapSelection = function() {
      placePopupRevision++;
      activePopup?.remove();activePopup=null;
      closeMobilePlacePreview();
      activePlaceId=null;
      document.querySelectorAll('.place-card.active').forEach(card=>card.classList.remove('active'));
      updateSelectedPin();
    };
    function keepDesktopPlacePopupVisible(popup, immediate = true) {
      if (window.innerWidth <= 768 || !popup || !map) return;
      let frame = 0;
      const fit = () => {
        frame = 0;
        if (window.innerWidth <= 768 || !popup.isOpen()) return;
        const element = popup.getElement();
        const content = element.querySelector('.mapboxgl-popup-content');
        const area = map.getContainer().getBoundingClientRect();
        const bounds = { left: Math.max(0, area.left) + 16, right: Math.min(innerWidth, area.right) - 16, top: Math.max(0, area.top) + 16, bottom: Math.min(innerHeight, area.bottom) - 16 };
        const visibleRect = selector => {
          const node = document.querySelector(selector);
          if (!node || getComputedStyle(node).visibility === 'hidden' || getComputedStyle(node).display === 'none') return null;
          const rect = node.getBoundingClientRect();
          return rect.width && rect.height ? rect : null;
        };
        for (const selector of ['#apple-desktop-rail', '.desktop-left-column', '.place-details-panel']) {
          const rect = visibleRect(selector);
          if (rect && rect.right > bounds.left && rect.left < bounds.right && rect.bottom > bounds.top && rect.top < bounds.bottom) bounds.left = Math.max(bounds.left, rect.right + 16);
        }
        const toolbar = visibleRect('#map-floating-filter-bar');
        if (toolbar && toolbar.bottom > bounds.top) bounds.top = toolbar.bottom + 16;
        const modeSwitch = visibleRect('#apple-map-mode-pill-container');
        if (modeSwitch && modeSwitch.top < bounds.bottom) bounds.bottom = modeSwitch.top - 16;
        if (bounds.right <= bounds.left || bounds.bottom <= bounds.top) return;
        const card = content.querySelector('.desktop-pin-card');
        if (card) {
          card.style.width = Math.min(270, Math.max(0, bounds.right - bounds.left - 36)) + 'px';
          card.style.minWidth = '0';
        }
        popup.setMaxWidth((bounds.right - bounds.left) + 'px');
        content.style.maxHeight = Math.max(0, bounds.bottom - bounds.top - 10) + 'px';
        content.style.overflowY = content.scrollHeight > bounds.bottom - bounds.top - 10 ? 'auto' : 'visible';
        const rect = element.getBoundingClientRect();
        const shiftX = rect.left < bounds.left ? bounds.left - rect.left : rect.right > bounds.right ? bounds.right - rect.right : 0;
        const shiftY = rect.top < bounds.top ? bounds.top - rect.top : rect.bottom > bounds.bottom ? bounds.bottom - rect.bottom : 0;
        if (Math.abs(shiftX) > 1 || Math.abs(shiftY) > 1) map.panBy([-shiftX, -shiftY], { duration: immediate ? 0 : 250, essential: true });
      };
      const schedule = () => { if (!frame) frame = requestAnimationFrame(fit); };
      const observer = new ResizeObserver(schedule);
      observer.observe(popup.getElement());
      window.addEventListener('resize', schedule);
      map.on('moveend', schedule);
      popup.on('close', () => { observer.disconnect(); window.removeEventListener('resize', schedule); map.off('moveend', schedule); if (frame) cancelAnimationFrame(frame); });
      if (immediate) fit();
      else schedule();
    }
    let markersOnScreen = {};
    let lastMarkerSource = null;
    let lastMarkerKey = null;
    let lastSelectedPinSource = null;
    let lastSelectedPinKey = null;

    function updateSelectedPin(filtered = currentFilteredPlaces) {
      if (!map) return;
      const selectedSource = map.getSource('selected-place-src');
      if (!selectedSource) return;
      const selectedId = window.tourismMapMode ? window.imvTourismSelectedPlaceId : activePlaceId;
      const selected = selectedId == null ? null : filtered.find(place => Number(place.id) === Number(selectedId));
      const selectedKey = selected ? `${selected.id}:${selected.category}:${selected.lat}:${selected.lng}` : '';
      if (selectedSource === lastSelectedPinSource && selectedKey === lastSelectedPinKey) return;
      // A new selected-pin source is already empty; avoid retessellating the places layer.
      if (!selected && selectedSource !== lastSelectedPinSource) {
        lastSelectedPinSource = selectedSource;
        lastSelectedPinKey = selectedKey;
        return;
      }
      selectedSource.setData({
        type: 'FeatureCollection',
        features: selected ? [{
          type: 'Feature',
          properties: { id: selected.id, category: selected.category },
          geometry: { type: 'Point', coordinates: [selected.lng, selected.lat] }
        }] : []
      });
      if (map.getLayer('unclustered-point')) {
        map.setFilter('unclustered-point', ['!=', ['get', 'id'], selected ? selected.id : -1]);
      }
      lastSelectedPinSource = selectedSource;
      lastSelectedPinKey = selectedKey;
    }

    function updateVisibleMarkers() {
      if (!map) return;
      const source = map.getSource('places-src');
      if (!source) return;

      const filtered = isVolunteerMode
        ? (window.imvParkingPinsEnabled===true?places.filter(place=>place.category==='parking'):[])
        : window.tourismMapMode ? (window.imvTourismMapPlaces||[])
        : getFilteredPlaces().filter(place=>place.category!=='parking'||window.imvParkingPinsEnabled===true);
      const markerKey = filtered.map(place => `${place.id}:${place.category}:${place.lat}:${place.lng}`).join('|');
      if (source === lastMarkerSource && markerKey === lastMarkerKey) {
        updateSelectedPin(filtered);
        return;
      }

      const geojson = {
        type: 'FeatureCollection',
        features: filtered.map(place => ({
          type: 'Feature',
          properties: {
            id: place.id,
            category: place.category
          },
          geometry: {
            type: 'Point',
            coordinates: [place.lng, place.lat]
          }
        }))
      };

      source.setData(geojson);
      lastMarkerSource = source;
      lastMarkerKey = markerKey;
      updateSelectedPin(filtered);
    }

    function updateVisibleMarkersHTML() {
      // Direct WebGL layer automatically handles GPU rendering during pan/zoom
    }

    function closeMobilePlacePreview(clearSelection = false) {
      document.getElementById('mobile-place-preview')?.remove();
      if (clearSelection && window.innerWidth <= 768) {
        activePlaceId = null;
        updateSelectedPin();
      }
    }

    function showMobilePlacePreview(sourcePlace) {
      if (window.innerWidth > 768) return false;
      const id = Number(sourcePlace?.id);
      if (!Number.isInteger(id)) return false;
      const place = places.find(item => Number(item.id) === id) || sourcePlace;
      const isGe = currentLanguage === 'ge';
      const placeTitle = (isGe ? place.titleGE || place.titleEN : place.titleEN || place.titleGE) || '';
      const title = escapeCategoryText(placeTitle);
      const address = escapeCategoryText((isGe ? place.addressGE || place.addressEN : place.addressEN || place.addressGE) || '');
      const cover = placeCardCovers[id] || venuePhotoUrl(place);
      const features = renderPlaceAccessFeatures(place);
      const saved = isPlaceSaved(id);
      const preview = document.createElement('section');
      preview.id = 'mobile-place-preview';
      preview.className = 'mobile-place-preview';
      preview.dataset.placeId = String(id);
      preview.setAttribute('aria-label', title);
      preview.innerHTML = `
        <button type="button" class="mobile-place-preview-close" data-preview-action="close" aria-label="${isGe ? 'დახურვა' : 'Close'}">×</button>
        <button type="button" class="mobile-place-preview-photo" data-preview-action="details" aria-label="${isGe ? 'ობიექტის დეტალურად ნახვა' : 'View place details'}: ${title}">${cover ? `<img src="${cover}" alt="" loading="lazy" decoding="async">` : '<span class="material-symbols-rounded" aria-hidden="true">image</span>'}</button>
        <div class="mobile-place-preview-content">
          <div class="mobile-place-preview-top">
            <button type="button" class="mobile-place-preview-title" data-preview-action="details">${title}</button>
            <div class="mobile-place-preview-actions">
              <button type="button" data-preview-action="route" title="${isGe ? 'მარშრუტი' : 'Route'}" aria-label="${isGe ? 'მარშრუტი' : 'Route'}"><span class="material-symbols-rounded" aria-hidden="true">directions</span></button>
              <button type="button" data-preview-action="save" aria-pressed="${saved}" title="${isGe ? 'შენახვა' : 'Save'}" aria-label="${isGe ? 'შენახვა' : 'Save'}"><span class="material-symbols-rounded" aria-hidden="true">${saved ? 'bookmark' : 'bookmark_border'}</span></button>
              <button type="button" data-preview-action="share" aria-expanded="false" aria-controls="mobile-place-preview-share-menu" title="${isGe ? 'გაზიარება' : 'Share'}" aria-label="${isGe ? 'გაზიარება' : 'Share'}"><span class="material-symbols-rounded" aria-hidden="true">ios_share</span></button>
            </div>
          </div>
          <span class="mobile-place-preview-address" title="${address}">${address || (isGe ? 'მისამართი მითითებული არ არის' : 'Address unavailable')}</span>
          <span class="mobile-place-preview-status${place.verified ? ' verified' : ''}"><span class="material-symbols-rounded" aria-hidden="true">${place.verified ? 'verified' : 'info'}</span>${place.verified ? (isGe ? 'ვერიფიცირებული' : 'Verified') : (isGe ? 'ვერიფიკაცია არ აქვს' : 'Not verified')}</span>
          <div class="mobile-place-preview-features" aria-label="${isGe ? 'ადაპტაციის ტიპები' : 'Accessibility features'}">${features || `<span class="mobile-place-preview-no-features">${isGe ? 'ადაპტაციის მონაცემები ჯერ არ არის' : 'No accessibility details yet'}</span>`}</div>
        </div>
        <div class="mobile-place-preview-footer">
          <button type="button" class="mobile-place-preview-details" data-preview-action="details">${isGe ? 'დეტალურად ნახვა' : 'View details'}</button>
          ${canRequestPlaceCompanion(place)?`<button type="button" class="mobile-place-preview-companion" data-preview-action="companion"><span class="material-symbols-rounded" aria-hidden="true">volunteer_activism</span>${isGe ? 'მეგზურის მოთხოვნა' : 'Request a companion'}</button>`:""}
        </div>
        <div class="mobile-place-preview-share-menu" id="mobile-place-preview-share-menu" hidden>
          <button type="button" data-preview-action="facebook"><span class="mobile-place-preview-social-facebook" aria-hidden="true">f</span>Facebook</button>
          <button type="button" data-preview-action="whatsapp"><svg class="mobile-place-preview-whatsapp" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>WhatsApp</button>
          <button type="button" data-preview-action="copy"><span class="material-symbols-rounded" aria-hidden="true">link</span>${isGe ? 'ბმულის კოპირება' : 'Copy link'}</button>
        </div>`;
      preview.addEventListener('click', event => {
        const button = event.target.closest('[data-preview-action]');
        if (!button) return;
        const action = button.dataset.previewAction;
        const shareMenu = preview.querySelector('.mobile-place-preview-share-menu');
        const shareButton = preview.querySelector('[data-preview-action="share"]');
        if (action === 'share') {
          shareMenu.hidden = !shareMenu.hidden;
          shareButton.setAttribute('aria-expanded', String(!shareMenu.hidden));
          return;
        }
        if (action === 'facebook' || action === 'whatsapp' || action === 'copy') {
          const url = `${window.location.origin}${window.location.pathname}?place=${id}`;
          if (action === 'facebook') window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank', 'noopener,noreferrer');
          if (action === 'whatsapp') window.open(`https://wa.me/?text=${encodeURIComponent(`${placeTitle} ${url}`)}`, '_blank', 'noopener,noreferrer');
          if (action === 'copy') {
            const copyLink = navigator.clipboard?.writeText ? navigator.clipboard.writeText(url) : Promise.reject();
            copyLink.then(() => showToast(isGe ? 'ბმული დაკოპირებულია' : 'Link copied', 'success'))
              .catch(() => showToast(isGe ? 'ბმულის კოპირება ვერ მოხერხდა' : 'Could not copy link', 'error'));
          }
          shareMenu.hidden = true;
          shareButton.setAttribute('aria-expanded', 'false');
          return;
        }
        shareMenu.hidden = true;
        shareButton.setAttribute('aria-expanded', 'false');
        if (action === 'close') closeMobilePlacePreview(true);
        if (action === 'save') {
          toggleSavePlace(id, event);
          const isSaved = isPlaceSaved(id);
          button.setAttribute('aria-pressed', String(isSaved));
          button.querySelector('.material-symbols-rounded').textContent = isSaved ? 'bookmark' : 'bookmark_border';
        }
        if (action === 'details' || action === 'route' || action === 'companion') {
          closeMobilePlacePreview();
          if (action === 'details') openPlaceDetails(id);
          if (action === 'route') startAccessibleRoute(id);
          if (action === 'companion') openRequestCompanionModal(id);
        }
      });
      closeMobilePlacePreview();
      document.body.appendChild(preview);
      return true;
    }

    window.closeMobilePlacePreview = closeMobilePlacePreview;

    // Helper to generate dynamic popup HTML content
    function createPopupContent(place) {
      // Lazy transliterate Georgian titles and addresses to English on render
      if (currentLanguage === 'en') {
        if (place.addressGE && (!place.addressEN || place.addressEN === place.addressGE || /[ა-ჰ]/.test(place.addressEN))) {
          place.addressEN = transliterateGeorgianToEnglish(place.addressGE);
        }
        if (place.titleGE && (!place.titleEN || place.titleEN === place.titleGE || /[ა-ჰ]/.test(place.titleEN))) {
          place.titleEN = transliterateGeorgianToEnglish(place.titleGE);
        }
      }

      const title = currentLanguage === 'ge' ? place.titleGE : place.titleEN;
      const address = currentLanguage === 'ge' ? place.addressGE : place.addressEN;
      const catKey = 'cat' + place.category.charAt(0).toUpperCase() + place.category.slice(1);
      const catLabel = t[currentLanguage][catKey] || (place.category==='parking'?(currentLanguage==='ge'?'შშმპ პარკირება':'Accessible parking'):place.category) || '';
      const cleanCatLabel = getCategoryLabelWithoutEmoji(catLabel);
      const config = categoryConfig[place.category] || { color: '#6b7280', emoji: '🏢' };

      const popupFeaturesHtml = (place.features || []).map(f => {
        let iconName = 'accessible';
        let labelGe = 'პანდუსი';
        let labelEn = 'Ramp';
        if (f === 'wheelchair') {
          labelGe = 'ეტლით ხელმისაწვდომი';
          labelEn = 'Wheelchair accessible';
        } else if (f === 'toilet') {
          iconName = 'wc';
          labelGe = 'საპირფარეშო';
          labelEn = 'Accessible WC';
        } else if (f === 'parking') {
          iconName = 'local_parking';
          labelGe = 'პარკინგი';
          labelEn = 'Parking';
        } else if (f === 'seating') {
          iconName = 'chair';
          labelGe = 'ადაპტირებული დასაჯდომი';
          labelEn = 'Accessible seating';
        } else if (f === 'braille') {
          iconName = 'braille';
          labelGe = 'ბრაილი';
          labelEn = 'Braille';
        } else if (f === 'path') {
          iconName = 'route';
          labelGe = 'ბილიკი';
          labelEn = 'Accessible Path';
        }
        const lbl = currentLanguage === 'ge' ? labelGe : labelEn;
        if (window.innerWidth > 768) {
          return `<span class="popup-feature-badge accessible" role="img" tabindex="0" aria-label="${lbl}" title="${lbl}" style="display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; padding: 0; border: 0;">${accessibilityIcon(f, 20)}</span>`;
        }
        return `<span class="popup-feature-badge accessible" title="${lbl}">${accessibilityIcon(f, 14)} ${lbl}</span>`;
      }).join(' ');

      const popupDistanceHtml = (place.distance !== undefined) ? `
        <span class="popup-feature-badge" style="background-color: rgba(37, 99, 235, 0.08); color: #2563eb; font-weight: 400;">
          <img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> ${place.distance < 1 
            ? Math.round(place.distance * 1000) + (currentLanguage === 'ge' ? ' მ' : ' m')
            : place.distance.toFixed(1) + (currentLanguage === 'ge' ? ' კმ' : ' km')}
        </span>
      ` : '';

      const popupVerifiedHtml = place.verified ? `
        <div class="verified-badge" style="margin-top: 4px; margin-bottom: 4px;" title="${currentLanguage === 'ge' ? 'ვერიფიცირებულია Inclusive Hub-ის მიერ' : 'Verified by Inclusive Hub'}">
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="color: #22c55e; margin-right: 2px;"><polyline points="20 6 9 17 4 12"/></svg>
          <span>${currentLanguage === 'ge' ? 'ვერიფიცირებული' : 'Verified'}</span>
        </div>
      ` : '';

      const reviews = getPlaceAccessibilityDetails(place);
      const rampPercent = reviews.rampTotal > 0 ? Math.round((reviews.ramp / reviews.rampTotal) * 100) : null;
      const toiletPercent = reviews.toiletTotal > 0 ? Math.round((reviews.toilet / reviews.toiletTotal) * 100) : null;
      const spacePercent = reviews.spaceTotal > 0 ? Math.round((reviews.space / reviews.spaceTotal) * 100) : null;

      const openStatus = checkIfOpen(place);
      const popupStatusHtml = openStatus.open === null ? '' : `
        <div style="display: flex; align-items: center; gap: 6px; margin: 4px 0;">
          <span class="status-badge ${openStatus.open ? 'open' : 'closed'}" style="
            padding: 2px 6px;
            border-radius: 20px;
            font-size: 0.65rem;
            font-weight: 400;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            line-height: 1;
            background-color: ${openStatus.open ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)'};
            color: ${openStatus.open ? '#22c55e' : '#ef4444'};
            border: 1px solid ${openStatus.open ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'};
          ">
            <span style="width: 5px; height: 5px; border-radius: 50%; background-color: ${openStatus.open ? '#22c55e' : '#ef4444'}; display: inline-block;"></span>
            ${openStatus.open ? (currentLanguage === 'ge' ? 'ღიაა' : 'Open') : (currentLanguage === 'ge' ? 'დაკეტილია' : 'Closed')}
          </span>
          <span style="font-size: 0.68rem; color: var(--text-light); font-family: var(--font-firago);">${openStatus.text}</span>
        </div>
      `;

      if (window.innerWidth > 768) {
        loadPlaceCardCovers();
        const cover = placeCardCovers[place.id] || venuePhotoUrl(place);
        return `<div class="desktop-pin-card" data-place-id="${place.id}">
          ${cover ? `<button type="button" class="desktop-pin-photo-button" onclick="openPlaceDetails(${place.id})" aria-label="${currentLanguage === 'ge' ? 'ობიექტის დეტალურად ნახვა' : 'View place details'}"><img class="desktop-pin-photo" src="${cover}" alt="" decoding="async"></button>` : ''}
          <div class="desktop-pin-heading">
            <h3>${title}</h3>
          </div>
          <div class="desktop-pin-toolbar">
            <div class="desktop-pin-features">${popupFeaturesHtml}</div>
            ${openStatus.open === null ? '' : `<span class="desktop-pin-status ${openStatus.open ? 'is-open' : 'is-closed'}"><span aria-hidden="true"></span>${openStatus.open ? (currentLanguage === 'ge' ? 'ღიაა' : 'Open') : (currentLanguage === 'ge' ? 'დაკეტილია' : 'Closed')}</span>`}
          </div>
          <div class="desktop-pin-address">${address}</div>
          ${popupVerifiedHtml}
          ${popupDistanceHtml ? `<div class="desktop-pin-distance">${popupDistanceHtml}</div>` : ''}
          <button type="button" class="desktop-pin-details" onclick="openPlaceDetails(${place.id})">
            <span class="desktop-pin-details-symbol"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3"></rect><path d="M9 4v16M13 9h3M13 13h3"></path></svg></span>
            <span>${currentLanguage === 'ge' ? 'დეტალურად ნახვა' : 'View details'}</span>
          </button>
          <div class="desktop-pin-secondary">
            <button type="button" class="desktop-pin-save" aria-pressed="${isPlaceSaved(place.id)}" data-save-place-id="${place.id}" onclick="toggleSavePlace(${place.id}, event)" title="${isPlaceSaved(place.id) ? (currentLanguage === 'ge' ? 'შენახულია' : 'Saved') : (currentLanguage === 'ge' ? 'შენახვა' : 'Save')}" aria-label="${currentLanguage === 'ge' ? 'ობიექტის შენახვა' : 'Save place'}">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 4h12v17l-6-4-6 4z"></path></svg>
            </button>
            <button type="button" onclick="startAccessibleRoute(${place.id})"><span class="material-symbols-rounded" aria-hidden="true">directions</span><span>${currentLanguage === 'ge' ? 'მარშრუტი' : 'Route'}</span></button>
            ${canRequestPlaceCompanion(place)?`<button type="button" onclick="openRequestCompanionModal(${place.id})"><span class="material-symbols-rounded" aria-hidden="true">volunteer_activism</span><span>${currentLanguage === 'ge' ? 'მეგზურის მოთხოვნა' : 'Request companion'}</span></button>`:""}
          </div>
        </div>`;
      }

      return `
        <div style="font-family: var(--font-firago); min-width: 220px; max-width: 280px;">
          ${popupVerifiedHtml ? '<div style="margin-bottom: 4px;">' + popupVerifiedHtml + '</div>' : ''}
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 2px;">
            <div class="popup-title" style="margin: 0; flex: 1;">${title}</div>
            <button data-save-place-id="${place.id}" onclick="toggleSavePlace(${place.id}, event)" title="${isPlaceSaved(place.id) ? (currentLanguage === 'ge' ? 'შენახულია' : 'Saved') : (currentLanguage === 'ge' ? 'შენახვა' : 'Save')}" style="background: none; border: none; cursor: pointer; padding: 0; line-height: 1; flex-shrink: 0;">
              <img src="assets/fci/bookmark.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block; filter: ${isPlaceSaved(place.id) ? 'none' : 'grayscale(100%) opacity(0.45)'};" alt="" />
            </button>
          </div>
          <div class="popup-address">
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"/><circle cx="12" cy="10" r="3"/></svg>
            <span>${address}</span>
          </div>
          <div class="popup-features">
            ${popupDistanceHtml}
            ${popupFeaturesHtml}
          </div>
          ${Number.isFinite(Number(place.rating)) && place.rating !== null ? `<div style="display: flex; align-items: center; gap: 4px; margin-top: 8px; font-size: 0.8rem; font-weight: 400; color: #eab308;">★ <span style="color: var(--text);">${Number(place.rating).toFixed(1)}</span></div>` : ''}

          <!-- Accessibility Breakdown -->
          <div class="accessibility-breakdown" style="margin-top: 8px; border-top: 1px dashed var(--border); padding-top: 8px; font-size: 0.72rem; display: flex; flex-direction: column; gap: 4px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="display: inline-flex; align-items: center; gap: 4px;"><span class="a11y-icon" aria-hidden="true" style="font-size: 14px; color: #0284c7;" data-a11y-icon="wheelchair"></span> ${currentLanguage === 'ge' ? 'პანდუსი / შესასვლელი' : 'Entrance / Ramp'}</span>
              <strong style="color: ${rampPercent === null ? 'var(--text-light)' : rampPercent >= 70 ? '#22c55e' : rampPercent >= 40 ? '#eab308' : '#ef4444'}">${rampPercent === null ? (currentLanguage === 'ge' ? 'უცნობია' : 'Unknown') : rampPercent + '%'}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; color: #0284c7;">wc</span> ${currentLanguage === 'ge' ? 'საპირფარეშო' : 'Restroom'}</span>
              <strong style="color: ${toiletPercent === null ? 'var(--text-light)' : toiletPercent >= 70 ? '#22c55e' : toiletPercent >= 40 ? '#eab308' : '#ef4444'}">${toiletPercent === null ? (currentLanguage === 'ge' ? 'უცნობია' : 'Unknown') : toiletPercent + '%'}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; color: #0284c7;">chair</span> ${currentLanguage === 'ge' ? 'შიდა სივრცე' : 'Interior Space'}</span>
              <strong style="color: ${spacePercent === null ? 'var(--text-light)' : spacePercent >= 70 ? '#22c55e' : spacePercent >= 40 ? '#eab308' : '#ef4444'}">${spacePercent === null ? (currentLanguage === 'ge' ? 'უცნობია' : 'Unknown') : spacePercent + '%'}</strong>
            </div>
          </div>

          <div style="margin-top: 10px; display: flex; flex-direction: column; gap: 6px; width: 100%;">
            <button onclick="openPlaceDetails(${place.id})" class="btn-action" style="width: 100%; padding: 7px 12px; border: 1px solid var(--border); background: var(--surface, white); color: var(--text); border-radius: 10px; cursor: pointer; font-family: var(--font-firago); height: 34px;">${currentLanguage === 'ge' ? 'ობიექტის დეტალები' : 'Place details'}</button>
            <div style="display: flex; gap: 6px; width: 100%;">
              <button onclick="startAccessibleRoute(${place.id})" class="btn-action" style="padding: 7px 10px; font-size: 0.74rem; border: none; background: #0284c7; color: white; display: flex; align-items: center; justify-content: center; gap: 4px; border-radius: 10px; cursor: pointer; font-family: var(--font-firago); height: 34px; font-weight: 400; box-sizing: border-box; flex: 1; margin: 0;">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px;">directions</span> <span>${currentLanguage === 'ge' ? 'მარშრუტი' : 'Route'}</span>
              </button>
              <button onclick="openReviewModal(${place.id})" class="btn-action" style="padding: 6px 10px; font-size: 0.72rem; border: 1.5px solid var(--primary); background: transparent; color: var(--primary); display: flex; align-items: center; justify-content: center; gap: 4px; border-radius: 10px; cursor: pointer; font-family: var(--font-firago); height: 34px; box-sizing: border-box; flex: 1; margin: 0;">
                <img src="assets/fci/document.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> <span>${currentLanguage === 'ge' ? 'შეფასება' : 'Rate'}</span>
              </button>
            </div>
            ${canRequestPlaceCompanion(place)?`<button onclick="openRequestCompanionModal(${place.id})" class="btn-action" style="width: 100%; padding: 7px 12px; font-size: 0.76rem; border: none; background: #22c55e; color: white; display: flex; align-items: center; justify-content: center; gap: 6px; border-radius: 10px; cursor: pointer; font-family: var(--font-firago); height: 36px; font-weight: 400; box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3); box-sizing: border-box; margin: 0;">
              <img src="assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> <span>${currentLanguage === 'ge' ? 'მეგზურის მოთხოვნა' : 'Request Companion'}</span>
            </button>`:""}
          </div>
        </div>
      `;
    }

    function revealSelectedPlaceCard() {
      const list = document.getElementById('places-list');
      const card = list?.querySelector(`#place-card-${activePlaceId}`);
      if (!list?.clientHeight || !card) return;
      const row = card.closest('.place-category-row');
      if (row) row.scrollLeft += card.getBoundingClientRect().left - row.getBoundingClientRect().left - 4;
      const listBounds = list.getBoundingClientRect();
      const cardBounds = card.getBoundingClientRect();
      if (cardBounds.top < listBounds.top || cardBounds.bottom > listBounds.bottom) {
        list.scrollTop += cardBounds.top - listBounds.top - 8;
      }
    }

    // Show the selected card immediately, without rebuilding the whole list or all map markers.
    function selectPlaceFromMapPin(placeId) {
      activePlaceId = Number(placeId);
      if (window.innerWidth > 768) {
        updateSelectedPin();
        return;
      }
      const list = document.getElementById('places-list');
      if (list && isGroupedPlacesView()) {
        showFlatPlacesForMapSelection = true;
        renderedPlacesCount = 40;
        list.classList.remove('category-grid-view');
        list.innerHTML = currentFilteredPlaces.slice(0, renderedPlacesCount).map(renderPlaceCardHtml).join('');
        list.scrollTop = 0;
        setupInfiniteScrollListener(list);
      }
      list?.querySelector('[data-map-selection-injected]')?.remove();
      list?.querySelector('.place-card.active, .place-category-card.active')?.classList.remove('active');
      let card = list?.querySelector(`#place-card-${activePlaceId}`);
      if (list && !card) {
        const place = places.find(item => Number(item.id) === activePlaceId);
        if (place) {
          const backButton = list.querySelector('[data-category-back]');
          if (backButton) backButton.insertAdjacentHTML('afterend', renderPlaceCardHtml(place));
          else list.insertAdjacentHTML('afterbegin', renderPlaceCardHtml(place));
          card = list.querySelector(`#place-card-${activePlaceId}`);
        }
        if (card) {
          card.dataset.mapSelectionInjected = 'true';
          card.dataset.placeId = String(activePlaceId);
        }
      }
      card?.classList.add('active');
      revealSelectedPlaceCard();
      updateSelectedPin();
    }

    // Focus on specific place on card click
    function focusPlace(placeId, lat, lng, openPopup) {
      const popupRevision = ++placePopupRevision;
      if (window.companionMapPickActive && typeof window.selectCompanionPlaceFromMap === 'function') {
        window.selectCompanionPlaceFromMap(placeId);
        return;
      }
      const _targetPl = (typeof places !== 'undefined' ? places : []).find(p => p.id === placeId);
      if (_targetPl) {
        if (lat === undefined || lat === null) lat = _targetPl.lat;
        if (lng === undefined || lng === null) lng = _targetPl.lng;
      }
      // Update previously active marker to normal style
      if (activePlaceId && placeMarkers[activePlaceId]) {
        const prevPlace = places.find(p => p.id === activePlaceId);
        if (prevPlace) {
          updateMapboxMarkerStyle(placeMarkers[activePlaceId], prevPlace, false);
        }
      }

      activePlaceId = placeId;
      // Update only the selected pin instead of rebuilding every map feature.
      updateSelectedPin();
      
      // Update active card styling
      document.querySelectorAll('.place-card').forEach(card => card.classList.remove('active'));
      
      let activeCard = document.getElementById(`place-card-${placeId}`);
      if (!activeCard) {
        const idx = currentFilteredPlaces.findIndex(p => p.id === placeId);
        if (idx !== -1 && idx >= renderedPlacesCount) {
          renderedPlacesCount = Math.min(currentFilteredPlaces.length, idx + 20);
          const batch = currentFilteredPlaces.slice(0, renderedPlacesCount);
          const listContainer = document.getElementById('places-list');
          listContainer.innerHTML = batch.map(place => renderPlaceCardHtml(place)).join('');
          setupInfiniteScrollListener(listContainer);
          activeCard = document.getElementById(`place-card-${placeId}`);
        }
      }
      
      if (activeCard) {
        activeCard.classList.add('active');
        if (window.innerWidth > 768 || isMobileListView) {
          activeCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }

      // Update new active marker to selected style
      if (placeMarkers[placeId]) {
        const newPlace = places.find(p => p.id === placeId);
        if (newPlace) {
          updateMapboxMarkerStyle(placeMarkers[placeId], newPlace, true);
        }
      }

      // Fly to coordinates & Open popup
      const place = places.find(p => p.id === placeId);
      if (place) {
        const markerSize = activePlaceId === placeId ? 42 : 34;

        if (window.innerWidth <= 768) {
          map.flyTo({
            center: [lng, lat],
            zoom: openPopup ? 16 : Math.max(map.getZoom(), 15),
            essential: true,
            duration: openPopup ? 1000 : 600,
            padding: { bottom: 230 }
          });
          if (activePopup) activePopup.remove();
          showMobilePlacePreview(place);
        } else if (openPopup) {
          // Triggered by sidebar card click: Fly to it and open popup
          map.flyTo({
            center: [lng, lat],
            zoom: 16,
            essential: true,
            duration: 1000,
            padding: { bottom: window.innerWidth <= 768 ? 160 : 0 }
          });
          setTimeout(() => {
            if (popupRevision !== placePopupRevision) return;
            if (activePopup) activePopup.remove();
            activePopup = new mapboxgl.Popup({
              offset: [0, -markerSize],
              anchor: 'bottom',
              closeOnClick: true
            })
            .setLngLat([lng, lat])
            .setHTML(createPopupContent(place))
            .addTo(map);
            keepDesktopPlacePopupVisible(activePopup);
          }, 1100);
        } else {
          // Triggered by direct marker click on map: center and open popup immediately
          map.flyTo({
            center: [lng, lat],
            zoom: Math.max(map.getZoom(), 15),
            essential: true,
            duration: 600,
            padding: { bottom: window.innerWidth <= 768 ? 160 : 0 }
          });
          setTimeout(() => {
            if (popupRevision !== placePopupRevision) return;
            if (activePopup) activePopup.remove();
            activePopup = new mapboxgl.Popup({
              offset: [0, -markerSize],
              anchor: 'bottom',
              closeOnClick: true
            })
            .setLngLat([lng, lat])
            .setHTML(createPopupContent(place))
            .addTo(map);
            keepDesktopPlacePopupVisible(activePopup);
          }, 650);
        }
      }

      // If mobile view, switch to map on click
      if (window.innerWidth <= 768 && openPopup) {
        toggleMobileView(true); // force show map
      }

      // Fetch high-fidelity address if current address is just "Georgia" or "საქართველო"
      const currentPlace = places.find(p => p.id === placeId);
      if (currentPlace && (currentLanguage === 'ge'
        ? (!currentPlace.addressGE || currentPlace.addressGE === 'საქართველო')
        : (!currentPlace.addressEN || currentPlace.addressEN === 'Georgia'))) {
        const fetchUrl = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=${currentLanguage === 'ge' ? 'ka' : 'en'}`;
        fetch(fetchUrl, { headers: { 'User-Agent': 'InclusiveHubMaps/1.0' } })
          .then(res => res.json())
          .then(data => {
            if (data && data.display_name) {
              let cleanAddress = data.display_name;
              const addrObj = data.address;
              if (addrObj) {
                const road = addrObj.road || addrObj.pedestrian || addrObj.suburb || '';
                const houseNum = addrObj.house_number || '';
                const cityPart = addrObj.city || addrObj.town || addrObj.village || '';
                if (road) {
                  cleanAddress = road + (houseNum ? ' ' + houseNum : '') + (cityPart ? ', ' + cityPart : '');
                } else if (cityPart) {
                  cleanAddress = cityPart;
                }
              }

              // Update in array
              if (currentLanguage === 'ge') {
                currentPlace.addressGE = cleanAddress;
              } else {
                currentPlace.addressEN = cleanAddress;
              }

              // Update DOM card address
              const cardAddrSpan = document.querySelector(`#place-card-${placeId} .place-address span`);
              if (cardAddrSpan) {
                cardAddrSpan.textContent = cleanAddress;
              }

              // Update Leaflet popup
              if (placeMarkers[placeId]) {
                const newPopupContent = createPopupContent(currentPlace);
                placeMarkers[placeId].setPopupContent(newPopupContent);
              }

              // Cache to localStorage
              try {
                const cache = JSON.parse(localStorage.getItem('address_cache') || '{}');
                cache[placeId] = {
                  addressGE: currentLanguage === 'ge' ? cleanAddress : currentPlace.addressGE,
                  addressEN: currentLanguage === 'en' ? cleanAddress : currentPlace.addressEN
                };
                localStorage.setItem('address_cache', JSON.stringify(cache));
              } catch (e) {
                console.error(e);
              }
            }
          })
          .catch(err => console.error('Geocoding error:', err));
      }
    }

    
