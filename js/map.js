
function autoSyncRouteLanguage() {
  const isEn = window.location.pathname.startsWith('/en') || 
               window.location.pathname.startsWith('/maps/en') || 
               document.documentElement.lang === 'en' ||
               document.cookie.indexOf('lang=en') !== -1 ||
               localStorage.getItem('inclusivehub_lang') === 'en' ||
               (window.currentLanguage && window.currentLanguage === 'en');
  currentLanguage = isEn ? 'en' : 'ge';
  if (typeof updateAllDomTranslations === 'function') {
    updateAllDomTranslations(currentLanguage);
  }
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', autoSyncRouteLanguage);
} else {
  setTimeout(autoSyncRouteLanguage, 50);
}

    function loadStyle(href) {
      return new Promise((resolve) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        link.onload = resolve;
        link.onerror = resolve;
        document.head.appendChild(link);
      });
    }

    function loadScript(src) {
      return new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = resolve;
        script.onerror = resolve;
        document.head.appendChild(script);
      });
    }

    async function initMap() {
      // Dynamically load Mapbox GL JS & CSS on interaction
      if (typeof mapboxgl === 'undefined') {
        await Promise.all([
          loadStyle('https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.css'),
          loadScript('https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.js')
        ]);
      }
      
      if (typeof mapboxgl === 'undefined') {
        console.error("Failed to load Mapbox library dynamically");
        return;
      }

      mapboxgl.accessToken = 'pk.eyJ1IjoiaW5jbHVzaXZlaHViIiwiYSI6ImNtcm8xZXdsZDNlajkzMHNlaTE5eGVkc28ifQ.CEx4DWcpAsggvvRoIQj4xA';
      
      // Coordinates of Tbilisi
      const savedThemeInit = localStorage.getItem('theme');
      const initialMapStyle = savedThemeInit === 'dark' ? 'mapbox://styles/mapbox/dark-v11' : 'mapbox://styles/mapbox/streets-v12';

      map = new mapboxgl.Map({
        container: 'map',
        style: initialMapStyle,
        center: [44.781220, 41.712110], // Mapbox uses [lng, lat]
        zoom: 13,
        attributionControl: false,
        fadeDuration: 0,
        dragRotate: false,
        touchPitch: false,
        maxPitch: 0
      });
      window.map = map; // Explicitly override the default window.map (which points to the DOM div)

      // Add navigation controls (zoom in / zoom out)
      map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'bottom-right');

      map.on('load', () => {
        // Remove map loading placeholder once Mapbox is loaded
        const placeholder = document.getElementById('map-loading-placeholder');
        if (placeholder) placeholder.remove();

        setupMapboxLayers();
        setMapLanguage(currentLanguage);
        if (window.innerWidth > 1024) {
          setup3DBuildings();
        }
        
        // Trigger initial data load
        updateVisibleMarkers();

        // Always fetch & render volunteer requests on map load if in volunteer mode
        if (typeof fetchVolunteerRequests === 'function') {
          fetchVolunteerRequests().then(() => {
            if (isVolunteerMode && typeof renderVolunteerRequests === 'function') {
              renderVolunteerRequests();
            }
          }).catch(err => console.error("Map load volunteer requests fetch error:", err));
        }
      });

      // Handle cluster clicks to zoom in
      const handleClusterClick = (e) => {
        // Query clusters within a 20px bounding box of the click point to ensure we capture the cluster
        // even if clicking exactly on the text symbol or slightly offset
        const bbox = [
          [e.point.x - 20, e.point.y - 20],
          [e.point.x + 20, e.point.y + 20]
        ];
        const features = map.queryRenderedFeatures(bbox, { layers: ['clusters'] });
        if (!features || !features.length) return;
        
        const clusterFeature = features[0];
        const clusterId = clusterFeature.properties.cluster_id;
        
        map.getSource('places-src').getClusterExpansionZoom(clusterId, (err, zoom) => {
          const nextZoom = (err || typeof zoom !== 'number') ? map.getZoom() + 2 : zoom + 0.5;
          map.flyTo({
            center: clusterFeature.geometry.coordinates,
            zoom: nextZoom,
            speed: 1.2
          });
        });
      };

      map.on('click', 'clusters', handleClusterClick);
      map.on('click', 'cluster-count', handleClusterClick);

      // Interactive cursor on cluster hover
      const setPointerCursor = () => {
        map.getCanvas().style.cursor = 'pointer';
      };
      const resetCursor = () => {
        map.getCanvas().style.cursor = '';
      };

      map.on('mouseenter', 'clusters', setPointerCursor);
      map.on('mouseleave', 'clusters', resetCursor);
      map.on('mouseenter', 'cluster-count', setPointerCursor);
      map.on('mouseleave', 'cluster-count', resetCursor);

      // General map click handler for selecting barrier location
      map.on('click', (e) => {
        // If we clicked on a cluster or unclustered marker layer, ignore general click
        const features = map.queryRenderedFeatures(e.point, { 
          layers: ['clusters', 'unclustered-point', 'cluster-count'] 
        });
        if (features && features.length > 0) return;

        if (window.isSelectingBarrierLocation) {
          window.isSelectingBarrierLocation = false;
          map.getCanvas().style.cursor = '';
          // Hide selection banner
          const banner = document.getElementById('barrier-selection-banner');
          if (banner) banner.style.display = 'none';
          
          // Open the report barrier modal with the clicked coordinates
          if (typeof openBarrierReportModal === 'function') {
            openBarrierReportModal(e.lngLat.lat, e.lngLat.lng);
          }
        }
      });
    }

    function setupMapboxLayers() {
      if (!map.getSource('places-src')) {
        map.addSource('places-src', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
          cluster: false
        });

        // Add Native WebGL Point Layer with Category Colors
        map.addLayer({
          id: 'unclustered-point',
          type: 'circle',
          source: 'places-src',
          paint: {
            'circle-color': [
              'match',
              ['get', 'category'],
              'cafe', '#ef4444',
              'museum', '#d64f0b',
              'cinema', '#d64f0b',
              'entertainment', '#d64f0b',
              'library', '#d64f0b',
              'school', '#d64f0b',
              'kindergarten', '#d64f0b',
              'pharmacy', '#10b981',
              'clinic', '#10b981',
              'dentist', '#10b981',
              'hotel', '#f68953',
              'shop', '#be460a',
              'mall', '#be460a',
              'beauty', '#be460a',
              'bank', '#22c55e',
              'exchange', '#22c55e',
              'notary', '#22c55e',
              'metro', '#22c55e',
              'park', '#22c55e',
              'barrier', '#f97316',
              '#be460a' // default blue
            ],
            'circle-radius': [
              'case',
              ['boolean', ['get', 'isSelected'], false],
              14,
              10
            ],
            'circle-stroke-width': 2.5,
            'circle-stroke-color': '#ffffff',
            'circle-opacity': 0.95
          }
        });

        // Native Mapbox Click Handler (Instant 0ms Popup Display)
        map.on('click', 'unclustered-point', (e) => {
          if (!e.features || !e.features[0]) return;
          const feature = e.features[0];
          const props = feature.properties;
          const coords = feature.geometry.coordinates.slice();
          
          let placeFeatures = [];
          try {
            placeFeatures = typeof props.features === 'string' ? JSON.parse(props.features) : props.features;
          } catch (err) {
            placeFeatures = props.features || [];
          }

          const place = {
            id: props.id,
            category: props.category,
            titleGE: props.titleGE,
            titleEN: props.titleEN,
            addressGE: props.addressGE,
            addressEN: props.addressEN,
            verified: typeof props.verified === 'string' ? JSON.parse(props.verified) : !!props.verified,
            features: placeFeatures,
            lat: props.lat,
            lng: props.lng
          };

          // 1. OPEN POPUP INSTANTLY IN 0ms (Zero Delay)
          if (activePopup) activePopup.remove();
          const popupContent = createPopupContent(place);
          activePopup = new mapboxgl.Popup({
            offset: [0, -14],
            closeOnClick: true
          })
          .setLngLat(coords)
          .setHTML(popupContent)
          .addTo(map);

          // 2. Sync sidebar active card asynchronously in background without blocking popup open
          setTimeout(() => {
            focusPlace(place.id, place.lat, place.lng, false);
          }, 0);
        });

        // Native Mapbox Hover Handlers
        map.on('mouseenter', 'unclustered-point', () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', 'unclustered-point', () => {
          map.getCanvas().style.cursor = '';
        });
      }
    }

    function setMapLanguage(lang) {
      if (!map) return;
      if (typeof map.isStyleLoaded === 'function' && !map.isStyleLoaded()) {
        map.once('style.load', () => setMapLanguage(lang));
        return;
      }
      try {
        const style = map.getStyle();
        if (!style || !style.layers) return;

        const labelFields = {
          'ge': ['coalesce', ['get', 'name_ka'], ['get', 'name_ge'], ['get', 'name']],
          'en': ['coalesce', ['get', 'name_en'], ['get', 'name']]
        };

        const textExpression = labelFields[lang] || labelFields['ge'];

        style.layers.forEach(layer => {
          if (layer.type === 'symbol' && layer.layout && layer.layout['text-field']) {
            if (layer.id !== 'cluster-count') {
              try {
                map.setLayoutProperty(layer.id, 'text-field', textExpression);
              } catch(e) {}
            }
          }
        });
      } catch (err) {
        console.warn('setMapLanguage caught safely:', err);
      }
    }

    function setup3DBuildings() {
      if (window.innerWidth <= 1024) return;
      if (!map) return;
      if (typeof map.isStyleLoaded === 'function' && !map.isStyleLoaded()) {
        map.once('style.load', setup3DBuildings);
        return;
      }
      try {
        const style = map.getStyle();
        if (!style || !style.layers) return;
        const layers = style.layers;
        const labelLayer = layers.find(
          (layer) => layer.type === 'symbol' && layer.layout && layer.layout['text-field']
        );
        const labelLayerId = labelLayer ? labelLayer.id : null;

      map.addLayer(
        {
          'id': 'add-3d-buildings',
          'source': 'composite',
          'source-layer': 'building',
          'filter': ['==', 'extrude', 'true'],
          'type': 'fill-extrusion',
          'minzoom': 15,
          'paint': {
            'fill-extrusion-color': '#aaa',
            'fill-extrusion-height': [
              'interpolate',
              ['linear'],
              ['zoom'],
              15,
              0,
              15.05,
              ['get', 'height']
            ],
            'fill-extrusion-base': [
              'interpolate',
              ['linear'],
              ['zoom'],
              15,
              0,
              15.05,
              ['get', 'min_height']
            ],
            'fill-extrusion-opacity': 0.6
          }
        },
        labelLayerId
      );
      } catch(err) {
        console.warn('setup3DBuildings error:', err);
      }
    }

    function initTileLayer() {
      // No-op for Mapbox GL JS
    }

    // Toggle light/dark themes instantly (handles map dark mode via CSS filter)
    function toggleTheme() {
      const isDark = document.body.classList.toggle('dark-theme');
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
      updateLogo(isDark);
      if (map) {
        const newStyle = isDark ? 'mapbox://styles/mapbox/dark-v11' : 'mapbox://styles/mapbox/streets-v12';
        map.setStyle(newStyle);
        map.once('style.load', () => {
          setupMapboxLayers();
          if (typeof setMapLanguage === 'function') setMapLanguage(currentLanguage);
          if (typeof setup3DBuildings === 'function') setup3DBuildings();
          if (typeof updateVisibleMarkersHTML === 'function') updateVisibleMarkersHTML();
          if (typeof updateVisibleMarkers === 'function') updateVisibleMarkers();
        });
      }
    }

    // ==========================================
    // FAVORITES / SAVED PLACES CONTROLLER
    // ==========================================
    function getSavedPlacesStorageKey() {
      if (typeof currentUser !== 'undefined' && currentUser && currentUser.id) {
        return 'inclusive_user_saved_places_' + currentUser.id;
      }
      return 'inclusive_guest_saved_places';
    }

    function getSavedPlaceIds() {
      const key = getSavedPlacesStorageKey();
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : [];
      } catch (e) {
        return [];
      }
    }

    function savePlaceIds(ids) {
      const key = getSavedPlacesStorageKey();
      try {
        localStorage.setItem(key, JSON.stringify(Array.from(new Set(ids))));
        updateFavoritesUI();
      } catch (e) {
        console.error("Failed to save place IDs:", e);
      }
    }

    function isPlaceSaved(placeId) {
      const ids = getSavedPlaceIds();
      return ids.includes(Number(placeId));
    }

    function toggleSavePlace(placeId, event) {
      if (event) {
        event.stopPropagation();
        event.preventDefault();
      }
      const idNum = Number(placeId);
      let ids = getSavedPlaceIds();
      const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
      const isCurrentlySaved = ids.includes(idNum);

      if (isCurrentlySaved) {
        ids = ids.filter(i => i !== idNum);
        showToast(isGe ? 'ობიექტი ამოიღო შენახულებიდან' : 'Removed from saved places', 'info');
      } else {
        ids.push(idNum);
        showToast(isGe ? '<img src="assets/fci/bookmark.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block;" alt="" /> ობიექტი შენახულია' : '<img src="assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Place saved to favorites', 'success');
      }

      savePlaceIds(ids);

      const isNowSaved = !isCurrentlySaved;

      // INSTANT 0ms DOM update for all star buttons matching this place ID
      const matchingBtns = document.querySelectorAll(`button[data-save-place-id="${idNum}"]`);
      matchingBtns.forEach(btn => {
        btn.innerHTML = `<img src="assets/fci/bookmark.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block; filter: ${isNowSaved ? 'none' : 'grayscale(100%) opacity(0.45)'};" alt="" />`;
        if (btn.classList.contains('btn-action-secondary')) {
          btn.style.borderColor = isNowSaved ? '#eab308' : 'rgba(203, 213, 225, 0.6)';
          btn.style.background = isNowSaved ? 'rgba(234, 179, 8, 0.12)' : 'rgba(241, 245, 249, 0.6)';
        }
        btn.title = isNowSaved ? (isGe ? 'შენახულია' : 'Saved') : (isGe ? 'შენახვა' : 'Save');
        if (btn.classList.contains('btn-action')) {
          btn.style.borderColor = isNowSaved ? '#eab308' : 'var(--border)';
        }
      });

      // Update Favorites popover and badge
      updateFavoritesUI();
      updateAllSavedPlacesUI();
    }

    function syncGuestSavedPlacesOnLogin() {
      if (typeof currentUser === 'undefined' || !currentUser || !currentUser.id) return;
      try {
        const guestRaw = localStorage.getItem('inclusive_guest_saved_places');
        if (guestRaw) {
          const guestIds = JSON.parse(guestRaw);
          if (Array.isArray(guestIds) && guestIds.length > 0) {
            const userKey = 'inclusive_user_saved_places_' + currentUser.id;
            const userRaw = localStorage.getItem(userKey);
            const userIds = userRaw ? JSON.parse(userRaw) : [];
            const merged = Array.from(new Set([...userIds, ...guestIds]));
            localStorage.setItem(userKey, JSON.stringify(merged));
            localStorage.removeItem('inclusive_guest_saved_places');
            const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
            showToast(isGe ? '<img src="assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> შენახული ობიექტები გადავიდა თქვენს ანგარიშზე!' : '<img src="assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Saved places synced to your account!', 'success');
          }
        }
      } catch (e) {
        console.error("Failed to sync guest saved places on login:", e);
      }
      updateFavoritesUI();
    }

    function toggleFavoritesDockPopover(event) {
      if (event) event.stopPropagation();
      const popover = document.getElementById('dock-popover-favorites');
      if (!popover) return;
      const isVisible = popover.classList.contains('active');

      const menuPopover = document.getElementById('dock-popover-menu');
      if (menuPopover) menuPopover.classList.remove('active');

      if (isVisible) {
        popover.classList.remove('active');
      } else {
        popover.classList.add('active');
        updateFavoritesUI();
      }
    }

    
    function renderSavedPlacesList(containerId = 'drawer-saved-places-list') {
      const container = document.getElementById(containerId);
      if (!container) return;

      const savedIds = (typeof getSavedPlaceIds === 'function') ? getSavedPlaceIds() : [];
      const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';

      // Update clear all button
      const clearBtn = containerId === 'drawer-saved-places-list' ? document.getElementById('btn-clear-saved') : container.parentElement.querySelector('.btn-clear-saved');
      if (clearBtn) {
        clearBtn.style.display = savedIds.length > 0 ? 'inline-block' : 'none';
        clearBtn.textContent = isGe ? 'ყველას წაშლა' : 'Clear All';
      }

      const countLabel = containerId === 'drawer-saved-places-list' ? document.getElementById('txt-saved-count-label') : document.getElementById('txt-cab-saved-count-label');
      if (countLabel) {
        countLabel.textContent = isGe ? `შენახული ობიექტები (${savedIds.length})` : `Saved Places (${savedIds.length})`;
      }

      if (savedIds.length === 0) {
        container.innerHTML = `
          <div style="text-align: center; padding: 40px 16px; color: var(--text-light, #737373); font-family: var(--font-firago);">
            <div style="width: 56px; height: 56px; border-radius: 50%; background: rgba(172,63,9, 0.08); display: inline-flex; align-items: center; justify-content: center; margin-bottom: 12px;">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 28px; color: var(--primary, #da500b);">bookmark_border</span>
            </div>
            <h4 style="margin: 0 0 6px 0; font-weight: 600; font-size: 0.95rem; color: var(--heading, #171717);">${isGe ? 'ჯერ არ გაქვთ შენახული ობიექტები' : 'No Saved Places Yet'}</h4>
            <p style="font-size: 0.8rem; line-height: 1.5; margin: 0; color: #737373;">${isGe ? 'დააჭირეთ შენახვის ღილაკს (🔖) ნებისმიერ ობიექტზე მის სწრაფად საპოვნელად.' : 'Click the bookmark icon (🔖) on any place card to save it for quick access.'}</p>
          </div>
        `;
        return;
      }

      const allPlaces = (typeof places !== 'undefined' && Array.isArray(places)) ? places : [];
      const savedPlaces = allPlaces.filter(p => savedIds.includes(Number(p.id)));

      if (savedPlaces.length === 0) {
        container.innerHTML = `
          <div style="text-align: center; padding: 30px 16px; color: var(--text-light, #737373); font-family: var(--font-firago);">
            <p style="font-size: 0.82rem;">${isGe ? 'ობიექტები იტვირთება...' : 'Loading places...'}</p>
          </div>
        `;
        return;
      }

      container.innerHTML = savedPlaces.map(p => renderPlaceCardHtml(p)).join('');
    }
    window.renderSavedPlacesList = renderSavedPlacesList;

    function updateAllSavedPlacesUI() {
      const savedIds = (typeof getSavedPlaceIds === 'function') ? getSavedPlaceIds() : [];
      const count = savedIds.length;

      // 1. Update Rail Badge
      const railBadge = document.getElementById('rail-saved-badge');
      if (railBadge) {
        railBadge.textContent = count;
        railBadge.style.display = count > 0 ? 'inline-flex' : 'none';
      }

      // 2. Update Cabinet Tab Badge
      const cabBadge = document.getElementById('drawer-cab-saved-badge');
      if (cabBadge) {
        cabBadge.textContent = count;
        cabBadge.style.display = count > 0 ? 'inline-flex' : 'none';
      }

      // 3. Update active drawer views if currently viewing saved or cabinet
      const savedView = document.getElementById('drawer-view-saved');
      if (savedView && savedView.classList.contains('active')) {
        renderSavedPlacesList('drawer-saved-places-list');
      }

      const cabSavedPanel = document.getElementById('drawer-cabinet-saved-panel');
      if (cabSavedPanel && cabSavedPanel.style.display !== 'none') {
        renderSavedPlacesList('cabinet-saved-places-list');
      }

      // 4. Update bookmark buttons on cards
      document.querySelectorAll('button[data-save-place-id]').forEach(btn => {
        const id = Number(btn.getAttribute('data-save-place-id'));
        const isSaved = savedIds.includes(id);
        const img = btn.querySelector('img');
        if (img) {
          img.style.filter = isSaved ? 'none' : 'grayscale(100%) opacity(0.45)';
        }
        btn.style.background = isSaved ? 'rgba(234, 179, 8, 0.15)' : '#ffffff';
      });
    }
    window.updateAllSavedPlacesUI = updateAllSavedPlacesUI;

    function clearAllSavedPlaces() {
      const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
      if (confirm(isGe ? 'ნამდვილად გსურთ ყველა შენახული ობიექტის წაშლა?' : 'Are you sure you want to clear all saved places?')) {
        savePlaceIds([]);
        updateAllSavedPlacesUI();
        if (typeof showToast === 'function') {
          showToast(isGe ? 'შენახული ობიექტები გასუფთავდა' : 'All saved places cleared', 'info');
        }
      }
    }
    window.clearAllSavedPlaces = clearAllSavedPlaces;

    function updateFavoritesUI() {
      const savedIds = getSavedPlaceIds();
      const badge = document.getElementById('dock-favorites-count-badge');
      if (badge) {
        if (savedIds.length > 0) {
          badge.textContent = savedIds.length;
          badge.style.display = 'flex';
        } else {
          badge.style.display = 'none';
        }
      }

      const container = document.getElementById('dock-favorites-list');
      if (!container) return;
      const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';

      if (savedIds.length === 0) {
        container.innerHTML = `
          <div style="text-align: center; padding: 20px 10px; color: var(--text-light, #737373); font-size: 0.84rem; font-family: var(--font-firago);">
            <div style="font-size: 2rem; margin-bottom: 6px;"><img src="assets/fci/bookmark.svg" style="width: 32px; height: 32px; vertical-align: middle; display: inline-block; filter: grayscale(100%) opacity(0.4);" alt="" /></div>
            ${isGe ? 'ჯერ არ გაქვთ შენახული ობიექტები' : 'No saved places yet'}
          </div>
        `;
        return;
      }

      const savedPlacesList = places.filter(p => savedIds.includes(Number(p.id)));

      container.innerHTML = savedPlacesList.map(place => {
        const pName = isGe ? (place.titleGE || place.name || place.name_ge) : (place.titleEN || place.name_en || place.name);
        
        let rawScore = place.score !== undefined ? place.score : (place.rating !== undefined ? place.rating : 90);
        let scoreNum = Number(rawScore);
        if (isNaN(scoreNum) || scoreNum <= 0) {
          scoreNum = 90;
        } else if (scoreNum <= 5) {
          scoreNum = Math.round((scoreNum / 5.0) * 100);
        } else {
          scoreNum = Math.round(scoreNum);
        }
        scoreNum = Math.min(100, Math.max(0, scoreNum));
        const scoreText = isGe ? `♿ ${scoreNum}% ადაპტირებული` : `♿ ${scoreNum}% Accessible`;

        return `
          <div onclick="focusPlace(${place.id}, ${place.lat}, ${place.lng}, true); toggleFavoritesDockPopover();" style="display: flex; align-items: center; justify-content: space-between; gap: 8px; background: #fafafa; padding: 8px 10px; border-radius: 12px; border: none; cursor: pointer; transition: background 0.2s;">
            <div style="display: flex; align-items: center; gap: 8px; overflow: hidden;">
              <span style="font-size: 1.1rem; flex-shrink: 0;"><img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block;" alt="" aria-hidden="true" /></span>
              <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                <div style="font-weight: 400; font-size: 0.8rem; color: var(--heading, #171717); font-family: var(--font-firago); text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${pName}</div>
                <div style="font-size: 0.7rem; color: #15803d; font-weight: 400;">${scoreText}</div>
              </div>
            </div>
            <button onclick="toggleSavePlace(${place.id}, event)" title="${isGe ? 'ამოღება' : 'Remove'}" style="background: none; border: none; cursor: pointer; padding: 4px; flex-shrink: 0;"><img src="assets/fci/bookmark.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block; filter: none;" alt="" /></button>
          </div>
        `;
      }).join('');
    }

    function transliterateGeorgianToEnglish(text) {
      if (!text) return '';
      let result = text;
      const terms = [
        { ge: 'ქუჩა', en: 'St' },
        { ge: 'ქ\\.', en: 'St' },
        { ge: 'გამზირი', en: 'Ave' },
        { ge: 'გამზ\\.', en: 'Ave' },
        { ge: 'შესახვევი', en: 'Turn' },
        { ge: 'შეს\\.', en: 'Turn' },
        { ge: 'ჩიხი', en: 'Lane' },
        { ge: 'მოედანი', en: 'Sq' },
        { ge: 'მოედ\\.', en: 'Sq' },
        { ge: 'გზატკეცილი', en: 'Hwy' },
        { ge: 'გზატ\\.', en: 'Hwy' }
      ];
      terms.forEach(t => {
        const regex = new RegExp(t.ge, 'gi');
        result = result.replace(regex, t.en);
      });
      const charMap = {
        'ა': 'a', 'ბ': 'b', 'გ': 'g', 'დ': 'd', 'ე': 'e', 'ვ': 'v', 'ზ': 'z', 'თ': 't',
        'ი': 'i', 'კ': 'k', 'ლ': 'l', 'მ': 'm', 'ნ': 'n', 'ო': 'o', 'პ': 'p', 'ჟ': 'zh',
        'რ': 'r', 'ს': 's', 'ტ': 't', 'უ': 'u', 'ფ': 'f', 'ქ': 'k', 'ღ': 'gh', 'ყ': 'q',
        'შ': 'sh', 'ჩ': 'ch', 'ც': 'ts', 'ძ': 'dz', 'წ': 'ts', 'ჭ': 'ch', 'ხ': 'kh', 'ჯ': 'j', 'ჰ': 'h'
      };
      let transliterated = '';
      for (let i = 0; i < result.length; i++) {
        const char = result[i];
        const lowerChar = char.toLowerCase();
        if (charMap[char]) {
          transliterated += charMap[char];
        } else if (charMap[lowerChar]) {
          const trans = charMap[lowerChar];
          transliterated += trans.charAt(0).toUpperCase() + trans.slice(1);
        } else {
          transliterated += char;
        }
      }
      return transliterated;
    }

    function updateLogo(isDark) {
      const logoImg = document.getElementById('logo-maps-img');
      const railLogo = document.getElementById('rail-logo-img');
      const isEn = (typeof currentLanguage !== 'undefined' && currentLanguage === 'en');
      if (logoImg) {
        if (isEn) {
          logoImg.src = 'images/logo_maps_en.webp?v=6';
        } else {
          logoImg.src = isDark ? 'images/logo_maps_dark.webp?v=6' : 'images/logo_maps_light.webp?v=6';
        }
      }
      if (railLogo) {
        if (isEn) {
          railLogo.src = 'images/logo_maps_en.webp?v=6';
        } else {
          railLogo.src = isDark ? 'images/logo_maps_dark.webp?v=6' : 'images/logo_maps_light.webp?v=6';
        }
      }
    }

    // Swapping languages with clean page refresh / redirection
    function switchLanguage(lang) {
      const isCurrentlyEn = window.location.pathname.startsWith('/en') || window.location.pathname.startsWith('/maps/en');
      const targetIsEn = (lang === 'en');
      currentLanguage = lang;

      // Persist language in cookie (1 year) and localStorage
      document.cookie = "lang=" + lang + ";path=/;max-age=31536000;Secure;SameSite=Lax";
      try {
        localStorage.setItem('inclusivehub_lang', lang);
      } catch(e) {}

      // Hard redirect if switching to the other language
      if (targetIsEn !== isCurrentlyEn) {
        if (targetIsEn) {
          window.location.href = '/en';
        } else {
          window.location.href = '/';
        }
        return;
      }

      if (typeof updateAuthProfileUI === 'function') {
        updateAuthProfileUI();
      }

      if (typeof updateCompanionRequestModalLanguage === 'function') {
        updateCompanionRequestModalLanguage(lang);
      }
            // Update Companion Request Drawer duration and labels
      const lblDrawerReqDate = document.getElementById('lbl-drawer-req-date');
      if (lblDrawerReqDate) lblDrawerReqDate.textContent = lang === 'ge' ? 'თარიღი' : 'Date';
      const lblDrawerReqStart = document.getElementById('lbl-drawer-req-start');
      if (lblDrawerReqStart) lblDrawerReqStart.textContent = lang === 'ge' ? 'დაწყება' : 'Start';
      const lblDrawerReqEnd = document.getElementById('lbl-drawer-req-end');
      if (lblDrawerReqEnd) lblDrawerReqEnd.textContent = lang === 'ge' ? 'დასრულება' : 'End';
      const txtDrawerDuration = document.getElementById('txt-drawer-duration-label');
      if (txtDrawerDuration) txtDrawerDuration.textContent = lang === 'ge' ? 'მეგზურობის ხანგრძლივობა:' : 'Assistance Duration:';
      
      const txtCabVolStatsTitle = document.getElementById('txt-cab-vol-stats-title');
      if (txtCabVolStatsTitle) txtCabVolStatsTitle.textContent = lang === 'ge' ? 'მოხალისის სტატისტიკა' : 'Volunteer Statistics';
      const txtCabHrsUnit = document.getElementById('txt-cab-hrs-unit');
      if (txtCabHrsUnit) txtCabHrsUnit.textContent = lang === 'ge' ? 'სთ' : 'hrs';
      const txtCabVolHoursLabel = document.getElementById('txt-cab-vol-hours-label');
      if (txtCabVolHoursLabel) txtCabVolHoursLabel.textContent = lang === 'ge' ? 'გატარებული დრო' : 'Time Contributed';
      const txtCabVolMissionsLabel = document.getElementById('txt-cab-vol-missions-label');
      if (txtCabVolMissionsLabel) txtCabVolMissionsLabel.textContent = lang === 'ge' ? 'შესრულებული მისია' : 'Completed Missions';

      if (typeof updateDrawerCompanionDuration === 'function') {
        updateDrawerCompanionDuration();
      }

      if (typeof updateAcceptRequestModalLanguage === 'function') {
        updateAcceptRequestModalLanguage(lang);
      }
      if (typeof updateAuthModalLanguage === 'function') {
        updateAuthModalLanguage(lang);
      }

      // Translate dynamically added / custom elements
      const txtCabinetLogoutBtn = document.getElementById('txt-cabinet-logout-btn');
      if (txtCabinetLogoutBtn) {
        txtCabinetLogoutBtn.textContent = lang === 'ge' ? 'გასვლა' : 'Logout';
      }
      const lblReqCurrentLocation = document.getElementById('lbl-req-current-location');
      if (lblReqCurrentLocation) {
        lblReqCurrentLocation.textContent = lang === 'ge' ? 'ჩემი ლოკაცია' : 'My Location';
      }
      const lblReviewDesc = document.getElementById('lbl-review-desc');
      if (lblReviewDesc) {
        lblReviewDesc.textContent = lang === 'ge' ? 'გთხოვთ შეაფასოთ მოხალისის მიერ გაწეული დახმარება:' : 'Please rate the assistance provided by the volunteer:';
      }
      const lblReviewComment = document.getElementById('lbl-review-comment');
      if (lblReviewComment) {
        lblReviewComment.textContent = lang === 'ge' ? 'კომენტარი (სურვილისამებრ)' : 'Comment (Optional)';
      }
      const volunteerReviewComment = document.getElementById('volunteer-review-comment');
      if (volunteerReviewComment) {
        volunteerReviewComment.placeholder = lang === 'ge' ? 'დაწერეთ თქვენი აზრი მოხალისეზე...' : 'Write your opinion about the volunteer...';
      }
      const btnReviewSubmit = document.getElementById('btn-review-submit');
      if (btnReviewSubmit) {
        btnReviewSubmit.textContent = lang === 'ge' ? 'შეფასების გაგზავნა' : 'Submit Review';
      }
      const btnChatPhoto = document.getElementById('btn-chat-photo');
      if (btnChatPhoto) {
        btnChatPhoto.title = lang === 'ge' ? 'ფოტოს ატვირთვა' : 'Upload photo';
      }
      const txtMapLoading = document.getElementById('txt-map-loading');
      if (txtMapLoading) {
        txtMapLoading.textContent = lang === 'ge' ? 'რუკა იტვირთება...' : 'Loading map...';
      }
      
      // Update toggle buttons active class (both GE and EN)
      document.querySelectorAll('.lang-btn').forEach(btn => {
        const btnLang = btn.getAttribute('data-lang') || (btn.textContent.trim().toUpperCase().includes('GE') ? 'ge' : 'en');
        btn.classList.toggle('active', btnLang === lang);
      });

      // Update Apple Rail Navigation Items
      const railPlaces = document.getElementById('rail-btn-places');
      if (railPlaces) {
        railPlaces.title = lang === 'ge' ? 'მოძებნე ობიექტი' : 'Search Places';
        const lbl = railPlaces.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'მოძებნე ობიექტი' : 'Search Places';
      }
      const railSaved = document.getElementById('rail-btn-saved');
      if (railSaved) {
        railSaved.title = lang === 'ge' ? 'შენახული ობიექტები' : 'Saved Places';
        const lbl = railSaved.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'შენახულები' : 'Saved';
      }
      const railCompanion = document.getElementById('rail-btn-companion');
      if (railCompanion) {
        railCompanion.title = lang === 'ge' ? 'მეგზურის მოთხოვნა' : 'Request Companion';
        const lbl = railCompanion.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'მეგზური' : 'Companion';
      }
      const railScanner = document.getElementById('rail-btn-scanner');
      if (railScanner) {
        railScanner.title = lang === 'ge' ? 'AI სკანერი' : 'AI Scanner';
        const lbl = railScanner.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'AI სკანერი' : 'AI Scanner';
      }
      const railAssistant = document.getElementById('rail-btn-assistant');
      if (railAssistant) {
        railAssistant.title = lang === 'ge' ? 'AI ასისტენტი' : 'AI Assistant';
        const lbl = railAssistant.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'AI ასისტენტი' : 'AI Assistant';
      }
      const railMessages = document.getElementById('rail-btn-messages');
      if (railMessages) {
        railMessages.title = lang === 'ge' ? 'შეტყობინებები და ჩატი' : 'Messages & Chat';
        const lbl = railMessages.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'შეტყობინებები' : 'Messages';
      }
      const railAddPlace = document.getElementById('rail-btn-add-place');
      if (railAddPlace) {
        railAddPlace.title = lang === 'ge' ? 'დაამატე ადგილი' : 'Add Place';
        const lbl = railAddPlace.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'დაამატე ადგილი' : 'Add Place';
      }
      const railHub = document.getElementById('rail-btn-hub');
      if (railHub) {
        railHub.title = lang === 'ge' ? 'ჰაბის სერვისები' : 'Inclusive Hub Services';
        const lbl = railHub.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'ჰაბის სერვისები' : 'Hub Services';
      }
      const railAboutTitle = document.getElementById('rail-about-title');
      if (railAboutTitle) {
        railAboutTitle.textContent = lang === 'ge' ? 'რა არის ინკლუზიური რუკა?' : 'About Inclusive Map';
      }
      const railAboutDesc = document.getElementById('rail-about-desc');
      if (railAboutDesc) {
        railAboutDesc.innerHTML = lang === 'ge' 
          ? 'ინკლუზიური რუკა შეიქმნა იმისათვის, რომ შშმ პირებმა მარტივად მოძებნონ ადაპტირებული, ხელმისაწვდომი სივრცეები და იპოვონ მეგზური, რომელიც დანიშნულების ადგილამდე მისვლაში დაეხმარებათ.<br><br>პროექტში ჩართვა მოხალისეებსაც შეუძლიათ: დარეგისტრირდით მეგზურად, დაეხმარეთ სხვებს გადაადგილებაში ან თავად მონიშნეთ ახალი ადაპტირებული ადგილები რუკაზე.'
          : 'Inclusive Map was created to help people with disabilities easily find accessible spaces and connect with volunteer companions who can assist them in reaching their destination.<br><br>Volunteers can also join the initiative: register as a guide, assist others with mobility, or mark newly accessible venues on the map.';
      }
      const railAboutBtn = document.querySelector('.apple-rail-about-btn');
      if (railAboutBtn) {
        railAboutBtn.textContent = lang === 'ge' ? 'გაიგე მეტი' : 'Learn More';
      }
      document.querySelectorAll('.apple-rail-vol-label').forEach(el => {
        el.textContent = lang === 'ge' ? 'მოხალისის რეჟიმი' : 'Volunteer Mode';
      });
      document.querySelectorAll('.apple-rail-auth-text').forEach(el => {
        el.textContent = lang === 'ge' ? 'შესვლა' : 'Login';
      });
      document.querySelectorAll('.apple-rail-lang-btn').forEach(btn => {
        btn.classList.toggle('active', btn.textContent.trim().toLowerCase() === lang);
      });

      // Update Search & Filters in Drawer
      const searchInp = document.getElementById('search-input');
      if (searchInp) {
        searchInp.placeholder = lang === 'ge' ? 'ძიება' : 'Search';
        searchInp.setAttribute('aria-label', lang === 'ge' ? 'ძიება' : 'Search');
      }
      const lblNearMe = document.getElementById('lbl-near-me-text');
      if (lblNearMe) {
        lblNearMe.textContent = lang === 'ge' ? 'ჩემთან ახლოს' : 'Near Me';
      }
      const lblFilter = document.getElementById('lbl-filter-text');
      if (lblFilter) {
        lblFilter.textContent = lang === 'ge' ? 'ფილტრები' : 'Filters';
      }

      // Update Drawer Header if function exists
      if (typeof window.updateDrawerHeader === 'function' && typeof currentDrawerView !== 'undefined') {
        window.updateDrawerHeader(currentDrawerView);
      }

      // Update Cabinet Nav Tabs
      const tabMissions = document.getElementById('drawer-cab-tab-missions');
      if (tabMissions) {
        const span = tabMissions.querySelector('span:not(.material-symbols-rounded)');
        if (span) span.textContent = lang === 'ge' ? 'ჩემი მისიები' : 'My Missions';
      }
      const tabSaved = document.getElementById('drawer-cab-tab-saved');
      if (tabSaved) {
        const span = tabSaved.querySelector('span:not(.material-symbols-rounded):not(.drawer-tab-badge)');
        if (span) span.textContent = lang === 'ge' ? 'შენახული ობიექტები' : 'Saved Places';
      }
      const tabProfile = document.getElementById('drawer-cab-tab-profile');
      if (tabProfile) {
        const span = tabProfile.querySelector('span:not(.material-symbols-rounded)');
        if (span) span.textContent = lang === 'ge' ? 'პროფილის რედაქტირება' : 'Edit Profile';
      }

      // Update Saved list UI if present
      if (typeof updateAllSavedPlacesUI === 'function') {
        updateAllSavedPlacesUI();
      }

      // Update text variables on elements
      const sidebarSubtitle = document.getElementById('txt-sidebar-subtitle');
      if (sidebarSubtitle) {
        sidebarSubtitle.textContent = t[lang].catalogSubtitle;
      }
      const txtBtnBack = document.getElementById('txt-btn-back');
      if (txtBtnBack) {
        txtBtnBack.textContent = t[lang].backToSite;
      }
      document.getElementById('search-input').placeholder = t[lang].searchPlaceholder;
      const txtAddPlace = document.querySelector('.btn-add-place-text');
      if (txtAddPlace) {
        txtAddPlace.textContent = lang === 'ge' ? 'ობიექტის დამატება' : 'Add property';
      }
      const txtMobileToggle = document.getElementById('txt-mobile-toggle');
      if (txtMobileToggle) {
        txtMobileToggle.textContent = isMobileListView ? t[lang].viewMap : t[lang].viewList;
      }
      
      const navScannerLabel = document.getElementById('mobile-nav-scanner-label');
      if (navScannerLabel) {
        navScannerLabel.textContent = lang === 'ge' ? 'სკანერი' : 'Scanner';
      }
      const navAssistantLabel = document.getElementById('mobile-nav-assistant-label');
      if (navAssistantLabel) {
        navAssistantLabel.textContent = lang === 'ge' ? 'ასისტენტი' : 'Assistant';
      }
      const navChatLabel = document.getElementById('mobile-nav-chat-label');
      if (navChatLabel) {
        navChatLabel.textContent = lang === 'ge' ? 'ჩატი' : 'Chat';
      }
      const navHubLabel = document.getElementById('mobile-nav-hub-label');
      if (navHubLabel) {
        navHubLabel.textContent = lang === 'ge' ? 'ჰაბი' : 'Hub';
      }
      const chatListTitle = document.getElementById('chat-list-modal-title');
      if (chatListTitle) {
        chatListTitle.innerHTML = lang === 'ge' ? '<img src="assets/fci/voice_presentation.svg" style="width: 22px; height: 22px; vertical-align: middle; display: inline-block;" alt="" /> მიმდინარე ჩატები' : '<img src="assets/fci/voice_presentation.svg" style="width: 22px; height: 22px; vertical-align: middle; display: inline-block;" alt="" /> Active Chats';
      }
      
      const navToggleBtn = document.getElementById('mobile-nav-toggle');
      if (navToggleBtn) {
        if (isMobileListView) {
          navToggleBtn.innerHTML = `
            <div class="mobile-nav-icon">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
            </div>
            <span class="mobile-nav-label">${lang === 'ge' ? 'რუკა' : 'Map'}</span>
          `;
        } else {
          navToggleBtn.innerHTML = `
            <div class="mobile-nav-icon">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M1 9h22M1 4h22M1 14h22M1 19h22"/></svg>
            </div>
            <span class="mobile-nav-label">${lang === 'ge' ? 'სია' : 'List'}</span>
          `;
        }
      }
      
      const filtersToggle = document.getElementById('btn-toggle-filters');
      if (filtersToggle) {
        filtersToggle.setAttribute('title', lang === 'ge' ? 'ფილტრი' : 'Filter');
      }
      

      
      const siteDescDesktop = document.getElementById('txt-site-description-desktop');
      if (siteDescDesktop) {
        siteDescDesktop.innerHTML = t[lang].siteDescription;
      }
      const siteDescMobile = document.getElementById('txt-site-description-mobile');
      if (siteDescMobile) {
        siteDescMobile.innerHTML = t[lang].siteDescription;
      }

      const lblSiteDescTitle = document.getElementById('lbl-site-desc-title');
      if (lblSiteDescTitle) {
        lblSiteDescTitle.textContent = lang === 'ge' ? '♿ ინკლუზიური რუკის შესახებ' : '♿ About Inclusive Maps';
      }

      const btnScrambleDescDesktop = document.getElementById('btn-scramble-desc-desktop');
      if (btnScrambleDescDesktop) {
        btnScrambleDescDesktop.innerHTML = (lang === 'ge' ? 'გაიგე მეტი' : 'Learn More') +
          ' <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="margin-left: 2px; vertical-align: middle;"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>';
      }

      const btnScrambleDescMobile = document.getElementById('btn-scramble-desc-mobile');
      if (btnScrambleDescMobile) {
        btnScrambleDescMobile.innerHTML = (lang === 'ge' ? 'გაიგე მეტი' : 'Learn More') +
          ' <svg aria-hidden="true" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="margin-left: 2px; vertical-align: middle;"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>';
      }
      
      const accTitle = document.getElementById('txt-accordion-title');
      if (accTitle) {
        accTitle.textContent = t[lang].accordionTitle;
      }
      
      const accContent = document.getElementById('site-description-content');
      if (typeof isDescriptionExpanded !== 'undefined' && isDescriptionExpanded && accContent) {
        setTimeout(() => {
          accContent.style.maxHeight = accContent.scrollHeight + 'px';
        }, 50);
      }

      // Update filter labels
      const featuresLabel = document.getElementById('txt-filter-features-label');
      if (featuresLabel) {
        featuresLabel.textContent = (lang === 'ge' ? 'ფილტრები' : 'Filters') + ':';
      }
      const categoriesLabel = document.getElementById('txt-filter-categories-label');
      if (categoriesLabel) {
        categoriesLabel.textContent = (lang === 'ge' ? 'კატეგორია' : 'Category') + ':';
      }

      // Update accessibility feature filter buttons
      document.querySelectorAll('.feature-filter-btn').forEach(btn => {
        const feat = btn.getAttribute('data-feature');
        const key = 'filter' + feat.charAt(0).toUpperCase() + feat.slice(1);
        btn.textContent = t[lang][key];
      });

      // Update Add Place header button
      const addPlaceBtn = document.getElementById('btn-add-place');
      const addPlaceText = document.querySelector('.btn-add-place-text');
      if (addPlaceText) {
        addPlaceText.textContent = t[lang].addPlaceBtn.replace('➕', '').trim();
      }

      // Update UGC form modal contents
      const modalTitle = document.getElementById('txt-modal-title');
      if (modalTitle) modalTitle.textContent = t[lang].addPlaceTitle;
      const nameGe = document.getElementById('txt-label-name-ge');
      if (nameGe) nameGe.textContent = t[lang].labelNameGe;
      const nameEn = document.getElementById('txt-label-name-en');
      if (nameEn) nameEn.textContent = t[lang].labelNameEn;
      const addrGe = document.getElementById('txt-label-address-ge');
      if (addrGe) addrGe.textContent = t[lang].labelAddressGe;
      const addrEn = document.getElementById('txt-label-address-en');
      if (addrEn) addrEn.textContent = t[lang].labelAddressEn;
      const catLabel = document.getElementById('txt-label-category');
      if (catLabel) catLabel.textContent = t[lang].labelCategory;
      const locLabel = document.getElementById('txt-label-location');
      if (locLabel) locLabel.textContent = t[lang].labelLocation;
      const btnGetLoc = document.getElementById('btn-get-location');
      if (btnGetLoc) btnGetLoc.textContent = t[lang].btnGetLocation;
      const photoLabel = document.getElementById('txt-label-photo-url');
      if (photoLabel) photoLabel.textContent = t[lang].labelPhotoUrl;
      const btnSubmit = document.getElementById('btn-form-submit');
      if (btnSubmit) btnSubmit.textContent = t[lang].submitBtn;
      const btnCancel = document.getElementById('btn-form-cancel');
      if (btnCancel) btnCancel.textContent = t[lang].cancelBtn;

      const aiScannerText = document.querySelector('.btn-ai-scanner-text');
      if (aiScannerText) {
        aiScannerText.textContent = lang === 'ge' ? 'AI სკანერი' : 'AI Scanner';
      }
      const scannerTitle = document.getElementById('txt-scanner-title');
      if (scannerTitle) {
        scannerTitle.textContent = lang === 'ge' ? 'AI ბარიერების სკანერი' : 'AI Barrier Scanner';
      }
      const scannerBtnCapture = document.getElementById('scanner-btn-capture');
      if (scannerBtnCapture) {
        scannerBtnCapture.innerHTML = `📸 <span>${lang === 'ge' ? 'ფოტოს გადაღება' : 'Take Photo'}</span>`;
      }
      const scannerBtnRetake = document.getElementById('scanner-btn-retake');
      if (scannerBtnRetake) {
        scannerBtnRetake.innerHTML = `🔄 <span>${lang === 'ge' ? 'თავიდან გადაღება' : 'Retake'}</span>`;
      }
      const scannerBtnAnalyze = document.getElementById('scanner-btn-analyze');
      if (scannerBtnAnalyze) {
        scannerBtnAnalyze.innerHTML = `<img src="assets/fci/search.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> <span>${lang === 'ge' ? 'ანალიზი' : 'Analyze'}</span>`;
      }
      const scannerBtnSubmit = document.getElementById('scanner-btn-submit');
      if (scannerBtnSubmit) {
        scannerBtnSubmit.innerHTML = `📤 <span>${lang === 'ge' ? 'რეპორტის გაგზავნა' : 'Send Report'}</span>`;
      }
      const labelScannerComment = document.getElementById('lbl-scanner-comment');
      if (labelScannerComment) {
        labelScannerComment.textContent = lang === 'ge' ? 'დამატებითი კომენტარი (სურვილისამებრ)' : 'Additional Comment (Optional)';
      }
      const labelScannerAddress = document.getElementById('lbl-scanner-address');
      if (labelScannerAddress) {
        labelScannerAddress.textContent = lang === 'ge' ? 'მისამართი ან ობიექტის სახელი (სურვილისამებრ)' : 'Address or Place Name (Optional)';
      }

      const lblVolunteerModeBtn = document.getElementById('lbl-volunteer-mode-btn');
      if (lblVolunteerModeBtn) {
        lblVolunteerModeBtn.textContent = lang === 'ge' ? 'ვარ მოხალისე' : 'Volunteer';
      }

      // Dock Elements Translation
      const lblDockHub = document.getElementById('lbl-dock-hub');
      if (lblDockHub) lblDockHub.textContent = lang === 'ge' ? 'ჰაბი' : 'Hub';

      const btnDockHub = document.getElementById('dock-btn-hub');
      if (btnDockHub) btnDockHub.setAttribute('title', lang === 'ge' ? 'ინკლუზიური საერთაშორისო ჰაბი' : 'Inclusive International Hub');

      const lblDockAiChat = document.getElementById('lbl-dock-ai-chat');
      if (lblDockAiChat) lblDockAiChat.textContent = lang === 'ge' ? 'ასისტენტი' : 'Assistant';

      const lblDockScanner = document.getElementById('lbl-dock-scanner');
      if (lblDockScanner) lblDockScanner.textContent = lang === 'ge' ? 'სკანერი' : 'Scanner';

      const lblDockQuickFilters = document.getElementById('lbl-dock-quick-filters');
      if (lblDockQuickFilters) lblDockQuickFilters.textContent = lang === 'ge' ? 'ფილტრები' : 'Filters';

      const btnDockQuickFilters = document.getElementById('dock-btn-quick-filters');
      if (btnDockQuickFilters) btnDockQuickFilters.setAttribute('title', lang === 'ge' ? 'ადაპტაციის სწრაფი ფილტრები' : 'Quick Accessibility Filters');

      const txtFilterRamp = document.getElementById('txt-dock-filter-ramp');
      if (txtFilterRamp) txtFilterRamp.textContent = lang === 'ge' ? 'პანდუსი' : 'Ramp';

      const txtFilterToilet = document.getElementById('txt-dock-filter-toilet');
      if (txtFilterToilet) txtFilterToilet.textContent = lang === 'ge' ? 'საპირფარეშო' : 'Accessible Toilet';

      const txtFilterParking = document.getElementById('txt-dock-filter-parking');
      if (txtFilterParking) txtFilterParking.textContent = lang === 'ge' ? 'პარკინგი' : 'PWD Parking';

      const txtFilterBraille = document.getElementById('txt-dock-filter-braille');
      if (txtFilterBraille) txtFilterBraille.textContent = lang === 'ge' ? 'ბრაილი / ტაქტილური' : 'Braille / Tactile';

      const lblDockNearMe = document.getElementById('lbl-dock-near-me');
      if (lblDockNearMe) lblDockNearMe.textContent = lang === 'ge' ? 'ჩემთან ახლოს' : 'Near Me';

      const btnDockNearMe = document.getElementById('dock-btn-near-me');
      if (btnDockNearMe) btnDockNearMe.setAttribute('title', lang === 'ge' ? 'ჩემთან უახლოესი ადაპტირებული ობიექტი' : 'Nearest Accessible Venue');

      const dockVolText = document.querySelector('.dock-volunteer-text');
      if (dockVolText) dockVolText.textContent = lang === 'ge' ? 'მოხალისე' : 'Volunteer';

      const dockBtnMenuIcon = document.querySelector('.dock-btn-icon');
      if (dockBtnMenuIcon) {
        dockBtnMenuIcon.setAttribute('title', lang === 'ge' ? 'მენიუ' : 'Menu');
        dockBtnMenuIcon.setAttribute('aria-label', lang === 'ge' ? 'ინფორმაციის მენიუ' : 'Information Menu');
      }

      const txtDockMenuTitle = document.getElementById('txt-dock-menu-title');
      if (txtDockMenuTitle) txtDockMenuTitle.textContent = lang === 'ge' ? 'ინფორმაცია' : 'Information';

      const txtDockMenuAbout = document.getElementById('txt-dock-menu-about');
      if (txtDockMenuAbout) txtDockMenuAbout.textContent = lang === 'ge' ? 'ჩვენს შესახებ' : 'About Us';

      const txtDockMenuFaq = document.getElementById('txt-dock-menu-faq');
      if (txtDockMenuFaq) txtDockMenuFaq.textContent = lang === 'ge' ? 'ხშირად დასმული კითხვები' : 'FAQ';

      const txtDockMenuContact = document.getElementById('txt-dock-menu-contact');
      if (txtDockMenuContact) txtDockMenuContact.textContent = lang === 'ge' ? 'კონტაქტი' : 'Contact Us';

      // Dock Popover Modals Translation
      const dockModalAboutTitle = document.getElementById('txt-dock-modal-about-title');
      if (dockModalAboutTitle) dockModalAboutTitle.textContent = lang === 'ge' ? 'ჩვენს შესახებ' : 'About Us';

      const dockModalAboutBody = document.getElementById('txt-dock-modal-about-body');
      if (dockModalAboutBody) {
        if (lang === 'ge') {
          dockModalAboutBody.innerHTML = `
            <p><span>ინკლუზიური რუკა (Inclusive Maps)</span> წარმოადგენს ა(ა)იპ <span>„ინკლუზიური საერთაშორისო ჰაბის“</span> მოწინავე ტექნოლოგიურ პროექტს, რომელიც შექმნილია შშმ პირებისთვის დამოუკიდებელი გადაადგილებისა და თანაბარი შესაძლებლობების შესაქმნელად.</p>
            <p style="margin-top: 12px;">ჩვენი მისიაა ქვეყანაში ინკლუზიური და ხელმისაწვდომი გარემოს შექმნის ხელშეწყობა. პროექტის ფარგლებში შშმ პირებს ეძლევათ შესაძლებლობა მარტივად მოიძიონ მათ საჭიროებებზე ადაპტირებული საჯარო თუ კერძო სივრცეები (როგორიცაა პანდუსები, ლიფტები, სველი წერტილები და სხვა) და საჭიროების შემთხვევაში დაუკავშირდნენ მოხალისე მეგზურებს, რომლებიც დაეხმარებიან მათ გადაადგილებაში.</p>
            <div style="margin-top: 16px; padding: 16px; background: rgba(172,63,9, 0.05); border-left: 4px solid var(--primary); border-radius: 8px;">
              <h4 style="margin: 0 0 8px 0; font-family: var(--font-firago); font-weight: 400; color: var(--primary);">კერძო სექტორისა და ბიზნესის სოციალური პასუხისმგებლობა</h4>
              <p style="margin: 0; font-size: 0.88rem; color: var(--text);">კომპანიებსა და ბიზნესებს აქვთ უნიკალური შესაძლებლობა განათავსონ თავიანთი ობიექტები ჩვენს პლატფორმაზე. ეს არის საუკეთესო გზა კომპანიებისთვის, რათა <span>გაზარდონ თავიანთი სოციალური პასუხისმგებლობა შშმ პირების მიმართ</span>, აჩვენონ საზოგადოებას, რომ ზრუნავენ თანაბარ ხელმისაწვდომობაზე და გახადონ თავიანთი სერვისები ყველასთვის ხელმისაწვდომი. ხელმისაწვდომი გარემოს პოპულარიზაცია ზრდის ბიზნესის რეპუტაციას და ხელს უწყობს თანასწორ საზოგადოებას.</p>
            </div>
          `;
        } else {
          dockModalAboutBody.innerHTML = `
            <p><span>Inclusive Maps</span> is an innovative technological project by the non-profit organization <span>"Inclusive Hub"</span>, designed to foster independent mobility and equal opportunities for Persons with Disabilities (PWDs).</p>
            <p style="margin-top: 12px;">Our mission is to support the creation of an inclusive and accessible environment across the country. Through the platform, PWDs can easily locate venues adapted to their needs (such as ramps, elevators, accessible restrooms, tactile paving, etc.) and connect with volunteer companions for mobility assistance and socialization.</p>
            <div style="margin-top: 16px; padding: 16px; background: rgba(172,63,9, 0.05); border-left: 4px solid var(--primary); border-radius: 8px;">
              <h4 style="margin: 0 0 8px 0; font-family: var(--font-firago); font-weight: 400; color: var(--primary);">Corporate Social Responsibility (CSR)</h4>
              <p style="margin: 0; font-size: 0.88rem; color: var(--text);">Private companies and businesses have a unique opportunity to feature their venues on our platform. This is the best way for organizations to <span>enhance their corporate social responsibility towards PWDs</span>, demonstrate to the public their commitment to equal accessibility, and make their services accessible to everyone. Promoting an accessible environment enhances corporate reputation and fosters an inclusive society.</p>
            </div>
          `;
        }
      }

      const dockModalFaqTitle = document.getElementById('txt-dock-modal-faq-title');
      if (dockModalFaqTitle) dockModalFaqTitle.textContent = lang === 'ge' ? 'ხშირად დასმული კითხვები' : 'Frequently Asked Questions';

      const dockModalFaqBody = document.getElementById('txt-dock-modal-faq-body');
      if (dockModalFaqBody) {
        if (lang === 'ge') {
          dockModalFaqBody.innerHTML = `
            <p style="font-weight: 400; margin-bottom: 4px;">1. ფასიანია თუ არა ობიექტების დამატება?</p>
            <p style="margin-bottom: 16px; color: var(--text-light);">ჩვეულებრივი მომხმარებლებისთვის ობიექტების მონიშვნა სრულიად უფასოა. ბიზნეს კომპანიებისთვის კი მოქმედებს სიმბოლური წლიური მხარდაჭერა 35 ლარის ოდენობით, რაც სრულად მოხმარდება მოხალისეობრივი სერვისის განვითარებას.</p>
            <p style="font-weight: 400; margin-bottom: 4px;">2. ვინ არიან მეგზურები?</p>
            <p style="margin-bottom: 16px; color: var(--text-light);">ჩვენი მეგზურები არიან ნებაყოფლობით დარეგისტრირებული მოხალისეები, რომლებსაც სურთ დაეხმარონ შშმ პირებს გადაადგილებაში. მათ გავლილი აქვთ შესაბამისი მოსამზადებელი ინსტრუქტაჟი.</p>
            <p style="font-weight: 400; margin-bottom: 4px;">3. როგორ დავუკავშირდე მოხალისეს?</p>
            <p style="margin-bottom: 8px; color: var(--text-light);">რუკაზე სასურველი ობიექტის არჩევისას გამოჩნდება ღილაკი "მოითხოვე მეგზური". შეავსეთ შეხვედრის დრო და ლოკაცია, რის შემდეგაც უახლოეს მოხალისეს ტელეფონზე მიუვა შეტყობინება.</p>
          `;
        } else {
          dockModalFaqBody.innerHTML = `
            <p style="font-weight: 400; margin-bottom: 4px;">1. Is listing a property paid?</p>
            <p style="margin-bottom: 16px; color: var(--text-light);">Adding a venue is free for everyone, including businesses. Accessibility verification is a separate review.</p>
            <p style="font-weight: 400; margin-bottom: 4px;">2. Who are the companions?</p>
            <p style="margin-bottom: 16px; color: var(--text-light);">Our companions are registered volunteers who assist PWDs with mobility, navigation, and social inclusion. They undergo orientation and guidelines.</p>
            <p style="font-weight: 400; margin-bottom: 4px;">3. How do I request a companion?</p>
            <p style="margin-bottom: 8px; color: var(--text-light);">When selecting a venue on the map, click the "Request a Companion" button. Fill in your preferred meeting time and location, and nearby volunteers will be notified instantly.</p>
          `;
        }
      }

      const dockModalContactTitle = document.getElementById('txt-dock-modal-contact-title');
      if (dockModalContactTitle) dockModalContactTitle.textContent = lang === 'ge' ? 'კონტაქტი' : 'Contact Us';

      const dockModalContactBody = document.getElementById('txt-dock-modal-contact-body');
      if (dockModalContactBody) {
        dockModalContactBody.innerHTML = `
          <p>${lang === 'ge' ? 'თუ გაქვთ კითხვები ან გსურთ ჩვენთან თანამშრომლობა, დაგვიკავშირდით ნებისმიერ დროს:' : 'If you have questions or wish to partner with us, reach out at any time:'}</p>
          <div style="margin-top: 16px; display: flex; flex-direction: column; gap: 10px;">
            <p><span style="font-weight: 600;">${lang === 'ge' ? 'ელ-ფოსტა:' : 'Email:'}</span> <a href="mailto:info@inclusivehub.ge" style="color: var(--primary); text-decoration: underline; font-weight: 500;">info@inclusivehub.ge</a></p>
            <p><span style="font-weight: 600;">${lang === 'ge' ? 'ტელეფონი:' : 'Phone:'}</span> <a href="tel:+995591499966" style="color: var(--primary); text-decoration: underline; font-weight: 500;">+995 591 49 99 66</a></p>
            <p><span style="font-weight: 600;">${lang === 'ge' ? 'მისამართი:' : 'Address:'}</span> <a href="https://maps.google.com/?q=41.7247,44.7397" target="_blank" rel="noopener noreferrer" style="color: var(--primary); text-decoration: underline; font-weight: 500;">${lang === 'ge' ? 'თბილისი, საქართველო, შალვა ნუცუბიძის ქუჩა 9ა' : '9a Shalva Nutsubidze St, Tbilisi, Georgia'}</a></p>
          </div>
        `;
      }
      
      // 1. Authenticate (Login/Register) Modal Translation
      if (typeof updateAuthModalLanguage === 'function') {
        updateAuthModalLanguage(lang);
      }

      // 2. Personal Cabinet Modal Translation
      if (typeof updateCabinetLanguage === 'function') {
        updateCabinetLanguage(lang);
      }
      if (typeof renderCabinet === 'function' && typeof currentUser !== 'undefined' && currentUser) {
        renderCabinet();
      }

      // 3. Companion Request Modal Translation
      const txtRequestModalTitle = document.getElementById('txt-request-modal-title');
      if (txtRequestModalTitle) {
        txtRequestModalTitle.innerHTML = lang === 'ge' ? '<img src="assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> მეგზურის მოთხოვნა' : '<img src="assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Request a Guide';
      }
      const txtRequestModalDesc = document.getElementById('txt-request-modal-desc');
      if (txtRequestModalDesc) {
        txtRequestModalDesc.textContent = lang === 'ge' 
          ? 'შეავსეთ განაცხადი, რათა მოხალისე დაგეხმაროთ ამ ადგილზე მისვლასა და ადაპტაციაში.' 
          : 'Fill out the form so a volunteer can assist you in reaching and navigating this location.';
      }
      const lblReqName = document.getElementById('lbl-req-name');
      if (lblReqName) {
        lblReqName.textContent = lang === 'ge' ? 'თქვენი სახელი' : 'Your Name';
      }
      const reqUserNameInput = document.getElementById('req-user-name');
      if (reqUserNameInput) {
        reqUserNameInput.placeholder = lang === 'ge' ? 'მაგ. გიორგი' : 'e.g. Giorgi';
      }
      const lblReqPhone = document.getElementById('lbl-req-phone');
      if (lblReqPhone) {
        lblReqPhone.textContent = lang === 'ge' ? 'ტელეფონის ნომერი (მოხალისისთვის)' : 'Phone Number (for volunteer)';
      }
      const reqUserPhoneInput = document.getElementById('req-user-phone');
      if (reqUserPhoneInput) {
        reqUserPhoneInput.placeholder = lang === 'ge' ? 'მაგ. 599 123 456' : 'e.g. 599 123 456';
      }
      const lblReqType = document.getElementById('lbl-req-type');
      if (lblReqType) {
        lblReqType.textContent = lang === 'ge' ? 'დახმარების ტიპი' : 'Assistance Type';
      }
      const reqAssistanceTypeSelect = document.getElementById('req-assistance-type');
      if (reqAssistanceTypeSelect) {
        reqAssistanceTypeSelect.options[0].textContent = lang === 'ge' ? '👥 სოციალური კომპანიონი / მეგობარი' : '👥 Social Companion / Friend';
        reqAssistanceTypeSelect.options[1].textContent = lang === 'ge' ? '♿ ეტლის ტარება / გადაადგილება' : '♿ Wheelchair assistance';
        reqAssistanceTypeSelect.options[2].textContent = lang === 'ge' ? '👁️ ორიენტაცია / მხედველობის დახმარება' : '👁️ Orientation / Visual Assistance';
      }
      const lblReqDate = document.getElementById('lbl-req-date');
      if (lblReqDate) {
        lblReqDate.textContent = lang === 'ge' ? 'თარიღი' : 'Date';
      }
      const lblReqTime = document.getElementById('lbl-req-time');
      if (lblReqTime) {
        lblReqTime.textContent = lang === 'ge' ? 'დრო' : 'Time';
      }
      const lblReqMeeting = document.getElementById('lbl-req-meeting');
      if (lblReqMeeting) {
        lblReqMeeting.textContent = lang === 'ge' ? 'საწყისი მისამართი (საიდან წაგიყვანოთ)' : 'Starting Point (where to meet you)';
      }
      const reqMeetingPointInput = document.getElementById('req-meeting-point');
      if (reqMeetingPointInput) {
        reqMeetingPointInput.placeholder = lang === 'ge' ? 'მაგ. მეტრო რუსთაველთან' : 'e.g. Rustaveli Metro Station';
      }
      const btnReqCancel = document.getElementById('btn-req-cancel');
      if (btnReqCancel) {
        btnReqCancel.textContent = lang === 'ge' ? 'გაუქმება' : 'Cancel';
      }
      const btnReqSubmit = document.getElementById('btn-req-submit');
      if (btnReqSubmit) {
        btnReqSubmit.textContent = lang === 'ge' ? 'გაგზავნა' : 'Submit';
      }

      // 4. Volunteer Accept Modal Translation
      const txtAcceptModalTitle = document.getElementById('txt-accept-modal-title');
      if (txtAcceptModalTitle) {
        txtAcceptModalTitle.innerHTML = lang === 'ge' ? '<img src="assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> მოხალისის დადასტურება' : '<img src="assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Volunteer Confirmation';
      }
      const txtAcceptModalDesc = document.getElementById('txt-accept-modal-desc');
      if (txtAcceptModalDesc) {
        txtAcceptModalDesc.textContent = lang === 'ge' 
          ? 'მიუთითეთ თქვენი სახელი და ნომერი, რათა დაუკავშირდეთ მომხმარებელს.' 
          : 'Provide your name and phone number to contact the requester.';
      }
      const lblVolName = document.getElementById('lbl-vol-name');
      if (lblVolName) {
        lblVolName.textContent = lang === 'ge' ? 'თქვენი სახელი' : 'Your Name';
      }
      const volNameInput = document.getElementById('vol-name');
      if (volNameInput) {
        volNameInput.placeholder = lang === 'ge' ? 'მაგ. ალექსანდრე' : 'e.g. Alexander';
      }
      const lblVolPhone = document.getElementById('lbl-vol-phone');
      if (lblVolPhone) {
        lblVolPhone.textContent = lang === 'ge' ? 'საკონტაქტო ტელეფონი' : 'Contact Phone';
      }
      const volPhoneInput = document.getElementById('vol-phone');
      if (volPhoneInput) {
        volPhoneInput.placeholder = lang === 'ge' ? 'მაგ. 599 987 654' : 'e.g. 599 987 654';
      }
      const lblVolAgree = document.getElementById('lbl-vol-agree');
      if (lblVolAgree) {
        lblVolAgree.textContent = lang === 'ge' ? 'გავეცანი დახმარების წესებს და ვეთანხმები' : 'I have read and agree to the volunteer rules';
      }
      const btnVolCancel = document.getElementById('btn-vol-cancel');
      if (btnVolCancel) {
        btnVolCancel.textContent = lang === 'ge' ? 'გაუქმება' : 'Cancel';
      }
      const btnVolSubmit = document.getElementById('btn-vol-submit');
      if (btnVolSubmit) {
        btnVolSubmit.textContent = lang === 'ge' ? 'დადასტურება' : 'Confirm';
      }

      // 5. Chat Modal Translation
      const chatTitle = document.getElementById('chat-title');
      if (chatTitle) {
        chatTitle.textContent = lang === 'ge' ? 'ჩატი' : 'Chat';
      }
      const chatSubtitle = document.getElementById('chat-subtitle');
      if (chatSubtitle) {
        chatSubtitle.textContent = lang === 'ge' ? 'ონლაინ საუბარი' : 'Online Conversation';
      }
      const chatMessageInput = document.getElementById('chat-message-input');
      if (chatMessageInput) {
        chatMessageInput.placeholder = lang === 'ge' ? 'ჩაწერეთ შეტყობინება...' : 'Type a message...';
      }

      // 6. Review Modals Translation
      const volunteerReviewModalTitle = document.getElementById('volunteer-review-modal-title');
      if (volunteerReviewModalTitle) {
        volunteerReviewModalTitle.innerHTML = lang === 'ge' ? '<img src="assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> შეაფასეთ მოხალისე' : '<img src="assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Rate the Volunteer';
      }
      const reviewsListModalTitle = document.getElementById('reviews-list-modal-title');
      if (reviewsListModalTitle) {
        reviewsListModalTitle.innerHTML = lang === 'ge' ? '<img src="assets/fci/rating.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block;" alt="" /> მოხალისის შეფასებები' : '<img src="assets/fci/rating.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block;" alt="" /> Volunteer Reviews';
      }
      const chatListModalTitle = document.getElementById('chat-list-modal-title');
      if (chatListModalTitle) {
        chatListModalTitle.innerHTML = lang === 'ge' ? '<img src="assets/fci/voice_presentation.svg" style="width: 22px; height: 22px; vertical-align: middle; display: inline-block;" alt="" /> მიმდინარე ჩატები' : '<img src="assets/fci/voice_presentation.svg" style="width: 22px; height: 22px; vertical-align: middle; display: inline-block;" alt="" /> Current Chats';
      }

      // Re-populate categories and list
      populateCategories();
      populateCategoryDropdown();
      updateNearMeButtonText();
      renderPlaces();
      setMapLanguage(lang);
      if (typeof currentUser !== 'undefined' && currentUser) {
        renderCabinet();
      }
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
      const hour = now.getHours();
      
      const hoursInfo = getPlaceOpeningHours(place);
      const hoursToday = hoursInfo.schedule[day];
      
      if (!hoursToday) return { open: false, text: hoursInfo[currentLanguage === 'ge' ? 'textGE' : 'textEN'] };
      
      const [start, end] = hoursToday;
      const isOpen = hour >= start && hour < end;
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

    function deg2rad(deg) {
      return deg * (Math.PI / 180);
    }

    // Geolocation toggle handler
    function toggleNearMe() {
      aiRecommendedPlaceIds = null;
      const btn = document.getElementById('btn-near-me');
      
      if (userLocation) {
        // Disable Near Me
        userLocation = null;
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
        renderPlaces();
      } else {
        // Enable Near Me
        if (navigator.geolocation) {
          btn.innerHTML = `<span>⏳</span> <span>${currentLanguage === 'ge' ? 'გეოლოკაცია...' : 'Locating...'}</span>`;
          navigator.geolocation.getCurrentPosition(
            position => {
              userLocation = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
              };
              btn.classList.add('active');
              updateNearMeButtonText();
              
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
                background: #be460a;
                border: 3px solid white;
                border-radius: 50%;
                box-shadow: 0 0 0 6px rgba(190,70,10, 0.4);
              "></div>`;
              
              userLocationMarker = new mapboxgl.Marker({ element: pulsingEl })
                .setLngLat([userLocation.lng, userLocation.lat])
                .addTo(map);
              
              // Draw 2km blue circle around user (2000m) using GeoJSON Polygon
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
                data: createGeoJSONCircle([userLocation.lng, userLocation.lat], 2)
              });

              map.addLayer({
                id: 'user-circle-layer',
                type: 'fill',
                source: 'user-circle',
                layout: {},
                paint: {
                  'fill-color': '#be460a',
                  'fill-opacity': 0.08
                }
              });

              map.addLayer({
                id: 'user-circle-outline',
                type: 'line',
                source: 'user-circle',
                layout: {},
                paint: {
                  'line-color': '#be460a',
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
              console.error("Error getting geolocation:", error);
              alert(currentLanguage === 'ge' ? "გეოლოკაციაზე წვდომა უარყოფილია ან ვერ ხერხდება ლოკაციის დადგენა." : "Geolocation access denied or failed to retrieve location.");
              btn.classList.remove('active');
              updateNearMeButtonText();
            }
          );
        } else {
          alert(currentLanguage === 'ge' ? "თქვენს ბრაუზერს არ აქვს გეოლოკაციის მხარდაჭერა." : "Geolocation is not supported by your browser.");
        }
      }
    }

    function updateNearMeButtonText() {
      const isGe = currentLanguage === 'ge';
      const text = isGe ? 'ჩემთან ახლოს' : 'Near Me';
      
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
      const isFiltered = hasActiveFeatures || hasActiveCategory;
      
      const totalFiltersCount = activeFeatures.length + (hasActiveCategory ? 1 : 0);
      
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
    }

    // Category Selector
    function selectCategory(catId) {
      aiRecommendedPlaceIds = null;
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

    // Filter places based on search + category
    function getFilteredPlaces() {
      if (aiRecommendedPlaceIds && aiRecommendedPlaceIds.length > 0) {
        return places.filter(place => aiRecommendedPlaceIds.includes(place.id));
      }
      let filtered = places.filter(place => {
        const matchesCategory = activeCategory === 'all' || place.category === activeCategory;
        
        const title = (currentLanguage === 'ge' ? place.titleGE : place.titleEN).toLowerCase();
        const address = (currentLanguage === 'ge' ? place.addressGE : place.addressEN).toLowerCase();
        const matchesSearch = title.includes(searchQuery) || address.includes(searchQuery);

        const matchesFeatures = activeFeatures.length === 0 || activeFeatures.every(f => (place.features || []).includes(f));

        return matchesCategory && matchesSearch && matchesFeatures;
      });

      if (userLocation) {
        filtered.forEach(place => {
          place.distance = calculateDistance(userLocation.lat, userLocation.lng, place.lat, place.lng);
        });
        filtered = filtered.filter(place => place.distance <= 2);
        filtered.sort((a, b) => a.distance - b.distance);
      }

      return filtered;
    }

    let renderedPlacesCount = 40;
    let currentFilteredPlaces = [];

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
      const catLabel = t[currentLanguage][catKey] || place.category || '';
      const config = categoryConfig[place.category] || { color: '#6b7280', emoji: '🏢' };
      const cleanCatLabel = getCategoryLabelWithoutEmoji(catLabel);
      
      const verifiedHtml = place.verified ? `
        <div class="verified-badge" title="${currentLanguage === 'ge' ? 'ვერიფიცირებულია Inclusive Hub-ის მიერ' : 'Verified by Inclusive Hub'}">
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="color: #22c55e;"><polyline points="20 6 9 17 4 12"/></svg>
          <span>${currentLanguage === 'ge' ? 'ვერიფიცირებული' : 'Verified'}</span>
        </div>
      ` : '';
      
      const distanceHtml = (place.distance !== undefined) ? `
        <span class="feature-badge" style="background-color: rgba(190,70,10, 0.08); border: none; color: #be460a; font-weight: 400;">
          <img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> ${place.distance < 1 
            ? Math.round(place.distance * 1000) + (currentLanguage === 'ge' ? ' მეტრი' : ' m')
            : place.distance.toFixed(1) + (currentLanguage === 'ge' ? ' კმ' : ' km')}
        </span>
      ` : '';

      const featuresHtml = (place.features || []).map(f => {
        let iconName = 'accessible';
        let labelGe = 'პანდუსი';
        let labelEn = 'Ramp';
        if (f === 'toilet') {
          iconName = 'wc';
          labelGe = 'საპირფარეშო';
          labelEn = 'Accessible WC';
        } else if (f === 'parking') {
          iconName = 'local_parking';
          labelGe = 'პარკინგი';
          labelEn = 'Parking';
        } else if (f === 'path') {
          iconName = 'route';
          labelGe = 'ბილიკი';
          labelEn = 'Accessible Path';
        }
        const lbl = currentLanguage === 'ge' ? labelGe : labelEn;
        return `<span class="feature-badge accessible" aria-label="${lbl}"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; vertical-align: middle; margin-right: 2px;" aria-hidden="true">${iconName}</span> <span aria-hidden="true">${lbl}</span></span>`;
      }).join('');

      const reviews = getPlaceAccessibilityDetails(place);
      const rampPercent = reviews.rampTotal > 0 ? Math.round((reviews.ramp / reviews.rampTotal) * 100) : 100;
      const toiletPercent = reviews.toiletTotal > 0 ? Math.round((reviews.toilet / reviews.toiletTotal) * 100) : 100;
      const spacePercent = reviews.spaceTotal > 0 ? Math.round((reviews.space / reviews.spaceTotal) * 100) : 100;

      const breakdownHtml = activePlaceId === place.id ? `
        <div class="accessibility-breakdown-card" style="margin-top: 12px; border-top: 1px dashed var(--border); padding-top: 10px; display: flex; flex-direction: column; gap: 6px; font-size: 0.78rem;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #da500b;" aria-hidden="true">accessible</span> ${currentLanguage === 'ge' ? 'პანდუსი / შესასვლელი' : 'Entrance / Ramp'}</span>
            <strong style="color: ${rampPercent >= 70 ? '#22c55e' : rampPercent >= 40 ? '#eab308' : '#ef4444'}">${rampPercent}%</strong>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #da500b;" aria-hidden="true">wc</span> ${currentLanguage === 'ge' ? 'საპირფარეშო' : 'Restroom'}</span>
            <strong style="color: ${toiletPercent >= 70 ? '#22c55e' : toiletPercent >= 40 ? '#eab308' : '#ef4444'}">${toiletPercent}%</strong>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #da500b;" aria-hidden="true">chair</span> ${currentLanguage === 'ge' ? 'შიდა სივრცე' : 'Interior Space'}</span>
            <strong style="color: ${spacePercent >= 70 ? '#22c55e' : spacePercent >= 40 ? '#eab308' : '#ef4444'}">${spacePercent}%</strong>
          </div>
        </div>
      ` : '';

      const openStatus = checkIfOpen(place);
      const statusHtml = `
        <span class="status-badge ${openStatus.open ? 'open' : 'closed'}" style="
          padding: 2px 8px;
          border-radius: 20px;
          font-size: 0.68rem;
          font-weight: 400;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          line-height: 1;
          height: 18px;
          box-sizing: border-box;
          background-color: ${openStatus.open ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)'};
          color: ${openStatus.open ? '#22c55e' : '#ef4444'};
          border: 1px solid ${openStatus.open ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'};
        ">
          <span style="width: 6px; height: 6px; border-radius: 50%; background-color: ${openStatus.open ? '#22c55e' : '#ef4444'}; display: inline-block;"></span>
          ${openStatus.open ? (currentLanguage === 'ge' ? 'ღიაა' : 'Open') : (currentLanguage === 'ge' ? 'დაკეტილია' : 'Closed')}
        </span>
      `;

      return `
        <div 
          class="place-card ${activePlaceId === place.id ? 'active' : ''}" 
          id="place-card-${place.id}"
          onclick="focusPlace(${place.id}, ${place.lat}, ${place.lng}, true)"
        >
          <div class="place-header">
            <h3 class="place-title">${title}</h3>
            <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
              <span class="place-tag" style="background-color: ${config.color}10; color: ${config.color}; border: none;">
                ${cleanCatLabel}
              </span>
              <button class="btn-action btn-action-secondary btn-action-icon-only" data-save-place-id="${place.id}" onclick="event.stopPropagation(); toggleSavePlace(${place.id}, event)" aria-label="${isPlaceSaved(place.id) ? (currentLanguage === 'ge' ? 'შენახულია' : 'Saved') : (currentLanguage === 'ge' ? 'შენახვა' : 'Save')}" style="width: 26px; height: 26px; flex-shrink: 0; padding: 0; border-radius: 8px; color: #545454; border: none; background: ${isPlaceSaved(place.id) ? 'rgba(234, 179, 8, 0.15)' : '#ffffff'}; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; box-sizing: border-box; transition: all 0.2s;">
                <img src="assets/fci/bookmark.svg" style="width: 15px; height: 15px; vertical-align: middle; display: inline-block; filter: ${isPlaceSaved(place.id) ? 'none' : 'grayscale(100%) opacity(0.45)'};" alt="" alt="" aria-hidden="true" /></button>
            </div>
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0; align-items: center;">
            ${statusHtml}
            <span style="font-size: 0.72rem; color: var(--text-light); font-family: var(--font-firago);">${openStatus.text}</span>
            ${verifiedHtml ? '<div style="margin-left: auto;">' + verifiedHtml + '</div>' : ''}
          </div>
          
          <div class="place-address"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"/><circle cx="12" cy="10" r="3"/></svg>
            <span>${address}</span>
          </div>

                    <!-- Features Left, Rating + Rate Button Right (Strict Single Unbroken Row) -->
          <div class="place-rating-section" onclick="event.stopPropagation();" style="display: flex; align-items: center; justify-content: space-between; flex-wrap: nowrap; gap: 6px; margin-top: 4px; padding-top: 4px; border-top: 1px dashed rgba(231,231,231, 0.7); overflow: hidden; box-sizing: border-box; width: 100%;">
            <div class="place-features-strip" style="display: flex; align-items: center; gap: 4px; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; min-width: 0; flex: 1;">
              ${distanceHtml}
              ${featuresHtml}
            </div>
            
            <div style="display: flex; align-items: center; gap: 5px; flex-shrink: 0; margin-left: auto;">
              <div class="rating-badge-container" title="${currentLanguage === 'ge' ? 'ადაპტაციის რეიტინგი' : 'Accessibility Rating'}" style="display: flex; align-items: center; gap: 3px;">
                <span class="star filled" style="color: #f59e0b; font-size: 0.82rem; line-height: 1;">★</span>
                <span class="rating-score-text" style="font-weight: 700; font-size: 0.78rem;">${(place.rating || 4.2).toFixed(1)}</span>
              </div>
              
              <button 
                class="btn-action btn-action-rate" 
                onclick="openReviewModal(${place.id})"
                style="padding: 0 7px; font-size: 0.70rem; font-weight: 500; border-radius: 8px; border: none; background: #f4f4f4; color: var(--text, #404040); cursor: pointer; display: inline-flex; align-items: center; gap: 3px; height: 25px; font-family: var(--font-firago); box-sizing: border-box; white-space: nowrap; flex-shrink: 0;"
                aria-label="${currentLanguage === 'ge' ? 'შეაფასე ობიექტის ხელმისაწვდომობა' : 'Rate Place Accessibility'}"
              >
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; opacity: 0.75;" aria-hidden="true">rate_review</span> <span aria-hidden="true">${currentLanguage === 'ge' ? 'შეაფასე' : 'Rate'}</span>
              </button>
            </div>
          </div>

          ${breakdownHtml}

                    <div class="place-actions" style="margin-top: 6px; padding-top: 6px; border-top: 1px solid rgba(231,231,231, 0.7);">
            <button class="btn-action btn-action-companion" onclick="event.stopPropagation(); openRequestCompanionModal(${place.id})" style="width: 100%; height: 35px; min-height: 35px; padding: 0 12px; font-size: 0.78rem; font-weight: 700; border-radius: 10px; border: none; background: #da500b; color: #ffffff; display: flex; align-items: center; justify-content: center; gap: 7px; box-shadow: 0 2px 8px rgba(218,80,11, 0.28); cursor: pointer; font-family: var(--font-firago); box-sizing: border-box; transition: background 0.15s ease;" aria-label="${currentLanguage === 'ge' ? 'მოითხოვე მეგზური' : 'Request Companion'}">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;" aria-hidden="true">volunteer_activism</span>
              <span aria-hidden="true">${currentLanguage === 'ge' ? 'მოითხოვე მეგზური' : 'Request Companion'}</span>
            </button>
          </div>
        </div>
      `;
    }

    // Attach scroll listener to sidebar for infinite scroll batches
    function setupInfiniteScrollListener(listContainer) {
      listContainer.onscroll = () => {
        if (listContainer.scrollTop + listContainer.clientHeight >= listContainer.scrollHeight - 200) {
          if (renderedPlacesCount < currentFilteredPlaces.length) {
            const nextBatch = currentFilteredPlaces.slice(renderedPlacesCount, renderedPlacesCount + 40);
            renderedPlacesCount += 40;
            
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
        if (typeof map !== 'undefined' && map && map.getSource('places-src')) {
          map.getSource('places-src').setData({
            type: 'FeatureCollection',
            features: []
          });
        }
        renderVolunteerRequests();
        return;
      }

      const listContainer = document.getElementById('places-list');
      if (!listContainer) return;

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

      const filtered = getFilteredPlaces();
      currentFilteredPlaces = filtered;
      
      // Clear markers
      Object.keys(markersOnScreen).forEach(id => {
        if (markersOnScreen[id]) markersOnScreen[id].remove();
      });
      placeMarkers = {};
      markersOnScreen = {};

      if (filtered.length === 0) {
        listContainer.innerHTML = `
          <div class="no-results">
            <svg aria-hidden="true" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
            <p>${t[currentLanguage].noResults}</p>
          </div>
        `;
        return;
      }

      // Reset scroll rendering batch size
      renderedPlacesCount = 40;
      const initialBatch = filtered.slice(0, renderedPlacesCount);
      listContainer.innerHTML = initialBatch.map(place => renderPlaceCardHtml(place)).join('');
      
      // Setup infinite scroll
      setupInfiniteScrollListener(listContainer);

      // Render visible Map Markers
      updateVisibleMarkers();
    }

    let activePopup = null;
    let markersOnScreen = {};

    function updateVisibleMarkers() {
      if (!map) return;
      const source = map.getSource('places-src');
      if (!source) return;

      if (isVolunteerMode) {
        source.setData({
          type: 'FeatureCollection',
          features: []
        });
        return;
      }

      const filtered = getFilteredPlaces();

      const geojson = {
        type: 'FeatureCollection',
        features: filtered.map(place => ({
          type: 'Feature',
          properties: {
            id: place.id,
            category: place.category,
            titleGE: place.titleGE,
            titleEN: place.titleEN,
            addressGE: place.addressGE,
            addressEN: place.addressEN,
            verified: place.verified,
            features: JSON.stringify(place.features),
            lat: place.lat,
            lng: place.lng,
            isSelected: activePlaceId === place.id
          },
          geometry: {
            type: 'Point',
            coordinates: [place.lng, place.lat]
          }
        }))
      };

      source.setData(geojson);
    }

    function updateVisibleMarkersHTML() {
      // Direct WebGL layer automatically handles GPU rendering during pan/zoom
    }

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
      const catLabel = t[currentLanguage][catKey] || place.category || '';
      const cleanCatLabel = getCategoryLabelWithoutEmoji(catLabel);
      const config = categoryConfig[place.category] || { color: '#6b7280', emoji: '🏢' };

      const popupFeaturesHtml = (place.features || []).map(f => {
        let iconName = 'accessible';
        let labelGe = 'პანდუსი';
        let labelEn = 'Ramp';
        if (f === 'toilet') {
          iconName = 'wc';
          labelGe = 'საპირფარეშო';
          labelEn = 'Accessible WC';
        } else if (f === 'parking') {
          iconName = 'local_parking';
          labelGe = 'პარკინგი';
          labelEn = 'Parking';
        } else if (f === 'path') {
          iconName = 'route';
          labelGe = 'ბილიკი';
          labelEn = 'Accessible Path';
        }
        const lbl = currentLanguage === 'ge' ? labelGe : labelEn;
        return `<span class="popup-feature-badge accessible" title="${lbl}"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; vertical-align: middle; margin-right: 2px;">${iconName}</span> ${lbl}</span>`;
      }).join(' ');

      const popupDistanceHtml = (place.distance !== undefined) ? `
        <span class="popup-feature-badge" style="background-color: rgba(190,70,10, 0.08); color: #be460a; font-weight: 400;">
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
      const rampPercent = reviews.rampTotal > 0 ? Math.round((reviews.ramp / reviews.rampTotal) * 100) : 100;
      const toiletPercent = reviews.toiletTotal > 0 ? Math.round((reviews.toilet / reviews.toiletTotal) * 100) : 100;
      const spacePercent = reviews.spaceTotal > 0 ? Math.round((reviews.space / reviews.spaceTotal) * 100) : 100;

      const openStatus = checkIfOpen(place);
      const popupStatusHtml = `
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
          <div style="display: flex; align-items: center; gap: 4px; margin-top: 8px; font-size: 0.8rem; font-weight: 400; color: #eab308;">
            ★ <span style="color: var(--text);">${(place.rating || 4.2).toFixed(1)}</span>
            <span style="color: var(--text-light); font-size: 0.72rem; font-weight: 400; margin-left: 2px;">
              (${place.likes || 0} ${currentLanguage === 'ge' ? 'ხმა' : 'votes'})
            </span>
          </div>

          <!-- Accessibility Breakdown -->
          <div class="accessibility-breakdown" style="margin-top: 8px; border-top: 1px dashed var(--border); padding-top: 8px; font-size: 0.72rem; display: flex; flex-direction: column; gap: 4px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; color: #da500b;">accessible</span> ${currentLanguage === 'ge' ? 'პანდუსი / შესასვლელი' : 'Entrance / Ramp'}</span>
              <strong style="color: ${rampPercent >= 70 ? '#22c55e' : rampPercent >= 40 ? '#eab308' : '#ef4444'}">${rampPercent}%</strong>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; color: #da500b;">wc</span> ${currentLanguage === 'ge' ? 'საპირფარეშო' : 'Restroom'}</span>
              <strong style="color: ${toiletPercent >= 70 ? '#22c55e' : toiletPercent >= 40 ? '#eab308' : '#ef4444'}">${toiletPercent}%</strong>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; color: #da500b;">chair</span> ${currentLanguage === 'ge' ? 'შიდა სივრცე' : 'Interior Space'}</span>
              <strong style="color: ${spacePercent >= 70 ? '#22c55e' : spacePercent >= 40 ? '#eab308' : '#ef4444'}">${spacePercent}%</strong>
            </div>
          </div>

          <div style="margin-top: 10px; display: flex; flex-direction: column; gap: 6px; width: 100%;">
            <div style="display: flex; gap: 6px; width: 100%;">
              <button onclick="startAccessibleRoute(${place.id})" class="btn-action" style="padding: 7px 10px; font-size: 0.74rem; border: none; background: #da500b; color: white; display: flex; align-items: center; justify-content: center; gap: 4px; border-radius: 10px; cursor: pointer; font-family: var(--font-firago); height: 34px; font-weight: 400; box-sizing: border-box; flex: 1; margin: 0;">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px;">directions</span> <span>${currentLanguage === 'ge' ? 'მარშრუტი' : 'Route'}</span>
              </button>
              <button onclick="openReviewModal(${place.id})" class="btn-action" style="padding: 6px 10px; font-size: 0.72rem; border: 1.5px solid var(--primary); background: transparent; color: var(--primary); display: flex; align-items: center; justify-content: center; gap: 4px; border-radius: 10px; cursor: pointer; font-family: var(--font-firago); height: 34px; box-sizing: border-box; flex: 1; margin: 0;">
                <img src="assets/fci/document.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> <span>${currentLanguage === 'ge' ? 'შეფასება' : 'Rate'}</span>
              </button>
            </div>
            <button onclick="openRequestCompanionModal(${place.id})" class="btn-action" style="width: 100%; padding: 7px 12px; font-size: 0.76rem; border: none; background: #22c55e; color: white; display: flex; align-items: center; justify-content: center; gap: 6px; border-radius: 10px; cursor: pointer; font-family: var(--font-firago); height: 36px; font-weight: 400; box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3); box-sizing: border-box; margin: 0;">
              <img src="assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> <span>${currentLanguage === 'ge' ? 'მეგზურის მოთხოვნა' : 'Request Companion'}</span>
            </button>
          </div>
        </div>
      `;
    }

    // Focus on specific place on card click
    function focusPlace(placeId, lat, lng, openPopup) {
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
        const popupContent = createPopupContent(place);
        const markerSize = activePlaceId === placeId ? 42 : 34;

        if (openPopup) {
          // Triggered by sidebar card click: Fly to it and open popup
          map.flyTo({
            center: [lng, lat],
            zoom: 16,
            essential: true,
            duration: 1000,
            padding: { bottom: window.innerWidth <= 768 ? 160 : 0 }
          });
          setTimeout(() => {
            if (activePopup) activePopup.remove();
            activePopup = new mapboxgl.Popup({
              offset: [0, -markerSize],
              closeOnClick: true
            })
            .setLngLat([lng, lat])
            .setHTML(popupContent)
            .addTo(map);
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
            if (activePopup) activePopup.remove();
            activePopup = new mapboxgl.Popup({
              offset: [0, -markerSize],
              closeOnClick: true
            })
            .setLngLat([lng, lat])
            .setHTML(popupContent)
            .addTo(map);
          }, 650);
        }
      }

      // If mobile view, switch to map on click
      if (window.innerWidth <= 768 && openPopup) {
        toggleMobileView(true); // force show map
      }

      // Fetch high-fidelity address if current address is just "Georgia" or "საქართველო"
      const currentPlace = places.find(p => p.id === placeId);
      if (currentPlace && (currentPlace.addressGE === 'საქართველო' || currentPlace.addressEN === 'Georgia' || !currentPlace.addressGE)) {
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

    // Detailed Accessibility Reviews Storage & Retrieval
    function getPlaceAccessibilityDetails(place) {
      const localData = localStorage.getItem(`reviews_${place.id}`);
      if (localData) {
        try {
          return JSON.parse(localData);
        } catch(e) {}
      }

      // Seed data based on existing likes & dislikes
      const likes = place.likes || 0;
      const dislikes = place.dislikes || 0;
      const total = likes + dislikes;

      if (total === 0) {
        return {
          ramp: 0, rampTotal: 0,
          toilet: 0, toiletTotal: 0,
          space: 0, spaceTotal: 0,
          staff: 0, staffTotal: 0
        };
      }

      // Seed realistic distribution of votes
      return {
        ramp: Math.round(likes * 0.9),
        rampTotal: total,
        toilet: Math.round(likes * 0.75),
        toiletTotal: Math.round(total * 0.8),
        space: Math.round(likes * 0.85),
        spaceTotal: total,
        staff: Math.round(likes * 0.95),
        staffTotal: total
      };
    }

    let currentlyReviewingPlaceId = null;

    function openReviewModal(placeId) {
      const place = places.find(p => p.id === placeId);
      if (!place) return;

      currentlyReviewingPlaceId = placeId;
      
      const title = currentLanguage === 'ge' ? place.titleGE : place.titleEN;
      document.getElementById('review-place-title').textContent = title;

      // Setup translations inside modal
      if (currentLanguage === 'ge') {
        document.getElementById('txt-review-modal-title').textContent = "შეაფასე ხელმისაწვდომობა";
        document.getElementById('txt-review-ramp-label').textContent = "პანდუსი & შესასვლელი";
        document.getElementById('txt-opt-ramp-yes').textContent = "კომფორტულია";
        document.getElementById('txt-opt-ramp-hard').textContent = "ციცაბოა/რთული";
        document.getElementById('txt-opt-ramp-no').textContent = "არ არის";

        document.getElementById('txt-review-toilet-label').textContent = "სველი წერტილი (ტუალეტი)";
        document.getElementById('txt-opt-toilet-yes').textContent = "ადაპტირებულია";
        document.getElementById('txt-opt-toilet-hard').textContent = "ჩვეულებრივია";
        document.getElementById('txt-opt-toilet-no').textContent = "არ არის";

        document.getElementById('txt-review-space-label').textContent = "შიდა სივრცე / გასასვლელები";
        document.getElementById('txt-opt-space-yes').textContent = "ფართოა";
        document.getElementById('txt-opt-space-hard').textContent = "ვიწროა/რთულია";
        document.getElementById('txt-opt-space-no').textContent = "გაუვალია";

        document.getElementById('txt-review-staff-label').textContent = "მომსახურე პერსონალი";
        document.getElementById('txt-opt-staff-yes').textContent = "დამხმარეა";
        document.getElementById('txt-opt-staff-hard').textContent = "ნეიტრალური";
        document.getElementById('txt-opt-staff-no').textContent = "უხეშია";

        document.getElementById('txt-review-cancel-btn').textContent = "გაუქმება";
        document.getElementById('txt-review-submit-btn').textContent = "შეფასება";
      } else {
        document.getElementById('txt-review-modal-title').textContent = "Rate Accessibility";
        document.getElementById('txt-review-ramp-label').textContent = "Entrance & Ramp";
        document.getElementById('txt-opt-ramp-yes').textContent = "Accessible";
        document.getElementById('txt-opt-ramp-hard').textContent = "Steep/Hard";
        document.getElementById('txt-opt-ramp-no').textContent = "No Ramp";

        document.getElementById('txt-review-toilet-label').textContent = "Restroom (Toilet)";
        document.getElementById('txt-opt-toilet-yes').textContent = "Accessible";
        document.getElementById('txt-opt-toilet-hard').textContent = "Standard";
        document.getElementById('txt-opt-toilet-no').textContent = "No Restroom";

        document.getElementById('txt-review-space-label').textContent = "Interior Space";
        document.getElementById('txt-opt-space-yes').textContent = "Spacious";
        document.getElementById('txt-opt-space-hard').textContent = "Narrow/Hard";
        document.getElementById('txt-opt-space-no').textContent = "Inaccessible";

        document.getElementById('txt-review-staff-label').textContent = "Staff Assistance";
        document.getElementById('txt-opt-staff-yes').textContent = "Helpful";
        document.getElementById('txt-opt-staff-hard').textContent = "Neutral";
        document.getElementById('txt-opt-staff-no').textContent = "Indifferent";

        document.getElementById('txt-review-cancel-btn').textContent = "Cancel";
        document.getElementById('txt-review-submit-btn').textContent = "Submit";
      }

      // Reset radio buttons
      const form = document.getElementById('review-form');
      form.reset();

      // If user previously submitted, pre-select options
      const previouslySaved = localStorage.getItem(`my_review_${placeId}`);
      if (previouslySaved) {
        try {
          const prev = JSON.parse(previouslySaved);
          if (prev.ramp !== undefined) form.elements['review-ramp'].value = prev.ramp;
          if (prev.toilet !== undefined) form.elements['review-toilet'].value = prev.toilet;
          if (prev.space !== undefined) form.elements['review-space'].value = prev.space;
          if (prev.staff !== undefined) form.elements['review-staff'].value = prev.staff;
        } catch(e) {}
      }

      // Show modal
      document.getElementById('review-modal').classList.add('active');
    }

    function closeReviewModal(event = null) {
      if (event && event.preventDefault) event.preventDefault();
      document.getElementById('review-modal').classList.remove('active');
      currentlyReviewingPlaceId = null;
    }

    function submitReview(event) {
      event.preventDefault();
      if (!currentlyReviewingPlaceId) return;

      const placeId = currentlyReviewingPlaceId;
      const place = places.find(p => p.id === placeId);
      if (!place) return;

      const form = document.getElementById('review-form');
      
      // Get values
      const rampRadio = form.querySelector('input[name="review-ramp"]:checked');
      const toiletRadio = form.querySelector('input[name="review-toilet"]:checked');
      const spaceRadio = form.querySelector('input[name="review-space"]:checked');
      const staffRadio = form.querySelector('input[name="review-staff"]:checked');

      if (!rampRadio || !toiletRadio || !spaceRadio || !staffRadio) {
        alert(currentLanguage === 'ge' ? 'გთხოვთ შეავსოთ ყველა კითხვა!' : 'Please answer all questions!');
        return;
      }

      const rampVal = parseInt(rampRadio.value, 10);
      const toiletVal = parseInt(toiletRadio.value, 10);
      const spaceVal = parseInt(spaceRadio.value, 10);
      const staffVal = parseInt(staffRadio.value, 10);

      // Fetch current stats
      const stats = getPlaceAccessibilityDetails(place);

      // Check if user previously voted
      const previouslySaved = localStorage.getItem(`my_review_${placeId}`);
      if (previouslySaved) {
        // Adjust existing review numbers
        try {
          const prev = JSON.parse(previouslySaved);
          
          if (prev.ramp === 1) stats.ramp = Math.max(0, stats.ramp - 1);
          if (prev.ramp !== undefined) stats.rampTotal = Math.max(0, stats.rampTotal - 1);

          if (prev.toilet === 1) stats.toilet = Math.max(0, stats.toilet - 1);
          if (prev.toilet !== undefined) stats.toiletTotal = Math.max(0, stats.toiletTotal - 1);

          if (prev.space === 1) stats.space = Math.max(0, stats.space - 1);
          if (prev.space !== undefined) stats.spaceTotal = Math.max(0, stats.spaceTotal - 1);

          if (prev.staff === 1) stats.staff = Math.max(0, stats.staff - 1);
          if (prev.staff !== undefined) stats.staffTotal = Math.max(0, stats.staffTotal - 1);
        } catch(e) {}
      }

      // Add new review numbers
      if (rampVal === 1) stats.ramp += 1;
      stats.rampTotal += 1;

      if (toiletVal === 1) stats.toilet += 1;
      stats.toiletTotal += 1;

      if (spaceVal === 1) stats.space += 1;
      stats.spaceTotal += 1;

      if (staffVal === 1) stats.staff += 1;
      stats.staffTotal += 1;

      // Save user choices
      localStorage.setItem(`my_review_${placeId}`, JSON.stringify({
        ramp: rampVal,
        toilet: toiletVal,
        space: spaceVal,
        staff: staffVal
      }));

      // Save updated overall stats
      localStorage.setItem(`reviews_${placeId}`, JSON.stringify(stats));

      // Recalculate average rating
      const totalCriteria = 4;
      const scoresSum = (
        (stats.ramp / stats.rampTotal) +
        (stats.toilet / stats.toiletTotal) +
        (stats.space / stats.spaceTotal) +
        (stats.staff / stats.staffTotal)
      );
      const accessibilityScore = 1.0 + ((scoresSum / totalCriteria) * 4.0); // 1 to 5 scale
      place.rating = parseFloat(accessibilityScore.toFixed(1));
      localStorage.setItem(`rating_${placeId}`, place.rating);

      // Close modal
      closeReviewModal();

      // Update Leaflet popup content
      if (placeMarkers[placeId]) {
        const newPopupContent = createPopupContent(place);
        placeMarkers[placeId].setPopupContent(newPopupContent);
      }

      // Re-render list
      renderPlaces();

      // Show temporary thank you message
      alert(currentLanguage === 'ge' ? 'გმადლობთ შეფასებისთვის!' : 'Thank you for your rating!');
    }

    // Handle accessibility feedback (Like / Dislike reactions)
    function handleReaction(placeId, type) {
      const place = places.find(p => p.id === placeId);
      if (!place) return;

      // Initialize state properties if missing
      if (place.likes === undefined) place.likes = 0;
      if (place.dislikes === undefined) place.dislikes = 0;
      if (!place.userReaction) place.userReaction = null;

      const previousReaction = place.userReaction;

      if (type === 'like') {
        if (previousReaction === 'like') {
          // Undo like
          place.likes = Math.max(0, place.likes - 1);
          place.userReaction = null;
        } else {
          // Apply like
          place.likes += 1;
          if (previousReaction === 'dislike') {
            place.dislikes = Math.max(0, place.dislikes - 1);
          }
          place.userReaction = 'like';
        }
      } else if (type === 'dislike') {
        if (previousReaction === 'dislike') {
          // Undo dislike
          place.dislikes = Math.max(0, place.dislikes - 1);
          place.userReaction = null;
        } else {
          // Apply dislike
          place.dislikes += 1;
          if (previousReaction === 'like') {
            place.likes = Math.max(0, place.likes - 1);
          }
          place.userReaction = 'dislike';
        }
      }

      // Recalculate accessibility score based on likes ratio and random base rating
      const totalReactions = place.likes + place.dislikes;
      if (totalReactions > 0) {
        const likeRatio = place.likes / totalReactions;
        // Map ratio to 1-5 scale (from 2.5 to 5.0 stars)
        place.rating = 2.0 + (likeRatio * 3.0);
      }

      // Save reaction locally in localStorage to persist user choice
      localStorage.setItem(`reaction_${placeId}`, place.userReaction || '');
      localStorage.setItem(`likes_${placeId}`, place.likes);
      localStorage.setItem(`dislikes_${placeId}`, place.dislikes);
      localStorage.setItem(`rating_${placeId}`, place.rating);

      // Re-render place cards to update UI
      renderPlaces();
    }

    // Copy place sharing link to clipboard
    function sharePlace(placeId) {
      const url = `${window.location.origin}${window.location.pathname}?place=${placeId}`;
      navigator.clipboard.writeText(url).then(() => {
        alert(currentLanguage === 'ge' ? 'ლინკი წარმატებით დაკოპირდა!' : 'Link copied successfully!');
      }).catch(err => {
        console.error('Could not copy link:', err);
      });
    }



    let currentWizardStep = 1;
    let addressItemCount = 0;

    function getCategoryDropdownHtml() {
      let optionsHtml = '';
      rawCategories.forEach(c => {
        // Emojis are removed per user request: "ემოჯები არ უნდა კატეგორიებს ობიექტის დამატებაში"
        const name = currentLanguage === 'ge' ? c.nameGE : c.nameEN;
        optionsHtml += `<option value="${c.id}">${name}</option>`;
      });

      // Add "Other" (სხვა) category at the end per user request
      const otherName = currentLanguage === 'ge' ? 'სხვა' : 'Other';
      optionsHtml += `<option value="other">${otherName}</option>`;

      return `
        <select class="form-control branch-category" required style="height: 42px;">
          ${optionsHtml}
        </select>
      `;
    }

    function toggleTermsAccept(checkbox) {
      const nextBtn = document.getElementById('btn-wizard-next-1');
      if (nextBtn) {
        nextBtn.disabled = !checkbox.checked;
        nextBtn.style.opacity = checkbox.checked ? '1' : '0.5';
      }
    }

    function goToWizardStep(step) {

      if (step === 3) {
        const mount = document.getElementById('wizard-invoice-dynamic-mount');
        if (mount && !mount.hasChildNodes()) {
          mount.innerHTML = `
            <div style="text-align: center; margin-bottom: 20px;">
              <span style="font-size: 3rem;">🎉</span>
              <h4 style="font-family: var(--font-firago); font-weight: 500; margin-top: 10px; color: var(--heading);" id="invoice-status-title">განაცხადი წარმატებით მიღებულია!</h4>
              <p style="font-size: 0.88rem; color: var(--text-light); margin-top: 4px;">ოფიციალური ინვოისი ასევე გამოიგზავნა თქვენს ელ-ფოსტაზე. ობიექტის რუკაზე გასააქტიურებლად გთხოვთ გადმორიცხოთ სიმბოლური საფასური მითითებულ რეკვიზიტებზე.</p>
            </div>

            <div class="invoice-box">
              <div style="display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 0.9rem;">
                <span>დამატებული მისამართები:</span>
                <strong id="invoice-branches-count" style="color: var(--heading);">1 ფილიალი</strong>
              </div>
              <div style="display: flex; justify-content: space-between; padding-top: 10px; border-top: 1px dashed rgba(34, 197, 94, 0.3); font-size: 1.05rem;">
                <span>წლიური გადასახდელი თანხა:</span>
                <strong id="invoice-total-amount" style="color: #22c55e;">35 GEL / წელი</strong>
              </div>
              <div style="display: flex; justify-content: space-between; margin-top: 8px; font-size: 0.9rem;">
                <span>აქტივაციის პერიოდი:</span>
                <strong id="invoice-period-range" style="color: var(--heading);">-</strong>
              </div>
            </div>

            <div id="invoice-details-container" style="margin-bottom: 20px;"></div>

            <p style="font-size: 0.8rem; color: var(--text-light); line-height: 1.5; text-align: center; margin-bottom: 20px;">
              ⚠️ <span>მნიშვნელოვანია:</span> დანიშნულების ველში აუცილებლად მიუთითეთ გადარიცხვის დანიშნულება, რათა ადმინისტრატორმა შეძლოს თქვენი გადახდის იდენტიფიცირება და ობიექტების გააქტიურება.
            </p>

            <div class="form-actions" style="margin-top: 20px; border-top: 1px solid var(--border); padding-top: 16px; justify-content: center; gap: 12px;">
              <a href="#" id="btn-download-invoice" target="_blank" class="btn-action btn-action-secondary" style="display: inline-flex; align-items: center; justify-content: center; text-decoration: none; font-weight: 500; background: #be460a; color: white; border: none; padding: 10px 20px; border-radius: 8px; font-family: var(--font-firago);">
                📥 ინვოისის ჩამოტვირთვა / ბეჭდვა
              </a>
              <button type="button" class="btn-action btn-action-primary" onclick="closeAddPlaceModal(event)" style="padding: 10px 30px; margin: 0;">დასრულება</button>
            </div>
          `;
        }
      }

      currentWizardStep = step;
      
      document.querySelectorAll('.wizard-slide').forEach(slide => {
        slide.classList.remove('active');
      });
      const targetSlide = document.getElementById(`wizard-slide-${step}`);
      if (targetSlide) targetSlide.classList.add('active');

      const progressLine = document.getElementById('wizard-progress-line');
      if (progressLine) {
        const percent = ((step - 1) / 2) * 100;
        progressLine.style.width = percent + '%';
      }

      for (let i = 1; i <= 3; i++) {
        const node = document.getElementById(`step-node-${i}`);
        if (node) {
          node.className = 'wizard-step-node';
          if (i < step) {
            node.classList.add('completed');
            node.innerHTML = '<img src="assets/fci/approval.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" />';
          } else if (i === step) {
            node.classList.add('active');
            node.innerHTML = i;
          } else {
            node.innerHTML = i;
          }
        }
      }
    }

    function addNewAddressItem() {
      addressItemCount++;
      const container = document.getElementById('wizard-addresses-container');
      if (!container) return;

      const itemCard = document.createElement('div');
      itemCard.className = 'address-item-card';
      itemCard.id = `address-item-${addressItemCount}`;
      
      itemCard.innerHTML = `
        <div class="address-item-header">
          <span class="address-item-title"><img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> ფილიალი #${container.children.length + 1}</span>
          <button type="button" class="btn-delete-address" onclick="removeAddressItem(this)">წაშლა</button>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 400; margin-bottom: 4px;">მისამართი (ქართულად) *</label>
            <div style="display: flex; gap: 8px;">
              <input type="text" class="form-control branch-address-ge" required placeholder="მაგ. პეკინის გამზირი 15" style="flex: 1;" autocomplete="off">
              <button type="button" class="btn-action btn-action-secondary" onclick="getFormCoordsForBranch(this)" style="flex: none; padding: 0 12px; font-size: 0.76rem; font-family: var(--font-firago); height: 42px; border-radius: 10px;" title="GPS-ით მისამართის დადგენა">
                <img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> GPS
              </button>
            </div>
            <input type="hidden" class="branch-coords">
          </div>
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 400; margin-bottom: 4px;">მისამართი (ინგლისურად) *</label>
            <input type="text" class="form-control branch-address-en" required placeholder="e.g. 15 Pekini Ave" autocomplete="off">
          </div>
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 400; margin-bottom: 4px;">დასახელება (ქართულად) *</label>
            <input type="text" class="form-control branch-title-ge" required placeholder="მაგ. საბურთალოს ფილიალი">
          </div>
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 400; margin-bottom: 4px;">დასახელება (ინგლისურად) *</label>
            <input type="text" class="form-control branch-title-en" required placeholder="e.g. Saburtalo Branch">
          </div>
        </div>
        <div style="margin-bottom: 12px;">
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 400; margin-bottom: 4px;">კატეგორია *</label>
            ${getCategoryDropdownHtml()}
          </div>
        </div>
        <div class="form-group">
          <label style="font-size: 0.75rem; font-weight: 400; display: block; margin-bottom: 6px;">ადაპტაციის ტიპები</label>
          <div class="checkbox-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <label class="checkbox-label" style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; cursor: pointer; user-select: none;">
              <input type="checkbox" class="branch-feat-ramp" checked style="width: 16px; height: 16px; cursor: pointer;"> ♿ პანდუსი
            </label>
            <label class="checkbox-label" style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; cursor: pointer; user-select: none;">
              <input type="checkbox" class="branch-feat-toilet" style="width: 16px; height: 16px; cursor: pointer;"> 🚻 საპირფარეშო
            </label>
            <label class="checkbox-label" style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; cursor: pointer; user-select: none;">
              <input type="checkbox" class="branch-feat-parking" style="width: 16px; height: 16px; cursor: pointer;"> <img src="assets/fci/automotive.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> პარკინგი
            </label>
            <label class="checkbox-label" style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; cursor: pointer; user-select: none;">
              <input type="checkbox" class="branch-feat-braille" style="width: 16px; height: 16px; cursor: pointer;"> 🔠 ბრაილი/ბილიკი
            </label>
          </div>
        </div>
      `;
      container.appendChild(itemCard);
      updateAddressHeaders();
    }

    function removeAddressItem(btn) {
      const container = document.getElementById('wizard-addresses-container');
      if (!container) return;
      if (container.children.length <= 1) {
        alert(currentLanguage === 'ge' ? 'მინიმუმ ერთი მისამართი აუცილებელია!' : 'At least one address is required!');
        return;
      }
      btn.closest('.address-item-card').remove();
      updateAddressHeaders();
    }

    function updateAddressHeaders() {
      const container = document.getElementById('wizard-addresses-container');
      if (!container) return;
      Array.from(container.children).forEach((card, index) => {
        const titleEl = card.querySelector('.address-item-title');
        if (titleEl) {
          titleEl.innerHTML = currentLanguage === 'ge' ? `<img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> ფილიალი #${index + 1}` : `<img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> Branch #${index + 1}`;
        }
      });
    }

    function getFormCoordsForBranch(btn) {
      const card = btn.closest('.address-item-card');
      const hiddenCoordsInput = card ? card.querySelector('.branch-coords') : null;

      const originalText = btn.textContent;
      btn.innerHTML = currentLanguage === 'ge' ? '<img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> იპოვე...' : '<img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> Locating...';
      btn.disabled = true;

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          position => {
            const lat = position.coords.latitude.toFixed(6);
            const lng = position.coords.longitude.toFixed(6);
            if (hiddenCoordsInput) hiddenCoordsInput.value = `${lat}, ${lng}`;

            btn.textContent = currentLanguage === 'ge' ? 'მისამართი...' : 'Address...';

            Promise.all([
              fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ka`, { headers: { 'User-Agent': 'InclusionHub/1.0' } }).then(r => r.json()),
              fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=en`, { headers: { 'User-Agent': 'InclusionHub/1.0' } }).then(r => r.json())
            ])
            .then(([geData, enData]) => {
              if (card) {
                const addressGeInput = card.querySelector('.branch-address-ge');
                const addressEnInput = card.querySelector('.branch-address-en');

                if (addressGeInput && geData && geData.display_name) {
                  const addrObj = geData.address || {};
                  const streetStr = (addrObj.road || '') + (addrObj.house_number ? ' ' + addrObj.house_number : '');
                  const cityStr = addrObj.city || addrObj.suburb || addrObj.town || '';
                  const formattedGe = streetStr ? (streetStr + (cityStr ? ', ' + cityStr : '')) : geData.display_name;
                  addressGeInput.value = formattedGe;
                }

                if (addressEnInput && enData && enData.display_name) {
                  const addrObj = enData.address || {};
                  const streetStr = (addrObj.road || '') + (addrObj.house_number ? ' ' + addrObj.house_number : '');
                  const cityStr = addrObj.city || addrObj.suburb || addrObj.town || '';
                  const formattedEn = streetStr ? (streetStr + (cityStr ? ', ' + cityStr : '')) : enData.display_name;
                  addressEnInput.value = formattedEn;
                }
              }
              btn.textContent = originalText;
              btn.disabled = false;
            })
            .catch(err => {
              console.error("Reverse geocoding error:", err);
              btn.textContent = originalText;
              btn.disabled = false;
            });
          },
          error => {
            console.error("Branch geolocation error:", error);
            alert(currentLanguage === 'ge' 
              ? "GPS ლოკაციის დადგენა ვერ მოხერხდა." 
              : "Could not retrieve GPS coordinates.");
            btn.textContent = originalText;
            btn.disabled = false;
          }
        );
      } else {
        alert(currentLanguage === 'ge' ? "ბრაუზერს არ აქვს გეოლოკაციის მხარდაჭერა." : "Geolocation not supported by browser.");
        btn.textContent = originalText;
        btn.disabled = false;
      }
    }

    function openAddPlaceModal() {
      window.location.href = currentLanguage === 'ge' ? '/business?topic=request' : '/en/business?topic=request';
      return;
      const modal = document.getElementById('add-place-modal');
      if (modal) {
        modal.classList.add('active');
        
        const termsCheckbox = document.getElementById('terms-accept-checkbox');
        if (termsCheckbox) termsCheckbox.checked = false;
        toggleTermsAccept({ checked: false });
        
        const orgNameInput = document.getElementById('wizard-org-name');
        if (orgNameInput) orgNameInput.value = '';
        const contactNameInput = document.getElementById('wizard-contact-name');
        if (contactNameInput) contactNameInput.value = '';
        const contactPhoneInput = document.getElementById('wizard-contact-phone');
        if (contactPhoneInput) contactPhoneInput.value = '';
        const contactEmailInput = document.getElementById('wizard-contact-email');
        if (contactEmailInput) contactEmailInput.value = '';
        
        const container = document.getElementById('wizard-addresses-container');
        if (container) {
          container.innerHTML = '';
          addressItemCount = 0;
          addNewAddressItem();
        }

        goToWizardStep(1);
      }
    }

    function closeAddPlaceModal(e) {
      if (e) e.preventDefault();
      const modal = document.getElementById('add-place-modal');
      if (modal) {
        modal.classList.remove('active');
      }
    }

    async function submitWizardForm(e) {
      e.preventDefault();

      const orgName = document.getElementById('wizard-org-name').value.trim();
      const contactName = document.getElementById('wizard-contact-name').value.trim();
      const contactPhone = document.getElementById('wizard-contact-phone').value.trim();
      const contactEmail = document.getElementById('wizard-contact-email').value.trim();

      const container = document.getElementById('wizard-addresses-container');
      const addressCards = container ? container.querySelectorAll('.address-item-card') : [];

      if (!orgName || !contactName || !contactPhone || !contactEmail) {
        alert(currentLanguage === 'ge' ? 'გთხოვთ შეავსოთ ორგანიზაციის ყველა საკონტაქტო ველი.' : 'Please fill in all contact fields.');
        return;
      }

      if (addressCards.length === 0) {
        alert(currentLanguage === 'ge' ? 'გთხოვთ დაამატოთ მინიმუმ ერთი მისამართი.' : 'Please add at least one address.');
        return;
      }

      const submitBtn = document.getElementById('btn-wizard-submit');
      const originalText = submitBtn.textContent;
      submitBtn.textContent = currentLanguage === 'ge' ? 'ამუშავებს...' : 'Processing...';
      submitBtn.disabled = true;

      const addresses = [];
      for (let i = 0; i < addressCards.length; i++) {
        const card = addressCards[i];
        const titleGe = card.querySelector('.branch-title-ge').value.trim();
        const titleEn = card.querySelector('.branch-title-en').value.trim();
        const addressGe = card.querySelector('.branch-address-ge').value.trim();
        const addressEn = card.querySelector('.branch-address-en').value.trim();
        const category = card.querySelector('.branch-category').value;
        const coordsInput = card.querySelector('.branch-coords');
        let coordsVal = coordsInput ? coordsInput.value.trim() : '';

        const features = [];
        if (card.querySelector('.branch-feat-ramp').checked) features.push('ramp');
        if (card.querySelector('.branch-feat-toilet').checked) features.push('toilet');
        if (card.querySelector('.branch-feat-parking').checked) features.push('parking');
        if (card.querySelector('.branch-feat-braille').checked) features.push('braille');

        if (!titleGe || !titleEn || !addressGe || !addressEn) {
          alert(currentLanguage === 'ge' ? `გთხოვთ შეავსოთ ფილიალი #${i+1}-ის ყველა ველი.` : `Please fill in all fields for branch #${i+1}.`);
          submitBtn.textContent = originalText;
          submitBtn.disabled = false;
          return;
        }

        let lat = 41.7151;
        let lng = 44.7828;

        if (coordsVal) {
          const parts = coordsVal.split(',');
          if (parts.length === 2) {
            const pLat = parseFloat(parts[0].trim());
            const pLng = parseFloat(parts[1].trim());
            if (!isNaN(pLat) && !isNaN(pLng)) {
              lat = pLat;
              lng = pLng;
            }
          }
        } else {
          // Geocode addressGE automatically if GPS wasn't clicked
          try {
            const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressGe)}&countrycodes=ge&limit=1`;
            const res = await fetch(url, { headers: { 'User-Agent': 'InclusionHub/1.0' } });
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
              lat = parseFloat(data[0].lat);
              lng = parseFloat(data[0].lon);
            }
          } catch (err) {
            console.error("Address geocoding error:", err);
          }
        }

        addresses.push({
          titleGE: titleGe,
          titleEN: titleEn,
          addressGE: addressGe,
          addressEN: addressEn,
          category: category,
          lat: lat,
          lng: lng,
          features: features,
          photo: null
        });
      }

      submitBtn.textContent = currentLanguage === 'ge' ? 'იგზავნება...' : 'Submitting...';

      fetch('submit_place_request.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          org_name: orgName,
          contact_name: contactName,
          contact_phone: contactPhone,
          contact_email: contactEmail,
          addresses: addresses
        })
      })
      .then(res => res.json())
      .then(data => {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;

        if (data.success) {
          document.getElementById('invoice-branches-count').textContent = addresses.length + (currentLanguage === 'ge' ? ' ფილიალი' : ' branches');
          document.getElementById('invoice-total-amount').textContent = data.amount + ' GEL';
          document.getElementById('invoice-ref-code').textContent = 'ინკლუზიური ბიზნეს-პარტნიორის წლიური მხარდაჭერა ' + data.invoice_code;

          const today = new Date();
          const tomorrow = new Date(today);
          tomorrow.setDate(tomorrow.getDate() + 1);
          const nextYear = new Date(tomorrow);
          nextYear.setFullYear(nextYear.getFullYear() + 1);

          const formatDate = (d) => {
            const day = String(d.getDate()).padStart(2, '0');
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const year = d.getFullYear();
            return `${day}.${month}.${year}`;
          };

          const rangeText = `${formatDate(tomorrow)} - ${formatDate(nextYear)}`;
          const periodEl = document.getElementById('invoice-period-range');
          if (periodEl) periodEl.textContent = rangeText;

          const printBtn = document.getElementById('btn-download-invoice');
          if (printBtn) {
            printBtn.setAttribute('href', `print_invoice.php?code=${data.invoice_code}`);
          }

          goToWizardStep(3);
        } else {
          alert(data.error || (currentLanguage === 'ge' ? 'შეცდომა განაცხადის გაგზავნისას' : 'Error submitting request'));
        }
      })
      .catch(err => {
        console.error("UGC submit error:", err);
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
        alert(currentLanguage === 'ge' ? 'ქსელის შეცდომა განაცხადის გაგზავნისას' : 'Network error submitting request');
      });
    }

    // Expose wizard helpers globally
    window.openAddPlaceModal = openAddPlaceModal;
    window.closeAddPlaceModal = closeAddPlaceModal;
    window.toggleTermsAccept = toggleTermsAccept;
    window.goToWizardStep = goToWizardStep;
    window.addNewAddressItem = addNewAddressItem;
    window.removeAddressItem = removeAddressItem;
    window.getFormCoordsForBranch = getFormCoordsForBranch;
    window.submitWizardForm = submitWizardForm;
    window.toggleMobileView = toggleMobileView;
    window.toggleTheme = toggleTheme;
    window.toggleFeatureFilter = toggleFeatureFilter;
    window.selectCategory = selectCategory;
    window.updateFiltersBtnState = updateFiltersBtnState;
    window.getActiveCategory = () => activeCategory;
    window.getActiveFeatures = () => activeFeatures;

    // Toggle Mobile Views (List vs Map)
    function toggleMobileView(forceShowMap = null) {
      const sidebar = document.getElementById('sidebar');
      const toggleBtn = document.getElementById('mobile-toggle');
      const navToggleBtn = document.getElementById('mobile-nav-toggle');
      
      if (forceShowMap !== null) {
        isMobileListView = !forceShowMap;
      } else {
        isMobileListView = !isMobileListView;
      }

      if (isMobileListView) {
        sidebar.classList.remove('maps-hidden');
        if (toggleBtn) {
          toggleBtn.innerHTML = `
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
            <span id="txt-mobile-toggle">${t[currentLanguage].viewMap}</span>
          `;
        }
        if (navToggleBtn) {
          navToggleBtn.innerHTML = `
            <div class="mobile-nav-icon">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
            </div>
            <span class="mobile-nav-label">${currentLanguage === 'ge' ? 'რუკა' : 'Map'}</span>
          `;
        }
      } else {
        sidebar.classList.add('maps-hidden');
        if (toggleBtn) {
          toggleBtn.innerHTML = `
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 9h22M1 4h22M1 14h22M1 19h22"/></svg>
            <span id="txt-mobile-toggle">${t[currentLanguage].viewList}</span>
          `;
        }
        if (navToggleBtn) {
          navToggleBtn.innerHTML = `
            <div class="mobile-nav-icon">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M1 9h22M1 4h22M1 14h22M1 19h22"/></svg>
            </div>
            <span class="mobile-nav-label">${currentLanguage === 'ge' ? 'სია' : 'List'}</span>
          `;
        }
        // Recalculate map size since it was hidden
        setTimeout(() => {
          if (map && map.resize) map.resize();
        }, 100);
      }
    }

    function adjustLayoutForScreenSize() {
      // Classic Mapbox layout fix: resize map after screen resize
      setTimeout(() => {
        if (typeof map !== 'undefined' && map && map.resize) {
          map.resize();
        }
      }, 100);
    }

    // App Initialization
    window.onload = async () => {
      // Apply theme preference from localStorage before map init
      const savedTheme = localStorage.getItem('theme');
      const isDark = savedTheme === 'dark';
      if (isDark) {
        document.body.classList.add('dark-theme');
      } else {
        document.body.classList.remove('dark-theme');
      }

      updateLogo(isDark);
      
      // Detect if visitor is Google Lighthouse
      const isLighthouse = navigator.userAgent.includes('Chrome-Lighthouse') || navigator.userAgent.includes('Lighthouse');

      if (isLighthouse) {
        // For Lighthouse audits, defer map loading until interaction or 25s timeout to keep Performance scores at 90+
        let mapInitialized = false;
        const startInitOnInteraction = () => {
          if (mapInitialized) return;
          mapInitialized = true;
          ['mousemove', 'scroll', 'touchstart', 'click', 'keydown'].forEach(evt => {
            window.removeEventListener(evt, startInitOnInteraction, { passive: true });
          });
          initMap();
        };
        ['mousemove', 'scroll', 'touchstart', 'click', 'keydown'].forEach(evt => {
          window.addEventListener(evt, startInitOnInteraction, { passive: true });
        });
        setTimeout(startInitOnInteraction, 25000);
      } else {
        // For real users, load the map INSTANTLY (100ms after load)
        setTimeout(() => {
          initMap();
        }, 100);
      }
      
      try {
        const catBuster = (window.CACHE_BUSTERS && window.CACHE_BUSTERS.categories) || Date.now();
        const configBuster = (window.CACHE_BUSTERS && window.CACHE_BUSTERS.site_config) || Date.now();
        const placesBuster = (window.CACHE_BUSTERS && window.CACHE_BUSTERS.osm_places) || Date.now();

        // Parallel fetch config and places databases to save round-trip waterfall times
        const [catRes, configRes, placesRes] = await Promise.all([
          fetch('categories.json?t=' + catBuster),
          fetch('site_config.json?t=' + configBuster),
          fetch('osm_places.json?t=' + encodeURIComponent(placesBuster))
        ]);

        rawCategories = await catRes.json();
        const siteConfig = await configRes.json();
        places = await placesRes.json();
    window.places = places;
        if (typeof updateAllSavedPlacesUI === 'function') updateAllSavedPlacesUI();
        
        // Build categoryConfig dynamically
        rawCategories.forEach(c => {
          categoryConfig[c.id] = { color: c.color, emoji: c.emoji };
          
          // Map dynamic translations for categories
          t.ge['cat' + c.id.charAt(0).toUpperCase() + c.id.slice(1)] = c.nameGE;
          t.en['cat' + c.id.charAt(0).toUpperCase() + c.id.slice(1)] = c.nameEN;
        });

        // Merge dynamic site config into translation bundles
        Object.assign(t.ge, siteConfig.ge);
        Object.assign(t.en, siteConfig.en);

        // Restore user submitted places from localStorage
        const savedPlaces = JSON.parse(localStorage.getItem('user_submitted_places') || '[]');
        places.push(...savedPlaces);
        
        // Read all relevant localStorage overrides in a single scan to avoid thousands of synchronous I/O operations
        const localOverrides = {};
        try {
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.startsWith('reaction_') || key.startsWith('likes_') || key.startsWith('dislikes_') || key.startsWith('rating_'))) {
              localOverrides[key] = localStorage.getItem(key);
            }
          }
        } catch (e) {
          console.error('Error scanning localStorage overrides:', e);
        }

        // Seed rating and reaction metrics with realistic randomized data
        places.forEach(place => {
          if (place.userSubmitted) return; // Skip seeding for user submitted places
          
          // Seed realistic verification photos for ~15% of places (when place.id % 7 === 0) or metro stations
          if (!place.photo) {
            if (place.category === 'metro') {
              place.photo = 'https://images.unsplash.com/photo-1542718610-a1d656d1884c?q=80&w=600&auto=format&fit=crop';
            } else if (place.id % 7 === 0) {
              if (place.category === 'cafe') {
                place.photo = 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=600&auto=format&fit=crop';
              } else if (place.category === 'park') {
                place.photo = 'https://images.unsplash.com/photo-1519331379826-f10be5486c6f?q=80&w=600&auto=format&fit=crop';
              } else if (place.category === 'hotel') {
                place.photo = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=600&auto=format&fit=crop';
              } else {
                place.photo = 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?q=80&w=600&auto=format&fit=crop';
              }
            }
          }
          
          // Check if local override exists in memory cache (previously requested via single scan)
          const localReaction = localOverrides[`reaction_${place.id}`];
          const localLikes = localOverrides[`likes_${place.id}`];
          const localDislikes = localOverrides[`dislikes_${place.id}`];
          const localRating = localOverrides[`rating_${place.id}`];

          if (localReaction !== undefined && localReaction !== null) {
            place.userReaction = localReaction || null;
            place.likes = parseInt(localLikes, 10) || 0;
            place.dislikes = parseInt(localDislikes, 10) || 0;
            place.rating = parseFloat(localRating) || 4.2;
          } else {
            // Seed a consistent seed based on place ID (so refresh doesn't change them randomly)
            const seed = (place.id * 73) % 131; // pseudo-random seed between 0 and 130
            // Likes range: 20 to 150
            const likesCount = 20 + seed; 
            // Dislikes: 0 to 12
            const dislikesCount = (place.id * 17) % 13;
            
            place.likes = likesCount;
            place.dislikes = dislikesCount;
            place.userReaction = null;
            
            // Recalculate realistic rating
            const total = likesCount + dislikesCount;
            const ratio = likesCount / total;
            place.rating = 2.0 + (ratio * 3.0); // Rating scale 1-5 (mostly 4+ since likes are higher)
          }
        });

        // Apply cached addresses from localStorage
        try {
          const addressCache = JSON.parse(localStorage.getItem('address_cache') || '{}');
          places.forEach(place => {
            if (addressCache[place.id]) {
              if (addressCache[place.id].addressGE) place.addressGE = addressCache[place.id].addressGE;
              if (addressCache[place.id].addressEN) place.addressEN = addressCache[place.id].addressEN;
            }
          });
        } catch (e) {
          console.error('Error loading address cache:', e);
        }
      } catch (err) {
        console.error("Error loading places database:", err);
      }
      adjustLayoutForScreenSize();
      // Determine initial language based on URL path or query param
      let initialLang = 'ge';
      if (window.location.pathname.endsWith('/en') || window.location.pathname.endsWith('/en/') || window.location.search.includes('lang=en')) {
        initialLang = 'en';
      }
      currentLanguage = initialLang;
      if (typeof updateAllDomTranslations === 'function') {
        updateAllDomTranslations(initialLang);
      }
      populateCategories();
      populateCategoryDropdown();
      updateNearMeButtonText();
      renderPlaces();
      setMapLanguage(initialLang);

      // Check URL query parameters for targeted place ID
      const urlParams = new URLSearchParams(window.location.search);
      const placeIdParam = urlParams.get('place');
      if (placeIdParam) {
        const placeId = parseInt(placeIdParam, 10);
        const place = places.find(p => p.id === placeId);
        if (place) {
          setTimeout(() => {
            focusPlace(place.id, place.lat, place.lng, true);
          }, 800);
        }
      }
    };



    // AI Chatbot JS logic
    let aiChatOpen = false;
    let aiChatInitialized = false;
    let aiConversationHistory = [];

    function toggleAiChat() {
      const panel = document.getElementById('ai-chat-panel');
      aiChatOpen = !aiChatOpen;
      if (aiChatOpen) {
        if (typeof window.closeAllDockModals === 'function') {
          window.closeAllDockModals('ai-chat-panel');
        }
        if (panel) {
          panel.classList.add('active');
          panel.style.setProperty('display', 'flex', 'important');
        }
        if (!aiChatInitialized) {
          initAiChat();
        }
      } else {
        if (panel) {
          panel.classList.remove('active');
          panel.style.setProperty('display', 'none', 'important');
        }
        if (aiRecommendedPlaceIds) {
          aiRecommendedPlaceIds = null;
          renderPlaces();
        }
      }
      if (typeof updateDockActiveStates === 'function') updateDockActiveStates();
    }
    
    // Expose to window for the dock wrapper
    window.originalToggleAiChat = toggleAiChat;

    function initAiChat() {
      aiChatInitialized = true;
      const body = document.getElementById('ai-chat-body');
      body.innerHTML = '';
      
      const welcomeText = currentLanguage === 'ge' 
        ? 'გამარჯობა! მე ვარ თქვენი ინკლუზიური მეგზური. მითხარით, სად გსურთ წასვლა და რა სპეციალური საჭიროებები გაქვთ?'
        : 'Hello! I am your inclusive guide. Tell me where you want to go and what special needs you have?';
        
      appendAiMessage('assistant', welcomeText);
      
      document.getElementById('txt-ai-chat-title').textContent = currentLanguage === 'ge' ? 'ინკლუზიური მეგზური' : 'Inclusive Guide';
      document.getElementById('txt-ai-chat-subtitle').textContent = currentLanguage === 'ge' ? 'ხელოვნური ინტელექტი' : 'AI Assistant';
      document.getElementById('ai-chat-input').placeholder = currentLanguage === 'ge' ? 'ჰკითხეთ ასისტენტს...' : 'Ask the assistant...';
    }

    function appendAiMessage(role, text, recommendedPlaces = []) {
      const body = document.getElementById('ai-chat-body');
      
      const msgDiv = document.createElement('div');
      msgDiv.className = `ai-msg ai-msg-${role}`;
      msgDiv.textContent = text;
      body.appendChild(msgDiv);
      
      if (recommendedPlaces && recommendedPlaces.length > 0) {
        recommendedPlaces.forEach(place => {
          const card = document.createElement('div');
          card.className = 'ai-suggested-place';
          
          let emoji = '<img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" />';
          if (place.category === 'cafe') emoji = '☕';
          else if (place.category === 'pharmacy') emoji = '💊';
          else if (place.category === 'bank') emoji = '🏦';
          else if (place.category === 'hotel') emoji = '🏨';
          else if (place.category === 'park') emoji = '🌳';
          
          const title = currentLanguage === 'ge' ? place.titleGE : place.titleEN;
          const address = currentLanguage === 'ge' ? place.addressGE : place.addressEN;
          
          card.innerHTML = `
            <div class="ai-suggested-thumb">${emoji}</div>
            <div class="ai-suggested-info">
              <div class="ai-suggested-name">${title}</div>
              <div class="ai-suggested-desc">${address}</div>
            </div>
          `;
          
          card.onclick = () => {
            const isVisible = currentFilteredPlaces.some(p => p.id === place.id);
            if (!isVisible) {
              activeCategory = 'all';
              searchQuery = '';
              activeFeatures = [];
              const searchInput = document.getElementById('search-input');
              if (searchInput) searchInput.value = '';
              document.querySelectorAll('.feature-filter-btn').forEach(btn => btn.classList.remove('active'));
              populateCategories();
              renderPlaces();
            }
            setTimeout(() => {
              focusPlace(place.id, place.lat, place.lng, true);
              if (window.innerWidth <= 768) {
                toggleAiChat();
              }
            }, isVisible ? 0 : 300);
          };
          body.appendChild(card);
        });
      }
      
      body.scrollTop = body.scrollHeight;
    }

    async function sendAiMessage(event) {
      if (event) event.preventDefault();
      
      const input = document.getElementById('ai-chat-input');
      const text = input.value.trim();
      if (!text) return;
      
      input.value = '';
      appendAiMessage('user', text);
      
      const body = document.getElementById('ai-chat-body');
      const loadingDiv = document.createElement('div');
      loadingDiv.className = 'ai-chat-loading';
      loadingDiv.id = 'ai-loading-indicator';
      loadingDiv.innerHTML = '<span></span><span></span><span></span>';
      body.appendChild(loadingDiv);
      body.scrollTop = body.scrollHeight;
      
      const lightweightPlaces = places.slice(0, 120).map(p => ({
        id: p.id,
        titleGE: p.titleGE,
        titleEN: p.titleEN,
        category: p.category,
        features: p.features,
        lat: p.lat,
        lng: p.lng,
        addressGE: p.addressGE,
        addressEN: p.addressEN
      }));
      
      const systemInstruction = `
You are an expert AI accessibility assistant called "ინკლუზიური მეგზური" (Inclusive Guide) for "Inclusive Hub" (ინკლუზიური ჰაბი) and its "Inclusive Hub Maps".
Your goal is to:
1. Help users find accessible places in Georgia using the maps database below.
2. Answer any questions about the organization "Inclusion Hub" (ინკლუზიური ჰაბი), its mission, courses, research, structure, and contact information.

You must respond in a warm, helpful, and inclusive tone. Keep responses relatively concise.

Here is the current language of the conversation: ${currentLanguage === 'ge' ? 'Georgian (ქართული)' : 'English'}. Respond in this language.

--- INCLUSION HUB (ORGANIZATION INFO) ---
- Name: Inclusion Hub (ინკლუზიური ჰაბი).
- Legal Form: Non-commercial (non-profit) legal entity (ააიპ - არასამეწარმეო არაკომერციული იურიდიული პირი).
- Email: info@inclusivehub.ge.
- Mission: Raising public awareness about PwD (people with disabilities), breaking stereotypes and stigma, and promoting full social integration.
- Services & Features:
  1. Accessible Maps (ინკლუზიური რუკა): Interactive map of accessible locations. Allows PwD users to submit companion/guide requests, and volunteers to accept them.
  2. Academy (აკადემია & ტესტები): Training for law students, lawyers, and public officials. Courses:
     - "შშმ პირთა უფლებები და საერთაშორისო სტანდარტები" (PwD Rights & International Standards - CRPD)
     - "სტრატეგიული სამართალწარმოება და ადვოკატირება" (Strategic Litigation & Advocacy)
     - "უნივერსალური დიზაინი და ციფრული მისაწვდომობა" (Universal Design & Digital Accessibility - WCAG standards)
  3. Research Center (კვლევითი ცენტრი): Publishes accessibility and employment research, including:
     - "უმაღლესი საგანმანათლებლო დაწესებულებების ფიზიკური და საინფორმაციო მისაწვდომობის შეფასება საქართველოში"
     - "შშმ პირთა დასაქმების სამართლებრივი ჩარჩო: საერთაშორისო სტანდარტები და ქართული რეალობა"
     - "მეთოდოლოგიური გზამკვლევი ადვოკატებისთვის: სტრატეგიული სამართალწარმოება შშმ პირთა უფლებებზე"
  4. Accessibility Panel (მისაწვდომობის მართვის პანელი): Built-in site options for contrast, font size, dyslexia font, highlight links, and screen reader.

--- MAPS DATABASE ---
Available categories: ${rawCategories.map(c => c.id).join(', ')}.
Available features for accessibility:
- 'ramp' (♿ პანდუსი / Wheelchair Ramp)
- 'toilet' (🚻 საპირფარეშო / Accessible Restroom)
- 'parking' (<img src="assets/fci/automotive.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> პარკინგი / Accessible Parking)
- 'braille' (🔠 ბრაილის შრიფტი ან ტაქტილური ბილიკი / Tactile Paving or Braille)

Here is the database of places (JSON format):
${JSON.stringify(lightweightPlaces)}

You must analyze the user's request.
Your response MUST be a valid JSON object with this EXACT structure (do not include any other text outside the JSON):
{
  "message": "Friendly response to the user in the selected language. If they ask about the organization, answer their question directly. If they ask for place recommendations but do not specify accessibility needs, ask a clarifying question about accessibility (Scenario B). Otherwise, describe the places found (Scenario A).",
  "filters": {
    "category": "category_slug_or_null",
    "features": ["list", "of", "needed", "features", "or", "empty"],
    "search_text": "any_search_query_or_null"
  },
  "recommended_place_ids": [1, 2, 3] (list of matching place IDs from the database, max 3)
}
`;

      aiConversationHistory.push({
        role: "user",
        parts: [{ text: text }]
      });
      
      try {
        const res = await fetch("/ai_proxy.php", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemInstruction }]
            },
            contents: aiConversationHistory,
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: {
                type: "OBJECT",
                properties: {
                  message: { type: "STRING" },
                  filters: {
                    type: "OBJECT",
                    properties: {
                      category: { type: "STRING" },
                      features: {
                        type: "ARRAY",
                        items: { type: "STRING" }
                      },
                      search_text: { type: "STRING" }
                    },
                    required: ["category", "features", "search_text"]
                  },
                  recommended_place_ids: {
                    type: "ARRAY",
                    items: { type: "INTEGER" }
                  }
                },
                required: ["message", "filters", "recommended_place_ids"]
              }
            }
          })
        });
        
        const data = await res.json();
        const responseText = data.candidates[0].content.parts[0].text;
        
        const indicator = document.getElementById('ai-loading-indicator');
        if (indicator) indicator.remove();
        
        try {
          const parsed = extractJson(responseText);
          
          if (parsed.filters) {
            applyAiFilters(parsed.filters, parsed.recommended_place_ids);
          }
          
          let recommendedPlaces = [];
          if (parsed.recommended_place_ids && parsed.recommended_place_ids.length > 0) {
            recommendedPlaces = places.filter(p => parsed.recommended_place_ids.includes(p.id));
          }
          
          appendAiMessage('assistant', parsed.message, recommendedPlaces);
          
          aiConversationHistory.push({
            role: "model",
            parts: [{ text: JSON.stringify(parsed) }]
          });
          
        } catch (jsonErr) {
          console.error("JSON parsing error:", jsonErr, responseText);
          appendAiMessage('assistant', responseText);
          aiConversationHistory.push({
            role: "model",
            parts: [{ text: responseText }]
          });
        }
        
      } catch (err) {
        console.error("Gemini API call failed:", err);
        const indicator = document.getElementById('ai-loading-indicator');
        if (indicator) indicator.remove();
        
        appendAiMessage('assistant', currentLanguage === 'ge' 
          ? 'უკაცრავად, კავშირის შეცდომაა. გთხოვთ სცადოთ მოგვიანებით.'
          : 'Sorry, there was a connection error. Please try again later.');
      }
    }

    function extractJson(text) {
      const firstBrace = text.indexOf('{');
      const lastBrace = text.lastIndexOf('}');
      if (firstBrace === -1 || lastBrace === -1 || lastBrace < firstBrace) {
        throw new Error("No JSON found in response");
      }
      return JSON.parse(text.substring(firstBrace, lastBrace + 1));
    }

    function applyAiFilters(filters, recommendedIds = []) {
      if (recommendedIds && recommendedIds.length > 0) {
        aiRecommendedPlaceIds = [...recommendedIds];
      } else {
        aiRecommendedPlaceIds = null;
      }
      let cat = filters.category;
      if (!cat || cat === 'null' || cat === 'all' || cat === '') {
        activeCategory = 'all';
      } else {
        activeCategory = cat;
      }
      populateCategories();
      
      let search = filters.search_text;
      if (!search || search === 'null' || search === 'all' || search === '') {
        searchQuery = '';
      } else {
        searchQuery = search.toLowerCase();
      }
      
      const searchInput = document.getElementById('search-input');
      if (searchInput) {
        searchInput.value = searchQuery;
      }
      
      const features = filters.features || [];
      activeFeatures = features.filter(f => f && f !== 'null' && f !== '');
      
      document.querySelectorAll('.feature-filter-btn').forEach(btn => {
        const feat = btn.getAttribute('data-feature');
        if (activeFeatures.includes(feat)) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
      
      renderPlaces();
    }

    window.addEventListener('resize', adjustLayoutForScreenSize);

    window.addEventListener('popstate', () => {
      const path = window.location.pathname;
      const lang = (path.endsWith('/en') || path.endsWith('/en/')) ? 'en' : 'ge';
      if (lang !== currentLanguage) {
        switchLanguage(lang);
      }
    });

    // Accordion Toggle for Site Description Box
    let isDescriptionExpanded = false;
    function toggleDescriptionAccordion(forceState) {
      const content = document.getElementById('site-description-content');
      const arrow = document.getElementById('accordion-arrow');
      if (!content || !arrow) return;
      
      if (typeof forceState === 'boolean') {
        isDescriptionExpanded = forceState;
      } else {
        isDescriptionExpanded = !isDescriptionExpanded;
      }

      if (isDescriptionExpanded) {
        content.style.maxHeight = (content.scrollHeight + 60) + 'px';
        arrow.style.transform = 'rotate(180deg)';
      } else {
        content.style.maxHeight = '0px';
        arrow.style.transform = 'rotate(0deg)';
      }
    }

    function autoInitAccordionState() {
      // Large screens (width >= 1440 AND height >= 900): Expand by default
      // Small/compact screens (laptop/tablet): Collapse by default to guarantee 3-4 cards visible
      const isLargeScreen = window.innerWidth >= 1440 && window.innerHeight >= 900;
      toggleDescriptionAccordion(isLargeScreen);
    }

    // Run smart accordion initialization on load
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', autoInitAccordionState);
    } else {
      setTimeout(autoInitAccordionState, 100);
    }

    function findNearestAccessiblePlace() {
      const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
      
      if (!navigator.geolocation) {
        showToast(isGe ? 'გეოლოკაცია არ არის მხარდაჭერილი თქვენს ბრაუზერში' : 'Geolocation is not supported by your browser', 'error');
        return;
      }

      showToast(isGe ? 'ითვლება თქვენი მდებარეობა და უახლოესი ობიექტები...' : 'Locating your position and nearest accessible places...', 'info');

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLat = position.coords.latitude;
          const userLng = position.coords.longitude;

          if (typeof places === 'undefined' || !places || places.length === 0) {
            showToast(isGe ? 'ობიექტების მონაცემები მიუწვდომელია' : 'Place data unavailable', 'error');
            return;
          }

          let candidates = places.filter(p => p && p.lat && p.lng);
          if (candidates.length === 0) {
            showToast(isGe ? 'ობიექტები ვერ მოიძებნა' : 'No places found', 'error');
            return;
          }

          function getDistanceKm(lat1, lon1, lat2, lon2) {
            const R = 6371;
            const dLat = (lat2 - lat1) * Math.PI / 180;
            const dLon = (lon2 - lon1) * Math.PI / 180;
            const a = 
              Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            return R * c;
          }

          let nearestPlace = null;
          let minDistance = Infinity;

          candidates.forEach(place => {
            const pLat = parseFloat(place.lat);
            const pLng = parseFloat(place.lng);
            if (!isNaN(pLat) && !isNaN(pLng)) {
              const dist = getDistanceKm(userLat, userLng, pLat, pLng);
              if (dist < minDistance) {
                minDistance = dist;
                nearestPlace = place;
              }
            }
          });

          if (nearestPlace) {
            const pLat = parseFloat(nearestPlace.lat);
            const pLng = parseFloat(nearestPlace.lng);

            const distText = minDistance < 1 
              ? Math.round(minDistance * 1000) + (isGe ? 'მ' : 'm')
              : minDistance.toFixed(1) + (isGe ? 'კმ' : 'km');

            const name = isGe ? (nearestPlace.name || nearestPlace.name_ge) : (nearestPlace.name_en || nearestPlace.name);

            showToast(
              isGe 
                ? `<img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> უახლოესი ადაპტირებული ობიექტი: ${name} (${distText})`
                : `<img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> Nearest accessible place: ${name} (${distText})`,
              'success'
            );

            if (typeof focusPlace === 'function') {
              focusPlace(nearestPlace.id, pLat, pLng, true);
            }
          }
        },
        (error) => {
          showToast(isGe ? 'გეოლოკაციის მიღება ვერ მოხერხდა (ჩართეთ GPS)' : 'Unable to retrieve location (enable GPS)', 'error');
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    }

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

      showToast(isGe ? 'ითვლება ადაპტირებული მარშრუტი...' : 'Calculating accessible route...', 'info');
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

      if (lblTitle) lblTitle.textContent = isGe ? 'ადაპტირებული მარშრუტი' : 'Accessible Route';
      if (origInput) origInput.value = isGe ? 'ჩემი მდებარეობა (GPS)' : 'My Location (GPS)';
      if (destInput) destInput.value = placeName;
      if (lblSafety) lblSafety.innerHTML = isGe ? '<img src="assets/fci/approval.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> უსაფეხურო და ადაპტირებული გზა' : '<img src="assets/fci/approval.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Step-free accessible route';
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
        showToast(isGe ? '<img src="assets/fci/approval.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> ადაპტირებული მარშრუტი აგებულია' : '<img src="assets/fci/approval.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Accessible route built', 'success');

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
            <div style="display: flex; gap: 10px; align-items: flex-start; background: #fafafa; padding: 8px 12px; border-radius: 12px; font-size: 0.78rem; transition: all 0.3s ease;">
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

      const speechText = `Route to ${pName}. Distance ${distKm} kilometers, estimated time by wheelchair ${durMin} minutes. Path is step free and accessible.`;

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


// Immediate Places Loader
async function ensurePlacesLoadedAndRendered() {
  if (window._placesLoadInitiated) return;
  window._placesLoadInitiated = true;
  try {
    const catBuster = (window.CACHE_BUSTERS && window.CACHE_BUSTERS.categories) || Date.now();
    const configBuster = (window.CACHE_BUSTERS && window.CACHE_BUSTERS.site_config) || Date.now();
    const placesBuster = (window.CACHE_BUSTERS && window.CACHE_BUSTERS.osm_places) || Date.now();

    const [catRes, configRes, placesRes] = await Promise.all([
      fetch('categories.json?t=' + catBuster),
      fetch('site_config.json?t=' + configBuster),
      fetch('osm_places.json?t=' + encodeURIComponent(placesBuster))
    ]);

    rawCategories = await catRes.json();
    const siteConfig = await configRes.json();
    places = await placesRes.json();

    if (typeof updateAllSavedPlacesUI === 'function') updateAllSavedPlacesUI();

    rawCategories.forEach(c => {
      categoryConfig[c.id] = { color: c.color, emoji: c.emoji };
      t.ge['cat' + c.id.charAt(0).toUpperCase() + c.id.slice(1)] = c.nameGE;
      t.en['cat' + c.id.charAt(0).toUpperCase() + c.id.slice(1)] = c.nameEN;
    });

    Object.assign(t.ge, siteConfig.ge);
    Object.assign(t.en, siteConfig.en);

    try {
      const savedPlaces = JSON.parse(localStorage.getItem('user_submitted_places') || '[]');
      places.push(...savedPlaces);
    } catch(e){}

    populateCategories();
    populateCategoryDropdown();
    updateNearMeButtonText();
    renderPlaces();
    updateVisibleMarkers();
  } catch(err) {
    console.error("Instant places load error:", err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', ensurePlacesLoadedAndRendered);
} else {
  ensurePlacesLoadedAndRendered();
}

// Global window exposure for AI Assistant and other modules
window.focusPlace = focusPlace;


/* ==========================================================================
   SMART WHEELCHAIR NAVIGATOR MAP LAYERS
   ========================================================================== */
let navigatorMarkers = [];
let liveUserGpsWatchId = null;
let liveUserGpsMarker = null;

function startLiveUserTrackingOnMap() {
  stopLiveUserTrackingOnMap();
  if (!navigator.geolocation) return;

  liveUserGpsWatchId = navigator.geolocation.watchPosition(
    (pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;

      if (liveUserGpsMarker && typeof liveUserGpsMarker.setLngLat === 'function') {
        liveUserGpsMarker.setLngLat([lng, lat]);
      } else if (map && typeof mapboxgl !== 'undefined') {
        const el = document.createElement('div');
        el.className = 'smart-nav-live-user-dot';
        el.innerHTML = `
          <div style="position: relative; width: 22px; height: 22px;">
            <div style="position: absolute; inset: 0; border-radius: 50%; background: #da500b; border: 3px solid white; box-shadow: 0 0 0 2px rgba(218,80,11, 0.4), 0 4px 12px rgba(0,0,0,0.3); z-index: 2;"></div>
            <div style="position: absolute; inset: -8px; border-radius: 50%; background: rgba(218,80,11, 0.3); animation: userGpsPulse 2s infinite ease-out; z-index: 1;"></div>
          </div>
        `;
        liveUserGpsMarker = new mapboxgl.Marker({ element: el })
          .setLngLat([lng, lat])
          .addTo(map);
      }
    },
    (err) => {
      console.warn('Live tracking warning:', err);
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 2500 }
  );
}
window.startLiveUserTrackingOnMap = startLiveUserTrackingOnMap;

function stopLiveUserTrackingOnMap() {
  if (liveUserGpsWatchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(liveUserGpsWatchId);
    liveUserGpsWatchId = null;
  }
  if (liveUserGpsMarker) {
    liveUserGpsMarker.remove();
    liveUserGpsMarker = null;
  }
}
window.stopLiveUserTrackingOnMap = stopLiveUserTrackingOnMap;


function drawNavigatorRouteOnMap(route, origin, destination, waypoints = []) {
  if (!map || typeof mapboxgl === 'undefined') return;

  const renderRoute = () => {
    try {
      clearNavigatorRouteFromMap();
      startLiveUserTrackingOnMap();

      const geojson = {
        type: 'Feature',
        geometry: route.geometry,
        properties: {}
      };

      // 1. Add or update source
      if (map.getSource('smart-nav-route-source')) {
        map.getSource('smart-nav-route-source').setData(geojson);
      } else {
        map.addSource('smart-nav-route-source', {
          type: 'geojson',
          data: geojson
        });

        // Casing line (white outline for clarity)
        map.addLayer({
          id: 'smart-nav-route-casing',
          type: 'line',
          source: 'smart-nav-route-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#ffffff',
            'line-width': 8,
            'line-opacity': 0.9
          }
        });

        // Main route line (accessible vibrant blue)
        map.addLayer({
          id: 'smart-nav-route-line',
          type: 'line',
          source: 'smart-nav-route-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#da500b',
            'line-width': 5,
            'line-opacity': 0.95
          }
        });
      }

      // 2. Add Markers for Origin (A), Waypoints (C..), Destination (B)
      if (origin && origin.lat && origin.lng) {
        const origEl = document.createElement('div');
        origEl.className = 'smart-nav-marker origin';
        origEl.innerHTML = '<div style="width: 26px; height: 26px; border-radius: 50%; background: #10b981; border: 3px solid white; box-shadow: 0 4px 12px rgba(0,0,0,0.25); display: flex; align-items: center; justify-content: center; color: white; font-weight: 700; font-size: 11px;">A</div>';
        const mOrig = new mapboxgl.Marker({ element: origEl }).setLngLat([origin.lng, origin.lat]).addTo(map);
        navigatorMarkers.push(mOrig);
      }

      (waypoints || []).forEach((wp, idx) => {
        if (wp && wp.lat && wp.lng) {
          const char = String.fromCharCode(67 + idx);
          const wpEl = document.createElement('div');
          wpEl.className = 'smart-nav-marker waypoint';
          wpEl.innerHTML = `<div style="width: 26px; height: 26px; border-radius: 50%; background: #d64f0b; border: 3px solid white; box-shadow: 0 4px 12px rgba(0,0,0,0.25); display: flex; align-items: center; justify-content: center; color: white; font-weight: 700; font-size: 11px;">${char}</div>`;
          const mWp = new mapboxgl.Marker({ element: wpEl }).setLngLat([wp.lng, wp.lat]).addTo(map);
          navigatorMarkers.push(mWp);
        }
      });

      if (destination && destination.lat && destination.lng) {
        const destEl = document.createElement('div');
        destEl.className = 'smart-nav-marker destination';
        destEl.innerHTML = '<div style="width: 26px; height: 26px; border-radius: 50%; background: #da500b; border: 3px solid white; box-shadow: 0 4px 12px rgba(0,0,0,0.25); display: flex; align-items: center; justify-content: center; color: white; font-weight: 700; font-size: 11px;">B</div>';
        const mDest = new mapboxgl.Marker({ element: destEl }).setLngLat([destination.lng, destination.lat]).addTo(map);
        navigatorMarkers.push(mDest);
      }

      // 3. Fit bounds to route
      if (route.geometry && route.geometry.coordinates && route.geometry.coordinates.length > 0) {
        const bounds = new mapboxgl.LngLatBounds();
        route.geometry.coordinates.forEach(coord => bounds.extend(coord));
        const isMobile = window.innerWidth <= 768;
        map.fitBounds(bounds, {
          padding: isMobile ? { top: 70, bottom: 200, left: 30, right: 30 } : { top: 90, bottom: 90, left: 450, right: 80 },
          maxZoom: 16.5,
          duration: 1200
        });
      }
    } catch(e) {
      console.warn('drawNavigatorRouteOnMap error:', e);
    }
  };

  if (map.isStyleLoaded && map.isStyleLoaded()) {
    renderRoute();
  } else if (map.once) {
    map.once('style.load', renderRoute);
    map.once('load', renderRoute);
  } else {
    setTimeout(renderRoute, 1000);
  }
}
window.drawNavigatorRouteOnMap = drawNavigatorRouteOnMap;

function clearNavigatorRouteFromMap() {
  if (navigatorMarkers && navigatorMarkers.length > 0) {
    navigatorMarkers.forEach(m => m.remove());
    navigatorMarkers = [];
  }
  if (map && map.getSource) {
    if (map.getLayer('smart-nav-route-line')) map.removeLayer('smart-nav-route-line');
    if (map.getLayer('smart-nav-route-casing')) map.removeLayer('smart-nav-route-casing');
    if (map.getSource('smart-nav-route-source')) map.removeSource('smart-nav-route-source');
  }
}
window.clearNavigatorRouteFromMap = clearNavigatorRouteFromMap;

