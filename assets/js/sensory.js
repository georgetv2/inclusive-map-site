/* Sensory environment: road-class heuristic, community observations and local-only audio analysis.
 * No fabricated dB SPL; no audio recording, upload or device-independent signal classification. */
(() => {
 'use strict';
 const scripts=document.currentScript;
 const tbilisi=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Tbilisi'})),hour=tbilisi.getHours();
 const S={enabled:false,panel:false,venues:true,roads:true,filter:false,records:{},csrf:'',signed:false,loaded:false,stream:null,context:null,cancel:false,signal:null,quiet:new URLSearchParams(location.search).get('quiet')==='1',day:[0,6].includes(tbilisi.getDay())?'weekend':'weekday',period:hour<6||hour>=23?'night':hour<12?'morning':hour<18?'afternoon':'evening'};
 const t=(ka,en)=>(typeof currentLanguage!=='undefined'?currentLanguage==='en':document.documentElement.lang==='en')?en:ka;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const names={quiet:['მშვიდი','Quiet'],moderate:['საშუალო','Moderate'],loud:['ხმაურიანი','Loud'],soft:['რბილი','Soft'],bright:['მკვეთრი','Bright'],flashing:['მოციმციმე','Flashing'],low:['მცირე','Low'],medium:['საშუალო','Medium'],high:['მაღალი','High'],none:['არ არის','None'],background:['ფონური','Background'],yes:['არის','Yes'],no:['არ არის','No'],inside:['შიგნით','Indoors'],outside:['გარეთ','Outdoors'],morning:['დილა','Morning'],afternoon:['შუადღე','Afternoon'],evening:['საღამო','Evening'],night:['ღამე','Night'],weekday:['სამუშაო დღე','Weekday'],weekend:['უქმე','Weekend']};
 const label=k=>names[k]?t(...names[k]):'';
 const dateLabel=value=>new Date(value).toLocaleDateString(t('ka-GE','en-GB'),{timeZone:'Asia/Tbilisi'});
 const level=cls=>['motorway','trunk','primary','motorway_link','trunk_link','primary_link'].includes(cls)?3:['secondary','tertiary','secondary_link','tertiary_link'].includes(cls)?2:['street','street_limited','residential','living_street','pedestrian','path','footway','track','service'].includes(cls)?1:null;
 const color=['#a2a2a2','#14845c','#d19a10','#c94342'];
 const mapRef=()=>typeof map!=='undefined'?map:null;
 async function load(id){const r=await fetch('/sensory-api.php'+(id?'?place_id='+encodeURIComponent(id):''),{credentials:'same-origin'});if(!r.ok)throw Error('unavailable');const d=await r.json();S.records=d.places||{};S.locations=d.locations||{};S.csrf=d.csrf;S.signed=d.signed_in;S.loaded=true;return d;}
 function groups(id){return S.records[String(id)]||[];}
 function majority(g,key){const entries=Object.entries(g.values[key]||{}).sort((a,b)=>b[1]-a[1]);return entries.length&&(entries.length===1||entries[0][1]>entries[1][1])?entries[0][0]:null;}
 // Explicit category/time assumptions. These are low-confidence venue estimates, not interior measurements.
 function venueEstimate(p){
  const matching=groups(p.id).filter(g=>g.day===S.day&&g.period===S.period&&(g.method==='microphone'||g.setting===(['park','parking','barrier'].includes(p.category)?'outside':'inside')));
  const manual=matching.filter(g=>g.method!=='microphone'&&Object.keys(g.values.noise||{}).length),selected=manual.length?manual:matching.filter(g=>g.method==='microphone');
  const votes={};for(const g of selected)for(const [key,count]of Object.entries(g.values.noise||{}))votes[key]=(votes[key]||0)+count;
  const count=Object.values(votes).reduce((a,b)=>a+b,0);
  if(count){const max=Math.max(...Object.values(votes));const winner=['loud','moderate','quiet'].find(key=>votes[key]===max);return {level:winner==='quiet'?1:winner==='moderate'?2:3,source:manual.length?'observed':'microphone',count};}
  const night=S.period==='night',evening=S.period==='evening',weekend=S.day==='weekend';let value=0;
  switch(p.category){
   case 'cafe':case 'restaurant':case 'bar':value=evening||night?3:2;break;
   case 'cinema':case 'theatre':case 'entertainment':case 'kids':case 'kids_activities':value=3;break;
   case 'mall':value=evening||weekend?3:2;break;
   case 'shop':case 'supermarket':value=2;break;
   case 'park':case 'hotel':value=1;break;
   case 'museum':value=1;break;
   case 'library':value=night?0:1;break;
   case 'pharmacy':case 'exchange':case 'notary':value=night?0:1;break;
   case 'beauty':case 'clinic':case 'dentist':case 'bank':value=night?0:2;break;
   case 'metro':value=3;break;
   case 'school':case 'kindergarten':value=night||evening||weekend?0:3;break;
  }
  return {level:value,source:value?'estimated':'unknown',count:0};
 }
 window.imvSensoryVenueEstimate=venueEstimate;
 function matches(p){return !S.filter||venueEstimate(p).level===1;}
 window.imvSensoryMatches=matches;
 function summary(id){const list=groups(id);if(!list.length)return '<p>'+t('სენსორული გარემოს შეფასებები ჯერ არ არის.','No sensory observations yet.')+'</p>';
  return list.map(g=>'<p><strong>'+esc(label(g.setting)+' · '+label(g.day)+' · '+label(g.period))+'</strong><br>'+['noise','light','crowd','music','retreat'].map((key,i)=>{const value=Object.keys(g.values[key]||{}).length;return value?esc(t(...[['ხმაური','Noise'],['განათება','Lighting'],['ხალხმრავლობა','Crowding'],['მუსიკა','Music'],['მშვიდი სივრცე','Quiet space']][i]))+': '+esc(Object.entries(g.values[key]||{}).map(([option,count])=>label(option)+' ('+count+')').join(', ')):'';}).filter(Boolean).join(' · ')+'<br><small>'+g.count+' '+t('შეფასება','observations')+' · '+esc(dateLabel(g.updated))+'</small></p>').join('');}
 function venueBadge(p){const result=venueEstimate(p);return '<span class="sensory-venue-badge" title="'+esc(result.source==='microphone'?t('მოწყობილობის სიგნალის არაკალიბრირებული შეფასება. პროფესიული გაზომვა არ არის.','Uncalibrated device-signal estimate, not a professional measurement.'):result.source==='estimated'?t('კატეგორიასა და დროზე დაფუძნებული მოდელი; ადგილზე გაზომვა არ არის.','Category/time model, not an on-site measurement.'):t('მომხმარებელთა დაკვირვებები','Community observations'))+'" style="--sensory-tone:'+color[result.level]+'"><i aria-hidden="true"></i>'+esc([t('ხმაურის მონაცემი უცნობია','Noise information unknown'),t('მშვიდი ადგილი','Quiet place'),t('საშუალო ხმაური ადგილზე','Moderate noise at this place'),t('ხმაურიანი ადგილი','Noisy place')][result.level])+(result.source==='observed'?' · '+result.count+' '+t('შეფასება','observations'):result.source==='microphone'?' · '+t('მიკროფონი','Microphone'):'')+'</span>';}
 window.imvSensoryVenueBadge=p=>S.enabled?venueBadge(p):'';
 function placeSummary(id){const p=typeof places!=='undefined'?places.find(p=>String(p.id)===String(id)):null;return p?venueBadge(p):'';}
 function placeTone(id){const p=typeof places!=='undefined'?places.find(p=>String(p.id)===String(id)):null;return color[p?venueEstimate(p).level:0];}
 window.imvSensoryPlaceActionHtml=id=>'<button type="button" class="place-details-minor-action place-details-sensor" data-sensory-tone-place="'+Number(id)+'" style="--sensory-tone:'+placeTone(id)+'" aria-expanded="false" aria-controls="place-sensory-'+Number(id)+'" onclick="imvSensoryTogglePlace(this)"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><line x1="2" y1="10" x2="2" y2="13"/><line x1="6" y1="6" x2="6" y2="17"/><line x1="10" y1="3" x2="10" y2="21"/><line x1="14" y1="8" x2="14" y2="15"/><line x1="18" y1="5" x2="18" y2="18"/><line x1="22" y1="10" x2="22" y2="13"/></svg><span>'+t('სენსორი','Sensor')+'</span></button>';
 window.imvSensoryPlacePanelHtml=id=>'<div class="place-details-sensory-panel sensory-block" id="place-sensory-'+Number(id)+'" data-sensory-place="'+Number(id)+'" hidden><div data-sensory-summary>'+placeSummary(id)+'</div><button type="button" class="sensory-button" onclick="imvSensoryOpen('+Number(id)+')">'+t('გადამოწმება','Check')+'</button></div>';
 window.imvSensoryTogglePlace=button=>{const panel=document.getElementById(button.getAttribute('aria-controls'));if(!panel)return;panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));};
 window.imvSensoryPlaceHtml=(id,asTile=false)=>{
  if(asTile)return '<div class="sensory-block sensory-strip sensory-access-tile" data-sensory-place="'+Number(id)+'"><span class="sensory-strip-info"><span class="sensory-strip-title">'+t('სენსორული გარემო','Sensory environment')+'</span><span data-sensory-summary>'+placeSummary(id)+'</span></span><span class="sensory-access-action"><span>'+t('შემოწმება','Check')+'</span><button type="button" class="sensory-access-mic" onclick="imvSensoryOpen('+Number(id)+')" aria-label="'+t('სენსორული გარემოს შემოწმება','Check the sensory environment')+'"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/></svg></button></span></div>';
  return '<section class="sensory-block sensory-strip" data-sensory-place="'+Number(id)+'"><div class="sensory-strip-info"><h3>'+t('სენსორული გარემო','Sensory environment')+'</h3><div data-sensory-summary>'+placeSummary(id)+'</div></div><button type="button" class="sensory-button sensory-strip-check" onclick="imvSensoryOpen('+Number(id)+')" title="'+t('შეამოწმე გარემო','Check surroundings')+'" aria-label="'+t('შეამოწმე გარემო','Check surroundings')+'"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/></svg></button></section>';
 };
 function refreshBlocks(){document.querySelectorAll('[data-sensory-place]').forEach(el=>{const target=el.querySelector('[data-sensory-summary]');if(target)target.innerHTML=placeSummary(el.dataset.sensoryPlace);});document.querySelectorAll('[data-sensory-tone-place]').forEach(el=>el.style.setProperty('--sensory-tone',placeTone(el.dataset.sensoryTonePlace)));}
 let applySensoryLayer, mapLoad;
 function applyLayer(){
  if(applySensoryLayer){applySensoryLayer();return;}
  if(!S.enabled||mapLoad)return;
  mapLoad=import(scripts.dataset.map).then(({installSensoryLayer})=>{
   applySensoryLayer=installSensoryLayer({S,mapRef,color,level,groups,matches,venueEstimate});
  }).catch(error=>{
   console.error('Sensory map could not load:',error);
   window.showToast?.(t('სენსორული რუკა ვერ ჩაიტვირთა. სცადეთ ხელახლა.','Sensory map could not load. Please retry.'),'error');
  }).finally(()=>{mapLoad=null;});
 }
 const control=document.createElement('div');control.className='sensory-control';
 function positionMapTools(){
  // Desktop tools and the assistant have fixed CSS positions; only mobile needs measurement.
  const mobile=innerWidth<=768,size=mobile?40:38;
  let bottom=84,right=21;
  if(mobile){
   const chat=document.getElementById('ai-chat-bubble'),rect=chat?.getBoundingClientRect();
   const visible=rect&&rect.width>0&&rect.height>0&&getComputedStyle(chat).visibility!=='hidden'&&getComputedStyle(chat).display!=='none';
   bottom=visible?innerHeight-rect.top+12:170;right=visible?innerWidth-rect.left-rect.width/2-size/2:21;
  }
  const values={'--map-tools-right':right+'px','--sensory-tool-bottom':bottom+'px','--pin-tool-bottom':(bottom+size+12)+'px'};
  // These values belong to three controls, not the root of the entire document.
  for(const target of [control,document.getElementById('map-pin-hints'),document.getElementById('map-parking-toggle')]){
   if(!target)continue;const style=target.style;
   for(const [key,value]of Object.entries(values))if(style.getPropertyValue(key)!==value)style.setProperty(key,value);
  }
 }
 window.imvPositionMapTools=positionMapTools;
 window.addEventListener('resize',()=>requestAnimationFrame(positionMapTools));

 function renderControl(){
  control.classList.toggle('settings-open',S.panel);
  const power=t('სენსორული რუკის ჩართვა / გამორთვა','Toggle sensory map'),settings=t('სენსორული რუკის პარამეტრები','Sensory map settings');
  const icon='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13v-2a8 8 0 0 1 16 0v2M4 12H3v7h4v-7H4Zm16 0h1v7h-4v-7h3ZM10 10v4m4-6v8"/></svg>';
  const select=(key,values,selected)=>'<select data-'+key+'>'+values.map(v=>'<option value="'+v+'" '+(v===selected?'selected':'')+'>'+label(v)+'</option>').join('')+'</select>';
  control.innerHTML='<div class="sensory-key" id="sensory-map-settings" '+(S.panel?'':'hidden')+' role="region" aria-label="'+settings+'"><div class="sensory-key-heading"><strong>'+t('სენსორული რუკა','Sensory map')+'</strong><button type="button" data-sensory-close aria-label="'+t('დაკეცვა','Collapse')+'">×</button></div><p>'+t('ხმაურის მოდელი კატეგორიისა და დროის მიხედვით; მომხმარებლის შესაბამის შეფასებას უპირატესობა აქვს.','Estimated noise by category and time; matching community observations take priority.')+'</p><div class="sensory-swatches">'+[1,2,3].map((v,i)=>'<span><i style="background:'+color[v]+'"></i>'+[t('დაბალი','Lower'),t('საშუალო','Medium'),t('მაღალი','Higher')][i]+'</span>').join('')+'</div><div class="sensory-key-times"><label>'+t('დრო','Time')+select('period',['morning','afternoon','evening','night'],S.period)+'</label><label>'+t('დღე','Day')+select('day',['weekday','weekend'],S.day)+'</label></div><div class="sensory-key-layers"><label><input type="checkbox" data-venues '+(S.venues?'checked':'')+'> '+t('ობიექტები','Places')+'</label><label><input type="checkbox" data-roads '+(S.roads?'checked':'')+'> '+t('ქუჩები','Roads')+'</label></div><label class="sensory-key-filter"><input type="checkbox" data-sensory-filter '+(S.filter?'checked':'')+' '+(S.enabled?'':'disabled')+'> '+t('მშვიდი ობიექტები','Quieter places')+'</label><button type="button" class="sensory-button" data-sensory-measure>'+t('შეამოწმე ჩემი გარემო','Check my surroundings')+'</button><p class="sensory-key-source">'+t('ეს არ არის გაზომილი dB. უფერო — მონაცემი უცნობია. ქუჩები: Mapbox / OpenStreetMap.','Not measured dB. Uncoloured: unknown. Roads: Mapbox / OpenStreetMap.')+'</p></div><div class="sensory-toolbar"><button type="button" data-sensory-main aria-label="'+t('სენსორული რუკა','Sensory map')+'" aria-pressed="'+S.enabled+'" aria-expanded="'+S.panel+'" aria-controls="sensory-map-settings">'+icon+'</button></div>';
  const updateLayer=async()=>{renderControl();applyLayer();if(typeof renderPlaces==='function')renderPlaces();if(!S.loaded)try{await load();applyLayer();refreshBlocks();if(typeof renderPlaces==='function')renderPlaces();}catch{}};
  control.querySelector('[data-sensory-main]').onclick=()=>{S.enabled=!S.enabled;S.panel=S.enabled;if(!S.enabled)S.filter=false;if(S.panel){const pin=document.getElementById('map-pin-hints');if(pin){pin.classList.remove('expanded');pin.querySelector('section').hidden=true;pin.querySelector('button').setAttribute('aria-expanded','false');}}updateLayer();};
  control.querySelector('[data-sensory-close]').onclick=()=>{S.panel=false;renderControl();control.querySelector('[data-sensory-main]').focus();};
  control.querySelector('[data-venues]').onchange=e=>{S.venues=e.target.checked;applyLayer();};
  control.querySelector('[data-roads]').onchange=e=>{S.roads=e.target.checked;applyLayer();};
  control.querySelectorAll('select').forEach(el=>el.onchange=()=>{S.period=control.querySelector('[data-period]').value;S.day=control.querySelector('[data-day]').value;applyLayer();refreshBlocks();if(typeof renderPlaces==='function')renderPlaces();});
  control.querySelector('[data-sensory-filter]').onchange=async e=>{S.filter=e.target.checked;applyLayer();if(typeof renderPlaces==='function')renderPlaces();if(typeof updateVisibleMarkers==='function')updateVisibleMarkers();};
  control.querySelector('[data-sensory-measure]').onclick=()=>{S.panel=false;renderControl();control.querySelector('[data-sensory-main]').focus();open(0);};
 }
 document.addEventListener('click',e=>{if(S.panel&&!e.composedPath().includes(control)&&!e.target.closest('.sensory-dialog')){S.panel=false;renderControl();}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.panel){e.preventDefault();e.stopImmediatePropagation();S.panel=false;renderControl();control.querySelector('[data-sensory-main]').focus();}},true);
 let audioLoad;
 function open(id){
  if(window.imvSensoryOpen!==open)return window.imvSensoryOpen(id);
  if(audioLoad)return;
  audioLoad=import(scripts.dataset.audio).then(({installSensoryAudio})=>{
   window.imvSensoryOpen=installSensoryAudio({S,t,load,applyLayer,refreshBlocks,color});
   return window.imvSensoryOpen(id);
  }).catch(error=>{
   console.error('Sensory check could not load:',error);
   window.showToast?.(t('გარემოს შემოწმება ვერ ჩაიტვირთა. სცადეთ ხელახლა.','The sensory check could not load. Please retry.'),'error');
  }).finally(()=>{audioLoad=null;});
 }
 window.imvSensoryOpen=open;
 window.addEventListener('imv:parking-pins-changed',()=>{if(S.enabled)applyLayer();});
 let refreshPending=null;
 window.imvSensoryRefresh=()=>refreshPending||(refreshPending=load().then(()=>{refreshBlocks();if(S.enabled)applyLayer();}).catch(()=>{}).finally(()=>{refreshPending=null;}));
 // The control does not depend on map tiles being ready.
 renderControl();document.body.append(control);positionMapTools();
 // Route comparison is a relative road-proximity heuristic, never an acoustic measurement.
 window.imvSensoryRouteScore=(route)=>{const m=mapRef();if(!m?.isStyleLoaded())return null;const road=m.getStyle().layers.find(l=>l['source-layer']==='road'&&l.type==='line');if(!road)return null;let roads;try{roads=m.querySourceFeatures(road.source,{sourceLayer:'road'});}catch{return null;}
  const lines=[];for(const f of roads){const weight=level(f.properties?.class);if(!weight)continue;for(const line of f.geometry.type==='MultiLineString'?f.geometry.coordinates:f.geometry.type==='LineString'?[f.geometry.coordinates]:[])lines.push({line,weight});}
  if(!lines.length)return null;const coords=route.geometry?.coordinates;if(!coords?.length)return null;const cos=Math.cos(coords[0][1]*Math.PI/180),xy=p=>[p[0]*111320*cos,p[1]*111320];const dist=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy,u=den?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/den)):0;return Math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dy);};
  const segments=[];for(const {line,weight} of lines)for(let i=1;i<line.length;i++)segments.push([xy(line[i-1]),xy(line[i]),weight]);let sum=0,total=0,known=0;
  const stride=Math.max(1,Math.ceil(coords.length/250));for(let i=1;i<coords.length;i+=stride){const a=xy(coords[i-1]),b=xy(coords[Math.min(coords.length-1,i+stride-1)]),len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!len)continue;const p=[(a[0]+b[0])/2,(a[1]+b[1])/2];let weight=0,nearest=Infinity;for(const [x,y,w] of segments){const d=dist(p,x,y);nearest=Math.min(nearest,d);if(d<80)weight=Math.max(weight,w*(1-d/120));}total+=len;if(nearest<100){known+=len;sum+=len*weight;}}
  return total&&known/total>=.9?{score:sum/known,coverage:known/total}:null;
 };
 window.imvSensoryChooseRoute=async(routes,base,tools,token,limit,mode)=>{if(!S.quiet)return base;const m=mapRef();if(m){const c=routes.flatMap(r=>r.geometry?.coordinates||[]);if(c.length){const west=Math.min(...c.map(p=>p[0])),east=Math.max(...c.map(p=>p[0])),south=Math.min(...c.map(p=>p[1])),north=Math.max(...c.map(p=>p[1]));if(!m.getBounds().contains([west,south])||!m.getBounds().contains([east,north])){m.fitBounds([[west,south],[east,north]],{padding:70,duration:0,maxZoom:15});await new Promise(resolve=>{let done=false;const finish=()=>{if(!done){done=true;m.off('idle',finish);resolve();}};m.once('idle',finish);setTimeout(finish,4000);});}}}if(!window.imvSensoryRouteScore(base)){routeStatus(t('ხმაურის შესადარებლად გზების მონაცემები არასაკმარისია. ნაჩვენებია არსებული გზა.','Insufficient road data to compare noise. Showing the existing route.'));return base;}let candidates=[...routes,base];const scored=candidates.map(route=>({route,analysis:window.imvSensoryRouteScore(route)})).filter(x=>x.analysis);if(!scored.length){routeStatus(t('ხმაურის შესადარებლად გზების მონაცემები არასაკმარისია. ნაჩვენებია არსებული გზა.','Insufficient road data to compare noise. Showing the existing route.'));return base;}
  scored.sort((a,b)=>a.analysis.score-b.analysis.score||a.route.distance-b.route.distance);let chosen=base;for(const item of scored){const route=item.route;const baseScore=window.imvSensoryRouteScore(base);if(route!==base&&(!baseScore||item.analysis.score>=baseScore.score-.05||route.distance>base.distance*1.8))continue;if(mode==='wheelchair'&&route!==base&&route.provider!=='openrouteservice')continue;if(!route.terrain)route.terrain=await tools.analyzeLine(route.geometry.coordinates,token,limit);if(mode==='wheelchair'&&(!route.terrain||route.terrain.coverage<.95||route.terrain.steepDistance>0))continue;if(window.navState.terrainPreference==='gentle'&&(!route.terrain||route.terrain.coverage<.95||route.terrain.steepDistance>0))continue;chosen=route;break;}
  chosen.terrainFeatures=chosen.terrain?.features;routeStatus(t('შედარებულია ნაპოვნი გზების ხმაურის მოდელი გზების ტიპისა და სიახლოვის მიხედვით. რეალური ხმაური უცნობია.','Available routes compared using road type and proximity. Actual noise is unknown.')+(chosen===base?' '+t('უკეთესი შესაბამისი ალტერნატივა ვერ მოიძებნა.','No better compatible alternative was found.'):''));return chosen;
 };
 function routeStatus(message){const el=document.getElementById('sensory-route-status');if(el)el.textContent=message;}
 window.imvSensoryQuietEnabled=()=>S.quiet;
 function installRoute(){const panel=document.getElementById('nav-terrain-panel');if(!panel||document.getElementById('sensory-route-option'))return;const section=document.createElement('div');section.id='sensory-route-option';section.className='sensory-route';section.innerHTML='<label><input type="checkbox">'+t('შეადარე უფრო მშვიდი გზა','Compare quieter routes')+'</label><output id="sensory-route-status" aria-live="polite"></output>';panel.insertBefore(section,panel.children[1]||null);section.querySelector('input').checked=S.quiet;section.querySelector('input').onchange=e=>{S.quiet=e.target.checked;routeStatus(t('გამოიყენება გზების ფონის მოდელი; მეტროსა და ავტობუსის შიდა ხმაური უცნობია.','Uses estimated road background; noise inside buses and metro is unknown.'));if(typeof triggerNavigatorRouteCalculation==='function')triggerNavigatorRouteCalculation();};}
 installRoute();new MutationObserver(()=>installRoute()).observe(document.body,{childList:true,subtree:true});
 // Preference is stored in the existing comment field so it reaches mission review and the volunteer.
 const needsTimer=setInterval(()=>{const comment=document.getElementById('req-comment');if(comment&&!document.getElementById('sensory-companion-preference')){const labelEl=document.createElement('label');labelEl.id='sensory-companion-preference';labelEl.className='sensory-route';labelEl.innerHTML='<input type="checkbox"> '+t('მირჩევნია მშვიდი გარემო','I prefer a quiet environment');comment.insertAdjacentElement('beforebegin',labelEl);labelEl.querySelector('input').onchange=e=>{const value=t('მირჩევნია მშვიდი გარემო.','I prefer a quiet environment.');if(e.target.checked){if(!comment.value.includes(value))comment.value=(comment.value+'\n'+value).trim();}else comment.value=comment.value.replace(value,'').trim();comment.dispatchEvent(new Event('input',{bubbles:true}));};clearInterval(needsTimer);}},1000);
})();
