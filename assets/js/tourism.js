(() => {
  const integrated = !!document.getElementById('drawer-view-tourism');
  const en = document.body.dataset.lang === 'en' || document.documentElement.lang === 'en' || location.pathname.startsWith('/en');
  const t = (ka, english) => en ? english : ka;
  const uiIcon=kind=>`<svg class="tm-ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${({close:'<path d="m6 6 12 12M18 6 6 18"/>',back:'<path d="m12 5-7 7 7 7M5 12h14"/>',next:'<path d="m9 5 7 7-7 7"/>',previous:'<path d="m15 5-7 7 7 7"/>'})[kind]}</svg>`;
  const categoryKa = {
    'Arts & Culture': 'ხელოვნება და კულტურა',
    'City Breaks': 'ქალაქის აღმოჩენა',
    'Cultural Monuments': 'კულტურული ძეგლები',
    'Family Attractions': 'ოჯახური ადგილები',
    'Health & Wellness': 'დასვენება და გაჯანსაღება',
    'Natural Wonders': 'ბუნების საოცრებები'
  };
  const nameKa = {
    '9th Of April Park': '9 აპრილის პარკი', '9th of April Park': '9 აპრილის პარკი', 'Aerial Tramway': 'ქუთაისის საბაგირო',
    'Alphabetic Tower': 'ანბანის კოშკი', 'Anchiskhati Basilica': 'ანჩისხატის ბაზილიკა',
    'Argo Cable Car': 'არგოს საბაგირო', 'Bagrati Cathedral': 'ბაგრატის ტაძარი',
    'Batumi Dolphinarium': 'ბათუმის დელფინარიუმი', 'Borjomi Local Lore Museum': 'ბორჯომის მხარეთმცოდნეობის მუზეუმი',
    'Borjomi Sulfur Pools': 'ბორჯომის გოგირდის აუზები', 'Gelati Monastery': 'გელათის მონასტერი',
    'Georgia In Miniatures': 'საქართველო მინიატურებში', 'Georgia in Miniatures': 'საქართველო მინიატურებში', 'Gergeti Trinity Church': 'გერგეტის სამება', 'Gino Paradise': 'ჯინო ფარადაისი',
    'Gori Fortress': 'გორის ციხე', 'Gveleti Waterfall': 'გველეთის ჩანჩქერი',
    'Ikalto Monastery Complex': 'იყალთოს მონასტერი', 'Jumah Mosque': 'ჯუმა მეჩეთი',
    'Jvari Monastery': 'ჯვრის მონასტერი', 'Khertvisi Fortress': 'ხერთვისის ციხე', 'Khertvisi fortress': 'ხერთვისის ციხე',
    'Khobi Monastery': 'ხობის მონასტერი', 'Koruldi Lakes': 'ქორულდის ტბები',
    'Kutaisi Botanical Garden': 'ქუთაისის ბოტანიკური ბაღი', 'Liberty Square': 'თავისუფლების მოედანი',
    'Lisi Lake': 'ლისის ტბა', 'Martvili Canyon': 'მარტვილის კანიონი',
    'Mirveti Waterfall': 'მირვეთის ჩანჩქერი', 'Motsameta Monastery': 'მოწამეთას მონასტერი',
    'Mount Mtatsminda': 'მთაწმინდა', 'Mtirala National Park': 'მტირალას ეროვნული პარკი',
    'Okatse Canyon': 'ოკაცეს კანიონი', 'Petra Fortress': 'პეტრას ციხე',
    'Prometheus Cave': 'პრომეთეს მღვიმე', 'Rike Park': 'რიყის პარკი',
    'Samtavisi Cathedral': 'სამთავისის ტაძარი', 'Shekvetili Dendrological Park': 'შეკვეთილის დენდროლოგიური პარკი',
    'Tbilisi Auto Museum': 'თბილისის ავტომუზეუმი', 'Tbilisi Digital Space': 'თბილისის ციფრული სივრცე',
    'Tbilisi History Museum': 'თბილისის ისტორიის მუზეუმი', 'The Bridge of Peace': 'მშვიდობის ხიდი',
    'Tobavarchkhili Lake': 'ტობავარჩხილის ტბა', 'Turtle Lake': 'კუს ტბა', 'Vardzia': 'ვარძია',
    '"Experimentorium" - Museum of Entertaining Science': 'ექსპერიმენტორიუმი — გასართობი მეცნიერების მუზეუმი',
    'Abanotubani in Tbilisi': 'თბილისის აბანოთუბანი', 'Ajara Art Museum': 'აჭარის ხელოვნების მუზეუმი',
    'Akhaltsikhe Castle': 'ახალციხის ციხე', 'Ali & Nino Statue': 'ალი და ნინოს ქანდაკება',
    'Armenian Apostolic Church, Batumi': 'ბათუმის სომხური სამოციქულო ეკლესია',
    'Batumi Botanical Garden': 'ბათუმის ბოტანიკური ბაღი', 'Batumi Europe Square': 'ბათუმის ევროპის მოედანი',
    'Batumi’s Miracle Park': 'ბათუმის საოცრებათა პარკი', 'Borjghalo Ethnographic Museum': 'ბორჯღალოს ეთნოგრაფიული მუზეუმი',
    'Georgian National Gallery': 'საქართველოს ეროვნული გალერეა', 'Gonio-Apsaros Fortress': 'გონიო-აფსაროსის ციხე',
    'Great Synagogue': 'დიდი სინაგოგა', 'Holy Trinity Cathedral': 'წმინდა სამების საკათედრო ტაძარი',
    'Kartlis Deda - Mother of Georgia Statue': 'ქართლის დედა', 'Leghvtakhevi': 'ლეღვთახევი',
    'Makhuntseti Waterfall': 'მახუნცეთის ჩანჩქერი', 'Martvili Monastery': 'მარტვილის მონასტერი',
    'Mikheil Khergiani House Museum': 'მიხეილ ხერგიანის სახლ-მუზეუმი', 'Mtatsminda Park': 'მთაწმინდის პარკი',
    'Mtsvane (Green) Monastery': 'მწვანე მონასტერი', 'Rezo Gabriadze Marionette Theatre': 'რეზო გაბრიაძის მარიონეტების თეატრი',
    'Shio Mghvime Monastery': 'შიომღვიმის მონასტერი', 'Sioni Cathedral': 'სიონის საკათედრო ტაძარი',
    'St. Peter and Paul Catholic Church': 'წმინდა პეტრესა და პავლეს კათოლიკური ეკლესია',
    'Tbilisi Botanical Garden': 'თბილისის ბოტანიკური ბაღი', 'Tbilisi Opera House': 'თბილისის ოპერის თეატრი',
    'The Astronomical Clock': 'ასტრონომიული საათი', 'The Funicular': 'ფუნიკულიორი',
    'The Georgian National Museum': 'საქართველოს ეროვნული მუზეუმი', 'The Museum of Illusions': 'ილუზიების მუზეუმი',
    'The Stalin Museum in Gori': 'სტალინის მუზეუმი გორში', 'Tsalka (Dashbashi) Canyon': 'წალკის (დაშბაშის) კანიონი',
    'Uplistsikhe Cave Town': 'უფლისციხე', 'Zurab Tsereteli Museum of Modern Art': 'ზურაბ წერეთლის თანამედროვე ხელოვნების მუზეუმი'
  };
  let cityKa = {};
  let regionNames = {};
  let regionByCity = {};
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const name = place => en ? place.name : (place.nameKa || nameKa[place.name] || place.name);
  const city = place => en ? place.city : (cityKa[place.city] || place.city);
  const regionOf = place => place.region || regionByCity[place.city] || '';
  const region = place => en ? regionOf(place) : (regionNames[regionOf(place)] || regionOf(place));
  const category = value => en ? value : (categoryKa[value] || value);
  const results = document.getElementById('tm-results');
  const search = document.getElementById('tm-search');
  const regionSelect = document.getElementById('tm-region') || document.getElementById('tm-city');
  const categories = document.getElementById('tm-categories');
  const categoryCarousel=categories.closest('.tm-category-carousel');
  if(categoryCarousel){
    const syncCategoryArrows=()=>categoryCarousel.querySelectorAll('[data-category-direction]').forEach(button=>{button.disabled=Number(button.dataset.categoryDirection)<0?categories.scrollLeft<=1:categories.scrollLeft+categories.clientWidth>=categories.scrollWidth-1;});
    categoryCarousel.querySelectorAll('[data-category-direction]').forEach(button=>button.addEventListener('click',()=>categories.scrollBy({left:Number(button.dataset.categoryDirection)*Math.max(100,categories.clientWidth*.75),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})));
    categories.addEventListener('scroll',syncCategoryArrows,{passive:true});
    new ResizeObserver(syncCategoryArrows).observe(categories);
    new MutationObserver(syncCategoryArrows).observe(categories,{childList:true});
  }
  const mobileCategorySelect = integrated ? document.createElement('select') : null;
  if(mobileCategorySelect){mobileCategorySelect.id='tm-category-select';mobileCategorySelect.setAttribute('aria-label',t('ინტერესები','Interests'));categories.before(mobileCategorySelect);mobileCategorySelect.addEventListener('change',()=>{currentCategory=mobileCategorySelect.value;visibleLimit=60;categories.querySelectorAll('button').forEach(chip=>chip.setAttribute('aria-pressed',String(chip.dataset.category===currentCategory)));updateRegionOptions();renderCards();syncMarkers();});}
  const detail = document.getElementById('tm-detail');
  const count = document.getElementById('tm-count');
  function initTourismSheet() {
    if (!integrated) return;
    const panel = document.getElementById('drawer-view-tourism');
    const handle = document.createElement('button');
    handle.type = 'button';handle.className = 'tm-sheet-handle';
    handle.innerHTML = '<span class="tm-sheet-grip" aria-hidden="true"></span><span class="tm-sheet-label">'+t('ტურისტული ადგილები','Tourist places')+'</span><svg class="tm-sheet-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>';
    handle.setAttribute('aria-controls', 'tm-results');panel.prepend(handle);
    let collapsed = false, position = 'middle', offset = 0, drag = null, moved = false, suppressClickUntil = 0;
    const fullHeight = () => {
      const style = getComputedStyle(panel);
      return innerHeight-(parseFloat(style.getPropertyValue('--mobile-shell-window-top'))||134)-(parseFloat(style.getPropertyValue('--mobile-shell-window-bottom'))||64);
    };
    const limit = () => {
      const controls=panel.querySelector('.tm-integrated-controls');
      const controlsHeight=controls?.getBoundingClientRect().height||110;
      const handleHeight=handle.getBoundingClientRect().height||30;
      return Math.max(0,fullHeight()-handleHeight-controlsHeight-2);
    };
    const middle = () => Math.max(0,fullHeight()-Math.min(innerHeight*.52,460));
    const snap = delta => {
      if(delta>35&&drag.start>=middle()-16)return limit();
      const stops=[0,middle(),limit()];
      const closest=stops.reduce((best,value)=>Math.abs(value-offset)<Math.abs(best-offset)?value:best,stops[0]);
      return Math.abs(closest-offset)<=16?closest:offset;
    };
    const paint = value => { offset = value;panel.style.setProperty('--tm-sheet-offset', value + 'px'); };
    const settle = value => {
      position=value===true?'collapsed':value===false?'middle':value;
      collapsed=position==='collapsed'||(typeof position==='number'&&position>=limit());panel.classList.remove('tm-sheet-dragging');
      paint(innerWidth>768?0:collapsed?limit():position==='full'?0:typeof position==='number'?Math.max(0,Math.min(limit(),position)):middle());
      panel.classList.toggle('tm-sheet-collapsed',collapsed);
      handle.setAttribute('aria-expanded', String(!collapsed));
      handle.setAttribute('aria-label', collapsed ? t('ადგილების სიის გახსნა', 'Expand places list') : t('ადგილების სიის ჩაკეცვა', 'Collapse places list'));
    };
    handle.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch' && 'ontouchstart' in window) return;
      if (innerWidth > 768 || panel.classList.contains('tm-journey-open') || event.isPrimary === false || event.button > 0) return;
      drag = {id:event.pointerId,y:event.clientY,start:offset};moved = false;
      handle.setPointerCapture?.(event.pointerId);panel.classList.add('tm-sheet-dragging');
    });
    handle.addEventListener('pointermove', event => {
      if (drag?.touch) return;
      if (!drag || drag.id !== event.pointerId) return;
      const delta = event.clientY - drag.y;if (Math.abs(delta) > 5) moved = true;
      paint(Math.max(0, Math.min(limit(), drag.start + delta)));
    });
    const finish = event => {
      if (drag?.touch) return;
      if (!drag || drag.id !== event.pointerId) return;
      const delta = event.clientY - drag.y,target=snap(delta);drag = null;
      if (handle.hasPointerCapture?.(event.pointerId)) handle.releasePointerCapture(event.pointerId);
      settle(event.type === 'pointercancel'||!moved?position:target===0?'full':target===limit()?'collapsed':target===middle()?'middle':target);
    };
    handle.addEventListener('pointerup', finish);handle.addEventListener('pointercancel', finish);
    handle.addEventListener('touchstart', event => {
      if (innerWidth > 768 || panel.classList.contains('tm-journey-open') || event.touches.length !== 1) return;
      const touch = event.touches[0];event.preventDefault();
      drag = {id:touch.identifier,y:touch.clientY,start:offset,touch:true};moved = false;
      panel.classList.add('tm-sheet-dragging');
    }, {passive:false});
    handle.addEventListener('touchmove', event => {
      if (!drag?.touch) return;
      const touch = [...event.touches].find(item => item.identifier === drag.id);if (!touch) return;
      event.preventDefault();const delta = touch.clientY - drag.y;
      if (Math.abs(delta) > 5) moved = true;
      paint(Math.max(0, Math.min(limit(), drag.start + delta)));
    }, {passive:false});
    const finishTouch = event => {
      if (!drag?.touch) return;
      const touch = [...event.changedTouches].find(item => item.identifier === drag.id);if (!touch) return;
      event.preventDefault();const delta = touch.clientY - drag.y,target=snap(delta);drag = null;suppressClickUntil = Date.now() + 500;
      settle(event.type === 'touchcancel'?position:moved?(target===0?'full':target===limit()?'collapsed':target===middle()?'middle':target):!collapsed);
      moved = false;
    };
    handle.addEventListener('touchend', finishTouch, {passive:false});handle.addEventListener('touchcancel', finishTouch, {passive:false});
    handle.addEventListener('click', () => { if (Date.now() < suppressClickUntil) return;if (moved) {moved = false;return;}settle(!collapsed); });
    handle.addEventListener('keydown',event=>{
      if(innerWidth>768||!['ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
      event.preventDefault();
      settle(event.key==='Home'?'full':event.key==='End'?'collapsed':event.key==='ArrowUp'?(collapsed?'middle':'full'):(position==='full'?'middle':'collapsed'));
    });
    window.addEventListener('resize', () => {drag = null;settle(position);}, {passive:true});
    panel.addEventListener('input',event=>{if(collapsed&&event.target.id==='tm-search')settle(false);});
    panel.addEventListener('change',event=>{if(collapsed&&['tm-region','tm-city','tm-category-select'].includes(event.target.id))settle(false);});
    panel.addEventListener('click',event=>{if(collapsed&&event.target.closest?.('#tm-categories button'))settle(false);});
    window.addEventListener('tourism-expand-list',()=>{drag=null;settle(false);});
    new MutationObserver(() => {if (panel.classList.contains('tm-journey-open') && (collapsed || position==='full' || drag)) {drag = null;settle(false);}}).observe(panel, {attributes:true,attributeFilter:['class']});
    settle(false);
  }
  initTourismSheet();
  let detailOverlay = null;
  let photoLightbox = null;
  let lightboxTrigger = null;
  let lightboxStep = null;
  if (integrated) {
    detailOverlay = document.createElement('div');
    detailOverlay.className = 'tm-tourism-detail-overlay';
    detailOverlay.hidden = true;
    detailOverlay.innerHTML = `<section class="tm-tourism-detail-panel" role="dialog" aria-modal="${window.innerWidth <= 768}" aria-label="${t('ტურისტული ადგილის დეტალები', 'Tourist place details')}"><div class="tm-tourism-detail-header"><button type="button" class="tm-tourism-detail-back"><span>${t('სიაში დაბრუნება', 'Back to list')}</span></button><button type="button" class="tm-tourism-detail-dismiss" aria-label="${t('დახურვა', 'Close')}">${uiIcon('close')}</button></div></section>`;
    detailOverlay.querySelector('.tm-tourism-detail-panel').appendChild(detail);
    document.getElementById('drawer-view-tourism').appendChild(detailOverlay);
    detailOverlay.querySelector('.tm-tourism-detail-back').onclick=closeDetail;
    detailOverlay.querySelector('.tm-tourism-detail-dismiss').addEventListener('click', closeDetail);
  }
  const keyboardViewport=window.visualViewport;
  let keyboardBaseline=innerHeight;
  function syncKeyboardLayout(){
    const focused=document.activeElement,editing=focused?.matches?.('input:not([type=checkbox]):not([type=radio]),textarea,[contenteditable=true]');
    const obscured=keyboardViewport?Math.max(0,innerHeight-keyboardViewport.height-keyboardViewport.offsetTop):0;
    if(!editing||innerWidth>768)keyboardBaseline=innerHeight;
    const shrink=Math.max(obscured,keyboardBaseline-innerHeight);
    const open=innerWidth<=768&&!!editing&&shrink>140&&document.body.classList.contains('tourism-active');
    const wasOpen=document.body.classList.contains('tm-keyboard-open');
    document.body.classList.toggle('tm-keyboard-open',open);
    if(open&&!wasOpen){
      if(focused?.id==='tm-search'||focused?.classList?.contains('tm-header-search')){window.switchDrawerView?.('tourism',{source:'tourism-search'});window.togglePlacesDrawer?.(true);window.dispatchEvent(new Event('tourism-expand-list'));}
      requestAnimationFrame(()=>focused?.scrollIntoView?.({block:'nearest'}));
    }
    document.documentElement.style.setProperty('--tm-keyboard-bottom',open?Math.round(obscured)+'px':'0px');
  }
  keyboardViewport?.addEventListener('resize',syncKeyboardLayout,{passive:true});keyboardViewport?.addEventListener('scroll',syncKeyboardLayout,{passive:true});
  document.addEventListener('focusin',syncKeyboardLayout);document.addEventListener('focusout',()=>requestAnimationFrame(syncKeyboardLayout));window.addEventListener('resize',syncKeyboardLayout,{passive:true});window.addEventListener('tourism-mode',syncKeyboardLayout);
  let places = [];
  let tourismParking=[];
  let pendingTourismPlan = null;
  let startTourismLoad;
  // Keep the main map's initial load free of tourism-only data and rendering.
  const tourismRequested = integrated ? new Promise(resolve => { startTourismLoad = resolve; }) : Promise.resolve();
  window.openTourismSavedPlan = plan => { startTourismLoad?.();pendingTourismPlan=plan;window.switchDrawerView?.('tourism','open');window.togglePlacesDrawer?.(true); };
  let currentCategory = '';
  let selectedId = '';
  let map;
  let mapLoaded = false;
  let visibleLimit = 60;
  let tourismActive = false;
  let refreshIntegratedMode = () => {};
  let detailListScroll=0;
  if(integrated){
    window.tourismMapMode=document.body.classList.contains('tourism-active');
    window.imvTourismMapPlaces=[];
    window.imvTourismSelectedPlaceId=null;
    const modeButton=document.querySelector('.tm-mode-toggle');
    const mobileSearch=document.createElement('input');mobileSearch.type='search';mobileSearch.id='tm-header-search';mobileSearch.className='tm-header-search';mobileSearch.placeholder=' ';mobileSearch.setAttribute('aria-label',t('მოიძიე შშმ პირთათვის ადაპტირებული ტურისტული ობიექტები','Find accessible tourist places'));
    const mobileSearchWrap=document.createElement('div');mobileSearchWrap.className='tm-header-search-wrap';mobileSearchWrap.appendChild(mobileSearch);
    const mobileSearchHint=document.createElement('span');mobileSearchHint.className='tm-header-search-hint';mobileSearchHint.textContent=t('მოიძიე შშმპ ადაპტირებული ობიექტი','Accessible place');mobileSearchWrap.appendChild(mobileSearchHint);
    const mobileNear=document.createElement('button');mobileNear.type='button';mobileNear.className='tm-header-near';mobileNear.title=t('ჩემთან ახლოს','Near me');mobileNear.setAttribute('aria-label',mobileNear.title);mobileNear.innerHTML='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>';mobileSearchWrap.appendChild(mobileNear);
    const mainNear=document.getElementById('btn-near-me');let tourismLocationMarker=null;mobileNear.setAttribute('aria-pressed','false');
    mobileNear.addEventListener('click',()=>{
      if(mainNear?.classList.contains('active'))mainNear.click();
      if(!navigator.geolocation){window.showToast?.(t('მდებარეობის დადგენა ამ მოწყობილობაზე მიუწვდომელია.','Location is unavailable on this device.'),'error');return;}
      mobileNear.disabled=true;
      navigator.geolocation.getCurrentPosition(position=>{
        mobileNear.disabled=false;if(!window.tourismMapMode||!map)return;
        const coords=[position.coords.longitude,position.coords.latitude];
        if(!tourismLocationMarker){const point=document.createElement('div');point.className='user-location-marker';point.innerHTML='<div style="width:16px;height:16px;background:#be460a;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 6px rgba(190,70,10,.3)"></div>';tourismLocationMarker=new mapboxgl.Marker({element:point}).setLngLat(coords).addTo(map);}
        else tourismLocationMarker.setLngLat(coords);
        mobileNear.setAttribute('aria-pressed','true');map.flyTo({center:coords,zoom:14,essential:true,duration:1200,offset:innerWidth<=768?[0,-Math.min(innerHeight*.22,170)]:[0,0]});
      },()=>{mobileNear.disabled=false;window.showToast?.(t('მდებარეობა ვერ დადგინდა. შეამოწმეთ ლოკაციაზე წვდომა.','Could not find your location. Check location access.'),'error');},{enableHighAccuracy:true,timeout:15000,maximumAge:0});
    });
    window.addEventListener('tourism-mode',event=>{if(!event.detail?.active){tourismLocationMarker?.remove();tourismLocationMarker=null;mobileNear.setAttribute('aria-pressed','false');}});
    mobileSearch.addEventListener('input',()=>{search.value=mobileSearch.value;search.dispatchEvent(new Event('input'));});search.addEventListener('input',()=>{mobileSearch.value=search.value;});
    const mountModeButton=()=>{const row=document.getElementById('mobile-quick-controls-v2');const parent=innerWidth<=768&&row?row:document.body;if(modeButton.parentElement!==parent)parent.appendChild(modeButton);const slot=document.querySelector('.ammh-search-slot');if(slot&&mobileSearchWrap.parentElement!==slot)slot.appendChild(mobileSearchWrap);};
    mountModeButton();new MutationObserver(mountModeButton).observe(document.body,{childList:true});window.addEventListener('resize',mountModeButton,{passive:true});
    window.setTourismMode=(enabled,{open=true,updateHistory=true}={})=>{
      enabled=!!enabled&&!(typeof currentUser!=='undefined'&&currentUser?.role==='volunteer');if(enabled)startTourismLoad?.();window.tourismMapMode=enabled;modeButton.setAttribute('aria-pressed',String(enabled));
      if(enabled&&typeof isVolunteerMode!=='undefined'&&isVolunteerMode)window.toggleVolunteerMode?.(false);
      const onTourismPath=/^\/(?:en\/)?tourism\/?$/.test(location.pathname);
      if (updateHistory && enabled && !onTourismPath) {
        const url = new URL(location.href);
        url.pathname = en ? '/en/tourism' : '/tourism';
        url.searchParams.delete('place');
        history.pushState(history.state, '', url);
      }
      if(updateHistory&&!enabled&&onTourismPath)history.replaceState(history.state,'',(en?'/en':'/')+location.search+location.hash);
      document.title=enabled?t('ინკლუზიური ტურიზმი | Inclusive Map','Inclusive tourism | Inclusive Map'):(document.body.dataset.mainPageTitle||'Inclusive Map');
      refreshIntegratedMode();
      if(open){window.switchDrawerView?.(enabled?'tourism':'places',{source:'map-mode'});window.togglePlacesDrawer?.(true);if(enabled)window.dispatchEvent(new Event('tourism-expand-list'));}
      if(!enabled)closeDetail();
    };
    window.addEventListener('popstate',()=>{
      if(!/^\/(?:en(?:\/)?)?$/.test(location.pathname)&&!/^\/(?:en\/)?tourism\/?$/.test(location.pathname))return;
      window.setTourismMode(/^\/(?:en\/)?tourism\/?$/.test(location.pathname),{updateHistory:false});
    });
    window.syncTourismAccountRole?.();
    modeButton.onclick=()=>window.setTourismMode(!window.tourismMapMode);
    document.getElementById('rail-btn-places')?.addEventListener('click',()=>window.setTourismMode(false,{open:false}));
    document.addEventListener('click',event=>{
      if(!window.tourismMapMode||!event.target.closest?.('#mobile-nav-toggle'))return;
      event.preventDefault();event.stopImmediatePropagation();
      window.switchDrawerView?.('tourism',{source:'tourism-list'});window.togglePlacesDrawer?.(true);window.dispatchEvent(new Event('tourism-expand-list'));
    },true);
  }
  const closeMenu = () => { document.body.classList.remove('tm-menu-opened'); document.getElementById('tm-menu-backdrop').hidden = true; document.getElementById('tm-menu-open').focus(); };
  if (!integrated) {
    document.getElementById('tm-menu-open').addEventListener('click', () => { document.body.classList.add('tm-menu-opened'); document.getElementById('tm-menu-backdrop').hidden = false; document.getElementById('tm-menu-close').focus(); });
    document.getElementById('tm-menu-close').addEventListener('click', closeMenu);
    document.getElementById('tm-menu-backdrop').addEventListener('click', closeMenu);
  }
  document.addEventListener('keydown', event => {
    if (photoLightbox) {
      if (event.key === 'Escape') { event.preventDefault(); closePhotoLightbox(); }
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); lightboxStep?.(event.key === 'ArrowLeft' ? -1 : 1); }
      else if (event.key === 'Tab') {
        const controls = [...photoLightbox.querySelectorAll('button:not([hidden])')];
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      return;
    }
    if (event.key !== 'Escape') return;
    if (!integrated && document.body.classList.contains('tm-menu-opened')) closeMenu();
    else if (!detail.hidden) closeDetail();
  });

  function closePhotoLightbox() {
    if (!photoLightbox) return;
    photoLightbox.remove();
    photoLightbox = null;
    lightboxStep = null;
    document.body.classList.remove('tm-photo-lightbox-open');
    if (detailOverlay) detailOverlay.inert = false;
    if (lightboxTrigger?.isConnected) lightboxTrigger.focus({ preventScroll: true });
    lightboxTrigger = null;
  }

  function closeDetail() {
    closePhotoLightbox();
    window.dispatchEvent(new Event('tourism-detail-closed'));
    detail.hidden = true;
    if (detailOverlay) detailOverlay.hidden = true;
    document.getElementById('drawer-view-tourism')?.classList.remove('tm-detail-open');
    selectedId = '';
    renderCards();
    results.scrollTop=detailListScroll;
    syncMarkers();
  }

  function selectPlace(place, fly = true) {
    if(detail.hidden)detailListScroll=results.scrollTop;
    if(integrated){window.setTourismMode?.(true,{open:false});window.switchDrawerView?.('tourism',{source:'tourism-detail'});window.togglePlacesDrawer?.(true);window.dispatchEvent(new Event('tourism-expand-list'));document.getElementById('drawer-view-tourism').classList.add('tm-detail-open');}
    closePhotoLightbox();
    selectedId = place.id;
    detail.hidden = false;
    if (detailOverlay) {
      detailOverlay.hidden = false;
      detailOverlay.querySelector('.tm-tourism-detail-panel').setAttribute('aria-label', name(place));
      const listRect = document.querySelector('.desktop-left-column').getBoundingClientRect();
      detailOverlay.style.setProperty('--tm-detail-left', `${Math.ceil(listRect.right)}px`);
      detailOverlay.style.setProperty('--tm-detail-width', `${Math.ceil(listRect.width)}px`);
    }
    const detailBack=detailOverlay?.querySelector('.tm-tourism-detail-back');if(detailBack){detailBack.setAttribute('aria-label',t('სიაში დაბრუნება','Back to list'));detailBack.innerHTML='<span>'+t('სიაში დაბრუნება','Back to list')+'</span>';detailBack.onclick=closeDetail;}
    const photos = Array.isArray(place.images) && place.images.length ? place.images : (place.image ? [{ url: place.image, source: place.imageSource || '' }] : []);
    detail.innerHTML = `
      ${photos.length ? `<div class="tm-gallery"><button type="button" class="tm-gallery-open" aria-label="${t('ფოტოს დიდად ნახვა', 'View photo larger')}"><img src="${esc(photos[0].url)}" alt="${esc(name(place))}" loading="lazy"></button>${photos.length > 1 ? `<button type="button" class="tm-gallery-prev" aria-label="${t('წინა ფოტო', 'Previous photo')}">${uiIcon('previous')}</button><span class="tm-gallery-count">1 / ${photos.length}</span><button type="button" class="tm-gallery-next" aria-label="${t('შემდეგი ფოტო', 'Next photo')}">${uiIcon('next')}</button>` : ''}</div>` : '<div class="tm-detail-image" aria-hidden="true">⌖</div>'}
      <div class="tm-detail-body">
        <div class="tm-detail-top"><span>${esc(category(place.category))}</span><button type="button" class="tm-detail-close" aria-label="${t('დახურვა', 'Close')}">${uiIcon('close')}</button></div>
        <h2>${esc(name(place))}</h2><div class="tm-detail-city">⌖ ${esc(city(place))}${regionOf(place) && regionOf(place) !== place.city ? ` · ${esc(region(place))}` : ''} · ${esc(t('საქართველო', 'Georgia'))}</div>
        <section class="tm-detail-about"><h3>${t('ადგილის შესახებ', 'About this place')}</h3><p>${esc(en ? place.description : (place.descriptionKa || place.description))}</p></section>
        <div class="tm-accessibility" data-accessibility="${esc(place.accessibility||'unknown')}"><strong>${t('ადაპტაციის სტატუსი', 'Accessibility status')}</strong><br>${esc(({
          accessible: t('ადაპტირებულია', 'Accessible'),
          partly_accessible: t('ნაწილობრივ ადაპტირებულია', 'Partly accessible'),
          not_accessible: t('არაადაპტირებულია', 'Not accessible')
        })[place.accessibility] || t('ადაპტაციის მონაცემები ჯერ გადამოწმებული არ არის.', 'Accessibility details have not been verified yet.'))}${(en ? place.accessibilityNote : (place.accessibilityNoteKa || place.accessibilityNote)) ? `<br>${esc(en ? place.accessibilityNote : (place.accessibilityNoteKa || place.accessibilityNote))}` : ''}</div>
      </div>`;
    detail.querySelector('.tm-detail-close').addEventListener('click', closeDetail);
    window.imvTourismEnhance?.(place, detail);
    if (photos.length) {
      let photoIndex = 0;
      const showPhoto = offset => {
        photoIndex = (photoIndex + offset + photos.length) % photos.length;
        detail.querySelector('.tm-gallery-open img').src = photos[photoIndex].url;
        if (photos.length > 1) detail.querySelector('.tm-gallery-count').textContent = `${photoIndex + 1} / ${photos.length}`;
        if (photoLightbox) {
          photoLightbox.querySelector('.tm-photo-stage img').src = photos[photoIndex].url;
          photoLightbox.querySelector('.tm-photo-stage img').alt = `${name(place)} · ${photoIndex + 1} / ${photos.length}`;
          photoLightbox.querySelector('.tm-photo-counter').textContent = `${photoIndex + 1} / ${photos.length}`;
          photoLightbox.querySelector('.tm-photo-source').textContent = photos[photoIndex].source || '';
        }
      };
      if (photos.length > 1) {
        detail.querySelector('.tm-gallery-prev').addEventListener('click', () => showPhoto(-1));
        detail.querySelector('.tm-gallery-next').addEventListener('click', () => showPhoto(1));
      }
      detail.querySelector('.tm-gallery-open').addEventListener('click', event => {
        closePhotoLightbox();
        lightboxTrigger = event.currentTarget;
        lightboxStep = showPhoto;
        photoLightbox = document.createElement('div');
        photoLightbox.className = 'tm-photo-lightbox';
        photoLightbox.setAttribute('role', 'dialog');
        photoLightbox.setAttribute('aria-modal', 'true');
        photoLightbox.setAttribute('aria-label', t('ფოტოების გალერეა', 'Photo gallery'));
        photoLightbox.innerHTML = `<div class="tm-photo-header"><strong>${esc(name(place))}</strong><button type="button" class="tm-photo-close" aria-label="${t('დახურვა', 'Close')}">${uiIcon('close')}</button></div><div class="tm-photo-stage"><img src="${esc(photos[photoIndex].url)}" alt="${esc(name(place))} · ${photoIndex + 1} / ${photos.length}">${photos.length > 1 ? `<button type="button" class="tm-photo-prev" aria-label="${t('წინა ფოტო', 'Previous photo')}">‹</button><button type="button" class="tm-photo-next" aria-label="${t('შემდეგი ფოტო', 'Next photo')}">›</button>` : ''}</div><div class="tm-photo-footer"><span class="tm-photo-source">${esc(photos[photoIndex].source || '')}</span><span class="tm-photo-counter">${photoIndex + 1} / ${photos.length}</span></div>`;
        document.body.appendChild(photoLightbox);
        document.body.classList.add('tm-photo-lightbox-open');
        if (detailOverlay) detailOverlay.inert = true;
        photoLightbox.querySelector('.tm-photo-close').addEventListener('click', closePhotoLightbox);
        photoLightbox.querySelector('.tm-photo-prev')?.addEventListener('click', () => showPhoto(-1));
        photoLightbox.querySelector('.tm-photo-next')?.addEventListener('click', () => showPhoto(1));
        photoLightbox.addEventListener('click', event => { if (event.target === photoLightbox) closePhotoLightbox(); });
        let touchX = null;
        photoLightbox.querySelector('.tm-photo-stage').addEventListener('touchstart', event => { touchX = event.changedTouches[0].clientX; }, { passive: true });
        photoLightbox.querySelector('.tm-photo-stage').addEventListener('touchend', event => { if (touchX !== null && Math.abs(event.changedTouches[0].clientX - touchX) > 45) showPhoto(event.changedTouches[0].clientX < touchX ? 1 : -1); touchX = null; }, { passive: true });
        photoLightbox.querySelector('.tm-photo-close').focus();
      });
    }
    renderCards();
    syncMarkers();
    if (fly && map) {
      const camera = { center: [place.lng, place.lat], zoom: Math.max(map.getZoom(), 15), essential: true };
      if (integrated && window.innerWidth > 768 && detailOverlay) {
        const canvas = map.getCanvas().getBoundingClientRect();
        const detailRight = detailOverlay.querySelector('.tm-tourism-detail-panel').getBoundingClientRect().right;
        const visibleCenter = (detailRight + canvas.right) / 2;
        camera.offset = [visibleCenter - (canvas.left + canvas.width / 2), 0];
      }
      if(integrated&&innerWidth<=768)camera.offset=[0,-Math.min(innerHeight*.22,170)];
      map.flyTo(camera);
    }
  }

  function filtered() {
    const query = search.value.trim().toLocaleLowerCase();
    return places.filter(place => (!window.imvPlaceInBounds || window.imvPlaceInBounds(place)) && (!regionSelect.value || regionOf(place) === regionSelect.value) && (!currentCategory || place.category === currentCategory) && (!query || [place.name, name(place), place.city, city(place), regionOf(place), region(place)].some(value => value.toLocaleLowerCase().includes(query))));
  }

  window.addEventListener('imv:map-area-search',()=>{visibleLimit=60;renderCards();syncMarkers();});

  const cardPin = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>';
  const cardAccessLabels = {
    accessible: t('ეტლით ხელმისაწვდომია', 'Wheelchair accessible'),
    partly_accessible: t('ნაწილობრივ ხელმისაწვდომია', 'Partly accessible'),
    not_accessible: t('ეტლით მიუწვდომელია', 'Not wheelchair accessible'),
  };

  function tourismCard(place) {
    const title = esc(name(place));
    const location = city(place);
    const categoryLabel = esc(category(place.category));
    const access = place.accessibility || 'unknown';
    const accessLabel = cardAccessLabels[access] || t('ხელმისაწვდომობა დასაზუსტებელია', 'Accessibility unconfirmed');
    return `<article class="tm-card-row">
      <button type="button" class="tm-card" data-id="${esc(place.id)}" aria-current="${selectedId === place.id}">
        <span class="tm-card-media">
          ${cardPin}
          ${place.image ? `<img src="${esc(place.image)}" alt="" loading="lazy" decoding="async">` : ''}
          <strong class="tm-card-photo-title">${title}</strong>
        </span>
        <span class="tm-card-content">
          <span class="tm-card-meta">
            <span class="tm-card-category" title="${categoryLabel}">${categoryLabel}</span>
            ${location ? `<span class="tm-card-city" title="${esc(location)}">${cardPin}<span>${esc(location)}</span></span>` : ''}
          </span>
          <strong>${title}</strong>
          <span class="tm-card-access" data-accessibility="${esc(access)}">${esc(accessLabel)}</span>
        </span>
      </button>
      <button type="button" class="tm-card-add" data-tour-card-add="${esc(place.id)}" data-place-title="${title}" disabled>+ ${t('ტურში დამატება','Add to tour')}</button>
    </article>`;
  }

  function renderCards() {
    const visible = filtered();
    count.textContent = t(`${visible.length} ადგილი`, `${visible.length} places`);
    results.innerHTML = visible.length
      ? `<div class="tm-card-grid">${visible.slice(0, visibleLimit).map(tourismCard).join('')}</div>`
        + (visible.length > visibleLimit ? `<button type="button" class="tm-more">${t('მეტის ნახვა', 'Show more')} · ${visible.length - visibleLimit}</button>` : '')
      : `<div class="tm-empty-state"><strong>${t('ადგილები ვერ მოიძებნა','No places found')}</strong><p>${t('შეცვალე ძიება ან გაასუფთავე ფილტრები.','Try a different search or clear the filters.')}</p><button type="button" data-tour-clear-search>${t('ძიების გასუფთავება','Clear search')}</button></div>`;
    results.querySelector('[data-tour-clear-search]')?.addEventListener('click',()=>{search.value='';const mobile=document.querySelector('.tm-header-search');if(mobile)mobile.value='';regionSelect.value='';currentCategory='';visibleLimit=60;renderFilters();renderCards();syncMarkers();(innerWidth<=768&&mobile?mobile:search).focus();});
    results.querySelectorAll('.tm-card').forEach(button => button.addEventListener('click', () => {
      const place = places.find(item => item.id === button.dataset.id);
      if (place) selectPlace(place);
    }));
    syncCardTourButtons();
    results.querySelectorAll('[data-tour-card-add]').forEach(button=>button.addEventListener('click',()=>window.addTourismPlaceToTour?.(button.dataset.tourCardAdd,false)));
    results.querySelector('.tm-more')?.addEventListener('click', () => { visibleLimit += 60; renderCards(); });
  }

  results.addEventListener('error', event => {
    if (event.target.matches('.tm-card-media img')) event.target.remove();
  }, true);

  function syncCardTourButtons(){
    results.querySelectorAll('[data-tour-card-add]').forEach(button=>{
      const added=!!window.isTourismPlaceInTour?.(button.dataset.tourCardAdd);
      button.disabled=added||typeof window.addTourismPlaceToTour!=='function';
      const label=added?t('ტურშია','In your tour'):t('ტურში დამატება','Add to tour');
      button.textContent=(added?'✓ ':'+ ')+label;
      button.classList.toggle('is-added',added);
      button.setAttribute('aria-label',label+' · '+button.dataset.placeTitle);
    });
  }
  window.addEventListener('tourism-tour-updated',syncCardTourButtons);

  function syncMarkers() {
    if(integrated){
      const visible=filtered();
      window.imvTourismMapPlaces=visible.map(place=>({id:Number(place.outingId),category:'tourism',lat:place.lat,lng:place.lng}));
      window.imvTourismSelectedPlaceId=Number(places.find(place=>place.id===selectedId)?.outingId)||null;
      if(typeof updateVisibleMarkers==='function')updateVisibleMarkers();
      return;
    }
    if (!mapLoaded || !map.getSource('tm-places')) return;
    map.getSource('tm-places').setData({ type: 'FeatureCollection', features: filtered().map(place => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [place.lng, place.lat] }, properties: { id: place.id } })) });
    if (map.getLayer('tm-selected-halo')) map.setFilter('tm-selected-halo', ['==', ['get', 'id'], selectedId]);
    if (map.getLayer('tm-selected-point')) map.setFilter('tm-selected-point', ['==', ['get', 'id'], selectedId]);
    map.setPaintProperty('tm-points', 'circle-color', ['case', ['==', ['get', 'id'], selectedId], '#cc4b0b', '#f47a24']);
    map.setPaintProperty('tm-points', 'circle-radius', integrated ? ['interpolate',['linear'],['zoom'],6,['case',['==',['get','id'],selectedId],13,6],12,['case',['==',['get','id'],selectedId],13,9]] : ['case',['==',['get','id'],selectedId],13,11]);
    map.setPaintProperty('tm-points', 'circle-stroke-width', ['case', ['==', ['get', 'id'], selectedId], 4, integrated ? 2 : 3]);
  }

  function renderFilters() {
    updateRegionOptions();
    const values = [...new Set(places.map(place => place.category))].sort();
    if(mobileCategorySelect){mobileCategorySelect.innerHTML=`<option value="">${t('ყველა ინტერესი','All interests')}</option>`+values.map(value=>`<option value="${esc(value)}">${esc(category(value))}</option>`).join('');mobileCategorySelect.value=currentCategory;}
    categories.innerHTML = [{ value:'', label:t('ყველა', 'All') }, ...values.map(value => ({ value, label:category(value) }))].map(item => `<button type="button" class="tm-chip" data-category="${esc(item.value)}" aria-pressed="${currentCategory === item.value}">${esc(item.label)}</button>`).join('');
    categories.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
      currentCategory = button.dataset.category;
      if(mobileCategorySelect)mobileCategorySelect.value=currentCategory;
      visibleLimit = 60;
      categories.querySelectorAll('button').forEach(chip => chip.setAttribute('aria-pressed', chip === button ? 'true' : 'false'));
      updateRegionOptions();
      renderCards(); syncMarkers();
    }));
  }

  function updateRegionOptions() {
    const query = search.value.trim().toLocaleLowerCase();
    const selected = regionSelect.value;
    const regions = [...new Set(places.filter(place =>
      (!currentCategory || place.category === currentCategory) &&
      (!query || [place.name, name(place), place.city, city(place), regionOf(place), region(place)].some(value => value.toLocaleLowerCase().includes(query)))
    ).map(regionOf).filter(Boolean))].sort((a, b) => (en ? a : regionNames[a] || a).localeCompare(en ? b : regionNames[b] || b, en ? 'en' : 'ka'));
    regionSelect.innerHTML = `<option value="">${t('ყველა რეგიონი', 'All regions')}</option>` + regions.map(value => `<option value="${esc(value)}">${esc(en ? value : regionNames[value] || value)}</option>`).join('');
    regionSelect.value = regions.includes(selected) ? selected : '';
  }

  function initMap() {
    if (integrated) {
      const panel = document.getElementById('drawer-view-tourism');
      const column = document.querySelector('.desktop-left-column');
      const syncParking=()=>{for(const id of ['tm-parking-points','tm-parking-labels'])if(map?.getLayer(id))map.setLayoutProperty(id,'visibility',window.tourismMapMode&&window.imvParkingPinsEnabled?'visible':'none');};
      window.addEventListener('imv:parking-pins-changed',syncParking);
      const applyMode = () => {
        const shouldOpen = !!window.tourismMapMode&&!(typeof currentUser!=='undefined'&&currentUser?.role==='volunteer');
        if (shouldOpen === tourismActive) return;
        tourismActive = shouldOpen;
        document.body.classList.toggle('tourism-active', shouldOpen);
        if (!mapLoaded) return;
        syncParking();
        if(typeof updateVisibleMarkers==='function')updateVisibleMarkers();
        if(!shouldOpen)closeDetail();
        window.dispatchEvent(new CustomEvent('tourism-mode', { detail: { active: shouldOpen } }));
      };
      refreshIntegratedMode = applyMode;
      new MutationObserver(applyMode).observe(panel, { attributes: true, attributeFilter: ['class'] });
      new MutationObserver(applyMode).observe(column, { attributes: true, attributeFilter: ['class'] });
      const setup = () => {
        if (!map || !map.isStyleLoaded() || map.getSource('tm-parking')) return;
        map.addSource('tm-parking',{type:'geojson',data:{type:'FeatureCollection',features:tourismParking.map(p=>({type:'Feature',geometry:{type:'Point',coordinates:[p.lng,p.lat]},properties:{}}))}});
        map.addLayer({id:'tm-parking-points',type:'circle',source:'tm-parking',layout:{visibility:'none'},paint:{'circle-color':'#e8560c','circle-radius':11,'circle-stroke-color':'#fff','circle-stroke-width':2}});
        map.addLayer({id:'tm-parking-labels',type:'symbol',source:'tm-parking',layout:{visibility:'none','text-field':'P','text-size':12,'text-allow-overlap':true},paint:{'text-color':'#fff'}});
        syncParking();
        mapLoaded = true;
        syncMarkers();
        window.dispatchEvent(new Event('tourism-map-ready'));
        if (tourismActive) {
          tourismActive = false;
          applyMode();
        }
      };
      const waitForMap = () => {
        if (window.map && typeof window.map.getSource === 'function') {
          map = window.map;
          map.on('style.load', setup);
          const waitForStyle = () => {
            if (map.getSource('tm-parking')) return;
            setup();
            if (!map.getSource('tm-parking')) setTimeout(waitForStyle, 250);
          };
          waitForStyle();
        } else setTimeout(waitForMap, 200);
      };
      waitForMap();
      applyMode();
      return;
    }
    if (typeof mapboxgl === 'undefined') { document.getElementById('tm-map').textContent = t('რუკა ვერ ჩაიტვირთა. ადგილების სია ხელმისაწვდომია.', 'Map could not load. The place list remains available.'); return; }
    mapboxgl.accessToken = 'pk.eyJ1IjoiaW5jbHVzaXZlaHViIiwiYSI6ImNtcm8xZXdsZDNlajkzMHNlaTE5eGVkc28ifQ.CEx4DWcpAsggvvRoIQj4xA';
    map = new mapboxgl.Map({ container: 'tm-map', style: 'mapbox://styles/mapbox/streets-v12', center: [43.5, 42.05], zoom: 6.4, attributionControl: true });
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'bottom-right');
    map.on('load', () => {
      map.addSource('tm-places', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'tm-points', type: 'circle', source: 'tm-places', paint: { 'circle-color': '#f47a24', 'circle-radius': 11, 'circle-stroke-width': 3, 'circle-stroke-color': '#fff' } });
      map.addLayer({ id: 'tm-point-centers', type: 'circle', source: 'tm-places', paint: { 'circle-color': '#fff', 'circle-radius': 3 } });
      const openPoint = event => {
        const feature = event.features?.[0];
        const place = places.find(item => item.id === feature?.properties?.id);
        if (place) selectPlace(place, false);
      };
      map.on('click', 'tm-points', openPoint);
      map.on('click', 'tm-point-centers', openPoint);
      for (const layer of ['tm-points', 'tm-point-centers']) {
        map.on('mouseenter', layer, () => { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', layer, () => { map.getCanvas().style.cursor = ''; });
      }
      mapLoaded = true;
      syncMarkers();
    });
  }

  if (window.tourismMapMode || /^\/(?:en\/)?tourism\/?$/.test(location.pathname)) startTourismLoad?.();
  tourismRequested.then(() => fetch('/tourism-data.php', { cache: 'no-cache' })).then(response => {
    if (!response.ok) throw new Error('Tourism data unavailable');
    return response.json();
  }).then(data => {
    cityKa = data.cityNamesKa || {};
    const regionData = data.regionsData || {};
    regionNames = regionData.regions || {};
    regionByCity = regionData.cityRegions || {};
    places = Array.isArray(data.places) ? data.places : [];
    window.imvTourismReviewPlaces=places;
    tourismParking=(data.infrastructure||[]).filter(p=>p.kind==='parking'&&p.wheelchair);
    window.openTourismPlaceById = (id,fly=true) => {
      const place = places.find(item => item.id === id || Number(item.outingId) === Number(id) || Number(item.legacyOutingId) === Number(id));
      if (!place) return;
      window.switchDrawerView?.('tourism', 'open');
      window.togglePlacesDrawer?.(true);
      selectPlace(place,fly);
    };
    document.getElementById('tm-total').textContent = String(places.length);
    renderFilters(); renderCards(); initMap();
    import('/assets/js/tourism-journey.js?v=20261201-tour-action-layout').then(module => module.initTourismJourney({
      en,t,esc,name,city,region,regionOf,places,filtered,selectPlace,closeDetail,refreshMode:()=>refreshIntegratedMode(),
      infrastructure:data.infrastructure || [],barriers:data.barriers || [],barriersAvailable:data.barriersAvailable,
      get map() { return map; }
    })).then(() => { if(pendingTourismPlan){const plan=pendingTourismPlan;pendingTourismPlan=null;window.openTourismSavedPlan(plan);}else if(selectedId) selectPlace(places.find(place=>place.id===selectedId),false); }).catch(() => {
      const note=document.createElement('p');note.className='tm-tour-warning';note.textContent=t('ტურის დამგეგმავი ვერ ჩაიტვირთა. განაახლე გვერდი.','The tour planner could not load. Please refresh.');document.querySelector('.tm-integrated-intro')?.append(note);
    });
    search.addEventListener('input', () => { visibleLimit = 60; updateRegionOptions(); renderCards(); syncMarkers(); });
    regionSelect.addEventListener('change', () => { visibleLimit = 60; renderCards(); syncMarkers(); });
  }).catch(() => { results.innerHTML = `<p class="tm-empty">${t('ადგილების ჩატვირთვა ვერ მოხერხდა.', 'Places could not be loaded.')}</p>`; });
})();
