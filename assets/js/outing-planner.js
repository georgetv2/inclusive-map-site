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
    if (days === 0) return t('დღეს','Today');
    if (en) return new Intl.RelativeTimeFormat('en', {numeric:'always'}).format(days,'day');
    return days > 0 ? days+' დღეში' : Math.abs(days)+' დღის წინ';
  }
  let focusedMissionId='',focusedMissionOwner='';
  window.compactMissionCards=function(container,requests=[]){
    if(!container)return;
    container.querySelectorAll('.cabinet-mission-card,.drawer-mission-card').forEach((card,index)=>{
      if(card.classList.contains('mission-compact'))return;
      const title=card.querySelector('.drawer-mission-place-row')||card.querySelector('h5,h4');
      if(!title)return;
      const req=requests[index]||{};card.dataset.missionDate=String(req.date_time||req.outing_plan?.visit_date||'').slice(0,10);
      if(req.status==='friends')card.dataset.missionInvitation='';
      if(isTourMission(req)){
        const heading=title.querySelector('h4,h5')||title;
        if(typeof window.volunteerRequestTitle==='function')heading.textContent=window.volunteerRequestTitle({...req,is_tour:true});
        const symbol=document.createElement('span');symbol.className='mission-tour-icon';symbol.innerHTML=icon('route');heading.prepend(symbol);
      }
      const head=document.createElement('div');head.className='mission-compact-heading';head.appendChild(title);
      const code=card.querySelector('[data-mission-link]');
      if(code)head.appendChild(code);
      else if(req.request_code){const text=document.createElement('span');text.className='mission-compact-code';text.textContent=req.request_code;head.appendChild(text);}
      const actions=document.createElement('div');actions.className='mission-compact-actions'+(card.querySelector('.mission-tour-actions')?' mission-tour-actions':'');
      card.querySelectorAll('button').forEach(button=>actions.appendChild(button));
      actions.querySelectorAll('.outing-mission-link').forEach(button=>button.remove());
      const volunteer=typeof currentUser!=='undefined'&&currentUser?.role==='volunteer';
      const partnerName=req.outing_participant?req.outing_plan?.organizer_name:volunteer?req.user_name:req.volunteer_name;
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
        const photo=String((req.outing_participant?req.outing_plan?.organizer_avatar:volunteer?req.user_avatar:req.volunteer_avatar)||'');
        avatar.src=/^(https?:\/\/|\/(?!\/))/i.test(photo)?photo:'/images/default-avatar.svg';
        avatar.onerror=()=>{avatar.onerror=null;avatar.src='/images/default-avatar.svg';};
        const name=document.createElement('span');name.className='mission-compact-partner-name';name.textContent=req.status==='friends'
          ? t('დაგპატიჟა: ','Invited by: ')+(partnerName||t('მეგობარი','Friend'))
          : partnerName||(volunteer?t('მომხმარებელი','Member'):t('მოხალისე','Volunteer'));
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
      const details=document.createElement('div');details.className='mission-compact-details';details.dataset.missionId=String(req.id||'');
      const summary=document.createElement('div'),summaryLabel=document.createElement('span');summary.className='mission-list-summary';summaryLabel.className='mission-compact-detail-label';summaryLabel.textContent=t('დეტალები','Details');summary.appendChild(summaryLabel);
      const scheduledEnd = window.imvMissionScheduledEnd?.(req);
      const awaitingCompletion = ['accepted','confirmed'].includes(req.status) && Number.isFinite(scheduledEnd) && Date.now() >= scheduledEnd;
      const when = awaitingCompletion ? t('დასრულებას ელოდება','Awaiting completion') : compactMissionDate(req);
      if(when){const date=document.createElement('span');date.className='mission-compact-date';date.textContent=when;summary.appendChild(date);}details.appendChild(summary);
      const body=document.createElement('div');body.className='mission-compact-body';
      while(card.firstChild)body.appendChild(card.firstChild);
      actions.querySelectorAll('button[data-outing-delete],button[onclick^="deleteRequest("]').forEach(button=>{button.classList.add('mission-compact-delete');body.appendChild(button);});
      if(req.status==='completed')Array.from(actions.querySelectorAll('button')).filter(button=>button.disabled||button.classList.contains('vr-link')).forEach(button=>body.appendChild(button));
      const sourceFacts=body.querySelector('.drawer-mission-details:not(.mission-outing-info),.cabinet-mission-details');
      if(sourceFacts){
        const facts=document.createElement('dl');facts.className='mission-compact-facts';
        sourceFacts.querySelectorAll('.drawer-mission-detail-row,.cabinet-mission-detail').forEach(row=>{
          const label=row.querySelector('.drawer-detail-label,.cabinet-mission-label'),value=row.querySelector('.drawer-detail-text,.cabinet-mission-value');
          if(!label||!value)return;
          const cell=document.createElement('div'),term=document.createElement('dt'),answer=document.createElement('dd');
          term.textContent=label.textContent.replace(/:\s*$/,'');answer.textContent=value.textContent;cell.append(term,answer);facts.append(cell);
        });
        if(facts.children.length){
          const note=sourceFacts.querySelector('.drawer-mission-comment-box');
          sourceFacts.replaceWith(facts);if(note){note.classList.add('mission-compact-note');facts.after(note);}
        }
      }
      details.appendChild(body);
      if(partnerId)details.querySelectorAll('.drawer-mission-counterpart,[onclick^="openPublicProfile("]').forEach(row=>{
        row.removeAttribute('onclick');row.setAttribute('role','button');row.tabIndex=0;
        row.addEventListener('click',openPartner);
        row.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openPartner();}});
      });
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
      const respondingToOffer=req.status==='offered'&&!volunteer;
      if(respondingToOffer)card.classList.add('mission-awaiting-response');
      if(req.status==='friends')card.classList.add('mission-awaiting-response');
      if(partnerRow)meta.appendChild(partnerRow);
      if (req.completion_reason === 'no_volunteer') {
        const outcome = document.createElement('span');
        outcome.className = 'mission-pending-status';
        outcome.textContent = t('მოხალისე ვერ დაინიშნა', 'No volunteer was assigned');
        meta.appendChild(outcome);
      }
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
        chat.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();});actions.appendChild(chat);
      }
      summary.prepend(head);
      const companions=req.outing_plan?.members?.filter(member=>['pending','accepted'].includes(member.status))||[];
      if(req.with_friends||req.outing_participant||companions.length){
        const badge=document.createElement('span');
        badge.className='mission-group-badge';
        const names=req.outing_participant
          ? [req.outing_plan?.organizer_name,...companions.filter(member=>member.id!==currentUser?.id&&member.status==='accepted').map(member=>member.name)]
          : companions.length?companions.map(member=>member.name):req.companion_names;
        badge.innerHTML=friendsMissionIcon;
        badge.append(window.missionCompanionLabel(req,names));
        summary.appendChild(badge);
      }
      summary.appendChild(meta);
      const listCode=head.querySelector('[data-mission-link],.mission-compact-code');if(listCode)meta.append(listCode);
      body.appendChild(actions);
      body.hidden=true;
      summary.querySelectorAll('.mission-compact-partner-profile').forEach(button=>{const name=document.createElement('span');name.className='mission-compact-partner-name';name.textContent=button.textContent;button.replaceWith(name);});
      const openDetail=()=>window.openMissionDetail?.(String(req.id),{source:'mine',request:req});
      summary.tabIndex=0;summary.setAttribute('role','button');summary.setAttribute('aria-label',t('განაცხადის დეტალები: ','Request details: ')+title.textContent);
      card.addEventListener('click',event=>{if(event.target.closest('a,button'))return;openDetail();});
      summary.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openDetail();}});
      card.classList.add('mission-compact','mission-two-line');card.classList.toggle('mission-linked',focusedMissionId===String(req.id)&&focusedMissionOwner===String(currentUser?.id));card.appendChild(details);
      const viewer=typeof currentUser!=='undefined'?String(currentUser?.id||''):'';
      if(viewer&&['accepted','confirmed'].includes(req.status)&&[req.requester_id,req.volunteer_id].some(id=>String(id)===viewer)){
        const quick=document.createElement('div');quick.className='mission-list-actions';
        const info=document.createElement('div');info.className='mission-list-meeting';
        const location=document.createElement('span');location.className='mission-list-meeting-place';location.textContent=req.meeting_point||t('შეხვედრის ადგილი მითითებული არ არის','Meeting point not provided');location.title=location.textContent;info.append(location);
        const when=document.createElement('time');when.className='mission-list-meeting-time';
        const rawDate=String(req.date_time||''),day=rawDate.match(/^\d{4}-\d{2}-\d{2}/)?.[0],clock=String(req.start_time||rawDate.match(/\d{2}:\d{2}/)?.[0]||'').slice(0,5);
        if(day){const date=new Date(day+'T12:00:00+04:00');when.textContent=Number.isFinite(date.getTime())?new Intl.DateTimeFormat(en?'en-GB':'ka-GE',{day:'numeric',month:'short',timeZone:'Asia/Tbilisi'}).format(date):day;if(clock)when.textContent+=' · '+clock;when.dateTime=day+(clock?'T'+clock+':00+04:00':'');}
        else when.textContent=t('დრო შეთანხმებით','Time to be agreed');
        info.append(when);quick.append(info);

        const chat=document.createElement('button');chat.type='button';chat.className='mission-list-icon-action';chat.setAttribute('aria-label',t('ჩატის გახსნა','Open chat'));chat.title=t('ჩატი','Chat');
        chat.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a3 3 0 0 1-3 3H7l-4 3V5a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v10Z"/><path d="M7 8h10M7 12h6"/></svg>';
        chat.onclick=event=>{event.stopPropagation();window.openChatModal?.(String(req.id));};quick.append(chat);
        const raw=String(String(req.requester_id)===viewer?req.volunteer_phone||'':req.user_phone||''),dial=raw.replace(/[^+\d]/g,''),phone=/\d{3}/.test(dial)?dial:'';
        const call=document.createElement(phone?'a':'button');call.className='mission-list-icon-action';call.setAttribute('aria-label',phone?t('დარეკვა','Call'):t('ტელეფონის ნომერი მითითებული არ არის','No phone number provided'));call.title=call.getAttribute('aria-label');
        call.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4c-1 5-8 2-12-2S1 4 5 3Z"/></svg>';
        if(phone)call.href='tel:'+phone;else{call.type='button';call.disabled=true;}call.addEventListener('click',event=>event.stopPropagation());quick.append(call);card.append(quick);
      }
    });
    container.querySelectorAll('.imv-mission-date-group').forEach(el=>el.remove());
    const today=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Tbilisi'}).formatToParts(new Date());const part=k=>today.find(p=>p.type===k).value,todayKey=part('year')+'-'+part('month')+'-'+part('day');
    const invitations=[...container.querySelectorAll('.mission-compact[data-mission-invitation]')];
    if(invitations.length&&!container.querySelector('.mission-invitations')){
      const section=document.createElement('section');section.className='mission-invitations';
      const heading=document.createElement('h4');heading.className='mission-invitations-heading';heading.textContent=t('მეგობრების მოწვევები','Invitations from friends');
      section.append(heading,...invitations);container.prepend(section);
    }
    const parents=new Map();container.querySelectorAll('.mission-compact:not([data-mission-invitation])').forEach(card=>{if(!parents.has(card.parentElement))parents.set(card.parentElement,[]);parents.get(card.parentElement).push(card);});
    const groupRank=day=>!/^\d{4}-\d{2}-\d{2}$/.test(day)?3:day===todayKey?0:day>todayKey?1:2;
    for(const [parent,cards]of parents){const anchor=cards.at(-1).nextSibling;cards.sort((a,b)=>{const x=a.dataset.missionDate||'',y=b.dataset.missionDate||'',rank=groupRank(x)-groupRank(y);return rank||(groupRank(x)===2?y.localeCompare(x):x.localeCompare(y));});for(const card of cards)parent.insertBefore(card,anchor);}
    let previous='';container.querySelectorAll('.mission-compact:not([data-mission-invitation])').forEach(card=>{const day=card.dataset.missionDate;const group=!/^\d{4}-\d{2}-\d{2}$/.test(day)?'undated':day===todayKey?'today':day>todayKey?'upcoming':'past';if(group!==previous){const heading=document.createElement('h4');heading.className='imv-mission-date-group';heading.textContent=group==='today'?t('დღეს','Today'):group==='upcoming'?t('მომავალი','Upcoming'):group==='past'?t('წინა მისიები','Past missions'):t('თარიღის გარეშე','No date');card.before(heading);previous=group;}});
  };
  const cityNames={Tbilisi:'თბილისი',Batumi:'ბათუმი',Kutaisi:'ქუთაისი',Rustavi:'რუსთავი',Gori:'გორი',Telavi:'თელავი',Borjomi:'ბორჯომი',Poti:'ფოთი',Ureki:'ურეკი',Shekvetili:'შეკვეთილი',Tskaltubo:'წყალტუბო'};
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths={wheelchair:'M12 5a2 2 0 1 0-4 0 2 2 0 0 0 4 0M10 7v7h6l3 6M10 10h6M7 12a5 5 0 1 0 7 7',toilet:'M7 3h10v6H7zM6 9h12a5 5 0 0 1-5 5v5h4v2H7v-2h4v-5a5 5 0 0 1-5-5Z',eye:'M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',ear:'M8 8a5 5 0 0 1 10 0c0 4-5 5-5 8 0 4-5 5-6 1M11 8a2 2 0 0 1 4 0c0 2-3 3-3 5',route:'M4 5a2 2 0 1 0 0 .1M20 19a2 2 0 1 0 0 .1M6 5h9a4 4 0 0 1 0 8H9a4 4 0 0 0 0 8h9',plus:'M12 5v14M5 12h14',close:'m6 6 12 12M18 6 6 18',back:'m14 5-7 7 7 7M7 12h13',up:'m6 15 6-6 6 6',down:'m6 9 6 6 6-6',save:'M5 3h12l4 4v14H3V3h2M7 3v6h10V3M7 21v-8h10v8',share:'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM9 11l6-5M9 13l6 5',pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',search:'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',check:'m5 12 4 4L19 6',info:'M12 11v6M12 7h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',clock:'M12 7v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',heart:'M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-5 5 3 11 8 15 5-4 13-10 8-15Z'};
  const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.route}"/></svg>`;
  const labels={wheelchair:t('ეტლით ხელმისაწვდომობა','Wheelchair access'),toilet:t('ადაპტირებული საპირფარეშო','Accessible toilet'),parking:t('შშმ პარკინგი','Accessible parking'),visually_impaired:t('მხედველობის მხარდაჭერა','Vision support'),hearing_impaired:t('სმენის მხარდაჭერა','Hearing support')};
  let markers=[],mapStops=[];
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
    stops.forEach((p,index)=>{if(p.lng===null||p.lat===null||p.lng===''||p.lat==='')return;const lng=Number(p.lng),lat=Number(p.lat);if(!Number.isFinite(lng)||!Number.isFinite(lat)||Math.abs(lng)>180||Math.abs(lat)>90)return;coords.push([lng,lat]);const btn=document.createElement('button');btn.className='outing-map-pin';btn.textContent=index+1;btn.title=p.titleGE||p.titleEN;btn.setAttribute('aria-label',(index+1)+'. '+btn.title);btn.onclick=event=>{if(window.companionMapPickActive){event.stopPropagation();window.selectCompanionPlaceFromMap?.(Number(p.id));return;}if(!outingWorkspace?.isPicking()){if(p.tourism_id)window.openTourismPlaceById?.(p.tourism_id);else openPlaceDetails(Number(p.id));}};markers.push(new mapboxgl.Marker({element:btn}).setLngLat([lng,lat]).addTo(map));});
    if(map.isStyleLoaded()||map.getSource('outing-order')){
      const data={type:'FeatureCollection',features:[]};
      if(!map.getSource('outing-order'))map.addSource('outing-order',{type:'geojson',data});else map.getSource('outing-order').setData(data);
      if(!map.getLayer('outing-order-line'))map.addLayer({id:'outing-order-line',type:'line',source:'outing-order',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#e8560c','line-width':3,'line-opacity':.85}});
      if(!map.hasImage('outing-direction-arrow')){
        const canvas=document.createElement('canvas');canvas.width=24;canvas.height=24;const ctx=canvas.getContext('2d');ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(8,5);ctx.lineTo(16,12);ctx.lineTo(8,19);ctx.strokeStyle='#fff';ctx.lineWidth=7;ctx.stroke();ctx.strokeStyle='#e8560c';ctx.lineWidth=4;ctx.stroke();map.addImage('outing-direction-arrow',ctx.getImageData(0,0,24,24));
      }
      if(!map.getLayer('outing-order-arrows'))map.addLayer({id:'outing-order-arrows',type:'symbol',source:'outing-order',layout:{'symbol-placement':'line','symbol-spacing':65,'icon-image':'outing-direction-arrow','icon-size':.8,'icon-rotation-alignment':'map','icon-keep-upright':false,'icon-allow-overlap':true,'icon-ignore-placement':true}});
      updateOutingRoadRoute(coords);
    }
    if(fit&&coords.length){const bounds=coords.reduce((b,c)=>b.extend(c),new mapboxgl.LngLatBounds(coords[0],coords[0]));map.fitBounds(bounds,{padding:60,maxZoom:15,duration:500});}
  }
  const workspaceUrl=document.currentScript.dataset.workspace || '/assets/js/outing-workspace.js';
  let outingWorkspace,workspaceLoad;
  function loadOutingWorkspace(){
    if(!workspaceLoad)workspaceLoad=import(workspaceUrl).then(({createOutingWorkspace})=>{
      outingWorkspace=createOutingWorkspace({en,t,esc,icon,cityNames,labels,clearMap,showMap,getMapStops:()=>mapStops});
      return outingWorkspace;
    }).catch(error=>{
      workspaceLoad=null;
      if(typeof showToast==='function')showToast(t('გეგმები ვერ ჩაიტვირთა. სცადე ხელახლა.','Could not load plans. Please try again.'),'error');
      console.error(error);
      return null;
    });
    return workspaceLoad;
  }
  window.openOutingPlanner=async (...args)=>(await loadOutingWorkspace())?.openPlanner(...args);
  window.openOutingPlanById=async id=>(await loadOutingWorkspace())?.openPlanById(id);
  // Route plans and accepted invitations use the same mission feed and cards.
  let missionSnapshot = null;
  const missionFeedFingerprints=new Map();
  const missionStatus = plan => {
    if(!plan.guide?.id)return null;
    const status=plan.guide.status;
    if (status === 'expired_unassigned') return 'completed';
    if(['confirmed','in_progress'].includes(status))return 'accepted';
    return ['pending','offered','accepted','completed','cancelled'].includes(status)?status:null;
  };
  const isTourMission = req => !!(req.is_tour||req.outing_plan?.details?.tourism||(req.outing_plan?.stops||req.outing_stops||[]).some(stop=>stop.tourism_id));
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
    for(const prefix of ['drawer-subfilter-','cabinet-subfilter-','sidebar-subitem-']){
      const original=document.getElementById(prefix+'completed');if(!original)continue;
      let tab=document.getElementById(prefix+'cancelled');if(!tab){tab=document.createElement('button');tab.type='button';tab.id=prefix+'cancelled';tab.className=original.className;tab.style.cssText=original.style.cssText;tab.setAttribute('onclick',(original.getAttribute('onclick')||'').replaceAll('completed','cancelled'));original.after(tab);}
      if(counts.cancelled!==undefined)tab.dataset.count=String(counts.cancelled);
      const label = tab.querySelector('.drawer-status-tab-label');
      if (label) {
        label.textContent = t('გაუქმებული','Cancelled');
        const badge = tab.querySelector('.drawer-tab-badge');
        if (badge && counts.cancelled !== undefined) badge.textContent = counts.cancelled;
      } else {
        tab.textContent = t('გაუქმებული','Cancelled') + (tab.dataset.count ? ' (' + tab.dataset.count + ')' : '');
      }
      tab.classList.toggle('active', window.cabinetMissionsSubFilter === 'cancelled');
      tab.style.display = 'inline-flex';
      if(prefix==='cabinet-subfilter-'){tab.style.background=window.cabinetMissionsSubFilter==='cancelled'?'var(--palette-ink)':'var(--palette-surface)';tab.style.color=window.cabinetMissionsSubFilter==='cancelled'?'var(--palette-paper)':'var(--palette-ink)';}
    }


  }
  function planMission(plan,status,participant) {
    const d=plan.details||{};
    return {
      id:'plan_'+plan.id, requester_id:participant?'':currentUser.id, status,
      completion_reason:plan.guide?.status==='expired_unassigned'?'no_volunteer':null,
      user_name:participant?plan.organizer_name:'', user_avatar:participant?plan.organizer_avatar:'',
      place_id:plan.stops[0]?.place_id||0, place_title:plan.guide?.display_title||plan.title, meeting_point:esc(d.meeting_point||''),
      date_time:[plan.visit_date,d.start_time].filter(Boolean).join(' '), start_time:d.start_time||'',
      start_lat:d.meeting_lat, start_lng:d.meeting_lng, assistance_type:d.type||'social',
      contact_method:d.contact||'', communication_language:d.language||'ka', wheelchair_type:d.wheelchair||'none',
      adapted_vehicle:d.vehicle||'no', assistance_animal:d.animal||'no', sign_language:d.sign||'no',
      urgency:d.urgency||'', time_flexibility:d['time-flexibility']||'',
      hours_calculated:(d.guide_minutes||(plan.stops||[]).reduce((n,stop)=>n+Number(stop.minutes||30),0))/60,
      timestamp:Number(plan.guide?.timestamp)||(Date.parse((plan.created_at||'').replace(' ','T')+'+04:00')/1000)||0,
      is_tour:!!d.tourism, outing_id:plan.id, outing_stops:plan.stops, outing_readonly:true,
      outing_participant:participant, outing_plan:plan, request_code:plan.guide?.request_code||plan.tour_code||''
    };
  }
  window.loadOutingMissionDetail=async function(id){
    const response=await fetch('/outing-api.php?id='+encodeURIComponent(id),{cache:'no-store'}),data=await response.json();
    const plan=data.plan;
    if(!response.ok||!data.ok||!plan||(!plan.can_edit&&!['pending','accepted'].includes(plan.my_status)))
      throw Error(data.error||t('მოწვევა ვერ მოიძებნა.','Invitation not found.'));
    const participant=['pending','accepted'].includes(plan.my_status);
    const status=plan.my_status==='pending'?'friends':missionStatus(plan)||'pending';
    return {...planMission(plan,status,participant),requester_id:participant?'':currentUser.id,
      meeting_point:plan.details?.meeting_point||'',place_title:participant?(plan.guide?.display_title||plan.title):plan.title};
  };
  window.respondToOutingInvitation=async function(id,status){
    const snapshot=await loadMissionPlans();
    const response=await fetch('/outing-api.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'respond',id,status,csrf:snapshot.csrf})});
    const data=await response.json();
    if(!response.ok||!data.ok)throw Error(data.error||t('სცადე ხელახლა.','Please try again.'));
    missionSnapshot=null;
    const updated=await loadMissionPlans(true),plan=updated.invitations.find(p=>p.id===id);
    window.cabinetMissionsSubFilter=status==='accepted'?({accepted:'active',offered:'offered',completed:'completed',pending:'pending'}[missionStatus(plan||{})]||'pending'):'pending';
    showToast(status==='accepted'?t('მოწვევა დადასტურებულია — მისია შესაბამის სტატუსში გადავიდა.','Invitation confirmed — the mission moved to its status.'):t('მოწვევაზე უარი დაფიქსირდა.','Invitation declined.'),'success');
  };
  const missionToday = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Tbilisi', year:'numeric', month:'2-digit', day:'2-digit'});
  function missionTimelineStatus(row){
    if (!['accepted','confirmed'].includes(row.status)) return row.status;
    const date = String(row.date_time || '').match(/^\d{4}-\d{2}-\d{2}/)?.[0];
    return date && date < missionToday.format(new Date()) ? 'past' : 'accepted';
  }
  window.loadOutingMissionFeed=async function(params,key){
    const originalMissionFeed=window.loadIncrementalFeed,url='/get_requests.php';
    if(typeof currentUser==='undefined'||!currentUser?.id)return originalMissionFeed(url,params,key);
    const requester=currentUser.role==='requester';
    const identity=String(currentUser.id);
    const focus=focusedMissionOwner===identity?focusedMissionId:'';
    const feedParams=params.feed==='mine'?{...params,timeline:1,...(focus?{focus}:{})}:params;
    const [feed,plans]=await Promise.all([originalMissionFeed(url,feedParams,key),loadMissionPlans()]);
    if(String(currentUser?.id)!==identity)throw Error(t('გთხოვთ ხელახლა გახსნათ პროფილი.','Please reopen your profile.'));
    const counts={...feed.counts},extra=[];
    for(const plan of requester?plans.invitations:[]){
      const status=missionStatus(plan);
      if(plan.my_status==='pending'&&!['cancelled','completed'].includes(status)&&(status||!plan.details?.tourism)){
        extra.push(planMission(plan,'friends',true));
      }else if(plan.my_status==='accepted'&&status){
        extra.push(planMission(plan,status,true));
      }
    }
    const byGuide=new Map(plans.mine.filter(p=>p.guide?.id).map(p=>[String(p.guide.id),p]));
    const rows=feed.rows.map(row=>byGuide.has(String(row.id))?{...row,outing_plan:byGuide.get(String(row.id))}:row);
    // Show the organizer's saved mission while invited friends are still responding.
    const waitingPlans=plans.mine.filter(plan=>plan.guide?.waiting_for_members&&missionStatus(plan)==='pending');
    counts.pending=Math.max(counts.pending||0,waitingPlans.length);
    if(!params.status||params.status==='pending')for(const plan of waitingPlans){
      if(!rows.some(row=>String(row.id)===String(plan.guide.id)||row.outing_id===plan.id))rows.push({...planMission(plan,'pending',false),id:plan.guide.id});
    }
    for(const row of extra){
      const status=row.status==='friends'?'pending':missionTimelineStatus(row);
      counts[status]=(counts[status]||0)+1;
      if(!params.status||params.status===status)rows.push(row);
    }
    rows.sort((a,b)=>Number(b.status==='friends')-Number(a.status==='friends')||(b.timestamp||0)-(a.timestamp||0));const limit=Number(params.limit)||30;
    ensureOutingMissionTabs(counts);
    if(focus)rows.sort((a,b)=>Number(String(b.id)===focus)-Number(String(a.id)===focus));
    const visibleRows=rows.slice(0,limit);
    const localizedRows=currentLanguage==='en'?visibleRows.map(row=>({
      ...row,
      place_title: row.place_title_en || row.place_title,
      user_name: row.user_name === 'მომხმარებელი' ? 'User' : row.user_name
    })):visibleRows;
    const result={...feed,rows:localizedRows,counts,has_more:feed.has_more||rows.length>limit};
    const fingerprint=JSON.stringify([result.rows,result.counts,result.has_more],(name,value)=>['user_last_active','volunteer_last_active','last_active'].includes(name)?undefined:value);
    const fingerprintKey=identity+':'+key;result.changed=missionFeedFingerprints.get(fingerprintKey)!==fingerprint;missionFeedFingerprints.set(fingerprintKey,fingerprint);
    return result;
  };
  window.renderOutingMissionTags=function(req){
    const plan=req.outing_plan,stops=plan?.stops||req.outing_stops||[],members=(plan?.members||[]).filter(m=>['pending','accepted'].includes(m.status));
    const code=req.request_code||plan?.tour_code||plan?.guide?.request_code,missionId=plan?.guide?.id||req.id;
    let tags=code&&String(req.id).startsWith('plan_')?'<span class="mission-compact-code">'+esc(code)+'</span>':code?'<a href="/?mission='+encodeURIComponent(missionId)+'" data-mission-link="'+esc(missionId)+'" style="display:inline-flex;padding:4px 7px;border-radius:8px;background:rgba(218,80,11,.08);color:var(--primary);font-size:11px;text-decoration:none">'+esc(code)+'</a>':'';if(stops.length>1)tags+='<span><span class="material-symbols-rounded" aria-hidden="true">alt_route</span>'+stops.length+' '+t('ობიექტი','places')+'</span>';
    if(isTourMission(req))tags='<span class="mission-tour-badge"><span class="material-symbols-rounded" aria-hidden="true">explore</span>'+t('ტური','Tour')+'</span>'+tags;
    if(members.length||req.outing_participant)tags+='<span>'+friendsMissionIcon+t('მეგობრებთან ერთად','With friends')+'</span>';
    if(plan?.details?.guide_scope==='none')tags+='<span><span class="material-symbols-rounded" aria-hidden="true">directions_walk</span>'+t('მეგზურის გარეშე','Without a companion')+'</span>';
    return tags?'<div class="mission-outing-tags">'+tags+'</div>':'';
  };
  window.renderOutingMissionActions=function(req){
    if(!req.outing_id)return '';const plan=req.outing_plan;let details='';
    if(plan?.guide?.waiting_for_members)details=t('მეგობრების პასუხის მოლოდინში','Awaiting friends’ responses');
    else if(req.status==='friends')details=t('შემოგთავაზა: ','Invited by: ')+(plan?.organizer_name||'');
    else if(req.outing_readonly)details=plan?.details?.guide_scope==='none'?t('მარშრუტი შენახულია — მეგზურის გარეშე','Route saved without a companion'):t('მეგზურის მოთხოვნას გასვლის ორგანიზატორი მართავს','The organizer manages the companion request');
    const members=(plan?.members||[]).map(m=>m.name+' — '+({pending:t('პასუხის მოლოდინში','Awaiting response'),accepted:t('დაადასტურა','Confirmed'),declined:t('უარი თქვა','Declined')}[m.status]||''));
    const guide=plan?.guide,canStartGroup=!req.outing_participant&&typeof currentUser!=='undefined'&&currentUser?.role==='requester'&&String(req.requester_id)===String(currentUser.id)&&guide?.status==='accepted'&&(plan.members||[]).length>0;
    const groupChat=guide?.id&&['accepted','completed'].includes(guide.status)&&(guide.group_chat_started||canStartGroup)?'<button type="button" class="drawer-action-btn chat" data-outing-group-chat="'+esc(guide.id)+'"'+(!guide.group_chat_started?' data-outing-group-start="1"':'')+'>'+(!guide.group_chat_started?t('ჯგუფური ჩატის დაწყება','Start group chat'):t('ჯგუფური ჩატი','Group chat'))+'</button>':'';
    const placeReview=req.status==='completed'&&typeof window.renderMissionPlaceReviewButton==='function'?window.renderMissionPlaceReviewButton(req,'drawer-action-btn review'):'';
    const buttons=placeReview+groupChat+(req.status==='friends'?'<button type="button" class="drawer-action-btn accept" data-outing-mission="'+esc(req.outing_id)+'" data-outing-response="accepted">'+t('მივდივარ','Join')+'</button><button type="button" class="drawer-action-btn decline" data-outing-mission="'+esc(req.outing_id)+'" data-outing-response="declined">'+t('ვერ მივდივარ','Decline')+'</button>':'');
    return '<div class="mission-outing-info drawer-mission-details">'+(details?'<div class="drawer-mission-detail-row"><span class="drawer-detail-text">'+esc(details)+'</span></div>':'')+(members.length?'<div class="drawer-mission-detail-row"><span class="drawer-detail-text">'+esc(members.join(' · '))+'</span></div>':'')+'<div class="drawer-mission-actions-row'+(req.status==='tours'?' mission-tour-actions':'')+'">'+buttons+'</div></div>';
  };
  window.refreshOutingProfileInvites=async function(force=true){
    const modal=document.querySelector('#mobile-missions-modal.active')||document.querySelector('#cabinet-modal.active'),drawer=document.querySelector('#drawer-view-cabinet.active,#drawer-view-my-missions.active');if(!modal&&!drawer)return;
    if(!force){
      if(typeof currentUser==='undefined'||!currentUser?.id)return;
      const chosen=window.cabinetMissionsSubFilter||'pending',scope=String(currentUser.id)+':'+chosen,status={active:'accepted',offered:'offered',pending:'pending',past:'past',completed:'completed',cancelled:'cancelled'}[chosen]||'pending';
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
  const deletingSavedTours=new Set();
  async function deleteSavedTour(id,button){
    if(deletingSavedTours.has(id))return;
    deletingSavedTours.add(id);button.disabled=true;
    const identity=typeof currentUser!=='undefined'?String(currentUser?.id||''):'';
    try{
      const snapshot=await loadMissionPlans(true);
      if(!identity||String(currentUser?.id||'')!==identity||!snapshot.mine.some(plan=>plan.id===id&&plan.details?.tourism&&!plan.guide?.id))throw Error(t('ამ ტურის წაშლა არ შეგიძლია.','You cannot delete this tour.'));
      const response=await fetch('/outing-api.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'delete',id,csrf:snapshot.csrf})}),data=await response.json();
      if(!response.ok||!data.ok)throw Error(data.error||t('ტური ვერ წაიშალა. სცადე ხელახლა.','Could not delete the tour. Try again.'));
      missionSnapshot=null;missionFeedFingerprints.clear();
      window.dispatchEvent(new CustomEvent('outing-plan-deleted',{detail:{id}}));
      await window.refreshOutingProfileInvites();showToast(t('ტური წაშლილია.','Tour deleted.'),'success');
    }catch(error){showToast(error.message,'error');}
    finally{deletingSavedTours.delete(id);button.disabled=false;}
  }
  document.addEventListener('click',async event=>{
    const deleteTour=event.target.closest('[data-outing-delete]');
    if(deleteTour){
      event.preventDefault();if(deleteTour.disabled)return;
      const id=deleteTour.dataset.outingDelete;if(!/^[a-f0-9]{32}$/.test(id))return;
      const message=t('წავშალოთ ეს ტური? მისი გაზიარებული ბმულიც გაუქმდება.','Delete this tour? Its shared link will also stop working.');
      if(typeof showCustomConfirm==='function')showCustomConfirm(message,t('წაშლა','Delete'),()=>deleteSavedTour(id,deleteTour));
      else if(confirm(message))await deleteSavedTour(id,deleteTour);
      return;
    }
    const groupButton=event.target.closest('[data-outing-group-chat]');if(groupButton){
      event.preventDefault();if(groupButton.disabled)return;
      if(groupButton.dataset.outingGroupStart){
        groupButton.disabled=true;
        try{const response=await fetch('/chat.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'start_group',request_id:groupButton.dataset.outingGroupChat})}),data=await response.json();if(!response.ok||!data.success)throw Error(data.error||t('ჩატი ვერ გაიხსნა.','Could not open the chat'));missionSnapshot=null;delete groupButton.dataset.outingGroupStart;groupButton.textContent=t('ჯგუფური ჩატი','Group chat');window.closeMissionDetail?.();window.openChatModal(data.group_chat_id);}
        catch(error){showToast(error.message,'error');}finally{groupButton.disabled=false;}
      }else{window.closeMissionDetail?.();window.openChatModal('group:'+groupButton.dataset.outingGroupChat);}
      return;
    }
    const button=event.target.closest('[data-outing-mission]');if(!button||button.disabled)return;
    const id=button.dataset.outingMission,response=button.dataset.outingResponse;
    if(!response){if(innerWidth<=768)window.closeCabinetModal?.();window.openOutingPlanById(id);return;}
    const card=button.closest('.drawer-mission-card,.cabinet-mission-card');card?.querySelectorAll('button').forEach(b=>b.disabled=true);
    try{await window.respondToOutingInvitation(id,response);
      await window.refreshOutingProfileInvites();
    }catch(error){showToast(error.message,'error');}finally{card?.querySelectorAll('button').forEach(b=>b.disabled=false);}
  });
  window.refreshOutingInvites=async function(){if(document.hidden)return;try{const data=await (await fetch('/outing-api.php?inbox=1')).json();await window.refreshOutingProfileInvites?.(false);document.querySelectorAll('[data-open-outings]').forEach(button=>{let badge=button.querySelector('.outing-invite-badge');if(!badge){badge=document.createElement('span');badge.className='outing-invite-badge';button.append(badge);}const count=data.count>9?'9+':String(data.count||0),hidden=!data.count,label=t('ჩემი გეგმები','My plans')+(data.count?' · '+data.count+' '+t('მოწვევა','invitations'):'');if(badge.textContent!==count)badge.textContent=count;if(badge.hidden!==hidden)badge.hidden=hidden;if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);});}catch(e){}};
  window.addEventListener('load',()=>window.refreshOutingInvites());setInterval(()=>window.refreshOutingInvites(),10000);
  const embeddedApps=document.querySelectorAll('[data-outing-app]');
  if(embeddedApps.length)loadOutingWorkspace().then(workspace=>{if(workspace)embeddedApps.forEach(workspace.init);});

  // Extend the existing companion wizard instead of offering a second request form.
  const trip = {stops:[],people:[],assistance:{},savedId:'',savedBody:'',tourTitle:'',parentTourId:'',ownerId:'',busy:false,contactSequence:0,catalog:[],covers:{},catalogPromise:null,mapShown:false,mapPicking:false,mapControls:null};
  const field=id=>document.getElementById('drawer-req-'+id),value=id=>field(id)?.value||'';
  const tripDraftKey=id=>'imv_companion_draft_v2:'+id;
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('imv_companion_draft_v1:') || key.startsWith('inclusive_outing_draft_')) localStorage.removeItem(key);
    }
  } catch {}
  window.addEventListener('imv:account-logout', () => {
    if (trip.ownerId) {
      try { sessionStorage.removeItem(tripDraftKey(trip.ownerId)); } catch {}
    }
    Object.assign(trip, {ownerId:'',stops:[],people:[],assistance:{},savedId:'',savedBody:'',tourism:null,tourTitle:'',parentTourId:''});
    ++trip.contactSequence;
    const form=document.getElementById('drawer-companion-form');
    form?.reset();
    if (form) form.hidden=true;
    for (const id of ['name','phone','pickup','notes','friend-search']) {
      if (field(id)) field(id).value='';
    }
    for (const id of ['drawer-trip-people','drawer-trip-friend-results','drawer-req-review']) document.getElementById(id)?.replaceChildren();
  });
  let restoringTripDraft=false;
  function saveTripDraft() {
    const form=document.getElementById('drawer-companion-form');
    if(restoringTripDraft||!trip.ownerId||trip.busy||!form||form.hidden)return;
    const stops=trip.stops.map(({place_id,minutes})=>({place_id:Number(place_id),minutes:Number(minutes)}));
    try {
      const key=tripDraftKey(trip.ownerId);
      if(stops.length)sessionStorage.setItem(key,JSON.stringify({updated:Date.now(),stops}));
      else sessionStorage.removeItem(key);
    } catch {}
  }
  function restoreTripDraft(id) {
    let draft;
    try {
      const key=tripDraftKey(id);
      draft=JSON.parse(sessionStorage.getItem(key)||'null');
      if(!draft||Date.now()-Number(draft.updated)>7*86400000){sessionStorage.removeItem(key);return null;}
    } catch {return null;}
    restoringTripDraft=true;
    try {
      trip.stops=Array.isArray(draft.stops)?draft.stops.filter(stop=>Number.isInteger(stop.place_id)&&stop.place_id>0).slice(0,100):[];
      renderTripExtras();
      window.showDrawerCompanionStep(1);
      return draft;
    } finally {restoringTripDraft=false;}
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
    trip.savedBody='';renderTripExtras();syncTripMap(false);document.getElementById('drawer-companion-form').dataset.imvPrefilled=draft.source==='tourism'?'1':'0';window.showDrawerCompanionStep(1);if(draft.source==='tourism')saveTripDraft();
    const message=draft.source==='tourism'?t('ტურის ადგილები გადმოტანილია. შეამოწმე დრო, ენა და შეხვედრის ადგილი, შემდეგ გაგზავნე მოთხოვნა.','Tour stops are ready. Review the time, language and meeting point, then submit your request.'):t('ხმოვანი მონახაზი მზადაა. შეამოწმეთ ყველა ეტაპი, მეგობრები თავად აირჩიეთ და მოთხოვნა ბოლოს გაგზავნეთ.','Voice draft ready. Review every step, select friends yourself and submit at the end.');
    const feedback=document.getElementById('drawer-trip-feedback');if(feedback){feedback.textContent=message;feedback.hidden=false;}
    return {draft_prepared:true,submitted:false,places:trip.stops.map(stop=>stop.place_id),missing_fields:[!trip.stops.length?'places':null,!value('date')?'date':null,!value('start-time')?'start_time':null,!value('end-time')?'end_time':null,!value('pickup')?'meeting_point':null,value('company')==='friends'&&!trip.people.length?'friends':null].filter(Boolean),message};
  };
  window.prepareCompanionDrawer=function(placeId){
    initializeTripForm();document.getElementById('drawer-companion-form').hidden=false;const success=document.getElementById('drawer-trip-success');if(success)success.hidden=true;const identity=typeof currentUser!=='undefined'?String(currentUser?.id||''):'';if(trip.ownerId!==identity){trip.stops=[];trip.people=[];trip.assistance={};trip.savedId='';trip.savedBody='';trip.ownerId=identity;field('company').value='alone';}
    const fromTour=placeId?.source==='tourism';if(fromTour)placeId=null;
    const result=originalPrepareCompanion(placeId||trip.stops[0]?.place_id);if(!fromTour&&identity&&!trip.stops.length)restoreTripDraft(identity);const view=document.getElementById('drawer-view-companion');view?.classList.remove('companion-choice-active');if(innerWidth<=768)view?.classList.add('mobile-dock-window-open');
    if(placeId&&tripPlace(placeId))addTripPlace(placeId);renderTripExtras();loadTripCatalog().then(()=>{if(placeId)addTripPlace(placeId);renderTripExtras();syncTripMap(false);}).catch(error=>tripFeedback(error.message,1));return result;
  };
  window.addEventListener('pagehide',()=>{
    const form=document.getElementById('drawer-companion-form'),view=document.getElementById('drawer-view-companion');
    if(!trip.ownerId||!form||form.hidden||!view?.classList.contains('active'))return;
    saveTripDraft();try{const key=tripDraftKey(trip.ownerId),draft=JSON.parse(sessionStorage.getItem(key)||'null');if(draft){draft.reopen=true;sessionStorage.setItem(key,JSON.stringify(draft));}}catch{}
  });
  window.addEventListener('load',()=>setTimeout(()=>{
    const user=typeof currentUser!=='undefined'?currentUser:null;if(!user?.id||user.role!=='requester')return;
    try{const key=tripDraftKey(String(user.id)),draft=JSON.parse(sessionStorage.getItem(key)||'null');if(!draft?.reopen)return;if(Date.now()-Number(draft.updated)>7*86400000){sessionStorage.removeItem(key);return;}draft.reopen=false;sessionStorage.setItem(key,JSON.stringify(draft));window.switchDrawerView?.('companion');window.togglePlacesDrawer?.(true);window.prepareCompanionDrawer();}catch{}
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
  window.renderDrawerCompanionReview=function(){originalReview();const box=field('review');if(!box)return;const languages=[...document.querySelectorAll('[name="compact-need-language"]:checked')].map(input=>input.nextElementSibling?.textContent.trim()).filter(Boolean);const languageSummary=box.children[3]?.querySelector('div span:last-child');if(languageSummary&&languages.length)languageSummary.textContent=languages.join(', ');const route=box.querySelector('.drawer-review-route');trip.stops.slice(1).forEach(stop=>route?.insertAdjacentHTML('beforeend','<div class="drawer-review-stop"><span class="material-symbols-rounded" aria-hidden="true">location_on</span><div><small>'+t('შემდეგი ობიექტი','Next place')+'</small><strong>'+esc(stopTitle(tripPlace(stop.place_id)))+'</strong></div></div>'));const summary=value('guide-scope')==='whole'?t('მთელ მარშრუტზე','For the whole route')+' — '+(assistanceLabels[value('type')]||''):chosenAssistance().map(row=>stopTitle(tripPlace(row.place_id))+' — '+assistanceLabels[row.type]).join('; ');const help=box.children[2]?.querySelector('strong');if(help)help.textContent=summary;box.insertAdjacentHTML('beforeend','<div class="drawer-review-row" data-imv-review-step="2"><small>'+t('თანამგზავრები','Travel company')+'</small><strong>'+esc(trip.people.map(p=>p.name).join(', ')||t('მარტო მივდივარ','Going alone'))+'</strong></div>');const choices=prepChoices();if(choices.length)box.insertAdjacentHTML('beforeend','<div class="drawer-review-row" data-imv-review-step="5"><small>'+t('მომზადებისთვის','Prepare for')+'</small><strong>'+esc(choices.join(' · '))+'</strong></div>');};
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
      try{sessionStorage.removeItem(tripDraftKey(trip.ownerId));}catch{}const sentStops=trip.stops.map(stop=>({...stop})),sentPeople=trip.people.map(person=>({...person}));trip.stops=[];trip.people=[];trip.assistance={};trip.savedId='';trip.savedBody='';trip.tourism=null;trip.tourTitle='';trip.parentTourId='';field('company').value='alone';renderTripExtras();clearMap();trip.mapShown=false;missionSnapshot=null;window.cabinetMissionsSubFilter='pending';showTripSuccess(sentStops,sentPeople);window.fetchVolunteerRequests?.();
    }catch(error){trip.busy=false;saveTripDraft();tripFeedback((trip.savedId?t('მარშრუტი შენახულია; მეგზურის მოთხოვნა ჯერ არ გაგზავნილა. ','Route saved; the companion request has not been sent yet. '):'')+error.message);}
    finally{trip.busy=false;if(button){button.disabled=false;button.textContent=t('მოთხოვნის გაგზავნა','Send request');}}
  };

  const originalMapSearch=window.syncDesktopMapSearch;
  if(typeof originalMapSearch==='function')window.syncDesktopMapSearch=function(value){if(!outingWorkspace?.isPicking())return originalMapSearch(value);const input=document.getElementById('search-input');if(input)input.value=value;if(typeof handleSearch==='function')handleSearch();};
  function syncOutingMenuRole(){
    document.querySelectorAll('[data-open-outings]').forEach(button=>button.style.setProperty('display','none','important'));
    const volunteer=typeof currentUser!=='undefined'&&currentUser?.role==='volunteer';
    document.body.classList.toggle('volunteer-account',volunteer);
    ensureOutingMissionTabs();
    if(volunteer){if(window.tourismMapMode)window.setTourismMode?.(false);document.body.classList.remove('tourism-active','tourism-initializing');}
  }
  window.syncTourismAccountRole=syncOutingMenuRole;
  let pendingMissionLink=new URLSearchParams(location.search).get('mission'),missionLinkBusy=false,missionAuthPrompted=false;
  async function openMissionInMyList(req){
    const identity=String(currentUser.id),id=String(req.id);
    focusedMissionId=id;focusedMissionOwner=identity;
    window.cabinetMissionsSubFilter=({accepted:'active',past:'past',completed:'completed',cancelled:'cancelled',offered:'offered',pending:'pending',friends:'friends'})[missionTimelineStatus(req)]||'completed';
    window.closePlaceDetails?.();window.closeChatModal?.();window.closeMobileVolunteerPreview?.();
    if(innerWidth<=768&&typeof window.openMobileMissions==='function')await window.openMobileMissions(true);
    else {window.switchDrawerView?.('my-missions',{source:'mission-link'});await window.drawerMissionLoadPromise;}
    if(String(currentUser?.id)!==identity)return;
    await window.openMissionDetail?.(id,{source:'mine',request:req});
  }
  async function openLinkedMission(id,options={}){
    pendingMissionLink=id;if(missionLinkBusy)return;
    if(typeof currentUser==='undefined'||!currentUser?.id){if(!missionAuthPrompted){missionAuthPrompted=true;window.openAuthModal?.();showToast(t('მისიის სანახავად გაიარეთ ავტორიზაცია.','Sign in to view this mission.'),'info');}return;}
    missionLinkBusy=true;
    try{
      if(/^plan_[a-f0-9]{32}$/.test(id)){
        await openMissionInMyList(await window.loadOutingMissionDetail(id.slice(5)));
        pendingMissionLink=null;
        return;
      }
      const response=await fetch('/get_requests.php?feed=detail&mission_link=1&id='+encodeURIComponent(id),{cache:'no-store'}),data=await response.json();
      if(!response.ok||!data.success||!data.request)throw Error(data.error||t('მისია ვერ მოიძებნა.','Mission not found.'));
      const req=data.request,viewer=String(currentUser?.id||'');
      if(viewer&&[req.requester_id,req.volunteer_id].some(owner=>String(owner||'')===viewer)){
        await openMissionInMyList(req);pendingMissionLink=null;return;
      }
      if(options.myMissions)throw Error(t('ეს განაცხადი თქვენს მისიებში აღარ არის.','This request is no longer in your missions.'));
      await window.openMissionDetail?.(String(req.id),{source:'discovery',request:req});pendingMissionLink=null;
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
  document.addEventListener('click',event=>{const button=event.target.closest('[data-open-outings]');if(button){event.preventDefault();window.openOutingPlanner().then(()=>outingWorkspace?.showHome());}const add=event.target.closest('[data-add-to-outing]');if(add){event.preventDefault();closePlaceDetails();window.switchDrawerView('companion',Number(add.dataset.addToOuting));}});
  const params=new URLSearchParams(location.search),token=params.get('outing');if(token||params.get('plan')==='1')window.addEventListener('load',()=>window.openOutingPlanner(token));
})();
