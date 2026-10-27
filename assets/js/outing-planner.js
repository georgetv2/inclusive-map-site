(() => {
  'use strict';
  const en = document.documentElement.lang === 'en', t=(ka,eng)=>en?eng:ka;
  let missionChatHint, missionChatHintOwner;
  function hideMissionChatHint(){
    if(missionChatHint)missionChatHint.hidden=true;
    missionChatHintOwner?.removeAttribute('aria-describedby');missionChatHintOwner=null;
  }
  function showMissionChatHint(button,text){
    if(!missionChatHint){
      missionChatHint=document.createElement('div');missionChatHint.id='mission-chat-hint';missionChatHint.className='mission-chat-hint';missionChatHint.setAttribute('role','tooltip');document.body.appendChild(missionChatHint);
      document.addEventListener('scroll',hideMissionChatHint,true);
      document.addEventListener('pointerdown',hideMissionChatHint,true);
      document.addEventListener('keydown',event=>{if(event.key==='Escape')hideMissionChatHint();});
      window.addEventListener('resize',hideMissionChatHint);
    }
    hideMissionChatHint();missionChatHintOwner=button;button.setAttribute('aria-describedby',missionChatHint.id);
    missionChatHint.textContent=text;missionChatHint.hidden=false;
    const rect=button.getBoundingClientRect(),hint=missionChatHint.getBoundingClientRect();
    missionChatHint.style.left=Math.max(10,Math.min(innerWidth-hint.width-10,rect.right-hint.width))+'px';
    missionChatHint.style.top=(rect.top>=hint.height+18?rect.top-hint.height-8:Math.min(innerHeight-hint.height-10,rect.bottom+8))+'px';
  }
  function compactMissionDate(req,now=new Date()){
    const value=String(req.date_time||req.outing_plan?.visit_date||'');
    const match=value.match(/(\d{4})-(\d{2})-(\d{2})/);if(!match)return '';
    const date=new Date(match[0]+'T12:00:00+04:00');if(!Number.isFinite(date.getTime()))return '';
    const parts=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Tbilisi'}).formatToParts(now);
    const part=k=>parts.find(p=>p.type===k).value;
    const days=Math.round((Date.parse(match[0]+'T00:00:00Z')-Date.parse(part('year')+'-'+part('month')+'-'+part('day')+'T00:00:00Z'))/86400000);
    return days>0?(en?'In '+days+' days':days+' დღეში'):days===0?t('დღეს','Today'):(en?Math.abs(days)+' days ago':Math.abs(days)+' დღის წინ');
  }
  const compactMissionExpanded=new Set();
  window.compactMissionCards=function(container,requests=[]){
    if(!container)return;
    container.querySelectorAll('.cabinet-mission-card,.drawer-mission-card').forEach((card,index)=>{
      if(card.classList.contains('mission-compact'))return;
      const title=card.querySelector('.drawer-mission-place-row')||card.querySelector('h5,h4');
      if(!title)return;
      const req=requests[index]||{};card.dataset.missionDate=String(req.date_time||req.outing_plan?.visit_date||'').slice(0,10);const key=String(typeof currentUser!=='undefined'?currentUser?.id:'')+':'+String(req.id||index);
      const head=document.createElement('div');head.className='mission-compact-heading';head.appendChild(title);
      const code=card.querySelector('[data-mission-link]');
      if(code)head.appendChild(code);
      else if(req.request_code){const text=document.createElement('span');text.className='mission-compact-code';text.textContent=req.request_code;head.appendChild(text);}
      const actions=document.createElement('div');actions.className='mission-compact-actions'+(card.querySelector('.mission-tour-actions')?' mission-tour-actions':'');
      card.querySelectorAll('button').forEach(button=>actions.appendChild(button));
      actions.querySelectorAll('.outing-mission-link').forEach(button=>button.remove());
      const volunteer=typeof currentUser!=='undefined'&&currentUser?.role==='volunteer';
      const partnerName=volunteer?req.user_name:req.volunteer_name;
      const partnerId=volunteer?req.requester_id:req.volunteer_id;
      const openPartner=()=>{
        if(!partnerId||typeof window.openPublicProfile!=='function')return;
        const mobileMissions=container.closest('#mobile-missions-modal');
        const cabinetModal=container.closest('#cabinet-modal');
        if(mobileMissions)window.closeMobileMissions?.();
        else if(cabinetModal&&typeof closeCabinetModal==='function')closeCabinetModal();
        window.openPublicProfile(String(partnerId),false,!!cabinetModal,'missions');
      };
      let partnerRow=null;
      if(partnerName||partnerId){
        partnerRow=document.createElement('div');partnerRow.className='mission-compact-partner';
        const avatar=document.createElement('img');avatar.alt='';avatar.loading='lazy';
        const photo=String((volunteer?req.user_avatar:req.volunteer_avatar)||'');
        avatar.src=/^(https?:\/\/|\/(?!\/))/i.test(photo)?photo:'/images/default-avatar.svg';
        avatar.onerror=()=>{avatar.onerror=null;avatar.src='/images/default-avatar.svg';};
        const name=document.createElement('span');name.className='mission-compact-partner-name';name.textContent=partnerName||(volunteer?t('მომხმარებელი','Member'):t('მოხალისე','Volunteer'));
        if(partnerId){
          const profileButton=document.createElement('button');profileButton.type='button';profileButton.className='mission-compact-partner-profile';
          profileButton.setAttribute('aria-label',t('პროფილის ნახვა: ','View profile: ')+name.textContent);
          profileButton.appendChild(name);profileButton.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();openPartner();});partnerRow.append(avatar,profileButton);
        }else partnerRow.append(avatar,name);
        const chat=Array.from(actions.querySelectorAll('button')).find(button=>/openChatModal\s*\(/.test(button.getAttribute('onclick')||''));
        if(chat){chat.classList.add('mission-compact-chat');chat.textContent=t('ჩატი','Chat');partnerRow.appendChild(chat);}
        if(innerWidth<=768&&!volunteer&&req.status==='accepted'){
          const complete=actions.querySelector('button.mobile-mission-complete');
          if(complete){complete.classList.add('mission-compact-complete');partnerRow.appendChild(complete);}
        }
        const placeReview=Array.from(actions.querySelectorAll('button')).find(button=>button.dataset.missionPlaceReview!==undefined);
        if(placeReview){placeReview.classList.add('mission-compact-place-review');partnerRow.appendChild(placeReview);}
      }

      // Keep one disclosure instead of nesting the previous additional-info disclosure.
      card.querySelectorAll('details.drawer-mission-extra').forEach(extra=>{const content=extra.querySelector('.drawer-mission-extra-content');if(content)extra.replaceWith(content);});
      const details=document.createElement('details');details.className='mission-compact-details';details.dataset.missionId=String(req.id||'');details.open=compactMissionExpanded.has(key);
      const summary=document.createElement('summary'),summaryLabel=document.createElement('span');summaryLabel.className='mission-compact-detail-label';summaryLabel.textContent=t('დეტალები','Details');summary.appendChild(summaryLabel);const when=compactMissionDate(req);if(when){const date=document.createElement('span');date.className='mission-compact-date';date.textContent=when;summary.appendChild(date);}details.appendChild(summary);
      const body=document.createElement('div');body.className='mission-compact-body';
      while(card.firstChild)body.appendChild(card.firstChild);
      actions.querySelectorAll('button[data-outing-delete],button[onclick^="deleteRequest("]').forEach(button=>{button.classList.add('mission-compact-delete');body.appendChild(button);});
      if(req.status==='completed')Array.from(actions.querySelectorAll('button')).filter(button=>button.disabled||button.classList.contains('vr-link')).forEach(button=>body.appendChild(button));
      details.appendChild(body);
      if(partnerId)details.querySelectorAll('.drawer-mission-counterpart,[onclick^="openPublicProfile("]').forEach(row=>{
        row.removeAttribute('onclick');row.setAttribute('role','button');row.tabIndex=0;
        row.addEventListener('click',openPartner);
        row.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openPartner();}});
      });
      details.addEventListener('toggle',()=>{if(!details.isConnected)return;if(details.open)compactMissionExpanded.add(key);else compactMissionExpanded.delete(key);});
      // Keep only the title and counterpart/date in the collapsed disclosure.
      const badges=document.createElement('div');badges.className='mission-compact-badges';
      body.querySelectorAll('[data-mission-link],.mission-compact-code,.drawer-mission-status,.cabinet-mission-heading>div>span,.mission-outing-tags>span').forEach(badge=>badges.appendChild(badge));
      body.querySelectorAll('.mission-outing-tags,.drawer-mission-top,.cabinet-mission-heading').forEach(row=>{if(!row.textContent.trim()&&!row.querySelector('button'))row.remove();});
      if(badges.children.length)body.prepend(badges);
      if(!head.querySelector('[data-mission-link],.mission-compact-code')){
        const code=badges.querySelector('[data-mission-link],.mission-compact-code');if(code)head.appendChild(code);
      }
      head.querySelectorAll('[data-mission-link]').forEach(link=>link.addEventListener('click',event=>event.stopPropagation()));
      if(partnerRow)Array.from(partnerRow.children).filter(child=>child.tagName==='BUTTON'&&!child.classList.contains('mission-compact-partner-profile')).forEach(button=>actions.appendChild(button));
      summaryLabel.remove();
      const meta=document.createElement('div');meta.className='mission-compact-meta';
      if(partnerRow)meta.appendChild(partnerRow);
      if(req.status==='pending'&&typeof currentUser!=='undefined'&&String(req.requester_id)===String(currentUser?.id)){
        card.classList.add('mission-compact-pending');const status=document.createElement('span');status.className='mission-pending-status';status.textContent=req.outing_plan?.guide?.waiting_for_members?t('მეგობრების პასუხის მოლოდინში','Awaiting friends’ responses'):req.outing_plan&&!req.outing_plan.guide?.id?t('შენახული გეგმა','Saved plan'):t('მეგზურის მოლოდინში','Awaiting a companion');meta.appendChild(status);
      }
      const date=summary.querySelector('.mission-compact-date');if(date)meta.appendChild(date);
      const chat=actions.querySelector('.mission-compact-chat')||Array.from(actions.querySelectorAll('button')).find(button=>/openChatModal\s*\(/.test(button.getAttribute('onclick')||''));
      if(chat){
        chat.classList.add('mission-compact-chat');chat.textContent=t('ჩატი','Chat');
        if(!['accepted','confirmed','completed'].includes(req.status)){
          const hint=t('ჩატი ხელმისაწვდომი იქნება დადასტურების შემდეგ','Chat will be available after confirmation');
          chat.removeAttribute('onclick');chat.removeAttribute('title');chat.setAttribute('aria-disabled','true');chat.setAttribute('aria-label',t('ჩატი. ','Chat. ')+hint);
          chat.addEventListener('pointerenter',()=>showMissionChatHint(chat,hint));
          chat.addEventListener('focus',()=>showMissionChatHint(chat,hint));
          chat.addEventListener('pointerleave',hideMissionChatHint);
          chat.addEventListener('blur',hideMissionChatHint);
        }
        chat.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();});meta.appendChild(chat);
      }
      summary.prepend(head);summary.appendChild(meta);
      body.appendChild(actions);
      card.classList.add('mission-compact','mission-two-line');card.appendChild(details);
    });
    container.querySelectorAll('.imv-mission-date-group').forEach(el=>el.remove());
    const today=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Tbilisi'}).formatToParts(new Date());const part=k=>today.find(p=>p.type===k).value,todayKey=part('year')+'-'+part('month')+'-'+part('day');
    const parents=new Map();container.querySelectorAll('.mission-compact').forEach(card=>{if(!parents.has(card.parentElement))parents.set(card.parentElement,[]);parents.get(card.parentElement).push(card);});
    const groupRank=day=>!/^\d{4}-\d{2}-\d{2}$/.test(day)?3:day===todayKey?0:day>todayKey?1:2;
    for(const [parent,cards]of parents){const anchor=cards.at(-1).nextSibling;cards.sort((a,b)=>{const x=a.dataset.missionDate||'',y=b.dataset.missionDate||'',rank=groupRank(x)-groupRank(y);return rank||(groupRank(x)===2?y.localeCompare(x):x.localeCompare(y));});for(const card of cards)parent.insertBefore(card,anchor);}
    let previous='';container.querySelectorAll('.mission-compact').forEach(card=>{const day=card.dataset.missionDate;const group=!/^\d{4}-\d{2}-\d{2}$/.test(day)?'undated':day===todayKey?'today':day>todayKey?'upcoming':'past';if(group!==previous){const heading=document.createElement('h4');heading.className='imv-mission-date-group';heading.textContent=group==='today'?t('დღეს','Today'):group==='upcoming'?t('მომავალი','Upcoming'):group==='past'?t('წინა მისიები','Past missions'):t('თარიღის გარეშე','No date');card.before(heading);previous=group;}});
  };
  const cityNames={Tbilisi:'თბილისი',Batumi:'ბათუმი',Kutaisi:'ქუთაისი',Rustavi:'რუსთავი',Gori:'გორი',Telavi:'თელავი',Borjomi:'ბორჯომი',Poti:'ფოთი',Ureki:'ურეკი',Shekvetili:'შეკვეთილი',Tskaltubo:'წყალტუბო'};
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths={wheelchair:'M12 5a2 2 0 1 0-4 0 2 2 0 0 0 4 0M10 7v7h6l3 6M10 10h6M7 12a5 5 0 1 0 7 7',toilet:'M7 3h10v6H7zM6 9h12a5 5 0 0 1-5 5v5h4v2H7v-2h4v-5a5 5 0 0 1-5-5Z',eye:'M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',ear:'M8 8a5 5 0 0 1 10 0c0 4-5 5-5 8 0 4-5 5-6 1M11 8a2 2 0 0 1 4 0c0 2-3 3-3 5',route:'M4 5a2 2 0 1 0 0 .1M20 19a2 2 0 1 0 0 .1M6 5h9a4 4 0 0 1 0 8H9a4 4 0 0 0 0 8h9',plus:'M12 5v14M5 12h14',close:'m6 6 12 12M18 6 6 18',back:'m14 5-7 7 7 7M7 12h13',up:'m6 15 6-6 6 6',down:'m6 9 6 6 6-6',save:'M5 3h12l4 4v14H3V3h2M7 3v6h10V3M7 21v-8h10v8',share:'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM9 11l6-5M9 13l6 5',pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',search:'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',check:'m5 12 4 4L19 6',info:'M12 11v6M12 7h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',clock:'M12 7v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',heart:'M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-5 5 3 11 8 15 5-4 13-10 8-15Z'};
  const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.route}"/></svg>`;
  const labels={wheelchair:t('ეტლით ხელმისაწვდომობა','Wheelchair access'),toilet:t('ადაპტირებული საპირფარეშო','Accessible toilet'),parking:t('შშმ პარკინგი','Accessible parking'),visually_impaired:t('მხედველობის მხარდაჭერა','Vision support'),hearing_impaired:t('სმენის მხარდაჭერა','Hearing support')};
  let panel=null,markers=[],mapStops=[],lastFocus=null,mapPreview=false,returnButton=null,mapPick=false,pickHandler=null;
  let routeController=null,routeTimer=null,routeSequence=0;
  const routeCache=new Map();
  function updateOutingRoadRoute(coords){
    if(coords.length<2)return;
    const sequence=routeSequence,key=JSON.stringify(coords);
    const apply=geometry=>{if(sequence===routeSequence&&map.getSource('outing-order'))map.getSource('outing-order').setData({type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry}]});};
    if(routeCache.has(key)){apply(routeCache.get(key));return;}
    routeTimer=setTimeout(async()=>{
      const controller=new AbortController();routeController=controller;
      try{
        const token=mapboxgl.accessToken;if(!token)throw Error('No map token');
        const response=await fetch('https://api.mapbox.com/directions/v5/mapbox/walking/'+coords.map(c=>c.join(',')).join(';')+'?geometries=geojson&overview=full&access_token='+encodeURIComponent(token),{signal:controller.signal});
        const result=await response.json(),geometry=result.routes?.[0]?.geometry;
        if(!response.ok||result.code!=='Ok'||geometry?.type!=='LineString'||geometry.coordinates?.length<2)throw Error('Route unavailable');
        if(sequence!==routeSequence)return;
        routeCache.set(key,geometry);if(routeCache.size>12)routeCache.delete(routeCache.keys().next().value);apply(geometry);
      }catch(error){if(error.name!=='AbortError'&&sequence===routeSequence&&typeof showToast==='function')showToast(t('გზის მიხედვით მარშრუტი ვერ ჩაიტვირთა. სცადე ხელახლა.','The road route could not be loaded. Please try again.'),'error');}
      finally{if(routeController===controller)routeController=null;}
    },250);
  }
  function clearMap(){++routeSequence;clearTimeout(routeTimer);routeController?.abort();routeController=null;markers.forEach(m=>m.remove());markers=[];if(typeof map!=='undefined'&&map?.getSource('outing-order'))map.getSource('outing-order').setData({type:'FeatureCollection',features:[]});}
  function showMap(stops,fit=true){
    mapStops=stops;
    if(typeof map==='undefined'||!map||typeof mapboxgl==='undefined')return;
    clearMap();const coords=[];
    stops.forEach((p,index)=>{if(p.lng===null||p.lat===null||p.lng===''||p.lat==='')return;const lng=Number(p.lng),lat=Number(p.lat);if(!Number.isFinite(lng)||!Number.isFinite(lat)||Math.abs(lng)>180||Math.abs(lat)>90)return;coords.push([lng,lat]);const btn=document.createElement('button');btn.className='outing-map-pin';btn.textContent=index+1;btn.title=p.titleGE||p.titleEN;btn.setAttribute('aria-label',(index+1)+'. '+btn.title);btn.onclick=event=>{if(window.companionMapPickActive){event.stopPropagation();window.selectCompanionPlaceFromMap?.(Number(p.id));return;}if(!mapPick){if(p.tourism_id)window.openTourismPlaceById?.(p.tourism_id);else openPlaceDetails(Number(p.id));}};markers.push(new mapboxgl.Marker({element:btn}).setLngLat([lng,lat]).addTo(map));});
    if(map.isStyleLoaded()||map.getSource('outing-order')){
      const data={type:'FeatureCollection',features:[]};
      if(!map.getSource('outing-order'))map.addSource('outing-order',{type:'geojson',data});else map.getSource('outing-order').setData(data);
      if(!map.getLayer('outing-order-line'))map.addLayer({id:'outing-order-line',type:'line',source:'outing-order',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#008fc8','line-width':3,'line-opacity':.85}});
      if(!map.hasImage('outing-direction-arrow')){
        const canvas=document.createElement('canvas');canvas.width=24;canvas.height=24;const ctx=canvas.getContext('2d');ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(8,5);ctx.lineTo(16,12);ctx.lineTo(8,19);ctx.strokeStyle='#fff';ctx.lineWidth=7;ctx.stroke();ctx.strokeStyle='#008fc8';ctx.lineWidth=4;ctx.stroke();map.addImage('outing-direction-arrow',ctx.getImageData(0,0,24,24));
      }
      if(!map.getLayer('outing-order-arrows'))map.addLayer({id:'outing-order-arrows',type:'symbol',source:'outing-order',layout:{'symbol-placement':'line','symbol-spacing':65,'icon-image':'outing-direction-arrow','icon-size':.8,'icon-rotation-alignment':'map','icon-keep-upright':false,'icon-allow-overlap':true,'icon-ignore-placement':true}});
      updateOutingRoadRoute(coords);
    }
    if(fit&&coords.length){const bounds=coords.reduce((b,c)=>b.extend(c),new mapboxgl.LngLatBounds(coords[0],coords[0]));map.fitBounds(bounds,{padding:60,maxZoom:15,duration:500});}
  }
  function closePlanner(){clearMap();togglePlacesDrawer(false);document.getElementById('rail-btn-outings')?.classList.remove('active');lastFocus?.focus();}
  async function requireAccount(){const response=await fetch('/outing-api.php?account=1');const data=await response.json();if(data.signed_in)return true;window.openAuthModal?.();if(typeof showModalError==='function')showModalError('auth-modal',t('გასვლის დასაგეგმად გთხოვთ გაიაროთ ავტორიზაცია.','Please sign in to plan an outing.'));return false;}
  window.openOutingPlanner = async function(share,placeId,startNew=false){
    document.getElementById('drawer-view-companion')?.classList.remove('mobile-dock-window-open');
    mapPick=false;panel?.classList.remove('outing-map-picking');panel?.querySelector('.outing-map-instruction')?.remove();
    if(!panel){panel=document.createElement('div');panel.id='drawer-view-outings';panel.className='drawer-view outing-view';panel.innerHTML=`<div class="outing-mobile-header">${icon('route')}<span>${t('გასვლის დაგეგმვა','Plan an outing')}</span><button type="button" data-outing-close aria-label="${t('დახურვა','Close')}">${icon('close')}</button></div><div class="outing-app" data-outing-app><div class="outing-loading">${t('იტვირთება…','Loading…')}</div></div>`;document.querySelector('.desktop-left-column').append(panel);panel.querySelector('[data-outing-close]').onclick=closePlanner;init(panel.querySelector('[data-outing-app]'));const visibility=()=>{if(!panel.classList.contains('active')){mapPick=false;mapPreview=false;returnButton?.remove();returnButton=null;clearMap();}else if(document.querySelector('.desktop-left-column').classList.contains('drawer-closed')){if(!mapPreview)clearMap();}else if(mapStops.length)showMap(mapStops,false);};const observer=new MutationObserver(visibility);observer.observe(panel,{attributes:true,attributeFilter:['class']});observer.observe(document.querySelector('.desktop-left-column'),{attributes:true,attributeFilter:['class']});}
    mapPreview=false;returnButton?.remove();returnButton=null;lastFocus=document.activeElement;switchDrawerView('outings','open');document.getElementById('drawer-header-title').textContent=t('გასვლის დაგეგმვა','Plan an outing');document.getElementById('drawer-header-icon').innerHTML=icon('route');
    if(startNew)panel.querySelector('[data-outing-app]').outingStartNew=true;
    if(share)panel.querySelector('[data-outing-app]').outingOpenShare=share;
    if(placeId)panel.querySelector('[data-outing-app]').outingAddPlace=Number(placeId);
    panel.querySelector('[data-outing-app]').dispatchEvent(new Event('outing-open'));
  };
  async function init(root){
    if(root.dataset.initialized)return;root.dataset.initialized='1';
    const admin=root.dataset.admin==='1', state={places:[],covers:{},csrf:'',signed:false,plans:[],templates:[],invitations:[],profile:{},screen:'home',step:1,query:'',city:'',category:'',savedOnly:false,plan:null,shared:false,busy:false};
    const draftKey=()=>{let u;try{u=JSON.parse(localStorage.getItem('inclusivehub_user')||'null');}catch(e){}return 'inclusive_outing_draft_'+(u?.id||'guest');};
    const initialSchedule=()=>{const date=new Date();date.setHours(date.getHours()+1,0,0,0);const pad=n=>String(n).padStart(2,'0');return {visit_date:date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate()),start_time:pad(date.getHours())+':00'};};
    const fresh=()=>{const schedule=initialSchedule();return {id:'',title:t('გასეირნება','A walk'),notes:'',visit_date:schedule.visit_date,needs:([true,1,'1'].includes(state.profile.uses_wheelchair)||(state.profile.uses_wheelchair===undefined&&state.profile.disability_category==='wheelchair'))?['wheelchair']:state.profile.disability_category==='visually_impaired'?['visually_impaired']:state.profile.disability_category==='hearing_impaired'?['hearing_impaired']:[],stops:[],invitee_ids:[],members:[],details:{start_time:schedule.start_time,meeting_point:'',meeting_lat:null,meeting_lng:null,guide_scope:'none',guide_stop_id:0,guide_minutes:120,guide_note:''},is_template:admin,published:false};};
    const title=p=>en?(p.titleEN||p.titleGE):(p.titleGE||p.titleEN);
    const durations=[10,20,30,40,50,60,90,120],durationText=n=>n===90?t('1.5 საათი','1.5 hours'):n===120?t('2 საათი','2 hours'):n===60?t('1 საათი','1 hour'):n+' '+t('წუთი','min');
    const place=id=>state.places.find(p=>Number(p.id)===Number(id));
    const stopPlaces=()=>state.plan?.stops.map(s=>place(s.place_id)).filter(Boolean)||[];
    const photo=p=>{const src=state.covers[p.id]||p.venuePhotoUrl||'';return /^(\/uploads\/place-photos\/|\/images\/|https:\/\/)/.test(src)?src:'';};
    const request=async(params,body)=>{const response=await fetch('/outing-api.php'+(params?'?'+params:''),body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,csrf:state.csrf})}:{});const data=await response.json();if(data.csrf)state.csrf=data.csrf;if(!response.ok||!data.ok)throw Error(data.error||t('ვერ შესრულდა. სცადე ხელახლა.','Please try again.'));return data;};
    const notice=(text,error=false)=>{let el=root.querySelector('.outing-feedback');if(!el){el=document.createElement('div');el.className='outing-feedback';el.setAttribute('role','status');root.prepend(el);}el.textContent=text;el.classList.toggle('error',error);};
    const draft=()=>{if(!state.shared&&state.plan)try{localStorage.setItem(draftKey(),JSON.stringify(state.plan));}catch(e){};};
    const syncMap=(fit=false)=>{if(!admin&&panel?.classList.contains('active'))showMap(stopPlaces(),fit);};
    const artwork=`<svg class="outing-illustration" viewBox="0 0 320 150" aria-hidden="true"><rect width="320" height="150" rx="20" fill="#eef8fb"/><circle cx="267" cy="30" r="16" fill="#ffe7a0"/><path d="M0 105 56 59l68 52 77-58 119 57v40H0" fill="#d6eee5"/><path d="M45 126c40-55 75 17 118-33s70 13 104-38" fill="none" stroke="#00a0d8" stroke-width="4" stroke-dasharray="7 6"/><g fill="#008fc8"><path d="M55 35c-17 0-23 21 0 43 23-22 17-43 0-43Z"/><path d="M163 63c-17 0-23 21 0 43 23-22 17-43 0-43Z"/><path d="M265 28c-17 0-23 21 0 43 23-22 17-43 0-43Z"/></g><g fill="#fff"><circle cx="55" cy="51" r="7"/><circle cx="163" cy="79" r="7"/><circle cx="265" cy="44" r="7"/></g></svg>`;
    const action=(kind,text,ico='plus',cls='')=>`<button type="button" class="outing-button ${cls}" data-outing-action="${kind}">${icon(ico)}${text}</button>`;
    const memberStatus={pending:t('პასუხის მოლოდინში','Awaiting response'),accepted:t('დაადასტურა','Confirmed'),declined:t('უარი თქვა','Declined')};
    const guideStatus={pending:t('მოხალისის ძიება მიმდინარეობს','Searching for a volunteer'),offered:t('მოხალისე გამოგეხმაურა, დასადასტურებელია','Volunteer offered help, awaiting confirmation'),accepted:t('მეგზური დადასტურებულია','Companion confirmed'),completed:t('მისია დასრულებულია','Mission completed'),cancelled:t('მოთხოვნა გაუქმებულია','Request cancelled')};
    const planStatuses=plan=>(plan.members||[]).filter(m=>memberStatus[m.status]).map(m=>'<small class="outing-card-status '+m.status+'">'+icon('heart')+esc(m.name)+': '+memberStatus[m.status]+'</small>').join('')+(plan.details?.guide_scope!=='none'&&plan.details?.guide_scope?'<small class="outing-card-status '+esc(plan.guide?.status||'pending')+'">'+icon('route')+t('მეგზური: ','Companion: ')+(plan.guide?.waiting_for_members?t('მეგობრების პასუხს ელოდება','Awaiting friends’ responses'):guideStatus[plan.guide?.status]||t('მოთხოვნა ჯერ არ გაგზავნილა','Request not yet sent'))+(plan.guide?.volunteer_name?' · '+esc(plan.guide.volunteer_name):'')+'</small>':'');
    async function returnHome(){if(state.screen!=='success')draft();state.screen='home';state.shared=false;state.plan=null;state.step=1;mapPick=false;mapPreview=false;returnButton?.remove();returnButton=null;panel?.classList.remove('outing-map-picking');clearMap();render();await lists();if(state.screen==='home')render();}
    const card=plan=>{const p=place(plan.stops[0]?.place_id);return `<button type="button" class="outing-plan-card" data-plan="${esc(plan.id)}">${p&&photo(p)?`<img src="${esc(photo(p))}" alt="" loading="lazy">`:`<span class="outing-card-art">${icon('route')}</span>`}<span><strong>${esc(plan.title)}</strong>${plan.tour_code?`<small class="outing-tour-code">${esc(plan.tour_code)}</small>`:''}<small>${plan.stops.length} ${t('გაჩერება','stops')}${plan.visit_date?' · '+esc(plan.visit_date):''}${admin?' · '+(plan.is_template?(plan.published?t('გამოქვეყნებული','Published'):t('მონახაზი','Draft')):t('პირადი','Personal')):''}</small>${planStatuses(plan)}</span>${icon('back')}</button>`;};
    const features=p=>{const known=Array.isArray(p.features)?p.features:[];return Object.entries(labels).filter(([key])=>(state.plan?.needs||[]).includes(key)).map(([key,label])=>`<span class="outing-feature ${known.includes(key)?'known':'unknown'}">${icon(known.includes(key)?'check':'info')}${esc(label)}: ${known.includes(key)?t('მითითებულია','Recorded'):t('ინფორმაცია დასაზუსტებელია','Needs checking')}</span>`).join('');};
    function render(){
      if(!admin&&!state.signed&&!state.shared){
        root.innerHTML='<div class="outing-scroll outing-guest-intro">'+
          '<div class="outing-guest-eyebrow">'+icon('route')+t('შენი შემდეგი გასვლა','Your next outing')+'</div>'+artwork+
          '<h2>'+t('ერთი დღე. რამდენიმე ადგილი. შენი გეგმა.','One day. Several places. Your plan.')+'</h2>'+
          '<p class="outing-guest-lead">'+t('კაფე, შემდეგ მუზეუმი, ბოლოს პარკი? შეკრიბე სასურველი ადგილები ერთ გეგმაში და წინასწარ გაეცანი მათ ხელმისაწვდომობას.','A café, then a museum, and a park to finish? Bring your places together and review their access information before you go.')+'</p>'+
          '<div class="outing-guest-example"><span class="outing-example-label">'+t('მაგალითად, შენი შაბათი','For example, your Saturday')+'</span><div class="outing-example-stops">'+[t('ყავა','Coffee'),t('მუზეუმი','Museum'),t('პარკი','Park')].map((label,i)=>'<span><b>'+(i+1)+'</b>'+label+'</span>').join('')+'</div></div>'+
          '<div class="outing-guest-benefits"><div>'+icon('pin')+'<span><strong>'+t('შენ ირჩევ ადგილებს','You choose the places')+'</strong><small>'+t('მონიშნე რუკაზე ან მოძებნე სიაში. გადაალაგე ისე, როგორც გინდა.','Pick from the map or the list, then put them in your preferred order.')+'</small></span></div><div>'+icon('check')+'<span><strong>'+t('წინასწარ გაეცანი პირობებს','Check before you go')+'</strong><small>'+t('ნახე, რა არის მითითებული ადაპტაციაზე და რა ინფორმაციაა დასაზუსტებელი.','See the recorded access features and what still needs checking.')+'</small></span></div><div>'+icon('share')+'<span><strong>'+t('გეგმა ხელთ გქონდეს','Keep your plan with you')+'</strong><small>'+t('შეინახე შენს ანგარიშში და გაუზიარე ადამიანს, ვისთან ერთადაც მიდიხარ.','Save it to your account and share it with the person joining you.')+'</small></span></div></div>'+
          '<div class="outing-guest-cta">'+action('login',t('შესვლა / რეგისტრაცია','Sign in / Register'),'route','primary')+'<p>'+t('შედი და დაგეგმე შენი გასვლა შვიდ მარტივ ნაბიჯში.','Sign in and plan your outing in seven simple steps.')+'</p></div></div>';
        return;
      }
      if(state.screen==='success'&&state.plan){
        const p=state.plan,g=p.guide||{},members=(p.members||[]).filter(m=>['pending','accepted'].includes(m.status));
        const guide=p.details?.guide_scope!=='none'?(state.successGuideError?'<div class="outing-success-row error">'+icon('info')+'<span>'+t('გეგმა შენახულია, მაგრამ მეგზურის მოთხოვნა ვერ გაიგზავნა.','Plan saved, but the companion request was not sent.')+'<small>'+esc(state.successGuideError)+'</small></span></div>':'<div class="outing-success-row">'+icon('heart')+'<span>'+t('მეგზურის მოთხოვნა შენახულია','Companion request saved')+'<small>'+(g.waiting_for_members?t('მოხალისეებთან გამოჩნდება მეგობრების პასუხის შემდეგ.','It will appear to volunteers after your friends respond.'):(g.status&&g.status!=='pending'?guideStatus[g.status]:t('მოხალისეებთან გაგზავნილია. პასუხს სტატუსებში ნახავ.','Sent to volunteers. Follow responses in the status list.')))+'</small></span></div>'):'';
        root.innerHTML='<div class="outing-scroll outing-success"><div class="outing-success-mark">'+icon('check')+'</div><h2>'+t('განაცხადი გაიგზავნა','Your application was sent')+'</h2><p class="outing-success-lead">'+esc(p.title)+' · '+p.stops.length+' '+t('ადგილი','places')+'</p><div class="outing-success-results"><div class="outing-success-row">'+icon('save')+'<span>'+t('შენი მარშრუტი შენახულია','Your route is saved')+'</span></div>'+(members.length?'<div class="outing-success-row">'+icon('share')+'<span>'+t('მოწვევა გაეგზავნა მეგობრებს','Friends have been invited')+'<small>'+esc(members.map(m=>m.name+' · '+(memberStatus[m.status]||'')).join(', '))+'</small></span></div>':'')+guide+'</div>'+action('home',t('განაცხადების ჩამონათვალზე დაბრუნება','Back to applications'),'back','primary')+(state.successGuideError?action('edit-saved',t('გეგმის შესწორება','Edit plan'),'route'):'')+'</div>';return;
      }
      if(state.screen==='home'){

        root.innerHTML=`<div class="outing-scroll"><div class="outing-hero">${artwork}<h2>${t('ერთი გასვლა, რამდენიმე ადგილი','One outing, several places')}</h2><p>${t('აირჩიე გაჩერებები, გაეცანი პირობებს და შეინახე შენი გეგმა.','Choose stops, review access information and save your plan.')}</p>${action('new',admin?t('მზა გეგმის შექმნა','Create a template'):t('ახალი გასვლის დაგეგმვა','Plan an outing'),'plus','primary')}${localStorage.getItem(draftKey())?action('resume',t('გააგრძელე მონახაზი','Continue draft'),'route'):''}</div><section><h3>${admin?t('ყველა გეგმა','All plans'):t('ჩემი გეგმები','My plans')}</h3>${state.plans.length?state.plans.map(card).join(''):`<p class="outing-empty">${state.signed||admin?t('შენახული გეგმები ჯერ არ გაქვს.','No saved plans yet.'):t('დაგეგმვისთვის საჭიროა ავტორიზაცია.','Sign in to plan an outing.')}</p>`}${!state.signed&&!admin?action('login',t('შესვლა','Sign in'),'save'):''}</section>${!admin&&state.invitations.length?`<section class="outing-invitations"><h3>${t('ერთად გასვლის მოწვევები','Outing invitations')}</h3>${state.invitations.map(p=>`<div class="outing-invitation-card">${card(p)}<small>${esc(p.organizer_name)} · ${p.my_status==='accepted'?t('მონაწილეობას დაეთანხმე','Joined'):t('გიწვევს ერთად გასვლაზე','Invites you to join')}</small>${p.my_status==='pending'?`<div>${action('accept:'+p.id,t('მივდივარ','Join'),'check','primary')}${action('decline:'+p.id,t('ვერ მივდივარ','Decline'),'close')}</div>`:action('decline:'+p.id,t('მონაწილეობის გაუქმება','Leave outing'),'close')}</div>`).join('')}</section>`:''}${!admin?`<section><h3>${t('მზა გეგმები','Ready-made plans')}</h3>${state.templates.length?state.templates.map(card).join(''):`<p class="outing-empty">${t('მზა გეგმები მალე დაემატება. მანამდე შექმენი შენი გასვლა.','Templates will appear here. Start by creating your own outing.')}</p>`}</section>`:''}</div>`;
      }else{
        const p=state.plan,readonly=state.shared;
        root.innerHTML=`<div class="outing-scroll"><div class="outing-editor-heading">${action('home',admin?t('ჩემი გეგმები','My plans'):t('მისიებში დაბრუნება','Back to missions'),'back')}<span>${p.stops.length}${p.details?.tourism?'':'/12'} ${t('გაჩერება','stops')}</span></div>${readonly?`<div class="outing-shared-label">${icon('share')}${t('მარშრუტის დეტალები','Route details')}</div><h2>${esc(p.title)}</h2><p>${esc(p.notes)}</p>${p.visit_date?`<p>${icon('clock')} ${esc(p.visit_date)}</p>`:''}${groupSummary()}${admin?action('copy',t('ჩემი ასლის შექმნა','Make my own copy'),'plus','primary'):''}`:`<label class="outing-field">${t('გეგმის სახელი','Plan name')}<input data-field="title" maxlength="140" value="${esc(p.title)}" placeholder="${t('მაგ. შაბათი ქალაქში','e.g. Saturday in the city')}"></label><label class="outing-field">${t('გასვლის თარიღი (არასავალდებულო)','Date (optional)')}<input type="date" data-field="visit_date" value="${esc(p.visit_date)}"></label><details class="outing-preferences"><summary>${t('ჩემი საჭიროებები და შენიშვნები','My needs and notes')}</summary><p>${t('შეამოწმე, რა ინფორმაციაა მითითებული თითოეულ ადგილზე.','Review the information recorded for each place.')}</p><div class="outing-needs">${Object.entries(labels).map(([key,label])=>`<label><input type="checkbox" data-need="${key}" ${p.needs.includes(key)?'checked':''}>${esc(label)}</label>`).join('')}</div><label class="outing-field">${t('შენიშვნები','Notes')}<textarea data-field="notes" maxlength="2000" rows="3">${esc(p.notes)}</textarea></label></details>${admin?`<div class="outing-needs"><label><input type="checkbox" data-field="is_template" ${p.is_template?'checked':''}>მზა გეგმა</label><label><input type="checkbox" data-field="published" ${p.published?'checked':''}>გამოქვეყნება</label></div>`:''}`}
          <div class="outing-section-title"><h3>${t('გაჩერებები','Stops')}</h3>${!readonly?action('add',t('ადგილის დამატება','Add place'),'plus'):''}</div>
          <div class="outing-stops">${p.stops.length?p.stops.map((s,index)=>{const venue=place(s.place_id);return `<article class="outing-stop" data-stop="${index}" ${!readonly?'draggable="true"':''}><div class="outing-stop-top"><span class="outing-stop-number">${index+1}</span><div><h3>${esc(venue?title(venue):t('ადგილი აღარ არის ხელმისაწვდომი','Place unavailable'))}</h3><p>${esc(venue?(en?venue.addressEN||venue.addressGE:venue.addressGE||venue.addressEN):'')}</p></div>${!readonly?`<div class="outing-stop-controls"><button type="button" data-up="${index}" ${index===0?'disabled':''} aria-label="${t('ზემოთ გადატანა','Move up')}">${icon('up')}</button><button type="button" data-down="${index}" ${index===p.stops.length-1?'disabled':''} aria-label="${t('ქვემოთ გადატანა','Move down')}">${icon('down')}</button><button type="button" data-remove="${index}" aria-label="${t('ამოღება','Remove')}">${icon('close')}</button></div>`:''}</div>${venue&&photo(venue)?`<img class="outing-stop-photo" src="${esc(photo(venue))}" alt="" loading="lazy">`:''}${venue?`<div class="outing-features">${features(venue)}</div><div class="outing-stop-links"><button type="button" data-details="${venue.id}">${icon('info')}${t('ობიექტის დეტალები','Place details')}</button>${!admin?`<button type="button" data-companion="${venue.id}">${icon('heart')}${t('მეგზურის მოთხოვნა','Request companion')}</button>`:''}</div>`:''}${readonly?`${s.time?`<p>${icon('clock')} ${esc(s.time)}</p>`:''}${s.note?`<p>${esc(s.note)}</p>`:''}`:`<div class="outing-stop-fields"><label>${t('დრო','Time')}<input type="time" data-time="${index}" value="${esc(s.time)}"></label><label>${t('შენიშვნა','Note')}<input data-note="${index}" maxlength="300" value="${esc(s.note)}" placeholder="${t('მაგ. შევხვდეთ შესასვლელთან','e.g. Meet at the entrance')}"></label></div>`}</article>`;}).join(''):`<div class="outing-empty illustrated">${icon('pin')}<p>${t('დაამატე პირველი ადგილი შენს გასვლაში.','Add the first place to your outing.')}</p>${action('add',t('ადგილების არჩევა','Choose places'),'plus')}</div>`}</div>
          <div class="outing-info">${icon('info')}<span>${t('რუკაზე ხაზი მხოლოდ გაჩერებების თანმიმდევრობას აჩვენებს. მათ შორის გზის ხელმისაწვდომობა გადამოწმებული არ არის. ობიექტის პირობები დეტალებში გადაამოწმე.','The line shows stop order only. Accessibility of the paths between stops is not verified. Review each venue’s details.')}</span></div>
          ${!admin&&p.stops.length?action('map',t('გაჩერებების ნახვა რუკაზე','View stops on map'),'pin'):''}
          ${!readonly?`<div class="outing-save-bar">${action('save',state.busy?t('ინახება…','Saving…'):t('გეგმის შენახვა','Save plan'),'save','primary')}${p.id&&!p.is_template?action('share',t('გაზიარება','Share'),'share'):''}${p.share_token?action('unshare',t('გაზიარების შეწყვეტა','Stop sharing'),'close'):''}${p.id?action('delete',t('გეგმის წაშლა','Delete plan'),'close'):''}</div>${p.share_token?`<label class="outing-field">${t('გასაზიარებელი ბმული','Share link')}<input readonly value="${esc(location.origin+'/?outing='+p.share_token)}" data-share-link></label><p class="outing-muted">${t('ბმულის მქონე ადამიანი ხედავს გეგმის ადგილებს, დროსა და შენიშვნებს.','Anyone with this link can view the places, times and notes.')}</p>`:''}`:''}
          </div>`;
      }
      if(state.screen==='edit'&&!state.shared)wizard();
      if(state.shared&&state.plan&&state.plan.details?.schedule_mode!=='total')root.querySelectorAll('[data-stop]').forEach((el,i)=>el.insertAdjacentHTML('beforeend','<p class="outing-duration-summary">'+icon('clock')+' '+durationText(state.plan.stops[i].minutes)+'</p>'));
      root.querySelectorAll('img').forEach(img=>img.onerror=()=>img.remove());
    }
    function durationSelector(index){return '<label class="outing-duration"><span>'+t('რამდენ ხანს დარჩები?','How long will you stay?')+'</span><select data-duration="'+index+'">'+durations.map(n=>'<option value="'+n+'" '+(Number(state.plan.stops[index].minutes)===n?'selected':'')+'>'+durationText(n)+'</option>').join('')+'</select></label>';}
    function groupSummary(){const p=state.plan,d=p.details||{},g=p.guide||{},names=[...(p.members||[]).filter(m=>m.status==='declined'||(p.invitee_ids||[]).includes(m.id)),...(p.invitee_ids||[]).filter(id=>!p.members?.some(m=>m.id===id)).map(id=>({id,name:state.people?.[id]||t('მომხმარებელი','Member'),status:'new'}))].map(m=>m.name+' · '+({new:t('მოიწვევა','Will be invited'),pending:t('მოლოდინში','Pending'),accepted:t('მოდის','Joining'),declined:t('ვერ მოდის','Declined')}[m.status]||''));return '<div class="outing-group-summary"><p>'+icon('clock')+' '+(d.start_time?esc(d.start_time):t('დაწყების დრო არ არის მითითებული','Start time not set'))+' · '+(d.schedule_mode==='total'?d.guide_minutes:p.stops.reduce((n,s)=>n+Number(s.minutes||30),0))+' '+(d.schedule_mode==='total'?t('წუთი თანხლებისთვის','minutes of assistance'):t('წუთი გაჩერებებზე','minutes at stops'))+'</p>'+ (d.meeting_point?'<p>'+icon('pin')+' '+esc(d.meeting_point)+'</p>':'')+(names.length?'<p>'+icon('heart')+' '+esc(names.join(', '))+'</p>':'')+(d.guide_scope&&d.guide_scope!=='none'?'<p>'+icon('heart')+' '+t('მეგზური: ','Companion: ')+(d.guide_scope==='whole'?t('სრულ მარშრუტზე','Full route'):t('მხოლოდ ერთ ობიექტზე','One place only'))+' · '+(d.guide_minutes>120?d.guide_minutes/60+' '+t('საათი','hours'):durationText(d.guide_minutes))+'</p>':'')+(g.id?'<div class="outing-guide-status">'+icon('heart')+'<span>'+(g.waiting_for_members?t('მეგობრების პასუხს ელოდება','Awaiting friends’ responses'):{pending:t('მოხალისის ძიება მიმდინარეობს','Searching for a volunteer'),offered:t('მოხალისე გამოგეხმაურა','A volunteer has offered help'),accepted:t('მეგზური დადასტურებულია','Companion confirmed'),completed:t('დახმარება დასრულებულია','Assistance completed'),cancelled:t('მოთხოვნა გაუქმებულია','Request cancelled')}[g.status]||esc(g.status))+(g.volunteer_name?' · '+esc(g.volunteer_name):'')+'</span></div>':'')+'</div>';}
    function wizard(){
      const scroll=root.querySelector('.outing-scroll'),old=[...scroll.children];
      const fields=old.filter(el=>el.matches('.outing-field,.outing-preferences'));
      const stops=scroll.querySelector('.outing-stops'),section=scroll.querySelector('.outing-section-title'),bar=scroll.querySelector('.outing-save-bar'),info=scroll.querySelector('.outing-info'),mapButton=scroll.querySelector('[data-outing-action=map]');
      const heading=scroll.querySelector('.outing-editor-heading');
      const step=state.step;
      scroll.classList.add('outing-wizard','outing-step-'+step);
      const progress=document.createElement('div');progress.className='outing-progress drawer-wizard-progress';progress.setAttribute('aria-label',t('დაგეგმვის ნაბიჯები','Planning steps'));
      const steps=[['ადგილები','Places','pin','სად გინდა წასვლა?','Where would you like to go?','აირჩიე ადგილები სიიდან ან რუკაზე.','Choose places from the list or map.'],['ხანგრძლივობა','Duration','clock','რამდენ ხანს დარჩები?','How long will you stay?','თითოეულ ადგილს მიუთითე დარჩენის დრო.','Set the time you will spend at each stop.'],['შეხვედრა','Meeting','pin','როდის და სად შევხვდებით?','When and where will you meet?','აირჩიე თარიღი, დაწყების დრო და შეხვედრის ადგილი.','Choose the date, start time and meeting point.'],['საჭიროებები','Needs','wheelchair','რა არის შენთვის მნიშვნელოვანი?','What matters to you?','შეგიძლია რამდენიმე საჭიროება მონიშნო.','Choose all the access features you need.'],['მეგობრები','Friends','heart','ვისთან ერთად მიდიხარ?','Who is joining you?','მოიწვიე მეგობარი ან განაგრძე მარტო.','Invite a friend or continue on your own.'],['მეგზური','Companion','heart','როგორ გჭირდება მეგზური?','How do you need assistance?','აირჩიე თანხლება მთელ მარშრუტზე ან ერთ გაჩერებაზე.','Choose assistance for the whole route or one stop.'],['გადამოწმება','Review','check','ყველაფერი მზად არის?','Is everything ready?','გადაამოწმე გეგმა. შენახვისას გაიგზავნება მოწვევები და მოთხოვნა.','Review your plan. Saving sends your invitations and request.']];
      const current=steps[step-1];progress.innerHTML='<div><span>'+t('ნაბიჯი ','Step ')+step+' / 7</span><span>'+t(current[0],current[1])+'</span></div><i><b style="width:'+Math.round(step/7*100)+'%"></b></i>';
      const intro=document.createElement('div');intro.className='outing-step-intro';intro.innerHTML='<div class="outing-step-symbol">'+icon(current[2])+'</div><h2>'+t(current[3],current[4])+'</h2><p>'+t(current[5],current[6])+'</p>';
      scroll.replaceChildren(heading,progress,intro);
      if(step===1){
        const choices=document.createElement('div');choices.className='outing-choice-buttons';choices.innerHTML=action('add',t('სიიდან არჩევა','Choose from list'),'search','primary')+(!admin?action('pick-map',t('რუკიდან არჩევა','Choose on map'),'pin'):'');scroll.append(choices);if(mapPick&&innerWidth>768){const hint=document.createElement('p');hint.className='outing-info outing-map-instruction';hint.setAttribute('role','status');hint.innerHTML=icon('pin')+' '+t('გთხოვთ, აირჩიოთ ობიექტები რუკაზე','Please choose places on the map');scroll.append(hint);}
        if(state.plan.stops.length){section.querySelector('button')?.remove();section.querySelector('h3').textContent=t('არჩეული ადგილები','Selected places');scroll.append(section,stops);}else{const empty=document.createElement('div');empty.className='outing-empty illustrated';empty.innerHTML=icon('pin')+'<p>'+t('ჯერ არცერთი ადგილი არ აგირჩევია.','No places selected yet.')+'</p>';scroll.append(empty);}
      }else if(step===2){stops.querySelectorAll('.outing-stop').forEach((el,i)=>{el.querySelectorAll('.outing-stop-photo,.outing-features,.outing-stop-links,.outing-stop-fields,.outing-stop-controls').forEach(node=>node.remove());el.insertAdjacentHTML('beforeend',durationSelector(i));});scroll.append(stops);
      }else if(step>=3&&step<=6){
        const p=state.plan,d=p.details;const group=document.createElement('div');group.className='outing-logistics';
        group.innerHTML='<label class="outing-field">'+t('სათაური','Title')+'<input data-field="title" maxlength="140" value="'+esc(p.title)+'"></label><div class="outing-date-row"><label class="outing-field">'+t('თარიღი','Date')+'<input type="date" data-field="visit_date" value="'+esc(p.visit_date)+'"></label><label class="outing-field">'+t('დაწყების დრო','Start time')+'<input type="time" data-detail="start_time" value="'+esc(d.start_time)+'"></label></div><label class="outing-field">'+t('სად შევხვდებით?','Where will we meet?')+'<input data-detail="meeting_point" maxlength="240" value="'+esc(d.meeting_point)+'" placeholder="'+t('მაგ. პირველი ადგილის შესასვლელთან','e.g. At the first venue entrance')+'"></label><button type="button" class="outing-button outing-meeting-location" data-outing-action="meeting-location">'+icon('pin')+t('ჩემი მიმდინარე ლოკაცია','Use my current location')+'</button><p class="outing-location-status outing-muted" role="status"></p><h3>'+t('რა არის შენთვის მნიშვნელოვანი?','What matters to you?')+'</h3><div class="outing-needs outing-needs-grid">'+Object.entries(labels).map(([key,label])=>'<label class="outing-need-choice"><input type="checkbox" data-need="'+key+'" '+(p.needs.includes(key)?'checked':'')+'><span>'+icon({wheelchair:'wheelchair',parking:'pin',toilet:'toilet',visually_impaired:'eye',hearing_impaired:'ear'}[key])+'<span>'+esc(label)+'</span></span></label>').join('')+'</div><div class="outing-section-title"><h3>'+t('ვისთან ერთად მიდიხარ?','Who is joining you?')+'</h3>'+action('people',t('მოწვევა','Invite'),'plus')+'</div><div class="outing-members">'+(p.invitee_ids.length?p.invitee_ids.map(id=>{const member=p.members.find(m=>m.id===id)||{id,name:state.people?.[id]||t('მომხმარებელი','Member'),status:'new'};return '<div><span>'+icon('heart')+' '+esc(member.name)+'<small>'+({new:t('მოწვევა გაიგზავნება შენახვისას','Invitation sent when saved'),pending:t('პასუხის მოლოდინში','Awaiting response'),accepted:t('მოდის შენთან ერთად','Joining you'),declined:t('მოწვევაზე უარი თქვა','Invitation declined')}[member.status]||t('პასუხის მოლოდინში','Awaiting response'))+'</small></span><button type="button" data-remove-person="'+esc(id)+'" aria-label="'+t('მოწვევის გაუქმება','Remove invitation')+'">'+icon('close')+'</button></div>';}).join(''):'<p class="outing-muted">'+t('ამჟამად მარტო გეგმავ გასვლას. სურვილის შემთხვევაში მოიწვიე მეგობარი.','You are planning a solo outing. Invite a friend if you like.')+'</p>')+'</div><h3>'+t('მეგზური გჭირდება?','Do you need a companion?')+'</h3><div class="outing-guide-choices">'+[['none',t('არ მჭირდება','Not needed')],['whole',t('სრულ მარშრუტზე','For the full route')],['stop',t('მხოლოდ ერთ ობიექტზე','At one place only')]].map(([value,label])=>'<label><input type="radio" name="outing-guide-scope" data-detail="guide_scope" value="'+value+'" '+(d.guide_scope===value?'checked':'')+(!admin&&state.profile.role!=='requester'&&value!=='none'?' disabled':'')+'><span>'+label+'</span></label>').join('')+'</div>'+(!admin&&state.profile.role!=='requester'?'<p class="outing-muted">'+t('მეგზურის მოთხოვნა დახმარების მომთხოვნის ანგარიშიდან არის შესაძლებელი.','Companion requests are available to requester accounts.')+'</p>':'')+(d.guide_scope!=='none'?'<div class="outing-guide-fields">'+(d.guide_scope==='stop'?'<label class="outing-field">'+t('რომელ გაჩერებაზე?','At which stop?')+'<select data-detail="guide_stop_id">'+p.stops.map(stop=>'<option value="'+stop.place_id+'" '+(Number(d.guide_stop_id)===stop.place_id?'selected':'')+'>'+esc(title(place(stop.place_id)||{}))+'</option>').join('')+'</select></label>':'')+'<label class="outing-field">'+t('რამდენ ხანს გჭირდება მეგზური?','How long do you need assistance?')+'<select data-detail="guide_minutes">'+[30,60,90,120,180,240,360,480,720,1440].map(n=>'<option value="'+n+'" '+(Number(d.guide_minutes)===n?'selected':'')+'>'+ (n<=120?durationText(n):n/60+' '+t('საათი','hours'))+'</option>').join('')+'</select></label><p class="outing-muted">'+t('დაწყების დრო მეგზურთან შეხვედრის დრო იქნება. გაითვალისწინე გადაადგილებისა და შესვენების დროც.','The start time is your meeting time with the companion. Allow time for travel and breaks.')+'</p><label class="outing-field">'+t('რა უნდა იცოდეს მეგზურმა?','What should your companion know?')+'<textarea rows="2" data-detail="guide_note" maxlength="1000">'+esc(d.guide_note)+'</textarea></label></div>':'')+'<details class="outing-preferences"><summary>'+t('დამატებითი შენიშვნები','Additional notes')+'</summary><textarea data-field="notes" rows="2" maxlength="2000">'+esc(p.notes)+'</textarea></details>';
        const declined=p.members.filter(m=>m.status==='declined'&&!p.invitee_ids.includes(m.id));if(declined.length)group.querySelector('.outing-members').insertAdjacentHTML('beforeend',declined.map(m=>'<div><span>'+icon('heart')+' '+esc(m.name)+'<small>'+t('მოწვევაზე უარი თქვა','Invitation declined')+'</small></span></div>').join(''));const keep=new Set();const retain=el=>{if(el)keep.add(el);};
        if(step===3){retain(group.querySelector('[data-field=title]')?.closest('label'));retain(group.querySelector('.outing-date-row'));retain(group.querySelector('[data-detail=meeting_point]')?.closest('label'));retain(group.querySelector('[data-outing-action=meeting-location]'));retain(group.querySelector('.outing-location-status'));}
        if(step===4){retain(group.querySelector('.outing-needs'));retain(group.querySelector('.outing-preferences'));}
        if(step===5){retain(group.querySelector('.outing-section-title'));retain(group.querySelector('.outing-members'));}
        if(step===6){retain(group.querySelector('.outing-guide-choices'));retain(group.querySelector('.outing-guide-fields'));const hint=group.querySelector('.outing-guide-choices')?.nextElementSibling;if(hint?.matches('.outing-muted'))retain(hint);}
        [...group.children].forEach(el=>{if(!keep.has(el))el.remove();});
        if(admin&&step===3)group.insertAdjacentHTML('afterbegin','<div class="outing-needs"><label><input type="checkbox" data-field="is_template" '+(p.is_template?'checked':'')+'>მზა გეგმა</label><label><input type="checkbox" data-field="published" '+(p.published?'checked':'')+'>გამოქვეყნება</label></div>');scroll.append(group);
      }else{
        const summary=document.createElement('div');summary.className='outing-summary';summary.innerHTML='<h3>'+esc(state.plan.title)+'</h3>'+(state.plan.tour_code?'<small class="outing-tour-code">'+esc(state.plan.tour_code)+'</small>':'')+'<p>'+state.plan.stops.length+' '+t('გაჩერება','stops')+(state.plan.visit_date?' · '+esc(state.plan.visit_date):'')+'</p>'+(state.plan.notes?'<p>'+esc(state.plan.notes)+'</p>':'');summary.insertAdjacentHTML('beforeend',groupSummary());scroll.append(summary);
        stops.querySelectorAll('.outing-stop').forEach((el,i)=>{el.removeAttribute('draggable');el.querySelector('.outing-stop-controls')?.remove();el.querySelector('[data-companion]')?.remove();el.querySelector('.outing-stop-fields')?.remove();const stop=state.plan.stops[i];if(stop.time||stop.note){const note=document.createElement('p');note.className='outing-stop-summary-note';note.textContent=[stop.time,stop.note].filter(Boolean).join(' · ');el.append(note);}});
        stops.querySelectorAll('.outing-stop').forEach((el,i)=>el.insertAdjacentHTML('beforeend','<p class="outing-duration-summary">'+icon('clock')+' '+durationText(state.plan.stops[i].minutes)+'</p>'));scroll.append(stops);if(mapButton)scroll.append(mapButton);scroll.append(info);fields.filter(el=>el.querySelector('[data-share-link]')).forEach(el=>scroll.append(el));
      }
      const footer=document.createElement('div');footer.className='outing-wizard-footer';
      footer.innerHTML=(step>1?action('previous',t('უკან','Back'),'back'):'')+(step<7?action('next',t('შემდეგი','Next'),'check','primary'):'');
      if(step===1&&!state.plan.stops.length)footer.querySelector('[data-outing-action=next]').disabled=true;
      if(['pending','offered','accepted'].includes(state.plan.guide?.status)){root.querySelectorAll('[data-outing-action=meeting-location],[data-duration],[data-detail],[data-need],[data-field=visit_date],[data-up],[data-down],[data-remove],[data-outing-action=add],[data-outing-action=pick-map]').forEach(el=>el.disabled=true);root.querySelectorAll('[data-stop]').forEach(el=>el.draggable=false);intro.insertAdjacentHTML('beforeend','<p class="outing-lock-notice">'+t('მეგზურის მოთხოვნა აქტიურია. დროისა და ადგილების შეცვლამდე გააუქმე ან დაასრულე მისია.','Your companion request is active. Cancel or complete it before changing times or places.')+'</p>');}
      if(step===7&&bar){const p=state.plan,g=p.guide||{};if(p.invitee_ids.some(id=>!p.members.some(m=>m.id===id&&['pending','accepted'].includes(m.status))))bar.querySelector('[data-outing-action=save]').innerHTML=icon('save')+t('შენახვა და მოწვევა','Save and invite');footer.append(bar);if(!admin&&p.id&&p.details.guide_scope!=='none'&&!['pending','offered','accepted'].includes(g.status))scroll.insertAdjacentHTML('beforeend',action('guide',t('მეგზურის ძიების დაწყება','Find a companion'),'heart','primary'));if(!admin&&['offered','accepted'].includes(g.status))scroll.insertAdjacentHTML('beforeend',action('guide-chat',t('ჩატი მეგზურთან','Chat with companion'),'heart'));if(!admin&&g.status==='pending')scroll.insertAdjacentHTML('beforeend',action('guide-cancel',t('მეგზურის მოთხოვნის გაუქმება','Cancel companion request'),'close'));}root.append(footer);
    }
    async function pickOnMap(){
      if(typeof map==='undefined'||!map)return;
      if(typeof isVolunteerMode!=='undefined'&&isVolunteerMode)await toggleVolunteerMode(false);
      mapPick=true;mapPreview=true;panel?.classList.add('outing-map-picking');returnButton?.remove();if(innerWidth>768)render();
      returnButton=document.createElement('div');returnButton.className='outing-map-picker-bar';returnButton.innerHTML='<span>'+icon('pin')+' '+(innerWidth>768?t('გთხოვთ, აირჩიოთ ობიექტები რუკაზე','Please choose places on the map'):t('დააჭირე ობიექტის პინს დასამატებლად','Tap a venue pin to add it'))+'</span><button type="button" class="outing-button primary">'+t('დასრულება','Done')+' <b>'+state.plan.stops.length+'</b></button>';
      returnButton.querySelector('button').onclick=()=>window.openOutingPlanner();(innerWidth<=768?panel:document.body).append(returnButton);
      pickHandler=id=>{add(id);if(returnButton)returnButton.querySelector('b').textContent=state.plan.stops.length;showMap(stopPlaces(),false);};
      if(!map.getCanvas().dataset.outingPickBound){map.getCanvas().dataset.outingPickBound='1';map.getCanvas().addEventListener('click',event=>{if(!mapPick)return;const r=map.getCanvas().getBoundingClientRect(),x=event.clientX-r.left,y=event.clientY-r.top;const layers=['unclustered-point','selected-place-point'].filter(id=>map.getLayer(id));if(!layers.length)return;const hit=map.queryRenderedFeatures([[x-10,y-10],[x+10,y+10]],{layers})[0];if(!hit)return;event.preventDefault();event.stopImmediatePropagation();pickHandler?.(Number(hit.properties.id));},true);}
    }
    async function lists(){state.invitations=admin?[]:(await request('mode=invitations')).plans;state.plans=(await request('mode='+(admin?'admin':'mine'))).plans;state.templates=admin?[]:(await request('mode=templates')).plans;}
    function openEditor(plan,shared=false){if(plan.details?.tourism&&!plan.guide?.id&&typeof window.openTourismSavedPlan==='function'){window.openTourismSavedPlan(plan);return;}state.plan=JSON.parse(JSON.stringify(plan));state.plan.details={start_time:'',meeting_point:'',meeting_lat:null,meeting_lng:null,guide_scope:'none',guide_stop_id:0,guide_minutes:120,guide_note:'',...state.plan.details};state.plan.members=state.plan.members||[];state.plan.invitee_ids=state.plan.invitee_ids||state.plan.members.filter(m=>['pending','accepted'].includes(m.status)).map(m=>m.id);state.plan.stops.forEach(s=>s.minutes=s.minutes||30);state.shared=shared;state.step=1;state.screen='edit';render();syncMap(true);}
    async function refresh(){try{const data=await request('catalog=1');state.profile=data.profile||{};state.places=data.places;state.places.forEach(p=>{const canonical=Object.entries(cityNames).find(([eng,ka])=>p.city===ka);if(canonical)p.city=canonical[0];if(!p.city){const address=[p.addressGE,p.addressEN].join(' ').toLowerCase();p.city=Object.entries(cityNames).find(([eng,ka])=>address.includes(eng.toLowerCase())||address.includes(ka))?.[0]||'';}});state.csrf=data.csrf;state.signed=data.signed_in;await lists();render();await pending();}catch(e){root.innerHTML=`<div class="outing-empty"><p>${esc(e.message)}</p>${action('retry',t('ხელახლა ცდა','Retry'),'route')}</div>`;}}
    async function pending(){if(root.outingStartNew&&state.places.length){delete root.outingStartNew;if(state.signed||admin){openEditor(fresh());draft();}else{state.shared=false;state.screen='home';render();}} if(root.outingOpenShare){const token=root.outingOpenShare;delete root.outingOpenShare;try{const data=await request('share='+encodeURIComponent(token));openEditor(data.plan,true);}catch(e){notice(e.message,true);}}if(root.outingOpenId&&(state.signed||admin)){const id=root.outingOpenId;delete root.outingOpenId;try{const data=await request('id='+encodeURIComponent(id));openEditor(data.plan,!admin);}catch(e){notice(e.message,true);}}if(root.outingAddPlace&&(state.signed||admin)){const id=root.outingAddPlace;delete root.outingAddPlace;if(!state.plan||state.shared)openEditor(fresh());add(id);} }
    function add(id){if(['pending','offered','accepted'].includes(state.plan?.guide?.status)){notice(t('მეგზურის მოთხოვნა აქტიურია. ჯერ გააუქმე ან დაასრულე მისია.','Cancel or complete the active companion request first.'),true);return;}if(!place(id)){notice(t('ადგილი ვერ მოიძებნა.','Place not found.'),true);return;}if(state.plan.stops.some(s=>s.place_id===Number(id)))return;if(state.plan.stops.length>=12&&!state.plan.details?.tourism){notice(t('ერთ გეგმაში მაქსიმუმ 12 ადგილია.','A plan can have up to 12 stops.'),true);return;}state.plan.stops.push({place_id:Number(id),minutes:30,time:'',note:''});draft();render();syncMap(!mapPick);}
    function peoplePicker(){
      if(!state.plan)return;state.people=state.people||{};const dialog=document.createElement('dialog');dialog.className='outing-place-dialog outing-people-dialog';dialog.innerHTML='<div class="outing-picker-heading"><h3>'+t('ვის მოიწვევ?','Who will you invite?')+'</h3><button type="button" aria-label="'+t('დახურვა','Close')+'" data-people-close>'+icon('close')+'</button></div><p class="outing-muted">'+t('მოძებნე საჯარო პროფილი სახელით, ან აირჩიე მეგობარი. მოწვევა გაიგზავნება გეგმის შენახვისას.','Search public profiles by name or choose a friend. Invitations are sent when you save the plan.')+'</p><label class="outing-search">'+icon('search')+'<input type="search" aria-label="'+t('მომხმარებლის ძებნა','Search people')+'" placeholder="'+t('სახელი ან მომხმარებლის სახელი','Name or username')+'"></label><div class="outing-picker-results"></div><button type="button" class="outing-button primary" data-people-close>'+t('მზადაა','Done')+'</button>';document.body.append(dialog);let timer,sequence=0;
      const search=async()=>{const n=++sequence;try{const data=await request('contacts=1&q='+encodeURIComponent(dialog.querySelector('input').value));if(n!==sequence||!dialog.isConnected)return;data.people.forEach(p=>state.people[p.id]=p.name);dialog.querySelector('.outing-picker-results').innerHTML=data.people.map(p=>'<button type="button" class="outing-pick-place" data-person="'+esc(p.id)+'" '+(state.plan.invitee_ids.includes(p.id)?'disabled':'')+'><span class="outing-photo-fallback">'+icon('heart')+'</span><span><strong>'+esc(p.name)+'</strong></span>'+icon(state.plan.invitee_ids.includes(p.id)?'check':'plus')+'</button>').join('')||'<p class="outing-empty">'+t('მიუთითე მინიმუმ ორი ასო, ან დაამატე მეგობრები პროფილიდან.','Enter at least two letters or add friends from your profile.')+'</p>';}catch(e){dialog.querySelector('.outing-picker-results').textContent=e.message;}};
      dialog.querySelector('input').oninput=()=>{clearTimeout(timer);timer=setTimeout(search,220);};dialog.onclick=e=>{if(e.target.closest('[data-people-close]'))dialog.close();const b=e.target.closest('[data-person]');if(b&&!b.disabled){if(state.plan.invitee_ids.length>=20){notice(t('მაქსიმუმ 20 მონაწილე.','Up to 20 participants.'),true);return;}state.plan.invitee_ids.push(b.dataset.person);draft();render();search();}};dialog.onclose=()=>{clearTimeout(timer);dialog.remove();};dialog.showModal();search();dialog.querySelector('input').focus();
    }
    function picker(){
      const dialog=document.createElement('dialog');dialog.className='outing-place-dialog';dialog.innerHTML=`<div class="outing-picker-heading"><h3>${t('აირჩიე ადგილი','Choose a place')}</h3><button type="button" data-picker-close aria-label="${t('დახურვა','Close')}">${icon('close')}</button></div><label class="outing-search">${icon('search')}<input type="search" placeholder="${t('სახელი ან მისამართი','Name or address')}" aria-label="${t('ობიექტების ძებნა','Search places')}"></label><div class="outing-picker-filters"><select aria-label="${t('ქალაქი','City')}"><option value="">${t('ყველა ქალაქი','All cities')}</option>${[...new Set(state.places.map(p=>p.city).filter(Boolean))].sort().map(c=>`<option value="${esc(c)}">${esc(en?c:(cityNames[c]||c))}</option>`).join('')}</select><label><input type="checkbox" data-saved-only>${t('მხოლოდ შენახული','Saved only')}</label></div><div class="outing-picker-results"></div><p class="outing-picker-count" role="status"></p><button type="button" class="outing-button primary" data-picker-close>${t('გეგმის ნახვა','View plan')}</button>`;document.body.append(dialog);let limit=30;
      const results=()=>{const q=dialog.querySelector('[type=search]').value.trim().toLocaleLowerCase(),city=dialog.querySelector('select').value;const saved=typeof getSavedPlaceIds==='function'?getSavedPlaceIds():[];const rows=state.places.filter(p=>!p.main_place_id&&(!city||p.city===city)&&(!dialog.querySelector('[data-saved-only]').checked||saved.includes(Number(p.id)))&&(!q||[p.titleGE,p.titleEN,p.addressGE,p.addressEN].join(' ').toLocaleLowerCase().includes(q))).sort((a,b)=>Number(!!photo(b))-Number(!!photo(a)));dialog.querySelector('.outing-picker-results').innerHTML=rows.slice(0,limit).map(p=>{const selected=state.plan.stops.some(s=>s.place_id===Number(p.id));return `<button type="button" class="outing-pick-place" data-pick="${Number(p.id)}" ${selected?'disabled':''}>${photo(p)?`<img src="${esc(photo(p))}" alt="" loading="lazy">`:`<span class="outing-photo-fallback">${icon('pin')}</span>`}<span><strong>${esc(title(p))}</strong><small>${esc(p.addressGE||p.addressEN||p.city)}</small></span>${icon(selected?'check':'plus')}</button>`;}).join('')||`<p class="outing-empty">${t('შესაბამისი ადგილები ვერ მოიძებნა.','No matching places.')}</p>`;if(rows.length>limit)dialog.querySelector('.outing-picker-results').insertAdjacentHTML('beforeend',action('more',t('მეტის ჩვენება','Show more'),'plus'));dialog.querySelector('.outing-picker-count').textContent=state.plan.stops.length+(state.plan.details?.tourism?' ':'/12 ')+t('ადგილი არჩეულია','places selected');dialog.querySelectorAll('img').forEach(img=>img.onerror=()=>img.replaceWith(Object.assign(document.createElement('span'),{className:'outing-photo-fallback',innerHTML:icon('pin')})));};
      dialog.addEventListener('click',event=>{if(event.target.closest('[data-picker-close]'))dialog.close();const pick=event.target.closest('[data-pick]');if(pick){add(pick.dataset.pick);results();}if(event.target.closest('[data-outing-action=more]')){limit+=30;results();}});dialog.querySelector('[type=search]').oninput=()=>{limit=30;results();};dialog.querySelector('select').onchange=()=>{limit=30;results();};dialog.querySelector('[data-saved-only]').onchange=results;dialog.onclose=()=>dialog.remove();results();dialog.showModal();dialog.querySelector('[type=search]').focus();if(typeof syncGuestSavedPlacesOnLogin==='function')syncGuestSavedPlacesOnLogin().then(()=>{if(dialog.open)results();});
    }
    root.addEventListener('input',event=>{const el=event.target;if(!state.plan||state.shared)return;if(el.dataset.detail&&el.type!=='radio'){if(el.dataset.detail==='meeting_point'){state.plan.details.meeting_lat=null;state.plan.details.meeting_lng=null;}state.plan.details[el.dataset.detail]=['guide_stop_id','guide_minutes'].includes(el.dataset.detail)?Number(el.value):el.value;draft();}if(el.dataset.field){state.plan[el.dataset.field]=el.type==='checkbox'?el.checked:el.value;draft();}if(el.dataset.time!==undefined){state.plan.stops[Number(el.dataset.time)].time=el.value;draft();}if(el.dataset.note!==undefined){state.plan.stops[Number(el.dataset.note)].note=el.value;draft();}});
    root.addEventListener('change',event=>{if(event.target.dataset.duration!==undefined){state.plan.stops[Number(event.target.dataset.duration)].minutes=Number(event.target.value);draft();}if(event.target.dataset.detail==='guide_scope'){const scrollTop=root.querySelector('.outing-scroll')?.scrollTop||0,scope=event.target.value;state.plan.details.guide_scope=scope;const minimum=state.plan.stops.reduce((sum,s)=>sum+Number(s.minutes||30),0);if(event.target.value==='whole'&&state.plan.details.guide_minutes<minimum)state.plan.details.guide_minutes=[30,60,90,120,180,240,360,480,720,1440].find(n=>n>=minimum)||1440;if(!state.plan.details.guide_stop_id)state.plan.details.guide_stop_id=state.plan.stops[0]?.place_id||0;draft();render();const scroll=root.querySelector('.outing-scroll');if(scroll)scroll.scrollTop=scrollTop;root.querySelector('[data-detail=guide_scope][value="'+scope+'"]')?.focus({preventScroll:true});}if(event.target.dataset.need){state.plan.needs=[...root.querySelectorAll('[data-need]:checked')].map(el=>el.dataset.need);draft();root.querySelectorAll('[data-stop] .outing-features').forEach(el=>{const index=Number(el.closest('[data-stop]').dataset.stop),venue=place(state.plan.stops[index]?.place_id);if(venue)el.innerHTML=features(venue);});}});
    root.addEventListener('click',async event=>{
      const button=event.target.closest('button');if(!button||button.disabled)return;
      const kind=button.dataset.outingAction;
      try{
        if(kind?.startsWith('accept:')||kind?.startsWith('decline:')){await request('',{action:'respond',id:kind.split(':')[1],status:kind.startsWith('accept:')?'accepted':'declined'});await lists();render();window.refreshOutingInvites?.();return;}
        if(button.dataset.removePerson){state.plan.invitee_ids=state.plan.invitee_ids.filter(id=>id!==button.dataset.removePerson);draft();render();return;}
        if(kind==='meeting-location'){
          const plan=state.plan,input=root.querySelector('[data-detail=meeting_point]'),status=root.querySelector('.outing-location-status'),original=input.value;
          button.disabled=true;status.textContent=t('ლოკაციისა და მისამართის დადგენა...','Finding your location and address...');
          try{
            if(!navigator.geolocation)throw new Error(t('ამ ბრაუზერში ლოკაცია მიუწვდომელია.','Location is unavailable in this browser.'));
            const position=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,timeout:15000,maximumAge:30000}));
            const {latitude:lat,longitude:lng}=position.coords;
            const address=await reverseGeocode(lat,lng);
            if(!address)throw new Error(t('მისამართი ვერ დადგინდა. სცადე ხელახლა ან ჩაწერე ხელით.','Could not find the address. Retry or enter it manually.'));
            if(state.plan!==plan||!input.isConnected||input.value!==original)return;
            Object.assign(plan.details,{meeting_point:address,meeting_lat:lat,meeting_lng:lng});input.value=address;draft();status.textContent=t('მისამართი შევსებულია. შეგიძლია დააზუსტო შეხვედრის ადგილი.','Address added. You can clarify the meeting point.');
          }catch(error){if(status.isConnected)status.textContent=error.code===1?t('ლოკაციაზე წვდომა გამორთულია. დაუშვი ბრაუზერში ან ჩაწერე მისამართი ხელით.','Allow location access in your browser or enter the address manually.'):error.code?t('ლოკაცია ვერ განისაზღვრა. სცადე ხელახლა ან ჩაწერე მისამართი ხელით.','Could not find your location. Retry or enter the address manually.'):error.message;}
          finally{button.disabled=false;}return;
        }
        if(kind==='people'){peoplePicker();return;}if(kind==='guide-chat'){openChatModal(state.plan.guide.id);return;}
        if(kind==='guide'||kind==='guide-cancel'){if(kind==='guide-cancel'&&!confirm(t('გავაუქმოთ მეგზურის მოთხოვნა?','Cancel this companion request?')))return;const data=await request('',{action:kind==='guide'?'guide':'guide_cancel',id:state.plan.id});const updated=await request('id='+state.plan.id);state.plan={...state.plan,...updated.plan};render();notice(kind==='guide'?t('მოთხოვნა გამოჩნდა მოხალისის რუკაზე. პასუხს დაელოდე.','Your request is on the volunteer map. Await a response.'):t('მოთხოვნა გაუქმებულია.','Request cancelled.'));return;}
        if(button.dataset.plan){const data=await request('id='+encodeURIComponent(button.dataset.plan));const template=data.plan.is_template&&!admin;openEditor(data.plan,template||data.plan.can_edit===false);return;}
        if(button.dataset.details){if(admin)window.open('/?place='+button.dataset.details,'_blank','noopener');else openPlaceDetails(Number(button.dataset.details));return;}
        if(button.dataset.companion){openRequestCompanionModal(Number(button.dataset.companion));return;}
        for(const op of ['up','down','remove'])if(button.dataset[op]!==undefined){const i=Number(button.dataset[op]);if(op==='remove')state.plan.stops.splice(i,1);else {const j=i+(op==='up'?-1:1);[state.plan.stops[i],state.plan.stops[j]]=[state.plan.stops[j],state.plan.stops[i]];}draft();render();syncMap();return;}
        if(['new','resume','copy','pick-map','add'].includes(kind)&&!admin&&!(await requireAccount()))return;
        if(kind==='next'){if(state.step===1&&!state.plan.stops.length)return;if(state.step===3&&!state.plan.title.trim()){notice(t('მიუთითე გეგმის სახელი.','Enter a plan name.'),true);root.querySelector('[data-field=title]')?.focus();return;}if(state.step===6&&state.plan.details.guide_scope!=='none'){const d=state.plan.details;if(!state.plan.visit_date||!d.start_time||!d.meeting_point.trim()){state.step=3;render();notice(t('მეგზურისთვის მიუთითე თარიღი, შეხვედრის დრო და ადგილი.','Set the date, meeting time and meeting place for your companion.'),true);root.querySelector(!state.plan.visit_date?'[data-field=visit_date]':!d.start_time?'[data-detail=start_time]':'[data-detail=meeting_point]')?.focus();return;}const minimum=d.guide_scope==='whole'?state.plan.stops.reduce((sum,s)=>sum+Number(s.minutes||30),0):Number(state.plan.stops.find(s=>s.place_id===Number(d.guide_stop_id))?.minutes||30);if(d.guide_minutes<minimum){notice(t('მეგზურის ხანგრძლივობა გაზარდე. გაითვალისწინე გაჩერებებისა და გადაადგილების დრო.','Increase the companion duration to allow for stops and travel.'),true);root.querySelector('[data-detail=guide_minutes]')?.focus();return;}}state.step=Math.min(7,state.step+1);draft();render();return;}
        if(kind==='previous'){state.step=Math.max(1,state.step-1);render();return;}
        if(kind==='new'){if(state.plan&&!state.shared)draft();openEditor(fresh());draft();}
        if(kind==='resume'){let p;try{p=JSON.parse(localStorage.getItem(draftKey()));}catch(e){}if(p&&Array.isArray(p.stops))openEditor(p);}
        if(kind==='copy'){const p={...state.plan,id:'',share_token:null,is_template:admin,published:false,members:[],invitee_ids:[],guide:null};openEditor(p);draft();}
        if(kind==='home'){if(!admin){window.switchDrawerView(innerWidth>768?'my-missions':'cabinet');return;}await returnHome();return;}if(kind==='edit-saved'){openEditor(state.plan);return;}
        if(kind==='add')picker();
        if(kind==='pick-map')await pickOnMap();
        if(kind==='map'){if(typeof isVolunteerMode!=='undefined'&&isVolunteerMode)await toggleVolunteerMode(false);showMap(stopPlaces(),true);if(innerWidth<=768){mapPreview=true;togglePlacesDrawer(false);returnButton=document.createElement('button');returnButton.type='button';returnButton.className='outing-map-return';returnButton.innerHTML=icon('back')+' '+t('გეგმაში დაბრუნება','Back to plan');returnButton.onclick=()=>window.openOutingPlanner();document.body.append(returnButton);}}
        if(kind==='login'){draft();window.openAuthModal?.();}
        if(kind==='retry')await refresh();
        if(kind==='delete'&&state.plan?.id){if(!confirm(t('წავშალოთ ეს გეგმა? მისი გაზიარებული ბმულიც გაუქმდება.','Delete this plan? Its shared link will also stop working.')))return;await request('',{action:'delete',id:state.plan.id});localStorage.removeItem(draftKey());state.plan=null;state.screen='home';clearMap();await lists();render();notice(t('გეგმა წაშლილია.','Plan deleted.'));}
        if(kind==='save'||kind==='share'||kind==='unshare'){
          if(state.busy)return;const account=await request('catalog=1');state.profile=account.profile||{};state.signed=account.signed_in;state.csrf=account.csrf;if(!state.signed&&!admin){draft();window.openAuthModal?.();notice(t('შესანახად გაიარე ავტორიზაცია. მონახაზი შენარჩუნებულია.','Sign in to save. Your draft is preserved.'),true);return;}
          state.busy=true;button.disabled=true;
          try{const saved=await request('',{...state.plan,action:'save'});state.plan={...state.plan,...saved.plan};state.plan.invitee_ids=state.plan.members.filter(m=>['pending','accepted'].includes(m.status)).map(m=>m.id);if(state.plan.is_template)state.plan.share_token=null;
            if(kind==='share'||kind==='unshare'){const data=await request('',{action:'share',id:saved.id,enabled:kind==='share'});state.plan.share_token=data.share_token;if(data.share_token){const link=location.origin+'/?outing='+data.share_token;try{await navigator.clipboard.writeText(link);}catch(e){} }}
            let guideError='';
            if(kind==='save'&&!admin&&state.plan.details.guide_scope!=='none'&&!state.plan.guide?.id){try{await request('',{action:'guide',id:saved.id});const updated=await request('id='+saved.id);state.plan={...state.plan,...updated.plan};window.fetchVolunteerRequests?.();}catch(error){guideError=error.message;}}
            state.busy=false;
            if(kind==='save'){localStorage.removeItem(draftKey());clearMap();if(admin){await returnHome();localStorage.removeItem(draftKey());render();notice(t('გეგმა შენახულია.','Plan saved.'));}else{state.successGuideError=guideError;state.screen='success';render();window.refreshOutingInvites?.();}return;}
            draft();render();notice(kind==='share'?t('ბმული მზადაა. შეგიძლია დააკოპირო ქვემოთ.','Share link is ready below.'):kind==='unshare'?t('გაზიარება შეწყდა. ძველი ბმული აღარ მუშაობს.','Sharing stopped. The old link no longer works.'):t('გეგმა შენახულია.','Plan saved.'));
          }finally{state.busy=false;button.disabled=false;}
        }
      }catch(e){notice(e.message,true);}
    });
    let dragged=-1;root.addEventListener('dragstart',e=>{if(state.shared||['pending','offered','accepted'].includes(state.plan?.guide?.status)){e.preventDefault();return;}if(e.target.closest('input,textarea,button'))return;const stop=e.target.closest('[data-stop]');if(stop){dragged=Number(stop.dataset.stop);e.dataTransfer.effectAllowed='move';}});root.addEventListener('dragover',e=>{if(dragged>=0&&e.target.closest('[data-stop]'))e.preventDefault();});root.addEventListener('drop',e=>{const target=e.target.closest('[data-stop]');if(target&&dragged>=0){e.preventDefault();const [stop]=state.plan.stops.splice(dragged,1);state.plan.stops.splice(Number(target.dataset.stop),0,stop);dragged=-1;draft();render();syncMap();}});root.addEventListener('dragend',()=>dragged=-1);
    root.addEventListener('outing-home',()=>returnHome());
    root.addEventListener('outing-open',async()=>{if(!state.places.length)return;try{const data=await request('catalog=1');state.profile=data.profile||{};state.csrf=data.csrf;if(state.signed!==data.signed_in||(data.signed_in&&root.querySelector('.outing-guest-intro'))){state.signed=data.signed_in;state.shared=false;state.screen='home';await lists();render();}await pending();}catch(e){notice(e.message,true);}});
    window.addEventListener('focus',async()=>{try{const data=await request('catalog=1');state.profile=data.profile||{};state.signed=data.signed_in;state.csrf=data.csrf;}catch(e){}});
    setInterval(async()=>{if(!document.hidden&&state.screen==='home'&&(state.signed||admin)){try{const before=JSON.stringify([state.plans,state.invitations]);await lists();if(state.screen==='home'&&before!==JSON.stringify([state.plans,state.invitations]))render();}catch(e){}return;}if(document.hidden||!['edit','success'].includes(state.screen)||!state.plan?.id)return;try{const data=await request('id='+encodeURIComponent(state.plan.id));const changed=JSON.stringify(state.shared?[state.plan.guide,state.plan.members,state.plan.stops,state.plan.details,state.plan.title,state.plan.visit_date,state.plan.needs]:[state.plan.guide,state.plan.members])!==JSON.stringify(state.shared?[data.plan.guide,data.plan.members,data.plan.stops,data.plan.details,data.plan.title,data.plan.visit_date,data.plan.needs]:[data.plan.guide,data.plan.members]);if(changed){const scrollTop=root.querySelector('.outing-scroll')?.scrollTop||0;if(state.shared){state.plan={...state.plan,...data.plan};state.plan.invitee_ids=(state.plan.members||[]).filter(m=>['pending','accepted'].includes(m.status)).map(m=>m.id);syncMap(false);}else{state.plan.guide=data.plan.guide;state.plan.members=data.plan.members;}render();const scroll=root.querySelector('.outing-scroll');if(scroll)scroll.scrollTop=scrollTop;}}catch(e){}},10000);
    await refresh();fetch('/api/v1/place-photos/?covers=1').then(r=>r.json()).then(data=>{if(data.ok){state.covers=data.covers||{};render();}}).catch(()=>{});
  }
  window.openOutingPlanById=async function(id){try{const response=await fetch('/outing-api.php?id='+encodeURIComponent(id),{cache:'no-store'}),data=await response.json();if(!response.ok||!data.ok)throw Error(data.error||t('ტური ვერ ჩაიტვირთა.','Could not load the tour.'));if(data.plan?.details?.tourism&&typeof window.openTourismSavedPlan==='function'){window.openTourismSavedPlan(data.plan);return;}}catch(error){showToast(error.message,'error');return;}await window.openOutingPlanner();const root=panel?.querySelector('[data-outing-app]');if(root){root.outingOpenId=id;root.dispatchEvent(new Event('outing-open'));}};
  // Route plans and accepted invitations use the same mission feed and cards.
  let missionSnapshot = null;
  const missionFeedFingerprints=new Map();
  const missionStatus = plan => ['pending','offered','accepted','completed'].includes(plan.guide?.status) ? plan.guide.status : (plan.guide?.id ? null : 'pending');
  async function loadMissionPlans(force=false) {
    const identity=String(currentUser?.id||'');
    if(!force&&missionSnapshot?.identity===identity&&missionSnapshot.expires>Date.now())return missionSnapshot.promise;
    const snapshot={identity,expires:Date.now()+2000};
    snapshot.promise=Promise.all(['mine','invitations'].map(async mode=>{
      const response=await fetch('/outing-api.php?mode='+mode,{cache:'no-store'});const data=await response.json();
      if(!response.ok||!data.ok)throw Error(data.error||t('მისიები ვერ ჩაიტვირთა.','Could not load missions.'));return data;
    })).then(([mine,invitations])=>({mine:mine.plans||[],invitations:invitations.plans||[],csrf:invitations.csrf})).catch(error=>{if(missionSnapshot===snapshot)missionSnapshot=null;throw error;});
    missionSnapshot=snapshot;return snapshot.promise;
  }
  const friendsMissionIcon='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 4v2"/></svg>';
  function ensureOutingMissionTabs(counts={}) {
    const requester=typeof currentUser!=='undefined'&&currentUser?.role==='requester';
    if(!requester&&['friends','tours'].includes(window.cabinetMissionsSubFilter))window.cabinetMissionsSubFilter='offered';
    for(const prefix of ['drawer-subfilter-','cabinet-subfilter-','sidebar-subitem-']){
      let button=document.getElementById(prefix+'friends');const source=document.getElementById(prefix+'pending');
      if(!button&&source){button=source.cloneNode(true);button.id=prefix+'friends';button.innerHTML=button.innerHTML.replaceAll('pending','friends').replaceAll('მოლოდინში',t('მეგობრები','Friends')).replaceAll('Pending',t('მეგობრები','Friends')).replaceAll('schedule','group');button.setAttribute('onclick',(source.getAttribute('onclick')||'').replaceAll('pending','friends'));button.classList.remove('active');const symbol=button.querySelector('.material-symbols-rounded');if(symbol)symbol.outerHTML=friendsMissionIcon;source.insertAdjacentElement('afterend',button);}
      if(button){button.style.display=requester?(prefix==='sidebar-subitem-'?'flex':'inline-flex'):'none';button.classList.toggle('active',window.cabinetMissionsSubFilter==='friends');if(prefix==='cabinet-subfilter-'){button.style.background=window.cabinetMissionsSubFilter==='friends'?'#2563eb':'rgba(0,0,0,0.04)';button.style.color=window.cabinetMissionsSubFilter==='friends'?'#ffffff':'var(--text)';}}
    }
    for(const prefix of ['drawer-subfilter-','cabinet-subfilter-','sidebar-subitem-']){
      let button=document.getElementById(prefix+'tours');const source=document.getElementById(prefix+'pending');
      if(!button&&source){button=source.cloneNode(true);button.id=prefix+'tours';button.innerHTML=button.innerHTML.replaceAll('pending','tours').replaceAll('მოლოდინში',t('ტურები','Tours')).replaceAll('Pending',t('ტურები','Tours')).replaceAll('schedule','explore');button.setAttribute('onclick',(source.getAttribute('onclick')||'').replaceAll('pending','tours'));button.classList.remove('active');source.insertAdjacentElement('afterend',button);}
      if(button){button.style.display=requester?(prefix==='sidebar-subitem-'?'flex':'inline-flex'):'none';button.classList.toggle('active',window.cabinetMissionsSubFilter==='tours');if(prefix==='cabinet-subfilter-'){button.style.background=window.cabinetMissionsSubFilter==='tours'?'#2563eb':'rgba(0,0,0,0.04)';button.style.color=window.cabinetMissionsSubFilter==='tours'?'#fff':'var(--text)';}}
    }
    for(const id of ['drawer-cnt-tours','cnt-subfilter-tours','sidebar-cnt-tours']){const badge=document.getElementById(id);if(badge&&counts.tours!==undefined)badge.textContent=counts.tours;}
    for(const id of ['drawer-cnt-friends','cnt-subfilter-friends','sidebar-cnt-friends']){const badge=document.getElementById(id);if(badge&&counts.friends!==undefined)badge.textContent=counts.friends;}
    document.querySelectorAll('.outing-profile-invites').forEach(section=>section.remove());
  }
  function planMission(plan,status,participant) {
    const d=plan.details||{};
    return {id:'plan_'+plan.id,requester_id:currentUser.id,status,place_id:plan.stops[0]?.place_id||0,place_title:esc(plan.title),meeting_point:esc(d.meeting_point||''),date_time:[plan.visit_date,d.start_time].filter(Boolean).join(' '),start_time:d.start_time||'',assistance_type:d.type||'social',communication_language:d.language||'ka',wheelchair_type:d.wheelchair||'none',adapted_vehicle:d.vehicle||'no',assistance_animal:d.animal||'no',sign_language:d.sign||'no',hours_calculated:(d.schedule_mode==='total'?d.guide_minutes:(plan.stops||[]).reduce((n,stop)=>n+Number(stop.minutes||30),0))/60,timestamp:Number(plan.guide?.timestamp)||(Date.parse((plan.created_at||'').replace(' ','T')+'+04:00')/1000)||0,outing_id:plan.id,outing_stops:plan.stops,outing_readonly:true,outing_participant:participant,outing_plan:plan,request_code:plan.tour_code||plan.guide?.request_code||''};
  }
  window.loadOutingMissionFeed=async function(params,key){
    const originalMissionFeed=window.loadIncrementalFeed,url='/get_requests.php';
    if(typeof currentUser==='undefined'||!currentUser?.id)return originalMissionFeed(url,params,key);
    const requester=currentUser.role==='requester';
    const identity=String(currentUser.id),friends=params.status==='friends',tours=params.status==='tours',special=friends||tours;
    const [feed,plans]=await Promise.all([special?Promise.resolve({rows:[],counts:{},has_more:false}):originalMissionFeed(url,params,key),loadMissionPlans()]);
    if(String(currentUser?.id)!==identity)throw Error(t('გთხოვთ ხელახლა გახსნათ პროფილი.','Please reopen your profile.'));
    const counts={...feed.counts,friends:0,tours:0},extra=[];
    for(const plan of plans.mine){if(requester&&plan.details?.tourism)extra.push(planMission(plan,'tours',false));else if(requester&&!plan.guide?.id)extra.push(planMission(plan,missionStatus(plan),false));}
    for(const plan of requester?plans.invitations:[]){if(!missionStatus(plan))continue;if(plan.my_status==='pending')extra.push(planMission(plan,'friends',true));else if(plan.my_status==='accepted')extra.push(planMission(plan,missionStatus(plan),true));}
    for(const row of extra)counts[row.status]=(counts[row.status]||0)+1;
    // The Friends view still needs all ordinary status counts.
    if(special){const normal=await originalMissionFeed(url,{feed:'mine',limit:1},key+':counts');for(const [status,count] of Object.entries(normal.counts||{}))counts[status]=(counts[status]||0)+count;}
    const byGuide=new Map(plans.mine.filter(p=>p.guide?.id).map(p=>[String(p.guide.id),p]));
    const rows=feed.rows.map(row=>byGuide.has(String(row.id))?{...row,outing_plan:byGuide.get(String(row.id))}:row);
    // Show the organizer's saved mission while invited friends are still responding.
    const waitingPlans=plans.mine.filter(plan=>plan.guide?.waiting_for_members&&missionStatus(plan)==='pending');
    counts.pending=Math.max(counts.pending||0,waitingPlans.length);
    if(!params.status||params.status==='pending')for(const plan of waitingPlans){
      if(!rows.some(row=>String(row.id)===String(plan.guide.id)||row.outing_id===plan.id))rows.push({...planMission(plan,'pending',false),id:plan.guide.id});
    }
    rows.push(...extra.filter(row=>!params.status||row.status===params.status));
    rows.sort((a,b)=>(b.timestamp||0)-(a.timestamp||0));const limit=Number(params.limit)||30;
    ensureOutingMissionTabs(counts);
    const result={...feed,rows:rows.slice(0,limit),counts,has_more:feed.has_more||rows.length>limit};
    const fingerprint=JSON.stringify([result.rows,result.counts,result.has_more],(name,value)=>['user_last_active','volunteer_last_active','last_active'].includes(name)?undefined:value);
    const fingerprintKey=identity+':'+key;result.changed=missionFeedFingerprints.get(fingerprintKey)!==fingerprint;missionFeedFingerprints.set(fingerprintKey,fingerprint);
    return result;
  };
  window.renderOutingMissionTags=function(req){
    const plan=req.outing_plan,stops=plan?.stops||req.outing_stops||[],members=(plan?.members||[]).filter(m=>['pending','accepted'].includes(m.status));
    const code=req.request_code||plan?.tour_code||plan?.guide?.request_code,missionId=plan?.guide?.id||req.id;
    let tags=code&&String(req.id).startsWith('plan_')?'<span class="mission-compact-code">'+esc(code)+'</span>':code?'<a href="/?mission='+encodeURIComponent(missionId)+'" data-mission-link="'+esc(missionId)+'" style="display:inline-flex;padding:4px 7px;border-radius:8px;background:rgba(2,132,199,.08);color:var(--primary);font-size:11px;text-decoration:none">'+esc(code)+'</a>':'';if(stops.length>1)tags+='<span><span class="material-symbols-rounded" aria-hidden="true">alt_route</span>'+stops.length+' '+t('ობიექტი','places')+'</span>';
    if(req.is_tour||plan?.details?.tourism||(req.outing_stops||[]).some(stop=>stop.tourism_id))tags='<span class="mission-tour-badge"><span class="material-symbols-rounded" aria-hidden="true">explore</span>'+t('ტური','Tour')+'</span>'+tags;
    if(members.length||req.outing_participant)tags+='<span>'+friendsMissionIcon+t('მეგობრებთან ერთად','With friends')+'</span>';
    if(plan?.details?.guide_scope==='none')tags+='<span><span class="material-symbols-rounded" aria-hidden="true">directions_walk</span>'+t('მეგზურის გარეშე','Without a companion')+'</span>';
    return tags?'<div class="mission-outing-tags">'+tags+'</div>':'';
  };
  window.renderOutingMissionActions=function(req){
    if(!req.outing_id)return '';const plan=req.outing_plan;let details='';
    if(plan?.guide?.waiting_for_members)details=t('მეგობრების პასუხის მოლოდინში','Awaiting friends’ responses');
    else if(req.status==='tours')details='';
    else if(req.status==='friends')details=t('შემოგთავაზა: ','Invited by: ')+(plan?.organizer_name||'');
    else if(req.outing_readonly)details=plan?.details?.guide_scope==='none'?t('მარშრუტი შენახულია — მეგზურის გარეშე','Route saved without a companion'):t('მეგზურის მოთხოვნას გასვლის ორგანიზატორი მართავს','The organizer manages the companion request');
    const members=(plan?.members||[]).map(m=>m.name+' — '+({pending:t('პასუხის მოლოდინში','Awaiting response'),accepted:t('დაადასტურა','Confirmed'),declined:t('უარი თქვა','Declined')}[m.status]||''));
    const guide=plan?.guide,canStartGroup=!req.outing_participant&&typeof currentUser!=='undefined'&&currentUser?.role==='requester'&&String(req.requester_id)===String(currentUser.id)&&guide?.status==='accepted'&&(plan.members||[]).length>0;
    const groupChat=guide?.id&&['accepted','completed'].includes(guide.status)&&(guide.group_chat_started||canStartGroup)?'<button type="button" class="drawer-action-btn chat" data-outing-group-chat="'+esc(guide.id)+'"'+(!guide.group_chat_started?' data-outing-group-start="1"':'')+'>'+(!guide.group_chat_started?t('ჯგუფური ჩატის დაწყება','Start group chat'):t('ჯგუფური ჩატი','Group chat'))+'</button>':'';
    const placeReview=req.status==='completed'&&typeof window.renderMissionPlaceReviewButton==='function'?window.renderMissionPlaceReviewButton(req,'drawer-action-btn review'):'';
    const deleteTour=req.status==='tours'&&!req.outing_participant&&typeof currentUser!=='undefined'&&String(req.requester_id)===String(currentUser?.id)?'<button type="button" class="drawer-action-btn decline" data-outing-delete="'+esc(req.outing_id)+'">'+t('ტურის წაშლა','Delete tour')+'</button>':'';
    const openButton=req.status==='tours'?'<button type="button" class="drawer-action-btn chat" data-outing-mission="'+esc(req.outing_id)+'">'+t('ტურის გახსნა','Open tour')+'</button>':'';
    const buttons=placeReview+openButton+deleteTour+groupChat+(req.status==='friends'?'<button type="button" class="drawer-action-btn accept" data-outing-mission="'+esc(req.outing_id)+'" data-outing-response="accepted">'+t('მივდივარ','Join')+'</button><button type="button" class="drawer-action-btn decline" data-outing-mission="'+esc(req.outing_id)+'" data-outing-response="declined">'+t('ვერ მივდივარ','Decline')+'</button>':'');
    return '<div class="mission-outing-info drawer-mission-details">'+(details?'<div class="drawer-mission-detail-row"><span class="drawer-detail-text">'+esc(details)+'</span></div>':'')+(members.length?'<div class="drawer-mission-detail-row"><span class="drawer-detail-text">'+esc(members.join(' · '))+'</span></div>':'')+'<div class="drawer-mission-actions-row'+(req.status==='tours'?' mission-tour-actions':'')+'">'+buttons+'</div></div>';
  };
  window.refreshOutingProfileInvites=async function(force=true){
    const modal=document.querySelector('#mobile-missions-modal.active')||document.querySelector('#cabinet-modal.active'),drawer=document.querySelector('#drawer-view-cabinet.active,#drawer-view-my-missions.active');if(!modal&&!drawer)return;
    if(!force){
      if(typeof currentUser==='undefined'||!currentUser?.id)return;
      const chosen=window.cabinetMissionsSubFilter||'pending',scope=String(currentUser.id)+':'+chosen,status={active:'accepted',offered:'offered',pending:'pending',friends:'friends',tours:'tours',completed:'completed'}[chosen]||'pending';
      const feed=await window.loadOutingMissionFeed({feed:'mine',status,limit:(modal?window.cabinetFeedLimit:window.drawerMissionFeedLimit)||30},(modal?'cabinet:':'drawer-missions:')+scope);
      if(!feed.changed)return;
    }else missionSnapshot=null;
    const scrolls=!force?[...(modal||drawer).querySelectorAll('*')].filter(el=>el.scrollHeight>el.clientHeight&&el.clientHeight>0).map(el=>({el,top:el.scrollTop,left:el.scrollLeft})):[];
    const chosen=window.cabinetMissionsSubFilter;
    ensureOutingMissionTabs();
    if(modal)await window.renderCabinet?.(false,!force);else await window.loadDrawerMissions?.(undefined,false,!force);
    if(!force&&chosen===window.cabinetMissionsSubFilter)for(const item of scrolls){if(item.el.isConnected){item.el.scrollTop=item.top;item.el.scrollLeft=item.left;}}
  };
  for(const name of ['populateDrawerCabinet','renderCabinet']){const original=window[name];if(typeof original==='function')window[name]=function(...args){ensureOutingMissionTabs();return original.apply(this,args);};}
  const deletingCabinetTours=new Set();
  async function deleteCabinetTour(id,button){
    if(deletingCabinetTours.has(id))return;
    deletingCabinetTours.add(id);button.disabled=true;
    const identity=typeof currentUser!=='undefined'?String(currentUser?.id||''):'';
    try{
      const snapshot=await loadMissionPlans(true);
      if(!identity||String(currentUser?.id||'')!==identity||!snapshot.mine.some(plan=>plan.id===id&&plan.details?.tourism))throw Error(t('ამ ტურის წაშლა არ შეგიძლია.','You cannot delete this tour.'));
      const response=await fetch('/outing-api.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'delete',id,csrf:snapshot.csrf})}),data=await response.json();
      if(!response.ok||!data.ok)throw Error(data.error||t('ტური ვერ წაიშალა. სცადე ხელახლა.','Could not delete the tour. Try again.'));
      missionSnapshot=null;missionFeedFingerprints.clear();window.cabinetMissionsSubFilter='tours';
      window.dispatchEvent(new CustomEvent('outing-plan-deleted',{detail:{id}}));
      await window.refreshOutingProfileInvites();showToast(t('ტური წაშლილია.','Tour deleted.'),'success');
    }catch(error){showToast(error.message,'error');}
    finally{deletingCabinetTours.delete(id);button.disabled=false;}
  }
  document.addEventListener('click',async event=>{
    const deleteTour=event.target.closest('[data-outing-delete]');
    if(deleteTour){
      event.preventDefault();if(deleteTour.disabled)return;
      const id=deleteTour.dataset.outingDelete;if(!/^[a-f0-9]{32}$/.test(id))return;
      const message=t('წავშალოთ ეს ტური? მისი გაზიარებული ბმულიც გაუქმდება.','Delete this tour? Its shared link will also stop working.');
      if(typeof showCustomConfirm==='function')showCustomConfirm(message,t('წაშლა','Delete'),()=>deleteCabinetTour(id,deleteTour));
      else if(confirm(message))await deleteCabinetTour(id,deleteTour);
      return;
    }
    const groupButton=event.target.closest('[data-outing-group-chat]');if(groupButton){
      event.preventDefault();if(groupButton.disabled)return;
      if(groupButton.dataset.outingGroupStart){
        groupButton.disabled=true;
        try{const response=await fetch('/chat.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'start_group',request_id:groupButton.dataset.outingGroupChat})}),data=await response.json();if(!response.ok||!data.success)throw Error(data.error||t('ჩატი ვერ გაიხსნა.','Could not open the chat'));missionSnapshot=null;delete groupButton.dataset.outingGroupStart;groupButton.textContent=t('ჯგუფური ჩატი','Group chat');window.openChatModal(data.group_chat_id);}
        catch(error){showToast(error.message,'error');}finally{groupButton.disabled=false;}
      }else window.openChatModal('group:'+groupButton.dataset.outingGroupChat);
      return;
    }
    const button=event.target.closest('[data-outing-mission]');if(!button||button.disabled)return;
    const id=button.dataset.outingMission,response=button.dataset.outingResponse;
    if(!response){if(innerWidth<=768)window.closeCabinetModal?.();window.openOutingPlanById(id);return;}
    const card=button.closest('.drawer-mission-card,.cabinet-mission-card');card?.querySelectorAll('button').forEach(b=>b.disabled=true);
    try{const snapshot=await loadMissionPlans();const result=await fetch('/outing-api.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'respond',id,status:response,csrf:snapshot.csrf})});const data=await result.json();if(!result.ok||!data.ok)throw Error(data.error||t('სცადე ხელახლა.','Please try again.'));
      const updated=await loadMissionPlans(true),plan=updated.invitations.find(p=>p.id===id);
      window.cabinetMissionsSubFilter=response==='accepted'?({accepted:'active',offered:'offered',completed:'completed',pending:'pending'}[missionStatus(plan||{})]):'friends';
      await window.refreshOutingProfileInvites();showToast(response==='accepted'?t('მოწვევა დადასტურებულია — მისია შესაბამის სტატუსში გადავიდა.','Invitation confirmed — the mission moved to its status.'):t('მოწვევაზე უარი დაფიქსირდა.','Invitation declined.'),'success');
    }catch(error){showToast(error.message,'error');}finally{card?.querySelectorAll('button').forEach(b=>b.disabled=false);}
  });
  async function notifyOutingFriendResponses(){
    if(typeof currentUser==='undefined'||currentUser?.role!=='requester')return;
    const identity=String(currentUser.id),key='outing_member_responses_'+identity;
    const plans=await loadMissionPlans();if(String(currentUser?.id)!==identity)return;
    let previous=null;try{previous=JSON.parse(localStorage.getItem(key)||'null');}catch(error){}
    const next={};
    for(const plan of plans.mine)for(const member of plan.members||[]){
      const memberKey=plan.id+':'+member.id;next[memberKey]=member.status;
      if(member.status==='accepted'&&previous?.[memberKey]==='pending'&&typeof showLiveNotificationToast==='function')showLiveNotificationToast(
        t('მეგობარმა მოწვევა დაადასტურა','Your friend confirmed the invitation'),
        (member.name||t('მეგობარი','Your friend'))+t(' შემოგიერთდება: ',' will join you: ')+plan.title,
        t('მისიის ნახვა','View mission'),()=>{window.cabinetMissionsSubFilter={accepted:'active',offered:'offered',completed:'completed'}[missionStatus(plan)]||'pending';if(innerWidth<=768)window.openMobileMissions?.(true);else window.switchDrawerView(innerWidth>768?'my-missions':'cabinet');}
      );
    }
    try{localStorage.setItem(key,JSON.stringify(next));}catch(error){}
  }
  window.refreshOutingInvites=async function(){if(document.hidden)return;try{const data=await (await fetch('/outing-api.php?inbox=1')).json();await notifyOutingFriendResponses();await window.refreshOutingProfileInvites?.(false);document.querySelectorAll('[data-open-outings]').forEach(button=>{let badge=button.querySelector('.outing-invite-badge');if(!badge){badge=document.createElement('span');badge.className='outing-invite-badge';button.append(badge);}badge.textContent=data.count>9?'9+':data.count;badge.hidden=!data.count;button.setAttribute('aria-label',t('ჩემი გეგმები','My plans')+(data.count?' · '+data.count+' '+t('მოწვევა','invitations'):''));});}catch(e){}};
  window.addEventListener('load',()=>window.refreshOutingInvites());setInterval(()=>window.refreshOutingInvites(),10000);
  document.querySelectorAll('[data-outing-app]').forEach(init);

  // Extend the existing companion wizard instead of offering a second request form.
  const trip = {stops:[],people:[],assistance:{},savedId:'',savedBody:'',tourTitle:'',parentTourId:'',ownerId:'',busy:false,contactSequence:0,catalog:[],covers:{},catalogPromise:null,mapShown:false,mapPicking:false,mapControls:null};
  const field=id=>document.getElementById('drawer-req-'+id),value=id=>field(id)?.value||'';
  const tripDraftKey=id=>'imv_companion_draft_v1:'+id;
  let restoringTripDraft=false;
  function saveTripDraft(){
    if(restoringTripDraft||!trip.ownerId||trip.busy)return;
    const form=document.getElementById('drawer-companion-form');if(!form||form.hidden)return;
    const fields={};form.querySelectorAll('[id^="drawer-req-"]').forEach(input=>{if(['INPUT','SELECT','TEXTAREA'].includes(input.tagName)&&input.type!=='hidden'&&input.type!=='radio'&&input.type!=='checkbox')fields[input.id]=input.value;});
    const checked=[...form.querySelectorAll('input[type="checkbox"]:checked')].map(input=>({name:input.name,value:input.value}));
    const step=Number(form.querySelector('.drawer-req-step.active')?.dataset.drawerStep)||1;
    try{localStorage.setItem(tripDraftKey(trip.ownerId),JSON.stringify({version:1,updated:Date.now(),stops:trip.stops,people:trip.people,assistance:trip.assistance,company:value('company'),fields,checked,step,savedId:trip.savedId,savedBody:trip.savedBody,tourism:trip.tourism||null,tourTitle:trip.tourTitle,parentTourId:trip.parentTourId}));}catch{}
  }
  function restoreTripDraft(id){
    let draft;try{draft=JSON.parse(localStorage.getItem(tripDraftKey(id))||'null');}catch{return null;}
    if(!draft||draft.version!==1||Date.now()-Number(draft.updated)>7*86400000)return null;
    restoringTripDraft=true;try{
      trip.stops=Array.isArray(draft.stops)?draft.stops.filter(x=>Number.isInteger(Number(x.place_id))&&Number(x.place_id)>0).slice(0,100):[];
      trip.people=Array.isArray(draft.people)?draft.people.filter(x=>x&&x.id).slice(0,20):[];trip.assistance=draft.assistance&&typeof draft.assistance==='object'?draft.assistance:{};
      trip.savedId=/^[a-f0-9]{32}$/.test(draft.savedId||'')?draft.savedId:'';trip.savedBody=typeof draft.savedBody==='string'?draft.savedBody:'';trip.tourism=draft.tourism||null;trip.tourTitle=draft.tourTitle||'';trip.parentTourId=draft.parentTourId||'';
      field('company').value=draft.company==='friends'?'friends':'alone';
      for(const [id,val] of Object.entries(draft.fields||{})){const input=document.getElementById(id);if(input&&typeof val==='string'&&['INPUT','SELECT','TEXTAREA'].includes(input.tagName))input.value=val;}
      document.querySelectorAll('#drawer-companion-form input[type="checkbox"]').forEach(input=>{input.checked=Array.isArray(draft.checked)&&draft.checked.some(item=>item.name===input.name&&item.value===input.value);});
      window.updateDrawerCompanionDuration?.();renderTripExtras();window.showDrawerCompanionStep(Math.max(1,Math.min(7,Number(draft.step)||1)));
      return draft;
    }finally{restoringTripDraft=false;}
  }
  const stopTitle=p=>en?(p?.titleEN||p?.titleGE||p?.name||p?.title||''):(p?.titleGE||p?.name||p?.titleEN||p?.title||'');
  const tripPlace=id=>{const place=trip.catalog.find(p=>Number(p.id)===Number(id))||(typeof allPlaces!=='undefined'&&Array.isArray(allPlaces)?allPlaces.find(p=>Number(p.id)===Number(id)):null);return place&&place.category!=='parking'&&place.companionEnabled!==false?place:null;};
  const tripStops=()=>trip.stops;
  const assistanceLabels={wheelchair:t('ეტლით გადაადგილების თანხლება','Wheelchair escort'),sight:t('მხედველობის ასისტენცია და ნავიგაცია','Visual navigation'),physical:t('ფიზიკური დახმარება და საფეხურები','Physical support'),social:t('კომუნიკაცია და სოციალიზაცია','Communication and social support')};
  const tripRequest=async(query='',body)=>{
    const response=await fetch('/outing-api.php'+(query?'?'+query:''),body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
    const data=await response.json();if(!response.ok||!data.ok)throw Error(data.error||t('სცადე ხელახლა.','Please try again.'));return data;
  };
  function tripFeedback(message,step){const box=document.getElementById('drawer-trip-feedback');if(box){box.textContent=message||'';box.hidden=!message;}if(message){showToast(message,'error');if(step)window.showDrawerCompanionStep(step);}}
  const tripPhoto=p=>{let src=trip.covers[p?.id]||p?.venuePhotoUrl||'';if(typeof src!=='string')return '';if(/^(uploads\/place-photos\/|images\/)/.test(src))src='/'+src;return /^(https?:\/\/|\/(?!\/))/.test(src)?src:'';};
  const tripPhotoHtml=p=>tripPhoto(p)?'<img src="'+esc(tripPhoto(p))+'" alt="" loading="lazy">':'<span class="drawer-trip-photo-fallback">'+icon('pin')+'</span>';
  function handleTripPhotos(root){root?.querySelectorAll('img').forEach(img=>img.onerror=()=>{const fallback=document.createElement('span');fallback.className='drawer-trip-photo-fallback';fallback.innerHTML=icon('pin');img.replaceWith(fallback);});}
  async function loadTripCatalog(){
    if(!trip.catalogPromise)trip.catalogPromise=Promise.all([tripRequest('catalog=1'),fetch('/api/v1/place-photos/?covers=1').then(r=>r.json()).catch(()=>({covers:{}}))]).then(([data,photos])=>{trip.catalog=(data.places||[]).filter(p=>p.category!=='parking'&&p.companionEnabled!==false);trip.covers=photos.covers||{};return trip.catalog;}).catch(error=>{trip.catalogPromise=null;throw error;});
    return trip.catalogPromise;
  }
  function syncTripMap(fit=false){if(!trip.stops.length){if(trip.mapShown)clearMap();trip.mapShown=false;return;}showMap(trip.stops.map(s=>tripPlace(s.place_id)).filter(Boolean),fit);trip.mapShown=true;}
  function renderTripExtras(){
    const root=document.getElementById('drawer-trip-stops');
    if(root){root.innerHTML=trip.stops.length?trip.stops.map((stop,index)=>{const place=tripPlace(stop.place_id);return '<article class="drawer-trip-place-card" draggable="true" data-trip-stop="'+index+'"><div class="drawer-trip-place-photo">'+tripPhotoHtml(place)+'<b>'+ (index+1)+'</b></div><div><strong>'+esc(stopTitle(place))+'</strong><small>'+esc(en?(place?.addressEN||place?.addressGE||place?.city||''):(place?.addressGE||place?.addressEN||place?.city||''))+'</small></div><span class="drawer-trip-drag-handle" title="'+t('გადაათრიე თანმიმდევრობის შესაცვლელად','Drag to reorder')+'" aria-hidden="true">⠿</span><button type="button" class="drawer-trip-remove" data-trip-remove="'+index+'" aria-label="'+t('ობიექტის ამოღება','Remove place')+'">'+icon('close')+'</button></article>';}).join(''):'<div class="drawer-trip-empty">'+icon('pin')+'<span>'+t('აირჩიე ერთი ან რამდენიმე ობიექტი','Choose one or more places')+'</span></div>';handleTripPhotos(root);}
    const first=tripPlace(trip.stops[0]?.place_id);if(field('place-id'))field('place-id').value=trip.stops[0]?.place_id||'';
    const name=document.getElementById('drawer-companion-place-name');if(name)name.textContent=stopTitle(first);
    const people=document.getElementById('drawer-trip-people');if(people)people.innerHTML=trip.people.map((person,index)=>'<div class="drawer-trip-person selected"><div><strong>'+esc(person.name)+'</strong><small>'+t('მოწვეულია','Invited')+'</small></div><button type="button" class="drawer-trip-remove" data-trip-person-remove="'+index+'" aria-label="'+t('მოწვევის ამოღება','Remove invitation')+'">'+icon('close')+'</button></div>').join('');
    const friends=document.getElementById('drawer-trip-friends');if(friends)friends.hidden=value('company')!=='friends';
    document.querySelectorAll('[name="drawer-trip-company"]').forEach(radio=>radio.checked=radio.value===value('company'));
    const local=value('guide-scope')==='stop',help=document.getElementById('drawer-trip-assistance');
    if(help){help.hidden=!local;help.innerHTML=trip.stops.map(stop=>'<fieldset class="drawer-trip-stop-help"><legend>'+esc(stopTitle(tripPlace(stop.place_id)))+'</legend><div class="drawer-assistance-cards">'+Object.entries(assistanceLabels).map(([type,label])=>'<label><input type="radio" name="trip-assistance-'+stop.place_id+'" data-trip-assistance="'+stop.place_id+'" value="'+type+'" '+(trip.assistance[stop.place_id]===type?'checked':'')+'><span><span class="material-symbols-rounded" aria-hidden="true">'+({wheelchair:'accessible',sight:'visibility',physical:'directions_walk',social:'forum'}[type])+'</span>'+esc(label)+'</span></label>').join('')+'<label><input type="radio" name="trip-assistance-'+stop.place_id+'" data-trip-assistance="'+stop.place_id+'" value="" '+(!trip.assistance[stop.place_id]?'checked':'')+'><span>'+t('ამ ადგილზე დახმარება არ მჭირდება','No help at this place')+'</span></label></div></fieldset>').join('');}
    document.querySelectorAll('[name^="compact-need-"]:not([name="compact-need-language"])').forEach(radio=>radio.checked=radio.value===value(radio.name.slice(13)));
    document.querySelectorAll('[name="drawer-guide-scope-choice"]').forEach(radio=>radio.checked=radio.value===value('guide-scope'));
    document.querySelectorAll('[name="drawer-assistance-choice"]').forEach(radio=>radio.checked=radio.value===value('type'));
    const type=field('type')?.closest('.drawer-form-group');if(type)type.hidden=local;
    saveTripDraft();
  }
  function addTripPlace(id){id=Number(id);if(trip.stops.some(s=>s.place_id===id))return;if(trip.stops.length>=12&&!trip.tourism){tripFeedback(t('მაქსიმუმ 12 ობიექტის არჩევა შეგიძლია.','Choose up to 12 places.'),1);return;}if(!tripPlace(id))return;trip.stops.push({place_id:id,minutes:30,time:'',note:''});trip.savedBody='';renderTripExtras();syncTripMap(!trip.mapPicking);updateTripMapControls();}
  async function pickTripStop(){
    try{await loadTripCatalog();if(document.querySelector('#drawer-companion-form .drawer-trip-place-picker'))return;const dialog=document.createElement('section');dialog.className='drawer-trip-place-picker';dialog.setAttribute('aria-label',t('ობიექტების არჩევა','Choose places'));dialog.innerHTML='<div class="drawer-trip-picker-heading"><h3>'+t('აირჩიე ობიექტები','Choose places')+'</h3><button type="button" class="drawer-trip-remove" data-trip-close aria-label="'+t('დახურვა','Close')+'">'+icon('close')+'</button></div><input type="search" class="drawer-form-input" aria-label="'+t('ობიექტის ძებნა','Search places')+'" placeholder="'+t('ობიექტის სახელი ან მისამართი','Place name or address')+'"><div class="drawer-trip-place-grid"></div><p class="drawer-trip-picker-count" role="status"></p><button type="button" class="drawer-btn-primary full-width" data-trip-close>'+t('არჩეული ობიექტების ნახვა','View selected places')+'</button>';const host=document.querySelector('#drawer-companion-form [data-drawer-step="1"]'),selected=document.getElementById('drawer-trip-stops'),actions=host.querySelector('.drawer-trip-place-actions'),wizardActions=document.querySelector('#drawer-companion-form .drawer-req-actions');host.append(dialog);selected.hidden=true;actions.hidden=true;wizardActions.hidden=true;const closePicker=()=>{dialog.remove();selected.hidden=false;actions.hidden=false;wizardActions.hidden=false;document.getElementById('drawer-trip-add-stop')?.focus();};let limit=48;
      const render=()=>{const query=dialog.querySelector('input').value.trim().toLocaleLowerCase(),places=trip.catalog.filter(p=>!p.main_place_id&&(!query||[p.titleGE,p.titleEN,p.addressGE,p.addressEN,p.city].join(' ').toLocaleLowerCase().includes(query)));dialog.querySelector('.drawer-trip-place-grid').innerHTML=places.slice(0,limit).map(place=>{const index=trip.stops.findIndex(s=>s.place_id===Number(place.id));return '<button type="button" class="drawer-trip-pick-card '+(index>=0?'selected':'')+'" data-trip-pick="'+Number(place.id)+'" aria-pressed="'+(index>=0)+'"><div class="drawer-trip-pick-photo">'+tripPhotoHtml(place)+(index>=0?'<b>'+ (index+1)+'</b>':'')+'</div><strong>'+esc(stopTitle(place))+'</strong><small>'+esc(en?(place.addressEN||place.addressGE||place.city||''):(place.addressGE||place.addressEN||place.city||''))+'</small></button>';}).join('')||( '<p>'+t('ობიექტი ვერ მოიძებნა.','No places found.')+'</p>');if(places.length>limit)dialog.querySelector('.drawer-trip-place-grid').insertAdjacentHTML('beforeend','<button type="button" class="drawer-btn-secondary" data-trip-more>'+t('მეტის ჩვენება','Show more')+'</button>');dialog.querySelector('.drawer-trip-picker-count').textContent=trip.stops.length+(trip.tourism?' ':'/12 ')+t('ობიექტი არჩეულია','places selected');handleTripPhotos(dialog);};
      dialog.querySelector('input').oninput=()=>{limit=48;render();};dialog.onclick=event=>{if(event.target.closest('[data-trip-close]'))closePicker();if(event.target.closest('[data-trip-more]')){limit+=48;render();}const button=event.target.closest('[data-trip-pick]');if(button){const index=trip.stops.findIndex(s=>s.place_id===Number(button.dataset.tripPick));if(index>=0){delete trip.assistance[trip.stops[index].place_id];trip.stops.splice(index,1);trip.savedBody='';renderTripExtras();syncTripMap(true);}else addTripPlace(button.dataset.tripPick);render();}};render();dialog.querySelector('input').focus();
    }catch(error){tripFeedback(error.message,1);}
  }
  async function searchTripFriends(){
    const sequence=++trip.contactSequence,box=document.getElementById('drawer-trip-friend-results');if(!box)return;box.textContent=t('იტვირთება…','Loading…');
    try{const data=await tripRequest('contacts=1&q='+encodeURIComponent(value('friend-search')));if(sequence!==trip.contactSequence||value('company')!=='friends')return;box.replaceChildren();
      (data.people||[]).filter(p=>!trip.people.some(person=>person.id===p.id)).forEach(person=>{const button=document.createElement('button');button.type='button';button.className='drawer-trip-person';button.innerHTML='<div><strong>'+esc(person.name)+'</strong><small class="drawer-trip-friend-badge '+(person.is_friend?'is-friend':'')+'">'+(person.is_friend?t('ჩემი მეგობარი','My friend'):t('საიტის წევრი','Site member'))+'</small></div>'+icon('plus');button.onclick=()=>{if(trip.people.length>=20){tripFeedback(t('მაქსიმუმ 20 შშმ წევრის მოწვევა შეგიძლია.','Invite up to 20 members with disabilities.'),2);return;}trip.people.push(person);trip.savedBody='';renderTripExtras();searchTripFriends();};box.append(button);});
      if(!box.childElementCount)box.textContent=(data.people||[]).length?t('ნაპოვნი წევრები უკვე მოწვეულია.','The matching members are already invited.'):value('friend-search').trim().length>=2?t('შესაბამისი შშმ წევრი ვერ მოიძებნა.','No matching member with a disability found.'):t('მოძებნე შშმ წევრი სახელით — მინიმუმ ორი ასო.','Search members with disabilities by name using at least two letters.');
    }catch(error){if(sequence===trip.contactSequence)box.textContent=error.message;}
  }
  function showTripSuccess(stops,people){
    window.dispatchEvent(new Event('imv:companion-submitted'));
    const form=document.getElementById('drawer-companion-form');let screen=document.getElementById('drawer-trip-success');
    if(!screen){screen=document.createElement('section');screen.id='drawer-trip-success';screen.className='drawer-trip-success';form.after(screen);}
    screen.hidden=false;form.hidden=true;
    screen.innerHTML='<div class="drawer-trip-success-icon">'+icon('check')+'</div><h3>'+t('მოთხოვნა წარმატებით გაიგზავნა','Request sent successfully')+'</h3><p>'+t('მეგზურის მოთხოვნა შენახულია შენს მისიებში.','Your companion request is saved in your missions.')+'</p><div class="drawer-trip-success-route"><strong>'+esc(stops.map(stop=>stopTitle(tripPlace(stop.place_id))).join(' → '))+'</strong></div>'+(people.length?'<div class="drawer-trip-success-notice">'+friendsMissionIcon+'<div><strong>'+t('მეგობრებს გაეგზავნათ მოწვევა','Your friends have been invited')+'</strong><p>'+esc(people.map(person=>person.name).join(', '))+'</p><p>'+t('მოწვევას პროფილის „მეგობრები“ ჩანართში ნახავენ.','They can find the invitation in the Friends tab of their profile.')+'</p></div></div><div class="drawer-trip-success-notice waiting">'+icon('clock')+'<div><strong>'+t('ველოდებით მეგობრების დადასტურებას','Awaiting friends’ confirmation')+'</strong><p>'+t('მისია რუკაზე არ გამოჩნდება და მოხალისე ვერ აიღებს, სანამ ყველა მოწვეული მეგობარი მოწვევას არ უპასუხებს. დადასტურებული მეგობრები მისიას შეუერთდებიან; შემდეგ მისია რუკაზე გამოჩნდება და მოხალისეები შეძლებენ მის აღებას.','The mission stays off the map and volunteers cannot take it until every invited friend responds. Friends who confirm will join the mission; it will then appear on the map for volunteers.')+'</p></div></div>':'<div class="drawer-trip-success-notice">'+icon('pin')+'<div><strong>'+t('მისია რუკაზე გამოჩნდება','The mission will appear on the map')+'</strong><p>'+t('მოხალისეები შეძლებენ შენი მოთხოვნის ნახვას და თანხლების შეთავაზებას.','Volunteers can view your request and offer assistance.')+'</p></div></div>')+'<button type="button" class="drawer-btn-primary full-width">'+t('ჩემი მისიების ნახვა','View my missions')+'</button>';
    screen.querySelector('button').onclick=async()=>{
      const button=screen.querySelector('button');button.disabled=true;
      try{
        window.dispatchEvent(new Event('tourism-clear-return-context'));
        window.cabinetMissionsSubFilter='pending';window.cabinetMainTab='missions';
        if(innerWidth<=768){
          if(!await window.openMobileMissions?.(true))throw Error('Missions unavailable');
        }else{
          window.switchDrawerView(innerWidth>768?'my-missions':'cabinet',{source:'companion-success'});
          window.switchCabinetDrawerTab?.('missions');
        }
      }catch(error){if(typeof showToast==='function')showToast(t('მისიები ვერ გაიხსნა. სცადე თავიდან.','Could not open missions. Please retry.'),'error');}
      finally{button.disabled=false;}
    };
    const companionView=document.getElementById('drawer-view-companion');
    companionView?.scrollTo({top:0});companionView?.querySelector('.drawer-view-scroll')?.scrollTo({top:0});
    screen.setAttribute('tabindex','-1');screen.focus({preventScroll:true});
  }
  function mountCompactNeeds(form){
    if(!form)return;
    for(const name of ['language','wheelchair','vehicle','animal','sign','contact','urgency']){
      const select=field(name);if(!select||select.dataset.compactNeeds)continue;
      const label=select.closest('label');if(!label)continue;
      const container=document.createElement('div');container.className='drawer-compact-need'+(label.classList.contains('wide')?' wide':'');
      while(label.firstChild)container.append(label.firstChild);label.replaceWith(container);
      const original=select.closest('.a11y-need-select, .drawer-contact-select-icon')||select;original.hidden=true;
      const choices=document.createElement('div');choices.className='drawer-compact-need-choices';choices.setAttribute('role',name==='language'?'group':'radiogroup');choices.setAttribute('aria-label',name==='language'?t('კომუნიკაციის ენა','Communication language'):name==='wheelchair'?t('ეტლის ტიპი','Wheelchair type'):name==='vehicle'?t('ავტომობილი','Vehicle'):name==='animal'?t('დამხმარე ცხოველი','Assistance animal'):name==='contact'?t('დაკავშირება','Contact method'):name==='urgency'?t('პრიორიტეტი','Priority'):t('ჟესტური ენა','Sign language'));
      for(const option of select.options){const choice=document.createElement('label'),radio=document.createElement('input'),text=document.createElement('span');radio.type=name==='language'?'checkbox':'radio';radio.name='compact-need-'+name;radio.value=option.value;radio.checked=select.value===option.value;radio.addEventListener('change',()=>{const checked=name==='language'?choices.querySelector('input:checked'):radio;select.value=checked?.value||'';});text.textContent=option.textContent;choice.append(radio,text);choices.append(choice);}
      container.append(choices);select.dataset.compactNeeds='1';
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>mountCompactNeeds(document.getElementById('drawer-companion-form')),{once:true});else mountCompactNeeds(document.getElementById('drawer-companion-form'));
  function initializeTripForm(){
    const form=document.getElementById('drawer-companion-form');if(!form||form.dataset.tripReady)return;form.dataset.tripReady='1';form.noValidate=true;
    const legacy=document.createElement('div');legacy.className='drawer-trip-legacy';legacy.hidden=true;form.before(legacy);['drawer-companion-selected-card','drawer-companion-picker-card'].forEach(id=>{const card=document.getElementById(id);if(card)legacy.append(card);});
    document.getElementById('drawer-trip-add-stop').onclick=pickTripStop;let timer;
    const hint=document.createElement('p');hint.id='drawer-trip-map-hint';hint.className='drawer-trip-map-hint';hint.hidden=true;hint.setAttribute('role','status');hint.textContent=t('აირჩიეთ რუკაზე პინი','Select a pin on the map');form.querySelector('.drawer-trip-place-actions')?.after(hint);
    const stopsRoot=document.getElementById('drawer-trip-stops');let draggedStop=null;
    const clearDrag=()=>{draggedStop=null;stopsRoot.querySelectorAll('.trip-dragging,.trip-drop-target').forEach(card=>card.classList.remove('trip-dragging','trip-drop-target'));};
    stopsRoot.addEventListener('dragstart',event=>{const card=event.target.closest('[data-trip-stop]');if(!card||event.target.closest('button')){event.preventDefault();return;}draggedStop=Number(card.dataset.tripStop);event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',String(draggedStop));card.classList.add('trip-dragging');});
    stopsRoot.addEventListener('dragover',event=>{const card=event.target.closest('[data-trip-stop]');if(draggedStop===null||!card)return;event.preventDefault();event.dataTransfer.dropEffect='move';stopsRoot.querySelectorAll('.trip-drop-target').forEach(row=>row.classList.remove('trip-drop-target'));if(Number(card.dataset.tripStop)!==draggedStop)card.classList.add('trip-drop-target');});
    stopsRoot.addEventListener('drop',event=>{const card=event.target.closest('[data-trip-stop]');if(draggedStop===null||!card)return;event.preventDefault();const from=draggedStop,to=Number(card.dataset.tripStop);clearDrag();if(from===to||!trip.stops[from]||!trip.stops[to])return;trip.stops.splice(to,0,trip.stops.splice(from,1)[0]);trip.savedBody='';renderTripExtras();syncTripMap(false);updateTripMapControls();});
    stopsRoot.addEventListener('dragend',clearDrag);
    field('friend-search').oninput=()=>{++trip.contactSequence;clearTimeout(timer);timer=setTimeout(searchTripFriends,250);};
    form.addEventListener('input',()=>{trip.savedBody='';tripFeedback('');setTimeout(saveTripDraft,0);});
    mountCompactNeeds(form);
    form.addEventListener('change',event=>{if(event.target.name==='drawer-trip-company'){field('company').value=event.target.value;if(value('company')==='alone')trip.people=[];++trip.contactSequence;if(value('company')==='friends')searchTripFriends();}if(event.target.name?.startsWith('compact-need-')){const select=field(event.target.name.slice(13));if(select){const checked=event.target.name==='compact-need-language'?form.querySelector('[name="compact-need-language"]:checked'):event.target;select.value=checked?.value||'';}}if(event.target.name==='drawer-guide-scope-choice')field('guide-scope').value=event.target.value;if(event.target.name==='drawer-assistance-choice')field('type').value=event.target.value;if(event.target.dataset.tripAssistance)trip.assistance[event.target.dataset.tripAssistance]=event.target.value;trip.savedBody='';renderTripExtras();});
    form.addEventListener('click',event=>{const remove=event.target.closest('[data-trip-remove]'),person=event.target.closest('[data-trip-person-remove]');if(remove){const index=Number(remove.dataset.tripRemove);delete trip.assistance[trip.stops[index].place_id];trip.stops.splice(index,1);syncTripMap(true);updateTripMapControls();}if(person){trip.people.splice(Number(person.dataset.tripPersonRemove),1);searchTripFriends();}if(remove||person){trip.savedBody='';renderTripExtras();}});
    const view=document.getElementById('drawer-view-companion');new MutationObserver(()=>{if(!view.classList.contains('active')){if(trip.mapPicking)finishTripMapSelection(false);if(trip.mapShown){clearMap();trip.mapShown=false;}}}).observe(view,{attributes:true,attributeFilter:['class']});
  }
  const originalPrepareCompanion=window.prepareCompanionDrawer;
  window.prepareVoiceCompanionDraft=async function(draft){
    if(typeof currentUser==='undefined'||!currentUser?.id||currentUser.role!=='requester')throw Error(t('გაიარეთ ავტორიზაცია როგორც შშმ პირმა.','Sign in as a requester.'));
    if(!draft||typeof draft!=='object'||Array.isArray(draft))throw Error(t('მონახაზი ვერ ამოვიცანით.','Invalid draft.'));
    const identity=String(currentUser.id);await loadTripCatalog();
    if(String(currentUser?.id)!==identity)throw Error(t('ხელახლა გახსენით ფორმა.','Reopen the form.'));
    trip.tourism=draft.source==='tourism'?(draft.tourism||null):null;
    trip.tourTitle=draft.source==='tourism'?String(draft.tour_title||'').trim().slice(0,140):'';
    trip.parentTourId=draft.source==='tourism'&&/^[a-f0-9]{32}$/.test(String(draft.parent_tour_id||''))?draft.parent_tour_id:'';
    if(trip.tourism&&trip.parentTourId)trip.tourism.parentTourId=trip.parentTourId;
    if(draft.source==='tourism'){trip.stops=[];trip.people=[];trip.assistance={};trip.savedId='';trip.savedBody='';}
    window.switchDrawerView('companion',{source:draft.source||'voice'});window.togglePlacesDrawer(true);if(innerWidth<=768){window.toggleMobileView?.(true);window.togglePlacesDrawer(true);document.getElementById('drawer-view-companion')?.classList.add('mobile-dock-window-open','active');window.syncMobileDockPill?.();}
    const ids=Array.isArray(draft.place_ids)?(draft.source==='tourism'?draft.place_ids:draft.place_ids.slice(0,12)):[];
    ids.forEach(id=>{if(Number.isInteger(Number(id))&&tripPlace(Number(id)))addTripPlace(Number(id));});
    if(draft.source==='tourism'){
      trip.savedId=/^[a-f0-9]{32}$/.test(String(draft.saved_plan_id||''))?draft.saved_plan_id:'';
      trip.stops.forEach(stop=>{const minutes=Number(draft.stop_minutes?.[stop.place_id]);if([10,20,30,40,50,60,90,120].includes(minutes))stop.minutes=minutes;});
      const selected=Number(draft.guide_stop_id);
      if(draft.guide_scope==='stop'&&trip.stops.some(stop=>stop.place_id===selected)&&['wheelchair','sight','physical','social'].includes(draft.assistance_type))trip.assistance[selected]=draft.assistance_type;
    }
    const put=(name,val)=>{const input=field(name);if(!input||typeof val!=='string')return;if(input.tagName==='SELECT'&&![...input.options].some(o=>o.value===val))return;input.value=val.slice(0,input.maxLength>0?input.maxLength:1500);input.dispatchEvent(new Event('change',{bubbles:true}));};
    if(/^\d{4}-\d{2}-\d{2}$/.test(draft.date||''))put('date',draft.date);
    for(const name of ['start_time','end_time'])if(/^([01]\d|2[0-3]):[0-5]\d$/.test(draft[name]||''))put(name.replace('_','-'),draft[name]);
    put('pickup',draft.meeting_point);put('notes',draft.notes);put('type',draft.assistance_type);put('guide-scope',draft.guide_scope);put('language',draft.language);
    if(draft.source==='tourism')put('vehicle',draft.adapted_vehicle);
    if(['alone','friends'].includes(draft.company)){const radio=document.querySelector('#drawer-companion-form input[name="drawer-trip-company"][value="'+draft.company+'"]');if(radio){radio.checked=true;radio.dispatchEvent(new Event('change',{bubbles:true}));}}
    if(typeof draft.friend_query==='string'){put('friend-search',draft.friend_query.slice(0,80));searchTripFriends();}
    trip.savedBody='';renderTripExtras();syncTripMap(false);document.getElementById('drawer-companion-form').dataset.imvPrefilled=draft.source==='tourism'?'1':'0';window.showDrawerCompanionStep(1);
    const message=draft.source==='tourism'?t('ტურის ადგილები გადმოტანილია. შეამოწმე დრო, ენა და შეხვედრის ადგილი, შემდეგ გაგზავნე მოთხოვნა.','Tour stops are ready. Review the time, language and meeting point, then submit your request.'):t('ხმოვანი მონახაზი მზადაა. შეამოწმეთ ყველა ეტაპი, მეგობრები თავად აირჩიეთ და მოთხოვნა ბოლოს გაგზავნეთ.','Voice draft ready. Review every step, select friends yourself and submit at the end.');
    const feedback=document.getElementById('drawer-trip-feedback');if(feedback){feedback.textContent=message;feedback.hidden=false;}
    return {draft_prepared:true,submitted:false,places:trip.stops.map(stop=>stop.place_id),missing_fields:[!trip.stops.length?'places':null,!value('date')?'date':null,!value('start-time')?'start_time':null,!value('end-time')?'end_time':null,!value('pickup')?'meeting_point':null,value('company')==='friends'&&!trip.people.length?'friends':null].filter(Boolean),message};
  };
  window.prepareCompanionDrawer=function(placeId){
    initializeTripForm();document.getElementById('drawer-companion-form').hidden=false;const success=document.getElementById('drawer-trip-success');if(success)success.hidden=true;const identity=typeof currentUser!=='undefined'?String(currentUser?.id||''):'';if(trip.ownerId!==identity){trip.stops=[];trip.people=[];trip.assistance={};trip.savedId='';trip.savedBody='';trip.ownerId=identity;field('company').value='alone';}
    const result=originalPrepareCompanion(placeId||trip.stops[0]?.place_id);if(identity&&!trip.stops.length)restoreTripDraft(identity);const view=document.getElementById('drawer-view-companion');view?.classList.remove('companion-choice-active');if(innerWidth<=768)view?.classList.add('mobile-dock-window-open');
    if(placeId&&tripPlace(placeId))addTripPlace(placeId);renderTripExtras();loadTripCatalog().then(()=>{if(placeId)addTripPlace(placeId);renderTripExtras();syncTripMap(false);}).catch(error=>tripFeedback(error.message,1));return result;
  };
  window.addEventListener('pagehide',()=>{
    const form=document.getElementById('drawer-companion-form'),view=document.getElementById('drawer-view-companion');
    if(!trip.ownerId||!form||form.hidden||!view?.classList.contains('active'))return;
    saveTripDraft();try{const key=tripDraftKey(trip.ownerId),draft=JSON.parse(localStorage.getItem(key)||'null');if(draft){draft.reopen=true;localStorage.setItem(key,JSON.stringify(draft));}}catch{}
  });
  window.addEventListener('load',()=>setTimeout(()=>{
    const user=typeof currentUser!=='undefined'?currentUser:null;if(!user?.id||user.role!=='requester')return;
    try{const key=tripDraftKey(String(user.id)),draft=JSON.parse(localStorage.getItem(key)||'null');if(!draft?.reopen||Date.now()-Number(draft.updated)>7*86400000)return;draft.reopen=false;localStorage.setItem(key,JSON.stringify(draft));window.switchDrawerView?.('companion');window.togglePlacesDrawer?.(true);window.prepareCompanionDrawer();}catch{}
  },500));
  function updateTripMapControls(){if(!trip.mapControls)return;trip.mapControls.querySelector('[data-trip-map-count]').textContent=trip.stops.length+(trip.tourism?' ':'/12 ')+t('ობიექტი არჩეულია','places selected');}
  function finishTripMapSelection(reopen=true){
    window.companionMapPickActive=false;trip.mapPicking=false;const hint=document.getElementById('drawer-trip-map-hint');if(hint)hint.hidden=true;trip.mapControls?.remove();trip.mapControls=null;
    if(!reopen)return;window.switchDrawerView('companion');document.querySelector('.desktop-left-column')?.classList.remove('drawer-closed');
    if(innerWidth<=768){document.getElementById('drawer-view-companion')?.classList.add('mobile-dock-window-open');window.syncMobileDockPill?.(document.getElementById('mobile-nav-toggle'));}
  }
  window.browsePlacesForCompanion=async function(){
    try{await loadTripCatalog();window.companionMapPickActive=true;trip.mapPicking=true;const hint=document.getElementById('drawer-trip-map-hint');if(hint)hint.hidden=false;
      if(innerWidth<=768){document.getElementById('drawer-view-companion')?.classList.remove('mobile-dock-window-open');document.querySelector('.desktop-left-column')?.classList.add('drawer-closed');window.toggleMobileView?.(true);}
      else document.querySelector('.desktop-left-column')?.classList.remove('drawer-closed');
      if(!trip.mapControls){const controls=document.createElement('div');controls.className='drawer-trip-map-controls';controls.innerHTML='<div><strong>'+t('მონიშნე რამდენიმე ობიექტი რუკაზე','Select several places on the map')+'</strong><span data-trip-map-count role="status" aria-live="polite"></span></div><button type="button">'+t('ფორმაში დაბრუნება','Back to form')+'</button>';controls.querySelector('button').onclick=()=>finishTripMapSelection();document.body.append(controls);trip.mapControls=controls;}
      updateTripMapControls();syncTripMap(false);
    }catch(error){tripFeedback(error.message,1);}
  };
  const originalMapPlace=window.selectCompanionPlaceFromMap;
  window.selectCompanionPlaceFromMap=async function(id){if(!window.companionMapPickActive)return originalMapPlace?.(id);try{await loadTripCatalog();addTripPlace(id);updateTripMapControls();}catch(error){tripFeedback(error.message,1);}};
  const originalReview=window.renderDrawerCompanionReview;
  const chosenAssistance=()=>trip.stops.filter(stop=>trip.assistance[stop.place_id]).map(stop=>({place_id:stop.place_id,type:trip.assistance[stop.place_id]}));
  const prepChoices=()=>[...document.querySelectorAll('#drawer-companion-form input[name="drawer-req-prep"]:checked')].map(input=>input.closest('label')?.querySelector('span')?.textContent.trim()).filter(Boolean);
  const prepNotes=()=>{const choices=prepChoices();return [choices.length?t('მეგზურისთვის: ','Please prepare for: ')+choices.join(' · '):'',value('notes')].filter(Boolean).join('\n');};
  window.renderDrawerCompanionReview=function(){originalReview();const box=field('review');if(!box)return;const languages=[...document.querySelectorAll('[name="compact-need-language"]:checked')].map(input=>input.nextElementSibling?.textContent.trim()).filter(Boolean);const languageSummary=box.children[3]?.querySelector('div span:last-child');if(languageSummary&&languages.length)languageSummary.textContent=languages.join(', ');const route=box.querySelector('.drawer-review-route');trip.stops.slice(1).forEach(stop=>route?.insertAdjacentHTML('beforeend','<div class="drawer-review-stop"><span class="material-symbols-rounded" aria-hidden="true">location_on</span><div><small>'+t('შემდეგი ობიექტი','Next place')+'</small><strong>'+esc(stopTitle(tripPlace(stop.place_id)))+'</strong></div></div>'));const summary=value('guide-scope')==='whole'?t('მთელ მარშრუტზე','For the whole route')+' — '+(assistanceLabels[value('type')]||''):chosenAssistance().map(row=>stopTitle(tripPlace(row.place_id))+' — '+assistanceLabels[row.type]).join('; ');const help=box.children[2]?.querySelector('strong');if(help)help.textContent=summary;box.insertAdjacentHTML('beforeend','<div class="drawer-review-row" data-imv-review-step="2"><small>'+t('თანამგზავრები','Travel company')+'</small><strong>'+esc(trip.people.map(p=>p.name).join(', ')||t('მარტო მივდივარ','Going alone'))+'</strong></div>');const choices=prepChoices();if(choices.length)box.insertAdjacentHTML('beforeend','<div class="drawer-review-row"><small>'+t('მომზადებისთვის','Prepare for')+'</small><strong>'+esc(choices.join(' · '))+'</strong></div>');};
  const originalValidateStep=window.validateDrawerCompanionStep;
  window.validateDrawerCompanionStep=function(step){
    if(!originalValidateStep(step)){tripFeedback(t('შეავსე ამ ეტაპის აუცილებელი ველები.','Complete the required fields for this step.'),step);return false;}
    if(step===2&&value('company')==='friends'&&!trip.people.length){tripFeedback(t('მოიწვიე მინიმუმ ერთი შშმ წევრი, ან აირჩიე მარტო წასვლა.','Invite at least one member with a disability or choose to go alone.'),2);return false;}
    if(step===3){const start=Date.parse(value('date')+'T'+value('start-time')+':00+04:00');if(!Number.isFinite(start)||start<=Date.now()){tripFeedback(t('წასვლის თარიღი და დაწყების დრო მომავალში უნდა იყოს.','Choose a future date and start time.'),3);return false;}}
    if(step===5&&!document.querySelector('[name="compact-need-language"]:checked')){tripFeedback(t('აირჩიე მინიმუმ ერთი საკომუნიკაციო ენა.','Choose at least one communication language.'),5);return false;}
    if(step===4&&value('guide-scope')==='whole'&&!value('type')){tripFeedback(t('აირჩიე დახმარების ტიპი.','Choose an assistance type.'),4);return false;}
    if(step===4&&value('guide-scope')==='stop'&&!chosenAssistance().length){tripFeedback(t('აირჩიე დახმარების ტიპი მინიმუმ ერთ ობიექტზე.','Choose assistance for at least one place.'),4);return false;}
    return true;
  };
  window.changeDrawerCompanionStep=function(direction){tripFeedback('');const step=Number(document.querySelector('#drawer-companion-form .drawer-req-step.active')?.dataset.drawerStep)||1;if(direction>0&&!window.validateDrawerCompanionStep(step))return;renderTripExtras();window.showDrawerCompanionStep(Math.max(1,Math.min(7,step+direction)));saveTripDraft();};
  window.submitCompanionRequestFromDrawer=async function(event){
    event?.preventDefault();if(trip.busy)return;tripFeedback('');for(const step of [1,2,3,4,5,6])if(!window.validateDrawerCompanionStep(step))return;
    trip.busy=true;const button=field('submit');if(button){button.disabled=true;button.textContent=t('იგზავნება…','Sending…');}
    try{const start=value('start-time').split(':').map(Number),end=value('end-time').split(':').map(Number);let minutes=end[0]*60+end[1]-start[0]*60-start[1];if(minutes<=0)minutes+=1440;if(!Number.isFinite(minutes)||minutes<10||minutes>1440)throw Error(t('გადაამოწმე დაწყებისა და დასრულების დრო — თანხლება მინიმუმ 10 წუთი უნდა იყოს.','Check the start and end times: assistance must last at least 10 minutes.'));
      const account=await tripRequest('catalog=1'),local=value('guide-scope')==='stop',help=local?chosenAssistance():[],type=local?help[0].type:value('type');
      const details={schedule_mode:'total',start_time:value('start-time'),meeting_point:value('pickup'),guide_scope:value('guide-scope'),guide_stop_id:local?help[0].place_id:trip.stops[0].place_id,guide_minutes:minutes,guide_note:prepNotes(),stop_assistance:help,type,'time-flexibility':'fixed'};
      for(const key of ['contact','language','wheelchair','vehicle','animal','sign','urgency','name','phone'])details[key]=value(key);details.language=[...document.querySelectorAll('[name="compact-need-language"]:checked')].map(input=>input.value).join(',');
      const tourismStops=!!trip.tourism&&trip.stops.every(stop=>tripPlace(stop.place_id)?.tourism_id);
      if(tourismStops)details.tourism=trip.tourism;
      else if(trip.tourism)trip.savedId='';
      const needs=[];const types=local?help.map(row=>row.type):[type];if(value('wheelchair')!=='none'||types.includes('wheelchair'))needs.push('wheelchair');if(types.includes('sight'))needs.push('visually_impaired');if(value('sign')!=='no')needs.push('hearing_impaired');
      const body={action:'save',id:trip.savedId,title:(tourismStops&&trip.tourTitle?trip.tourTitle:trip.stops.map(stop=>stopTitle(tripPlace(stop.place_id))).join(' → ')).slice(0,140),notes:prepNotes(),visit_date:value('date'),needs,stops:trip.stops,invitee_ids:trip.people.map(person=>person.id),details},signature=JSON.stringify({...body,id:''});
      if(!trip.savedId||trip.savedBody!==signature){const saved=await tripRequest('',{...body,csrf:account.csrf});trip.savedId=saved.id;trip.savedBody=signature;}
      const saved=await tripRequest('id='+encodeURIComponent(trip.savedId));if(!['pending','offered','accepted'].includes(saved.plan.guide?.status))await tripRequest('',{action:'guide',csrf:account.csrf,id:trip.savedId});
      try{localStorage.removeItem(tripDraftKey(trip.ownerId));}catch{}const sentStops=trip.stops.map(stop=>({...stop})),sentPeople=trip.people.map(person=>({...person}));trip.stops=[];trip.people=[];trip.assistance={};trip.savedId='';trip.savedBody='';field('company').value='alone';renderTripExtras();clearMap();trip.mapShown=false;missionSnapshot=null;window.cabinetMissionsSubFilter='pending';showTripSuccess(sentStops,sentPeople);window.fetchVolunteerRequests?.();
    }catch(error){trip.busy=false;saveTripDraft();tripFeedback((trip.savedId?t('მარშრუტი შენახულია; მეგზურის მოთხოვნა ჯერ არ გაგზავნილა. ','Route saved; the companion request has not been sent yet. '):'')+error.message);}
    finally{trip.busy=false;if(button){button.disabled=false;button.textContent=t('მოთხოვნის გაგზავნა','Send request');}}
  };

  const originalMapSearch=window.syncDesktopMapSearch;
  if(typeof originalMapSearch==='function')window.syncDesktopMapSearch=function(value){if(!mapPick)return originalMapSearch(value);const input=document.getElementById('search-input');if(input)input.value=value;if(typeof handleSearch==='function')handleSearch();};
  function syncOutingMenuRole(){
    document.querySelectorAll('[data-open-outings]').forEach(button=>button.style.setProperty('display','none','important'));
    const volunteer=typeof currentUser!=='undefined'&&currentUser?.role==='volunteer';
    document.body.classList.toggle('volunteer-account',volunteer);
    ensureOutingMissionTabs();
    if(volunteer){if(window.tourismMapMode)window.setTourismMode?.(false);document.body.classList.remove('tourism-active','tourism-initializing');}
  }
  window.syncTourismAccountRole=syncOutingMenuRole;
  let pendingMissionLink=new URLSearchParams(location.search).get('mission'),missionLinkBusy=false,missionAuthPrompted=false;
  async function openLinkedMission(id){
    pendingMissionLink=id;if(missionLinkBusy)return;
    if(typeof currentUser==='undefined'||!currentUser?.id){if(!missionAuthPrompted){missionAuthPrompted=true;window.openAuthModal?.();showToast(t('მისიის სანახავად გაიარეთ ავტორიზაცია.','Sign in to view this mission.'),'info');}return;}
    missionLinkBusy=true;
    try{
      const response=await fetch('/get_requests.php?feed=detail&mission_link=1&id='+encodeURIComponent(id),{cache:'no-store'}),data=await response.json();
      if(!response.ok||!data.success||!data.request)throw Error(data.error||t('მისია ვერ მოიძებნა.','Mission not found.'));
      const req=data.request,dialog=document.createElement('dialog');dialog.className='outing-place-dialog';dialog.setAttribute('data-imv-read-mission','');
      const rows=[[t('სტატუსი','Status'),({pending:t('მოლოდინში','Pending'),offered:t('შეთავაზებულია','Offered'),accepted:t('დადასტურებულია','Confirmed'),completed:t('დასრულებულია','Completed')}[req.status]||req.status)],[t('შეხვედრის ადგილი','Meeting point'),req.meeting_point],[t('თარიღი და დრო','Date and time'),req.date_time],[t('ხანგრძლივობა','Duration'),req.hours_calculated+' '+t('საათი','hours')],[t('დამატებითი ინფორმაცია','Additional information'),req.comment]];
      dialog.innerHTML='<div class="outing-picker-heading"><h3>'+esc(req.request_code||'')+'</h3><button type="button" aria-label="'+t('დახურვა','Close')+'">'+icon('close')+'</button></div><h3>'+esc(req.place_title||'')+'</h3>'+rows.filter(row=>row[1]).map(row=>'<div style="padding:10px 0;border-bottom:1px solid var(--border);font-size:13px;line-height:1.6"><small style="display:block;color:var(--text-light)">'+esc(row[0])+'</small><span>'+esc(row[1])+'</span></div>').join('');
      dialog.querySelector('button').onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();pendingMissionLink=null;
    }catch(error){showToast(error.message,'error');pendingMissionLink=null;}finally{missionLinkBusy=false;}
  }
  window.openLinkedMission=openLinkedMission;
  document.addEventListener('click',event=>{const link=event.target.closest('[data-mission-link]');if(link&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey){event.preventDefault();openLinkedMission(link.dataset.missionLink);}});
  window.addEventListener('load',()=>{if(pendingMissionLink)openLinkedMission(pendingMissionLink);});
  const originalAuthProfileUI=window.updateAuthProfileUI;
  if(typeof originalAuthProfileUI==='function')window.updateAuthProfileUI=function(...args){const result=originalAuthProfileUI.apply(this,args);syncOutingMenuRole();if(pendingMissionLink&&currentUser?.id)openLinkedMission(pendingMissionLink);return result;};
  syncOutingMenuRole();window.addEventListener('storage',syncOutingMenuRole);
  // The mobile header owns its own menu; insert the same planner entry there.
  function mobileEntry(){const menu=document.querySelector('.ammh-menu');if(menu&&!menu.querySelector('[data-open-outings]')){const button=document.createElement('button');button.type='button';button.dataset.openOutings='';button.innerHTML=icon('route')+' '+t('ჩემი გეგმები','My plans');button.onclick=()=>menu.classList.remove('open');menu.prepend(button);}syncOutingMenuRole();}
  mobileEntry();window.addEventListener('load',mobileEntry);
  // Offer the itinerary action directly in the existing venue detail view.
  new MutationObserver(()=>{const guide=document.querySelector('.place-details-guide-action');if(!guide||document.querySelector('[data-add-to-outing]'))return;const id=guide.getAttribute('onclick')?.match(/openRequestCompanionModal\((\d+)\)/)?.[1];if(!id)return;const button=document.createElement('button');button.type='button';button.className='place-details-minor-action outing-add-detail';button.dataset.addToOuting=id;button.innerHTML=icon('plus')+'<span>'+t('გასვლის გეგმაში დამატება','Add to outing')+'</span>';guide.insertAdjacentElement('beforebegin',button);}).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('click',event=>{const button=event.target.closest('[data-open-outings]');if(button){event.preventDefault();window.openOutingPlanner().then(()=>panel?.querySelector('[data-outing-app]').dispatchEvent(new Event('outing-home')));}const add=event.target.closest('[data-add-to-outing]');if(add){event.preventDefault();closePlaceDetails();window.switchDrawerView('companion',Number(add.dataset.addToOuting));}});
  const params=new URLSearchParams(location.search),token=params.get('outing');if(token||params.get('plan')==='1')window.addEventListener('load',()=>window.openOutingPlanner(token));
})();
