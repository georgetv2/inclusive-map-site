import {createTourPlanner} from './tourism-planner.js?v=20261018-5';
export function initTourismJourney(ctx) {
  const {t,esc,name,city,region,places,infrastructure}=ctx;
  const regionOf=ctx.regionOf||(p=>p.region||p.city||'');
  const panel=document.getElementById('drawer-view-tourism');
  if(!panel)return;
  const key='inclusive_tourism_journey_v1';
  const distance=(a,b)=>{const r=Math.PI/180,h=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lng-a.lng)*r/2)**2;return 12742000*Math.asin(Math.min(1,Math.sqrt(h)));};
  const at=id=>places.find(p=>p.id===id);
  const planner=createTourPlanner(places,infrastructure,regionOf);
  const clean=raw=>planner.normalize({...raw,language:raw?.language||(ctx.en?'en':'ka')});
  let previousTourStops=null,previousTourSaved=null,generationMessage='',generationError=false,stopsExpanded=false,stopsPreviewObserver=null;
  let state=clean({}), savedId='', savedCode='', savedSignature='', route=null, busy=false, revision=0, markers=[], routeStatus='', controller=null, active=document.body.classList.contains('tourism-active');
  let pendingFit=false,waitingForMap=false,exportBusy=false;
  let currentDetailPlace=null,returnContext=null,returnButton=null;
  let collapsedRouteContext=null,collapsedRouteControls=null;
  let reordering=false,reorderPreview=false,activeStep=1,stageFrame=0,pendingAction='',detailTourReturn=null;
  let actionError=null,selectedTourPlace='';
  let removedStops=null,saveReview=false,selectedDay=1,onlyDay=false;
  const tourIcon=kind=>`<svg class="tm-ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${({up:'<path d="m6 14 6-6 6 6"/>',down:'<path d="m6 10 6 6 6-6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',back:'<path d="m12 5-7 7 7 7M5 12h14"/>',sort:'<path d="M8 4v16m-4-4 4 4 4-4M16 20V4m-4 4 4-4 4 4"/>',plus:'<path d="M12 5v14M5 12h14"/>',route:'<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',check:'<path d="m5 12 4 4L19 6"/>'})[kind]||'<path d="M5 12h14"/>'}</svg>`;
  function styleTourIcons(){
    const icons={'[data-tour-up],[data-region-up]':'up','[data-tour-down],[data-region-down]':'down','[data-tour-remove],[data-region-remove]':'close'};
    for(const [selector,kind] of Object.entries(icons))host.querySelectorAll(selector).forEach(button=>{button.innerHTML=tourIcon(kind);});
  }
  function removeCollapsedRouteControls(){collapsedRouteControls?.remove();collapsedRouteControls=null;collapsedRouteContext=null;}
  function turnOffCollapsedRoute(){removeCollapsedRouteControls();window.clearFullNavigatorRoute?.();}
  function returnFromCollapsedRoute(event){
    if(!collapsedRouteContext)return;
    const previous=collapsedRouteContext;removeCollapsedRouteControls();
    installReturnContext(previous,'navigator');returnToTourism(event);
  }
  function reopenCollapsedRoute(){
    if(!collapsedRouteContext)return;
    const previous=collapsedRouteContext;removeCollapsedRouteControls();ctx.closeDetail();
    if(innerWidth<=768){
      document.getElementById('drawer-view-navigator')?.classList.remove('mobile-dock-window-open');
      window.openMobileRoute();
    }else window.switchDrawerView('navigator',{source:'tourism-resume'});
    installReturnContext(previous,'navigator');ctx.refreshMode?.();
  }
  function showCollapsedRouteControls(previous){
    removeCollapsedRouteControls();collapsedRouteContext=previous;
    collapsedRouteControls=document.createElement('div');collapsedRouteControls.className='tm-collapsed-route-controls';
    collapsedRouteControls.setAttribute('role','group');collapsedRouteControls.setAttribute('aria-label',t('მარშრუტის მართვა','Route controls'));
    collapsedRouteControls.innerHTML=`<button type="button" data-route-reopen>${t('მარშრუტის გახსნა','Open route')}</button><button type="button" data-route-back>${t('დაბრუნება','Back')}</button>`;
    collapsedRouteControls.querySelector('[data-route-reopen]').addEventListener('click',reopenCollapsedRoute);
    collapsedRouteControls.querySelector('[data-route-back]').addEventListener('click',returnFromCollapsedRoute);
    document.body.append(collapsedRouteControls);
  }
  function captureReturnContext(){
    const detail=document.getElementById('tm-detail'),map=ctx.map;
    return {place:detail&&!detail.hidden?currentDetailPlace:null,detailScroll:detail?.scrollTop||0,listScroll:panel.scrollTop,resultsScroll:document.getElementById('tm-results')?.scrollTop||0,journeyOpen:!host.hidden,journeyScroll:host.scrollTop,camera:map?.getCenter?{center:map.getCenter(),zoom:map.getZoom()}:null};
  }
  function clearReturnContext(){returnContext=null;returnButton?.remove();returnButton=null;}
  window.addEventListener('tourism-clear-return-context',clearReturnContext);
  function returnToTourism(event){
    if(!returnContext)return false;
    event?.preventDefault?.();event?.stopPropagation?.();
    const previous=returnContext;clearReturnContext();
    if(previous.target==='navigator')window.clearFullNavigatorRoute?.();
    requestAnimationFrame(()=>{
      // Finish the outgoing window's close/click handlers before restoring the drawer.
      for(const id of ['drawer-view-navigator','drawer-view-companion'])document.getElementById(id)?.classList.remove('mobile-dock-window-open');
      window.switchDrawerView('tourism','open');window.togglePlacesDrawer(true);setOpen(previous.journeyOpen);ctx.refreshMode?.();
      requestAnimationFrame(()=>{
        if(previous.camera&&ctx.map)ctx.map.jumpTo(previous.camera);
        panel.scrollTop=previous.listScroll;host.scrollTop=previous.journeyScroll;
        const results=document.getElementById('tm-results');if(results)results.scrollTop=previous.resultsScroll||0;
        if(previous.place){ctx.selectPlace(previous.place,false);document.getElementById('tm-detail').scrollTop=previous.detailScroll;}
        window.syncMobileDockPill?.();
      });
    });return true;
  }
  function installReturnContext(previous,target){
    clearReturnContext();returnContext={...previous,target};
    const view=document.getElementById('drawer-view-'+target);if(!view)return;
    returnButton=document.createElement('button');returnButton.type='button';returnButton.className='tm-return-context';
    returnButton.innerHTML='<span>'+esc(previous.place?t('ობიექტზე დაბრუნება','Back to place'):t('ჩემს ტურში დაბრუნება','Back to my tour'))+'</span>';
    returnButton.addEventListener('click',returnToTourism);view.insertAdjacentElement('afterbegin',returnButton);
  }
  function closeRouteToTourismMap(){
    const previous=returnContext;
    clearReturnContext();
    requestAnimationFrame(()=>{
      document.getElementById('drawer-view-navigator')?.classList.remove('mobile-dock-window-open');
      window.switchDrawerView('tourism',{source:'tourism-map',preserveNavigatorRoute:true});
      window.togglePlacesDrawer(false);ctx.closeDetail();ctx.refreshMode?.();window.syncMobileDockPill?.();
      showCollapsedRouteControls(previous);
    });
  }
  for(const [method,target] of [['closeMobileRoute','navigator'],['closeMobileCompanion','companion']]){
    const original=window[method];if(typeof original==='function')window[method]=function(...args){
      if(target==='navigator'&&returnContext?.target==='navigator'){closeRouteToTourismMap();return;}
      if(returnContext?.target===target&&returnToTourism())return;
      return original.apply(this,args);
    };
    const view=document.getElementById('drawer-view-'+target);
    if(view)new MutationObserver(()=>{if(returnContext?.target===target&&!view.classList.contains('active'))clearReturnContext();}).observe(view,{attributes:true,attributeFilter:['class']});
  }
  let barriers=ctx.barriers||[],barriersAvailable=ctx.barriersAvailable,signature=JSON.stringify(barriers);
  try{state=clean(JSON.parse(localStorage.getItem(key)||'{}'));}catch(e){}
  let shared=false;
  if(location.hash.startsWith('#tour='))try{const raw=location.hash.slice(6);if(raw.length>64000)throw Error();state=clean(JSON.parse(decodeURIComponent(escape(atob(raw.replace(/-/g,'+').replace(/_/g,'/'))))));shared=true;}catch(e){routeStatus=t('გაზიარებული გეგმის წაკითხვა ვერ მოხერხდა.','Could not read this shared tour.');}
  const entry=document.createElement('button');entry.type='button';entry.className='tm-tour-entry';entry.innerHTML='';entry.setAttribute('aria-expanded','false');entry.setAttribute('aria-controls','tm-tour-journey');panel.querySelector('.tm-integrated-intro').append(entry);
  const placeTourEntry=()=>panel.querySelector(innerWidth<=768?'.tm-integrated-results-head':'.tm-integrated-intro').append(entry);
  placeTourEntry();window.addEventListener('resize',placeTourEntry,{passive:true});
  const host=document.createElement('section');host.id='tm-tour-journey';host.className='tm-journey';host.hidden=true;host.setAttribute('aria-label',t('ჩემი ტური','My tour'));panel.querySelector('.tm-integrated-controls').before(host);
  let savedToursOpen=false;
  function syncPlanningStage(){
    if(typeof host.getBoundingClientRect!=='function'||host.hidden)return;
    const nav=host.querySelector('.tm-planning-steps');if(!nav)return;
    const threshold=nav.getBoundingClientRect().bottom+28;
    activeStep=1;
    host.querySelectorAll('[data-planning-step]').forEach(section=>{if(!section.hidden&&section.getBoundingClientRect().top<=threshold)activeStep=Number(section.dataset.planningStep);});
    if(state.stops.length&&host.scrollTop+host.clientHeight>=host.scrollHeight-8)activeStep=3;
    host.querySelectorAll('[data-tour-step]').forEach(button=>{const current=Number(button.dataset.tourStep)===activeStep;button.classList.toggle('is-current',current);if(current)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
  }
  host.addEventListener('scroll',()=>{if(stageFrame)return;stageFrame=requestAnimationFrame(()=>{stageFrame=0;syncPlanningStage();});},{passive:true});
  const announce=text=>{routeStatus=text;const el=host.querySelector('[data-journey-status]');if(el)el.textContent=actionError?'':text;};
  const persist=()=>{try{localStorage.setItem(key,JSON.stringify(state));}catch(e){}entry.textContent=t('ჩემი ტური','My tour')+' · '+state.stops.length;window.dispatchEvent(new Event('tourism-tour-updated'));};
  function invalidate(keepRemoval=false){if(!keepRemoval)removedStops=null;saveReview=false;actionError=null;generationMessage='';generationError=false;++revision;controller?.abort();busy=false;route=null;savedSignature='';routeStatus='';draw();persist();}
  function setOpen(value){if(!value)savedToursOpen=false;host.hidden=!value;entry.setAttribute('aria-expanded',String(value));panel.classList.toggle('tm-journey-open',value);}
  function open(){savedToursOpen=false;setOpen(true);render();host.scrollIntoView({block:'nearest',behavior:'smooth'});}
  function add(place,openPlanner=true){if(state.stops.some(s=>s.id===place.id)){if(openPlanner)open();return;}state.stops.push({id:place.id,minutes:30});invalidate();if(openPlanner)open();}
  entry.addEventListener('click',()=>{setOpen(host.hidden);if(!host.hidden)render();});
  function minuteText(n){return Math.round(n)+' '+t('წთ','min');}
  function durationText(n){const minutes=Math.max(0,Math.round(n)),hours=Math.floor(minutes/60),rest=minutes%60;return hours?hours+' '+t('სთ','h')+(rest?' '+minuteText(rest):''):minuteText(minutes);}
  const activeTimeText=plan=>(plan.daysUsed===1?t('ამ დღეში დაგეგმილია: ','Planned within this day: '):t('ამ დღეებში ჯამში დაგეგმილია: ','Total planned across these days: '))+durationText(plan.total);
  const regionName=value=>{const p=places.find(p=>regionOf(p)===value);return p?region(p):value;};
  const dayLabel=day=>{
    const date=planner.dateAt(state.date,(day-1)*1440,state.time);
    const months=ctx.en?['January','February','March','April','May','June','July','August','September','October','November','December']:['იანვარი','თებერვალი','მარტი','აპრილი','მაისი','ივნისი','ივლისი','აგვისტო','სექტემბერი','ოქტომბერი','ნოემბერი','დეკემბერი'];
    const d=date?new Date(date+'T12:00:00Z'):null;
    return t('დღე ','Day ')+day+(d?' · '+d.getUTCDate()+' '+months[d.getUTCMonth()]:'');
  };
  const clockText=offset=>{const value=planner.clock(state.time,offset);return value.text+(value.day?' +'+value.day+' '+t('დღე','day'):'');};
  function renderRegions(){
    return `<section class="tm-generator-cities"><h4>${t('რეგიონები','Regions')} <small>${t('სურვილისამებრ','optional')}</small></h4><ol class="tm-city-order">${state.regions.map((c,i)=>`<li><b>${i+1}</b><span>${esc(regionName(c))}</span><button type="button" data-region-up="${i}" ${i===0?'disabled':''} aria-label="${t('რეგიონის ზემოთ აწევა','Move region up')}">↑</button><button type="button" data-region-down="${i}" ${i===state.regions.length-1?'disabled':''} aria-label="${t('რეგიონის ქვემოთ ჩამოწევა','Move region down')}">↓</button><button type="button" data-region-remove="${i}" aria-label="${t('რეგიონის ამოღება','Remove region')}">×</button></li>`).join('')}</ol><div class="tm-city-add"><select data-region-choice aria-label="${t('რეგიონის არჩევა','Choose a region')}"><option value="">${t('აირჩიე რეგიონი','Choose a region')}</option>${planner.regions.filter(c=>!state.regions.includes(c)).sort((a,b)=>regionName(a).localeCompare(regionName(b),ctx.en?'en':'ka')).map(c=>`<option value="${esc(c)}">${esc(regionName(c))}</option>`).join('')}</select><button type="button" data-region-add ${state.regions.length>=6?'disabled':''}>${t('დამატება','Add')}</button></div></section>`;
  }
  function handleRegionAction(button){
    if(button.hasAttribute('data-region-add')){const value=host.querySelector('[data-region-choice]').value;if(value&&planner.regions.includes(value)&&!state.regions.includes(value)&&state.regions.length<6){state.regions.push(value);invalidate();render();}return true;}
    for(const [key,delta] of [['regionUp',-1],['regionDown',1],['regionRemove',0]])if(button.dataset[key]!==undefined){const i=Number(button.dataset[key]);if(delta){const j=i+delta;if(j>=0&&j<state.regions.length)[state.regions[i],state.regions[j]]=[state.regions[j],state.regions[i]];}else state.regions.splice(i,1);invalidate();render();return true;}return false;
  }
  function renderBreak(stop,index){
    const selected=stop.breakMinutes||0,food=planner.nearbyFood(stop.id);
    return `<details class="tm-stop-break" data-section="break-${esc(stop.id)}" ${selected||stop.breakKind==='food'?'open':''}><summary>${selected?minuteText(selected)+' · ':''}${t('დროის მართვა','Time management')}</summary><div class="tm-break-fields"><label>${t('ხანგრძლივობა','Duration')}<select data-break-stop="${index}" data-break-field="breakMinutes">${[0,10,15,20,30,45,60].map(n=>`<option value="${n}" ${selected===n?'selected':''}>${n?minuteText(n):t('შესვენების გარეშე','No break')}</option>`).join('')}</select></label><label>${t('შესვენების ტიპი','Break type')}<select data-break-stop="${index}" data-break-field="breakKind"><option value="rest" ${stop.breakKind!=='food'?'selected':''}>${t('ადგილზე დასვენება','Rest here')}</option><option value="food" ${stop.breakKind==='food'?'selected':''}>${t('კვების გაჩერება','Food stop')}</option></select></label>${stop.breakKind==='food'?`<label>${t('ახლომდებარე საკვები ობიექტი','Nearby food venue')}<select data-break-stop="${index}" data-break-field="breakVenueId"><option value="">${t('ადგილს მოგვიანებით ავირჩევ','Choose a venue later')}</option>${food.map(v=>`<option value="${esc(v.id)}" ${String(v.id)===stop.breakVenueId?'selected':''}>${esc((ctx.en?v.name:v.nameKa)||v.name)} · ${Math.round(v.distance)} ${t('მ','m')} · ${v.hasToilet?'WC ✓':'WC ?'}</option>`).join('')}</select></label><small>${food.length?t('WC ✓ — საპირფარეშო მითითებულია; WC ? — მონაცემი არ გვაქვს. არჩეულ ობიექტამდე გზა გამოითვლება ტურთან ერთად.','WC ✓: toilet recorded; WC ?: unknown. The selected venue is included in the route.'):t('2 კმ-ში კვების ობიექტის ჩანაწერი არ გვაქვს. შესვენების დრო მაინც შეგიძლია გამოყო.','No food records within 2 km. You can still reserve a break.')}</small>`:''}</div></details>`;
  }
  function renderPlan(plan){
    if(!state.stops.length)return '';
    const totalLabel=durationText(plan.total);
    const metrics=[[t('დათვალიერება','Visits'),durationText(plan.visits)],[t('გადაადგილება','Travel'),durationText(plan.travel)],[t('შესვენებები','Breaks'),durationText(plan.breaks)],[t('მანძილი','Distance'),(plan.distance/1000).toFixed(1)+' km']];
    return `<section class="tm-plan-overview"><div class="tm-plan-total"><div><small>${plan.dayMode?t('ტურის ხანგრძლივობა','Tour duration'):plan.estimated?t('სავარაუდო დრო','Estimated duration'):t('სრული დრო','Total duration')}</small><strong>${plan.dayMode?plan.daysUsed+' '+t('დღე',plan.daysUsed===1?'day':'days'):esc(totalLabel)}</strong>${plan.dayMode?`<small class="tm-plan-active-time">${esc(activeTimeText(plan))}</small>`:''}</div><span>${esc(clockText(0))} → ${esc(clockText(plan.elapsed))}</span></div><div class="tm-plan-metrics">${metrics.map(([label,value])=>`<div><span>${label}</span><b>${value}</b></div>`).join('')}</div><p class="${!plan.withinBudget?'tm-tour-warning':''}">${plan.dayMode&&plan.daysUsed>plan.requestedDays?t('ამ ადგილებს სჭირდება ','These places need ')+plan.daysUsed+' '+t('დღე. გაზარდე ხანგრძლივობა ან შეამცირე ადგილები.','days. Allow more days or remove places.'):plan.remaining<0?t('არჩეულ დროს აჭარბებს: ','Over your time budget by: ')+minuteText(-plan.remaining):t('დარჩენილი დრო: ','Time remaining: ')+minuteText(plan.remaining)}${plan.estimated?' · '+t('გზის გამოთვლის შემდეგ დაზუსტდება.','Refined after route calculation.'):''}</p>${plan.transfers?`<p class="tm-tour-warning">${t('ქალაქებს შორის ტრანსფერი: ','Intercity transfers: ')}${plan.transfers}. ${t('ეს არის საავტომობილო გზა; ადაპტირებული მანქანა წინასწარ დაგეგმე. გრაფიკი და მანქანის ხელმისაწვდომობა არ დასტურდება. გადაჯდომის დროის რეზერვი: ','This is a road route. Arrange an accessible vehicle separately; availability and schedules are not confirmed. Transfer buffer: ')}${minuteText(plan.buffer)}.</p>`:''}<details class="tm-plan-timeline" data-section="schedule"><summary>${t('გაჩერებების განრიგი','Stop-by-stop schedule')}</summary><ol>${plan.schedule.map((item,i)=>`${plan.dayMode&&(i===0||plan.schedule[i-1].day!==item.day)?`<li class="tm-timeline-day">${esc(dayLabel(item.day))}</li>`:''}<li><span class="tm-timeline-number" aria-hidden="true">${i+1}</span><div><b>${esc(name(item.place))}</b><small>${esc(clockText(item.arrival))} – ${esc(clockText(item.departure))}${item.place.rest?' · '+t('შესვენება','Break')+' '+minuteText(item.place.rest):''}</small></div></li>`).join('')}</ol></details></section>`;
  }
  function renderPassport(){
    if(!state.stops.length)return '';const report=planner.passport(state);
    const labels={entrance:t('უსაფეხურო შესასვლელი','Step-free entrance'),ramp:t('პანდუსი','Ramp'),lift:t('ლიფტი','Lift'),toilet:t('საპირფარეშო','Toilet'),parking:t('შშმპ პარკირება','Accessible parking'),tactile:t('ტაქტილური ბილიკი','Tactile paving'),quiet:t('მშვიდი გარემო','Quiet environment')};
    const surfaces={asphalt:t('ასფალტი','Asphalt'),paved:t('მყარი საფარი','Paved'),cobblestone:t('ქვაფენილი','Cobblestone'),gravel:t('ხრეში','Gravel'),ground:t('გრუნტი','Ground'),unknown:t('საფარი დასაზუსტებელია','Surface not recorded')};
    return `<details class="tm-planner-section" data-section="passport"><summary>${t('ტურის ადაპტაციის შეჯამება','Tour accessibility overview')}</summary><p>${t('ობიექტის ცნობილ დეტალებსა და მისასვლელ გზას ცალ-ცალკე ვაჩვენებთ. უცნობი მონაცემი ხელმისაწვდომობის დადასტურება არ არის.','Recorded venue details and approach routes are shown separately. Missing data does not confirm accessibility.')}</p><dl class="tm-plan-passport">${Object.entries(report.fields).map(([k,v])=>`<div><dt>${labels[k]}</dt><dd>${v.yes} ${t('კი','yes')} · ${v.no} ${t('არა','no')} · ${v.partial} ${t('ნაწილობრივ','partial')} · ${v.unknown} ${t('დასაზუსტებელი','unconfirmed')}</dd></div>`).join('')}</dl>${report.conflicts?`<p class="tm-tour-warning">${report.conflicts} ${t('ადგილზე წყაროების მონაცემები განსხვავდება. გახსენი ადგილის პასპორტი.','places have conflicting source records. Review their individual passports.')}</p>`:''}<ul class="tm-plan-surfaces">${report.surfaces.map(p=>`<li>${esc(name(at(p.id)))}: ${esc(surfaces[p.surface]||surfaces.unknown)}</li>`).join('')}</ul>${route?`<p>${t('გზის დახრილობის მონაცემით დაფარვა','Route elevation coverage')}: ${Math.round((route.analysis.coverage||0)*100)}%. ${t('არჩეულ ზღვარზე ციცაბო მონაკვეთები','Sections above your slope limit')}: ${route.analysis.available?Math.round(route.analysis.steepDistance||0):'?'} ${t('მ','m')}. ${t('ქალაქებს შორის საავტომობილო მონაკვეთები ამ შეფასებაში არ შედის.','Intercity vehicle legs are excluded from this assessment.')}</p>`:`<p>${t('აღმართებისა და გზის დეტალებისთვის გამოთვალე მარშრუტი.','Calculate the route to assess slopes and approach details.')}</p>`}</details>`;
  }
  function renderGuide(){
    const multiday=planner.summary(state,route).daysUsed>1;if(multiday&&state.guideScope!=='stop'){state.guideScope='stop';state.guideStop=state.guideStop||state.stops[0]?.id||'';}
    return `<details class="tm-planner-section" data-section="guide"><summary>${t('მეგზურის დახმარების პარამეტრები','Companion preferences')}</summary><div class="tm-journey-fields"><label>${t('სად გჭირდება დახმარება','Where do you need help?')}<select data-tour-field="guideScope">${!multiday?`<option value="whole" ${state.guideScope==='whole'?'selected':''}>${t('მთელი ტურისთვის','Entire tour')}</option>`:''}<option value="stop" ${state.guideScope==='stop'?'selected':''}>${t('კონკრეტულ ადგილზე','At one stop')}</option></select></label>${state.guideScope==='stop'?`<label>${t('აირჩიე ადგილი','Choose a stop')}<select data-tour-field="guideStop">${state.stops.map(s=>`<option value="${esc(s.id)}" ${state.guideStop===s.id?'selected':''}>${esc(name(at(s.id)))}</option>`).join('')}</select></label>`:''}<label>${t('კომუნიკაციის ენა','Communication language')}<select data-tour-field="language">${[['ka',t('ქართული','Georgian')],['en','English'],['ru',t('რუსული','Russian')],['other',t('სხვა','Other')]].map(([v,label])=>`<option value="${v}" ${state.language===v?'selected':''}>${label}</option>`).join('')}</select></label><label>${t('დახმარების ტიპი','Assistance type')}<select data-tour-field="assistance">${[['wheelchair',t('ეტლით გადაადგილება','Wheelchair mobility')],['sight',t('ორიენტაცია და მხედველობა','Vision and orientation')],['physical',t('ფიზიკური დახმარება','Physical support')],['social',t('კომუნიკაცია და თანხლება','Communication and company')]].map(([v,label])=>`<option value="${v}" ${state.assistance===v?'selected':''}>${label}</option>`).join('')}</select></label></div>${multiday?`<p>${t('მრავალდღიან ტურზე აირჩიე ადგილი, სადაც მეგზური დაგჭირდება.','For a multi-day tour, choose the stop where you need a companion.')}</p>`:''}<p>${t('არჩეული ადგილები, დრო, შესვენებები და ენა გადავა მოთხოვნის ფორმაში. გაგზავნამდე ყველა ეტაპს გადაამოწმებ.','Stops, timing, breaks and language will transfer to the request form for your review before submission.')}</p></details>`;
  }
  function syncStopsPreview(){
    stopsPreviewObserver?.disconnect();stopsPreviewObserver=null;
    const preview=host.querySelector('.tm-stops-preview.is-collapsed'),list=preview?.querySelector('.tm-tour-stops');
    if(!list)return;
    const size=()=>{const cards=list.querySelectorAll('.tm-tour-stop-card');if(cards.length<4)return;const height=cards[2].getBoundingClientRect().bottom-preview.getBoundingClientRect().top+52;preview.style.maxHeight=Math.ceil(height)+'px';};
    size();if(typeof ResizeObserver!=='undefined'){stopsPreviewObserver=new ResizeObserver(size);stopsPreviewObserver.observe(list);}
  }
  function render(){
    if(savedToursOpen)return;
    const sectionStates=new Map([...host.querySelectorAll('details[data-section]')].map(el=>[el.dataset.section,el.open]));
    const plan=planner.summary(state,route),visit=plan.visits,travel=plan.travel;
    const visibleStops=stopsExpanded?state.stops:state.stops.slice(0,4);
    const stopDays=new Map(plan.schedule.filter(row=>!row.place.isBreak).map(row=>[row.place.id,row.day]));
    const groupDays=plan.dayMode&&plan.daysUsed>1&&!reordering;
    if(selectedDay>plan.daysUsed)selectedDay=1;if(plan.daysUsed<2)onlyDay=false;
    const stopCard=(stop,i)=>{const p=at(stop.id);return `<li class="tm-tour-stop-card" data-tour-place-id="${esc(p.id)}"${!groupDays&&!stopsExpanded&&i>=3?' inert aria-hidden="true"':''}><button type="button" class="tm-tour-stop-photo" data-open-tour-place="${esc(p.id)}" aria-label="${esc(name(p))}">${(p.image||p.images?.[0]?.url)?`<img src="${esc(p.image||p.images[0].url)}" alt="${esc(name(p))}" loading="lazy">`:""}<span>${i+1}</span></button><div><button type="button" class="tm-tour-place-name" data-open-tour-place="${esc(p.id)}">${esc(name(p))}</button><small>${esc(city(p))}</small><label class="tm-visit-duration"><span>${t('ადგილზე ყოფნა','Time at this place')}</span><select data-tour-minutes="${i}" aria-label="${esc(name(p))}: ${t('მონახულების დრო','Visit duration')}">${[10,20,30,40,50,60,90,120].map(n=>`<option value="${n}" ${n===stop.minutes?'selected':''}>${minuteText(n)}</option>`).join('')}</select></label></div><div class="tm-tour-stop-actions">${reordering?`<button type="button" data-tour-drag="${i}" aria-label="${t('გადათრევით გადალაგება','Drag to reorder')}">⠿</button>`:''}<button type="button" data-tour-up="${i}" ${i===0?'disabled':''} aria-label="${t('ზემოთ','Move up')}">↑</button><button type="button" data-tour-down="${i}" ${i===state.stops.length-1?'disabled':''} aria-label="${t('ქვემოთ','Move down')}">↓</button><button type="button" data-tour-remove="${i}" aria-label="${t('ამოღება','Remove')}">×</button></div>${renderBreak(stop,i)}</li>`;};
    const stopMarkup=groupDays?[...new Set(state.stops.map(stop=>stopDays.get(stop.id)))].map((day,groupIndex)=>{
      const entries=state.stops.map((stop,i)=>({stop,i})).filter(row=>stopDays.get(row.stop.id)===day),daily=plan.daily.find(item=>item.day===day),schedule=plan.schedule.filter(item=>item.day===day),dailyStart=planner.clock(state.time,0).text,dailyEnd=planner.clock(state.time,(schedule.at(-1)?.departure||0)-(day-1)*1440).text;
      return `<li class="tm-tour-day-group"><details id="tm-tour-day-${day}" data-section="day-${day}" ${groupIndex===0?'open':''}><summary><span><strong>${esc(dayLabel(day))}</strong><small>${dailyStart}–${dailyEnd} · ${entries.length} ${t('ადგილი','places')} · ${durationText(daily?.total||0)}${plan.estimated?' ≈':''}</small></span>${tourIcon('down')}</summary><ol class="tm-tour-stops">${entries.map(row=>stopCard(row.stop,row.i)).join('')}</ol></details></li>`;
    }).join(''):visibleStops.map(stopCard).join('');
    const dateFields=`<div class="tm-journey-fields tm-tour-date-fields"><label>${t('თარიღი','Date')}<input type="date" data-tour-field="date" value="${esc(state.date)}"></label><label>${t('დაწყება','Start')}<input type="time" data-tour-field="time" value="${esc(state.time)}"></label></div>`;
    const routeButton=`<button type="button" data-tour-action="route" aria-busy="${busy}" class="${busy?'tm-is-loading':''}" ${planner.nodes(state).length<2||busy?'disabled':''}>${busy?t('ითვლება…','Calculating…'):route?t('✓ გზა გამოთვლილია','✓ Route calculated'):t('გზის გამოთვლა','Calculate route')}</button>`;
    const savedClean=!!savedId&&!!savedSignature;
    const saveButton=`<button type="button" data-tour-action="${savedId||saveReview?'save':'review-save'}" ${!state.stops.length||savedClean?'disabled':''}>${savedClean?t('✓ შენახულია','✓ Saved'):savedId?t('ცვლილებების შენახვა','Save changes'):saveReview?t('შენახვის დადასტურება','Confirm save'):t('ტურის შენახვა','Save tour')}</button>`;
    const status=`<p class="tm-tour-status${busy?' is-calculating':''}" aria-busy="${busy}" data-journey-status role="status" aria-live="polite">${actionError?'':esc(routeStatus)}</p>${actionError?`<div class="tm-action-error" role="alert"><span>${esc(actionError.message)}</span><button type="button" data-tour-action="${esc(actionError.action)}">${t('სცადე ხელახლა','Try again')}</button></div>`:''}`;
    host.innerHTML=`<div class="tm-journey-back-row"><button type="button" data-tour-action="close"><span>${t('სიაში დაბრუნება','Back to places')}</span></button><button type="button" data-tour-action="my-tours">${t('შენახული ტურები','Saved tours')}</button></div><div class="tm-journey-heading"><div><small>${t('შენი გასვლა','YOUR DAY OUT')}</small><h3>${t('ჩემი ტური','My tour')}</h3>${state.stops.length?`<p class="imv-tour-save-state${savedClean?' is-saved':''}">${savedClean?t('შენახულია ანგარიშში','Saved to your account'):t('შეიცავს შეუნახავ ცვლილებებს','Contains unsaved changes')}</p>`:''}</div></div>
      <nav class="tm-planning-steps" aria-label="${t('ტურის ეტაპები','Tour steps')}">${[t('დაგეგმე','Plan'),t('ადგილები','Places'),t('შეინახე','Save')].map((label,i)=>`<button type="button" data-tour-step="${i+1}" ${!state.stops.length&&i?'disabled':''} class="${activeStep===i+1?'is-current':''}" ${activeStep===i+1?'aria-current="step"':''}><span>${i+1}</span>${label}</button>`).join('')}</nav>
      ${removedStops?`<div class="tm-undo-removal" role="status"><span>${t('ადგილი ამოღებულია','Place removed')}</span><button type="button" data-tour-action="undo-remove">${t('დაბრუნება','Undo')}</button></div>`:''}
      <section class="tm-planning-section" data-planning-step="1">
      <p class="tm-simple-step">${t('1. დაგეგმე ტური','1. Plan your tour')}</p>
      <section class="tm-tour-generator" aria-label="${t('ტურის დაგეგმვა','Tour planning')}">
      ${dateFields}
      ${renderRegions()}
      <div class="tm-journey-fields"><label>${t('ხანგრძლივობა','Duration')}<select data-tour-field="budget">${planner.budgets.map(n=>`<option value="${n}" ${state.budget===n?'selected':''}>${n>=1440?n/1440+' '+t('დღე',n===1440?'day':'days'):n/60+' '+t('სთ','hours')}</option>`).join('')}</select></label><label>${t('ინტერესები','Interests')}<select data-tour-field="theme">${[['all',t('ყველა','All')],['culture',t('კულტურა','Culture')],['nature',t('ბუნება','Nature')],['family',t('ოჯახური','Family')],['quiet',t('მშვიდი გარემო','Quiet environment')]].map(([v,label])=>`<option value="${v}" ${state.theme===v?'selected':''}>${label}</option>`).join('')}</select></label></div>
      ${state.budget>=1440?`<p class="tm-generator-note">${t('დღეში დაახლოებით 8 საათი. ადგილები დღეებისა და ქალაქების მიხედვით დალაგდება.','Around 8 hours per day. Places are grouped by day and city.')}</p>`:''}
      <button class="tm-suggest-tour" type="button" data-tour-action="generate">✦ ${t('შემომთავაზე ტური','Suggest a tour')}</button>
      <p class="tm-generator-status${generationError?' error':''}" data-generation-status role="status" aria-live="polite">${esc(generationMessage)}</p>
      ${state.stops.length?`<p class="tm-generator-note">${t('ახალი შეთავაზება არჩეულ ადგილებს ჩაანაცვლებს.','A new suggestion replaces your selected places.')}</p>`:''}
      ${previousTourStops?`<button class="tm-generator-undo" type="button" data-tour-action="undo-generate">${t('წინა ადგილების დაბრუნება','Restore previous places')}</button>`:''}
      </section>
      ${!state.stops.length?`<div class="tm-empty-state"><strong>${t('საიდან დავიწყოთ?','Where shall we start?')}</strong><p>${t('შეგვიძლია ტური შეგირჩიოთ, ან ადგილები თავად დაამატო.','Get a suggested tour or choose places yourself.')}</p><button type="button" data-tour-action="browse">${t('ადგილების არჩევა','Choose places')}</button></div>`:''}
      </section><section class="tm-planning-section" data-planning-step="2" ${!state.stops.length?'hidden':''}>
      <h4 class="tm-desktop-stage-title">${t('2. გადაამოწმე ადგილები','2. Review your places')}</h4>
      ${groupDays?`<div class="imv-day-map-tools"><button type="button" data-tour-action="filter-day" aria-pressed="${onlyDay}">${t('რუკაზე მხოლოდ დღის ადგილები','Only this day’s places on map')} · ${selectedDay}</button>${onlyDay?`<small>${t('სრული გზის სანახავად გამორთე დღის ფილტრი.','Turn off the day filter to see the full route.')}</small>`:''}</div><nav class="tm-day-shortcuts" aria-label="${t('ტურის დღეები','Tour days')}">${[...new Set(state.stops.map(stop=>stopDays.get(stop.id)))].map(day=>`<button type="button" data-tour-day="${day}" ${selectedDay===day?'aria-current="true"':''} aria-controls="tm-tour-day-${day}">${t('დღე ','Day ')+day}</button>`).join('')}</nav>`:''}
      <p class="tm-selected-heading"><span>${t('არჩეული ადგილები','Selected places')}${state.stops.length?' · '+state.stops.length:''}</span>${stopsExpanded&&state.stops.length>3&&!groupDays?`<button type="button" class="tm-stops-collapse-top" data-tour-action="toggle-stops" aria-controls="tm-selected-stops" aria-expanded="true">${t('ჩაკეცვა','Show less')}</button>`:''}</p>
      ${state.stops.length>1?`<div class="tm-reorder-toolbar"><button type="button" data-tour-action="reorder" aria-pressed="${reordering}">${reordering?t('✓ მზადაა','✓ Done'):t('რიგის შეცვლა','Change order')}</button></div>`:''}
      <div id="tm-selected-stops" class="tm-stops-preview${state.stops.length>3&&!stopsExpanded&&!groupDays?' is-collapsed':''}">
      <ol class="tm-tour-stops">${stopMarkup}</ol></div>
      ${state.stops.length>3&&!groupDays?`<button type="button" class="tm-stops-toggle" data-tour-action="toggle-stops" aria-controls="tm-selected-stops" aria-expanded="${stopsExpanded}"><span>${stopsExpanded?t('ჩაკეცვა','Show less'):t('სრულად ნახვა','Show all')+' · '+state.stops.length}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`:''}
      ${!state.stops.length?`<p class="tm-tour-empty">${t('დაამატე ადგილები რუკიდან ან დააჭირე „შემომთავაზე ტური“.','Add places from the map or choose Suggest a tour.')}</p>`:''}
      ${state.stops.length>=3?`<div class="tm-tour-tools"><button type="button" data-tour-action="optimize">⇄ ${t('რიგის დალაგება','Order stops')}</button></div>`:''}
      ${state.stops.length?`<section class="tm-simple-total tm-duration-card" aria-label="${t('ტურის დრო','Tour timing')}"><div class="tm-duration-card-head"><span>${t('შენი ტურის დრო','Your tour at a glance')}</span>${plan.estimated?`<small>${t('სავარაუდო','Estimated')}</small>`:''}</div><div class="tm-duration-metrics"><div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${plan.dayMode?'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4m8-4v4M4 10h16"/>':'<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>'}</svg><strong>${plan.dayMode?plan.daysUsed+' '+t('დღე',plan.daysUsed===1?'day':'days'):durationText(plan.total)}</strong><span>${plan.dayMode?t('ტურის ხანგრძლივობა','Tour duration'):t('სრული დრო','Total time')}</span></div><div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg><strong>${plan.dayMode?durationText(plan.total):esc(clockText(0))+'–'+esc(clockText(plan.elapsed))}</strong><span>${plan.dayMode?(plan.daysUsed===1?t('ამ დღეში დაგეგმილი','Planned within this day'):t('ამ დღეებში ჯამში','Total across these days')):t('გასვლა — დაბრუნება','Start — finish')}</span></div></div></section>`:''}
      <details class="tm-simple-options tm-route-preferences" data-section="route-settings"><summary>${t('გზის პარამეტრები','Route preferences')}</summary><div class="tm-journey-fields"><label>${t('გადაადგილება','Travel')}<select data-tour-field="mode"><option value="wheelchair" ${state.mode==='wheelchair'?'selected':''}>${t('ეტლი','Wheelchair')}</option><option value="walking" ${state.mode==='walking'?'selected':''}>${t('ფეხით','Walking')}</option></select></label><label>${t('გზა','Route')}<select data-tour-field="preference"><option value="gentle" ${state.preference==='gentle'?'selected':''}>${t('ნაკლები აღმართი','Gentler terrain')}</option><option value="shortest" ${state.preference==='shortest'?'selected':''}>${t('უმოკლესი','Shortest')}</option></select></label><label>${t('დახრილობის ზღვარი','Slope limit')}<select data-tour-field="limit">${[3,6,10,15].map(n=>`<option ${state.limit===n?'selected':''} value="${n}">${n}%</option>`).join('')}</select></label></div><p>${t('ეს არის გზის შესარჩევი პარამეტრი. ობიექტის ხელმისაწვდომობა და მისასვლელი გზის მდგომარეობა ცალ-ცალკე ფასდება.','This is a routing preference. Venue accessibility and the approach route are assessed separately.')}</p></details>
${renderGuide()}
      <details class="tm-simple-options tm-tour-summary" data-section="export"><summary>${t('ტურის შეჯამება','Tour summary')}</summary>
      ${renderPlan(plan)}
      <div class="tm-export-actions">${[['offline-pdf',t('PDF ფაილი','PDF file')],['offline-jpg',t('JPG ფოტო','JPG image')]].map(([action,label])=>`<button type="button" data-tour-action="${action}" ${!state.stops.length||exportBusy?'disabled':''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${label}</span></button>`).join('')}</div>
      ${state.budget>=2880?`<p class="tm-generator-note">${t('JPG — ფოტოები დღეების მიხედვით.','JPG — images grouped by day.')}</p>`:''}
      ${renderPassport()}</details>
      </section><section class="tm-planning-section" data-planning-step="3" ${!state.stops.length?'hidden':''}>
      <p class="tm-simple-step">${t('3. შეინახე ტური','3. Save your tour')}</p>
      <label class="tm-tour-title-field">${t('ტურის სახელი','Tour name')}<input type="text" data-tour-field="title" maxlength="140" required value="${esc(state.title||'')}" placeholder="${t('შეიყვანე ტურის სახელი','Enter a tour name')}"></label>
      <section class="tm-save-review" tabindex="-1" aria-label="${t('გადაამოწმე შენახვამდე','Review before saving')}"><h4>${t('გადაამოწმე შენახვამდე','Review before saving')}</h4><dl><div><dt>${t('თარიღი','Date')}</dt><dd>${state.date?esc(dayLabel(1).split(' · ')[1]||state.date)+' '+esc(state.date.slice(0,4)):t('თარიღი არ აგირჩევია','No date chosen')}</dd></div><div><dt>${t('დაწყება','Start')}</dt><dd>${esc(state.time)}</dd></div><div><dt>${t('ადგილები','Places')}</dt><dd>${state.stops.length}</dd></div><div><dt>${t('ხანგრძლივობა','Duration')}</dt><dd>${plan.dayMode?plan.daysUsed+' '+t('დღე',plan.daysUsed===1?'day':'days')+' · ':''}${durationText(plan.total)}${plan.estimated?' · '+t('სავარაუდო','estimated'):''}</dd></div></dl>${plan.dayMode?`<p>${esc(activeTimeText(plan))}</p>`:''}</section>

      <div class="tm-tour-tools"><button type="button" data-tour-action="share" ${!state.stops.length?'disabled':''}>${t('ბმულის გაზიარება','Share link')}</button></div>
      ${route?`<details class="tm-tour-analysis"><summary>${t('გზის დეტალები','Route details')}</summary><p>${t('ფერი აღნიშნავს დახრილობას: მწვანე — ნაკლები, ყვითელი — საშუალო, წითელი — არჩეულ ზღვარზე ციცაბო; ნაცრისფერი — მონაცემი არ არის.','Slope colours: green — low, yellow — moderate, red — above your limit; grey — missing data.')}</p><div data-tour-analysis></div><ol>${plan.legs.map((leg,i)=>`<li>${esc(name(leg.from))} → ${esc(name(leg.to))} · ${minuteText(leg.duration/60)} ${leg.transfer?t('საავტომობილო ტრანსფერი','Road transfer'):`<button type="button" data-tour-transit="${i}">${t('ტრანსპორტით მისვლა','Public transport')}</button>`}</li>`).join('')}</ol><p>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> · <a href="https://openrouteservice.org/" target="_blank" rel="noopener">openrouteservice</a></p></details>`:''}</section><footer class="tm-tour-sticky-actions" ${!state.stops.length?'hidden':''}><div class="tm-tour-footer-summary"><strong>${state.stops.length} ${t('ადგილი','places')}</strong><span>${durationText(plan.total)}${plan.estimated?' ≈':''}</span></div>${status}<div class="tm-tour-footer-buttons">${routeButton}${saveButton}<button type="button" data-tour-action="guide">${t('მოითხოვე მეგზური','Request a companion')}</button></div>${savedId?`<button type="button" class="tm-saved-tours-link" data-tour-action="my-tours">${t('შენახული ტურები','Saved tours')}</button>`:''}</footer>`;
    if(route?.analysis)host.querySelector('[data-tour-analysis]').innerHTML=route.tools.summaryHtml(route.analysis,ctx.en);
    host.querySelectorAll('details[data-section]').forEach(el=>{if(sectionStates.has(el.dataset.section))el.open=sectionStates.get(el.dataset.section);});
    host.querySelector('.tm-tour-stops')?.classList?.toggle('is-reordering',reordering);
    styleTourIcons();host.querySelectorAll('[data-tour-place-id]').forEach(card=>card.classList.toggle('is-selected',card.dataset.tourPlaceId===selectedTourPlace));
    syncStopsPreview();syncPlanningStage();persist();
  }
  const reorder=stops=>planner.optimize({...state,stops});
  function generationFeedback(message,error=false){
    generationMessage=message;generationError=error;
    const status=host.querySelector('[data-generation-status]');if(status){status.textContent=message;status.classList.toggle('error',error);}
  }
  function generate(){
    const result=planner.suggest(state,ctx.filtered());
    if(result.error)throw Error(result.error==='budget'?t('არჩეული რეგიონები ამ დროში ვერ ეტევა. გაზარდე დრო ან შეამცირე რეგიონები.','These regions exceed your time budget. Allow more time or remove a region.'):result.error==='region'?regionName(result.region)+': '+t('არჩეული ინტერესით ადგილი არ მოიძებნა.','No places match this interest.'):t('ამ ფილტრით ტურისტული ადგილი არ მოიძებნა.','No places match these filters.'));
    previousTourStops=state.stops.map(stop=>({...stop}));previousTourSaved={id:savedId,code:savedCode,signature:savedSignature,title:state.title};state.stops=result.stops;state.title='';savedId='';savedCode='';stopsExpanded=false;reordering=false;invalidate();render();draw(true);const summary=planner.summary(state);const message=t('ტური მზადაა — ','Tour ready — ')+state.stops.length+' '+t('ადგილი','places')+(summary.dayMode?' · '+summary.daysUsed+' '+t('დღე','days'):'')+'.';generationFeedback(message);announce(message);host.querySelector('.tm-selected-heading')?.scrollIntoView({block:'nearest',behavior:'smooth'});
  }
  function pointNearLine(p,coords){
    const k=Math.cos(p.lat*Math.PI/180),x=p.lng*k*111320,y=p.lat*111320;
    for(let i=1;i<coords.length;i++){const a=coords[i-1],b=coords[i],ax=a[0]*k*111320,ay=a[1]*111320,bx=b[0]*k*111320,by=b[1]*111320,dx=bx-ax,dy=by-ay,ratio=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(x-ax-ratio*dx,y-ay-ratio*dy)<25)return true;}return false;
  }
  async function calculate(){
    if(planner.nodes(state).length<2||busy)return;
    actionError=null;const version=++revision;busy=true;controller=new AbortController();const signal=controller.signal;route=null;routeStatus=t('მარშრუტი ითვლება…','Calculating route…');draw();render();
    try{
      const tools=await import('/js/map/route-terrain.js');
      const sequence=planner.nodes(state),chunks=[],features=[],legs=[],renderFeatures=[];
      const wait=ms=>new Promise((resolve,reject)=>{if(signal.aborted){reject(new DOMException('Aborted','AbortError'));return;}const abort=()=>{clearTimeout(timer);reject(new DOMException('Aborted','AbortError'));};const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},ms);signal.addEventListener('abort',abort,{once:true});});
      let fallbackUsed=false;
      const fallback=async(points,driving)=>{
        const token=typeof mapboxgl!=='undefined'?mapboxgl.accessToken:'';
        if(!token)throw Error(t('გზა ვერ გამოითვალა. სცადე ხელახლა.','Could not calculate the route. Try again.'));
        const profile=driving?'driving':'walking';
        const response=await fetch('https://api.mapbox.com/directions/v5/mapbox/'+profile+'/'+points.map(p=>p.join(',')).join(';')+'?geometries=geojson&overview=full&steps=false&access_token='+encodeURIComponent(token),{signal});
        const data=await response.json(),path=data.routes?.[0];
        if(!response.ok||!path?.geometry?.coordinates?.length)throw Error(t('გზა ვერ მოიძებნა. სცადე სხვა ადგილი.','No route found. Try another place.'));
        fallbackUsed=true;
        return {fallback:true,shortest:{type:'Feature',geometry:path.geometry,properties:{summary:{distance:path.distance,duration:path.duration},segments:path.legs.map(leg=>({distance:leg.distance,duration:leg.duration}))}}};
      };
      const post=async(points,avoid=[],driving=false)=>{
        for(let attempt=0;attempt<2;attempt++){
          let r,data;
          try{
            r=await fetch('/terrain-route.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({coordinates:points,limit:state.limit,mobility:driving?'driving':state.mode,avoid}),signal});data=await r.json();
          }catch(error){
            if(signal.aborted||error.name==='AbortError')throw error;
            if(!avoid.length&&r?.status!==429)return fallback(points,driving);
            throw Error(t('მარშრუტის სერვისი ვერ პასუხობს. სცადე მოგვიანებით.','The routing service is unavailable. Please try later.'));
          }
          if(r.status===429&&attempt===0){announce(t('სერვისის ლიმიტს ველოდებით; გაგრძელდება ერთ წუთში.','Waiting for the routing limit; continuing in one minute.'));await wait(61000);continue;}
          if(!r.ok||!data.success){if(!avoid.length&&r.status!==429)return fallback(points,driving);throw Error(t('მარშრუტის სერვისი ვერ პასუხობს. სცადე მოგვიანებით.','The routing service is unavailable. Please try later.'));}return data;
        }
      };
      let avoided=0;
      for(let i=0;i<sequence.length-1;){
        const driving=planner.transfer(sequence[i],sequence[i+1]);let end=i+1;
        while(end<sequence.length-1&&end<i+3&&planner.transfer(sequence[end],sequence[end+1])===driving)end++;
        announce(t('ითვლება მონაკვეთი ','Calculating section ')+(i+1)+'–'+(end+1)+' / '+sequence.length);
        const points=sequence.slice(i,end+1).map(p=>[p.lng,p.lat]),data=await post(points,[],driving);
        let feature=driving||data.fallback?data.shortest:state.preference==='gentle'?data.gentle:data.shortest;
        if(!feature){
          const hint=!driving&&!data.fallback&&state.preference==='gentle'&&data.shortest
            ?t('ნაკლები აღმართის გზა '+state.limit+'%-იანი ზღვარით ვერ მოიძებნა. შეცვალე ზღვარი ან აირჩიე „უმოკლესი“: ','No lower-slope route was found with the '+state.limit+'% limit. Change the limit or choose “Shortest”: ')
            :t('არჩეული პირობებით გზა ვერ მოიძებნა: ','No matching route for: ');
          throw Error(hint+name(sequence[i])+' → '+name(sequence[end]));
        }
        const nearBarriers=driving?[]:barriers.filter(b=>pointNearLine({lat:Number(b.latitude),lng:Number(b.longitude)},feature.geometry.coordinates));
        if(nearBarriers.length>12)throw Error(t('ამ გზაზე ბევრი ბარიერია. შეარჩიე სხვა მონაკვეთი.','Too many barriers affect this route. Choose another section.'));
        const avoid=nearBarriers.map(b=>[Number(b.longitude),Number(b.latitude)]);
        if(avoid.length){const rerouted=await post(points,avoid);if(!rerouted.gentle)throw Error(t('ბარიერის შემოვლითი გზა ვერ მოიძებნა.','No barrier detour found.'));feature=rerouted.gentle;if(barriers.some(b=>pointNearLine({lat:Number(b.latitude),lng:Number(b.longitude)},feature.geometry.coordinates)))throw Error(t('შემოვლითი გზის გავლა ვერ დადასტურდა.','A clear detour could not be confirmed.'));avoided+=avoid.length;}
        const segments=feature.properties.segments||[];if(segments.length!==end-i)throw Error(t('გაჩერებების გზის მონაცემები არასრულია.','The route has incomplete stop data.'));
        legs.push(...segments.map(segment=>({duration:segment.duration,distance:segment.distance,transfer:driving})));
        chunks.push(feature);
        if(driving)renderFeatures.push({...feature,properties:{...feature.properties,level:'transfer'}});
        else{const analysis=await tools.analyzeLine(feature.geometry.coordinates,'',state.limit);features.push(analysis);renderFeatures.push(...(analysis.features.length?analysis.features:[{...feature,properties:{...feature.properties,level:'unknown'}}]));}
        i=end;
      }
      if(version!==revision)return;
      route={features:chunks,legs,distance:chunks.reduce((n,f)=>n+f.properties.summary.distance,0),duration:chunks.reduce((n,f)=>n+f.properties.summary.duration,0),analysis:tools.combine(features),renderFeatures,tools};
      routeStatus=(fallbackUsed?t('ნაჩვენებია ჩვეულებრივი გზა; ეტლით მისაწვდომობა გადასამოწმებელია.','General route shown; wheelchair access needs checking.'):t('გზა გამოთვლილია.','Route calculated.'))+(avoided?' '+t('დადასტურებულ ბარიერებს ავუარეთ გვერდი.','Confirmed barriers were avoided.'):'')+(!barriersAvailable?' '+t('ბარიერების განახლებული სია ვერ ჩაიტვირთა.','The current barrier list is unavailable.'):'');
      draw(true);

    }catch(error){if(error.name!=='AbortError'&&version===revision){const message=/load failed|failed to fetch|networkerror|network request failed|fetch.*module|importing.*module/i.test(error.message||'')?t('გზის სერვისთან დაკავშირება ვერ მოხერხდა. შეამოწმე ინტერნეტი და სცადე ხელახლა.','Could not connect to the routing service. Check your connection and try again.'):error.message;actionError={action:'route',message};announce(message);window.showToast?.(message,'error');}}
    finally{if(version===revision){busy=false;render();}}
  }
  function clearMarkers(){markers.forEach(m=>m.remove());markers=[];}
  function draw(fit=false){
    const planForMap=planner.summary(state,route);if(planForMap.daysUsed<2)onlyDay=false;if(selectedDay>planForMap.daysUsed)selectedDay=1;
    pendingFit=pendingFit||fit;
    const map=ctx.map;if(!map||(!map.isStyleLoaded()&&!map.getStyle?.()?.layers?.length)){
      if(map&&!waitingForMap){waitingForMap=true;map.once('idle',()=>{waitingForMap=false;draw();});}return;
    }
    active=typeof window.tourismMapMode==='boolean'?window.tourismMapMode:panel.classList.contains('active')&&!document.querySelector('.desktop-left-column')?.classList.contains('drawer-closed');
    fit=pendingFit&&active;if(active)pendingFit=false;clearMarkers();
    if(!map.getSource('tm-tour-route')){map.addSource('tm-tour-route',{type:'geojson',data:{type:'FeatureCollection',features:[]}});map.addLayer({id:'tm-tour-route-outline',type:'line',source:'tm-tour-route',paint:{'line-color':'#fff','line-width':8,'line-opacity':.9},layout:{'line-cap':'round','line-join':'round'}});map.addLayer({id:'tm-tour-route-line',type:'line',source:'tm-tour-route',filter:['!=',['get','level'],'transfer'],paint:{'line-width':4,'line-color':['match',['get','level'],'steep','#dc4545','moderate','#c38812','low','#13866a','#7f7f7f']},layout:{'line-cap':'round','line-join':'round'}});}
    if(!map.getLayer('tm-tour-transfer-line'))map.addLayer({id:'tm-tour-transfer-line',type:'line',source:'tm-tour-route',filter:['==',['get','level'],'transfer'],paint:{'line-color':'#e8560c','line-width':4,'line-dasharray':[2,2]},layout:{'line-cap':'round','line-join':'round'}});
    map.getSource('tm-tour-route').setData({type:'FeatureCollection',features:active&&route&&!onlyDay?(route.renderFeatures|| (route.analysis.features.length?route.analysis.features:route.features)):[]});
    if(active)for(const id of ['tm-tour-route-outline','tm-tour-route-line','tm-tour-transfer-line'])map.moveLayer(id);
    if(!active)return;
    const coords=[];
    const days=new Map(planner.summary(state,route).schedule.map(item=>[item.place.id,item.day]));
    planner.nodes(state).filter(p=>!onlyDay||days.get(p.id)===selectedDay).forEach(p=>{const index=state.stops.findIndex(s=>s.id===p.stopId)+1,button=document.createElement('button');button.type='button';button.className='tm-tour-number-pin'+(p.isBreak?' tm-tour-food-pin':'')+(p.stopId===selectedTourPlace?' is-selected':'');button.dataset.tourPinPlace=p.stopId;button.textContent=p.isBreak?'🍴':index;button.title=name(p);button.setAttribute('aria-label',(p.isBreak?t('კვების გაჩერება','Food stop'):index)+'. '+name(p));button.onclick=()=>p.isBreak?navigate(at(p.stopId),p):ctx.selectPlace(p);markers.push(new mapboxgl.Marker({element:button}).setLngLat([p.lng,p.lat]).addTo(map));coords.push([p.lng,p.lat]);});
    if(fit&&coords.length){const bounds=new mapboxgl.LngLatBounds(coords[0],coords[0]);for(const c of coords)bounds.extend(c);if(route&&!onlyDay)for(const f of route.features)for(const c of f.geometry.coordinates)bounds.extend(c.slice(0,2));const canvas=map.getCanvas(),width=canvas.clientWidth||innerWidth,height=canvas.clientHeight||innerHeight,drawer=document.querySelector('.desktop-left-column');map.resize();map.fitBounds(bounds,{padding:{left:innerWidth>768?Math.min((drawer?.getBoundingClientRect().right||440)+20,width*.65):24,right:24,top:innerWidth<=768?100:60,bottom:innerWidth<=768?Math.min(height*.52,height-180):60},maxZoom:16,duration:650});}
  }
  async function navigate(from,to,transport='direct'){
    try{
    removeCollapsedRouteControls();
    const previous=captureReturnContext();
    previous.place=previous.place||at(to.id)||at(to.stopId)||null;
    await window.ensureNavigatorLoaded();
    if(!window.navState)throw Error(t('ნავიგატორი ვერ ჩაიტვირთა.','Navigator could not load.'));
    window.clearFullNavigatorRoute?.();clearReturnContext();
    window.navState.mode=state.mode;window.navState.transport=transport;window.navState.slopeLimit=state.limit;window.navState.terrainPreference=state.preference;window.navState.waypoints=[];
    window.navState.origin=from?{name:name(from),lat:from.lat,lng:from.lng}:null;
    ctx.closeDetail();
    document.getElementById('drawer-view-navigator')?.classList.remove('mobile-dock-window-open');
    window.switchDrawerView('tourism',{source:'tourism-map',preserveNavigatorRoute:true});
    window.togglePlacesDrawer(false);ctx.refreshMode?.();
    window.handleNavigatorViewOpen({titleGE:name(to),titleEN:name(to),lat:to.lat,lng:to.lng});
    const input=document.getElementById('nav-input-origin');if(input&&from)input.value=name(from);
    showCollapsedRouteControls(previous);
    }catch(error){if(window.showToast)window.showToast(error.message,'error');else announce(error.message);}
  }
  async function saveAccount(){
    if(!state.title.trim())throw Error(t('შეიყვანე ტურის სახელი.','Enter a tour name.'));
    const response=await fetch('/outing-api.php?catalog=1'),account=await response.json();
    if(!account.signed_in){window.openAuthModal?.();throw Error(t('ანგარიშში შესანახად გაიარე ავტორიზაცია.','Sign in to save this tour to your account.'));}
    const details={start_time:state.time,meeting_point:name(at(state.stops[0].id)),guide_scope:'none',guide_minutes:Math.min(1440,Math.max(30,planner.summary(state,route).total))};
    details.tourism=planner.preferences(state);
    const payload={action:'save',id:savedId,title:state.title.trim(),notes:t('ტურისტული გასვლა','Sightseeing tour'),visit_date:state.date,needs:state.mode==='wheelchair'?['wheelchair']:[],stops:state.stops.map(s=>({place_id:at(s.id).outingId,minutes:s.minutes,time:'',note:''})),details,csrf:account.csrf};
    const current=JSON.stringify(payload);if(savedId&&savedSignature===current)return savedId;
    const r=await fetch('/outing-api.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}),data=await r.json();if(!r.ok||!data.ok)throw Error(data.error||t('შენახვა ვერ შესრულდა.','Could not save.'));savedId=data.id;savedCode=data.plan?.tour_code||'';savedSignature=JSON.stringify({...payload,id:savedId});return savedId;
  }
  async function companion(){
    const previous=captureReturnContext();
    if(!state.title.trim())throw Error(t('შეიყვანე ტურის სახელი.','Enter a tour name.'));
    if(!window.prepareVoiceCompanionDraft)throw Error(t('მეგზურის ფორმა იტვირთება. სცადე ხელახლა.','The companion form is loading. Please retry.'));
    const account=await (await fetch('/outing-api.php?account=1')).json();if(!account.signed_in){window.openAuthModal?.();throw Error(t('მეგზურის მოთხოვნისთვის გაიარე ავტორიზაცია.','Sign in to request a companion.'));}
    const plan=planner.summary(state,route),selected=state.stops.find(s=>s.id===state.guideStop)||state.stops[0];
    const local=state.guideScope==='stop';if(plan.dayMode&&plan.daysUsed>1&&!local)throw Error(t('მრავალდღიანი ტურისთვის მეგზურის პარამეტრებში აირჩიე კონკრეტული ადგილი.','For a multi-day tour, choose a specific stop in companion preferences.'));
    const guideStops=plan.dayMode&&plan.daysUsed>1?[selected]:state.stops,guideState={...state,stops:guideStops};
    const arrival=local?(plan.schedule.find(row=>!row.place.isBreak&&row.place.stopId===selected.id)?.arrival||0):0;
    const length=local?selected.minutes:Math.max(60,plan.total);
    if(length>1440)throw Error(t('მეგზურის მოთხოვნისთვის ეს ტური რამდენიმე გასვლად დაყავი.','Split this tour into shorter outings before requesting a companion.'));
    const start=planner.clock(state.time,arrival).text,end=planner.clock(state.time,arrival+length).text;
    const breakNotes=state.stops.filter(s=>s.breakMinutes).map(s=>name(at(s.id))+': '+minuteText(s.breakMinutes)+(s.breakVenueId?' · '+name(planner.nearbyFood(s.id).find(p=>String(p.id)===s.breakVenueId)||at(s.id)):''));
    const notes=t('ტურისტული ტური: ','Sightseeing tour: ')+state.stops.map(s=>name(at(s.id))).join(' → ')+(breakNotes.length?'\n'+t('შესვენებები: ','Breaks: ')+breakNotes.join('; '):'')+(plan.estimated?'\n'+t('დრო წინასწარია; გზის გამოთვლით გადაამოწმე.','Timing is preliminary; verify by calculating the route.'):'')+(plan.transfers?'\n'+t('ქალაქებს შორის საჭიროა წინასწარ შეთანხმებული ტრანსპორტი.','Intercity transport must be arranged separately.'):'');
    ctx.closeDetail();
    await window.prepareVoiceCompanionDraft({source:'tourism',tourism:planner.preferences(guideState),tour_title:state.title.trim(),saved_plan_id:guideStops.length===state.stops.length?savedId:'',parent_tour_id:guideStops.length<state.stops.length?savedId:'',place_ids:guideStops.map(s=>at(s.id).outingId),stop_minutes:Object.fromEntries(guideStops.map(s=>[at(s.id).outingId,s.minutes])),guide_stop_id:local?at(selected.id).outingId:null,date:planner.dateAt(state.date,arrival,state.time),start_time:start,end_time:end,meeting_point:name(at(local?selected.id:state.stops[0].id)),notes,language:state.language,assistance_type:state.assistance,adapted_vehicle:plan.transfers&&state.mode==='wheelchair'?'yes':'no',guide_scope:state.guideScope,company:'alone'});
    installReturnContext(previous,'companion');
  }
  function updateTourTitle(value){
    state.title=String(value).trim().slice(0,140);savedSignature='';saveReview=false;actionError=null;persist();
    const button=host.querySelector('.tm-tour-footer-buttons [data-tour-action="save"],.tm-tour-footer-buttons [data-tour-action="review-save"]');
    if(button){button.dataset.tourAction=savedId?'save':'review-save';button.disabled=!state.stops.length;button.textContent=savedId?t('ცვლილებების შენახვა','Save changes'):t('ტურის შენახვა','Save tour');}
    const badge=host.querySelector('.imv-tour-save-state');if(badge){badge.textContent=t('შეიცავს შეუნახავ ცვლილებებს','Contains unsaved changes');badge.classList.remove('is-saved');}
  }
  host.addEventListener('input',event=>{if(event.target.dataset.tourField==='title')updateTourTitle(event.target.value);});
  host.addEventListener('change',event=>{const el=event.target;if(el.dataset.tourField==='title'){updateTourTitle(el.value);return;}if(el.dataset.tourField){const field=el.dataset.tourField;state[field]=['budget','limit'].includes(field)?Number(el.value):el.value;invalidate();render();}if(el.dataset.breakField!==undefined){const stop=state.stops[Number(el.dataset.breakStop)];if(!stop)return;stop[el.dataset.breakField]=el.dataset.breakField==='breakMinutes'?Number(el.value):el.value;if(el.dataset.breakField==='breakKind'&&el.value==='food'&&!stop.breakMinutes)stop.breakMinutes=30;state=clean(state);invalidate();render();}
    if(el.dataset.tourMinutes!==undefined){state.stops[Number(el.dataset.tourMinutes)].minutes=Number(el.value);invalidate();render();}});
  function openTourPlace(id){
    const place=at(id);if(!place)return;
    selectedTourPlace=id;host.querySelectorAll('[data-tour-place-id]').forEach(card=>card.classList.toggle('is-selected',card.dataset.tourPlaceId===id));
    detailTourReturn={scroll:host.scrollTop,camera:ctx.map?.getCenter?{center:ctx.map.getCenter(),zoom:ctx.map.getZoom()}:null,placeId:id};ctx.selectPlace(place);
  }
  async function openMyTours(){
    savedToursOpen=true;
    host.innerHTML=`<div class="tm-journey-back-row"><button type="button" data-tour-action="back-to-planner">${t('ტურის დაგეგმვაზე დაბრუნება','Back to planner')}</button></div>
      <h3 class="tm-saved-tours-title" tabindex="-1">${t('შენახული ტურები','Saved tours')}</h3>
      <div data-saved-tours-content aria-live="polite"><p>${t('ტურები იტვირთება…','Loading tours…')}</p></div>`;
    host.scrollTop=0;
    host.querySelector('.tm-saved-tours-title').focus({preventScroll:true});
    const content=host.querySelector('[data-saved-tours-content]');
    try{
      const response=await fetch('/outing-api.php?mode=mine',{cache:'no-store'}),data=await response.json();
      if(!response.ok||!data.ok)throw Error(t('ტურები ვერ ჩაიტვირთა.','Could not load saved tours.'));
      if(!savedToursOpen||!content.isConnected)return;
      const tours=(data.plans||[]).filter(plan=>plan.details?.tourism&&!plan.guide?.id);
      if(!tours.length){
        content.textContent=t('შენახული ტურები ჯერ არ გაქვს.','You have no saved tours yet.');
        return;
      }
      const list=document.createElement('ul');list.className='tm-saved-tours-list';
      for(const plan of tours){
        const card=document.createElement('li');
        card.innerHTML=`<button type="button" class="tm-saved-tour-open"><strong>${esc(plan.title||t('ტური','Tour'))}</strong><span>${(plan.stops||[]).length} ${t('ობიექტი','places')}${plan.visit_date?' · '+esc(plan.visit_date):''}</span></button>
          <button type="button" class="tm-saved-tour-delete" data-outing-delete="${esc(plan.id)}">${t('წაშლა','Delete')}</button>`;
        card.querySelector('.tm-saved-tour-open').onclick=()=>window.openTourismSavedPlan(plan);
        list.append(card);
      }
      content.replaceChildren(list);
    }catch(error){
      if(!savedToursOpen||!content.isConnected)return;
      content.innerHTML=`<p role="alert">${esc(t('ტურები ვერ ჩაიტვირთა.','Could not load saved tours.'))}</p><button type="button" class="tm-saved-tour-delete" data-tour-action="my-tours">${t('სცადე ხელახლა','Try again')}</button>`;
    }
  }
  host.addEventListener('click',async event=>{
    const target=event.target.closest('button');if(!target){const card=event.target.closest('.tm-tour-stop-card');if(card&&!event.target.closest('input,select,label,summary,a,details'))openTourPlace(card.dataset.tourPlaceId);return;}
    let previousLabel='',previousHTML='';
    try{
      for(const [attr,delta] of [['tourUp',-1],['tourDown',1]])if(target.dataset[attr]!==undefined){const i=Number(target.dataset[attr]),j=i+delta;if(j>=0&&j<state.stops.length){[state.stops[i],state.stops[j]]=[state.stops[j],state.stops[i]];invalidate();render();}return;}
      if(target.dataset.tourDay){selectedDay=Number(target.dataset.tourDay);if(onlyDay){draw(true);const filter=host.querySelector('[data-tour-action="filter-day"]');if(filter)filter.textContent=t('რუკაზე მხოლოდ დღის ადგილები','Only this day’s places on map')+' · '+selectedDay;}const day=host.querySelector('#tm-tour-day-'+target.dataset.tourDay);if(day){host.querySelectorAll('[data-tour-day]').forEach(button=>{if(button.dataset.tourDay===target.dataset.tourDay)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');});day.open=true;day.scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});day.querySelector('summary')?.focus({preventScroll:true});}return;}
      if(target.dataset.tourStep){const section=host.querySelector('[data-planning-step="'+target.dataset.tourStep+'"]');section?.scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return;}
      if(handleRegionAction(target))return;
      if(target.dataset.tourRemove!==undefined){removedStops={stops:state.stops.map(stop=>({...stop})),guideStop:state.guideStop};state.stops.splice(Number(target.dataset.tourRemove),1);if(state.stops.length<2){reordering=false;stopsExpanded=reorderPreview;}invalidate(true);render();return;}
      if(target.dataset.openTourPlace){openTourPlace(target.dataset.openTourPlace);return;}
      if(target.dataset.tourTransit!==undefined){const leg=planner.summary(state,route).legs[Number(target.dataset.tourTransit)];navigate(leg.from,leg.to,'bus');return;}
      const action=target.dataset.tourAction;
      if(action==='back-to-planner'){open();host.querySelector('[data-tour-action="my-tours"]')?.focus();return;}
      if(action==='filter-day'){onlyDay=!onlyDay;const scroll=host.scrollTop;render();host.scrollTop=scroll;draw(true);return;}
      if(action==='undo-remove'&&removedStops){const previous=removedStops;state.stops=previous.stops;state.guideStop=previous.guideStop;invalidate();render();draw();return;}
      if(action==='review-save'){saveReview=true;const scroll=host.scrollTop;render();host.scrollTop=scroll;host.querySelector('[data-planning-step="3"]')?.scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});if(!state.title.trim()){host.querySelector('[data-tour-field="title"]')?.reportValidity();host.querySelector('[data-tour-field="title"]')?.focus({preventScroll:true});return;}host.querySelector('.tm-save-review')?.focus({preventScroll:true});return;}
      if(action==='browse'){setOpen(false);ctx.closeDetail();document.getElementById('tm-search')?.focus();return;}
      if(actionError&&action===actionError.action)actionError=null;
      if(action==='reorder'){const scroll=host.scrollTop;reordering=!reordering;if(reordering){reorderPreview=stopsExpanded;stopsExpanded=true;}else stopsExpanded=reorderPreview;render();host.scrollTop=scroll;return;}
      if(['save','guide','my-tours','share','offline-pdf','offline-jpg'].includes(action)){
        if(pendingAction)return;
        pendingAction=action;previousLabel=target.textContent;previousHTML=target.innerHTML;target.disabled=true;target.setAttribute('aria-busy','true');target.classList.add('tm-is-loading');target.textContent=action==='save'?t('ინახება…','Saving…'):['guide','my-tours'].includes(action)?t('იხსნება…','Opening…'):t('მზადდება…','Preparing…');
      }
      if(action==='my-tours'){await openMyTours();return;}
      if(action==='toggle-stops'){
        const scroll=host.scrollTop;stopsExpanded=!stopsExpanded;render();
        if(stopsExpanded)host.scrollTop=scroll;else host.querySelector('.tm-selected-heading')?.scrollIntoView({block:'nearest',behavior:'smooth'});
        return;
      }
      if(action==='close')setOpen(false);
      if(action==='generate')generate();
      if(action==='undo-generate'&&previousTourStops){state.stops=previousTourStops;state.title=previousTourSaved?.title||'';savedId=previousTourSaved?.id||'';savedCode=previousTourSaved?.code||'';const signature=previousTourSaved?.signature||'';previousTourStops=null;previousTourSaved=null;invalidate();savedSignature=signature;render();draw(true);announce(t('წინა ადგილები დაბრუნებულია.','Previous places restored.'));}
      if(action==='optimize'){const before=planner.summary(state).distance;state.stops=reorder(state.stops);invalidate();render();draw(true);const after=planner.summary(state).distance;announce(t('რიგი დალაგებულია რეგიონების თანმიმდევრობის შენარჩუნებით. მანძილის წინასწარი ცვლილება: ','Stops ordered within your city sequence. Preliminary distance change: ')+((after-before)/1000).toFixed(1)+' km');}
      if(action==='route')await calculate();
      if(action==='save'){await saveAccount();window.refreshOutingProfileInvites?.(true);announce((savedCode?savedCode+' · ':'')+t('ტური შენახულია.','Tour saved.'));const scroll=host.scrollTop;render();host.scrollTop=scroll;}
      if(action==='guide')await companion();
      if(action==='offline-pdf'||action==='offline-jpg'){
        if(exportBusy||!state.stops.length)return;exportBusy=true;
        host.querySelectorAll('[data-tour-action^="offline-"]').forEach(button=>button.disabled=true);
        announce(t('ტურის ბარათი მზადდება…','Preparing your tour card…'));
        try{
          const {tourOfflineModel,downloadOfflineTour}=await import('./tourism-offline.js?v=20261018-6');
          const model=tourOfflineModel({code:savedCode,state:clean(state),plan:planner.summary(state,route),places,name,city,region,en:ctx.en,clock:planner.clock});
          const result=await downloadOfflineTour(model,{format:action==='offline-pdf'?'pdf':'jpg',font:getComputedStyle(host).fontFamily,progress:(done,total)=>announce(t('იტვირთება ფოტოები: ','Loading photos: ')+done+' / '+total)});
          announce(result.cancelled?t('შენახვა გაუქმებულია.','Saving cancelled.'):t('ბარათი მზადაა. შეინახე მოწყობილობაზე, რომ ინტერნეტის გარეშეც გახსნა.','Your card is ready. Save it on your device to open offline.')+(result.missing?' '+result.missing+' '+t('ფოტო ვერ ჩაიტვირთა.','photos could not load.'):''));
        }finally{exportBusy=false;host.querySelectorAll('[data-tour-action^="offline-"]').forEach(button=>button.disabled=!state.stops.length);}
      }
      if(action==='share'){
        const encoded=btoa(unescape(encodeURIComponent(JSON.stringify(state)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
        const url=new URL(ctx.en?'/en/tourism':'/tourism',location.origin);url.hash='tour='+encoded;
        if(navigator.share)try{await navigator.share({title:state.title||t('ჩემი ტურისტული ტური','My sightseeing tour'),url:url.href});return;}catch(e){if(e.name==='AbortError')return;}
        try{await navigator.clipboard.writeText(url.href);announce(t('ბმული დაკოპირებულია.','Link copied.'));}catch(e){const input=document.createElement('input');input.readOnly=true;input.value=url.href;input.setAttribute('aria-label',t('ტურის ბმული','Tour link'));host.append(input);input.focus();input.select();}
      }
      }catch(error){if(target.dataset.tourAction==='generate'){generationFeedback(error.message,true);host.querySelector('[data-generation-status]')?.scrollIntoView({block:'nearest',behavior:'smooth'});}else if(['route','save','guide','my-tours','offline-pdf','offline-jpg'].includes(target.dataset.tourAction)){actionError={action:target.dataset.tourAction,message:error.message};routeStatus='';const scroll=host.scrollTop;render();host.scrollTop=scroll;}announce(error.message);}finally{if(previousLabel){pendingAction='';if(target.isConnected){if(previousHTML)target.innerHTML=previousHTML;else target.textContent=previousLabel;target.removeAttribute('aria-busy');target.classList.remove('tm-is-loading');}}if(target.isConnected)target.disabled=target.dataset.tourAction==='save'&&!!savedId&&!!savedSignature;}
  });
  // Dragging is limited to the dedicated handle so scrolling and ordinary card actions stay available.
  let drag=null;
  host.addEventListener('pointerdown',event=>{const handle=event.target.closest('[data-tour-drag]');if(!handle||event.button>0)return;const card=handle.closest('.tm-tour-stop-card');drag={id:event.pointerId,index:Number(handle.dataset.tourDrag),target:Number(handle.dataset.tourDrag),start:event.clientY,card,handle};handle.setPointerCapture(event.pointerId);card.classList.add('is-dragging');event.preventDefault();});
  host.addEventListener('pointermove',event=>{if(!drag||event.pointerId!==drag.id)return;event.preventDefault();drag.card.style.transform='translateY('+(event.clientY-drag.start)+'px)';const cards=[...host.querySelectorAll('.tm-tour-stop-card')];let target=drag.index;for(const card of cards){if(card===drag.card)continue;const bounds=card.getBoundingClientRect();card.classList.remove('is-drop-target');if(event.clientY>=bounds.top&&event.clientY<=bounds.bottom){target=Number(card.querySelector('[data-tour-drag]').dataset.tourDrag);card.classList.add('is-drop-target');}}drag.target=target;const bounds=host.getBoundingClientRect();if(event.clientY<bounds.top+70)host.scrollTop-=12;else if(event.clientY>bounds.bottom-80)host.scrollTop+=12;});
  function endDrag(event){if(!drag||event.pointerId!==drag.id)return;const current=drag;drag=null;current.card.style.transform='';current.card.classList.remove('is-dragging');host.querySelectorAll('.is-drop-target').forEach(el=>el.classList.remove('is-drop-target'));if(event.type!=='pointercancel'&&current.target!==current.index){const scroll=host.scrollTop,[stop]=state.stops.splice(current.index,1);state.stops.splice(current.target,0,stop);invalidate();render();host.scrollTop=scroll;draw();host.querySelector('[data-tour-drag="'+current.target+'"]')?.focus({preventScroll:true});}}
  host.addEventListener('pointerup',endDrag);host.addEventListener('pointercancel',endDrag);
  const detailLabels={entrance:t('უსაფეხურო შესასვლელი','Step-free entrance'),ramp:t('პანდუსი','Ramp'),lift:t('ლიფტი','Lift'),toilet:t('ადაპტირებული საპირფარეშო','Accessible toilet'),parking:t('შშმპ პარკირება','Accessible parking'),tactile:t('ტაქტილური ბილიკი','Tactile paving'),quiet:t('მშვიდი გარემო','Quiet environment')};
  let facilityMarkers=[];
  const clearFacilities=()=>{facilityMarkers.forEach(marker=>marker.remove());facilityMarkers=[];};
  function enhance(place,detail){
    currentDetailPlace=place;selectedTourPlace=place.id;document.querySelectorAll?.('[data-tour-pin-place]').forEach(pin=>{pin.classList.toggle('is-selected',pin.dataset.tourPinPlace===place.id);});host.querySelectorAll('[data-tour-place-id]').forEach(card=>card.classList.toggle('is-selected',card.dataset.tourPlaceId===place.id));
    if(!host.hidden){
      if(!detailTourReturn)detailTourReturn={scroll:host.scrollTop,camera:null,placeId:place.id};
      const back=document.createElement('button');back.type='button';back.className='tm-back-to-tour';back.innerHTML='<span>'+t('ჩემს ტურში დაბრუნება','Back to my tour')+'</span>';back.setAttribute('aria-label',t('ჩემს ტურში დაბრუნება','Back to my tour'));
      back.onclick=()=>{const previous=detailTourReturn;detailTourReturn=null;ctx.closeDetail();setOpen(true);requestAnimationFrame(()=>{host.scrollTop=previous?.scroll||0;if(previous?.camera)ctx.map?.jumpTo(previous.camera);host.querySelector('[data-open-tour-place="'+(previous?.placeId||'')+'"]')?.focus({preventScroll:true});syncPlanningStage();});};
      const headerBack=document.querySelector?.('.tm-tourism-detail-back');
      if(headerBack){headerBack.innerHTML=back.innerHTML;headerBack.setAttribute('aria-label',t('ჩემს ტურში დაბრუნება','Back to my tour'));headerBack.onclick=back.onclick;}else detail.insertAdjacentElement('afterbegin',back);
    }
    clearFacilities();
    const actions=document.createElement('div');actions.className='tm-tour-detail-actions';actions.innerHTML=`<button type="button" data-tour-add>${tourIcon('plus')}<span>${t('ტურში დამატება','Add to my tour')}</span></button><button type="button" data-tour-navigate>${tourIcon('route')}<span>${t('როგორ მივიდე','Directions')}</span></button>`;detail.querySelector('.tm-detail-city').after(actions);
    actions.querySelector('[data-tour-add]').onclick=()=>{add(place);ctx.closeDetail();draw();};actions.querySelector('[data-tour-navigate]').onclick=()=>navigate(null,place);
    const passport=place.passport||{},data=passport.details||{},section=document.createElement('details');section.className='tm-passport tm-detail-options';
    section.innerHTML=`<summary>${t('ხელმისაწვდომობის დეტალები','Accessibility details')}</summary><p class="tm-passport-source">${passport.source==='administration'?t('ინფორმაცია მოწოდებულია ადმინისტრაციის მიერ','Information supplied by the administration'):t('მითითებული ინფორმაცია','Recorded information')}${passport.date?' · '+esc(String(passport.date).slice(0,10)):''}</p><dl>${Object.entries(detailLabels).map(([key,label])=>`<div><dt>${label}</dt><dd class="${data[key]==='yes'?'known':''}">${({yes:t('კი','Yes'),no:t('არა','No'),partial:t('ნაწილობრივ','Partial')})[data[key]]||t('დასაზუსტებელია','Not recorded')}</dd></div>`).join('')}<div><dt>${t('საფარი','Surface')}</dt><dd>${esc(({asphalt:t('ასფალტი','Asphalt'),paved:t('მყარი საფარი','Paved'),cobblestone:t('ქვაფენილი','Cobblestone'),gravel:t('ხრეში','Gravel'),ground:t('გრუნტი','Ground')})[data.surface]||t('დასაზუსტებელია','Not recorded'))}</dd></div></dl>${data[ctx.en?'noteEn':'noteKa']?`<p>${esc(data[ctx.en?'noteEn':'noteKa'])}</p>`:''}${passport.openData?`<details><summary>${t('ღია წყაროს ჩანაწერი','Open-data record')}</summary><p>${esc(Object.entries(passport.openData.tags||{}).map(([k,v])=>k+': '+v).join(' · '))}</p><a href="${esc(passport.openData.sourceUrl)}" target="_blank" rel="noopener">OpenStreetMap ↗</a><small>${esc(String(passport.openData.date||'').slice(0,10))}</small></details>`:''}`;
    detail.querySelector('.tm-accessibility').after(section);
    if(passport.sourceConflict){const note=document.createElement('p');note.className='tm-tour-warning';note.textContent=t('ადმინისტრაციის ინფორმაციით ადგილი ხელმისაწვდომია; OpenStreetMap-ში განსხვავებული ჩანაწერია. იხილე წყარო და მისი თარიღი ქვემოთ.','The administration reports this place as accessible; OpenStreetMap has a different record. See the source and its date below.');section.querySelector('summary').after(note);}
    const nearby=document.createElement('details');nearby.className='tm-nearby tm-detail-options';nearby.innerHTML=`<summary>${t('რა არის ახლოს?','What’s nearby?')}</summary><button type="button" class="tm-tour-show-facilities">${t('რუკაზე ჩვენება','Show on map')}</button>`;
    const nearbyPlaces=[];
    for(const [kind,label] of [['parking',t('შშმპ პარკირება','Accessible parking')],['food',t('საკვები ობიექტები','Food venues')],['stop',t('ხელმისაწვდომი გაჩერებები','Accessible stops')]]){
      const found=infrastructure.filter(p=>p.kind===kind&&(kind==='food'||p.wheelchair)).map(p=>({...p,metres:distance(place,p)})).filter(p=>p.metres<=2000).sort((a,b)=>a.metres-b.metres).filter((p,i,a)=>a.findIndex(x=>distance(x,p)<15&&x.kind===p.kind)===i).slice(0,3);
      nearbyPlaces.push(...found);
      const group=document.createElement('div');group.className='tm-nearby-group';group.innerHTML=`<strong>${label}</strong>${found.length?found.map((p,i)=>`<button type="button" data-nearby="${i}"><span>${esc((ctx.en?p.name:p.nameKa)||p.name||label)}${kind==='food'?` <span class="tm-food-toilet ${p.hasToilet?'known':''}" title="${p.hasToilet?t('საპირფარეშო მითითებულია','Toilet recorded'):t('საპირფარეშო დასაზუსტებელია','Toilet unconfirmed')}" aria-label="${p.hasToilet?t('საპირფარეშო მითითებულია','Toilet recorded'):t('საპირფარეშოს მონაცემი არ გვაქვს','Toilet not recorded')}">${p.hasToilet?'WC ✓':t('WC დასაზუსტებელია','WC unconfirmed')}</span>`:''}</span><small>${Math.round(p.metres)} ${t('მ','m')} ↗</small></button>`).join(''):`<small>${t('2 კმ-ში მონაცემი არ გვაქვს.','No records within 2 km.')}</small>`}`;
      group.querySelectorAll('[data-nearby]').forEach(button=>button.onclick=()=>{const p=found[Number(button.dataset.nearby)];navigate(place,{...p,name:p.name||label,nameKa:p.nameKa||label});});nearby.append(group);
    }
    nearby.insertAdjacentHTML('beforeend',`<p>${t('მანძილი პირდაპირი ხაზითაა. ღილაკით შეამოწმე მისასვლელი გზა.','Distances are straight-line estimates. Open directions to check the approach.')}</p>`);section.after(nearby);
    const facilityButton=nearby.querySelector('.tm-tour-show-facilities');facilityButton.disabled=!nearbyPlaces.length;
    facilityButton.onclick=()=>{
      if(facilityMarkers.length){clearFacilities();facilityButton.setAttribute('aria-pressed','false');return;}
      const map=ctx.map;if(!map)return;
      const bounds=new mapboxgl.LngLatBounds([place.lng,place.lat],[place.lng,place.lat]);
      for(const p of nearbyPlaces){const button=document.createElement('button');button.type='button';button.className='tm-tour-facility-pin';button.textContent=p.kind==='parking'?'P':p.kind==='food'?'🍴':'BUS';button.setAttribute('aria-label',(ctx.en?p.name:p.nameKa)||p.name||p.kind);button.title=button.getAttribute('aria-label');button.onclick=()=>navigate(place,p);facilityMarkers.push(new mapboxgl.Marker({element:button}).setLngLat([p.lng,p.lat]).addTo(map));bounds.extend([p.lng,p.lat]);}
      map.fitBounds(bounds,{padding:{left:innerWidth>768?Math.min(innerWidth*.6,900):30,right:40,top:60,bottom:innerWidth<=768?Math.min(innerHeight*.5,400):60},maxZoom:16,duration:500});facilityButton.setAttribute('aria-pressed','true');
    };
  }
  window.imvTourismEnhance=enhance;
  window.isTourismPlaceInTour=id=>state.stops.some(stop=>stop.id===id);
  window.addTourismPlaceToTour=(id,openPlanner=true)=>{const p=at(id);if(p)add(p,openPlanner);};
  window.openTourismSavedPlan=plan=>{
    if(!plan?.details?.tourism)return;previousTourStops=null;stopsExpanded=false;reordering=false;
    const stops=(plan.stops||[]).map(s=>({id:places.find(p=>p.outingId===Number(s.place_id)||p.legacyOutingId===Number(s.place_id))?.id,minutes:s.minutes}));
    state=clean({...plan.details.tourism,stops,title:plan.title||'',date:plan.visit_date,time:plan.details.start_time});
    invalidate();savedId=plan.id||'';savedCode=plan.tour_code||'';savedSignature=savedId?'loaded':'';ctx.closeDetail();window.switchDrawerView?.('tourism','open');window.togglePlacesDrawer?.(true);open();draw(true);
  };
  window.addEventListener('tourism-mode',event=>{active=event.detail.active;if(!active){clearFacilities();if(collapsedRouteContext)turnOffCollapsedRoute();}draw();});
  window.addEventListener('tourism-map-ready',()=>draw());
  window.addEventListener('outing-plan-deleted',event=>{if(savedId===event.detail?.id){savedId='';savedCode='';savedSignature='';if(!host.hidden)render();}if(savedToursOpen)void openMyTours();});
  window.addEventListener('imv:account-logout',()=>{if(savedToursOpen){setOpen(false);host.replaceChildren();}});
  window.addEventListener('tourism-detail-closed',()=>{clearFacilities();if(detailTourReturn){const scroll=detailTourReturn.scroll;detailTourReturn=null;requestAnimationFrame(()=>{if(!host.hidden)host.scrollTop=scroll;});}});
  const poll=setInterval(async()=>{if(!active||document.hidden)return;try{const r=await fetch('/tourism-data.php?mode=barriers',{cache:'no-store'});if(!r.ok)return;const data=await r.json(),next=JSON.stringify(data.barriers);barriersAvailable=data.barriersAvailable;if(next!==signature){signature=next;barriers=data.barriers||[];if(route&&!busy)await calculate();}}catch(e){}},90000);
  window.addEventListener('pagehide',event=>{if(!event.persisted)clearInterval(poll);controller?.abort();},{once:true});
  persist();if(shared)open();draw();
  // Slow upstream refreshes never delay the catalogue, map or itinerary controls.
  fetch('/tourism-data.php?mode=sync',{cache:'no-store'}).then(r=>r.json()).then(async result=>{
    if(!result.refreshed)return;
    const response=await fetch('/tourism-data.php?mode=open_data',{cache:'no-cache'});if(!response.ok)return;
    const data=await response.json();
    for(const p of data.infrastructure||[])if(!infrastructure.some(item=>item.id===p.id))infrastructure.push(p);
    for(const p of places)if(p.passport)p.passport.openData=data.places?.[p.id]||null;
  }).catch(()=>{});
  return {enhance};
}
