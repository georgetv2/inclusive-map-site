(() => {
  'use strict';
  const en=document.documentElement.lang==='en',t=(ka,eng)=>en?eng:ka;
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const bell='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/></svg>';
  const iconPaths={person_add:'M15 21v-2a6 6 0 0 0-12 0v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M19 8v6M16 11h6',chat:'M21 15a3 3 0 0 1-3 3H7l-4 3V5a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v10M7 7h10M7 11h7',group:'M15 21v-2a6 6 0 0 0-12 0v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M17 4a4 4 0 0 1 0 8M19 15a5 5 0 0 1 3 4v2',assignment:'M9 3H5v18h14V3h-4M9 2h6v4H9V2M8 11h8M8 15h8'};
  const state={user:'',csrf:'',items:[],unread:0,filter:'all',more:false,busy:false,dialog:null,lastFingerprint:''};
  const englishTitles={
    friend_request:'Friend request',friend_accept:'Friend request accepted',friend_decline:'Friend request declined',friend_remove:'Friendship status changed',
    outing_invite:'Invitation to go together',outing_accepted:'Your friend accepted the invitation',outing_declined:'Your friend declined the invitation',
    project_join_approved:'You were accepted into the project',group_started:'Mission group chat opened',new_request:'New guide request',mission_ready:'Mission is available to volunteers',
    mission_pending:'Guide request is pending',mission_offered:'A guide offered to help',mission_accepted:'Guide assistance confirmed',mission_declined:'Offer was declined',
    review_prompt:'Rate your volunteer',review_reminder:'Review reminder',volunteer_review:'New review',review_case_update:'Private case updated',mission_completed:'Mission completed',mission_cancelled:'Mission cancelled',mission_offer_withdrawn:'The volunteer withdrew the offer'
  };
  function noticeText(item){
    if(!en)return {title:item.title,body:item.body};
    // Localize stored system text at display time, including existing notifications.
    // Names, mission codes and user-written outing titles remain intact.
    const storedTitle=String(item.title??''),storedBody=String(item.body??'');
    const title=storedTitle.startsWith('მისია:')?storedTitle.replace(/^მისია:/,'Mission:'):
      englishTitles[item.type]||(storedTitle==='მისიის სტატუსი შეიცვალა'?'Mission status changed':storedTitle);
    let body=storedBody;
    if(['review_prompt','review_reminder'].includes(item.type))body='Leaving a review is optional.';
    if(item.type==='volunteer_review')body='Your completed mission received a review.';
    if(item.type==='review_case_update')body='Check your profile for the administrator response.';
    if(item.type==='group_started'&&body==='შემქმნელმა ჯგუფური საუბარი დაიწყო.')body='The organizer started a group conversation.';
    if(item.type==='friend_request'&&body==='თქვენთან დამეგობრება სურთ.')body='Someone wants to connect with you.';
    if(item.type.startsWith('friend')&&body==='მომხმარებელი')body='User';
    if((item.type==='outing_accepted'||item.type==='outing_declined')&&body.startsWith('მეგობარი · '))body=body.replace(/^მეგობარი · /,'Friend · ');
    if(item.target_kind==='mission')body=body.replace(/^(IMV\d+\s*·\s*)?გასვლა:\s*/,(_,code)=>(code||'')+'Outing: ')
      .replace(/თანხლება (\d+) ადგილზე$/, 'Assistance at $1 places');
    return {title,body};
  }
  function buttons(){return [...document.querySelectorAll('[data-notification-center]')];}
  function updateBadges(){buttons().forEach(button=>{
    const hidden=!state.user,badge=button.querySelector('b'),text=state.unread>99?'99+':String(state.unread);
    const label=t('შეტყობინებები','Notifications')+(state.unread?' · '+state.unread:'');
    // Polling must not invalidate the whole page when counts have not changed.
    if(button.hidden!==hidden)button.hidden=hidden;
    button.classList.toggle('has-unread',state.unread>0);
    if(badge){if(badge.textContent!==text)badge.textContent=text;if(badge.hidden!==!state.unread)badge.hidden=!state.unread;}
    if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
  });}
  function mountButtons(){
    const create=mobile=>{const button=document.createElement('button');button.type='button';button.className='imv-notify-button'+(mobile?' mobile':'');button.dataset.notificationCenter='1';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-expanded','false');button.innerHTML=bell+'<span>'+t('შეტყობინებები','Notifications')+'</span><b hidden></b>';button.onclick=open;return button;};
    const rail=document.querySelector('.apple-rail-bottom'),menu=document.getElementById('rail-auth-quick-menu');if(rail&&!rail.querySelector('[data-notification-center]'))(menu||rail).prepend(create(false));
    const header=document.getElementById('active-mobile-map-header');if(header&&!header.querySelector('[data-notification-center]'))header.querySelector('.ammh-more')?.before(create(true));
    updateBadges();
  }
  function time(timestamp){const seconds=Math.max(0,Math.floor(Date.now()/1000)-Number(timestamp));if(seconds<60)return t('ახლახან','Just now');if(seconds<3600)return Math.floor(seconds/60)+' '+t('წუთის წინ','min ago');if(seconds<86400)return Math.floor(seconds/3600)+' '+t('საათის წინ','hours ago');return new Date(Number(timestamp)*1000).toLocaleDateString(en?'en-GB':'ka-GE',{day:'numeric',month:'short'});}
  function placePanel(){
    const panel=state.dialog;if(!panel?.open)return;
    const palette=getComputedStyle(document.documentElement).getPropertyValue('--palette-single-pane').trim()==='1';
    panel.removeAttribute('data-rail-callout');
    if(innerWidth<=768){
      const header=document.getElementById('active-mobile-map-header')?.getBoundingClientRect(),dock=document.querySelector('.mobile-nav-bar')?.getBoundingClientRect();
      const top=Math.max(8,(header?.bottom||68)+8),bottom=dock?.height?dock.top-10:innerHeight-88;
      Object.assign(panel.style,{left:'8px',right:'8px',top:top+'px',bottom:'auto',width:'calc(100vw - 16px)',height:Math.max(100,bottom-top)+'px',maxHeight:Math.max(100,bottom-top)+'px'});
    }else{
      const button=buttons().find(button=>!button.classList.contains('mobile')&&button.getBoundingClientRect().height),anchor=button?.getBoundingClientRect();
      Object.assign(panel.style,{height:'auto',maxHeight:palette?Math.min(520,innerHeight-32)+'px':'calc(100dvh - 32px)',width:palette?'360px':'420px',right:'auto',bottom:'auto'});
      const box=panel.getBoundingClientRect();panel.style.left=Math.max(16,Math.min((anchor?.right||64)+12,innerWidth-box.width-16))+'px';panel.style.top=Math.max(16,Math.min((anchor?.top||24)-10,innerHeight-box.height-16))+'px';
      if(palette&&anchor){panel.setAttribute('data-rail-callout','');panel.style.setProperty('--notice-arrow-y',Math.max(20,Math.min(anchor.top+anchor.height/2-parseFloat(panel.style.top),box.height-20))+'px');}
      if(palette&&anchor){
        const rail=document.getElementById('apple-desktop-rail').getBoundingClientRect(),drawer=document.querySelector('.desktop-left-column');
        const left=Math.min(rail.right+4,innerWidth-120),width=Math.min((drawer?.offsetWidth||440)-4,innerWidth-left-16),height=(drawer?.getBoundingClientRect().height||innerHeight-32)/2;
        panel.style.setProperty('--notice-width',width+'px');panel.style.setProperty('--notice-height',height+'px');
        panel.style.left=left+'px';
        const top=Math.max(16,Math.min(anchor.top-10,innerHeight-height-16));panel.style.top=top+'px';
        panel.style.setProperty('--notice-arrow-y',Math.max(20,Math.min(anchor.top+anchor.height/2-top,height-20))+'px');
      }
    }
  }
  function render(){if(!state.dialog?.open)return;
    state.dialog.querySelectorAll('[data-notice-filter]').forEach(button=>{const active=button.dataset.noticeFilter===state.filter;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
    const list=state.dialog.querySelector('.imv-notice-list'),scroll=list.scrollTop;
    const expanded=new Set([...list.querySelectorAll('.imv-notice-history[open]')].map(el=>el.dataset.noticeGroup));
    const groups=new Map();for(const item of state.items){const key=item.target_id?item.target_kind+':'+item.target_id:'notice:'+item.id;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item);}
    const itemHtml=item=>{
      const copy=noticeText(item);
      const icon=item.type.startsWith('friend')?'person_add':item.type==='message'?'chat':item.type==='group_started'||item.type.startsWith('outing')?'group':'assignment';
      return '<button type="button" class="imv-notice-item '+(item.is_read?'read':'unread')+'" data-notice-id="'+escape(item.id)+'"><span class="imv-notice-icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+iconPaths[icon]+'"/></svg></span><span class="imv-notice-copy"><strong>'+escape(copy.title)+'</strong><span>'+escape(copy.body)+'</span><small>'+time(item.timestamp)+'</small></span>'+(!item.is_read?'<i aria-label="'+t('წაუკითხავი','Unread')+'"></i>':'')+'</button>';
    };
    list.innerHTML=state.items.length?[...groups].map(([key,items])=>itemHtml(items[0])+(items.length>1?'<details class="imv-notice-history" data-notice-group="'+escape(key)+'" '+(expanded.has(key)?'open':'')+'><summary>'+t('წინა განახლებები','Earlier updates')+' · '+(items.length-1)+(items.slice(1).some(item=>!item.is_read)?' · '+t('წაუკითხავი','Unread'):'')+'</summary>'+items.slice(1).map(itemHtml).join('')+'</details>':'')).join(''):'<div class="imv-notice-empty">'+bell+'<p>'+t(state.filter==='unread'?'წაუკითხავი შეტყობინებები არ გაქვს':'შეტყობინებები ჯერ არ გაქვს',state.filter==='unread'?'You have no unread notifications':'No notifications yet')+'</p></div>';
    list.scrollTop=scroll;state.dialog.querySelector('[data-notice-more]').hidden=!state.more;state.dialog.querySelector('[data-notice-read-all]').disabled=!state.unread;
    placePanel();
  }
  async function load(more=false,post=null){
    if(!state.user)return;if(state.busy){if(post){await new Promise(resolve=>setTimeout(resolve,80));return load(more,post);}return;}state.busy=true;const identity=state.user;
    try{
      const params=new URLSearchParams({filter:state.filter});if(more&&state.items.length)params.set('before',state.items.at(-1).id);
      const response=await fetch('/notification-center.php?'+params,{cache:'no-store',...(post?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...post,csrf:state.csrf})}:{})});const data=await response.json();
      if(identity!==state.user)return;
      if(!response.ok||!data.success)throw Error(data.error||t('შეტყობინებები ვერ ჩაიტვირთა','Could not load notifications'));
      const previousUnread=state.unread;state.csrf=data.csrf;state.unread=data.unread;state.more=data.has_more;const fingerprint=JSON.stringify([data.items,data.unread]);
      if(more){const ids=new Set(state.items.map(item=>item.id));state.items.push(...data.items.filter(item=>!ids.has(item.id)));render();}
      else if(fingerprint!==state.lastFingerprint||post){state.items=data.items;state.lastFingerprint=fingerprint;render();}
      updateBadges();
      if(state.unread>previousUnread&&!matchMedia('(prefers-reduced-motion: reduce)').matches)buttons().forEach(button=>button.querySelector('svg').animate([{transform:'rotate(0)'},{transform:'rotate(-12deg)'},{transform:'rotate(12deg)'},{transform:'rotate(0)'}],{duration:700,iterations:2}));
    }catch(error){if(state.dialog?.open)window.showToast?.(error.message,'error');}finally{state.busy=false;}
  }
  async function activate(item){
    if(!item)return;await load(false,{action:'read',id:item.id});state.dialog.close();
    if(item.target_kind==='mission')await window.openLinkedMission?.(item.target_id,{myMissions:true});
    else if(item.target_kind==='chat')window.openChatModal?.(item.target_id);
    else if(item.target_kind==='profile')window.openPublicProfile?.(item.target_id);
    else if(item.target_kind==='project')location.assign((en?'/en':'/')+'?community_project='+encodeURIComponent(item.target_id));
    else if(item.target_kind==='outing'){
      if(item.type==='outing_invite')await window.openLinkedMission?.('plan_'+item.target_id,{myMissions:true});
      else window.openOutingPlanById?.(item.target_id);
    }
  }
  async function open(){
    if(!state.user)return window.openAuthModal?.();
    if(state.dialog?.open){state.dialog.close();return;}
    if(innerWidth>768){window.closeRailAccountMenu?.();window.closeChatListModal?.();window.closeChatModal?.();}
    if(!state.dialog){
      const dialog=document.createElement('dialog');dialog.className='imv-notification-panel';dialog.setAttribute('aria-labelledby','imv-notice-title');dialog.setAttribute('aria-modal','false');
      dialog.innerHTML='<div class="imv-notice-header"><div>'+bell+'<h3 id="imv-notice-title">'+t('შეტყობინებები','Notifications')+'</h3></div><button type="button" data-notice-close aria-label="'+t('დახურვა','Close')+'">×</button></div><div class="imv-notice-tools"><div><button type="button" data-notice-filter="all">'+t('ყველა','All')+'</button><button type="button" data-notice-filter="unread">'+t('წაუკითხავი','Unread')+'</button></div><button type="button" data-notice-read-all>'+t('ყველას წაკითხვა','Mark all read')+'</button></div><div class="imv-notice-list" aria-live="polite"></div><button type="button" data-notice-more hidden>'+t('მეტის ჩვენება','Show more')+'</button>';
      dialog.querySelector('[data-notice-close]').onclick=()=>dialog.close();dialog.querySelector('[data-notice-read-all]').onclick=()=>load(false,{action:'read_all'});dialog.querySelector('[data-notice-more]').onclick=()=>load(true);
      dialog.addEventListener('click',event=>{const filter=event.target.closest('[data-notice-filter]');if(filter){state.filter=filter.dataset.noticeFilter;state.lastFingerprint='';load();}const item=event.target.closest('[data-notice-id]');if(item)activate(state.items.find(row=>row.id===item.dataset.noticeId));});
      dialog.addEventListener('close',()=>buttons().forEach(button=>button.setAttribute('aria-expanded','false')));document.body.append(dialog);state.dialog=dialog;
    }
    state.dialog.show();buttons().forEach(button=>button.setAttribute('aria-expanded','true'));render();await load();render();
  }
  function sync(){
    const user=typeof currentUser!=='undefined'?String(currentUser?.id||''):'';
    if(user!==state.user){state.user=user;state.items=[];state.unread=0;state.csrf='';state.lastFingerprint='';state.filter='all';state.dialog?.close();}
    mountButtons();if(!document.hidden&&state.user)load();
  }
  window.closeNotificationCenter=()=>state.dialog?.close();
  window.openNotificationCenter=open;window.refreshNotificationCenter=()=>load();
  window.addEventListener('load',sync);window.addEventListener('focus',sync);window.addEventListener('resize',()=>{mountButtons();placePanel();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});
  document.addEventListener('click',event=>{if(state.dialog?.open&&!state.dialog.contains(event.target)&&!event.target.closest('[data-notification-center]'))state.dialog.close();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&state.dialog?.open)state.dialog.close();});setInterval(sync,5000);
})();
