(function(){
function init(){
 if(innerWidth>768||document.getElementById('active-mobile-map-header'))return;
 var search=document.getElementById('mobile-search-target');if(!search)return;
 var en=document.documentElement.lang==='en';
 var header=document.createElement('header');header.id='active-mobile-map-header';header.className='active-mobile-map-header';
 header.innerHTML='<a class="ammh-logo" href="/" aria-label="Inclusive Maps"><img src="/images/inclusivemap-mark-20261112.webp" alt="Inclusive Maps"></a><div class="ammh-search-slot"></div><button class="ammh-more" type="button" aria-label="მეტი"><span class="material-symbols-rounded">menu</span></button><div class="ammh-menu"><button data-a="projects"><span class="material-symbols-rounded">diversity_3</span> პროექტები</button><button data-a="ge">🇬🇪 ქართული</button><button data-a="en">🇬🇧 English</button><button data-a="theme"><span class="material-symbols-rounded">dark_mode</span> თემა</button><button data-a="add"><span class="material-symbols-rounded">business_center</span> ბიზნესისთვის</button></div>';
 document.body.appendChild(header);header.querySelector('.ammh-search-slot').appendChild(search);
 if(en){
  header.querySelector('.ammh-logo').href='/en';
  header.querySelector('.ammh-more').setAttribute('aria-label','More');
  [['projects','Projects'],['theme','Theme'],['add','For businesses']].forEach(function(item){var button=header.querySelector('[data-a="'+item[0]+'"]');if(button&&button.lastChild)button.lastChild.textContent=' '+item[1]});
 }
 var searchInput=search.querySelector('#search-input');
 if(searchInput){
  searchInput.placeholder=' ';
  searchInput.setAttribute('aria-label',document.documentElement.lang==='en'?'Find accessible places':'მოიძიე შშმ პირთათვის ადაპტირებული ობიექტები');
  var searchHint=document.createElement('span');
  searchHint.className='ammh-search-hint';
  searchHint.textContent=en?'Accessible place':'მოიძიე შშმპ ადაპტირებული ობიექტი';
  searchInput.insertAdjacentElement('afterend',searchHint);
 }
 var mapSearchHint=document.createElement('div');
 mapSearchHint.id='mobile-search-map-hint';mapSearchHint.className='ammh-search-map-hint';mapSearchHint.hidden=true;
 mapSearchHint.textContent=en?'As you type, only matching pins remain on the map.':'ჩაწერისას რუკაზე მხოლოდ ძიების შესაბამისი პინები დარჩება.';
 header.appendChild(mapSearchHint);
 header.addEventListener('focusin',function(event){
  if(!event.target.matches('#search-input,#tm-header-search'))return;
  header.classList.add('ammh-search-expanded');
  mapSearchHint.hidden=false;
  event.target.setAttribute('aria-describedby',mapSearchHint.id);
 });
 header.addEventListener('focusout',function(event){if(event.target.matches('#search-input,#tm-header-search'))mapSearchHint.hidden=true});
 document.addEventListener('pointerdown',function(event){if(!event.target.closest('#active-mobile-map-header .ammh-search-slot'))header.classList.remove('ammh-search-expanded')});
 header.addEventListener('focusout',function(){setTimeout(function(){if(!header.querySelector('.ammh-search-slot').contains(document.activeElement))header.classList.remove('ammh-search-expanded')},0)});
 var menu=header.querySelector('.ammh-menu'),menuToggle=header.querySelector('.ammh-more');
 var navigation=document.createElement('div');navigation.className='ammh-nav-overlay';navigation.hidden=true;
 document.body.appendChild(navigation);navigation.appendChild(menu);
 menu.id='mobile-site-navigation';menu.setAttribute('role','dialog');menu.setAttribute('aria-modal','true');menu.setAttribute('aria-label',en?'Main menu':'მთავარი მენიუ');menu.tabIndex=-1;
 menuToggle.setAttribute('aria-controls',menu.id);menuToggle.setAttribute('aria-expanded','false');menuToggle.setAttribute('aria-haspopup','dialog');menuToggle.setAttribute('aria-label',en?'Open menu':'მენიუს გახსნა');
 var menuTimer,menuInert=[],previousOverflow='',menuFocus;
 function closeMenu(restore){
  if(navigation.hidden)return;
  menu.classList.remove('open');navigation.classList.remove('is-open');menuToggle.setAttribute('aria-expanded','false');
  menuInert.forEach(function(item){item[0].inert=item[1]});menuInert=[];document.body.style.overflow=previousOverflow;
  if(restore!==false&&menuFocus&&menuFocus.isConnected)menuFocus.focus({preventScroll:true});
  clearTimeout(menuTimer);menuTimer=setTimeout(function(){if(!menu.classList.contains('open'))navigation.hidden=true},220);
 }
 function openMenu(){
  if(typeof window.syncMobileMenuAuth==='function')window.syncMobileMenuAuth();
  if(!navigation.hidden&&menu.classList.contains('open'))return;
  clearTimeout(menuTimer);menuFocus=document.activeElement;previousOverflow=document.body.style.overflow;
  document.body.style.overflow='hidden';navigation.hidden=false;
  menuInert=[].filter.call(document.body.children,function(el){return el!==navigation}).map(function(el){var state=el.inert;el.inert=true;return [el,state]});
  menuToggle.setAttribute('aria-expanded','true');
  requestAnimationFrame(function(){navigation.classList.add('is-open');menu.classList.add('open');menu.querySelector('[data-menu-close]').focus({preventScroll:true})});
 }
 menuToggle.onclick=function(e){e.stopPropagation();openMenu()};
 navigation.addEventListener('click',function(e){if(e.target===navigation)closeMenu()});
 menu.addEventListener('keydown',function(e){
  if(e.key==='Escape'){e.preventDefault();closeMenu();return;}
  if(e.key!=='Tab')return;
  var focusable=[].filter.call(menu.querySelectorAll('button:not([disabled]),a[href],input,select,[tabindex="0"]'),function(el){return el.getClientRects().length>0});
  var first=focusable[0],last=focusable[focusable.length-1];
  if(e.shiftKey&&(document.activeElement===first||document.activeElement===menu)){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
 });
 new MutationObserver(function(){if(navigation.classList.contains('is-open')&&!menu.classList.contains('open'))closeMenu(false)}).observe(menu,{attributes:true,attributeFilter:['class']});
 var swipeStart;
 menu.addEventListener('touchstart',function(e){var t=e.touches[0];swipeStart={x:t.clientX,y:t.clientY}},{passive:true});
 menu.addEventListener('touchend',function(e){if(!swipeStart)return;var t=e.changedTouches[0],dx=t.clientX-swipeStart.x,dy=t.clientY-swipeStart.y;if(dx>75&&dx>Math.abs(dy)*1.5)closeMenu();swipeStart=null},{passive:true});
 addEventListener('resize',function(){if(innerWidth>768)closeMenu(false)},{passive:true});
 menu.addEventListener('click',function(e){if(e.target.closest('.mqc2-guide,[data-scanner],[data-open-outings],[data-onboarding]'))closeMenu(false)},true);
 menu.onclick=function(e){
  var x=e.target.closest('[data-a]');if(!x)return;var a=x.dataset.a;closeMenu(false);
  if(a==='projects'&&typeof window.openCommunityProjects==='function')window.openCommunityProjects();
  if(a==='statistics')window.switchDrawerView?.('statistics',{source:'mobile-menu'});
  if(a==='places'&&typeof window.switchDrawerView==='function')window.switchDrawerView('places',{source:'mobile-menu'});
  if(a==='tourism'){if(typeof window.setTourismMode==='function')window.setTourismMode(true);else window.switchDrawerView?.('tourism',{source:'mobile-menu'});}
  if((a==='ge'||a==='en')&&typeof switchLanguage==='function')switchLanguage(a);
  if(a==='theme'&&typeof toggleTheme==='function'){toggleTheme();menuToggle.focus({preventScroll:true})}
  if(a==='add')window.open(en?'/en/business':'/business','_blank','noopener,noreferrer');
 };
 var row=document.createElement('div');row.id='mobile-quick-controls-v2';row.className='mobile-quick-controls-v2';
 row.innerHTML=`<button type="button" class="mqc2-vol"><span class="mqc2-icon heart" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg></span><span class="mqc2-label">მოხალისე</span><span class="mqc2-switch" aria-hidden="true"><i></i></span></button>
 <div class="mqc2-tools" role="group" aria-label="რუკის ხელსაწყოები">
  <button type="button" class="mqc2-guide" aria-expanded="false"><svg fill="currentColor" aria-hidden="true" data-icon="book-open" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 576 512"><!--! Font Awesome Free 6.7.2 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free (Icons: CC BY 4.0, Fonts: SIL OFL 1.1, Code: MIT License) Copyright 2024 Fonticons, Inc. --><path d="M249.6 471.5c10.8 3.8 22.4-4.1 22.4-15.5l0-377.4c0-4.2-1.6-8.4-5-11C247.4 52 202.4 32 144 32C93.5 32 46.3 45.3 18.1 56.1C6.8 60.5 0 71.7 0 83.8L0 454.1c0 11.9 12.8 20.2 24.1 16.5C55.6 460.1 105.5 448 144 448c33.9 0 79 14 105.6 23.5zm76.8 0C353 462 398.1 448 432 448c38.5 0 88.4 12.1 119.9 22.6c11.3 3.8 24.1-4.6 24.1-16.5l0-370.3c0-12.1-6.8-23.3-18.1-27.6C529.7 45.3 482.5 32 432 32c-58.4 0-103.4 20-123 35.6c-3.3 2.6-5 6.8-5 11L304 456c0 11.4 11.7 19.3 22.4 15.5z"/></svg><span class="mqc2-label">როგორ მუშაობს</span><span class="material-symbols-rounded mqc2-chevron" aria-hidden="true">expand_more</span></button>
  <button type="button" class="mqc2-scanner" aria-expanded="false"><svg fill="currentColor" aria-hidden="true" data-icon="camera" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><!--! Font Awesome Free 6.7.2 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free (Icons: CC BY 4.0, Fonts: SIL OFL 1.1, Code: MIT License) Copyright 2024 Fonticons, Inc. --><path d="M149.1 64.8L138.7 96 64 96C28.7 96 0 124.7 0 160L0 416c0 35.3 28.7 64 64 64l384 0c35.3 0 64-28.7 64-64l0-256c0-35.3-28.7-64-64-64l-74.7 0L362.9 64.8C356.4 45.2 338.1 32 317.4 32L194.6 32c-20.7 0-39 13.2-45.5 32.8zM256 192a96 96 0 1 1 0 192 96 96 0 1 1 0-192z"/></svg><span class="mqc2-label">სკანერი</span></button>
  <button type="button" class="mqc2-assistant" aria-expanded="false"><svg fill="currentColor" aria-hidden="true" data-icon="headset" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><!--! Font Awesome Free 6.7.2 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free (Icons: CC BY 4.0, Fonts: SIL OFL 1.1, Code: MIT License) Copyright 2024 Fonticons, Inc. --><path d="M256 48C141.1 48 48 141.1 48 256l0 40c0 13.3-10.7 24-24 24s-24-10.7-24-24l0-40C0 114.6 114.6 0 256 0S512 114.6 512 256l0 144.1c0 48.6-39.4 88-88.1 88L313.6 488c-8.3 14.3-23.8 24-41.6 24l-32 0c-26.5 0-48-21.5-48-48s21.5-48 48-48l32 0c17.8 0 33.3 9.7 41.6 24l110.4 .1c22.1 0 40-17.9 40-40L464 256c0-114.9-93.1-208-208-208zM144 208l16 0c17.7 0 32 14.3 32 32l0 112c0 17.7-14.3 32-32 32l-16 0c-35.3 0-64-28.7-64-64l0-48c0-35.3 28.7-64 64-64zm224 0c35.3 0 64 28.7 64 64l0 48c0 35.3-28.7 64-64 64l-16 0c-17.7 0-32-14.3-32-32l0-112c0-17.7 14.3-32 32-32l16 0z"/></svg><span class="mqc2-label">ასისტენტი</span></button>
 </div><div class="mqc2-guide-panel"><button class="mqc2-panel-close" type="button"><span class="material-symbols-rounded">close</span></button><strong>ინკლუზიური რუკის გზამკვლევი</strong><p>მოძებნეთ ადაპტირებული ადგილები, გამოიყენეთ ფილტრები ან მოითხოვეთ მოხალისე მეგზური დანიშნულების ადგილამდე მისასვლელად.</p><button class="mqc2-learn" type="button">გაიგე მეტი</button></div><div class="mqc2-scanner-panel"><button class="mqc2-scanner-close" type="button" aria-label="დახურვა"><span class="material-symbols-rounded">close</span></button><strong>სკანერის რეჟიმები</strong><button type="button" data-scanner="scanner"><span class="material-symbols-rounded">photo_camera</span>AI სკანერი</button><button type="button" data-scanner="barrier"><span class="material-symbols-rounded">warning</span>შეატყობინე ბარიერი</button></div>`;
 document.body.appendChild(row);
 var vol=row.querySelector('.mqc2-vol'),guide=row.querySelector('.mqc2-guide'),panel=row.querySelector('.mqc2-guide-panel'),scannerButton=row.querySelector('.mqc2-scanner'),scannerPanel=row.querySelector('.mqc2-scanner-panel'),assistantButton=row.querySelector('.mqc2-assistant'),check=document.getElementById('rail-vol-toggle-checkbox');
 if(en){
  vol.querySelector('.mqc2-label').textContent='Volunteer';
  row.querySelector('.mqc2-tools').setAttribute('aria-label','Map tools');
  guide.querySelector('.mqc2-label').textContent='How it works';
  scannerButton.querySelector('.mqc2-label').textContent='Scanner';
  assistantButton.querySelector('.mqc2-label').textContent='Assistant';
  panel.querySelector('strong').textContent='Inclusive Map guide';
  panel.querySelector('p').textContent='Find accessible places, use filters, or request a volunteer companion to help you reach your destination.';
  panel.querySelector('.mqc2-learn').textContent='Learn more';
  scannerPanel.querySelector('.mqc2-scanner-close').setAttribute('aria-label','Close');
  scannerPanel.querySelector('strong').textContent='Scanner modes';
  scannerPanel.querySelector('[data-scanner="scanner"]').lastChild.textContent='AI Scanner';
  scannerPanel.querySelector('[data-scanner="barrier"]').lastChild.textContent='Report a barrier';
 }
 [guide,scannerButton,assistantButton].forEach(function(button){var label=button.querySelector('.mqc2-label').textContent;button.setAttribute('aria-label',label);button.title=label});
 var mobileFormFocus=false;
 function syncMobileShellBounds(force){
  if(innerWidth>768||(mobileFormFocus&&force!==true))return;
  var headerRect=header.getBoundingClientRect();
  var rowStyle=getComputedStyle(row);
  var gap=parseFloat(rowStyle.columnGap||rowStyle.gap)||7;
  row.style.setProperty('top',(headerRect.bottom+gap)+'px','important');
  requestAnimationFrame(function(){
   var rowRect=row.getBoundingClientRect();
   var dock=document.querySelector('.mobile-nav-bar');
   var dockRect=dock?dock.getBoundingClientRect():null;
   var bottomGap=dockRect&&dockRect.height>0?Math.max(0,innerHeight-dockRect.top):64;
   document.documentElement.style.setProperty('--mobile-shell-gap',gap+'px');
   document.documentElement.style.setProperty('--mobile-shell-window-top',(Math.max(headerRect.bottom,rowRect.bottom)+gap)+'px');
   document.documentElement.style.setProperty('--mobile-shell-window-bottom',bottomGap+'px');
  });
 }
 syncMobileShellBounds();
 addEventListener('resize',syncMobileShellBounds,{passive:true});
 addEventListener('orientationchange',syncMobileShellBounds,{passive:true});
 window.addEventListener('tourism-mode',syncMobileShellBounds);
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(syncMobileShellBounds).observe(row);
 // Reuse actual window visibility, including lazily mounted dialogs and nested windows.
 // Keep the map tools mounted so their selected states survive opening a window.
 var windowSelector='.drawer-view,.scanner-modal-overlay,.modal-overlay,#place-details-overlay,dialog,[role="dialog"],#ai-chat-panel';
 var windowFrame=null;
 function syncMapWindowTools(){
  windowFrame=null;
  var open=innerWidth<=768&&Array.from(document.querySelectorAll(windowSelector)).some(function(element){
   if(element.hidden||element.getAttribute('aria-hidden')==='true'||!element.getClientRects().length)return false;
   if(element.classList.contains('drawer-view')){
    var column=element.closest('.desktop-left-column');
    if(!element.classList.contains('active')||column?.classList.contains('drawer-closed'))return false;
    if(element.id==='drawer-view-places'&&document.getElementById('sidebar')?.classList.contains('maps-hidden'))return false;
   }
   var style=getComputedStyle(element);
   return style.display!=='none'&&style.visibility!=='hidden';
  });
  if(document.body.classList.contains('mobile-map-window-open')!==open){
   document.body.classList.toggle('mobile-map-window-open',open);
   syncMobileShellBounds(true);
  }
 }
 function scheduleMapWindowTools(){
  if(windowFrame===null)windowFrame=requestAnimationFrame(syncMapWindowTools);
 }
 new MutationObserver(function(records){
  if(records.some(function(record){
   if(record.type==='attributes')return record.target===document.body||record.target.matches(windowSelector)||!!record.target.querySelector(windowSelector);
   return Array.from(record.addedNodes).concat(Array.from(record.removedNodes)).some(function(node){return node.nodeType===1&&(node.matches(windowSelector)||!!node.querySelector(windowSelector));});
  }))scheduleMapWindowTools();
 }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','hidden','open','aria-hidden']});
 addEventListener('resize',scheduleMapWindowTools,{passive:true});
 scheduleMapWindowTools();
 if(window.visualViewport){visualViewport.addEventListener('resize',syncMobileShellBounds,{passive:true});visualViewport.addEventListener('scroll',syncMobileShellBounds,{passive:true})}
 setTimeout(syncMobileShellBounds,350);
 setTimeout(syncMobileShellBounds,900);
 function getVolunteerState(){return typeof isVolunteerMode!=='undefined'?!!isVolunteerMode:!!(check&&check.checked)}
 function sync(){var on=getVolunteerState();if(check&&check.checked!==on)check.checked=on;vol.classList.toggle('active',on);vol.setAttribute('aria-pressed',on?'true':'false');vol.setAttribute('aria-label',en?'Volunteer mode':'მოხალისის რეჟიმი')}
 window.syncMobileVolunteerControl=sync;
 sync();if(check)check.addEventListener('change',sync);
 vol.onclick=function(){var next=!getVolunteerState();if(typeof toggleVolunteerMode==='function'){Promise.resolve(toggleVolunteerMode(next)).finally(sync)}else{if(check)check.checked=next;sync()}};
 function closeGuide(){panel.classList.remove('open');guide.classList.remove('active');guide.setAttribute('aria-expanded','false');guide.querySelector('.mqc2-chevron').textContent='expand_more'}
 function closeScannerPicker(){scannerPanel.classList.remove('open');scannerButton.classList.remove('active');scannerButton.setAttribute('aria-expanded','false')}
 guide.setAttribute('aria-haspopup','dialog');
 guide.onclick=function(){closeGuide();closeScannerPicker();if(typeof window.openInclusiveOnboarding==='function'){window.openInclusiveOnboarding();guide.classList.add('active');guide.setAttribute('aria-expanded','true');var walkthrough=document.getElementById('inclusive-onboarding');if(walkthrough)walkthrough.addEventListener('close',closeGuide,{once:true})}};
 scannerButton.onclick=function(){var opening=!scannerPanel.classList.contains('open');closeGuide();if(opening){scannerPanel.classList.add('open');scannerButton.classList.add('active');scannerButton.setAttribute('aria-expanded','true')}else closeScannerPicker()};
 function syncAssistantButton(){var aiPanel=document.getElementById('ai-chat-panel');var open=!!(aiPanel&&aiPanel.classList.contains('active'));assistantButton.classList.toggle('active',open);assistantButton.setAttribute('aria-expanded',open?'true':'false')}
 assistantButton.onclick=function(){closeGuide();closeScannerPicker();if(typeof toggleAiChat==='function')toggleAiChat();syncAssistantButton()};
 var aiPanel=document.getElementById('ai-chat-panel');if(aiPanel){new MutationObserver(syncAssistantButton).observe(aiPanel,{attributes:true,attributeFilter:['class','style']});syncAssistantButton()}
 row.querySelector('.mqc2-panel-close').onclick=closeGuide;
 row.querySelector('.mqc2-scanner-close').onclick=closeScannerPicker;
 scannerPanel.onclick=function(e){var choice=e.target.closest('[data-scanner]');if(!choice)return;closeScannerPicker();if(typeof triggerScannerOption==='function')triggerScannerOption(choice.dataset.scanner)};
 row.querySelector('.mqc2-learn').onclick=function(){
  closeGuide();
  if(typeof openDockModal==='function')openDockModal('dock-modal-about');
 };
 // Reuse existing guide/scanner actions inside the mobile navigation drawer.
 var legacyPlans=menu.querySelector('[data-open-outings]');
 var menuItems={};menu.querySelectorAll('[data-a]').forEach(function(button){menuItems[button.dataset.a]=button});
 menu.innerHTML='<div class="ammh-nav-heading"><img class="ammh-nav-brand-mark" src="/images/inclusivemap-mark-20261112.webp" alt="Inclusive Map"><button type="button" data-menu-close aria-label="'+(en?'Close menu':'მენიუს დახურვა')+'"><span class="material-symbols-rounded" aria-hidden="true">close</span></button></div><div class="ammh-nav-scroll"><div class="ammh-nav-section ammh-nav-main"><p class="ammh-nav-caption">'+(en?'Explore':'აღმოაჩინე')+'</p></div><div class="ammh-nav-section ammh-nav-tools"><p class="ammh-nav-caption">'+(en?'Tools':'ხელსაწყოები')+'</p></div></div><div class="ammh-nav-footer"><p class="ammh-nav-caption">'+(en?'Language':'ენა')+'</p><div class="ammh-nav-languages"></div><div class="ammh-nav-theme"></div></div>';
 var flags=window.siteConfig&&window.siteConfig.features||{},mainLinks=menu.querySelector('.ammh-nav-main'),tools=menu.querySelector('.ammh-nav-tools');
 var placesButton=document.createElement('button');placesButton.type='button';placesButton.dataset.a='places';placesButton.innerHTML='<span class="material-symbols-rounded" aria-hidden="true">location_on</span><span>'+(en?'Accessible places':'ადაპტირებული ობიექტები')+'</span>';mainLinks.appendChild(placesButton);
 if(legacyPlans)mainLinks.appendChild(legacyPlans);
 if(flags.projects!==false)mainLinks.appendChild(menuItems.projects);
 var tourismButton=document.createElement('button');tourismButton.type='button';tourismButton.dataset.a='tourism';tourismButton.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z"/></svg><span>'+(en?'Inclusive tourism':'ინკლუზიური ტურიზმი')+'</span>';mainLinks.appendChild(tourismButton);
 mainLinks.appendChild(menuItems.add);
 if(flags.onboarding!==false){guide.setAttribute('data-onboarding','true');guide.querySelector('.mqc2-label').textContent=en?'Map guide':'გზამკვლევი';guide.setAttribute('aria-label',en?'Map guide':'გზამკვლევი');guide.title=en?'Map guide':'გზამკვლევი';tools.appendChild(guide)}
 if(flags.scanner!==false)tools.appendChild(scannerPanel);
 if(flags.onboarding===false&&flags.scanner===false)tools.hidden=true;
 menu.querySelector('.ammh-nav-languages').append(menuItems.ge,menuItems.en);
 menuItems[en?'en':'ge'].setAttribute('aria-current','true');
 menu.querySelector('.ammh-nav-theme').appendChild(menuItems.theme);
 menu.querySelector('[data-menu-close]').onclick=function(){closeMenu()};
 var menuAuth=document.createElement('button');menuAuth.type='button';menuAuth.className='ammh-nav-auth';
 menu.querySelector('[data-menu-close]').before(menuAuth);
 window.syncMobileMenuAuth=function(){
  var user=typeof currentUser!=='undefined'?currentUser:null,label=en?(user?'My profile':'Login'):(user?'ჩემი პროფილი':'შესვლა');
  menuAuth.replaceChildren();menuAuth.classList.toggle('has-user',!!user);menuAuth.setAttribute('aria-label',label);menuAuth.title=label;
  if(user){
   var avatar=document.createElement('img'),url=String(user.avatar||'').trim();
   try{var parsed=new URL(url,location.origin);if(!url||!['https:','http:'].includes(parsed.protocol))url='/images/default-avatar.svg';}catch(e){url='/images/default-avatar.svg'}
   avatar.src=url;avatar.alt='';avatar.onerror=function(){avatar.onerror=null;avatar.src='/images/default-avatar.svg'};menuAuth.appendChild(avatar);
  }else menuAuth.textContent=label;
 };
 menuAuth.onclick=function(){closeMenu(false);if(typeof currentUser!=='undefined'&&currentUser){if(typeof openCabinetModal==='function')openCabinetModal()}else if(typeof openAuthModal==='function')openAuthModal()};
 window.syncMobileMenuAuth();
 new MutationObserver(function(){
  [].slice.call(menu.children).forEach(function(node){
   if(node.matches('[data-open-outings]'))placesButton.insertAdjacentElement('afterend',node);
   else if(node.matches('[data-onboarding]'))node.remove();
  });
 }).observe(menu,{childList:true});
 row.classList.add('mqc2-menu-tools-moved');
 function mountInlineMapControls(){
  var parking=document.getElementById('map-parking-toggle'),sensory=document.querySelector('.sensory-control');
  if(innerWidth<=768){
   if(parking&&parking.parentElement!==row){parking.setAttribute('aria-label',en?'Accessible parking':'შშმპ პარკირება');row.appendChild(parking)}
   if(sensory&&sensory.parentElement!==row)row.appendChild(sensory);
   var height=vol.getBoundingClientRect().height;
   if(height)row.style.setProperty('--mqc2-button-height',height+'px');
  }else{
   if(parking&&parking.parentElement===row)document.body.appendChild(parking);
   if(sensory&&sensory.parentElement===row)document.body.appendChild(sensory);
  }
 }
 new MutationObserver(mountInlineMapControls).observe(document.body,{childList:true});
 new ResizeObserver(mountInlineMapControls).observe(vol);
 addEventListener('resize',mountInlineMapControls,{passive:true});
 mountInlineMapControls();

 if(typeof window.imvPositionMapTools==='function')window.imvPositionMapTools();
 // Keep the mobile shell fixed while the on-screen keyboard is active.
 var textFieldSelector='input[type="text"],input[type="email"],input[type="password"],input[type="search"],input[type="tel"],input[type="url"],input[type="number"],input[type="date"],input[type="time"],input[type="datetime-local"],input[type="month"],input:not([type]),textarea,select,[contenteditable="true"]';
 function isTextField(el){return !!(el&&el.closest&&el.closest(textFieldSelector))}
 function lockFocusZoom(){
  if(innerWidth>768)return;
  mobileFormFocus=true;
 }
 function restoreUserZoom(){
  setTimeout(function(){
   if(isTextField(document.activeElement))return;
   mobileFormFocus=false;
   requestAnimationFrame(syncMobileShellBounds);
   setTimeout(syncMobileShellBounds,300);
  },120);
 }
 document.addEventListener('touchstart',function(e){if(isTextField(e.target))lockFocusZoom()},{capture:true,passive:true});
 document.addEventListener('pointerdown',function(e){if(isTextField(e.target))lockFocusZoom()},{capture:true,passive:true});
 document.addEventListener('focusin',function(e){if(isTextField(e.target))lockFocusZoom()});
 document.addEventListener('focusout',restoreUserZoom);

 // Open Saved as its own mobile window; tapping the same dock item closes it.
 window.openMobileSavedPlaces=function(event){
  if(event&&typeof event.preventDefault==='function')event.preventDefault();
  var sidebar=document.getElementById('sidebar');
  var column=document.querySelector('.desktop-left-column');
  var savedView=document.getElementById('drawer-view-saved');
  var companionView=document.getElementById('drawer-view-companion');
  var routeView=document.getElementById('drawer-view-navigator');
  var savedOpen=!!(savedView&&savedView.classList.contains('mobile-dock-window-open'));
  if(savedOpen){
   savedView.classList.remove('mobile-dock-window-open','active');
   if(typeof toggleMobileView==='function')toggleMobileView(true);
   else if(sidebar)sidebar.classList.add('maps-hidden');
   if(column)column.classList.add('drawer-closed');
   setTimeout(function(){if(typeof window.syncMobileDockPill==='function')window.syncMobileDockPill(document.getElementById('mobile-nav-toggle'))},30);
   return;
  }
  if(companionView)companionView.classList.remove('mobile-dock-window-open');
  if(routeView)routeView.classList.remove('mobile-dock-window-open');
  if(typeof toggleMobileView==='function')toggleMobileView(true);
  else if(sidebar)sidebar.classList.add('maps-hidden');
  if(column)column.classList.remove('drawer-closed');
  if(typeof switchDrawerView==='function')switchDrawerView('saved',{source:'mobile-dock'});
  else{
   document.querySelectorAll('.drawer-view').forEach(function(view){view.classList.remove('active')});
   if(savedView)savedView.classList.add('active');
  }
  if(savedView)savedView.classList.add('mobile-dock-window-open','active');
  function refreshSaved(){if(typeof window.renderSavedPlacesList==='function')window.renderSavedPlacesList('drawer-saved-places-list')}
  requestAnimationFrame(refreshSaved);setTimeout(refreshSaved,250);
 };

 // Use the scanner's former dock position for the companion service.
 window.closeMobileCompanion=function(){
  window.companionMapPickActive=false;
  var view=document.getElementById('drawer-view-companion');
  var column=document.querySelector('.desktop-left-column');
  if(view)view.classList.remove('mobile-dock-window-open','active');
  if(column)column.classList.add('drawer-closed');
  if(typeof window.syncMobileDockPill==='function')window.syncMobileDockPill(document.getElementById('mobile-nav-toggle'));
 };

 window.closeMobileRoute=function(){
  var view=document.getElementById('drawer-view-navigator');
  var column=document.querySelector('.desktop-left-column');
  if(view)view.classList.remove('mobile-dock-window-open','active');
  if(column)column.classList.add('drawer-closed');
  if(typeof window.syncMobileDockPill==='function')window.syncMobileDockPill(document.getElementById('mobile-nav-toggle'));
 };
 window.openMobileRoute=function(event){
  if(event&&typeof event.preventDefault==='function')event.preventDefault();
  var view=document.getElementById('drawer-view-navigator');
  var column=document.querySelector('.desktop-left-column');
  if(!view||!column)return;
  if(view.classList.contains('mobile-dock-window-open')){window.closeMobileRoute();return}
  var saved=document.getElementById('drawer-view-saved');
  var companion=document.getElementById('drawer-view-companion');
  if(saved)saved.classList.remove('mobile-dock-window-open');
  if(companion)companion.classList.remove('mobile-dock-window-open');
  if(typeof toggleMobileView==='function')toggleMobileView(true);
  if(typeof switchDrawerView==='function')switchDrawerView('navigator',null);
  else view.classList.add('active');
  column.classList.remove('drawer-closed');
  view.classList.add('mobile-dock-window-open','active');
 };

 // Move the existing missions section, preserving its IDs, filters and actions.
 var missionsModal=document.createElement('div');
 missionsModal.id='mobile-missions-modal';
 missionsModal.className='scanner-modal-overlay';
 missionsModal.setAttribute('role','dialog');
 missionsModal.setAttribute('aria-labelledby','mobile-missions-title');
 missionsModal.innerHTML='<div class="scanner-modal-content mobile-missions-panel"><div class="mobile-missions-header"><h3 id="mobile-missions-title"></h3><button type="button" class="mobile-missions-close"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div><div class="mobile-missions-body"></div></div>';
 document.body.appendChild(missionsModal);
 var missionsHome=null;
 function isMobileVolunteer(){return innerWidth<=768&&typeof currentUser!=='undefined'&&currentUser&&currentUser.role==='volunteer'}
 function isMobileRequester(){return innerWidth<=768&&typeof currentUser!=='undefined'&&currentUser&&currentUser.role==='requester'}
 function hasMobileMissions(){return isMobileVolunteer()||isMobileRequester()}
 window.closeMobileMissions=function(){
  missionsModal.classList.remove('active');
  if(typeof window.syncMobileDockPill==='function')window.syncMobileDockPill();
 };
 missionsModal.querySelector('.mobile-missions-close').onclick=window.closeMobileMissions;
 window.syncMobileMissionsLayout=function(){
  var volunteer=isMobileVolunteer();
  var requester=isMobileRequester();
  var separated=volunteer||requester;
  var en=typeof currentLanguage!=='undefined'&&currentLanguage==='en';
  var button=document.getElementById('mobile-companion-btn');
  var label=document.getElementById('mobile-nav-companion-label');
  var text=volunteer?(en?'Missions':'მისიები'):(en?'Companion':'მეგზური');
  var routeLabel=document.getElementById('mobile-nav-route-label');
  if(routeLabel)routeLabel.textContent=requester?(en?'Route':'გზა'):(en?'Route':'მარშრუტი');
  var profileLabel=document.querySelector('#mobile-auth-profile-area .mobile-nav-label');
  if(profileLabel&&requester)profileLabel.textContent=en?'Profile':'პროფილი';
  if(label)label.textContent=text;
  if(button){
   button.setAttribute('aria-label',text);
   button.dataset.dockService=volunteer?'missions':'companion';
   var icon=button.querySelector('.material-symbols-rounded');
   if(icon)icon.textContent=volunteer?'assignment':'volunteer_activism';
  }
  missionsModal.querySelector('h3').textContent=en?'My missions':'ჩემი მისიები';
  missionsModal.querySelector('button').setAttribute('aria-label',en?'Close':'დახურვა');
  var cabinet=document.getElementById('cabinet-modal');
  var section=document.getElementById('cabinet-section-missions');
  if(cabinet)cabinet.classList.toggle('mobile-missions-separated',!!separated);
  if(separated&&section){
   if(!missionsHome){missionsHome=document.createComment('Mobile missions original position');section.before(missionsHome)}
   missionsModal.querySelector('.mobile-missions-body').appendChild(section);
   section.style.display='block';
   if(typeof switchCabinetMainTab==='function')switchCabinetMainTab('profile');
  }else{
   window.closeMobileMissions();
   if(section&&missionsHome&&missionsHome.parentNode){
    missionsHome.parentNode.insertBefore(section,missionsHome.nextSibling);
    missionsHome.remove();missionsHome=null;
    if(typeof switchCabinetMainTab==='function')switchCabinetMainTab('missions');
   }
  }
 };
 window.openMobileMissions=async function(forceOpen){
  if(missionsModal.classList.contains('active')){
   if(forceOpen){if(typeof renderCabinet==='function')await renderCabinet();return true}
   window.closeMobileMissions();return false;
  }
  if(!hasMobileMissions())return false;
  if(typeof ensureCabinetChatModals==='function')await ensureCabinetChatModals();
  if(typeof window.ensureCabinetStylesLoaded==='function')await window.ensureCabinetStylesLoaded();
  if(!hasMobileMissions())return false;
  window.syncMobileMissionsLayout();
  if(!document.getElementById('cabinet-section-missions')){
   if(typeof showToast==='function')showToast(typeof currentLanguage!=='undefined'&&currentLanguage==='en'?'Could not load missions. Please try again.':'მისიები ვერ ჩაიტვირთა. სცადეთ ხელახლა.','error');
   return false;
  }
  window.closeMobileCompanion();
  var saved=document.getElementById('drawer-view-saved');
  if(saved)saved.classList.remove('mobile-dock-window-open','active');
  if(typeof closeCabinetModal==='function')closeCabinetModal();
  if(typeof toggleMobileView==='function')toggleMobileView(true);
  missionsModal.classList.add('active');
  if(typeof renderCabinet==='function')await renderCabinet();
  if(typeof window.syncMobileDockPill==='function')window.syncMobileDockPill(document.getElementById(isMobileVolunteer()?'mobile-companion-btn':'mobile-missions-btn'));
  return true;
 };
 window.syncMobileMissionsLayout();
 if(typeof currentUser!=='undefined'&&currentUser&&typeof ensureCabinetChatModals==='function')ensureCabinetChatModals().then(window.syncMobileMissionsLayout);
 addEventListener('resize',window.syncMobileMissionsLayout,{passive:true});
 var mobileMissionPollIdentity='',mobileMissionPollSignature=null,mobileMissionPollBusy=false;
 window.refreshMobileMissionsFromRequests=async function(requests){
  if(!hasMobileMissions()||!missionsModal.classList.contains('active')||!Array.isArray(requests))return;
  function signature(items){return JSON.stringify((items||[]).filter(function(r){return (isMobileVolunteer()?r.volunteer_id:r.requester_id)===currentUser.id}).map(function(r){return [r.id,r.status,r.volunteer_confirmed_meeting,r.requester_confirmed_meeting,r.volunteer_confirmed_complete,r.requester_confirmed_complete]}).sort(function(a,b){return String(a[0]).localeCompare(String(b[0]))}))}
  var identity=String(currentUser.id),next=signature(requests);
  if(identity!==mobileMissionPollIdentity){mobileMissionPollIdentity=identity;mobileMissionPollSignature=null;}
  if(mobileMissionPollSignature===null){mobileMissionPollSignature=next;return;}
  if(next===mobileMissionPollSignature||mobileMissionPollBusy)return;
  var previous=mobileMissionPollSignature;mobileMissionPollSignature=next;mobileMissionPollBusy=true;
  try{if(typeof window.refreshOutingProfileInvites==='function')await window.refreshOutingProfileInvites(false);else if(typeof renderCabinet==='function')await renderCabinet(false,true);}
  catch(error){if(mobileMissionPollIdentity===identity)mobileMissionPollSignature=previous;console.warn('Could not refresh mobile missions',error);}
  finally{mobileMissionPollBusy=false;}
 };
 window.openMobileCompanion=function(event){
  if(event&&typeof event.preventDefault==='function')event.preventDefault();
  window.companionMapPickActive=false;
  var view=document.getElementById('drawer-view-companion');
  var column=document.querySelector('.desktop-left-column');
  var savedView=document.getElementById('drawer-view-saved');
  var routeView=document.getElementById('drawer-view-navigator');
  if(!view||!column)return;
  if(view.classList.contains('mobile-dock-window-open')){
   window.closeMobileCompanion();
   return;
  }
  if(typeof currentUser!=='undefined'&&currentUser&&(currentUser.role==='volunteer'||currentUser.is_volunteer)){
   window.openMobileMissions();
   return;
  }
  if(savedView)savedView.classList.remove('mobile-dock-window-open');
  if(routeView)routeView.classList.remove('mobile-dock-window-open');
  if(typeof toggleMobileView==='function')toggleMobileView(true);
  if(typeof switchDrawerView==='function')switchDrawerView('companion',null);
  else view.classList.add('active');
  column.classList.remove('drawer-closed');
  view.classList.add('mobile-dock-window-open','active');
 };

 // Sliding dock selection follows every opened mobile destination.
 var dockBar=document.querySelector('.mobile-nav-bar');
 if(dockBar){
  var dockItems=Array.prototype.slice.call(dockBar.querySelectorAll('.mobile-nav-item'));
  function dockItemVisible(el){
   var style=getComputedStyle(el);
   return style.display!=='none'&&style.visibility!=='hidden'&&el.getBoundingClientRect().width>0;
  }
  function dockModalOpen(id){
   var el=document.getElementById(id);
   return !!(el&&el.classList.contains('active')&&getComputedStyle(el).display!=='none');
  }
  function dockTarget(){
   var visible=dockItems.filter(dockItemVisible);
   var saved=document.getElementById('mobile-saved-btn');
   var companion=document.getElementById('mobile-companion-btn');
   var missions=document.getElementById('mobile-missions-btn');
   var chat=document.getElementById('mobile-chat-btn');
   var route=document.getElementById('mobile-route-btn');
   var profile=document.getElementById('mobile-auth-profile-area');
   var savedView=document.getElementById('drawer-view-saved');
   if(dockModalOpen('mobile-missions-modal'))return isMobileVolunteer()?companion:missions;
   if(savedView&&savedView.classList.contains('mobile-dock-window-open')&&saved&&dockItemVisible(saved))return saved;
   var companionView=document.getElementById('drawer-view-companion');
   if(companionView&&companionView.classList.contains('mobile-dock-window-open')&&companion&&dockItemVisible(companion))return companion;
   var routeView=document.getElementById('drawer-view-navigator');
   if(routeView&&routeView.classList.contains('mobile-dock-window-open')&&route&&dockItemVisible(route))return route;
   if((dockModalOpen('chat-list-modal')||dockModalOpen('chat-modal'))&&chat&&dockItemVisible(chat))return chat;
   if(dockModalOpen('scanner-menu-overlay')||dockModalOpen('scanner-modal')||dockModalOpen('barrier-report-modal')||dockModalOpen('voice-describer-modal'))return visible[0]||dockItems[0];
   if(dockModalOpen('auth-modal')||dockModalOpen('cabinet-modal'))return profile;
   return visible[0]||dockItems[0];
  }
  function syncDockPill(target){
   if(innerWidth>768)return;
   target=target||dockTarget();
   var barRect=dockBar.getBoundingClientRect();
   var rect=target&&target.getBoundingClientRect();
   if(!rect||!barRect.width)return;
   dockItems.forEach(function(item){item.classList.toggle('dock-visual-active',item===target)});
   dockBar.style.setProperty('--dock-pill-left',(rect.left-barRect.left)+'px');
   dockBar.style.setProperty('--dock-pill-width',rect.width+'px');
   dockBar.style.setProperty('--dock-pill-center',(rect.left-barRect.left+rect.width/2)+'px');
  }
  window.syncMobileDockPill=syncDockPill;
  // Dock destinations toggle their own window and replace the previous one.
  function openDockDestination(){
   var id=null;
   if(dockModalOpen('mobile-missions-modal'))id=isMobileVolunteer()?'mobile-companion-btn':'mobile-missions-btn';
   else if(dockModalOpen('chat-list-modal')||dockModalOpen('chat-modal'))id='mobile-chat-btn';
   else if(dockModalOpen('auth-modal')||dockModalOpen('cabinet-modal'))id='mobile-auth-profile-area';
   else [['drawer-view-saved','mobile-saved-btn'],['drawer-view-companion','mobile-companion-btn'],['drawer-view-navigator','mobile-route-btn']].some(function(pair){var view=document.getElementById(pair[0]);if(view&&view.classList.contains('mobile-dock-window-open')){id=pair[1];return true}return false});
   if(!id){var sidebar=document.getElementById('sidebar'),column=document.querySelector('.desktop-left-column');if(sidebar&&!sidebar.classList.contains('maps-hidden')&&column&&!column.classList.contains('drawer-closed')&&typeof currentDrawerView!=='undefined'&&currentDrawerView==='places')id='mobile-nav-toggle';}
   return id;
  }
  function closeDockWindows(){
   if(typeof closeChatModal==='function')closeChatModal();if(typeof closeChatListModal==='function')closeChatListModal();
   if(typeof closeCabinetModal==='function')closeCabinetModal();if(typeof closeAuthModal==='function')closeAuthModal();
   window.closeMobileMissions();window.closeMobileCompanion();window.closeMobileRoute();
   document.querySelectorAll('.drawer-view.mobile-dock-window-open').forEach(function(view){view.classList.remove('mobile-dock-window-open','active')});
   if(typeof toggleMobileView==='function')toggleMobileView(true);
   document.getElementById('sidebar')?.classList.add('maps-hidden');document.querySelector('.desktop-left-column')?.classList.add('drawer-closed');
  }
  dockBar.addEventListener('click',function(event){
   if(innerWidth>768)return;var item=event.target.closest('.mobile-nav-item');if(!item||!dockBar.contains(item))return;
   var closing=openDockDestination()===item.id;closeDockWindows();
   if(closing){event.preventDefault();event.stopImmediatePropagation();requestAnimationFrame(function(){syncDockPill(document.getElementById('mobile-nav-toggle'))});}
  },true);
  function keepListLabel(){
   var button=document.getElementById('mobile-nav-toggle');if(!button)return;var label=typeof currentLanguage!=='undefined'&&currentLanguage==='en'?'List':'სია';
   if(button.querySelector('.imv-dock-icon-static')){
    var text=button.querySelector('.mobile-nav-label');if(text&&text.textContent!==label)text.textContent=label;
   }else if(button.querySelector('.mobile-nav-label')?.textContent!==label||!button.querySelector('svg path'))button.innerHTML='<div class="mobile-nav-icon"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M1 9h22M1 4h22M1 14h22M1 19h22"/></svg></div><span class="mobile-nav-label">'+label+'</span>';
   button.setAttribute('aria-label',label);button.setAttribute('aria-expanded',String(openDockDestination()==='mobile-nav-toggle'));
  }
  var listButton=document.getElementById('mobile-nav-toggle');if(listButton){new MutationObserver(keepListLabel).observe(listButton,{childList:true,subtree:true});keepListLabel();}

  dockItems.forEach(function(item){
   item.addEventListener('click',function(){requestAnimationFrame(function(){syncDockPill(item)})});
  });
  dockItems.forEach(function(item){
   if(item.id==='mobile-companion-btn'||item.id==='mobile-missions-btn')return;
   item.addEventListener('click',function(){window.closeMobileMissions()});
   if(item.id!=='mobile-route-btn')item.addEventListener('click',function(){
    var routeView=document.getElementById('drawer-view-navigator');
    if(routeView&&routeView.classList.contains('mobile-dock-window-open'))window.closeMobileRoute();
   });
   if(item.id==='mobile-saved-btn')return;
   item.addEventListener('click',function(){
    var companionView=document.getElementById('drawer-view-companion');
    if(companionView&&companionView.classList.contains('mobile-dock-window-open')){
     companionView.classList.remove('mobile-dock-window-open','active');
     var column=document.querySelector('.desktop-left-column');
     if(column)column.classList.add('drawer-closed');
    }
   });
  });
  var dockPillFrame=null;
  function scheduleDockPill(){
   if(dockPillFrame!==null)return;
   dockPillFrame=requestAnimationFrame(function(){dockPillFrame=null;syncDockPill()});
  }
  var dockObserver=new MutationObserver(scheduleDockPill);
  ['mobile-missions-modal','auth-modal','cabinet-modal','chat-list-modal','chat-modal','scanner-menu-overlay','scanner-modal','barrier-report-modal','voice-describer-modal','drawer-view-saved','drawer-view-companion','drawer-view-navigator'].forEach(function(id){
   var el=document.getElementById(id);
   if(el)dockObserver.observe(el,{attributes:true,attributeFilter:['class','style']});
  });
  addEventListener('resize',scheduleDockPill,{passive:true});
  requestAnimationFrame(function(){syncDockPill()});
  setTimeout(function(){syncDockPill()},500);
 }

 document.querySelectorAll('.apple-map-mode-pill,.apple-map-mode-pill-container,.apple-rail-volunteer-box,#site-description-accordion,.mobile-quick-controls,#btn-volunteer-toggle,#search-volunteer-flex-row').forEach(function(el){el.style.setProperty('display','none','important');});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(init,150)});else setTimeout(init,150);
})();

// Default animation values from the official Animate UI Hugeicons registry.
(function(){
 'use strict';
 var motions={"list":{"rect":{},"path1":{"initial":{"pathLength":1,"opacity":1,"scale":1},"animate":{"pathLength":[0,1],"opacity":[0,1],"scale":[1.1,1],"transition":{"duration":0.4,"ease":"easeInOut"}}},"path2":{"initial":{"pathLength":1,"opacity":1,"scale":1},"animate":{"pathLength":[0,1],"opacity":[0,1],"scale":[1.1,1],"transition":{"duration":0.4,"ease":"easeInOut","delay":0.2}}},"path3":{"initial":{"pathLength":1,"opacity":1,"scale":1},"animate":{"pathLength":[0,1],"opacity":[0,1],"scale":[1.1,1],"transition":{"duration":0.4,"ease":"easeInOut","delay":0.4}}},"path4":{"initial":{"pathLength":1,"opacity":1,"scale":1},"animate":{"pathLength":[0,1],"opacity":[0,1],"scale":[1.1,1],"transition":{"duration":0.4,"ease":"easeInOut","delay":0.6}}},"path5":{"initial":{"pathLength":1,"opacity":1,"scale":1},"animate":{"pathLength":[0,1],"opacity":[0,1],"scale":[1.1,1],"transition":{"duration":0.4,"ease":"easeInOut","delay":0.8}}},"path6":{"initial":{"pathLength":1,"opacity":1,"scale":1},"animate":{"pathLength":[0,1],"opacity":[0,1],"scale":[1.1,1],"transition":{"duration":0.4,"ease":"easeInOut","delay":1}}}},"bookmark":{"group":{"initial":{"scaleY":1,"transformOrigin":"50% 0%"},"animate":{"scaleY":[1,0.82,1.03,1],"transformOrigin":"50% 0%","transition":{"duration":0.5,"ease":"easeInOut"}}},"path":{}},"message-circle":{"path":{"initial":{"rotate":0},"animate":{"transformOrigin":"bottom left","rotate":[0,8,-8,2,0],"transition":{"ease":"easeInOut","duration":0.8,"times":[0,0.4,0.6,0.8,1]}}}},"clipboard-check":{"rect":{},"path1":{},"path2":{"initial":{"pathLength":1,"opacity":1,"scale":1},"animate":{"pathLength":[0,1],"opacity":[0,1],"scale":[1,1.1,1],"transition":{"duration":0.6,"ease":"easeInOut"}}}},"users-round":{"path1":{"initial":{"y":0},"animate":{"y":[0,2,-1,0],"transition":{"duration":0.6,"ease":"easeInOut","delay":0.1}}},"path2":{"initial":{"y":0},"animate":{"y":[0,0.5,-1,0],"transition":{"duration":0.6,"ease":"easeInOut"}}},"path3":{"initial":{"y":0},"animate":{"y":[0,2,-1,0],"transition":{"duration":0.6,"ease":"easeInOut"}}},"circle":{"initial":{"y":0},"animate":{"y":[0,0.5,-1,0],"transition":{"duration":0.6,"ease":"easeInOut","delay":0.1}}}},"route":{"circle1":{},"circle2":{},"path":{"initial":{"opacity":1,"pathLength":1},"animate":{"opacity":[0,1],"pathLength":[0.05,1],"transition":{"duration":0.8,"ease":"easeInOut","opacity":{"duration":0.01}}}}},"user-round":{"path":{"initial":{"y":0},"animate":{"y":[0,2,-1,0],"transition":{"duration":0.6,"ease":"easeInOut"}}},"circle":{"initial":{"y":0},"animate":{"y":[0,0.5,-1,0],"transition":{"duration":0.6,"ease":"easeInOut"}}}}};

 var reduced=matchMedia('(prefers-reduced-motion:reduce)');
 var ease='cubic-bezier(.42,0,.58,1)';
 function frames(values,make,times){
  var list=Array.isArray(values)?values:[values];
  return list.map(function(value,i){var frame=make(value);if(times)frame.offset=times[i];if(i<list.length-1)frame.easing=ease;return frame;});
 }
 function run(element,values,make,transition,property){
  var timing=Object.assign({},transition,transition[property]||{});
  element.animate(frames(values,make,timing.times),{duration:(timing.duration==null?.3:timing.duration)*1000,delay:(timing.delay||0)*1000,easing:'linear'});
 }
 function animate(button){
  if(innerWidth>768||reduced.matches)return;
  var icon=Array.from(button.querySelectorAll('.imv-hugeicon')).find(function(svg){return svg.getClientRects().length&&getComputedStyle(svg).visibility!=='hidden';});
  if(!icon)return;
  var variants=motions[icon.dataset.icon];if(!variants)return;
  icon.querySelectorAll('[data-motion]').forEach(function(element){
   element.getAnimations().forEach(function(animation){animation.cancel();});
   var definition=variants[element.dataset.motion],state=definition&&definition.animate;
   if(!state)return;
   var timing=state.transition||{};
   if(state.transformOrigin)element.style.transformOrigin=state.transformOrigin;
   else element.style.transformOrigin='50% 50%';
   element.style.transformBox='fill-box';
   ['scale','scaleY','rotate','y'].forEach(function(property){
    if(state[property]==null)return;
    run(element,state[property],function(value){return {transform:property==='rotate'?'rotate('+value+'deg)':property==='y'?'translateY('+value+'px)':property+'('+value+')'};},timing,property);
   });
   if(state.opacity!=null)run(element,state.opacity,function(value){return {opacity:value};},timing,'opacity');
   if(state.pathLength!=null){
    var length=element.getTotalLength();
    run(element,state.pathLength,function(value){return {strokeDasharray:length+' '+length,strokeDashoffset:length*(1-value)};},timing,'pathLength');
   }
  });
 }
 document.addEventListener('pointerdown',function(event){var button=event.target.closest('.mobile-nav-bar .mobile-nav-item');if(button)animate(button);},{passive:true});
 document.addEventListener('keydown',function(event){if(event.key!=='Enter'&&event.key!==' ')return;var button=event.target.closest('.mobile-nav-bar .mobile-nav-item');if(button&&!event.repeat)animate(button);});
 reduced.addEventListener('change',function(){if(reduced.matches)document.querySelectorAll('.mobile-nav-bar [data-motion]').forEach(function(element){element.getAnimations().forEach(function(animation){animation.cancel();});});});
})();
