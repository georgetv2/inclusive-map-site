// ACCESSIBILITY ROUTE BUILDER CONTROLLER
    let currentRouteData = null;
    let currentTravelMode = 'wheelchair';
    let currentRouteSteps = [];
    let userNavigationWatchId = null;

    let isDraggingRoutePanel = false;
    let routeDragStartX = 0;
    let routeDragStartY = 0;
    let routeInitialLeft = 0;
    let routeInitialTop = 0;

    let isRouteDragInitialized = false;

    function setupDraggableRoutePanel() {
      const panel = document.getElementById('route-builder-panel');
      const header = document.getElementById('route-panel-header');
      const handle = document.getElementById('route-panel-handle');

      if (!panel) return;
      if (isRouteDragInitialized) return;
      isRouteDragInitialized = true;

      const dragEls = [header, handle].filter(Boolean);

      dragEls.forEach(el => {
        el.addEventListener('mousedown', (e) => {
          if (e.target.tagName === 'BUTTON' || e.target.closest('button')) return;
          if (window.innerWidth <= 768) return; // Only drag on desktop

          e.preventDefault();
          isDraggingRoutePanel = true;
          routeDragStartX = e.clientX;
          routeDragStartY = e.clientY;

          const rect = panel.getBoundingClientRect();
          routeInitialLeft = rect.left;
          routeInitialTop = rect.top;

          panel.style.transition = 'none';
          document.body.style.userSelect = 'none';
        });
      });

      document.addEventListener('mousemove', (e) => {
        if (!isDraggingRoutePanel) return;
        const dx = e.clientX - routeDragStartX;
        const dy = e.clientY - routeDragStartY;

        const newLeft = routeInitialLeft + dx;
        const newTop = routeInitialTop + dy;

        panel.style.setProperty('left', `${newLeft}px`, 'important');
        panel.style.setProperty('top', `${newTop}px`, 'important');
        panel.style.setProperty('right', 'auto', 'important');
        panel.style.setProperty('bottom', 'auto', 'important');
      });

      document.addEventListener('mouseup', () => {
        if (isDraggingRoutePanel) {
          isDraggingRoutePanel = false;
          panel.style.transition = 'max-height 0.3s ease';
          document.body.style.userSelect = '';
        }
      });
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', setupDraggableRoutePanel);
    } else {
      setupDraggableRoutePanel();
    }

    function toggleRoutePanelCollapse(event) {
      if (event) event.stopPropagation();
      const panel = document.getElementById('route-builder-panel');
      const btnToggle = document.getElementById('btn-toggle-route-collapse');
      if (!panel) return;

      const isCollapsed = panel.classList.toggle('collapsed');
      if (btnToggle) {
        btnToggle.textContent = isCollapsed ? '▲' : '▼';
        btnToggle.title = isCollapsed ? (currentLanguage === 'ge' ? 'გაშლა' : 'Expand') : (currentLanguage === 'ge' ? 'ჩაკეცვა' : 'Collapse');
      }
    }

    function formatManeuverInstructionGeorgian(step) {
      if (!step || !step.maneuver) return 'განაგრძეთ მოძრაობა';
      const type = step.maneuver.type;
      const modifier = step.maneuver.modifier;
      const name = step.name || '';

      let dirText = '';

      if (type === 'depart') {
        dirText = 'დაიწყეთ მოძრაობა';
      } else if (type === 'arrive') {
        dirText = 'მიაღწიეთ დანიშნულების ადგილს';
      } else if (type === 'turn') {
        if (modifier === 'right') dirText = 'შეუხვიეთ მარჯვნივ';
        else if (modifier === 'left') dirText = 'შეუხვიეთ მარცხნივ';
        else if (modifier === 'slight right') dirText = 'ოდნავ გადაუხვიეთ მარჯვნივ';
        else if (modifier === 'slight left') dirText = 'ოდნავ გადაუხვიეთ მარცხნივ';
        else if (modifier === 'sharp right') dirText = 'მკვეთრად შეუხვიეთ მარჯვნივ';
        else if (modifier === 'sharp left') dirText = 'მკვეთრად შეუხვიეთ მარცხნივ';
        else dirText = 'შეუხვიეთ';
      } else if (type === 'continue' || type === 'new name') {
        dirText = 'განაგრძეთ მოძრაობა პირდაპირ';
      } else if (type === 'end of road') {
        if (modifier === 'right') dirText = 'გზის ბოლოს შეუხვიეთ მარჯვნივ';
        else if (modifier === 'left') dirText = 'გზის ბოლოს შეუხვიეთ მარცხნივ';
        else dirText = 'მიადექით გზის ბოლოს';
      } else if (type === 'roundabout' || type === 'rotary') {
        dirText = 'წრიულ მოძრაობაზე გადადით';
      } else {
        dirText = 'განაგრძეთ გზა';
      }

      if (name) {
        dirText += ` (${name})`;
      }

      return dirText;
    }

    function setRouteTravelMode(mode) {
      currentTravelMode = mode;
      const btnW = document.getElementById('btn-route-mode-wheelchair');
      const btnP = document.getElementById('btn-route-mode-pedestrian');
      
      if (mode === 'wheelchair') {
        if (btnW) { btnW.style.background = '#ffffff'; btnW.style.color = '#da500b'; btnW.style.fontWeight = '700'; }
        if (btnP) { btnP.style.background = 'transparent'; btnP.style.color = '#737373'; btnP.style.fontWeight = '600'; }
      } else {
        if (btnP) { btnP.style.background = '#ffffff'; btnP.style.color = '#da500b'; btnP.style.fontWeight = '700'; }
        if (btnW) { btnW.style.background = 'transparent'; btnW.style.color = '#737373'; btnW.style.fontWeight = '600'; }
      }

      if (currentRouteData && currentRouteData.startCoords && currentRouteData.endCoords) {
        calculateAndRenderRoute(currentRouteData.startCoords, currentRouteData.endCoords, currentRouteData.targetPlace);
      }
    }

    function startAccessibleRoute(placeId) {
      const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
      const plList = (typeof places !== 'undefined' && Array.isArray(places)) ? places : [];
      const targetPlace = plList.find(p => p.id === placeId);

      if (typeof switchDrawerView === 'function') {
        switchDrawerView('navigator', targetPlace);
        return;
      }
      if (!targetPlace || !targetPlace.lat || !targetPlace.lng) {
        showToast(isGe ? 'ობიექტის კოორდინატები მიუწვდომელია' : 'Place coordinates unavailable', 'error');
        return;
      }

      showToast(isGe ? 'ითვლება მარშრუტი...' : 'Calculating route...', 'info');
      setupDraggableRoutePanel();

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const userLat = pos.coords.latitude;
            const userLng = pos.coords.longitude;
            calculateAndRenderRoute([userLng, userLat], [parseFloat(targetPlace.lng), parseFloat(targetPlace.lat)], targetPlace);
          },
          (err) => {
            const center = map.getCenter();
            calculateAndRenderRoute([center.lng, center.lat], [parseFloat(targetPlace.lng), parseFloat(targetPlace.lat)], targetPlace);
          },
          { enableHighAccuracy: true, timeout: 8000 }
        );
      } else {
        const center = map.getCenter();
        calculateAndRenderRoute([center.lng, center.lat], [parseFloat(targetPlace.lng), parseFloat(targetPlace.lat)], targetPlace);
      }
    }

    async function calculateAndRenderRoute(startCoords, endCoords, targetPlace) {
      const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
      const placeName = isGe 
        ? (targetPlace ? (targetPlace.titleGE || targetPlace.name || targetPlace.name_ge) : 'არჩეული ობიექტი') 
        : (targetPlace ? (targetPlace.titleEN || targetPlace.name_en || targetPlace.name) : 'Selected Venue');

      const panel = document.getElementById('route-builder-panel');
      const destInput = document.getElementById('route-destination-input');
      const origInput = document.getElementById('route-origin-input');
      const btnAudio = document.getElementById('btn-route-audio-summary');
      const lblTitle = document.getElementById('txt-route-title');
      const lblSafety = document.getElementById('route-safety-badge');
      const lblClose = document.getElementById('lbl-route-close');

      if (lblTitle) lblTitle.textContent = isGe ? 'მარშრუტი' : 'Route';
      if (origInput) origInput.value = isGe ? 'ჩემი მდებარეობა (GPS)' : 'My Location (GPS)';
      if (destInput) destInput.value = placeName;
      if (lblSafety) lblSafety.textContent = isGe ? 'ეტლით გავლადობა, საფეხურები, დახრილობა და ბარიერები გადამოწმებული არ არის.' : 'Wheelchair accessibility, steps, slopes and barriers have not been verified.';
      if (lblClose) lblClose.textContent = isGe ? 'დახურვა' : 'Close';

      if (btnAudio) {
        btnAudio.style.display = isGe ? 'none' : 'flex';
      }

      if (panel) panel.style.display = 'block';

      try {
        const directionsUrl = `https://api.mapbox.com/directions/v5/mapbox/walking/${startCoords[0]},${startCoords[1]};${endCoords[0]},${endCoords[1]}?geometries=geojson&steps=true&overview=full&language=${isGe ? 'ge' : 'en'}&access_token=${mapboxgl.accessToken}`;
        
        const res = await fetch(directionsUrl);
        const data = await res.json();

        if (!data.routes || data.routes.length === 0) {
          showToast(isGe ? 'მარშრუტი ვერ მოიძებნა' : 'No route found', 'error');
          return;
        }

        const route = data.routes[0];
        currentRouteData = { route, startCoords, endCoords, targetPlace };

        const distanceKm = (route.distance / 1000).toFixed(1);
        const durationMin = Math.ceil(route.duration / 60);

        const distTimeEl = document.getElementById('route-dist-time');
        if (distTimeEl) {
          distTimeEl.textContent = isGe ? `${distanceKm} კმ (სავარაუდოდ ${durationMin} წთ)` : `${distanceKm} km (~${durationMin} min)`;
        }

        if (route.legs && route.legs[0] && route.legs[0].steps) {
          currentRouteSteps = route.legs[0].steps.map(s => ({ ...s, passed: false }));
          renderRouteSteps();
        }

        drawRouteGeoJSON(route.geometry, startCoords, endCoords);

        if (map && typeof mapboxgl !== 'undefined') {
          const bounds = new mapboxgl.LngLatBounds();
          bounds.extend(startCoords);
          bounds.extend(endCoords);
          const isMobile = window.innerWidth <= 768;
          map.fitBounds(bounds, { 
            padding: isMobile ? { top: 60, bottom: 220, left: 40, right: 40 } : { top: 80, bottom: 80, left: 440, right: 80 }, 
            maxZoom: 16, 
            duration: 1200 
          });
        }

        startLiveGPSWatch();

      } catch (err) {
        console.error('Route calculation error:', err);
        showToast(isGe ? 'მარშრუტის გაყვანა ვერ მოხერხდა' : 'Failed to calculate route', 'error');
      }
    }

    function renderRouteSteps() {
      const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
      const remainingSteps = (currentRouteSteps || []).filter(s => !s.passed);
      const stepsContainer = document.getElementById('route-steps-container');

      if (!stepsContainer) return;

      if (remainingSteps.length === 0) {
        stepsContainer.innerHTML = `
          <div style="background: rgba(34, 197, 94, 0.1); border: 1px solid rgba(34, 197, 94, 0.3); padding: 10px; border-radius: 12px; color: #15803d; font-weight: 400; font-size: 0.8rem; text-align: center; font-family: var(--font-firago);">
            🎉 ${isGe ? 'თქვენ მიაღწიეთ დანიშნულების ადგილს!' : 'You have arrived at your destination!'}
          </div>
        `;
      } else {
        stepsContainer.innerHTML = remainingSteps.map((step, idx) => {
          const stepInstruction = isGe 
            ? formatManeuverInstructionGeorgian(step) 
            : (step.maneuver.instruction || 'Continue straight');
          
          return `
            <div style="display: flex; gap: 10px; align-items: flex-start; background: var(--palette-surface, #f8f8f8); padding: 8px 12px; border-radius: 12px; font-size: 0.78rem; transition: all 0.3s ease;">
              <span style="background: #da500b; color: white; width: 20px; height: 20px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.68rem; font-weight: 400; flex-shrink: 0; margin-top: 1px;">${idx + 1}</span>
              <div style="flex: 1; color: var(--text, #404040); font-weight: 400; font-family: var(--font-firago);">
                ${stepInstruction}
                <div style="font-size: 0.7rem; color: #737373 !important; font-weight: 400; margin-top: 2px;">${Math.round(step.distance)} ${isGe ? 'მ' : 'm'}</div>
              </div>
            </div>
          `;
        }).join('');
      }
    }

    function startLiveGPSWatch() {
      stopLiveGPSWatch();

      if (!navigator.geolocation) return;

      userNavigationWatchId = navigator.geolocation.watchPosition(
        (pos) => {
          const userLat = pos.coords.latitude;
          const userLng = pos.coords.longitude;
          userLocation = { lat: userLat, lng: userLng };

          if (userLocationMarker && typeof userLocationMarker.setLngLat === 'function') {
            userLocationMarker.setLngLat([userLng, userLat]);
          } else if (map && typeof mapboxgl !== 'undefined') {
            const pulsingEl = document.createElement('div');
            pulsingEl.className = 'user-location-marker';
            pulsingEl.innerHTML = `<div style="
              width: 18px;
              height: 18px;
              background: #da500b;
              border: 3px solid white;
              border-radius: 50%;
              box-shadow: 0 0 0 8px rgba(218,80,11, 0.35);
            "></div>`;
            userLocationMarker = new mapboxgl.Marker({ element: pulsingEl })
              .setLngLat([userLng, userLat])
              .addTo(map);
          }

          updateRouteStepsProgress(userLat, userLng);
        },
        (err) => {
          console.warn('Live GPS watch warning:', err);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 3000 }
      );
    }

    function stopLiveGPSWatch() {
      if (userNavigationWatchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(userNavigationWatchId);
        userNavigationWatchId = null;
      }
    }

    function updateRouteStepsProgress(userLat, userLng) {
      if (!currentRouteSteps || currentRouteSteps.length === 0) return;

      function getDistMeters(lat1, lon1, lat2, lon2) {
        const R = 6371000;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = 
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
          Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
      }

      let updated = false;
      currentRouteSteps.forEach((step) => {
        if (step.passed) return;
        if (step.maneuver && step.maneuver.location) {
          const stepLng = step.maneuver.location[0];
          const stepLat = step.maneuver.location[1];
          const dist = getDistMeters(userLat, userLng, stepLat, stepLng);
          if (dist <= 25) { // User passed within 25m of maneuver point
            step.passed = true;
            updated = true;
          }
        }
      });

      if (updated) {
        renderRouteSteps();
      }
    }

    function drawRouteGeoJSON(geometry, startCoords, endCoords) {
      clearRouteGeoJSON();

      if (!map) return;

      map.addSource('accessible-route-src', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: geometry
        }
      });

      map.addLayer({
        id: 'accessible-route-line-casing',
        type: 'line',
        source: 'accessible-route-src',
        layout: {
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: {
          'line-color': '#da500b',
          'line-width': 10,
          'line-opacity': 0.3
        }
      });

      map.addLayer({
        id: 'accessible-route-line',
        type: 'line',
        source: 'accessible-route-src',
        layout: {
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: {
          'line-color': '#da500b',
          'line-width': 5,
          'line-opacity': 0.95
        }
      });
    }

    function clearRouteGeoJSON() {
      if (!map) return;
      if (map.getLayer('accessible-route-line')) map.removeLayer('accessible-route-line');
      if (map.getLayer('accessible-route-line-casing')) map.removeLayer('accessible-route-line-casing');
      if (map.getSource('accessible-route-src')) map.removeSource('accessible-route-src');
    }

    function clearAccessibleRoute() {
      closeAccessibleRoute();
    }

    function closeAccessibleRoute() {
      stopLiveGPSWatch();
      const panel = document.getElementById('route-builder-panel');
      if (panel) panel.style.display = 'none';
      clearRouteGeoJSON();
      currentRouteData = null;
      currentRouteSteps = [];
    }

    function speakRouteSummary() {
      const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
      if (isGe) return;

      if (!currentRouteData || !currentRouteData.route) return;
      const r = currentRouteData.route;
      const distKm = (r.distance / 1000).toFixed(1);
      const durMin = Math.ceil(r.duration / 60);
      const targetPlace = currentRouteData.targetPlace;
      const pName = targetPlace ? (targetPlace.titleEN || targetPlace.name_en || targetPlace.name) : '';

      const speechText = `Route to ${pName}. Distance ${distKm} kilometers, estimated walking time ${durMin} minutes. Wheelchair accessibility, steps, slopes and barriers have not been verified.`;

      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(speechText);
        utterance.lang = 'en-US';
        window.speechSynthesis.speak(utterance);
      }
    }

    // Global ESC key listener to dismiss modals
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' || e.key === 'Esc') {
        const activeModals = document.querySelectorAll('.modal.active, .dock-modal.active, #cabinet-modal.active, #auth-modal.active, #filter-drawer.active');
        activeModals.forEach(m => {
          m.classList.remove('active');
          if (m.style.display && m.style.display !== 'none') m.style.display = 'none';
        });
        if (typeof activePopup !== 'undefined' && activePopup) {
          activePopup.remove();
        }
      }
    });


    function initCompanionModalTimezone() {
      try {
        const nowTbilisi = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Tbilisi" }));
        const pad = (n) => String(n).padStart(2, '0');
        const startStr = `${pad(nowTbilisi.getHours())}:${pad(nowTbilisi.getMinutes())}`;
        
        const endTbilisi = new Date(nowTbilisi.getTime() + 2 * 60 * 60 * 1000);
        const endStr = `${pad(endTbilisi.getHours())}:${pad(endTbilisi.getMinutes())}`;

        const startInput = document.getElementById('req-start-time');
        if (startInput && !startInput.value) startInput.value = startStr;

        const endInput = document.getElementById('req-end-time');
        if (endInput && !endInput.value) endInput.value = endStr;
      } catch (e) {
        console.error("Timezone init error:", e);
      }
    }


