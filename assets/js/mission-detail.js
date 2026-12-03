(() => {
  'use strict';
  const t=(ka,en)=>(document.documentElement.lang==='en'?en:ka);
  const identity=()=>typeof currentUser!=='undefined'&&currentUser?.id?String(currentUser.id):'';
  const person=()=>typeof currentUser!=='undefined'?currentUser:null;
  const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=String(text);return el;};
  const chatIcon='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a3 3 0 0 1-3 3H7l-4 3V5a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v10Z"/><path d="M7 8h10M7 12h6"/></svg>';
  const callIcon='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4c-1 5-8 2-12-2S1 4 5 3Z"/></svg>';
  let active=null,generation=0,entrySequence=0,pendingAuth='',lastIdentity=identity();
  const currentEntry=state=>history.state?.imvMissionEntry===state.entry;
  window.imvMissionScheduledEnd=req=>{
    const day=String(req.date_time||'').match(/^\d{4}-\d{2}-\d{2}/)?.[0];
    const time=String(req.end_time||'');
    if(!day||!/^\d{2}:\d{2}$/.test(time))return NaN;
    const end=Date.parse(day+'T'+time+':00+04:00');
    const start=String(req.start_time||'');
    return /^\d{2}:\d{2}$/.test(start)&&time<=start ? end+86400000 : end;
  };
  const completionAvailable=req=>Date.now()>=window.imvMissionScheduledEnd(req);
  const label=status=>({friends:t('მეგობრის მოწვევა','Invitation from a friend'),pending:t('მეგზურის მოლოდინში','Awaiting a companion'),offered:t('შეთავაზება მიღებულია','Offer received'),accepted:t('დადასტურებულია','Confirmed'),confirmed:t('დადასტურებულია','Confirmed'),completed:t('დასრულებულია','Completed'),cancelled:t('გაუქმებულია','Cancelled')})[status]||t('განაცხადი','Request');
  function photo(value){try{const u=new URL(value||'/images/default-avatar.svg',location.origin);return /^https?:$/.test(u.protocol)?u.href:'/images/default-avatar.svg';}catch{return '/images/default-avatar.svg';}}
  function button(text,style,callback){const b=node('button','mission-detail-action '+style,text);b.type='button';b.addEventListener('click',callback);if(style.split(' ').includes('chat')){b.textContent='';b.setAttribute('aria-label',text);b.title=text;b.insertAdjacentHTML('afterbegin',chatIcon);}return b;}
  function capture(){return [...document.querySelectorAll('.drawer-view-scroll,#places-list,#mobile-missions-modal .modal-body,#cabinet-modal .modal-body')].map(el=>({el,top:el.scrollTop}));}
  function missionPoint(lng,lat){
    if(lng===null||lat===null||lng===undefined||lat===undefined||String(lng).trim()===''||String(lat).trim()==='')return null;
    const point=[Number(lng),Number(lat)];return point.every(Number.isFinite)&&Math.abs(point[0])<=180&&Math.abs(point[1])<=90&&(point[0]!==0||point[1]!==0)?point:null;
  }
  function clearMissionMap(state){
    if(state?.mapReadyTimer){clearTimeout(state.mapReadyTimer);state.mapReadyTimer=null;}
    if(state?.mapReadyListener){state.mapReadyMap.off('style.load',state.mapReadyListener);state.mapReadyListener=null;}
    const view=state?.mapView;if(!view)return;state.mapView=null;state.mapKey='';view.controller.abort();
    view.markers.forEach(marker=>marker.remove());
    if(view.map.getLayer('mission-detail-route'))view.map.removeLayer('mission-detail-route');
    if(view.map.getSource('mission-detail-route'))view.map.removeSource('mission-detail-route');
    for(const [id,visibility]of view.layers)if(view.map.getLayer(id))view.map.setLayoutProperty(id,'visibility',visibility);
    document.body.classList.remove('mission-map-focus');
  }
  function showMissionMap(req,state){
    const targetMap=typeof getMapboxInstance==='function'?getMapboxInstance():null;
    if(!targetMap||typeof mapboxgl==='undefined'){if(!state.mapReadyTimer)state.mapReadyTimer=setTimeout(()=>{state.mapReadyTimer=null;if(active===state)showMissionMap(state.request||req,state);},250);return;}
    if(!targetMap.getLayer('unclustered-point')&&!targetMap.isStyleLoaded()){if(!state.mapReadyListener){state.mapReadyMap=targetMap;state.mapReadyListener=()=>{state.mapReadyListener=null;if(active===state)showMissionMap(state.request||req,state);};targetMap.once('style.load',state.mapReadyListener);}return;}
    const stops=req.outing_plan?.stops||req.outing_stops||[],points=[];
    const privateRoute=identity()&&[req.requester_id,req.volunteer_id].some(id=>String(id||'')===identity());
    const start=privateRoute?missionPoint(req.start_lng,req.start_lat):null;
    if(start)points.push({coords:start,title:req.meeting_point||t('შეხვედრის ადგილი','Meeting point'),kind:'start',label:t('საწყისი წერტილი','Starting point')});
    if(stops.length){for(const [index,stop]of stops.entries()){const place=stop.place||{},coords=missionPoint(place.lng??stop.lng,place.lat??stop.lat);if(coords)points.push({coords,title:(document.documentElement.lang==='en'?place.titleEN:place.titleGE)||place.titleGE||place.titleEN||stop.title||t('გაჩერება','Stop'),kind:'visit',label:stops.length>1?t('ვიზიტი ','Visit ')+(index+1):t('ვიზიტის ადგილი','Visit location')});}}
    else {const place=typeof places!=='undefined'&&Array.isArray(places)?places.find(p=>String(p.id)===String(req.place_id)):null,coords=missionPoint(req.lng,req.lat)||missionPoint(place?.lng,place?.lat);if(coords)points.push({coords,title:req.place_title||t('ობიექტი','Place'),kind:'visit',label:t('ვიზიტის ადგილი','Visit location')});}
    const key=JSON.stringify(points);if(state.mapKey===key)return;clearMissionMap(state);if(!points.length)return;
    const view={map:targetMap,controller:new AbortController(),markers:[],layers:[]};state.mapView=view;state.mapKey=key;
    for(const layer of targetMap.getStyle()?.layers||[])if(['places-src','selected-place-src'].includes(layer.source)){view.layers.push([layer.id,targetMap.getLayoutProperty(layer.id,'visibility')||'visible']);targetMap.setLayoutProperty(layer.id,'visibility','none');}
    document.body.classList.add('mission-map-focus');
    for(const point of points){const pin=node('div','mission-detail-map-pin is-'+point.kind);pin.title=point.label+': '+point.title;pin.setAttribute('role','img');pin.setAttribute('aria-label',pin.title);const symbol=point.kind==='start'?'<path d="M5 21V3m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>':'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>';pin.insertAdjacentHTML('afterbegin','<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+symbol+'</svg>');const caption=node('div','mission-map-caption');caption.append(node('strong','',point.label),node('span','',point.title));pin.append(caption);view.markers.push(new mapboxgl.Marker({element:pin}).setLngLat(point.coords).addTo(targetMap));}
    const coords=points.map(point=>point.coords).filter((point,index,all)=>!index||point.some((value,axis)=>value!==all[index-1][axis]));
    const padding=innerWidth>768?{left:Math.min(state.panel.getBoundingClientRect().right+40,innerWidth*.6),right:230,top:160,bottom:90}:{left:35,right:Math.min(185,innerWidth*.45),top:100,bottom:90};
    const bounds=new mapboxgl.LngLatBounds();coords.forEach(point=>bounds.extend(point));targetMap.fitBounds(bounds,{padding,offset:[(padding.left-padding.right)/2,(padding.top-padding.bottom)/2],maxZoom:16,duration:500});
    if(coords.length<2)return;
    const data=geometry=>({type:'Feature',properties:{},geometry});
    targetMap.addSource('mission-detail-route',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    targetMap.addLayer({id:'mission-detail-route',type:'line',source:'mission-detail-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#e76814','line-width':4}});
    if(!mapboxgl.accessToken){window.showToast?.(t('საფეხმავლო მარშრუტი ვერ ჩაიტვირთა.','The walking route could not load.'),'error');return;}
    fetch('https://api.mapbox.com/directions/v5/mapbox/walking/'+coords.map(point=>point.join(',')).join(';')+'?geometries=geojson&overview=full&access_token='+encodeURIComponent(mapboxgl.accessToken),{signal:view.controller.signal}).then(async response=>{if(!response.ok)throw Error('Route unavailable');return response.json();}).then(result=>{
      if(active!==state||state.mapView!==view||view.controller.signal.aborted)return;
      const geometry=result.routes?.[0]?.geometry;if(result.code!=='Ok'||geometry?.type!=='LineString'||geometry.coordinates?.length<2)throw Error('Route unavailable');
      targetMap.getSource('mission-detail-route')?.setData(data(geometry));const roadBounds=new mapboxgl.LngLatBounds();geometry.coordinates.forEach(point=>roadBounds.extend(point));targetMap.fitBounds(roadBounds,{padding,offset:[(padding.left-padding.right)/2,(padding.top-padding.bottom)/2],maxZoom:16,duration:500});
    }).catch(error=>{if(error.name!=='AbortError'&&active===state&&state.mapView===view)window.showToast?.(t('საფეხმავლო მარშრუტი ვერ ჩაიტვირთა. რუკაზე მხოლოდ გაჩერებებია ნაჩვენები.','The walking route could not load. Only the stops are shown on the map.'),'error');});
  }
  function dismiss(replace=false){
    if(!active)return;const old=active;clearMissionMap(old);window.clearActiveRoute?.();active=null;generation++;old.panel.remove();
    old.host?.classList.remove('mission-detail-host');document.body.classList.remove('mission-detail-open');
    for(const {el,inert}of old.inert)if(el.isConnected)el.inert=inert;
    if(old.wasClosed)old.column?.classList.add('drawer-closed');
    for(const {el,top}of old.scrolls)if(el.isConnected)el.scrollTop=top;
    if(replace&&currentEntry(old))history.replaceState(old.historyState,'',old.url);
    old.returnFocus?.focus?.({preventScroll:true});
    if(typeof isVolunteerMode!=='undefined'&&isVolunteerMode)window.renderVolunteerRequests?.();
  }
  function back(){if(!active)return;if(active.pushed&&currentEntry(active))history.back();else dismiss(true);}
  function leave(callback){dismiss(true);callback?.();}
  function section(body,title){const s=node('section','mission-detail-section');if(title)s.append(node('h3','',title));body.append(s);return s;}
  function fact(table,title,value){if(value===undefined||value===null||String(value).trim()==='')return;const row=node('div');row.append(node('dt','',title),node('dd','',value));table.append(row);}
  function participant(body,title,name,avatar,id,canOpen,phone){
    if(!name&&!id)return;const s=section(body,title),row=node('div','mission-detail-person');const image=node('img');image.src=photo(avatar);image.alt='';image.width=40;image.height=40;image.onerror=()=>{image.onerror=null;image.src='/images/default-avatar.svg';};row.append(image);
    const info=node('div','mission-detail-person-copy');if(canOpen&&id){const link=button(name||t('პროფილის ნახვა','View profile'),'person',()=>leave(()=>window.openPublicProfile?.(String(id))));info.append(link);}else info.append(node('strong','',name||t('მომხმარებელი','Member')));
    if(phone){const a=node('a','mission-detail-phone',phone);a.href='tel:'+String(phone).replace(/[^+\d]/g,'');info.append(a);}row.append(info);s.append(row);
  }
  async function cancelMission(req, withdraw = false){
    const message=withdraw
      ? t('მოთხოვნა მეგზურის მოლოდინში დაბრუნდება.','The request will return to awaiting a companion.')
      : t('ნამდვილად გსურს მისიის გაუქმება? მეორე მონაწილე შეტყობინებას მიიღებს.','Cancel this mission? The other participant will be notified.');
    const title=withdraw ? t('შეთავაზების მოხსნა','Withdraw offer') : t('მისიის გაუქმება','Cancel mission');
    const agreed=await new Promise(resolve=>window.showCustomConfirm(message,title,()=>resolve(true),()=>resolve(false)));
    if(!agreed)return;
    const user=identity();if(!active||active.id!==String(req.id)||active.identity!==user)throw Error(t('გთხოვთ ხელახლა გახსნათ მისია','Please reopen the mission'));
    const tokenResponse=await fetch('/cancel_mission.php?action=token',{credentials:'same-origin',cache:'no-store'}),token=await tokenResponse.json();
    if(!tokenResponse.ok||!token.success||identity()!==user)throw Error(t('გთხოვთ ხელახლა შეხვიდეთ ანგარიშში','Please sign in again'));
    const response=await fetch('/cancel_mission.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({request_id:String(req.id),status:req.status,csrf:token.csrf,confirm:true,action:withdraw?'withdraw_offer':'cancel'})}),data=await response.json();
    if(!response.ok||!data.success)throw Error(data.error==='stale_status'?t('მისიის სტატუსი შეიცვალა. განაახლე დეტალები და სცადე ხელახლა.','The mission status changed. Refresh and try again.'):t('მისიის გაუქმება ვერ მოხერხდა. სცადე ხელახლა.','Could not cancel the mission. Please try again.'));
    if(!withdraw)window.cabinetMissionsSubFilter='cancelled';
    window.showToast?.(withdraw?t('შეთავაზება მოხსნილია','Offer withdrawn'):t('მისია გაუქმებულია','Mission cancelled'),'success');
    Promise.resolve(window.fetchVolunteerRequests?.()).catch(()=>{});
  }
  function personalMissionNote(req){
    const text=String(req.comment||'').trim();
    return (req.outing_id||req.is_outing)&&/^(გასვლის გაჩერებები|Outing stops|Itinerary stops):\s*/i.test(text)?String(req.outing_plan?.details?.guide_note||req.outing_note||'').trim():text;
  }
  function preferenceHeading(tag,title,tone){
    const paths={communication:'<path d="M21 15a3 3 0 0 1-3 3H7l-4 3V5a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v10Z"/><path d="M7 8h10M7 12h6"/>',mobility:'<circle cx="10" cy="4" r="2"/><path d="M10 8v6h7l3 6M10 10h6M7 11a6 6 0 1 0 7 9"/>',timing:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',support:'<path d="M20 11V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v14l4-4h4M8 7h8M8 11h4M15 19l2 2 5-5"/>'};
    const heading=node(tag,'mission-detail-preference-heading',title);
    heading.insertAdjacentHTML('afterbegin','<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[tone]+'</svg>');
    return heading;
  }
  function groupedPreferences(body,req){
    const groups=[
      {title:t('კომუნიკაცია','Communication'),tone:'communication',fields:[
        ['contact_method',t('დაკავშირება','Contact'),{call:t('დარეკვით','Phone call'),sms:'SMS',chat:t('ჩატით','Chat')}],
        ['communication_language',t('სასაუბრო ენა','Language'),{ka:t('ქართული','Georgian'),en:t('ინგლისური','English'),ru:t('რუსული','Russian'),other:t('სხვა','Other')}],
        ['sign_language',t('ჟესტური ენა','Sign language'),{required:t('აუცილებელია','Required'),preferred:t('სასურველია','Preferred')}]
      ]},
      {title:t('გადაადგილება','Mobility'),tone:'mobility',fields:[
        ['wheelchair_type',t('ეტლი','Wheelchair'),{manual:t('მექანიკური ეტლი','Manual wheelchair'),electric:t('ელექტრო ეტლი','Electric wheelchair'),scooter:t('ელექტრო სკუტერი','Mobility scooter')}],
        ['adapted_vehicle',t('ადაპტირებული ავტომობილი','Adapted vehicle'),{yes:t('სჭირდება','Needed')}],
        ['assistance_animal',t('დამხმარე ცხოველი','Assistance animal'),{yes:t('თან ახლავს','Accompanies the person')}]
      ]},
      {title:t('დრო და შეთანხმება','Timing and arrangements'),tone:'timing',fields:[
        ['time_flexibility',t('დროის მოქნილობა','Time flexibility'),{fixed:t('დრო ფიქსირებულია','Fixed time'),'30min':t('±30 წუთი','±30 minutes'),'1hour':t('±1 საათი','±1 hour'),flexible:t('დრო მოქნილია','Flexible time')}],
        ['urgency',t('პრიორიტეტი','Priority'),{normal:t('ჩვეულებრივი','Regular'),soon:t('სასწრაფო','Soon'),urgent:t('გადაუდებელი','Urgent')}]
      ]}
    ];
    const rendered=[];
    for(const group of groups){const rows=[];for(const [key,label,options]of group.fields){const values=String(req[key]||'').split(',').map(v=>options[v.trim()]).filter(Boolean);if(values.length)rows.push([label,values.join(', ')]);}if(!rows.length)continue;
      const card=node('section','mission-detail-preference-group tone-'+group.tone);card.append(preferenceHeading('h4',group.title,group.tone));const list=node('dl');for(const [label,value]of rows)fact(list,label,value);card.append(list);rendered.push(card);
    }
    if(rendered.length){const s=section(body,t('დამატებითი ინფორმაცია','Additional information')),grid=node('div','mission-detail-preferences');grid.append(...rendered);s.append(grid);}
    const profile=req.requester_profile_needs,renderedProfile=window.renderRequesterProfileNeeds?.(req)||'';
    if(renderedProfile){const holder=node('div');holder.innerHTML=renderedProfile;const rows=[...holder.querySelectorAll('.companion-need-chip')].map(el=>el.textContent.trim()).filter(Boolean),note=String(profile?.special_notes||'').trim();if(rows.length||note){const s=section(body,t('შეტყობინება მეგზურს','Message to the companion'));s.classList.add('mission-detail-support');s.querySelector('h3').replaceWith(preferenceHeading('h3',t('შეტყობინება მეგზურს','Message to the companion'),'support'));if(rows.length){const list=node('ul','mission-detail-support-list');for(const text of rows)list.append(node('li','',text));s.append(list);}if(note)s.append(node('p','mission-detail-support-note',note));}}
  }
  function render(req){
    if(!active)return;const {panel}=active;active.request=req;active.identity=identity();
    const viewer=identity(),owner=viewer&&String(req.requester_id)===viewer,guide=viewer&&String(req.volunteer_id)===viewer,volunteer=person()?.role==='volunteer';
    const invitation=req.outing_participant&&req.status==='friends';
    panel.replaceChildren();
    const header=node('div','mission-detail-header');const backButton=button(t('უკან','Back'),'back',back);header.append(backButton,node('span','mission-detail-code',req.request_code||t('მისია','Mission')));const close=button('×','close',back);close.setAttribute('aria-label',t('დახურვა','Close'));header.append(close);panel.append(header);
    const body=node('div','mission-detail-body');panel.append(body);
    const status=node('span','mission-detail-status status-'+String(req.status||'pending'),label(req.status));body.append(status);
    const expiredUnassigned = req.completion_reason === 'no_volunteer';
    if (expiredUnassigned) body.append(node('p','mission-detail-note',t('მოხალისე ვერ დაინიშნა','No volunteer was assigned')));
    const title=node('h2','mission-detail-title',typeof window.volunteerRequestTitle==='function'?window.volunteerRequestTitle(req):req.place_title||t('განაცხადის დეტალები','Request details'));body.append(title);
    if(req.outing_participant)participant(body,invitation?t('მეგობარმა დაგპატიჟა','Your friend invited you'):t('გასვლის ორგანიზატორი','Outing organizer'),req.user_name,req.user_avatar,'',false,'');
    const facts=node('dl','mission-detail-facts');body.append(facts);
    const types={wheelchair:t('ეტლით თანხლება','Wheelchair assistance'),vision:t('მხედველობის მხარდაჭერა','Vision support'),sight:t('მხედველობის მხარდაჭერა','Vision support'),physical:t('ფიზიკური დახმარება','Physical assistance'),social:t('კომპანიონობა','Company'),guide:t('მეგზურობა','Guidance')};
    fact(facts,t('საჭირო მხარდაჭერა','Support needed'),types[req.assistance_type]||req.assistance_type);
    fact(facts,t('შეხვედრის ადგილი','Meeting point'),req.meeting_point||t('დეტალები ავტორიზაციის შემდეგ','Details after signing in'));
    fact(facts,t('თარიღი და დრო','Date and time'),req.date_time&&(typeof window.formatMissionDateTime==='function'?window.formatMissionDateTime(req.date_time):req.date_time));
    fact(facts,t('ხანგრძლივობა','Duration'),Number(req.hours_calculated)>0?Math.round(Number(req.hours_calculated)*60)+' '+t('წთ','min'):'');
    const plan=req.outing_plan,stops=plan?.stops||req.outing_stops||[];
    if(stops.length){
      const s=section(body,stops.length>1?t('მარშრუტი','Itinerary'):t('ობიექტი','Place')),list=node('ol','mission-detail-venues');
      for(const [index,stop]of stops.entries()){
        const place=stop.place||{},english=document.documentElement.lang==='en',title=(english?place.titleEN:place.titleGE)||place.titleGE||place.titleEN||stop.titleGE||stop.title||stop.place_title||t('ობიექტი','Place'),address=(english?place.addressEN:place.addressGE)||place.addressGE||place.addressEN||stop.address||'';
        const item=node('li','mission-detail-venue');
        if(stop.photo){const image=node('img','mission-detail-venue-photo');image.src=photo(stop.photo);image.alt=title;image.loading='lazy';image.width=104;image.height=88;image.onerror=()=>{const missing=node('span','mission-detail-venue-missing',t('ფოტო არ არის','No photo'));image.replaceWith(missing);};item.append(image);}
        else item.append(node('span','mission-detail-venue-missing',t('ფოტო არ არის','No photo')));
        const copy=node('div','mission-detail-venue-copy');copy.append(node('small','mission-detail-venue-number',String(index+1)+' · '+t('გაჩერება','Stop')),node('strong','',title));if(address)copy.append(node('span','mission-detail-venue-address',address));
        if(Number(stop.minutes)>0)copy.append(node('span','mission-detail-venue-duration',Math.round(Number(stop.minutes))+' '+t('წთ ადგილზე','min at venue')));
        item.append(copy);
        if(typeof renderPlaceAccessFeatures==='function'){
          const access=node('div','mission-detail-venue-access');
          access.setAttribute('aria-label',t('ობიექტის ადაპტაციები','Venue accessibility'));
          access.innerHTML=renderPlaceAccessFeatures(place,true);
          access.querySelectorAll('.place-access-label').forEach(label=>label.remove());
          copy.append(access);
        }
        list.append(item);
      }s.append(list);
      const d=plan?.details;
      if(d){const logistics=node('dl','mission-detail-facts mission-detail-plan-facts');fact(logistics,t('გასვლის დაწყება','Start time'),d.start_time);fact(logistics,t('მეგზურის მხარდაჭერა','Companion support'),d.guide_scope==='whole'?t('სრულ მარშრუტზე','Full route'):d.guide_scope==='stop'?t('ერთ ობიექტზე','At one venue'):'');s.append(logistics);}
    }
    if(plan?.members?.length){const s=section(body,t('გასვლის მონაწილეები','Outing participants')),list=node('ul','mission-detail-members');for(const member of plan.members){const li=node('li');li.append(node('strong','',member.name||t('მონაწილე','Participant')),node('span','',({accepted:t('მონაწილეობა დაადასტურა','Joining'),pending:t('პასუხის მოლოდინში','Awaiting response'),declined:t('ვერ მოდის','Not joining')})[member.status]||''));list.append(li);}s.append(list);}
    if(req.status==='cancelled'){const message=section(body,t('მისია გაუქმებულია','Mission cancelled'));message.classList.add('mission-detail-note');message.append(node('p','',t('თანხლება აღარ არის აქტიური.','This assistance is no longer active.')));}
    const notes=[...new Set([personalMissionNote(req),plan?.notes,plan?.details?.guide_note].map(value=>String(value||'').trim()).filter(Boolean))];
    if(notes.length){const s=section(body,t('შენიშვნა','Note'));s.classList.add('mission-detail-note');for(const note of notes)s.append(node('p','',note));}
    groupedPreferences(body,req);

    if(!req.outing_participant)participant(body,owner?t('შენი მეგზური','Your companion'):t('მთხოვნელი','Requester'),owner?req.volunteer_name:req.user_name,owner?req.volunteer_avatar:req.user_avatar,owner?req.volunteer_id:req.requester_id,owner||req.requester_profile_public===true,owner?req.volunteer_phone:req.user_phone);
    if(owner&&req.status==='offered')body.append(node('p','mission-detail-offer-note',t('მეგზურმა დახმარება შემოგთავაზა. გაეცანი დეტალებს და უპასუხე შეთავაზებას.','A companion offered to help. Review the details and respond to the offer.')));
    if(owner||guide){
      const s=section(body,t('მისიის მიმდინარეობა','Mission progress')),timeline=node('ol','mission-detail-timeline');
      const stage=expiredUnassigned ? undefined : ({pending:0,offered:1,accepted:2,confirmed:2,completed:4})[req.status];
      if(stage!==undefined){const stages=[[t('მოთხოვნა გაგზავნილია','Request sent'),t('მეგზურის მოძიება','Finding a companion')],[t('შეთავაზების პასუხი','Respond to the offer'),t('თანხლების შეთანხმება','Agree on assistance')],[t('შეხვედრა და თანხლება','Meeting and assistance'),req.date_time?(window.formatMissionDateTime?.(req.date_time)||req.date_time):''],[t('მისიის დასრულება','Mission completion'),t('განმცხადებლის დასტურით','Closed by the requester')]];stages.forEach(([name,caption],i)=>{const li=node('li',i<stage?'done':i===stage?'current':'upcoming');const marker=node('span','mission-detail-stage',i<stage?'✓':String(i+1));marker.setAttribute('aria-hidden','true');const copy=node('div');copy.append(node('strong','',name),node('span','',caption));li.append(marker,copy);timeline.append(li);});s.append(timeline);}else s.append(node('p','',label(req.status)));
    }
    const footer=node('footer','mission-detail-footer');panel.append(footer);
    const act=(text,style,fn)=>footer.append(button(text,style,async event=>{const b=event.currentTarget;if(active?.busy)return;active.busy=true;b.disabled=true;try{await fn();if(active)await refresh();}catch(error){window.showToast?.(error.message,'error');}finally{if(active)active.busy=false;b.disabled=false;}}));
    if(invitation){
      const respond=async status=>{
        await window.respondToOutingInvitation(req.outing_id,status);
        dismiss(true);
        await window.refreshOutingProfileInvites?.();
      };
      act(t('მივდივარ','Join'),'primary',()=>respond('accepted'));
      act(t('ვერ მივდივარ','Decline invitation'),'secondary',()=>respond('declined'));
    }else if(req.outing_participant&&plan?.guide?.group_chat_started&&['accepted','completed'].includes(req.status)){
      act(t('ჯგუფური ჩატი','Group chat'),'primary',()=>leave(()=>window.openChatModal?.('group:'+plan.guide.id)));
    }else if(req.outing_readonly)footer.append(node('p','mission-detail-footer-note',req.outing_participant?t('მეგზურის მოთხოვნას გასვლის ორგანიზატორი მართავს','The organizer manages the companion request'):label(req.status)));
    else if(!viewer)act(t('შესვლა დახმარების შესათავაზებლად','Sign in to offer help'),'primary',()=>{pendingAuth=String(req.id);leave(()=>window.openAuthModal?.());});
    else if(owner&&req.status==='offered'){
      act('✓ '+t('დათანხმება','Accept offer'),'primary',()=>window.confirmOffer?.(String(req.id)));
      act(t('უარყოფა','Decline'),'secondary',()=>window.declineOffer?.(String(req.id)));
    }else if(volunteer&&!owner&&req.status==='pending')act(t('დახმარების შეთავაზება','Offer help'),'primary',()=>{window.missionDetailOfferReturn=String(req.id);leave(()=>window.openAcceptRequestModal?.(String(req.id)));});
    else if((owner||guide)&&['accepted','confirmed'].includes(req.status)){
      footer.classList.add('has-contact-actions');
      act(t('ჩატი','Chat'),'secondary chat',()=>leave(()=>window.openChatModal?.(String(req.id))));
      const dial=String(owner?req.volunteer_phone||'':req.user_phone||'').replace(/[^+\d]/g,''),phone=/\d{3}/.test(dial)?dial:'';
      const call=node(phone?'a':'button','mission-detail-action secondary call');call.setAttribute('aria-label',t('დარეკვა','Call'));call.title=t('დარეკვა','Call');call.insertAdjacentHTML('afterbegin',callIcon);
      if(phone)call.href='tel:'+phone;else{call.type='button';call.disabled=true;call.title=t('ტელეფონის ნომერი მითითებული არ არის','No phone number provided');}footer.append(call);
      if(owner&&completionAvailable(req))act(t('დასრულება','Complete'),'primary',()=>window.confirmCompleteRequest?.(String(req.id)));
    }else if(owner&&req.status==='pending')footer.append(node('p','mission-detail-footer-note',t('მეგზურის მოძიება მიმდინარეობს','Finding a companion')));
    else if(owner&&req.status==='completed'&&!Number(req.rating)&&req.volunteer_id)act(t('მეგზურის შეფასება','Rate companion'),'secondary',()=>leave(()=>window.openVolunteerReviewModal?.(String(req.id),String(req.volunteer_id))));
    else footer.append(node('p','mission-detail-footer-note',guide&&req.status==='offered'?t('შეთავაზება გაგზავნილია — ელოდება პასუხს','Offer sent — awaiting a response'):label(req.status)));
    const acceptedCompanions=plan?.members?.some(member=>member.status==='accepted');
    const groupStarted=plan?.guide?.group_chat_started;
    if(!expiredUnassigned&&(owner||guide)&&acceptedCompanions&&(req.status==='accepted'&&(owner||groupStarted)||req.status==='completed'&&groupStarted)){
      const group=node('button','mission-detail-action secondary',groupStarted?t('ჯგუფური ჩატი','Group chat'):t('ჯგუფური ჩატის დაწყება','Start group chat'));
      group.type='button';
      group.dataset.outingGroupChat=req.id;
      if(!groupStarted)group.dataset.outingGroupStart='1';
      footer.append(group);
    }
    if(!req.outing_readonly&&guide&&!owner&&req.status==='offered')act(t('შეთავაზების მოხსნა','Withdraw offer'),'cancel',()=>cancelMission(req,true));
    else if(!req.outing_readonly&&(owner||guide)&&['pending','offered','accepted','confirmed'].includes(req.status))act(t('გაუქმება','Cancel'),'cancel',()=>cancelMission(req));
    if((owner||guide)&&req.status==='offered'){const hint=node('p','mission-detail-footer-note',t('ჩატი დადასტურების შემდეგ გახდება ხელმისაწვდომი','Chat becomes available after confirmation'));footer.append(hint);}
  }
  async function itinerary(req,state){
    if(!req.outing_id&&!(req.outing_stops||[]).length&&!req.place_id)return req;
    const stamp=Date.now(),who=identity();
    if(state.itineraryCache?.owner===who&&state.itineraryCache.expires>stamp){
      const cached=state.itineraryCache.data;
      return req.outing_plan&&cached.outing_plan?{...req,outing_plan:{...req.outing_plan,stops:cached.outing_plan.stops}}:{...req,...cached};
    }
    const planResponse=req.outing_plan?Promise.resolve({ok:true,plan:req.outing_plan})
      :req.outing_id&&who?fetch('/outing-api.php?id='+encodeURIComponent(req.outing_id),{credentials:'same-origin',cache:'no-store'}).then(async r=>r.ok?await r.json():null).catch(()=>null):Promise.resolve(null);
    const coversResponse=fetch('/api/v1/place-photos/?covers=1',{credentials:'same-origin'}).then(async r=>r.ok?await r.json():null).catch(()=>null);
    const [result,images]=await Promise.all([planResponse,coversResponse]);
    const plan=result?.ok&&result.plan?result.plan:null;
    const storedStops=plan?.stops||req.outing_stops||[];
    const stops=storedStops.length?storedStops:(!req.is_outing&&req.place_id?[{place_id:req.place_id}]:[]);
    const enriched=await Promise.all(stops.map(async stop=>{
      const id=String(stop.place_id||''),existing=typeof places!=='undefined'&&Array.isArray(places)?places.find(p=>String(p.id)===id):null;
      const place=existing||await (/^\d{1,20}$/.test(id)?fetch('/place-current.php?id='+encodeURIComponent(id),{credentials:'same-origin',cache:'no-store'}).then(async r=>r.ok?(await r.json()).place:null).catch(()=>null):Promise.resolve(null));
      return {...stop,place:place||{},photo:images?.covers?.[id]||place?.venuePhotoUrl||''};
    }));
    const data=plan?{outing_plan:{...plan,stops:enriched}}:{outing_stops:enriched};
    if(active===state&&identity()===who)state.itineraryCache={owner:who,expires:stamp+30000,data};
    return {...req,...data};
  }
  function missionDisplayFingerprint(req){
    const keys=['status','request_code','requester_id','requester_profile_public','volunteer_id','user_name','user_avatar','user_phone','volunteer_name','volunteer_avatar','volunteer_phone','assistance_type','meeting_point','date_time','end_time','hours_calculated','contact_method','communication_language','wheelchair_type','adapted_vehicle','assistance_animal','sign_language','time_flexibility','urgency','requester_confirmed_complete','volunteer_confirmed_complete','rating','lng','lat','start_lng','start_lat'];
    const visible=Object.fromEntries(keys.map(key=>[key,req[key]??null])),plan=req.outing_plan;
    visible.title=window.volunteerRequestTitle?.(req)||req.place_title||'';visible.note=personalMissionNote(req);
    visible.profile=window.renderRequesterProfileNeeds?.(req)||'';visible.profileNote=req.requester_profile_needs?.special_notes||'';
    visible.stops=(plan?.stops||req.outing_stops||[]).map(stop=>{const place=stop.place||{};return [stop.place_id,stop.minutes,stop.photo,stop.titleGE,stop.title,stop.place_title,stop.address,stop.lng,stop.lat,place.titleGE,place.titleEN,place.addressGE,place.addressEN,place.lng,place.lat,place.features,place.accessProfile,place.googleAccessibility];});
    visible.plan=plan?[plan.notes,plan.details?.start_time,plan.details?.guide_scope,plan.details?.guide_note,plan.guide?.group_chat_started,(plan.members||[]).map(member=>[member.id,member.name,member.status])]:null;
    return JSON.stringify([visible,completionAvailable(req)]);
  }
  async function refresh(){
    if(!active)return;const state=active,stamp=++generation,owner=identity();
    if(state.identity!==owner){clearMissionMap(state);state.panel.replaceChildren(node('p','mission-detail-loading',t('იტვირთება…','Loading…')));state.identity=owner;state.fingerprint='';}
    let record;
    if(/^plan_[a-f0-9]{32}$/.test(state.id))record=await window.loadOutingMissionDetail(state.id.slice(5));
    else{
      const response=await fetch('/get_requests.php?feed=detail'+(owner?'&mission_link=1':'')+'&id='+encodeURIComponent(state.id),{credentials:'same-origin',cache:'no-store'}),data=await response.json();
      if(!response.ok||!data.success||!data.request)throw Error(data.error||t('განაცხადი ვერ ჩაიტვირთა','Could not load request'));
      record=data.request;
    }
    if(active!==state||stamp!==generation||identity()!==owner)return;
    if(String(record.id)!==state.id)throw Error(t('განაცხადი ვერ მოიძებნა','Request not found'));
    const request=await itinerary(record,state);if(active!==state||stamp!==generation||identity()!==owner)return;
    const fingerprint=missionDisplayFingerprint(request);
    if(state.fingerprint===fingerprint){showMissionMap(request,state);return;}
    const previousStatus=state.request?.status,top=state.panel.querySelector('.mission-detail-body')?.scrollTop||0;
    render(request);showMissionMap(request,state);state.fingerprint=fingerprint;state.panel.querySelector('.mission-detail-body').scrollTop=top;
    if(state.source==='mine'&&previousStatus&&previousStatus!==record.status)Promise.resolve(window.refreshOutingProfileInvites?.()).catch(()=>{});
  }
  window.openMissionDetail=async function(id,options={}){
    const next=String(id||'');if(!next)return;if(active?.id===next){try{await refresh();}catch(e){window.showToast?.(e.message,'error');}return;}
    if(active)dismiss(true);window.clearActiveRoute?.();
    window.closePlaceDetails?.();window.closeMobileVolunteerPreview?.();document.querySelector('.imv-notification-panel[open]')?.close();if(typeof activePopup!=='undefined'&&activePopup)activePopup.remove();
    const mobile=innerWidth<=768,host=mobile?document.body:document.querySelector('.desktop-left-column');if(!host)return;
    const panel=node('section','mission-detail-panel');panel.setAttribute('aria-label',t('განაცხადის დეტალები','Request details'));panel.setAttribute('role','region');panel.tabIndex=-1;
    const url=location.href,historyState=history.state,scrolls=capture(),wasClosed=!mobile&&host.classList.contains('drawer-closed'),returnFocus=document.activeElement;
    const inert=[...document.querySelectorAll('.desktop-left-column>.drawer-view,#mobile-missions-modal.active')].map(el=>({el,inert:el.inert}));for(const x of inert)x.el.inert=true;
    active={id:next,entry:Date.now().toString(36)+'-'+(++entrySequence),panel,host:mobile?null:host,column:document.querySelector('.desktop-left-column'),url,historyState,scrolls,wasClosed,returnFocus,inert,identity:identity(),source:options.source||'discovery',pushed:true};
    if(!mobile){host.classList.remove('drawer-closed');host.classList.add('mission-detail-host');}host.append(panel);document.body.classList.add('mission-detail-open');
    const nextUrl=new URL(location.href);nextUrl.searchParams.set('mission',next);history.pushState({...historyState,imvMissionDetail:next,imvMissionEntry:active.entry},'',nextUrl);
    panel.append(node('p','mission-detail-loading',t('იტვირთება…','Loading…')));
    try{await refresh();panel.focus({preventScroll:true});}catch(error){panel.replaceChildren(button(t('უკან','Back'),'back',back),node('p','mission-detail-error',error.message));}
  };
  window.closeMissionDetail=()=>dismiss(true);
  window.addEventListener('resize',()=>{if(!active)return;const host=innerWidth<=768?document.body:document.querySelector('.desktop-left-column');if(!host||host===active.panel.parentElement)return;active.host?.classList.remove('mission-detail-host');active.host=host===document.body?null:host;if(active.host){active.host.classList.remove('drawer-closed');active.host.classList.add('mission-detail-host');}host.append(active.panel);});
  const originalProfileUI=window.updateAuthProfileUI;
  if(typeof originalProfileUI==='function')window.updateAuthProfileUI=function(...args){const result=originalProfileUI.apply(this,args);if(active&&active.identity!==identity()){active.panel.replaceChildren(node('p','mission-detail-loading',t('იტვირთება…','Loading…')));refresh().catch(()=>dismiss(true));}if(pendingAuth&&identity()){const id=pendingAuth;pendingAuth='';window.openMissionDetail(id);}return result;};
  window.addEventListener('popstate',event=>{if(active&&!currentEntry(active)){if(location.href===active.url)event.stopImmediatePropagation();dismiss();}},true);
  document.addEventListener('click',event=>{if(active&&!active.panel.contains(event.target)&&event.target.closest('.apple-rail-item,.mobile-nav-item,[data-notification-center]'))dismiss(true);},true);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&active&&!document.querySelector('.custom-confirm-overlay')){event.preventDefault();back();}});
  document.addEventListener('visibilitychange',()=>{if(active&&!document.hidden)refresh().catch(error=>{dismiss(true);window.showToast?.(error.message,'error');});});
  setInterval(()=>{const who=identity();if(pendingAuth&&who&&who!==lastIdentity){const id=pendingAuth;pendingAuth='';window.openMissionDetail(id);}lastIdentity=who;if(active&&!active.busy&&!document.hidden)refresh().catch(error=>{dismiss(true);window.showToast?.(error.message,'error');});},10000);
})();
