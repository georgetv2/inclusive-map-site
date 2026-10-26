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

function setupMapPinHints() {
  const container = document.querySelector('.map-container');
  if (!container || document.body.classList.contains('v2-portal') || document.getElementById('map-pin-hints')) return;
  const control = document.createElement('div');
  control.id = 'map-pin-hints';
  const info = '<svg width="20" height="24" viewBox="0 0 24 30" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 1C5 1 1 6 1 12c0 7 11 17 11 17s11-10 11-17C23 6 19 1 12 1Z"/><circle cx="12" cy="11" r="3"/></svg>';
  control.innerHTML = '<button type="button" class="map-pin-hints-toggle" aria-expanded="false" aria-controls="map-pin-hints-panel">' + info + '<span></span></button><section id="map-pin-hints-panel" hidden></section>';
  document.body.appendChild(control);
  const button = control.querySelector('button'), panel = control.querySelector('section');
  const modeSwitch = document.getElementById('apple-map-mode-pill-container');
  const design = window.siteConfig?.managed_ui?.design || {};
  const pin = color => '<svg width="22" height="28" viewBox="0 0 24 30" style="color:' + color + '" aria-hidden="true"><ellipse cx="12" cy="28" rx="5.8" ry="1.3" fill="none" stroke="currentColor" stroke-width="1"/><path d="M12 0.8a10.2 10.2 0 0 0-10.2 10.2c0 5.7 5.4 10.6 9.5 15.7a.9.9 0 0 0 1.4 0C16.8 21.6 22.2 16.7 22.2 11A10.2 10.2 0 0 0 12 .8Z" fill="currentColor"/><circle cx="12" cy="11" r="7.5" fill="#fff"/><path d="M12 15.7 7.6 11.5C4.4 8.4 8.5 4.9 12 8c3.5-3.1 7.6.4 4.4 3.5Z" fill="currentColor"/></svg>';
  const row = (symbol, text) => '<div class="map-pin-hints-row"><span class="map-pin-hints-symbol">' + symbol + '</span><span>' + text + '</span></div>';
  window.syncMapPinHints = function(volunteer) {
    const en = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
    document.getElementById('map-parking-toggle')?.removeAttribute('hidden');
    button.querySelector('span').textContent = en ? 'Pin guide' : 'პინების ნიშნები';
    button.setAttribute('aria-label', en ? 'Pin guide' : 'პინების ნიშნები');
    button.title = en ? 'Pin guide' : 'პინების ნიშნები';
    panel.setAttribute('aria-label', en ? 'Map pin guide' : 'რუკის პინების განმარტება');
    const title = volunteer ? (en ? 'Volunteer map' : 'მოხალისის რუკა') : (en ? 'Places map' : 'ობიექტების რუკა');
    let rows;
    if (volunteer) {
      rows = row(pin(design.mission_open_color || '#dc4b52'), en ? 'Open request waiting for a volunteer' : 'ღია მოთხოვნა, რომელიც მოხალისეს ელოდება')
        + row(pin(design.mission_offered_color || '#d49a15'), en ? 'Offer sent, awaiting confirmation' : 'შეთავაზება გაგზავნილია და დასტურს ელოდება')
        + row(pin(design.mission_confirmed_color || '#16a16e'), en ? 'Mission confirmed by both participants' : 'ორმხრივად დადასტურებული მისია')
        + row(pin(design.mission_completed_color || '#8793a3'), en ? 'Completed mission' : 'დასრულებული მისია')
        + row('<span class="map-pin-hints-owner"><svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="8" cy="5" r="2.5"/><path d="M3 14v-1a5 5 0 0 1 10 0v1Z"/></svg></span>', en ? 'Your mission, regardless of status' : 'შენი მისია, სტატუსის მიუხედავად');
    } else {
      rows = row('<svg width="22" height="28" viewBox="0 0 24 30" aria-hidden="true"><path d="M12 1a10 10 0 0 0-10 10c0 5 5 10 10 18 5-8 10-13 10-18A10 10 0 0 0 12 1Z" fill="#ff8500" stroke="#fff" stroke-width=".7"/><g fill="none" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"><path d="m7 9 1.5-3h7L17 9v6H7Z"/><path d="M7 9h10m-6 6v-4h3v4"/></g></svg>', en ? 'Place: the icon shows its category.' : 'ობიექტი: შიდა აიქონი მის კატეგორიას აჩვენებს.')
        + (window.siteConfig?.features?.projects === false ? '' : row('<span class="map-pin-hints-project">◆</span>', en ? 'Community project' : 'საზოგადოებრივი პროექტი'));
    }
    panel.innerHTML = '<div class="map-pin-hints-heading"><span>' + title + '</span><button type="button" aria-label="' + (en ? 'Close' : 'დახურვა') + '">×</button></div><div class="map-pin-hints-items">' + rows + '</div>';
    const labels = volunteer
      ? (en ? ['Open: needs a volunteer', 'Offer sent: awaiting confirmation', 'Confirmed by both participants', 'Completed mission', 'Your mission'] : ['ღია მოთხოვნა: ელოდება მოხალისეს', 'შეთავაზება გაგზავნილია: დასტურს ელოდება', 'მისია ორმხრივად დადასტურებულია', 'დასრულებული მისია', 'შენი მისია'])
      : (en ? ['Place: icon shows its category', 'Project: community activity'] : ['ობიექტი: აიქონი მის კატეგორიას აჩვენებს', 'პროექტი: საზოგადოებრივი აქტივობა']);
    if (!volunteer && window.siteConfig?.features?.projects === false) labels.splice(1, 1);
    panel.querySelectorAll('.map-pin-hints-row').forEach((item, index) => {
      const label = item.lastElementChild;
      item.title = label.textContent;
      item.setAttribute('aria-label', label.textContent);
      const desktopLabels = volunteer
        ? (en ? ['Open request: waiting for a volunteer', 'Offer sent: waiting for the requester to confirm', 'Mission confirmed by both the volunteer and requester', 'Completed mission: assistance has been provided', 'Your mission, regardless of its status'] : ['ღია მოთხოვნა: ელოდება მოხალისის დახმარებას', 'შეთავაზება გაგზავნილია: ელოდება დახმარების მთხოვნელის დასტურს', 'მისია მოხალისემ და დახმარების მთხოვნელმა დაადასტურეს', 'დასრულებული მისია: დახმარება უკვე გაწეულია', 'შენი მისია, მისი სტატუსის მიუხედავად'])
        : (en ? ['Place: the icon shows its category; click for accessibility details', 'Community project: click for details and participation'] : ['ობიექტი: აიქონი აჩვენებს კატეგორიას; დაჭერით ნახავ მისაწვდომობის დეტალებს', 'საზოგადოებრივი პროექტი: დაჭერით ნახავ დეტალებსა და მონაწილეობის ინფორმაციას']);
      const managed = window.siteConfig?.managed_ui?.hints?.[en ? 'en' : 'ge']?.[volunteer ? 'volunteer' : 'places']?.[innerWidth > 768 ? 'desktop' : 'mobile'];
      label.textContent = managed?.[index] ?? (innerWidth > 768 ? desktopLabels[index] : labels[index]);
    });
    panel.querySelector('button').onclick = close;
  };
  let autoOpened = false;
  try { autoOpened = localStorage.getItem('inclusivehub_pin_hints_dismissed') === '1'; } catch (e) {}
  function close() { autoOpened = true; try { localStorage.setItem('inclusivehub_pin_hints_dismissed', '1'); } catch (e) {} panel.hidden = true; control.classList.remove('expanded'); button.setAttribute('aria-expanded', 'false'); button.focus({preventScroll:true}); }
  function open() { autoOpened = true; panel.hidden = false; control.classList.add('expanded'); button.setAttribute('aria-expanded', 'true'); }
  button.addEventListener('click', () => {
    window.syncMapPinHints(typeof isVolunteerMode !== 'undefined' && isVolunteerMode);
    if (panel.hidden) open(); else close();
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) { close(); button.focus(); } });
  window.syncMapPinHints(typeof isVolunteerMode !== 'undefined' && isVolunteerMode);
  function fitRibbon() {
    control.classList.remove('hints-stacked');
    if (modeSwitch) modeSwitch.style.translate = '';
    window.imvPositionMapTools?.();
    window.imvPositionParkingToggle?.();
  }
  fitRibbon(); window.addEventListener('resize', fitRibbon);
  const search = document.querySelector('.map-floating-filter-bar') || document.getElementById('search-box-wrapper');
  if (search) {
    new ResizeObserver(fitRibbon).observe(search);
    search.addEventListener('transitionend', fitRibbon);
  }
  const column = document.querySelector('.desktop-left-column');
  if (column) {
    new MutationObserver(fitRibbon).observe(column, {attributes:true, attributeFilter:['class']});
    column.addEventListener('transitionend', fitRibbon);
  }
  const rail = document.getElementById('apple-desktop-rail');
  if (rail) rail.addEventListener('transitionend', fitRibbon);
  // Wait for first-visit consent and onboarding instead of stacking introductory UI.
  const autoTimer = setInterval(() => {
    if (autoOpened) { clearInterval(autoTimer); return; }
    const cookie = document.getElementById('cookie-consent');
    const cookieVisible = cookie && cookie.getBoundingClientRect().height && getComputedStyle(cookie).display !== 'none' && getComputedStyle(cookie).visibility !== 'hidden';
    if (document.hidden || cookieVisible || document.querySelector('dialog[open]') || typeof places === 'undefined' || !places.length) return;
    let seen = true; try { seen = !!localStorage.getItem('inclusivehub_onboarding_v1'); } catch (e) {}
    const query = new URLSearchParams(location.search);
    if (!seen && !query.has('open') && !query.has('view') && !document.getElementById('inclusive-onboarding')) return;
    fitRibbon(); open(); clearInterval(autoTimer);
  }, 750);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupMapPinHints);
else setupMapPinHints();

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
      const glyph=(c,g)=>{c.save();c.strokeStyle='#fff';c.fillStyle='#fff';c.lineWidth=2.15;c.lineCap='round';c.lineJoin='round';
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
          c.beginPath();c.moveTo(24,2);c.bezierCurveTo(11,2,3,11,3,23);
          c.bezierCurveTo(3,36,14,45,24,56);c.bezierCurveTo(34,45,45,36,45,23);
          c.bezierCurveTo(45,11,37,2,24,2);c.closePath();
          c.shadowColor=selected?'rgba(2,132,199,.55)':'rgba(15,23,42,.22)';
          c.shadowBlur=selected?7:3;c.shadowOffsetY=2;
          const gradient=c.createLinearGradient(3,23,45,23);
          // Orange place-pin design trial, matching the brand's location pin.
          gradient.addColorStop(0,name==='parking'?'#00a3db':'#ff9a16');gradient.addColorStop(1,name==='parking'?'#0088bd':'#ff7500');
          c.fillStyle=gradient;c.fill();c.shadowColor='transparent';
          c.strokeStyle=selected?'#0284c7':'#fff';c.lineWidth=selected?2.5:1;c.stroke();
          glyph(c,icon);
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
        const managedPinScale = (Number(window.siteConfig?.managed_ui?.design?.pin_size) || 34) / 34;
        const pinSize=['interpolate',['linear'],['zoom'],8,.24*managedPinScale,12,.34*managedPinScale,14,.61*managedPinScale,17,.82*managedPinScale];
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
            'icon-size':['interpolate',['linear'],['zoom'],8,.30*managedPinScale,12,.40*managedPinScale,14,.74*managedPinScale,17,.99*managedPinScale],
            'icon-anchor':'bottom','icon-allow-overlap':true,'icon-ignore-placement':true}
        });

        // Native Mapbox Click Handler (Instant 0ms Popup Display)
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
    
