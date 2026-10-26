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
      window.loadIncrementalFeed('/get_requests.php',{feed:'map',bbox},'volunteer-map:'+bbox).then(pins=>{
        if (isVolunteerMode) {
          const visible = new Map((window.volunteerListRows || []).map(row=>[String(row.id),row]));
          for (const row of pins.rows) if (!visible.has(String(row.id))) visible.set(String(row.id),row);
          volunteerRequests = [...visible.values()].sort((a,b)=>String(a.id).localeCompare(String(b.id)));
          renderVolunteerRequests();
        }
        return pins;
      }),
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

function volunteerRequestTitle(req){
  if(req.is_tour||(req.outing_stops||[]).some(stop=>stop.tourism_id)){
    const count=Number(req.outing_stop_count)||(req.outing_stops||[]).length;
    return (currentLanguage==='ge'?'ტური':'Tour')+(count>0?' · '+count+' '+(currentLanguage==='ge'?'ადგილი':(count===1?'place':'places')):'');
  }
  if(req.is_outing||req.outing_id){const count=Number(req.outing_stop_count)||0;return currentLanguage==='ge'?(count>0?'თანხლება '+count+' ადგილზე':'თანხლების მოთხოვნა'):(count>0?'Assistance at '+count+' '+(count===1?'place':'places'):'Assistance request');}
  return req.place_title || (currentLanguage==='ge'?'ობიექტი':'Destination');
}
function showMobileVolunteerPreview(req) {
  const previousCard = document.getElementById('mobile-volunteer-preview');
  const sameRequest = previousCard?.dataset.requestId === String(req.id);
  const detailsOpen = sameRequest && previousCard.querySelector('details')?.open;
  const previousScroll = sameRequest ? (previousCard.querySelector('.mobile-volunteer-preview-scroll')?.scrollTop || 0) : 0;
  closeMobileVolunteerPreview();
  window.selectedVolunteerRequestId=String(req.id);
  document.getElementById('mobile-place-preview')?.remove();
  document.querySelector('.community-project-mobile-preview')?.remove();
  const ge = currentLanguage === 'ge';
  const escape = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const type = ({wheelchair:ge?'ეტლით თანხლება':'Wheelchair assistance',sight:ge?'მხედველობის ასისტენცია':'Vision assistance',vision:ge?'მხედველობის ასისტენცია':'Vision assistance',physical:ge?'ფიზიკური დახმარება':'Physical assistance',social:ge?'კომუნიკაცია და სოციალიზაცია':'Communication and company'})[req.assistance_type] || (ge?'თანხლება':'Assistance');
  const iconKey = ({wheelchair:'wheelchair',sight:'blind',vision:'blind',physical:'physical',social:'other'})[req.assistance_type] || 'other';
  const time = typeof formatMissionDateTime === 'function' ? formatMissionDateTime(String(req.date_time || '').slice(0,10)+' '+(req.start_time || String(req.date_time || '').match(/\d{2}:\d{2}/)?.[0] || ''), currentLanguage) : req.date_time;
  const ownMission = req.status === 'accepted' && [req.requester_id,req.volunteer_id].map(String).includes(String(currentUser.id));
  const canOpenProfile = req.requester_profile_public === true && !!req.requester_id;
  const profileLabel = escape(ge?'მომხმარებლის პროფილის ნახვა':'View requester profile');
  const avatar = `<img src="${escape(req.user_avatar || '/images/default-avatar.svg')}" alt="">`;
  const requesterPhoto = canOpenProfile
    ? `<button type="button" class="mobile-volunteer-preview-avatar mobile-volunteer-preview-profile-action" data-request-profile aria-label="${profileLabel}">${avatar}</button>`
    : `<span class="mobile-volunteer-preview-avatar">${avatar}</span>`;
  const requesterName = canOpenProfile
    ? `<button type="button" class="mobile-volunteer-preview-name mobile-volunteer-preview-profile-action" data-request-profile>${escape(req.user_name)}</button>`
    : `<span>${escape(req.user_name)}</span>`;
  const phone = number => `<a href="tel:${escape(String(number).replace(/[^+\d]/g,''))}">${escape(number)}</a>`;
  const detailRow = (label, value) => `<div class="mobile-volunteer-preview-detail"><small>${label}</small><div>${value}</div></div>`;
  const extraInfo = detailRow(ge?'შეხვედრის ადგილი':'Meeting point',escape(req.meeting_point || (ge?'არ არის მითითებული':'Not specified')))
    + (req.end_time ? detailRow(ge?'დასრულების დრო':'End time',escape(req.end_time)+(ge?' სთ.':'')) : '')
    + (req.user_phone ? detailRow(ge?'მომხმარებლის ტელეფონი':'Requester phone',phone(req.user_phone)) : '')
    + (req.volunteer_name ? detailRow(ge?'მოხალისე':'Volunteer',escape(req.volunteer_name)+(req.volunteer_phone?`<br>${phone(req.volunteer_phone)}`:'')) : '')
    + (req.comment ? detailRow(ge?'შეტყობინება მეგზურს':'Message to the guide',escape(req.comment).replace(/\n/g,'<br>')) : '')
    + renderVolunteerMissionNeeds(req);
  const card = document.createElement('article');
  card.id = 'mobile-volunteer-preview';
  card.className = 'mobile-volunteer-preview';
  card.dataset.requestId = req.id;
  card.setAttribute('aria-label',ge?'მეგზურის მოთხოვნა':'Guide request');
  card.innerHTML = `<button type="button" class="mobile-place-preview-close" data-request-close aria-label="${ge?'დახურვა':'Close'}">×</button>
    <div class="mobile-volunteer-preview-scroll">
    <div class="mobile-volunteer-preview-heading">${requesterPhoto}<div><h3>${escape(volunteerRequestTitle(req))}</h3>${requesterName}</div></div>
    <div class="mobile-volunteer-preview-info"><span>${accessibilityIcon(iconKey,18)}${escape(type)}</span><span>${volunteerMissionIcon('calendar')}${escape(time)}${req.hours_calculated?` · ${Math.round(Number(req.hours_calculated)*60)} ${ge?'წთ':'min'}`:''}</span><span class="mobile-volunteer-preview-origin">${volunteerMissionIcon('location')}<span>${ge?'საიდან:':'From:'} ${escape(req.meeting_point || (ge?'არ არის მითითებული':'Not specified'))}</span></span></div>
    <details class="mobile-volunteer-preview-extra"><summary>${ge?'დამატებითი ინფორმაცია':'Additional information'}</summary><div class="mobile-volunteer-preview-extra-content">${extraInfo}</div></details>
    <div class="mobile-volunteer-preview-footer">${req.status==='pending'?`<button type="button" data-request-help>${ge?'დავეხმარები':'I will help'}</button>`:`<span class="mobile-volunteer-preview-status ${req.status==='accepted'?'confirmed':''}">${req.status==='accepted'?(ge?'დადასტურებულია':'Confirmed'):(ge?'ელოდება დასტურს':'Awaiting confirmation')}</span>${ownMission?`<button type="button" data-request-mission>${ge?'მისიის ნახვა':'View mission'}</button>`:''}`}</div></div>`;
  card.querySelector('details').open = !!detailsOpen;
  card.querySelector('[data-request-close]').onclick = closeMobileVolunteerPreview;
  card.querySelector('img').onerror = function(){this.onerror=null;this.src='/images/default-avatar.svg';};
  card.querySelectorAll('[data-request-profile]').forEach(button => button.addEventListener('click', () => {
    closeMobileVolunteerPreview();
    openPublicProfile(req.requester_id);
  }));
  card.querySelector('[data-request-help]')?.addEventListener('click',()=>{closeMobileVolunteerPreview();openAcceptRequestModal(req.id);});
  card.querySelector('[data-request-mission]')?.addEventListener('click',()=>{closeMobileVolunteerPreview();if(typeof window.openMobileMissions==='function')window.openMobileMissions();});
  document.body.appendChild(card);
  card.querySelector('.mobile-volunteer-preview-scroll').scrollTop = previousScroll;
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
  clearVisibleVolunteerPins();
  const cells = new Map(), groups = [];
  volunteerMarkers.forEach(marker => {
    const element = marker.getElement();
    const point = targetMap.project(marker.getLngLat());
    if (point.x < -40 || point.y < -40 || point.x > canvas.clientWidth + 40 || point.y > canvas.clientHeight + 40) return;
    if (!shouldCluster || element.querySelector('.my-mission') || marker.getPopup()?.isOpen()) {
      marker.addTo(targetMap);
      window.visibleVolunteerPins.push(marker);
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
      group.markers[0].addTo(targetMap);
      window.visibleVolunteerPins.push(group.markers[0]);
      return;
    }
    const button = document.createElement('button');
    button.type = 'button';
    const pins = group.markers.map(marker => marker.getElement().querySelector('.request-marker'));
    const status = pins.some(pin => !pin.matches('.accepted,.offered,.completed')) ? ''
      : pins.some(pin => pin.classList.contains('offered')) ? 'offered'
      : pins.some(pin => pin.classList.contains('accepted')) ? 'accepted' : 'completed';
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
    const marker = new mapboxgl.Marker({ element: button }).setLngLat([lng / group.markers.length, lat / group.markers.length]).addTo(targetMap);
    window.visibleVolunteerPins.push(marker);
  });
}

function renderVolunteerRequests() {
  if (isVolunteerMode) {
    const fingerprint = JSON.stringify([volunteerRequests, currentLanguage, typeof currentUser !== 'undefined' && currentUser ? [currentUser.id,currentUser.role] : null], (key,value) => key === 'user_last_active' || key === 'volunteer_last_active' ? undefined : value);
    if (window.volunteerRenderFingerprint === fingerprint) {
      return;
    }
    window.volunteerRenderFingerprint = fingerprint;
  } else window.volunteerRenderFingerprint = null;
  const reopenId=window.selectedVolunteerRequestId;
  const reopenDesktop=window.innerWidth>768&&activePopup?.isOpen();
  clearVisibleVolunteerPins();
  const selectedRequestId = document.getElementById('mobile-volunteer-preview')?.dataset.requestId;
  if (selectedRequestId) {
    const selectedRequest = volunteerRequests.find(req => String(req.id) === selectedRequestId && req.status !== 'completed');
    if (isVolunteerMode && selectedRequest) showMobileVolunteerPreview(selectedRequest);
    else closeMobileVolunteerPreview();
  }
  // Clear old request markers
  volunteerMarkers.forEach(m => m.remove());
  volunteerMarkers = [];
  volunteerMarkersMap = {};
  
  if (!isVolunteerMode) {
    return;
  }
  
  const listContainer = document.getElementById('places-list');
  if (!listContainer) return;
  
  if (volunteerRequests.length === 0) {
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

      const el = document.createElement('div');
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
        marker = new mapboxgl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat([markerLng, markerLat]);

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

      if (!req._compact && !isCompleted && isUserAuthorized) {
        const liveUserAvatar = (currentUser && (currentUser.id === req.requester_id || currentUser.username === req.requester_id) && currentUser.avatar) ? currentUser.avatar : (req.user_avatar || '/hub_logo.png');
        const liveVolAvatar = (currentUser && (currentUser.id === req.volunteer_id || currentUser.username === req.volunteer_id) && currentUser.avatar) ? currentUser.avatar : (req.volunteer_avatar || '/hub_logo.png');
        const canOpenRequesterProfile = req.requester_profile_public === true && !!req.requester_id;
        const requesterProfileAction = canOpenRequesterProfile ? 'data-request-profile role="button" tabindex="0"' : '';

        const popupHtml = `
          <div class="volunteer-popup-card" style="font-family: var(--font-firago); padding: 6px; max-width: 250px;">
            <h4 style="margin: 0 0 8px; font-size: 0.95rem; color: var(--secondary); font-weight: 700;"><span style="display: inline-flex; vertical-align: middle; color: #0284c7;">${volunteerMissionIcon('location')}</span> ${displayTitle}</h4>
            
            <!-- Requester Avatar & Name -->
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; background: rgba(2, 132, 199, 0.05); padding: 6px 8px; border-radius: 10px; border: 1px solid rgba(2, 132, 199, 0.15);">
              <img src="${liveUserAvatar}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover; border: 1.5px solid #0284c7; cursor: ${canOpenRequesterProfile?'pointer':'default'}; background: white;" ${requesterProfileAction} onerror="this.onerror=null; this.src='/hub_logo.png';" />
              <div style="flex: 1; min-width: 0;">
                <div style="font-size: 0.68rem; color: #64748b; font-weight: 600;">${currentLanguage === 'ge' ? 'შშმ პირი / მომხმარებელი:' : 'Requester:'}</div>
                <div style="font-size: 0.82rem; font-weight: 800; color: #0f172a; cursor: ${canOpenRequesterProfile?'pointer':'default'}; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;" ${requesterProfileAction}>${req.user_name}</div>
              </div>
            </div>

            ${req.volunteer_name ? `
            <!-- Volunteer Avatar & Name -->
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px; background: rgba(34, 197, 94, 0.05); padding: 6px 8px; border-radius: 10px; border: 1px solid rgba(34, 197, 94, 0.15);">
              <img src="${liveVolAvatar}" referrerpolicy="no-referrer" style="width: 28px; height: 28px; border-radius: 50%; object-fit: cover; border: 1.5px solid #22c55e; cursor: pointer; background: white;" onclick="openPublicProfile('${req.volunteer_id || req.volunteer_name}')" onerror="this.onerror=null; this.src='/hub_logo.png';" />
              <div style="flex: 1; min-width: 0;">
                <div style="font-size: 0.68rem; color: #166534; font-weight: 600;">${currentLanguage === 'ge' ? 'მოხალისე:' : 'Volunteer:'}</div>
                <div style="font-size: 0.80rem; font-weight: 800; color: #0f172a; cursor: pointer; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;" onclick="openPublicProfile('${req.volunteer_id || req.volunteer_name}')">${req.volunteer_name}</div>
              </div>
            </div>
            ` : ''}

            <div style="font-size: 0.78rem; margin-bottom: 4px;"><strong>${currentLanguage === 'ge' ? 'დახმარება:' : 'Type:'}</strong> ${typeLabel}</div>
            <div style="font-size: 0.78rem; margin-bottom: 4px;"><strong>${currentLanguage === 'ge' ? 'დრო:' : 'Time:'}</strong> ${typeof formatMissionDateTime === 'function' ? formatMissionDateTime(req.date_time, currentLanguage) : req.date_time}</div>
            ${req.hours_calculated ? `
            <div style="font-size: 0.78rem; color: #16a34a; font-weight: 700; margin-bottom: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; vertical-align: middle;">schedule</span> <strong>${currentLanguage === 'ge' ? 'ხანგრძლივობა:' : 'Duration:'}</strong> ${Math.round(Number(req.hours_calculated)*60)} ${currentLanguage === 'ge' ? 'წთ' : 'min'}</div>
            ` : ''}
            <div style="font-size: 0.78rem; margin-bottom: 8px;"><strong>${currentLanguage === 'ge' ? 'საიდან:' : 'From:'}</strong> ${req.meeting_point || (currentLanguage === 'ge' ? 'მისამართი მითითებული არ არის' : 'Not specified')}</div>
            ${req.user_phone ? `
            <div style="margin-bottom: 8px;">
              <a href="tel:${req.user_phone}" style="display: inline-flex; align-items: center; gap: 5px; color: #16a34a; font-weight: 700; text-decoration: none; font-size: 0.8rem; background: rgba(34, 197, 94, 0.08); padding: 4px 8px; border-radius: 8px;">
                <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px;">call</span>
                <span>${req.user_phone}</span>
              </a>
            </div>
            ` : ''}
            <details class="volunteer-popup-extra"><summary>${currentLanguage === 'ge' ? 'დამატებითი ინფორმაცია' : 'Additional information'}</summary><div class="volunteer-popup-extra-content">
            ${req.comment ? `
            <div style="margin-top: 6px; margin-bottom: 8px; background: rgba(2, 132, 199, 0.08); border-left: 3px solid #0284c7; padding: 6px 8px; border-radius: 6px; font-size: 0.75rem; line-height: 1.35; color: #0f172a;">
              <strong style="color: #0284c7; display: block; font-size: 0.70rem; margin-bottom: 2px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">edit_note</span> ${currentLanguage === 'ge' ? 'შენიშვნა / კომენტარი:' : 'Note / Comment:'}</strong>
              ${req.comment}
            </div>
            ` : ''}
            ${isUserAuthorized ? renderRequestNeeds(req) : ''}
            ${isUserAuthorized ? renderRequesterProfileNeeds(req) : ''}
            </div></details>
            ${req.status === 'accepted'
              ? `<div style="color: #22c55e; font-weight: 700; font-size: 0.85rem; text-align: center; padding: 4px; background: rgba(34,197,94,0.1); border-radius: 8px;"><img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> ${currentLanguage === 'ge' ? 'დადასტურებულია' : 'Confirmed'}</div>`
              : req.status === 'offered'
                ? `<div style="color: #eab308; font-weight: 700; font-size: 0.85rem; text-align: center; padding: 4px; background: rgba(234,179,8,0.1); border-radius: 8px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">schedule</span> ${currentLanguage === 'ge' ? 'ელოდება დასტურს' : 'Waiting for confirmation'}</div>`
                : req.status === 'completed'
                  ? `<div style="color: #6b7280; font-weight: 700; font-size: 0.85rem; text-align: center; padding: 4px; background: rgba(107,114,128,0.1); border-radius: 8px;"><img src="/assets/fci/approval.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> ${currentLanguage === 'ge' ? 'დასრულებულია' : 'Completed'}</div>`
                  : `<button onclick="openAcceptRequestModal('${req.id}')" style="width: 100%; padding: 6px 12px; border-radius: 8px; border: none; background: #22c55e; color: white; font-weight: 700; cursor: pointer; text-align: center; font-size: 0.8rem;">
                      ${currentLanguage === 'ge' ? 'დავეხმარები' : 'I will help'}
                     </button>`
            }
          </div>
        `;

        const desktopPopup = new mapboxgl.Popup({ className: 'volunteer-request-popup', anchor: 'bottom', maxWidth: '290px', offset: 15, closeOnClick: false, closeButton: true })
          .setHTML(popupHtml);
        desktopPopup.on('close',()=>{if(window.selectedVolunteerRequestId===String(req.id))window.selectedVolunteerRequestId=null;});
        desktopPopup.on('open', () => {
          desktopPopup.getElement().querySelectorAll('[data-request-profile]').forEach(element => {
            element.onclick = event => {
              event.stopPropagation();
              desktopPopup.remove();
              openPublicProfile(req.requester_id);
            };
            element.onkeydown = event => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                element.click();
              }
            };
          });
        });
        const popup = {
          setLngLat(position) { desktopPopup.setLngLat(position); return this; },
          addTo(targetMap) {
            window.selectedVolunteerRequestId=String(req.id);
            if (window.innerWidth <= 768) showMobileVolunteerPreview(req);
            else {
              if (desktopPopup.isOpen()) desktopPopup.remove();
              desktopPopup.addTo(targetMap);
              if (typeof keepDesktopPlacePopupVisible === 'function') keepDesktopPlacePopupVisible(desktopPopup, true);
            }
            window.selectedVolunteerRequestId=String(req.id);
            updateVisibleVolunteerPins();
            return this;
          },
          remove() { desktopPopup.remove(); if (document.getElementById('mobile-volunteer-preview')?.dataset.requestId === String(req.id)) closeMobileVolunteerPreview(); return this; },
          isOpen() { return desktopPopup.isOpen() || document.getElementById('mobile-volunteer-preview')?.dataset.requestId === String(req.id); }
        };

        if (marker) {
          marker.getPopup = () => popup;
        }

        el.addEventListener('click', (e) => {
          if (e && typeof e.stopPropagation === 'function') {
            e.stopPropagation();
          }
          if (req.status === 'accepted' && req.start_lat && req.start_lng) {
            drawRouteLine([req.start_lat, req.start_lng], [req.lat, req.lng], req);
          } else {
            clearActiveRoute();
          }

          if (typeof activePopup !== 'undefined' && activePopup && activePopup !== popup) {
            activePopup.remove();
          }
          activePopup = popup;
          popup.setLngLat([markerLng, markerLat]).addTo(targetMapInstance);
        });
      } else if (marker) {
        if(req._compact&&!isCompleted&&isUserAuthorized){
          const lazy={setLngLat(){return this;},addTo(){window.openVolunteerRequestDetail(req.id);return this;},remove(){return this;},isOpen(){return false;}};
          marker.getPopup=()=>lazy;el.addEventListener('click',event=>{event.stopPropagation();window.openVolunteerRequestDetail(req.id);});
        }else marker.getPopup=()=>null;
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
        : `onclick="event.stopPropagation(); openAuthModal();"`;

      const cardDateTime = isUserAuthorized
        ? formatMissionDateTime(String(req.date_time || '').slice(0, 10) + ' ' + (req.start_time || String(req.date_time || '').match(/\d{2}:\d{2}/)?.[0] || ''), currentLanguage)
        : formatVolunteerCardDate(req.date_time, false, currentLanguage === 'ge');
      const isTourCard=!!(req.is_tour||(req.outing_stops||[]).some(stop=>stop.tourism_id));
      // Card HTML structure
      groupHtml += `
        <div class="volunteer-request-card volunteer-mission-card${isTourCard?' volunteer-tour-card':''}" onclick="focusRequest('${req.id}')" style="border-left: 5px solid ${colorCode}; border-radius: 16px; border-top: 1px solid var(--border); border-right: 1px solid var(--border); border-bottom: 1px solid var(--border);">
          <details class="volunteer-mission-fold">
          <summary class="volunteer-mission-summary" onclick="event.stopPropagation()">
            <h4 class="volunteer-mission-title">${displayTitle}</h4>
            <span class="volunteer-mission-when">${cardDateTime}</span>
            <span class="volunteer-mission-handle" aria-hidden="true"></span>
          </summary>
          <div class="volunteer-mission-body">
          <div class="volunteer-mission-details">
            <div class="volunteer-mission-detail"><span class="volunteer-mission-detail-icon">${accessibilityIcon(req.assistance_type === 'guide' ? 'vision' : req.assistance_type, 18) || accessibilityIcon('other', 18)}</span><small>${currentLanguage === 'ge' ? 'სპეციალური საჭიროება' : 'Assistance need'}</small><span>${typeLabel.replace(/<img[^>]*>/g, '')}</span></div>
            <div class="volunteer-mission-detail"><span class="volunteer-mission-detail-icon">${volunteerMissionIcon('location')}</span><small>${currentLanguage === 'ge' ? 'შეხვედრის ადგილი' : 'Meeting point'}</small><span>${isUserAuthorized ? req.meeting_point : formatVolunteerCardLocation(req.meeting_point, false, currentLanguage === 'ge')}</span></div>
            <div class="volunteer-mission-detail"><span class="volunteer-mission-detail-icon">${volunteerMissionIcon('calendar')}</span><small>${currentLanguage === 'ge' ? 'თარიღი და დრო' : 'Date and time'}</small><span>${cardDateTime}</span></div>
            ${(isUserAuthorized && req.hours_calculated) ? `<div class="volunteer-mission-detail"><span class="volunteer-mission-detail-icon">${volunteerMissionIcon('clock')}</span><small>${currentLanguage === 'ge' ? 'ხანგრძლივობა' : 'Duration'}</small><span>${Math.round(Number(req.hours_calculated)*60)} ${currentLanguage === 'ge' ? 'წთ' : 'min'}</span></div>` : ''}
          </div>
          ${req.comment ? `
          <div style="margin-top: 6px; margin-bottom: 10px; background: rgba(2, 132, 199, 0.08); border-left: 3px solid #0284c7; padding: 8px 10px; border-radius: 8px; font-size: 0.78rem; line-height: 1.4; color: var(--heading); font-family: var(--font-firago);">
            <strong style="color: var(--primary); display: flex; align-items: center; gap: 4px; font-size: 0.73rem; margin-bottom: 3px;">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">edit_note</span> ${currentLanguage === 'ge' ? 'შშმ პირის დამატებითი შენიშვნა:' : 'Requester Note / Special Instructions:'}
            </strong>
            <span style="color: var(--text); font-weight: 500;">
              ${isUserAuthorized ? req.comment : `<em style="color: #64748b;">🔒 ${currentLanguage === 'ge' ? 'დეტალების სანახავად გაიარეთ ავტორიზაცია' : 'Log in to view details'}</em>`}
            </span>
          </div>
          ` : ''}
          
          ${isTourCard&&isUserAuthorized?`<details class="volunteer-tour-extra" onclick="event.stopPropagation()"><summary>${currentLanguage==='ge'?'დამატებითი საჭიროებები':'Additional needs'}</summary><div class="volunteer-mission-extra">${renderVolunteerMissionNeeds(req)}</div></details>`:`<div class="volunteer-mission-extra">${isUserAuthorized ? renderVolunteerMissionNeeds(req) : ''}</div>`}
          <button class="volunteer-mission-map" onclick="event.stopPropagation(); focusRequest('${req.id}')">${currentLanguage === 'ge' ? 'რუკაზე ნახვა' : 'View on map'}</button>
          </div></details>
          <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed var(--border); padding-top: 10px;">
            <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;">
              <img src="${requesterAvatar}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover; border: 1.5px solid #0284c7; cursor: ${isUserAuthorized ? 'pointer' : 'default'}; flex-shrink: 0; background: white;" ${requesterClickAction} onerror="this.onerror=null; this.src='/hub_logo.png';" />
              <div style="display: flex; flex-direction: column; min-width: 0;">
                <span style="font-size: 0.68rem; color: var(--text-light); font-weight: 600;">${currentLanguage === 'ge' ? 'მთხოვნელი:' : 'Requester:'}</span>
                <span style="font-size: 0.82rem; font-weight: 800; color: var(--heading); cursor: ${isUserAuthorized ? 'pointer' : 'default'}; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;" ${requesterClickAction}>${requesterDisplayName}</span>
              </div>
            </div>
            
            ${req.status === 'accepted'
              ? `<span style="color: #22c55e; font-weight: 700; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">check_circle</span> ${currentLanguage === 'ge' ? 'დადასტურებულია' : 'Confirmed'}</span>`
              : req.status === 'offered'
                ? `<span style="color: #eab308; font-weight: 700; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">schedule</span> ${currentLanguage === 'ge' ? 'ელოდება დასტურს' : 'Waiting for confirmation'}</span>`
                : req.status === 'completed'
                  ? `<span style="color: #6b7280; font-weight: 700; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 4px;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">task_alt</span> ${currentLanguage === 'ge' ? 'დასრულებულია' : 'Completed'}</span>`
                  : `<button onclick="event.stopPropagation(); openAcceptRequestModal('${req.id}')" style="padding: 6px 12px; border-radius: 8px; border: none; background: #22c55e; color: white; font-weight: 700; cursor: pointer; font-size: 0.75rem; display: inline-flex; align-items: center; gap: 4px;">
                      ${isUserAuthorized 
                        ? (currentLanguage === 'ge' ? 'დავეხმარები' : 'I will help') 
                        : `<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px;">lock</span> ${currentLanguage === 'ge' ? 'ავტორიზაცია' : 'Log in'}`}
                     </button>`
            }
          </div>
        </div>
      `;
    });

    return groupHtml;
  }

  // Render all grouped sections
  html += renderGroupCards(lookingForVolunteer, 'ეძებენ მოხალისეს', 'Looking for Volunteer', '#ef4444', '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" />');
  html += renderGroupCards(myOffered, 'ჩემი შეთავაზებები ელოდება დასტურს', 'Sent Offers (Waiting for confirmation)', '#eab308', '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" />');
  html += renderGroupCards(myConfirmed, 'ჩემი დადასტურებული მისიები', 'My Missions (Confirmed)', '#22c55e', '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" />');
  html += renderGroupCards(myCompleted, 'ჩემი შესრულებული მისიები', 'My Completed Missions', '#94a3b8', '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" />');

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
    if(window.volunteerListHtml!==html||!listContainer.querySelector('.volunteer-mission-card')){listContainer.innerHTML=html;window.volunteerListHtml=html;}
  }
  window.attachFeedMore(listContainer,!!window.volunteerListMore,async()=>{window.volunteerListLimit+=30;await fetchVolunteerRequests();renderVolunteerRequests();});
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
  updateVisibleVolunteerPins();
  if(reopenDesktop&&reopenId){const marker=volunteerMarkersMap[reopenId],next=marker?.getPopup();if(next&&next!==activePopup){activePopup?.remove();activePopup=next;next.setLngLat(marker.getLngLat()).addTo(pinMap);}}
}

function focusRequest(reqId) {
  const req = volunteerRequests.find(r => r.id === reqId);
  if (!req) return;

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

    const isUserAuthorized = (typeof currentUser !== 'undefined' && currentUser && currentUser.id);
    if (isUserAuthorized && marker) {
      setTimeout(() => {
        const popup = (typeof marker.getPopup === 'function') ? marker.getPopup() : null;
        if (popup) {
          if (typeof activePopup !== 'undefined' && activePopup) {
            activePopup.remove();
          }
          activePopup = popup;
          popup.setLngLat([targetLng, targetLat]).addTo(targetMap);
        }
      }, 700);
    }
  }

  // Draw route line only if logged in, status is confirmed/accepted and both start and destination are valid coordinates
  const isUserAuthorized = typeof currentUser !== 'undefined' && currentUser;
  const sLat = parseFloat(req.start_lat);
  const sLng = parseFloat(req.start_lng);
  if (isUserAuthorized && req.status === 'accepted' && sLat > 0 && sLng > 0 && targetLat > 0 && targetLng > 0) {
    drawRouteLine([sLat, sLng], [targetLat, targetLng], req);
  } else {
    clearActiveRoute();
  }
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
  document.getElementById('volunteer-offer-place').textContent = req?.place_title || (en ? 'Help offer' : 'დახმარების შეთავაზება');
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
  clearModalError('volunteer-accept-modal');
  switchDrawerView('places', {source:'volunteer-offer'});
}

function openVolunteerOfferProfile() {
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
