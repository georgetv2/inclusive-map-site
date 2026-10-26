(() => {
  'use strict';
  const en=document.documentElement.lang==='en',lang=en?'en':'ka',text=(ka,eng)=>en?eng:ka;
  let enabled=false,context,timer,source,currentControl,sequence=0;
  const buffers=new Map();let configPromise,lastErrorAt=0;
  const ids={'rail-btn-places':'search','rail-btn-saved':'saved','rail-btn-navigator':'route','rail-btn-companion':'companion','rail-btn-projects':'projects','rail-btn-scanner':'scanner','rail-btn-assistant':'assistant','rail-btn-messages':'chat','rail-btn-add-place':'business','rail-auth-menu-missions':'missions','rail-theme-toggle':'theme','search-input':'search','desktop-map-search-input':'search','btn-near-me':'near','btn-toggle-filters':'filter','drawer-req-friend-search':'friend_search','drawer-req-pickup':'pickup','drawer-pickup-geo-btn':'near','drawer-req-date':'date','drawer-req-start-time':'start','drawer-req-end-time':'end','drawer-req-guide-scope':'needs','drawer-req-type':'needs','drawer-req-notes':'notes','drawer-req-name':'name','drawer-req-phone':'phone','drawer-req-contact':'contact','drawer-trip-add-stop':'places'};
  const aliases={search:['ძიება','მოძებნე ობიექტი','Search Places','Search'],chat:['ჩატი','Messages & Chat','Chat','შეტყობინებები და ჩატი'],notifications:['შეტყობინებები','Notifications'],missions:['ჩემი მისიები','My Missions'],cabinet:['კაბინეტი','პროფილი','პირადი კაბინეტი','Profile','My account'],saved:['შენახული','შენახული ობიექტები','Saved','Saved Places'],route:['მარშრუტი','ნავიგატორი / მარშრუტი','Route','Smart Navigator'],companion:['მეგზური','მეგზურის მოთხოვნა','მოითხოვე მეგზური','Request companion','Request Companion'],friends:['მეგობრებთან ერთად','With friends'],alone:['მივდივარ მარტო','Alone'],login:['შესვლა','Login','Sign in'],logout:['გასვლა','Logout','Sign out'],assistant:['ხმოვანი ასისტენტი','ასისტენტი','AI ასისტენტი','Voice assistant','AI Assistant','Assistant'],scanner:['სკანერი','AI სკანერი','Scanner','AI Scanner'],projects:['პროექტები','ერთობლივი პროექტები','Projects','Community projects'],business:['ბიზნესისთვის','For businesses'],more:['მეტი','More'],help:['როგორ მუშაობს','How it works'],read:['მომასმენინე','პასუხის მოსმენა','მისიის მოსმენა','ეტაპის მოსმენა','Read aloud','Read answer','Read mission','Read this step'],dictate:['ხმით ჩაწერა','ხმით შევსება','Dictate','Fill by voice'],stop:['ჩაწერის დასრულება','Stop recording'],back:['უკან','Back'],next:['შემდეგი','Next'],close:['დახურვა','Close'],send:['მოთხოვნის გაგზავნა','Submit request','Send request'],places:['ობიექტების არჩევა','Choose places'],map:['რუკაზე არჩევა','Choose on map','Choose on the map'],theme:['თემა','თემის შეცვლა','Theme','Toggle Theme'],ge:['ქართული','GE','🇬🇪 ქართული'],en:['English','EN','🇬🇧 English']};
  const normalize=value=>String(value||'').replace(/\s+/g,' ').trim().toLowerCase();
  const byLabel=new Map(Object.entries(aliases).flatMap(([key,labels])=>labels.map(label=>[normalize(label),key])));
  function stop(){clearTimeout(timer);sequence++;if(source){try{source.stop();}catch{}source=null;}}
  async function buffer(key){if(buffers.has(key))return buffers.get(key);const pending=(key.startsWith('text:')?dynamicAudio(key.slice(5)):fetch('/assets/audio/interface/'+lang+'-'+key+'.mp3?v=1',{cache:'force-cache'})).then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer();}).then(bytes=>context.decodeAudioData(bytes));buffers.set(key,pending);try{return await pending;}catch(error){buffers.delete(key);throw error;}}
  async function dynamicAudio(value){
    if(!configPromise)configPromise=fetch('/voice-api.php',{cache:'no-store'}).then(r=>r.json()).then(c=>{if(!c.configured)throw Error('voice');return c;}).catch(error=>{configPromise=null;throw error;});
    const c=await configPromise;
    return fetch('/voice-api.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'speak',lang,csrf:c.csrf,text:value,cache_text:true})});
  }
  async function play(key,control){
    const turn=++sequence;
    try{if(!context)return;await context.resume();const audio=await buffer(key);if(turn!==sequence||(!enabled&&key!=='mode_off')||(control&&control!==currentControl))return;source=context.createBufferSource();source.buffer=audio;source.connect(context.destination);source.start();}catch{if(enabled&&turn===sequence&&Date.now()-lastErrorAt>30000){lastErrorAt=Date.now();window.showToast?.(text('ამ ტექსტის აუდიო დროებით მიუწვდომელია. სცადეთ ცოტა ხანში.','Audio for this text is temporarily unavailable. Please try again shortly.'),'error');}}
  }
  function keyFor(control){
    if(control.matches('[data-imv-voice-mode]'))return enabled?'mode_on':'mode_off';
    if(control.matches('.imv-notify-button'))return 'notifications';
    if(control.matches('.imv-voice-button.is-recording'))return 'stop';
    if(control.matches('.imv-voice-agent-button,.mqc2-assistant'))return 'assistant';
    if(control.matches('.imv-voice-search'))return 'dictate';
    if(control.id==='rail-btn-auth')return typeof currentUser!=='undefined'&&currentUser?.id?'cabinet':'login';
    const id=control.tagName==='LABEL'?control.htmlFor:control.id;
    if(ids[id])return ids[id];
    const label=control.getAttribute('aria-label')||control.title||control.textContent;
    return byLabel.get(normalize(label));
  }
  const excluded='script,style,svg,canvas,audio,video,.material-symbols-rounded,.material-icons,[aria-hidden="true"],[hidden],.leaflet-tile-pane,.leaflet-control-attribution';
  const controlFor=target=>{if(!target?.closest)return null;const control=target.closest('button,a,input,select,textarea,label,[role="button"]');if(control)return control;if(target.closest(excluded))return null;return target.closest('h1,h2,h3,h4,h5,h6,p,li,dt,dd,td,th,legend,figcaption')||target;};
  function readable(control){
    if(control.closest(excluded)||control.getClientRects().length===0)return '';
    const named=control.getAttribute('aria-label')||control.title;
    if(named)return named;
    if(control.matches('input,textarea,select'))return [...(control.labels||[])].map(x=>x.textContent).join(' ')||control.getAttribute('placeholder')||'';
    const walker=document.createTreeWalker(control,NodeFilter.SHOW_TEXT),parts=[];let node;
    const semantic=control.matches('button,a,label,[role="button"],h1,h2,h3,h4,h5,h6,p,li,dt,dd,td,th,legend,figcaption');
    while((node=walker.nextNode())){const parent=node.parentElement;if(parent.closest(excluded)||parent.getClientRects().length===0||getComputedStyle(parent).visibility==='hidden')continue;if(!semantic&&parent!==control)continue;parts.push(node.textContent);}
    return parts.join(' ').replace(/\s+/g,' ').trim();
  }
  function announce(control){if(!enabled||!control||control.disabled)return;const known=keyFor(control),value=known?'':readable(control);const key=known||(value?'text:'+value.slice(0,2500):'');if(!key)return;if(currentControl===control)return;stop();currentControl=control;timer=setTimeout(()=>play(key,control),known?350:600);}
  document.addEventListener('pointerover',event=>{if(event.pointerType==='touch')return;announce(controlFor(event.target));});
  document.addEventListener('pointerout',event=>{const next=controlFor(event.relatedTarget);if(currentControl&&currentControl!==next){stop();currentControl=null;}});
  document.addEventListener('focusin',event=>announce(controlFor(event.target)));
  document.addEventListener('focusout',()=>{stop();currentControl=null;});
  document.addEventListener('click',event=>{if(event.target.closest?.('.imv-voice-button:not([data-imv-voice-mode])')){stop();currentControl=null;}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();currentControl=null;}});
  function toggle(){
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio){window.showToast?.(text('ამ ბრაუზერში ხმოვანი რეჟიმი მიუწვდომელია.','Voice mode is unavailable in this browser.'),'error');return;}
    context=context||new Audio();context.resume();stop();currentControl=null;enabled=!enabled;
    document.querySelectorAll('[data-imv-voice-mode]').forEach(b=>{b.setAttribute('aria-pressed',String(enabled));b.classList.toggle('is-enabled',enabled);b.title=text('ხმოვანი რეჟიმი','Voice mode')+' — '+(enabled?text('ჩართულია','On'):text('გამორთულია','Off'));});
    play(enabled?'mode_on':'mode_off');
  }
  function makeToggle(mobile){const b=document.createElement('button');b.type='button';b.dataset.imvVoiceMode='1';b.setAttribute('aria-pressed',String(enabled));b.setAttribute('aria-label',text('ხმოვანი რეჟიმი','Voice mode'));b.title=text('ხმოვანი რეჟიმი','Voice mode');b.className=mobile?'imv-ui-voice-menu':'imv-ui-voice-floating';b.classList.toggle('is-enabled',enabled);b.innerHTML='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4 6 8H3v8h3l5 4V4ZM15 8a5 5 0 0 1 0 8M18 5a9 9 0 0 1 0 14"/></svg>';if(mobile){const label=document.createElement('span');label.textContent=text('ხმოვანი რეჟიმი','Voice mode');b.append(label);}b.onclick=toggle;return b;}
  function mount(){const bubble=document.getElementById('ai-chat-bubble');if(bubble&&!document.querySelector('.imv-ui-voice-floating'))bubble.insertAdjacentElement('beforebegin',makeToggle(false));const menu=document.querySelector('.ammh-menu');if(menu&&!menu.querySelector('[data-imv-voice-mode]'))menu.prepend(makeToggle(true));}
  mount();let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;mount();});}).observe(document.body,{childList:true,subtree:true});
})();
