window.imvParkingPinsEnabled = false;
// Keep map controls inside the space actually left by the desktop panels.
function setupDesktopMapControlLayout() {
  const bar = document.getElementById('map-floating-filter-bar');
  const pill = document.getElementById('apple-map-mode-pill-container');
  const layerControls = document.getElementById('desktop-map-layer-controls');
  const column = document.querySelector('.desktop-left-column');
  const rail = document.getElementById('apple-desktop-rail');
  if (!bar || !pill || !layerControls || !column || !rail) return;
  let frame = 0, animateUntil = 0;
  const visible = node => node && node.getBoundingClientRect().width > 0 && getComputedStyle(node).display !== 'none' && getComputedStyle(node).visibility !== 'hidden';
  function moveLayerControls(desktop) {
    for (const selector of ['.sensory-control', '#map-parking-toggle', '#map-projects-toggle']) {
      const control = document.querySelector(selector);
      if (!control) continue;
      if (desktop && control.parentElement !== layerControls) layerControls.append(control);
      if (!desktop && control.parentElement === layerControls) document.body.append(control);
    }
  }
  function positionToolbar(left, right, header) {
    const room = right - left - 24;
    const edge = Math.max(12, Math.min(left + 12, right - 172));
    pill.style.setProperty('--map-toolbar-left', edge + 'px');
    pill.style.setProperty('--map-toolbar-width', Math.max(0, right - edge - 12) + 'px');
    pill.style.setProperty('--map-toolbar-top', (visible(header) ? header.getBoundingClientRect().bottom + 12 : 96) + 'px');
    pill.style.setProperty('left', 'var(--map-toolbar-left)', 'important');
    pill.classList.toggle('map-toolbar-compact', room < 510);
  }
  function layout() {
    frame = 0;
    const desktop = innerWidth > 768;
    moveLayerControls(desktop);
    if (!desktop) {
      for (const key of ['left', 'right', 'width', 'min-width']) bar.style.removeProperty(key);
      pill.style.removeProperty('left');
      column.style.removeProperty('max-width');
      delete bar.dataset.mapCompact;
      return;
    }
    // The legacy layout is hidden until the desktop shell mounts. Do not measure it.
    if (document.documentElement.classList.contains('desktop-shell-enabled') && !document.body.classList.contains('desktop-command-shell')) return;
    const drawerRight = !column.classList.contains('drawer-closed') && visible(column) ? column.getBoundingClientRect().right : 0;
    const details = document.querySelector('#place-details-overlay .place-details-panel');
    const detailsRight = document.body.classList.contains('place-details-open') && visible(details) ? details.getBoundingClientRect().right : 0;
    if (document.body.classList.contains('desktop-command-shell')) {
      for (const key of ['left','right','top','width','min-width']) bar.style.removeProperty(key);
      positionToolbar(Math.max(visible(rail) ? rail.getBoundingClientRect().right : 0, drawerRight, detailsRight), innerWidth, document.getElementById('desktop-shell-header'));
      if (performance.now() < animateUntil) frame = requestAnimationFrame(layout);
      return;
    }
    const mapRect = document.querySelector('.map-container').getBoundingClientRect();
    column.style.setProperty('max-width', Math.max(280, innerWidth - rail.getBoundingClientRect().right - 280) + 'px', 'important');
    let left = Math.max(0, mapRect.left, rail.getBoundingClientRect().right);
    left = Math.max(left, drawerRight, detailsRight);
    const right = Math.min(innerWidth, mapRect.right), room = Math.max(0, right - left - 32);
    const parentLeft = bar.offsetParent?.getBoundingClientRect().left || 0;
    bar.style.setProperty('left', (left + 16 - parentLeft) + 'px', 'important');
    bar.style.setProperty('right', '16px', 'important');
    bar.style.setProperty('width', 'auto', 'important');
    bar.style.setProperty('min-width', '0', 'important');
    bar.dataset.mapCompact = room < 620 ? 'true' : 'false';
    positionToolbar(left, right, bar);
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
  currentLanguage = document.documentElement.lang === 'en' ? 'en' : 'ge';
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
  button.setAttribute('aria-pressed','false');button.dataset.tooltip=en?'Accessible parking':'შშმპ პარკირება';button.setAttribute('aria-label',button.dataset.tooltip);
  button.onclick=()=>{window.imvParkingPinsEnabled=!window.imvParkingPinsEnabled;button.setAttribute('aria-pressed',String(window.imvParkingPinsEnabled));if(typeof updateVisibleMarkers==='function')updateVisibleMarkers();window.dispatchEvent(new Event('imv:parking-pins-changed'));};
  document.body.append(button);
  // sensory.css positions this control in both desktop and mobile layouts.
  // Keep the public hook for existing callers without measuring the search bar.
  window.imvPositionParkingToggle=()=>{};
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

      // Prepare pins with the base style, before the first completed map frame.
      // Waiting for `load` starts a second source/sprite/glyph load after the map is visible.
      map.once('style.load', () => {
        setupMapboxLayers();
        if (!localizedStyle) setMapLanguage(currentLanguage);
        updateVisibleMarkers();
      });
      map.on('load', () => {
        // Remove map loading placeholder once Mapbox is loaded
        const placeholder = document.getElementById('map-loading-placeholder');
        if (placeholder) placeholder.remove();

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
          layers: ['unclustered-point', 'selected-place-point', 'cluster-count']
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
    function drawReferenceMapPin(ctx,filled,halo=false){
      ctx.beginPath();ctx.moveTo(24,2);
      ctx.bezierCurveTo(12.95,2,4,10.95,4,22);
      ctx.bezierCurveTo(4,33,13,42,24,50);
      ctx.bezierCurveTo(35,42,44,33,44,22);
      ctx.bezierCurveTo(44,10.95,35.05,2,24,2);ctx.closePath();
      if(halo){ctx.strokeStyle='#e7681459';ctx.lineWidth=8;ctx.shadowColor='#0003';ctx.shadowBlur=4;ctx.shadowOffsetY=2;ctx.stroke();ctx.shadowColor='transparent';ctx.shadowOffsetY=0;}
      ctx.fillStyle=filled?'#e76814':'#fff';ctx.fill();ctx.strokeStyle='#e76814';ctx.lineWidth=filled?2.4:3;ctx.lineJoin='round';ctx.stroke();
      if(filled&&!halo){ctx.beginPath();ctx.arc(24,22,16.8,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.lineWidth=1.8;ctx.stroke();}
    }
    const categoryPinHoverScale = 1.28;
    const categoryPinKinds = new Map([
      ['cafe', 'cafe'], ['restaurant', 'cafe'], ['museum', 'culture'],
      ['cinema', 'culture'], ['theatre', 'culture'], ['entertainment', 'culture'],
      ['kids_activity', 'culture'], ['library', 'culture'], ['school', 'culture'],
      ['kindergarten', 'culture'], ['pharmacy', 'medical'], ['clinic', 'medical'],
      ['dentist', 'medical'], ['hospital', 'medical'], ['hotel', 'hotel'],
      ['shop', 'shop'], ['mall', 'shop'], ['beauty', 'shop'],
      ['bank', 'services'], ['exchange', 'services'], ['notary', 'services'],
      ['metro', 'transport'], ['transport', 'transport'], ['train_station', 'transport'],
      ['parking', 'parking'], ['park', 'park'], ['tourism', 'tourism'],
      ['barrier', 'barrier'],
    ]);

    function categoryPinImageId(kind, selected, verified) {
      return 'ih-category-pin-' + (selected ? 'selected-' : '') + kind + (verified ? '-verified' : '');
    }

    function categoryPinExpression(selected) {
      const cases = [...categoryPinKinds].flatMap(([category, kind]) => [
        category, categoryPinImageId(kind, selected, false)
      ]);
      return ['concat', ['match', ['get','category'], ...cases, categoryPinImageId('other', selected, false)],
        ['case', ['==',['get','verified'],true], '-verified', '']];
    }

    function registerCategoryPinImages(pinSize) {
      const mapCanvas = map.getCanvas();
      const deviceScale = mapCanvas.clientWidth ? mapCanvas.width / mapCanvas.clientWidth : window.devicePixelRatio || 1;
      const kinds = new Set([...categoryPinKinds.values(), 'other']);
      const hoverImages = new Map();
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
      kinds.forEach(icon=>{
        [false,true].forEach(selected=>[false,true].forEach(verified=>{
          const id = categoryPinImageId(icon, selected, verified);
          // Rasterize near the displayed device size so Mapbox's texture sampling retains the antialiased edges.
          const targetScale = pinSize * (selected ? categoryPinHoverScale : 1) * deviceScale;
          const units = Math.max(1, Math.round(targetScale * 6));
          const pixelRatio = units / 6;
          const cv = document.createElement('canvas');
          cv.width = 8 * units;
          cv.height = 9 * units;
          const c = cv.getContext('2d', {willReadFrequently:true});
          c.scale(pixelRatio, pixelRatio);
          drawReferenceMapPin(c,selected);
          glyph(c,icon,selected?'#fff':'#292928');
          if(verified){c.beginPath();c.arc(39,9,7.2,0,Math.PI*2);c.fillStyle='#352db2';c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();c.beginPath();c.moveTo(35.6,9);c.lineTo(38,11.3);c.lineTo(42.4,6.9);c.lineWidth=1.7;c.lineCap='round';c.stroke();}
          const pixels = c.getImageData(0,0,cv.width,cv.height);
          if (!map.hasImage(id)) map.addImage(id,pixels,{pixelRatio});
          if (selected) hoverImages.set(id, pixels);
        }));
      });
      return hoverImages;
    }

    function setupMapboxLayers() {
      if (!map.getSource('places-src')) {
        map.addSource('places-src', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
          cluster: true,
          clusterRadius: 48,
          clusterMinPoints: 2,
          clusterMaxZoom: 15,
          buffer: 64,
          maxzoom: 16
        });

        map.addSource('selected-place-src', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] }
        });

        const volunteerPinSize=Number(window.siteConfig?.managed_ui?.design?.volunteer_pin_size);
        // Match the volunteer marker's screen size at every zoom level.
        const pinSize=(volunteerPinSize>=24&&volunteerPinSize<=56?volunteerPinSize:34)*.82/48;
        const hoverImages = registerCategoryPinImages(pinSize);
        for(const active of [false,true]){
          const id=active?'ih-cluster-pin-hover':'ih-cluster-pin';if(map.hasImage(id))continue;
          // Include transparent space around the complete halo and shadow.
          const canvas=document.createElement('canvas');canvas.width=128;canvas.height=144;
          const ctx=canvas.getContext('2d', {willReadFrequently:true});ctx.scale(2,2);
          ctx.beginPath();ctx.moveTo(32,10);ctx.bezierCurveTo(20.95,10,12,18.95,12,30);
          ctx.bezierCurveTo(12,41.05,22,51,32,58);
          ctx.bezierCurveTo(42,51,52,41.05,52,30);
          ctx.bezierCurveTo(52,18.95,43.05,10,32,10);ctx.closePath();
          ctx.shadowColor='#0002';ctx.shadowBlur=4;ctx.shadowOffsetY=2;
          ctx.strokeStyle='#e8b78e';ctx.lineWidth=10;ctx.lineJoin='round';ctx.stroke();
          ctx.shadowColor='transparent';ctx.fillStyle='#e76814';ctx.fill();
          map.addImage(id,ctx.getImageData(0,0,128,144),{pixelRatio:2});
        }
        map.addLayer({
          id:'cluster-count',type:'symbol',source:'places-src',filter:['has','point_count'],
          layout:{'icon-image':'ih-cluster-pin','icon-size':.8,'icon-anchor':'bottom','icon-offset':[0,14],'icon-allow-overlap':true,'icon-ignore-placement':true,
            'text-field':['get','point_count_abbreviated'],'text-font':['DIN Offc Pro Bold','Arial Unicode MS Bold'],'text-size':14,
            'text-anchor':'center','text-offset':[0,-1.6],'text-allow-overlap':true,'text-ignore-placement':true},
          paint:{'text-color':'#fff'}
        });
        if(!map.imvClusterHandlersBound){
          map.imvClusterHandlersBound=true;
          map.on('click','cluster-count',event=>{
            const feature=event.features?.[0],source=map.getSource('places-src');if(!feature||!source)return;
            source.getClusterExpansionZoom(feature.properties.cluster_id,(error,zoom)=>{
              if(error||source!==map.getSource('places-src')||!Number.isFinite(zoom))return;
              map.easeTo({center:feature.geometry.coordinates,zoom:Math.min(map.getMaxZoom(),zoom),duration:350});
            });
          });
          map.on('mouseenter','cluster-count',event=>{map.getCanvas().style.cursor='pointer';const id=event.features?.[0]?.properties.cluster_id;if(id==null)return;const active=['==',['get','cluster_id'],id];map.setLayoutProperty('cluster-count','icon-image',['case',active,'ih-cluster-pin-hover','ih-cluster-pin']);map.setPaintProperty('cluster-count','text-color','#fff');});
          map.on('mouseleave','cluster-count',()=>{map.getCanvas().style.cursor='';if(map.getLayer('cluster-count')){map.setLayoutProperty('cluster-count','icon-image','ih-cluster-pin');map.setPaintProperty('cluster-count','text-color','#fff');}});
        }

        // GPU-rendered category pins; the selected place uses its own small source.
        map.addLayer({
          id:'unclustered-point',type:'symbol',source:'places-src',filter:['!',['has','point_count']],
          layout:{
            'icon-image':categoryPinExpression(false),
            'icon-size':pinSize,
            'icon-anchor':'bottom','icon-allow-overlap':true,'icon-ignore-placement':true,
            'symbol-sort-key':0
          },paint:{'icon-opacity':.96}
        });
        map.addLayer({
          id:'selected-place-point',type:'symbol',source:'selected-place-src',
          layout:{'icon-image':categoryPinExpression(true),
            'icon-size':pinSize*categoryPinHoverScale,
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

        if(!map.imvPlaceHoverHandlersBound){
          map.imvPlaceHoverHandlersBound=true;
          let hoverMarker, hoveredId, hoveredLayer;
          const clear = () => {
            hoverMarker?.remove();
            hoverMarker = null;
            hoveredId = null;
            hoveredLayer = null;
            map.getCanvas().style.cursor = '';
          };
          const hover = (event, layer) => {
            if (!matchMedia('(hover:hover)').matches || map.isMoving()) return;
            const feature = event.features?.[0];
            if (!feature) return;
            const {id, category: categoryId, verified} = feature.properties;
            if (hoveredId === id && hoveredLayer === layer) return;
            clear();
            const place = (typeof places !== 'undefined' ? places : []).find(p => String(p.id) === String(id)) ||
              (window.imvTourismMapPlaces || []).find(p => String(p.id) === String(id));
            if (!place) return;
            map.getCanvas().style.cursor = 'pointer';
            hoveredId = id;
            hoveredLayer = layer;

            const selected = layer === 'selected-place-point';
            const size = pinSize * categoryPinHoverScale;
            const marker = document.createElement('div');
            marker.className = 'place-pin-hover';
            marker.setAttribute('aria-hidden', 'true');
            marker.style.width = (48 * size) + 'px';
            marker.style.height = (54 * size) + 'px';
            if (event.point.x + 205 > map.getCanvas().clientWidth) marker.classList.add('place-pin-hover-left');

            if (!selected) {
              const kind = categoryPinKinds.get(categoryId) || 'other';
              const pixels = hoverImages.get(categoryPinImageId(kind, true, verified === true));
              const art = document.createElement('canvas');
              art.className = 'place-pin-hover-art';
              art.width = pixels.width;
              art.height = pixels.height;
              art.getContext('2d').putImageData(pixels, 0, 0);
              marker.append(art);
            }

            const en = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
            const label = document.createElement('div');
            label.className = 'place-pin-hover-label';
            const title = document.createElement('strong');
            title.textContent = en ? (place.titleEN || place.titleGE) : (place.titleGE || place.titleEN);
            label.append(title);
            const category = typeof rawCategories !== 'undefined' ? rawCategories.find(c => c.id === place.category) : null;
            if (category) {
              const subtitle = document.createElement('span');
              subtitle.textContent = getCategoryLabelWithoutEmoji(en ? category.nameEN : category.nameGE);
              label.append(subtitle);
            }
            marker.append(label);
            // Keep the visible tip fixed as the icon scales up above it.
            const tipOffset = selected ? 0 : (54 - 51.2) * (size - pinSize);
            hoverMarker = new mapboxgl.Marker({element: marker, anchor: 'bottom', offset: [0, tipOffset]})
              .setLngLat(feature.geometry.coordinates).addTo(map);
          };
          for (const layer of ['unclustered-point', 'selected-place-point']) {
            map.on('mousemove', layer, event => hover(event, layer));
            map.on('mouseleave', layer, () => { if (hoveredLayer === layer) clear(); });
          }
          map.on('click',clear);
          map.on('movestart',clear);map.on('style.load',clear);
        }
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
    
