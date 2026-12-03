// Floating Apple Segmented Mode Switcher (Places vs Volunteer Mode)
window.switchMapMode = function(mode) {
  const isVol = (mode === 'volunteer');
  toggleVolunteerMode(isVol);
};

window.syncMapModePill = function(isVol) {
  const btnPlaces = document.getElementById('btn-mode-places');
  const btnVol = document.getElementById('btn-mode-volunteer');
  if (btnPlaces) {
    btnPlaces.classList.toggle('active', !isVol);
    btnPlaces.setAttribute('aria-selected', !isVol ? 'true' : 'false');
  }
  if (btnVol) {
    btnVol.classList.toggle('active', !!isVol);
    btnVol.setAttribute('aria-selected', !!isVol ? 'true' : 'false');
  }
};

// Toggle Volunteer Mode
async function toggleVolunteerMode(active) {
  if(active&&window.siteConfig?.features?.companion===false)return;
  if(active&&window.tourismMapMode)window.setTourismMode?.(false);
  closeMobileVolunteerPreview();
  if (isVolunteerMode !== active) {
    const list = document.getElementById('places-list');
    if (list) {
      list.onscroll = null;
      list._feedObserver?.disconnect();
      list.classList.remove('category-grid-view', 'category-selected-view');
      list.scrollTop = 0;
    }
  }
  isVolunteerMode = active;
  window.syncMapPinHints?.(active);
  window.volunteerRenderFingerprint = null;
  window.syncCommunityProjectVisibility?.(active);
  const brands = document.getElementById('place-brands');
  if (brands) brands.style.display = active ? 'none' : '';
  const placesButton = document.getElementById('rail-btn-places');
  if (placesButton) {
    const placesLabel = active
      ? (currentLanguage === 'en' ? 'Missions' : 'მისიები')
      : (currentLanguage === 'en' ? 'Search Places' : 'მოძებნე ობიექტი');
    placesButton.setAttribute('aria-label', placesLabel);
    placesButton.title = placesLabel;
    const label = placesButton.querySelector('.apple-rail-item-label');
    if (label) label.textContent = placesLabel;
  }
  if (typeof updateDrawerHeader === 'function' && typeof currentDrawerView !== 'undefined' && currentDrawerView === 'places') {
    updateDrawerHeader('places');
  }
  
  // Update toggle visual state
  const volBtn = document.getElementById('btn-volunteer-toggle');
  const volIcon = document.getElementById('btn-volunteer-toggle-icon');
  if (volBtn) {
    if (active) {
      volBtn.classList.add('active');
      volBtn.style.backgroundColor = '#16a34a';
      volBtn.style.borderColor = '#15803d';
      volBtn.style.color = 'white';
      if (volIcon) volIcon.style.filter = 'none';
    } else {
      volBtn.classList.remove('active');
      volBtn.style.backgroundColor = 'rgba(34, 197, 94, 0.05)';
      volBtn.style.borderColor = 'rgba(34, 197, 94, 0.3)';
      volBtn.style.color = '#166534';
      if (volIcon) volIcon.style.filter = 'grayscale(70%) opacity(0.75)';
    }
  }

  const dockVolBtn = document.getElementById('dock-btn-volunteer');
  if (dockVolBtn) {
    if (active) {
      dockVolBtn.classList.add('active');
    } else {
      dockVolBtn.classList.remove('active');
    }
  }

  const railVolBtn = document.getElementById('rail-btn-volunteer-toggle');
  if (railVolBtn) {
    if (active) {
      railVolBtn.classList.add('active');
    } else {
      railVolBtn.classList.remove('active');
    }
  }

  const railVolCheckbox = document.getElementById('rail-vol-toggle-checkbox');
  if (railVolCheckbox && railVolCheckbox.checked !== active) {
    railVolCheckbox.checked = active;
  }
  const railVolCard = document.getElementById('apple-rail-vol-toggle-card') || document.querySelector('.apple-rail-vol-toggle-card');
  if (railVolCard) {
    if (active) {
      railVolCard.classList.add('is-active');
    } else {
      railVolCard.classList.remove('is-active');
    }
  }
  const railVolStatus = document.getElementById('apple-rail-vol-status-text');
  if (railVolStatus) {
    const isEn = (typeof currentLanguage !== 'undefined' && currentLanguage === 'en');
    railVolStatus.textContent = active 
      ? (isEn ? 'Active' : 'აქტიური')
      : (isEn ? 'Inactive' : 'გამორთული');
  }

  // Sync Floating Apple Segmented Map Mode Switcher
  if (typeof window.syncMapModePill === 'function') {
    window.syncMapModePill(active);
  }
  if (typeof window.syncMobileVolunteerControl === 'function') {
    window.syncMobileVolunteerControl();
  }

  const drawerVolToggle = document.getElementById('drawer-cabinet-vol-toggle');
  if (drawerVolToggle && drawerVolToggle.checked !== active) {
    drawerVolToggle.checked = active;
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
      if (map.getLayer('unclustered-point')) map.setLayoutProperty('unclustered-point', 'visibility', 'visible');
    }

    // Instantly clear standard HTML markers & reset map source via renderPlaces
    if (typeof window.renderPlaces === 'function') { window.renderPlaces(); } else if (typeof renderPlaces === 'function') { renderPlaces(); }
    
    // Restore resident pins before refreshing their network data.
    if (volunteerRequests.length) renderVolunteerRequests();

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
    clearVisibleVolunteerPins();

    // Show Mapbox standard layers again
    if (typeof map !== 'undefined' && map) {
      if (map.getLayer('clusters')) map.setLayoutProperty('clusters', 'visibility', 'visible');
      if (map.getLayer('cluster-count')) map.setLayoutProperty('cluster-count', 'visibility', 'visible');
      if (map.getLayer('unclustered-point')) map.setLayoutProperty('unclustered-point', 'visibility', 'visible');
    }
    
    // Restore standard markers & list
    if (typeof window.renderPlaces === 'function') { window.renderPlaces(); } else if (typeof renderPlaces === 'function') { renderPlaces(); }
  }
}

// Fetch active volunteer requests from API
window.volunteerListLimit=30;
window.volunteerListRows=[];
window.volunteerListIds=new Set();
window.volunteerDetailRows=new Map();
let volunteerFeedBusy=false,volunteerFeedAgain=false,volunteerFeedTimer;
function volunteerBoundsQuery() {
  const target=getMapboxInstance();if(!target)return null;
  const b=target.getBounds(),dx=(b.getEast()-b.getWest())*.15,dy=(b.getNorth()-b.getSouth())*.15;
  return [Math.max(-180,b.getWest()-dx),Math.max(-90,b.getSouth()-dy),Math.min(180,b.getEast()+dx),Math.min(90,b.getNorth()+dy)].map(v=>v.toFixed(4)).join(',');
}
async function fetchVolunteerRequests() {
  if(!isVolunteerMode||document.hidden)return;
  const bbox=volunteerBoundsQuery();if(!bbox)return;
  if(volunteerFeedBusy){volunteerFeedAgain=true;return;}
  volunteerFeedBusy=true;
  try {
    let [pins,list]=await Promise.all([
      window.loadIncrementalFeed('/get_requests.php',{feed:'map',bbox},'volunteer-map:'+bbox),
      window.loadIncrementalFeed('/get_requests.php',{feed:'list',limit:window.volunteerListLimit},'volunteer-list')
    ]);
    if(!isVolunteerMode)return;
    // Small feeds stay resident so zooming does not swap viewport records in and out.
    if(Number(list.total)<=200){
      list=await window.loadIncrementalFeed('/get_requests.php',{feed:'list',limit:200},'volunteer-list:all');
      pins={rows:[]};if(!isVolunteerMode)return;
    }
    window.volunteerListRows=list.rows;window.volunteerListIds=new Set(list.rows.map(r=>String(r.id)));window.volunteerListMore=list.has_more;window.volunteerListTotal=list.total;
    const combined=new Map(list.rows.map(r=>[String(r.id),r]));for(const r of pins.rows)if(!combined.has(String(r.id)))combined.set(String(r.id),r);
    const selected=document.getElementById('mobile-volunteer-preview')?.dataset.requestId||window.selectedVolunteerRequestId;
    if(selected){const r=await fetch('/get_requests.php?feed=detail&id='+encodeURIComponent(selected),{credentials:'same-origin',cache:'no-store'});const d=await r.json();if(d.request&&selected===window.selectedVolunteerRequestId){window.volunteerDetailRows.clear();window.volunteerDetailRows.set(selected,d.request);combined.set(selected,d.request);}}

    volunteerRequests=[...combined.values()].sort((a,b)=>String(a.id).localeCompare(String(b.id)));window.lastVolunteerRequestsJson=JSON.stringify(volunteerRequests);
  }catch(err){console.warn('Failed to fetch requests',err);}
  finally {volunteerFeedBusy=false;if(volunteerFeedAgain){volunteerFeedAgain=false;scheduleVolunteerFeed();}}
}
function scheduleVolunteerFeed() {
  clearTimeout(volunteerFeedTimer);volunteerFeedTimer=setTimeout(async()=>{if(!isVolunteerMode||document.hidden)return;await fetchVolunteerRequests();renderVolunteerRequests();},250);
}
window.openVolunteerRequestDetail=async function(id) {
  if(!currentUser?.id){openAuthModal();return;}
  const serial=window.volunteerDetailSerial=(window.volunteerDetailSerial||0)+1;
  try {
    const response=await fetch('/get_requests.php?feed=detail&id='+encodeURIComponent(id),{credentials:'same-origin',cache:'no-store'});
    const data=await response.json();if(!response.ok||!data.request||serial!==window.volunteerDetailSerial)return;
    window.selectedVolunteerRequestId=String(id);window.volunteerDetailRows.set(String(id),data.request);
    const index=volunteerRequests.findIndex(r=>String(r.id)===String(id));if(index<0)volunteerRequests.push(data.request);else volunteerRequests[index]=data.request;
    renderVolunteerRequests();
    const marker=volunteerMarkersMap[id],popup=marker?.getPopup();if(popup){if(activePopup&&activePopup!==popup)activePopup.remove();activePopup=popup;popup.setLngLat(marker.getLngLat()).addTo(getMapboxInstance());}
  }catch(error){console.warn('Request details unavailable',error);if(typeof showToast==='function')showToast(currentLanguage==='ge'?'ინფორმაცია ვერ ჩაიტვირთა':'Could not load details','error');}
};
setInterval(scheduleVolunteerFeed,10000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleVolunteerFeed();});

// Render volunteer requests list & map markers
function volunteerMissionIcon(name) {
  const paths = {
    route: '<circle cx="6" cy="5" r="2"/><circle cx="18" cy="19" r="2"/><path d="M8 5h8a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h8"/>',
    location: '<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    message: '<path d="M4 4h16v13H9l-5 4V4Z"/><path d="M8 8h8m-8 4h6"/>',
    phone: '<path d="m5 3 4 1 1 5-3 2a15 15 0 0 0 6 6l2-3 5 1 1 4c-1 5-8 2-12-2S1 4 5 3Z"/>',
    language: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
    vehicle: '<path d="m5 10 2-6h10l2 6M3 10h18v8H3zM5 18v3m14-3v3"/><path d="M6 14h1m10 0h1"/>',
    animal: '<ellipse cx="6" cy="7" rx="2" ry="3"/><ellipse cx="18" cy="7" rx="2" ry="3"/><ellipse cx="3" cy="12" rx="2" ry="2.5"/><ellipse cx="21" cy="12" rx="2" ry="2.5"/><path d="M6 18c0-3 3-7 6-7s6 4 6 7-3 3-6 2-6 1-6-2Z"/>',
    priority: '<path d="M5 21V3m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>'
  };
  return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || paths.message) + '</svg>';
}

function renderVolunteerMissionNeeds(req) {
  const holder = document.createElement('div');
  holder.innerHTML = renderRequestNeeds(req);
  const keys = ['contact_method', 'communication_language', 'wheelchair_type', 'adapted_vehicle', 'assistance_animal', 'sign_language', 'time_flexibility', 'urgency'].filter(key => req[key]);
  holder.querySelectorAll('.companion-need-chip:not(.mission-tour-badge)').forEach((chip, index) => {
    if (chip.querySelector('.a11y-icon')) return;
    const key = keys[index];
    const icon = key === 'wheelchair_type' ? accessibilityIcon('wheelchair', 14)
      : key === 'sign_language' ? accessibilityIcon('sign_language', 14)
      : volunteerMissionIcon(({contact_method: req.contact_method === 'call' ? 'phone' : 'message', communication_language: 'language', adapted_vehicle: 'vehicle', assistance_animal: 'animal', time_flexibility: 'clock', urgency: 'priority'})[key]);
    chip.insertAdjacentHTML('afterbegin', icon);
  });
  const profile = document.createElement('div');
  profile.innerHTML = renderRequesterProfileNeeds(req);
  profile.querySelector('.companion-needs-card > strong')?.insertAdjacentHTML('afterbegin', volunteerMissionIcon('message'));
  return holder.innerHTML + profile.innerHTML;
}

function closeMobileVolunteerPreview() {
  window.selectedVolunteerRequestId=null;
  document.getElementById('mobile-volunteer-preview')?.remove();
}
document.addEventListener('click', event => {
  if (event.target.closest('.mobile-nav-item, .community-project-pin')) closeMobileVolunteerPreview();
});
window.addEventListener('resize', () => {
  if (window.innerWidth > 768) closeMobileVolunteerPreview();
}, { passive: true });

function missionCompanionLabel(req, names = req.companion_names || []) {
  const companions = names.map(name => String(name || '').trim()).filter(Boolean);
  if (currentLanguage !== 'ge') return companions.length ? 'With ' + companions.join(', ') : 'With a friend';
  if (companions.length === 1) {
    const name = companions[0];
    if (/^[ა-ჰ]+$/u.test(name)) return name + (/[აეიოუ]$/u.test(name) ? 'სთან ერთად' : 'თან ერთად');
  }
  if (!companions.length) return 'მეგობართან ერთად';
  return (companions.length > 1 ? 'მეგობრებთან ერთად · ' : 'მეგობართან ერთად · ') + companions.join(', ');
}
function volunteerRequestTitle(req){
  const stops=req.outing_plan?.stops||req.outing_stops||[];
  const count=Number(req.outing_stop_count)||stops.length;
  const isTour=req.is_tour||stops.some(stop=>stop.tourism_id);
  if(isTour||req.is_outing||req.outing_id){
    if(count===1){
      const stop=stops[0],place=stop?.place||(typeof places!=='undefined'&&Array.isArray(places)?places.find(p=>String(p.id)===String(stop?.place_id||req.place_id)):null);
      const title=(currentLanguage==='ge'?place?.titleGE:place?.titleEN)||place?.titleGE||place?.titleEN||stop?.title||
        String(req.place_title||'').replace(/^(ტური|Tour) · /u,'')||(currentLanguage==='ge'?'ობიექტი':'Destination');
      return isTour ? (currentLanguage==='ge'?'ტური · ':'Tour · ')+title : title;
    }
    if(isTour) return currentLanguage==='ge'?(count>1?'ტური '+count+' ობიექტზე':'ტური'):(count>1?'Tour at '+count+' places':'Tour');
    return currentLanguage==='ge'?(count>1?'თანხლება '+count+' ადგილზე':'თანხლების მოთხოვნა'):(count>1?'Assistance at '+count+' places':'Assistance request');
  }
  const localized = currentLanguage === 'en' ? req.place_title_en : req.place_title;
  return localized || req.place_title || (currentLanguage==='ge'?'ობიექტი':'Destination');
}
function showMobileVolunteerPreview(req) {
  return window.openMissionDetail?.(String(req.id),{source:'discovery',request:req});
}

function clearVisibleVolunteerPins() {
  (window.visibleVolunteerPins || []).forEach(marker => marker.remove());
  window.visibleVolunteerPins = [];
}

function updateVisibleVolunteerPins() {
  if (!isVolunteerMode) { clearVisibleVolunteerPins(); return; }
  const targetMap = getMapboxInstance();
  if (!targetMap || typeof targetMap.project !== 'function') return;
  const canvas = targetMap.getCanvas(), radius = 38;
  const shouldCluster = Number(window.volunteerListTotal ?? volunteerMarkers.length) > (Number.isFinite(Number(window.siteConfig?.managed_ui?.design?.cluster_threshold)) && window.siteConfig.managed_ui.design.cluster_threshold !== '' ? Number(window.siteConfig.managed_ui.design.cluster_threshold) : 200);
  if (!shouldCluster) {
    const next = new Set(volunteerMarkers);
    (window.visibleVolunteerPins || []).forEach(marker => { if (!next.has(marker)) marker.remove(); });
    volunteerMarkers.forEach(marker => { if (!marker.getElement().isConnected) marker.addTo(targetMap); });
    window.visibleVolunteerPins = [...volunteerMarkers];
    return;
  }
  const previousPins = new Set(window.visibleVolunteerPins || []);
  const previousGroups = new Map([...previousPins].filter(marker => marker._volunteerGroupKey).map(marker => [marker._volunteerGroupKey, marker]));
  window.visibleVolunteerPins = [];
  const showPin = marker => {
    if (!marker.getElement().isConnected) marker.addTo(targetMap);
    window.visibleVolunteerPins.push(marker);
    previousPins.delete(marker);
  };
  const markerIds = new Map(Object.entries(volunteerMarkersMap).map(([id, marker]) => [marker, id]));
  const cells = new Map(), groups = [];
  volunteerMarkers.forEach(marker => {
    const element = marker.getElement();
    const point = targetMap.project(marker.getLngLat());
    if (point.x < -40 || point.y < -40 || point.x > canvas.clientWidth + 40 || point.y > canvas.clientHeight + 40) return;
    if (!shouldCluster || element.querySelector('.my-mission') || marker.getPopup()?.isOpen()) {
      showPin(marker);
      return;
    }
    const cx = Math.floor(point.x / radius), cy = Math.floor(point.y / radius);
    let group;
    for (let x = cx - 1; x <= cx + 1 && !group; x++) for (let y = cy - 1; y <= cy + 1 && !group; y++) {
      group = (cells.get(x + ',' + y) || []).find(item => Math.hypot(item.point.x - point.x, item.point.y - point.y) < radius);
    }
    if (group) group.markers.push(marker);
    else {
      group = { point, markers: [marker] };
      groups.push(group);
      const key = cx + ',' + cy;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(group);
    }
  });
  groups.forEach(group => {
    if (group.markers.length === 1) {
      showPin(group.markers[0]);
      return;
    }
    const button = document.createElement('button');
    button.type = 'button';
    const pins = group.markers.map(marker => marker.getElement().querySelector('.request-marker'));
    const status = pins.some(pin => !pin.matches('.accepted,.offered,.completed')) ? ''
      : pins.some(pin => pin.classList.contains('offered')) ? 'offered'
      : pins.some(pin => pin.classList.contains('accepted')) ? 'accepted' : 'completed';
    const groupKey = JSON.stringify([currentLanguage, status, group.markers.map(marker => [markerIds.get(marker), marker.getLngLat()]).sort((a,b) => String(a[0]).localeCompare(String(b[0])))]);
    const previous = previousGroups.get(groupKey);
    if (previous) { showPin(previous); return; }
    button.className = 'volunteer-request-cluster ' + status;
    button.textContent = String(group.markers.length);
    button.setAttribute('aria-label', group.markers.length + (currentLanguage === 'ge' ? ' მოთხოვნა — მოახლოება' : ' requests — zoom in'));
    const bounds = new mapboxgl.LngLatBounds();
    let lng = 0, lat = 0;
    group.markers.forEach(marker => { const p = marker.getLngLat(); bounds.extend(p); lng += p.lng; lat += p.lat; });
    button.onclick = event => {
      event.stopPropagation();
      targetMap.fitBounds(bounds, { padding: 70, maxZoom: Math.min(20, targetMap.getZoom() + 3), duration: 400 });
    };
    const marker = new mapboxgl.Marker({ element: button }).setLngLat([lng / group.markers.length, lat / group.markers.length]);
    marker._volunteerGroupKey = groupKey;
    showPin(marker);
  });
  previousPins.forEach(marker => marker.remove());
}

function reconcileVolunteerList(container,html){
  const template=document.createElement('template');template.innerHTML=html;
  const existing=new Map([...container.querySelectorAll('[data-volunteer-request-id]')].map(card=>[card.dataset.volunteerRequestId,card]));
  const headings=[...container.querySelectorAll(':scope > .volunteer-section-header')];
  const keep=new Set();let cursor=container.firstChild;
  for(const desired of [...template.content.children]){
    const key=desired.dataset.volunteerRequestId,markup=desired.outerHTML;
    const old=key?existing.get(key):headings.find(item=>item.outerHTML===markup);
    const node=old&&(key?old._missionCardMarkup===markup:true)?old:desired;
    if(key)node._missionCardMarkup=markup;
    keep.add(node);
    if(node!==cursor){if(container.moveBefore&&node.isConnected)container.moveBefore(node,cursor);else container.insertBefore(node,cursor);}
    cursor=node.nextSibling;
  }
  for(const child of [...container.childNodes])if(!keep.has(child))child.remove();
}

function renderVolunteerRequests() {
  if(document.body.classList.contains('mission-detail-open'))return;
  if (isVolunteerMode) {
    const fingerprint = JSON.stringify([volunteerRequests, currentLanguage, typeof currentUser !== 'undefined' && currentUser ? [currentUser.id,currentUser.role] : null], (key,value) => key === 'user_last_active' || key === 'volunteer_last_active' ? undefined : value);
    if (window.volunteerRenderFingerprint === fingerprint) {
      return;
    }
    window.volunteerRenderFingerprint = fingerprint;
  } else window.volunteerRenderFingerprint = null;
  const previousPinOrder=volunteerMarkers;
  const previousMarkers=volunteerMarkersMap;
  const nextMarkerIds=new Set();
  const selectedRequestId = document.getElementById('mobile-volunteer-preview')?.dataset.requestId;
  if (selectedRequestId) {
    const selectedRequest = volunteerRequests.find(req => String(req.id) === selectedRequestId && req.status !== 'completed');
    if (isVolunteerMode && selectedRequest) showMobileVolunteerPreview(selectedRequest);
    else closeMobileVolunteerPreview();
  }
  // Clear old request markers
  volunteerMarkers = [];
  volunteerMarkersMap = {};
  
  if (!isVolunteerMode) {
    return;
  }
  
  const listContainer = document.getElementById('places-list');
  if (!listContainer) return;
  
  if (volunteerRequests.length === 0) {
    clearVisibleVolunteerPins();Object.values(previousMarkers).forEach(marker=>marker.remove());
    listContainer.innerHTML = `
      <div style="padding: 24px; text-align: center; color: var(--text-light); font-family: var(--font-firago);">
        ${currentLanguage === 'ge' 
          ? 'დახმარების აქტიური მოთხოვნები არ არის.' 
          : 'No active help requests found.'}
      </div>
    `;
    return;
  }

  const isUserAuthorized = typeof currentUser !== 'undefined' && currentUser && currentUser.role === 'volunteer';

  let myConfirmed = [];
  let myOffered = [];
  let myCompleted = [];
  let lookingForVolunteer = [];

  volunteerRequests.forEach(req => {
    if (isUserAuthorized) {
      const isAssignedToMe = req.volunteer_id != null && String(req.volunteer_id) === String(currentUser.id);
      if (req.status === 'accepted' && isAssignedToMe) {
        myConfirmed.push(req);
      } else if (req.status === 'offered' && isAssignedToMe) {
        myOffered.push(req);
      } else if (req.status === 'completed' && isAssignedToMe) {
        myCompleted.push(req);
      } else if (req.status === 'pending') {
        lookingForVolunteer.push(req);
      }
    } else {
      // Only unassigned requests belong in the public volunteer feed.
      if (req.status === 'pending') {
        lookingForVolunteer.push(req);
      }
    }
  });

  let html = '';

  const requestCoordOccurrences = {};

  function renderGroupCards(groupList, categoryNameGE, categoryNameEN, colorCode, defaultEmoji) {
    if (groupList.length === 0) return '';

    const categoryTitle = currentLanguage === 'ge' ? categoryNameGE : categoryNameEN;
    
    const cardCount=groupList.filter(req=>!window.volunteerListIds||window.volunteerListIds.has(String(req.id))).length;
    let groupHtml = `
      <div class="volunteer-section-header" style="margin-top: 20px; margin-bottom: 12px; font-family: var(--font-firago); font-weight: 800; font-size: 0.85rem; color: var(--heading); display: flex; align-items: center; gap: 8px; border-bottom: 2px solid var(--border); padding-bottom: 6px; box-sizing: border-box;">
        <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: ${colorCode}; box-shadow: 0 0 8px ${colorCode}80;"></span>
        <span style="letter-spacing: 0.2px;">${categoryTitle}</span>
        <span style="background: var(--border); color: var(--text-light); font-size: 0.72rem; padding: 2px 7px; border-radius: 10px; font-weight: 800; margin-left: auto; font-family: var(--font-firago);">${cardCount}</span>
      </div>
    `;

    if(!cardCount)groupHtml='';
    groupList.forEach(req => {
      // Determine lat & lng with fallback to place object
      let reqLat = parseFloat(req.lat);
      let reqLng = parseFloat(req.lng);
      if ((!reqLat || !reqLng) && typeof places !== 'undefined' && Array.isArray(places)) {
        const matchingPlace = places.find(p => String(p.id) === String(req.place_id));
        if (matchingPlace) {
          reqLat = parseFloat(matchingPlace.lat);
          reqLng = parseFloat(matchingPlace.lng);
          req.lat = reqLat;
          req.lng = reqLng;
          if (!req.place_title) {
            req.place_title = matchingPlace.titleGE || matchingPlace.titleEN || '';
          }
        }
      }
      if ((!reqLat || !reqLng) && req.start_lat && req.start_lng) {
        reqLat = parseFloat(req.start_lat);
        reqLng = parseFloat(req.start_lng);
        req.lat = reqLat;
        req.lng = reqLng;
      }

      // Slightly offset if multiple requests are at the exact same location
      let markerLat = reqLat;
      let markerLng = reqLng;
      if (reqLat && reqLng) {
        const coordKey = `${reqLat.toFixed(5)}_${reqLng.toFixed(5)}`;
        if (requestCoordOccurrences[coordKey] === undefined) {
          requestCoordOccurrences[coordKey] = 0;
        } else {
          requestCoordOccurrences[coordKey]++;
          const offsetIdx = requestCoordOccurrences[coordKey];
          const angle = (offsetIdx * 1.57); // 90 deg steps
          const delta = 0.00018; // ~15 meters
          markerLat = reqLat + Math.sin(angle) * delta;
          markerLng = reqLng + (Math.cos(angle) * delta) / Math.cos(markerLat * Math.PI / 180);
        }
      }

      // Small static pin with a shared guide icon.
      let markerClass = 'request-marker';
      if (req.status === 'accepted') {
        markerClass = 'request-marker accepted';
      } else if (req.status === 'offered') {
        markerClass = 'request-marker offered';
      } else if (req.status === 'completed') {
        markerClass = 'request-marker completed';
      }

      let el = document.createElement('div');
      el.className = 'request-pulse-container';
      const pin = document.createElement('div');
      pin.className = markerClass;
      const managedSize=Number(window.siteConfig?.managed_ui?.design?.volunteer_pin_size);
      if(managedSize>=24&&managedSize<=56){pin.style.setProperty('width',managedSize+'px','important');pin.style.setProperty('height',Math.round(managedSize*42/34)+'px','important');}
      pin.title = volunteerRequestTitle(req);
      pin.innerHTML = '<svg class="request-marker-shape" viewBox="0 0 24 30" aria-hidden="true"><ellipse cx="12" cy="28" rx="5.8" ry="1.3" fill="none" stroke="currentColor" stroke-width="1"/><path d="M12 0.8a10.2 10.2 0 0 0-10.2 10.2c0 5.7 5.4 10.6 9.5 15.7a.9.9 0 0 0 1.4 0C16.8 21.6 22.2 16.7 22.2 11A10.2 10.2 0 0 0 12 .8Z" fill="currentColor"/><circle cx="12" cy="11" r="7.5" fill="#fff"/><path d="M12 15.7 7.6 11.5C4.4 8.4 8.5 4.9 12 8c3.5-3.1 7.6.4 4.4 3.5Z" fill="currentColor"/></svg>';
      const isTourPin=!!(req.is_tour||req.outing_plan?.details?.tourism||(req.outing_stops||[]).some(stop=>stop.tourism_id));
      if(isTourPin){
        pin.classList.add('tour-mission');
        pin.title+=(currentLanguage==='ge'?' · ტურისტული ტურის მეგზური':' · Tourist tour companion');
        pin.insertAdjacentHTML('beforeend','<span class="request-marker-outing-badge request-marker-tour-badge" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/></svg></span>');
      }else if(req.is_outing||req.outing_id){pin.classList.add('outing-mission');pin.title+=(currentLanguage==='ge'?' · ერთად გასვლის მეგზური':' · Outing companion');pin.insertAdjacentHTML('beforeend','<span class="request-marker-outing-badge" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><circle cx="8" cy="7" r="3"/><circle cx="17" cy="8" r="2.5"/><path d="M2 20v-3a6 6 0 0 1 12 0v3Zm13-8a5 5 0 0 1 7 5v3h-6v-3a8 8 0 0 0-1-5Z"/></svg></span>');}
      if(req.with_friends)pin.title+=' · '+missionCompanionLabel(req);
      el.appendChild(pin);
      el.setAttribute('aria-label',pin.title);

      // Ensure active/confirmed missions have highest click priority in the DOM stacking order
      const isMyMission = (typeof currentUser !== 'undefined' && currentUser?.id && (String(req.volunteer_id) === String(currentUser.id) || String(req.requester_id) === String(currentUser.id)));
      const isMyOfferedMission = (req.status === 'offered' && typeof currentUser !== 'undefined' && currentUser && String(req.volunteer_id) === String(currentUser.id));

      if (isMyMission) {
        const pin = el.querySelector('.request-marker');
        pin.classList.add('my-mission');
        pin.title += ' — ' + (currentLanguage === 'ge' ? 'ჩემი მისია' : 'My mission');
        el.setAttribute('aria-label', pin.title);
        pin.insertAdjacentHTML('beforeend', '<span class="request-marker-owner-badge" aria-hidden="true"><svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor"><circle cx="8" cy="5" r="2.5"/><path d="M3 14v-1a5 5 0 0 1 10 0v1Z"/></svg></span>');
        el.style.zIndex = '1000';
      } else if (isMyOfferedMission) {
        el.style.zIndex = '800';
      } else if (req.status === 'accepted') {
        el.style.zIndex = '600';
      } else if (req.status === 'offered') {
        el.style.zIndex = '400';
      } else if (req.status === 'completed') {
        el.style.zIndex = '100';
      } else {
        el.style.zIndex = '300';
      }

      // Privacy check: only logged in users can view details, open popups, or click markers
      const isUserAuthorized = (typeof currentUser !== 'undefined' && currentUser && currentUser.id);
      const isCompleted = req.status === 'completed';

      if (!isUserAuthorized) {
        el.style.cursor = 'default';
        el.style.pointerEvents = 'none'; // Unclickable on map for unauthorized users
        el.title = currentLanguage === 'ge' ? 'მოთხოვნა (დეტალებისთვის გაიარეთ ავტორიზაცია)' : 'Request (Log in to view details)';
      } else {
        el.style.cursor = isCompleted ? 'default' : 'pointer';
        el.style.pointerEvents = 'auto';
      }

      const targetMapInstance = getMapboxInstance();

      let marker = null;
      if (markerLat && markerLng && targetMapInstance) {
        const signature=JSON.stringify([markerLng,markerLat,el.outerHTML]);
        const existing=previousMarkers[req.id];
        if(existing?._missionPinSignature===signature){marker=existing;el=marker.getElement();}
        else {existing?.remove();marker = new mapboxgl.Marker({ element: el, anchor: 'bottom' }).setLngLat([markerLng, markerLat]);marker._missionPinSignature=signature;}
        nextMarkerIds.add(String(req.id));
        volunteerMarkersMap[req.id] = marker;
        if (marker) volunteerMarkers.push(marker);
      }

      const typeLabel = req.assistance_type === 'wheelchair' 
        ? (currentLanguage === 'ge' ? 'ეტლის ტარება' : 'Wheelchair')
        : (req.assistance_type === 'vision' || req.assistance_type === 'sight')
          ? (currentLanguage === 'ge' ? '<img src="/assets/fci/search.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> ორიენტაცია' : '<img src="/assets/fci/search.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Vision')
          : req.assistance_type === 'physical'
            ? (currentLanguage === 'ge' ? 'ფიზიკური დახმარება' : 'Physical assistance')
          : (currentLanguage === 'ge' ? '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> კომპანიონი' : '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Companion');

      const displayTitle = (req.is_outing||req.outing_id)?volunteerRequestTitle(req):(req.place_title && req.place_title !== 'null' && req.place_title !== 'undefined')
        ? req.place_title
        : (typeof places !== 'undefined' && Array.isArray(places) && places.find(p => String(p.id) === String(req.place_id))?.titleGE) || (currentLanguage === 'ge' ? 'ობიექტი' : 'Destination');

      if(marker){
        marker.getPopup=()=>null;
        el.style.cursor='pointer';el.style.pointerEvents='auto';
        el.setAttribute('role','button');el.tabIndex=0;el.title=pin.title;
        if(!el._missionClickBound){el._missionClickBound=true;el.addEventListener('click',event=>{event.stopPropagation();focusRequest(req.id);});
        el.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();focusRequest(req.id);}});}
      }

      if(window.volunteerListIds&&!window.volunteerListIds.has(String(req.id)))return;
      // Privacy-protected card fields
      const requesterDisplayName = isUserAuthorized 
        ? req.user_name 
        : (currentLanguage === 'ge' ? 'შშმ პირი' : 'Requester');
      
      const requesterAvatar = isUserAuthorized
        ? ((currentUser && (currentUser.id === req.requester_id || currentUser.username === req.requester_id || currentUser.full_name === req.user_name) && currentUser.avatar) ? currentUser.avatar : (req.user_avatar || '/hub_logo.png'))
        : '/hub_logo.png';

      const requesterClickAction = isUserAuthorized
        ? `onclick="event.stopPropagation(); openPublicProfile('${req.requester_id || req.user_name}')"`
        : '';

      const cardDateTime = isUserAuthorized
        ? formatMissionDateTime(String(req.date_time || '').slice(0, 10) + ' ' + (req.start_time || String(req.date_time || '').match(/\d{2}:\d{2}/)?.[0] || ''), currentLanguage)
        : formatVolunteerCardDate(req.date_time, false, currentLanguage === 'ge');
      const isTourCard=!!(req.is_tour||(req.outing_stops||[]).some(stop=>stop.tourism_id));
      const extraNeeds = isUserAuthorized ? renderVolunteerMissionNeeds(req) : "";
      // Core facts stay visible; only supporting details can be expanded.
      groupHtml += `
        <div data-volunteer-request-id="${req.id}" class="volunteer-request-card volunteer-mission-card${isTourCard?' volunteer-tour-card':''}" onclick="focusRequest('${req.id}')" style="border-left: 5px solid ${colorCode}; border-radius: 16px; border-top: 1px solid var(--border); border-right: 1px solid var(--border); border-bottom: 1px solid var(--border);">
          <div class="volunteer-mission-overview">
          <div class="volunteer-mission-summary">
            <h4 class="volunteer-mission-title">${volunteerMissionIcon((Number(req.outing_stop_count)||(req.outing_plan?.stops||req.outing_stops||[]).length)>1?'route':'location')}<span>${displayTitle}</span></h4>
            ${req.with_friends?'<span class="mission-group-badge">'+missionCompanionLabel(req).replace(/[&<>]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[char])+'</span>':''}
          </div>
          <div class="volunteer-mission-body">
          <div class="volunteer-mission-details">
            <div class="volunteer-mission-detail"><span class="volunteer-mission-detail-icon">${accessibilityIcon(req.assistance_type === 'guide' ? 'vision' : req.assistance_type, 18) || accessibilityIcon('other', 18)}</span><small>${currentLanguage === 'ge' ? 'სპეციალური საჭიროება' : 'Assistance need'}</small><span>${typeLabel.replace(/<img[^>]*>/g, '')}</span></div>
            <div class="volunteer-mission-detail"><span class="volunteer-mission-detail-icon">${volunteerMissionIcon('location')}</span><small>${currentLanguage === 'ge' ? 'შეხვედრის ადგილი' : 'Meeting point'}</small><span>${isUserAuthorized ? req.meeting_point : formatVolunteerCardLocation(req.meeting_point, false, currentLanguage === 'ge')}</span></div>
            <div class="volunteer-mission-detail"><span class="volunteer-mission-detail-icon">${volunteerMissionIcon('calendar')}</span><small>${currentLanguage === 'ge' ? 'თარიღი და დრო' : 'Date and time'}</small><span>${cardDateTime}</span></div>

          </div>
          ${(req.comment || extraNeeds || (isUserAuthorized && req.hours_calculated)) ? `<details class="volunteer-mission-additional" onclick="event.stopPropagation()"><summary>${currentLanguage === 'ge' ? 'დამატებითი დეტალები' : 'Additional details'}</summary><div class="volunteer-mission-additional-content">` : ''}
            ${(isUserAuthorized && req.hours_calculated) ? `<div class="volunteer-mission-detail"><span class="volunteer-mission-detail-icon">${volunteerMissionIcon('clock')}</span><small>${currentLanguage === 'ge' ? 'ხანგრძლივობა' : 'Duration'}</small><span>${Math.round(Number(req.hours_calculated)*60)} ${currentLanguage === 'ge' ? 'წთ' : 'min'}</span></div>` : ''}
          ${req.comment ? `
          <div style="margin-top: 6px; margin-bottom: 10px; background: rgba(218,80,11, 0.08); border-left: 3px solid var(--palette-line,#e7e7e4); padding: 8px 10px; border-radius: 8px; font-size: 0.78rem; line-height: 1.4; color: var(--heading); font-family: var(--font-firago);">
            <strong style="color: var(--primary); display: flex; align-items: center; gap: 4px; font-size: 0.73rem; margin-bottom: 3px;">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">edit_note</span> ${currentLanguage === 'ge' ? 'შშმ პირის დამატებითი შენიშვნა:' : 'Requester Note / Special Instructions:'}
            </strong>
            <span style="color: var(--text); font-weight: 500;">
              ${isUserAuthorized ? req.comment : `<em style="color: #737373;">🔒 ${currentLanguage === 'ge' ? 'დეტალების სანახავად გაიარეთ ავტორიზაცია' : 'Log in to view details'}</em>`}
            </span>
          </div>
          ` : ''}
          
          <div class="volunteer-mission-extra">${extraNeeds}</div>
          ${(req.comment || extraNeeds || (isUserAuthorized && req.hours_calculated)) ? '</div></details>' : ''}
          </div></div>
          <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed var(--border); padding-top: 10px;">
            <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;">
              <img src="${requesterAvatar}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover; border: none; cursor: ${isUserAuthorized ? 'pointer' : 'default'}; flex-shrink: 0; background: white;" ${requesterClickAction} onerror="this.onerror=null; this.src='/hub_logo.png';" />
              <div style="display: flex; flex-direction: column; min-width: 0;">
                <span style="font-size: 0.68rem; color: var(--text-light); font-weight: 600;">${currentLanguage === 'ge' ? 'მთხოვნელი:' : 'Requester:'}</span>
                <span class="volunteer-mission-requester-name" style="font-size: 0.82rem; font-weight: 800; color: var(--heading); cursor: ${isUserAuthorized ? 'pointer' : 'default'}; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;" ${requesterClickAction}>${requesterDisplayName}</span>
              </div>
            </div>
            
            ${req.status === 'accepted'
              ? `<span style="color: #22c55e; font-weight: 700; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">check_circle</span> ${currentLanguage === 'ge' ? 'დადასტურებულია' : 'Confirmed'}</span>`
              : req.status === 'offered'
                ? `<span style="color: #eab308; font-weight: 700; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">schedule</span> ${currentLanguage === 'ge' ? 'ელოდება დასტურს' : 'Waiting for confirmation'}</span>`
                : req.status === 'completed'
                  ? `<span style="color: #6b7280; font-weight: 700; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">task_alt</span> ${currentLanguage === 'ge' ? 'დასრულებულია' : 'Completed'}</span>`
                  : `<button type="button" class="volunteer-mission-help" ${!currentUser?.id ? `aria-expanded="false" aria-controls="volunteer-mission-sign-in-${req.id}"` : ''} onclick="event.stopPropagation(); focusRequest('${req.id}')" style="padding: 6px 12px; border-radius: 8px; border: none; background: #22c55e; color: white; font-weight: 700; cursor: pointer; font-size: 0.75rem; display: inline-flex; align-items: center; gap: 4px;">
                      <span class="material-symbols-rounded" aria-hidden="true">info</span> ${currentLanguage === 'ge' ? 'დეტალები' : 'Details'}
                     </button>`
            }
          </div>
          ${!currentUser?.id ? `<div class="volunteer-mission-sign-in" id="volunteer-mission-sign-in-${req.id}" hidden>
            <span id="volunteer-mission-sign-in-message-${req.id}">${currentLanguage === 'ge' ? 'მისიის დეტალების სანახავად გაიარეთ ავტორიზაცია.' : 'Sign in to view mission details.'}</span>
            <button type="button" class="imv-btn imv-btn-primary" aria-describedby="volunteer-mission-sign-in-message-${req.id}" onclick="event.stopPropagation(); openAuthModal();">${currentLanguage === 'ge' ? 'შესვლა' : 'Sign in'}</button>
          </div>` : ''}
        </div>
      `;
    });

    return groupHtml;
  }

  // Render all grouped sections
  html += renderGroupCards(lookingForVolunteer, 'ეძებენ მოხალისეს', 'Looking for Volunteer', '#ef4444', '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" />');
  html += renderGroupCards(myOffered, 'ჩემი შეთავაზებები ელოდება დასტურს', 'Sent Offers (Waiting for confirmation)', '#eab308', '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" />');
  html += renderGroupCards(myConfirmed, 'ჩემი დადასტურებული მისიები', 'My Missions (Confirmed)', '#22c55e', '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" />');
  html += renderGroupCards(myCompleted, 'ჩემი შესრულებული მისიები', 'My Completed Missions', '#a2a2a2', '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" />');

  // Check if we rendered any content at all
  if (html.trim() === '') {
    listContainer.innerHTML = `
      <div style="padding: 24px; text-align: center; color: var(--text-light); font-family: var(--font-firago);">
        ${currentLanguage === 'ge' 
          ? 'დახმარების აქტიური მოთხოვნები არ არის.' 
          : 'No active help requests found.'}
      </div>
    `;
  } else {
    if(window.volunteerListHtml!==html||!listContainer.querySelector('.volunteer-mission-card')){reconcileVolunteerList(listContainer,html);window.volunteerListHtml=html;}
  }
  window.attachFeedMore(listContainer,!!window.volunteerListMore,async()=>{if(!isVolunteerMode)return;window.volunteerListLimit+=30;await fetchVolunteerRequests();renderVolunteerRequests();});
  for(const [id,marker]of Object.entries(previousMarkers))if(!nextMarkerIds.has(String(id)))marker.remove();
  const pinMap = getMapboxInstance();
  if (pinMap && window.volunteerPinMap !== pinMap) {
    if (window.volunteerPinMap) {
      window.volunteerPinMap.off('moveend', updateVisibleVolunteerPins);
      window.volunteerPinMap.off('moveend', scheduleVolunteerFeed);
      window.volunteerPinMap.off('resize', updateVisibleVolunteerPins);
    }
    pinMap.on('moveend', updateVisibleVolunteerPins);
    pinMap.on('moveend', scheduleVolunteerFeed);
    pinMap.on('resize', updateVisibleVolunteerPins);
    window.volunteerPinMap = pinMap;
  }
  if(previousPinOrder.length!==volunteerMarkers.length||volunteerMarkers.some((marker,index)=>marker!==previousPinOrder[index]))updateVisibleVolunteerPins();
}

function focusRequest(reqId) {
  const req = volunteerRequests.find(r => String(r.id) === String(reqId));
  if (!req) return;

  if (!currentUser?.id) {
    const prompt = document.getElementById('volunteer-mission-sign-in-' + req.id);
    if (!prompt) {
      openAuthModal();
      return;
    }
    if (!prompt.parentElement.getClientRects().length) {
      switchDrawerView('places');
      togglePlacesDrawer(true);
      if (window.innerWidth <= 768) toggleMobileView(false);
    }
    prompt.hidden = false;
    prompt.parentElement.querySelector('.volunteer-mission-help')?.setAttribute('aria-expanded', 'true');
    prompt.querySelector('button').focus();
    return;
  }

  if (window.innerWidth <= 768 && typeof toggleMobileView !== 'undefined') {
    toggleMobileView(true); // force show map
  }

  const targetMap = getMapboxInstance();
  const marker = volunteerMarkersMap[reqId];

  let targetLng = 0;
  let targetLat = 0;

  // 1. Try exact coordinates from the map marker
  if (marker && typeof marker.getLngLat === 'function') {
    const lngLat = marker.getLngLat();
    if (lngLat && lngLat.lng && lngLat.lat) {
      targetLng = lngLat.lng;
      targetLat = lngLat.lat;
    }
  }

  // 2. Fallback to request destination coordinates
  if (!targetLng || !targetLat) {
    if (req.lng && req.lat) {
      targetLng = parseFloat(req.lng);
      targetLat = parseFloat(req.lat);
    }
  }

  // 3. Fallback to matched place from places directory
  if ((!targetLng || !targetLat) && typeof places !== 'undefined' && Array.isArray(places)) {
    const matchingPlace = places.find(p => String(p.id) === String(req.place_id));
    if (matchingPlace) {
      targetLng = parseFloat(matchingPlace.lng);
      targetLat = parseFloat(matchingPlace.lat);
    }
  }

  // 4. Fallback to meeting point start coordinates
  if (!targetLng || !targetLat) {
    if (req.start_lng && req.start_lat) {
      targetLng = parseFloat(req.start_lng);
      targetLat = parseFloat(req.start_lat);
    }
  }

  if (targetMap && targetLng && targetLat && !isNaN(targetLng) && !isNaN(targetLat) && targetLng !== 0 && targetLat !== 0) {
    targetMap.flyTo({
      center: [targetLng, targetLat],
      zoom: 16,
      essential: true
    });


  }

  window.openMissionDetail?.(String(req.id),{source:'discovery',request:req});
}

// Open help offers in the same shared drawer as the mission list.
function openAcceptRequestModal(requestId) {
  if (!currentUser) {
    openAuthModal();
    showModalError('auth-modal', currentLanguage === 'ge' ? 'დახმარების შესათავაზებლად გაიარე ავტორიზაცია.' : 'Log in to offer help.');
    return;
  }
  const panel = document.getElementById('drawer-view-volunteer-offer');
  const column = document.querySelector('.desktop-left-column');
  if (!panel || !column) return;
  if (panel.parentElement !== column) column.append(panel);
  const en = currentLanguage === 'en';
  panel.dataset.mobileWindowTitle = en ? 'Offer help' : 'დახმარების შეთავაზება';
  panel.classList.toggle('mobile-dock-window-open', window.innerWidth <= 768);
  const form = document.getElementById('volunteer-accept-form');
  form.reset();
  form.hidden = false;
  form.querySelectorAll('input, button').forEach(el => el.disabled = false);
  clearModalError('volunteer-accept-modal');
  document.getElementById('volunteer-offer-intro').hidden = false;
  document.getElementById('volunteer-offer-success').hidden = true;
  updateAcceptRequestModalLanguage(currentLanguage);
  document.getElementById('accept-req-id').value = requestId;
  document.getElementById('vol-name').value = currentUser.full_name || '';
  document.getElementById('vol-phone').value = currentUser.phone || '';
  const req = volunteerRequests.find(r => String(r.id) === String(requestId));
  document.getElementById('volunteer-offer-place').textContent = req ? volunteerRequestTitle(req) : (en ? 'Help offer' : 'დახმარების შეთავაზება');
  const tips = en ? [
    'Ask what kind of help the person wants and how they prefer to receive it.',
    'Agree on the meeting point, time and route together.',
    'Respect their decisions, personal space and privacy.'
  ] : [
    'ჰკითხე ადამიანს, რაში სჭირდება დახმარება და როგორ ურჩევნია თანხლება.',
    'ერთად შეთანხმდით შეხვედრის ადგილზე, დროსა და მარშრუტზე.',
    'პატივი ეცი მის არჩევანს, პირად სივრცესა და კონფიდენციალურობას.'
  ];
  const rules = en ? [
    'Ask for permission before providing physical assistance or touching a mobility aid. Do not assume what support is needed.',
    'Speak directly to the person, listen and follow their preferred way of communicating.',
    'Check the route together. If a barrier appears, stop and agree on a safe alternative. Avoid actions beyond your skills.',
    'Do not share contact details, photos or health information without permission.',
    'Wait for the requester to confirm your offer. Then agree on the details through the site chat; tell them promptly if your plans change.'
  ] : [
    'ფიზიკურ დახმარებამდე ან დამხმარე საშუალებაზე შეხებამდე აიღე თანხმობა. წინასწარ ნუ ივარაუდებ, რა დახმარებაა საჭირო.',
    'ესაუბრე უშუალოდ ადამიანს, მოუსმინე და გაითვალისწინე მისთვის მოსახერხებელი კომუნიკაციის ფორმა.',
    'ერთად გადაამოწმეთ გზა. დაბრკოლებისას შეჩერდით და შეთანხმდით უსაფრთხო ალტერნატივაზე. ნუ შეასრულებ მოქმედებას, რომლისთვისაც მომზადებული არ ხარ.',
    'ნებართვის გარეშე არ გააზიარო საკონტაქტო ინფორმაცია, ფოტოები ან ჯანმრთელობასთან დაკავშირებული მონაცემები.',
    'დაელოდე დახმარების მომთხოვნელის დასტურს. შემდეგ დეტალები საიტის ჩატში შეათანხმე; გეგმის ცვლილება დროულად აცნობე.'
  ];
  document.getElementById('volunteer-rules-container').innerHTML = `<div class="volunteer-offer-tips"><strong>${en ? 'Before you offer help' : 'ზოგადი რეკომენდაციები'}</strong><ul>${tips.map(t=>`<li>${t}</li>`).join('')}</ul></div><details id="volunteer-offer-rules"><summary>${en ? 'Assistance guidelines' : 'დახმარების წესები'}</summary><ol>${rules.map(t=>`<li>${t}</li>`).join('')}</ol></details>`;
  document.getElementById('btn-vol-submit').disabled = true;
  if (typeof activePopup !== 'undefined' && activePopup) { activePopup.remove(); activePopup = null; }
  window.closeMobileVolunteerPreview?.();
  switchDrawerView('volunteer-offer', {requestId});
  if (currentUser.role !== 'volunteer' || (req && req.status !== 'pending')) {
    showModalError('volunteer-accept-modal', currentUser.role !== 'volunteer'
      ? (en ? 'Only volunteers can offer help.' : 'დახმარების შეთავაზება მხოლოდ მოხალისეს შეუძლია.')
      : (en ? 'This request is no longer available.' : 'ეს მოთხოვნა აღარ არის თავისუფალი.'));
    form.querySelectorAll('input, button').forEach(el => el.disabled = true);
  }
  document.getElementById('volunteer-offer-place').focus({preventScroll:true});
  panel.querySelector('.volunteer-offer-scroll').scrollTop = 0;
}

function closeAcceptRequestModal() {
  const returnId=window.missionDetailOfferReturn,wasForm=document.getElementById('volunteer-offer-success')?.hidden!==false;window.missionDetailOfferReturn='';
  clearModalError('volunteer-accept-modal');
  switchDrawerView('places', {source:'volunteer-offer'});
  if(returnId&&wasForm)window.openMissionDetail?.(returnId,{source:'discovery'});
}

function openVolunteerOfferProfile() {
  window.missionDetailOfferReturn='';
  window.cabinetMissionsSubFilter = 'offered';
  switchDrawerView('cabinet', {source:'volunteer-offer'});
}

async function submitAcceptRequest(event) {
  event.preventDefault();
  const form = document.getElementById('volunteer-accept-form');
  const submitBtn = document.getElementById('btn-vol-submit');
  if (form.dataset.submitting === '1' || !document.getElementById('vol-agree-rules').checked || !form.reportValidity()) return;
  clearModalError('volunteer-accept-modal');
  form.dataset.submitting = '1';
  submitBtn.disabled = true;
  const en = currentLanguage === 'en';
  submitBtn.textContent = en ? 'Sending…' : 'იგზავნება…';
  const payload = {
    request_id: document.getElementById('accept-req-id').value,
    volunteer_name: document.getElementById('vol-name').value.trim(),
    volunteer_phone: document.getElementById('vol-phone').value.trim()
  };
  try {
    const res = await fetch('/accept_request.php', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)});
    const data = await res.json();
    // A response from an earlier form must not replace a newly opened offer.
    if (document.getElementById('accept-req-id').value !== payload.request_id) return;
    if (data.code === 'training_required') {
      if (document.getElementById('drawer-view-volunteer-offer').classList.contains('active')) window.openVolunteerTraining?.();
      return;
    }
    if (!res.ok || !data.success) throw new Error(data.error || (en ? 'Could not send your offer. Please try again.' : 'შეთავაზება ვერ გაიგზავნა. სცადე ხელახლა.'));
    form.hidden = true;
    document.getElementById('volunteer-offer-intro').hidden = true;
    const success = document.getElementById('volunteer-offer-success');
    success.innerHTML = `<span class="volunteer-offer-success-icon" aria-hidden="true">✓</span><h3>${en ? 'Your offer has been sent' : 'შეთავაზება გაიგზავნა'}</h3><span class="volunteer-offer-pending">${en ? 'Waiting for confirmation' : 'ელოდება დასტურს'}</span><p>${en ? 'The person requesting help has been notified. The mission will be confirmed only after they accept your offer.' : 'დახმარების მომთხოვნელს შეტყობინება გაეგზავნა. მისია დადასტურებული გახდება მხოლოდ მას შემდეგ, რაც ის შენს შეთავაზებას მიიღებს.'}</p><p>${en ? 'Track the response in your profile under My offers.' : 'პასუხს პროფილში, „შეთავაზებების“ განყოფილებაში ნახავ.'}</p><div class="volunteer-offer-success-actions"><button type="button" class="volunteer-offer-primary" onclick="openVolunteerOfferProfile()">${en ? 'View my offers' : 'ჩემი შეთავაზებების ნახვა'}</button><button type="button" class="volunteer-offer-secondary" onclick="closeAcceptRequestModal()">${en ? 'Browse other missions' : 'სხვა მისიების ნახვა'}</button></div>`;
    success.hidden = false;
    if (document.getElementById('drawer-view-volunteer-offer').classList.contains('active')) success.focus({preventScroll:true});
    // Refresh the feed without replacing the success screen or reopening a map popup.
    fetchVolunteerRequests().then(()=>renderVolunteerRequests()).catch(()=>{});
  } catch (err) {
    if (document.getElementById('accept-req-id').value === payload.request_id) showModalError('volunteer-accept-modal', err.message || (en ? 'Could not send your offer.' : 'შეთავაზება ვერ გაიგზავნა.'));
  } finally {
    delete form.dataset.submitting;
    submitBtn.disabled = !document.getElementById('vol-agree-rules').checked;
    submitBtn.textContent = currentLanguage === 'en' ? 'Send offer' : 'შეთავაზების გაგზავნა';
  }
}
