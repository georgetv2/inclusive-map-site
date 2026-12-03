// Immediate Places Loader
async function ensurePlacesLoadedAndRendered() {
  if (window._placesLoadInitiated) return;
  window._placesLoadInitiated = true;
  try {
    const configBuster = (window.CACHE_BUSTERS && window.CACHE_BUSTERS.site_config) || Date.now();

    const [catRes, configRes, placesRes] = await Promise.all([
      fetch('/data_api.php?set=categories'),
      fetch('data_api.php?set=config&scope=public&t=' + configBuster),
      fetch('/data_api.php?set=places&scope=map')
    ]);

    rawCategories = await catRes.json();
    const siteConfig = await configRes.json();
    window.siteConfig = siteConfig;
    if (siteConfig.translations && window.translationsDict) {
      Object.assign(window.translationsDict.ge, siteConfig.translations.ge || {});
      Object.assign(window.translationsDict.en, siteConfig.translations.en || {});
    }
    places = (await placesRes.json()).filter(place => place.category !== 'tourism');

    if (typeof updateAllSavedPlacesUI === 'function') updateAllSavedPlacesUI();

    rawCategories.forEach(c => {
      categoryConfig[c.id] = { color: c.color, emoji: c.emoji };
      t.ge['cat' + c.id.charAt(0).toUpperCase() + c.id.slice(1)] = c.nameGE;
      t.en['cat' + c.id.charAt(0).toUpperCase() + c.id.slice(1)] = c.nameEN;
    });

    Object.assign(t.ge, siteConfig.ge);
    Object.assign(t.en, siteConfig.en);

    populateCategories();
    populateCategoryDropdown();
    updateNearMeButtonText();
    renderPlaces();
    updateVisibleMarkers();
  } catch(err) {
    console.error("Instant places load error:", err);
  }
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


function navigatorSegmentMidpoint(coordinates) {
  if (!coordinates || coordinates.length < 2) return null;
  const lengths=coordinates.slice(1).map((point,i)=>{
    const previous=coordinates[i],scale=Math.cos((point[1]+previous[1])*Math.PI/360);
    return Math.hypot((point[0]-previous[0])*scale,point[1]-previous[1]);
  });
  let remaining=lengths.reduce((sum,length)=>sum+length,0)/2;
  for(let i=0;i<lengths.length;i++) {
    if(lengths[i]>0 && remaining<=lengths[i]) {
      const ratio=remaining/lengths[i];
      return coordinates[i].map((value,axis)=>value+(coordinates[i+1][axis]-value)*ratio);
    }
    remaining-=lengths[i];
  }
  return coordinates[0];
}

let navigatorMapRequestVersion=0;
let navigatorSlopePopup=null,navigatorSlopeClick=null;
function showNavigatorClearButton() {
  let button = document.getElementById('map-clear-route');
  if (!button) {
    button = document.createElement('button');
    button.id = 'map-clear-route';
    button.type = 'button';
    button.addEventListener('click', () => {
      if (typeof window.clearFullNavigatorRoute === 'function') window.clearFullNavigatorRoute();
      else clearNavigatorRouteFromMap();
      stopLiveUserTrackingOnMap();
    });
    document.body.appendChild(button);
  }
  button.textContent = typeof currentLanguage !== 'undefined' && currentLanguage === 'en' ? '× Clear route' : '× მარშრუტის წაშლა';
  button.hidden = false;
}
function drawNavigatorRouteOnMap(route, origin, destination, waypoints = []) {
  if (!map || typeof mapboxgl === 'undefined') return;
  const version=++navigatorMapRequestVersion;let drawn=false;
  const renderRoute = () => {
    if(drawn||version!==navigatorMapRequestVersion)return;
    drawn=true;
    try {
      clearNavigatorRouteFromMap();
      startLiveUserTrackingOnMap();

      const geojson = route.segments ? {
        type: 'FeatureCollection',
        features: route.segments.map(segment => ({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: segment.coordinates },
          properties: { mode: segment.mode }
        }))
      } : {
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
          filter: ['!=', ['get', 'mode'], 'WALK'],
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
          filter: ['!=', ['get', 'mode'], 'WALK'],
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': ['case', ['==', ['get', 'mode'], 'SUBWAY'], '#b34209', '#da500b'],
            'line-width': 5,
            'line-opacity': 0.95
          }
        });
        // Walking connections are distinct features, never joined to vehicle legs.
        map.addLayer({
          id: 'smart-nav-route-walk',
          type: 'line',
          source: 'smart-nav-route-source',
          filter: ['==', ['get', 'mode'], 'WALK'],
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#545454',
            'line-width': 4,
            'line-dasharray': [1, 1.5],
            'line-opacity': 1
          }
        });
      }

      if(route.terrainFeatures?.length) {
        map.addSource('smart-nav-slope-source',{type:'geojson',data:{type:'FeatureCollection',features:route.terrainFeatures}});
        map.addLayer({id:'smart-nav-route-slopes',type:'line',source:'smart-nav-slope-source',filter:['in',['get','level'],['literal',['moderate','steep']]],
          layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['case',['==',['get','level'],'steep'],'#dc2626','#f59e0b'],'line-width':5,'line-dasharray':route.segments?[1,1.5]:[1,0]}});
        navigatorSlopeClick=event=>{
          const grade=Number(event.features?.[0]?.properties?.grade);if(!Number.isFinite(grade))return;
          const en=document.documentElement.lang==='en';
          navigatorSlopePopup?.remove();
          navigatorSlopePopup=new mapboxgl.Popup().setLngLat(event.lngLat).setText((en?'Estimated slope: ':'სავარაუდო დახრილობა: ')+(grade>=0?'↑ ':'↓ ')+Math.abs(grade).toFixed(1)+'%').addTo(map);
        };
        map.on('click','smart-nav-route-slopes',navigatorSlopeClick);
      }

      // One lightweight SVG badge at the distance midpoint of each travel leg.
      const modeIcons={
        WALK:'<circle cx="13" cy="4" r="2"/><path d="m7 21 3-7-2-4 4-3 3 5 4 1M10 14l5 3 1 4M8 10l-3 3"/>',
        BUS:'<rect x="5" y="3" width="14" height="16" rx="3"/><path d="M5 11h14M8 19v3m8-3v3M9 7h6M8 15h2m4 0h2"/>',
        SUBWAY:'<rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 11h14M9 18l-3 4m9-4 3 4M9 7h6M8 15h2m4 0h2"/>'
      };
      const en=document.documentElement.lang==='en';
      (route.segments || [{mode:'WALK',coordinates:route.geometry?.coordinates}]).forEach(segment=>{
        const midpoint=navigatorSegmentMidpoint(segment.coordinates);
        if(!midpoint || !modeIcons[segment.mode])return;
        const color=segment.mode==='WALK'?'#545454':segment.mode==='SUBWAY'?'#b34209':'#da500b';
        const label=segment.mode==='WALK'?(en?'Walking':'ფეხით'):segment.mode==='SUBWAY'?(en?'Metro':'მეტრო'):(en?'Bus':'ავტობუსი');
        const element=document.createElement('div');
        element.className='smart-nav-mode-marker';element.dataset.mode=segment.mode;
        element.setAttribute('role','img');element.setAttribute('aria-label',label);element.title=label;
        element.style.pointerEvents='none';
        element.innerHTML='<div style="width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:#fff;color:'+color+';border:2px solid '+color+';border-radius:10px;box-shadow:0 2px 8px rgba(23,23,23,.2)"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+modeIcons[segment.mode]+'</svg></div>';
        navigatorMarkers.push(new mapboxgl.Marker({element,anchor:'center'}).setLngLat(midpoint).addTo(map));
      });

      // TTC supplies the actual boarding, intermediate and exit stations for each metro leg.
      (route.metroStations || []).forEach(station=>{
        const element=document.createElement('div');
        const label=String(station.name||'').replace(/^M\/S\s*/i,'');
        element.className='smart-nav-metro-station';element.title=label;
        element.setAttribute('role','img');element.setAttribute('aria-label',(en?'Metro station: ':'მეტროს სადგური: ')+label);
        element.style.cssText='position:relative;width:18px;height:18px;pointer-events:none;';
        const symbol=document.createElement('span');symbol.textContent='M';symbol.setAttribute('aria-hidden','true');
        symbol.style.cssText='display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:18px;height:18px;background:#fff;border:2px solid #b34209;border-radius:50%;color:#9a3908;font:bold 10px/1 Arial,sans-serif;box-shadow:0 1px 4px rgba(23,23,23,.18);';
        const name=document.createElement('span');name.textContent=label;
        name.style.cssText='position:absolute;left:22px;top:0;display:block;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:2px 5px;border-radius:5px;background:rgba(255,255,255,.95);color:#802f07;font:500 11px/1.3 var(--font-firago,Arial,sans-serif);box-shadow:0 1px 3px rgba(23,23,23,.12);';
        element.append(symbol,name);
        navigatorMarkers.push(new mapboxgl.Marker({element,anchor:'center'}).setLngLat([station.lon,station.lat]).addTo(map));
      });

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

      showNavigatorClearButton();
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

  if ((map.isStyleLoaded && map.isStyleLoaded()) || map.getStyle?.()?.layers?.length) {
    renderRoute();
  } else if (map.once) {
    map.once('idle', renderRoute);
    map.once('style.load', renderRoute);
    map.once('load', renderRoute);
  } else {
    setTimeout(renderRoute, 1000);
  }
}
window.drawNavigatorRouteOnMap = drawNavigatorRouteOnMap;

function clearNavigatorRouteFromMap() {
  navigatorMapRequestVersion++;
  const clearButton = document.getElementById('map-clear-route');
  if (clearButton) clearButton.hidden = true;
  navigatorSlopePopup?.remove();navigatorSlopePopup=null;
  if(navigatorSlopeClick){map?.off('click','smart-nav-route-slopes',navigatorSlopeClick);navigatorSlopeClick=null;}
  if (navigatorMarkers && navigatorMarkers.length > 0) {
    navigatorMarkers.forEach(m => m.remove());
    navigatorMarkers = [];
  }
  if (map && map.getSource) {
    if(map.getLayer('smart-nav-route-slopes'))map.removeLayer('smart-nav-route-slopes');
    if(map.getSource('smart-nav-slope-source'))map.removeSource('smart-nav-slope-source');
    if (map.getLayer('smart-nav-route-walk')) map.removeLayer('smart-nav-route-walk');
    if (map.getLayer('smart-nav-route-line')) map.removeLayer('smart-nav-route-line');
    if (map.getLayer('smart-nav-route-casing')) map.removeLayer('smart-nav-route-casing');
    if (map.getSource('smart-nav-route-source')) map.removeSource('smart-nav-route-source');
  }
}
window.clearNavigatorRouteFromMap = clearNavigatorRouteFromMap;
