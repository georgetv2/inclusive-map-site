window.imvParkingPinsEnabled = false;
// Keep map controls inside the space actually left by the desktop panels.
function setupDesktopMapControlLayout() {
  const bar = document.getElementById('map-floating-filter-bar');
  const pill = document.getElementById('apple-map-mode-pill-container');
  const column = document.querySelector('.desktop-left-column');
  const rail = document.getElementById('apple-desktop-rail');
  if (!bar || !pill || !column || !rail) return;
  let frame = 0, animateUntil = 0;
  const visible = node => node && node.getBoundingClientRect().width > 0 && getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden';
  function layout() {
    frame = 0;
    if (innerWidth <= 768) {
      for (const key of ['left', 'right', 'width', 'min-width']) bar.style.removeProperty(key);
      for (const key of ['left', 'max-width', 'width', 'transform']) pill.style.removeProperty(key);
      column.style.removeProperty('max-width');
      delete bar.dataset.mapCompact;
      return;
    }
    const mapRect = document.querySelector('.map-container').getBoundingClientRect();
    column.style.setProperty('max-width', Math.max(280, innerWidth - rail.getBoundingClientRect().right - 280) + 'px', 'important');
    let left = Math.max(0, mapRect.left, rail.getBoundingClientRect().right);
    if (!column.classList.contains('drawer-closed') && visible(column)) left = Math.max(left, column.getBoundingClientRect().right);
    const details = document.querySelector('#place-details-overlay .place-details-panel');
    if (document.body.classList.contains('place-details-open') && visible(details)) left = Math.max(left, details.getBoundingClientRect().right);
    const right = Math.min(innerWidth, mapRect.right), room = Math.max(0, right - left - 32);
    const parentLeft = bar.offsetParent?.getBoundingClientRect().left || 0;
    bar.style.setProperty('left', (left + 16 - parentLeft) + 'px', 'important');
    bar.style.setProperty('right', '16px', 'important');
    bar.style.setProperty('width', 'auto', 'important');
    bar.style.setProperty('min-width', '0', 'important');
    bar.dataset.mapCompact = room < 620 ? 'true' : 'false';
    pill.style.setProperty('left', ((left + right) / 2) + 'px', 'important');
    pill.style.setProperty('max-width', room + 'px', 'important');
    pill.style.setProperty('width', 'max-content', 'important');
    pill.style.setProperty('transform', 'translateX(-50%)', 'important');
    if (performance.now() < animateUntil) frame = requestAnimationFrame(layout);
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(layout); }
  const sizes = new ResizeObserver(schedule);
  sizes.observe(column); sizes.observe(rail);
  new MutationObserver(schedule).observe(column, {attributes:true, attributeFilter:['class']});
  new MutationObserver(schedule).observe(document.body, {attributes:true, attributeFilter:['class'], childList:true});
  for (const node of [column, rail]) {
    node.addEventListener('transitionrun', event => { if (event.target === node) { animateUntil = performance.now() + 600; schedule(); } });
    node.addEventListener('transitionend', schedule);
  }
  window.addEventListener('resize', schedule);
  schedule();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupDesktopMapControlLayout); else setupDesktopMapControlLayout();
function autoSyncRouteLanguage() {
  const isEn = window.location.pathname.startsWith('/en') || 
               window.location.pathname.startsWith('/maps/en') || 
               document.documentElement.lang === 'en' ||
               document.cookie.indexOf('lang=en') !== -1 ||
               localStorage.getItem('inclusivehub_lang') === 'en' ||
               (window.currentLanguage && window.currentLanguage === 'en');
  currentLanguage = isEn ? 'en' : 'ge';
  // initializeMapApp translates the DOM after loading category/config data.
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', autoSyncRouteLanguage);
} else {
  setTimeout(autoSyncRouteLanguage, 50);
}

// A small, mode-specific map key; colours are supplemented with text and symbols.
function setupMapParkingToggle(){
  if(document.getElementById('map-parking-toggle')||document.body.classList.contains('v2-portal'))return;
  const button=document.createElement('button');button.id='map-parking-toggle';button.type='button';
  const en=typeof currentLanguage!=='undefined'&&currentLanguage==='en';
  button.innerHTML='<span aria-hidden="true">P</span><span>'+(en?'Accessible parking':'შშმპ პარკირება')+'</span>';
  button.setAttribute('aria-pressed','false');button.title=en?'Show or hide parking pins':'პარკირების პინების ჩართვა / გამორთვა';
  button.onclick=()=>{window.imvParkingPinsEnabled=!window.imvParkingPinsEnabled;button.setAttribute('aria-pressed',String(window.imvParkingPinsEnabled));if(typeof updateVisibleMarkers==='function')updateVisibleMarkers();window.dispatchEvent(new Event('imv:parking-pins-changed'));};
  document.body.append(button);
  const position=()=>{const desktop=document.querySelector('.map-floating-filter-bar'),mobile=document.getElementById('mobile-quick-controls-v2')||document.querySelector('.active-mobile-map-header');const anchor=innerWidth>768?desktop:mobile;const rect=anchor?.getBoundingClientRect();button.style.left=(rect&&rect.width?rect.left:12)+'px';button.style.top=(rect&&rect.height?rect.bottom+8:132)+'px';};
  window.imvPositionParkingToggle=position;position();window.addEventListener('resize',position);
  const bar=document.querySelector('.map-floating-filter-bar');if(bar){new ResizeObserver(position).observe(bar);bar.addEventListener('transitionend',position);}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setupMapParkingToggle);else setupMapParkingToggle();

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

    function localizedMapLabel(expression, lang) {
      if (!Array.isArray(expression) || expression[0] === 'literal') return expression;
      const isName = value => Array.isArray(value) && value[0] === 'get' &&
        ['name', 'name_en', 'name_ka', 'name_ge'].includes(value[1]);
      if (isName(expression) || (expression[0] === 'coalesce' && expression.slice(1).every(isName))) {
        return lang === 'en'
          ? ['coalesce', ['get', 'name_en'], ['get', 'name']]
          : ['coalesce', ['get', 'name_ka'], ['get', 'name_ge'], ['get', 'name']];
      }
      // Keep zoom/transport conditions, road shields and building numbers intact.
      return expression.map(value => localizedMapLabel(value, lang));
    }

    // The optional palette stylesheet chooses its basemap; disabling it restores the original style.
    function getLightMapStyle() {
      return getComputedStyle(document.documentElement).getPropertyValue('--palette-map-style').trim() === 'light-v11'
        ? 'light-v11' : 'streets-v12';
    }

    async function initMap() {
      const mapboxToken = 'pk.eyJ1IjoiaW5jbHVzaXZlaHViIiwiYSI6ImNtcm8xZXdsZDNlajkzMHNlaTE5eGVkc28ifQ.CEx4DWcpAsggvvRoIQj4xA';
      const savedThemeInit = localStorage.getItem('theme');
      const styleName = savedThemeInit === 'dark' ? 'dark-v11' : getLightMapStyle();
      const initialMapStyle = 'mapbox://styles/mapbox/' + styleName;
      const styleController = new AbortController();
      const styleTimeout = setTimeout(() => styleController.abort(), 4000);
      const preparedStyle = fetch('https://api.mapbox.com/styles/v1/mapbox/' + styleName + '?access_token=' + mapboxToken, {
        signal: styleController.signal
      }).then(response => {
        if (!response.ok) throw new Error('Map style request failed');
        return response.json();
      }).then(style => {
        style.layers.forEach(layer => {
          if (layer.type === 'symbol' && layer.layout && layer.layout['text-field']) {
            layer.layout['text-field'] = localizedMapLabel(layer.layout['text-field'], currentLanguage);
          }
        });
        return style;
      }).catch(() => null).finally(() => clearTimeout(styleTimeout));

      // Load the library and prepare map labels in parallel.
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

      mapboxgl.accessToken = mapboxToken;
      
      // Coordinates of Tbilisi
      const localizedStyle = await preparedStyle;

      const mapContainer = document.getElementById('map');
      if (mapContainer) mapContainer.replaceChildren();

      map = new mapboxgl.Map({
        container: 'map',
        style: localizedStyle || initialMapStyle,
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
      // Buildings are visible from zoom 15; initialize them only at that zoom.
      map.on('zoomend', setup3DBuildings);

      map.on('load', () => {
        // Remove map loading placeholder once Mapbox is loaded
        const placeholder = document.getElementById('map-loading-placeholder');
        if (placeholder) placeholder.remove();

        setupMapboxLayers();
        if (!localizedStyle) setMapLanguage(currentLanguage);
        if (window.innerWidth > 1024) {
          setup3DBuildings();
        }
        
        // Trigger initial data load
        updateVisibleMarkers();
if (typeof window.renderCommunityProjectMarkers === 'function') {
          setTimeout(window.renderCommunityProjectMarkers, 1000);
        }

        // Always fetch & render volunteer requests on map load if in volunteer mode
        if (typeof fetchVolunteerRequests === 'function') {
          fetchVolunteerRequests().then(() => {
            if (isVolunteerMode && typeof renderVolunteerRequests === 'function') {
              renderVolunteerRequests();
            }
          }).catch(err => console.error("Map load volunteer requests fetch error:", err));
        }
      });

      // General map click handler for selecting barrier location
      map.on('click', (e) => {
        // If we clicked on a place pin, ignore general click
        const features = map.queryRenderedFeatures(e.point, { 
          layers: ['unclustered-point', 'selected-place-point'] 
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

    // Lightweight GPU pin sprites for individual and selected places.
    function registerCategoryPinImages() {
      const specs={cafe:'cafe',culture:'culture',medical:'medical',hotel:'hotel',shop:'shop',services:'services',transport:'transport',parking:'parking',park:'park',tourism:'tourism',barrier:'barrier',other:'other'};
      const glyph=(c,g,color)=>{c.save();c.strokeStyle=color;c.fillStyle=color;c.lineWidth=2.15;c.lineCap='round';c.lineJoin='round';
        if(g==='cafe'){c.strokeRect(15,17,14,11);c.beginPath();c.arc(30,21.5,4,-Math.PI/2,Math.PI/2);c.stroke();c.beginPath();c.moveTo(14,31);c.lineTo(32,31);c.stroke()}
        else if(g==='medical'){c.fillRect(21,13,6,20);c.fillRect(14,20,20,6)}
        else if(g==='hotel'){c.strokeRect(14,21,21,9);c.beginPath();c.moveTo(14,16);c.lineTo(14,33);c.moveTo(35,20);c.lineTo(35,33);c.stroke();c.strokeRect(17,18,7,4)}
        else if(g==='shop'){c.beginPath();c.moveTo(14,20);c.lineTo(17,14);c.lineTo(31,14);c.lineTo(34,20);c.stroke();c.strokeRect(16,20,16,13);c.beginPath();c.moveTo(21,20);c.lineTo(21,16);c.moveTo(27,20);c.lineTo(27,16);c.stroke()}
        else if(g==='transport'){c.beginPath();c.rect(14,14,20,17);c.stroke();c.beginPath();c.moveTo(17,21);c.lineTo(31,21);c.stroke();c.beginPath();c.arc(19,33,2,0,Math.PI*2);c.arc(29,33,2,0,Math.PI*2);c.fill()}
        else if(g==='parking'){c.font='bold 27px Arial';c.textAlign='center';c.fillText('P',24,33)}
        else if(g==='park'){c.beginPath();c.moveTo(24,12);c.lineTo(15,25);c.lineTo(20,25);c.lineTo(14,31);c.lineTo(34,31);c.lineTo(28,25);c.lineTo(33,25);c.closePath();c.fill();c.fillRect(22,30,4,5)}
        else if(g==='tourism'){c.beginPath();c.arc(24,23,10,0,Math.PI*2);c.stroke();c.beginPath();c.ellipse(24,23,4,10,0,0,Math.PI*2);c.stroke();c.beginPath();c.moveTo(14,23);c.lineTo(34,23);c.stroke()}
        else if(g==='barrier'){c.beginPath();c.moveTo(24,12);c.lineTo(35,32);c.lineTo(13,32);c.closePath();c.stroke();c.beginPath();c.moveTo(24,19);c.lineTo(24,25);c.stroke();c.beginPath();c.arc(24,29,1.3,0,Math.PI*2);c.fill()}
        else{c.beginPath();c.moveTo(13,19);c.lineTo(24,12);c.lineTo(35,19);c.stroke();c.beginPath();c.moveTo(16,20);c.lineTo(16,32);c.moveTo(21,20);c.lineTo(21,32);c.moveTo(27,20);c.lineTo(27,32);c.moveTo(32,20);c.lineTo(32,32);c.moveTo(13,33);c.lineTo(35,33);c.stroke()}c.restore()};
      Object.entries(specs).forEach(([name,icon])=>{
        [false,true].forEach(selected=>{
          const id='ih-category-pin-'+(selected?'selected-':'')+name;
          if(map.hasImage(id))return;
          const cv=document.createElement('canvas');cv.width=96;cv.height=116;
          const c=cv.getContext('2d');c.scale(2,2);
          // Cached once per category: vivid fill and a high-contrast white glyph.
          const color=({cafe:'#d96612',culture:'#7c3aed',medical:'#dc3545',hotel:'#5755cf',shop:'#c44983',services:'#2563b5',transport:'#087fa8',parking:'#0284c7',park:'#168257',tourism:'#087f8c',barrier:'#d04532',other:'#52667d'})[name];
          c.beginPath();c.moveTo(24,3);c.bezierCurveTo(12,3,4,11,4,23);
          c.bezierCurveTo(4,34,15,43,22,53);c.quadraticCurveTo(24,56,26,53);
          c.bezierCurveTo(33,43,44,34,44,23);c.bezierCurveTo(44,11,36,3,24,3);c.closePath();
          // Bake the soft category-colored halo into the cached sprite once.
          c.shadowColor=color+'99';c.shadowBlur=6;c.shadowOffsetY=1;
          c.fillStyle=color;c.fill();c.shadowColor='transparent';
          c.strokeStyle=color;c.globalAlpha=.3;c.lineWidth=6;c.stroke();c.globalAlpha=1;
          if(selected){c.strokeStyle='#0f172a';c.lineWidth=2;c.stroke();}
          glyph(c,icon,'#fff');
          map.addImage(id,c.getImageData(0,0,cv.width,cv.height),{pixelRatio:2});
        });
      });
    }

    function setupMapboxLayers() {
      if (!map.getSource('places-src')) {
        map.addSource('places-src', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
          cluster: false,
          buffer: 16,
          maxzoom: 12
        });

        map.addSource('selected-place-src', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] }
        });

        registerCategoryPinImages();

        const categoryPinImage=['match',['get','category'],'cafe','ih-category-pin-cafe','restaurant','ih-category-pin-cafe','museum','ih-category-pin-culture','cinema','ih-category-pin-culture','theatre','ih-category-pin-culture','entertainment','ih-category-pin-culture','kids_activity','ih-category-pin-culture','library','ih-category-pin-culture','school','ih-category-pin-culture','kindergarten','ih-category-pin-culture','pharmacy','ih-category-pin-medical','clinic','ih-category-pin-medical','dentist','ih-category-pin-medical','hospital','ih-category-pin-medical','hotel','ih-category-pin-hotel','shop','ih-category-pin-shop','mall','ih-category-pin-shop','beauty','ih-category-pin-shop','bank','ih-category-pin-services','exchange','ih-category-pin-services','notary','ih-category-pin-services','metro','ih-category-pin-transport','transport','ih-category-pin-transport','train_station','ih-category-pin-transport','parking','ih-category-pin-parking','park','ih-category-pin-park','tourism','ih-category-pin-tourism','barrier','ih-category-pin-barrier','ih-category-pin-other'];
        const volunteerPinSize=Number(window.siteConfig?.managed_ui?.design?.volunteer_pin_size);
        // Match the volunteer marker's screen size at every zoom level.
        const pinSize=(volunteerPinSize>=24&&volunteerPinSize<=56?volunteerPinSize:34)/48;
        // GPU-rendered category pins; the selected place uses its own small source.
        map.addLayer({
          id:'unclustered-point',type:'symbol',source:'places-src',
          layout:{
            'icon-image':categoryPinImage,
            'icon-size':pinSize,
            'icon-anchor':'bottom','icon-allow-overlap':true,'icon-ignore-placement':true,
            'symbol-sort-key':0
          },paint:{'icon-opacity':.96}
        });
        map.addLayer({
          id:'selected-place-point',type:'symbol',source:'selected-place-src',
          layout:{'icon-image':['concat','ih-category-pin-selected-',
            ['match',['get','category'],'cafe','cafe','restaurant','cafe','museum','culture','cinema','culture','theatre','culture','entertainment','culture','kids_activity','culture','library','culture','school','culture','kindergarten','culture','pharmacy','medical','clinic','medical','dentist','medical','hospital','medical','hotel','hotel','shop','shop','mall','shop','beauty','shop','bank','services','exchange','services','notary','services','metro','transport','transport','transport','train_station','transport','parking','parking','park','park','tourism','tourism','barrier','barrier','other']],
            'icon-size':pinSize,
            'icon-anchor':'bottom','icon-allow-overlap':true,'icon-ignore-placement':true}
        });

        // Open desktop place details directly; keep the compact mobile preview.
        const handlePlacePinClick = (e) => {
          if (!e.features || !e.features[0]) return;
          const feature = e.features[0];
          const props = feature.properties;
          if(props.category==='tourism'){window.openTourismPlaceById?.(Number(props.id),false);return;}
          if (window.companionMapPickActive && typeof window.selectCompanionPlaceFromMap === 'function') {
            window.selectCompanionPlaceFromMap(props.id);
            return;
          }
          const coords = feature.geometry.coordinates.slice();
          const place = places.find(item => Number(item.id) === Number(props.id));
          if (!place) return;

          // Keep the selected map pin visible while the mobile preview sits above the dock.
          if (activePopup) activePopup.remove();
          if (window.innerWidth > 768) {
            selectPlaceFromMapPin(place.id);
            openPlaceDetails(place.id);
            return;
          }
          if (window.innerWidth <= 768 && typeof showMobilePlacePreview === 'function') {
            showMobilePlacePreview(place);
            if (e.point.y > map.getCanvas().clientHeight - 270) {
              map.easeTo({ center: coords, offset: [0, -75], duration: 350 });
            }
          } else {
            activePopup = new mapboxgl.Popup({ offset: [0, -28], anchor: 'bottom', closeOnClick: true })
              .setLngLat(coords)
              .setHTML(createPopupContent(place))
              .addTo(map);
            keepDesktopPlacePopupVisible(activePopup);
          }

          // 2. Mark the selection without rebuilding or scrolling the places list.
          setTimeout(() => {
            selectPlaceFromMapPin(place.id);
          }, 0);
        };
        map.on('click', 'unclustered-point', handlePlacePinClick);
        map.on('click', 'selected-place-point', handlePlacePinClick);

        // Native Mapbox Hover Handlers
        map.on('mouseenter', 'unclustered-point', () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', 'unclustered-point', () => {
          map.getCanvas().style.cursor = '';
        });
        map.on('mouseenter', 'selected-place-point', () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', 'selected-place-point', () => {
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

        style.layers.forEach(layer => {
          if (layer.type === 'symbol' && layer.layout && layer.layout['text-field']) {
            if (layer.id !== 'cluster-count') {
              try {
                const previous = layer.layout['text-field'];
                const next = localizedMapLabel(previous, lang);
                if (JSON.stringify(previous) !== JSON.stringify(next)) {
                  map.setLayoutProperty(layer.id, 'text-field', next);
                }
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
      if (map.getZoom() < 15 || map.getLayer('add-3d-buildings')) return;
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

    // Switch the basemap together with the interface theme.
    function toggleTheme() {
      const isDark = document.body.classList.toggle('dark-theme');
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
      updateLogo(isDark);
      if (map) {
        const newStyle = 'mapbox://styles/mapbox/' + (isDark ? 'dark-v11' : getLightMapStyle());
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
    
