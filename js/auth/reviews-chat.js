window.imvEnsureChatTools=window.imvEnsureChatTools||async function(){if(window.imvChatSend)return;if(!window.imvChatToolsLoading)window.imvChatToolsLoading=new Promise((resolve,reject)=>{if(!document.querySelector('link[href*="interface-refinements.css"]')){const css=document.createElement('link');css.rel='stylesheet';css.href='/assets/css/interface-refinements.css?v=20261018-1';document.head.append(css);}const script=document.createElement('script');script.src='/assets/js/interface-refinements.js?v=20261018-1';script.onload=resolve;script.onerror=()=>{window.imvChatToolsLoading=null;reject(Error('Chat tools could not load. Refresh and retry.'));};document.head.append(script);});await window.imvChatToolsLoading;};
function imvChatImage(value) {
  if (typeof value !== 'string' || !value) return '';
  try {
    const url = new URL(value, location.origin);
    if (url.username || url.password) return '';
    if (url.origin === location.origin && (/^\/uploads\//.test(url.pathname) || url.pathname === '/private-image.php')) return url.href;
    if (url.protocol === 'https:' && ['images.inclusivemap.app', 'maps2.inclusivehub.ge'].includes(url.hostname)) return url.href;
  } catch {}
  return '';
}
function imvChatAvatar(value) {
  if (typeof value !== 'string' || !value) return '';
  try {
    const url = new URL(value, location.origin);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {}
  return '';
}
async function acOpenPhoto(src){if(!document.getElementById('chat-lightbox-modal')&&typeof ensureCabinetChatModals==='function')await ensureCabinetChatModals();document.getElementById('chat-lightbox-modal')?.style.setProperty('z-index','400150','important');openChatImageLightbox(src);}
const acText=(ge,en)=>currentLanguage==='en'?en:ge;
function acStyles(){if(document.getElementById('admin-chat-style'))return;const link=document.createElement('link');link.id='admin-chat-style';link.rel='stylesheet';link.href='/assets/css/admin-chat.css?v=20261122-neutral-chat-3';document.head.append(link);}
function acBody(message){return currentLanguage==='en'?(message?.message_en||message?.message_ge||message?.message||''):(message?.message_ge||message?.message_en||message?.message||'');}
function acCard(chat,drawer=false){acStyles();const unread=isChatUnread(chat),preview=acBody(chat.last_message)||acText('ფოტო','Photo');return `<button type="button" class="ac-pinned-card ${unread?'unread':''}" onclick="${drawer?"openDrawerChatThread('administration','','','','')":"openChatModalFromList('administration','','')"}" aria-label="${acText('ადმინისტრაციის ჩატი','Administration chat')}${unread?' · '+acText('წაუკითხავი','Unread'):''}"><span class="ac-team-icon material-symbols-rounded" aria-hidden="true">verified</span><span class="ac-card-copy"><strong>${acText('ადმინისტრაცია','Administration')} <svg class="ac-pin" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m16 3 5 5-4 1-3 5v4l-4-4-5-3 4-1 3-3 1-4Z"/><path d="m10 14-6 6"/></svg></strong><span>${vrEscape(preview)}</span><small>Inclusive Map · ${acText('ოფიციალური შეტყობინებები','Official announcements')}</small></span>${unread?'<span class="ac-unread-dot" aria-hidden="true"></span>':''}</button>`;}
function acComposer(formId,isAdmin){acStyles();const form=document.getElementById(formId);if(!form)return;form.classList.toggle('ac-composer-hidden',isAdmin);if(isAdmin)form.style.setProperty('display','none','important');else form.style.removeProperty('display');const id=formId+'-admin-note';document.getElementById(id)?.remove();if(isAdmin){const note=document.createElement('p');note.id=id;note.className='ac-readonly-note';note.textContent=acText('ადმინისტრაციის ოფიციალური შეტყობინებები · ეს ჩატი ყოველთვის შენთან რჩება.','Official announcements from our team · This conversation stays pinned.');form.before(note);}}
function acAnnouncement(msg){acStyles();const image=/^\/private-image\.php\?file=admin_[a-f0-9]{32}\.(jpg|png|webp|gif)$/.test(msg.image_url||'')?`<img src="${vrEscape(msg.image_url)}" alt="${acText('ადმინისტრაციის შეტყობინების ფოტო','Image from the Inclusive Map team')}" loading="lazy" tabindex="0" role="button" onclick="acOpenPhoto(this.src)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();acOpenPhoto(this.src)}">`:'';const action=msg.action_key==='training'?`<button type="button" class="ac-message-action" onclick="closeChatModal();window.openVolunteerTraining?.()">${acText('კურსის დაწყება / გაგრძელება','Start / continue course')} <span aria-hidden="true">↗</span></button>`:msg.action_key==='features'?`<button type="button" class="ac-message-action" onclick="closeChatModal();openDockModal('dock-modal-about')">${acText('გაიცანი Inclusive Map','Explore Inclusive Map')} <span aria-hidden="true">↗</span></button>`:'';return `<article class="ac-announcement"><div class="ac-message-head"><span class="material-symbols-rounded" aria-hidden="true">verified</span> Inclusive Map <small>${acText('ადმინისტრაცია','Team')}</small></div>${image}<p>${vrEscape(acBody(msg))}</p>${action}<time datetime="${new Date(msg.timestamp*1000).toISOString()}">${vrEscape(new Date(msg.timestamp*1000).toLocaleString(currentLanguage==='en'?'en-GB':'ka-GE',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}))}</time></article>`;}

// Volunteer reviews: anonymous public data, accessible forms and private cases.
const vrText=(ge,en)=>currentLanguage==='ge'?ge:en;
const vrEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let vrReturnFocus=null,vrActiveDialog=null,vrCsrf='',vrListVolunteer='',vrListSort='newest',vrListGeneration=0;
function vrDialog(id){const modal=document.getElementById(id);if(!modal)return;vrReturnFocus=vrReturnFocus||document.activeElement;if(vrActiveDialog&&vrActiveDialog!==modal){vrActiveDialog.hidden=true;vrActiveDialog.style.display='none';vrActiveDialog.classList.remove('active');}vrActiveDialog=modal;modal.hidden=false;modal.style.display='flex';modal.classList.add('active');requestAnimationFrame(()=>modal.querySelector('button,input,select,textarea')?.focus());}
function vrClose(id){const modal=document.getElementById(id);if(modal){modal.hidden=true;modal.style.display='none';modal.classList.remove('active');}if(vrActiveDialog===modal)vrActiveDialog=null;vrReturnFocus?.focus?.();vrReturnFocus=null;}
document.addEventListener('keydown',event=>{const modal=vrActiveDialog;if(!modal||modal.hidden)return;if(event.key==='Escape'){event.preventDefault();vrClose(modal.id);return;}if(event.key!=='Tab')return;const nodes=[...modal.querySelectorAll('button,input:not([type=hidden]),select,textarea,summary,[tabindex="0"]')].filter(n=>!n.disabled&&n.getClientRects().length);if(!nodes.length)return;const first=nodes[0],last=nodes[nodes.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}});
async function vrPost(body){if(!vrCsrf){const response=await fetch('/get_reviews.php',{cache:'no-store'});const data=await response.json();if(!response.ok||!data.csrf)throw Error(vrText('გთხოვთ გაიაროთ ავტორიზაცია.','Please sign in.'));vrCsrf=data.csrf;}const response=await fetch('/submit_review.php?lang='+(currentLanguage==='ge'?'ge':'en'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,csrf:vrCsrf})});const data=await response.json();if(!response.ok||!data.success){if(response.status===403)vrCsrf='';throw Error(data.error||vrText('სცადეთ ხელახლა.','Please try again.'));}return data;}
let currentSelectedRating=0;
window.setVolunteerRatingStars=function(rating){currentSelectedRating=rating;const caption=document.getElementById('vr-rating-caption');if(caption)caption.textContent=vrText(['აირჩიე შენი შეფასება','ძალიან რთული გამოცდილება','რთული გამოცდილება','საშუალო გამოცდილება','კარგი გამოცდილება','ძალიან კარგი გამოცდილება'][rating],['Choose your rating','Very difficult experience','Difficult experience','Fair experience','Good experience','Very good experience'][rating]);const hidden=document.getElementById('volunteer-review-rating-value');if(hidden)hidden.value=rating;document.querySelectorAll('.vr-stars label').forEach(label=>{const input=label.querySelector('input');label.classList.toggle('is-filled',Number(input.value)<=rating);input.checked=Number(input.value)===rating;});};
window.openVolunteerReviewModal=function(requestId,volunteerId){const form=document.getElementById('volunteer-review-form');if(!form)return;form.reset();setVolunteerRatingStars(0);document.getElementById('volunteer-review-request-id').value=requestId||'';document.getElementById('volunteer-review-volunteer-id').value=volunteerId||'';document.getElementById('vr-submit-status').textContent='';vrDialog('volunteer-review-modal');};
window.closeVolunteerReviewModal=()=>vrClose('volunteer-review-modal');
window.submitVolunteerReview=async function(event){event?.preventDefault();const form=document.getElementById('volunteer-review-form');if(!form.reportValidity())return;const button=document.getElementById('btn-review-submit');if(button.disabled)return;button.disabled=true;const status=document.getElementById('vr-submit-status');try{const data=new FormData(form),criteria={};for(const key of ['respect','communication','agreement','comfort']){const v=data.get('criteria['+key+']');if(v)criteria[key]=v;}const requestId=document.getElementById('volunteer-review-request-id').value,rating=Number(data.get('overall'));const result=await vrPost({request_id:requestId,volunteer_id:document.getElementById('volunteer-review-volunteer-id').value,rating,comment:document.getElementById('volunteer-review-comment').value.trim(),criteria});if(!result.already_saved){const lists=[typeof userRequests!=='undefined'?userRequests:[],window.cabinetRequestsData||[]];lists.forEach(rows=>rows?.forEach(r=>{if(String(r.id)===requestId)r.rating=rating;}));}vrClose('volunteer-review-modal');showToast(vrText('შეფასება შენახულია. გმადლობთ!','Review saved. Thank you!'),'success');if(typeof renderCabinet==='function')renderCabinet();if(typeof loadDrawerMissions==='function')loadDrawerMissions();window.dispatchEvent(new Event('volunteer-review-updated'));}catch(error){status.textContent=error.message;}finally{button.disabled=false;}};
window.dismissVolunteerReviewReminder=async function(){try{await vrPost({action:'dismiss',request_id:document.getElementById('volunteer-review-request-id').value});document.getElementById('vr-submit-status').textContent=vrText('ამ მისიაზე შეხსენება გამორთულია.','Reminders for this mission are off.');}catch(error){document.getElementById('vr-submit-status').textContent=error.message;}};
window.openVolunteerPrivateFeedback=function(requestId,reviewId='',kind='report'){let modal=document.getElementById('vr-private-modal');if(!modal){modal=document.createElement('div');modal.id='vr-private-modal';modal.className='scanner-modal-overlay';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','vr-private-title');document.body.append(modal);}modal.innerHTML='<div class="scanner-modal-content vr-panel"><div class="scanner-header"><h3 id="vr-private-title">'+(kind==='appeal'?vrText('შეფასების გასაჩივრება','Appeal a review'):kind==='feedback'?vrText('პირადი უკუკავშირი','Private feedback'):vrText('პრობლემის შეტყობინება','Report a problem'))+'</h3><button type="button" class="scanner-close" aria-label="'+vrText('დახურვა','Close')+'">×</button></div><p class="vr-note">'+vrText('ამ ტექსტს ხედავს მხოლოდ ადმინისტრაცია. საჯარო რეიტინგს ეს შეტყობინება თავისით არ ცვლის.','Only administrators can read this message. Sending it does not automatically change the public rating.')+'</p><form><label class="vr-question">'+vrText('აღწერე შემთხვევა (5–2000 სიმბოლო)','Describe what happened (5–2000 characters)')+'<textarea required minlength="5" maxlength="2000" rows="5"></textarea></label><p role="status" aria-live="polite"></p><button type="submit" class="scanner-btn scanner-btn-primary">'+vrText('გაგზავნა','Send')+'</button></form></div>';modal.querySelector('.scanner-close').onclick=()=>vrClose(modal.id);modal.querySelector('form').onsubmit=async event=>{event.preventDefault();const button=modal.querySelector('[type=submit]');if(button.disabled)return;button.disabled=true;try{const result=await vrPost({action:'case',request_id:requestId,review_id:reviewId,kind,message:modal.querySelector('textarea').value.trim()});vrClose(modal.id);showToast(result.already_saved?vrText('ამ შემთხვევაზე შეტყობინება უკვე შენახულია. პასუხს პროფილში ნახავ.','A case is already saved for this mission. Check your profile for a response.'):vrText('შეტყობინება შენახულია. პასუხს პროფილში ნახავ.','Message saved. Check your profile for a response.'),'success');}catch(error){modal.querySelector('[role=status]').textContent=error.message;}finally{button.disabled=false;}};vrDialog(modal.id);};
async function openReviewsListModal(volunteerId){vrListVolunteer=String(volunteerId||'');vrListSort='newest';document.getElementById('reviews-list-modal-title').textContent=volunteerId?vrText('მოხალისის შეფასებები','Volunteer reviews'):vrText('ჩემი მიმართვები','My cases');vrDialog('reviews-list-modal');const panel=document.querySelector('#reviews-list-modal > .vr-panel'),list=document.getElementById('reviews-list-container');if(panel)panel.scrollTop=0;if(list)list.scrollTop=0;await vrLoadReviews(1);if(panel)panel.scrollTop=0;if(list)list.scrollTop=0;}
window.openReviewsListModal=openReviewsListModal;
async function vrLoadReviews(page){const generation=++vrListGeneration,container=document.getElementById('reviews-list-container');if(!container)return;container.textContent=vrText('იტვირთება…','Loading…');try{const response=await fetch('/get_reviews.php?volunteer_id='+encodeURIComponent(vrListVolunteer)+'&page='+page+'&sort='+encodeURIComponent(vrListSort),{cache:'no-store'}),data=await response.json();if(generation!==vrListGeneration)return;if(!response.ok||!data.success)throw Error(vrText('შეფასებები ვერ ჩაიტვირთა.','Reviews could not be loaded.'));if(data.csrf)vrCsrf=data.csrf;const count=data.review_count||0,average=count?Number(data.average_rating).toFixed(1):'—';container.innerHTML='<section class="vr-score-board"><span class="vr-score-eyebrow">'+vrText('ერთად გავლილი გზის შეფასება','EXPERIENCES, TOGETHER')+'</span><div class="vr-score-total"><strong>'+average+'</strong><span>/ 5<small>'+count+' '+vrText('შეფასება','reviews')+'</small></span><span class="vr-score-spark" aria-hidden="true">★</span></div></section><p class="vr-note">'+vrText('ერთი დასრულებული მეგზურობა — ერთი შეფასება. ნაჩვენებია მოქმედი შეფასებების საშუალო.','One completed mission, one review. This is the average of published ratings.')+'</p><div class="vr-distribution">'+[5,4,3,2,1].map(n=>'<span>'+n+' ★</span><progress max="'+Math.max(count,1)+'" value="'+Number(data.distribution?.[n]||0)+'" aria-label="'+n+' / 5"></progress><span>'+Number(data.distribution?.[n]||0)+'</span>').join('')+'</div><label class="vr-question">'+vrText('დალაგება','Sort')+'<select data-vr-sort>'+[['newest',vrText('ახალი','Newest')],['highest',vrText('მაღალი შეფასება','Highest')],['lowest',vrText('დაბალი შეფასება','Lowest')]].map(([v,label])=>'<option value="'+v+'" '+(v===vrListSort?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+(data.reviews||[]).filter(r=>String(r.comment||'').trim()).map(r=>'<article class="vr-card">'+(r.comment?'<p>'+vrEscape(r.comment)+'</p>':'')+'<small>'+vrText('დასრულებული მეგზურობის შეფასება','Review of a completed mission')+(r.timestamp?' · '+new Date(r.timestamp*1000).toLocaleDateString(currentLanguage==='ge'?'ka-GE':'en-GB'):'')+'</small>'+(data.can_appeal?'<button type="button" class="vr-link" data-vr-appeal="'+vrEscape(r.id)+'">'+vrText('გასაჩივრება','Appeal')+'</button>':'')+'</article>').join('')+(!count?'<p>'+vrText('ამ მოხალისეს ჯერ არ აქვს შეფასებები.','This volunteer has no reviews yet.')+'</p>':'')+'<div>'+(page>1?'<button type="button" class="vr-link" data-vr-page="'+(page-1)+'">'+vrText('წინა','Previous')+'</button>':'')+(data.has_more?'<button type="button" class="vr-link" data-vr-page="'+(page+1)+'">'+vrText('შემდეგი','Next')+'</button>':'')+'</div>';
 if(!vrListVolunteer){container.replaceChildren();if(!data.my_cases?.length)container.textContent=vrText('პირადი შეტყობინებები ჯერ არ გაქვს.','You have no private cases yet.');}
 if(data.my_cases?.length){const box=document.createElement('section');box.className='vr-card';box.innerHTML='<h4>'+vrText('ჩემი მიმართვები','My cases')+'</h4>';const labels={open:vrText('განხილვაშია','Under review'),resolved:vrText('განხილულია','Resolved')};for(const item of data.my_cases){const article=document.createElement('article'),title=document.createElement('strong'),text=document.createElement('p'),answer=document.createElement('p');title.textContent='#'+item.id+' · '+(labels[item.status]||item.status);text.textContent=item.message;answer.textContent=item.resolution||vrText('ადმინისტრაციის პასუხის მოლოდინში','Awaiting an administrator response');article.append(title,text,answer);box.append(article);}container.append(box);}
 container.querySelector('[data-vr-sort]')?.addEventListener('change',event=>{vrListSort=event.target.value;vrLoadReviews(1);});container.querySelectorAll('[data-vr-page]').forEach(button=>button.onclick=()=>vrLoadReviews(Number(button.dataset.vrPage)));container.querySelectorAll('[data-vr-appeal]').forEach(button=>button.onclick=()=>openVolunteerPrivateFeedback('',button.dataset.vrAppeal,'appeal'));
 }catch(error){if(generation===vrListGeneration){container.textContent=error.message;const retry=document.createElement('button');retry.className='vr-link';retry.textContent=vrText('ხელახლა ცდა','Retry');retry.onclick=()=>vrLoadReviews(page);container.append(retry);}}}
function closeReviewsListModal(){vrListGeneration++;vrClose('reviews-list-modal');}
window.closeReviewsListModal=closeReviewsListModal;

// Live Chat Logic
let activeChatRequestId = null;
let chatPollingInterval = null;
let chatMessagesSeenCount = 0;

async function openChatModal(requestId, requesterName, volunteerName) {
  if(innerWidth>768){window.closeNotificationCenter?.();window.closeRailAccountMenu?.();}
  let groupChat=null;
  if (requestId!=='administration' && !String(requestId).startsWith('friend:') && !String(requestId).startsWith('group:')) {
    try {const data=await(await fetch('/chat.php?group_for='+encodeURIComponent(requestId),{cache:'no-store'})).json();if(data.success&&data.group){groupChat=data.group;requestId=groupChat.id;}}catch(error){}
  }
  if (typeof ensureCabinetChatModals === 'function') {
    await ensureCabinetChatModals();
  }
  activeChatRequestId = requestId;
  window.imvRestoreChatDraft?.('chat-message-input',activeChatRequestId);
  const modal = document.getElementById('chat-modal');
  if (!modal) return;
  modal.style.removeProperty('display');
  if(!modal.querySelector('.chat-return-list')){
    const header=[...modal.querySelector('.scanner-modal-content').children].find(el=>el.querySelector('#chat-title'));
    if(header){
      const back=document.createElement('button');back.type='button';back.className='chat-return-list';back.setAttribute('aria-label',acText('ჩატების სიაში დაბრუნება','Back to conversations'));back.textContent=acText('უკან','Back');back.onclick=event=>{event.stopPropagation();closeChatModal();openChatListModal();};header.prepend(back);
      if(!document.getElementById('chat-return-list-style')){const style=document.createElement('style');style.id='chat-return-list-style';style.textContent='#chat-modal .chat-return-list{display:none}@media(max-width:768px){#chat-modal .chat-return-list{display:inline-flex;align-items:center;gap:3px;flex:none;min-height:36px;padding:5px 7px;border:0;border-radius:9px;background:var(--background,#f4f4f4);color:var(--heading,#2a2a2a);font:600 12px var(--font-firago),sans-serif;cursor:pointer}#chat-modal .chat-return-list .material-symbols-rounded{font-size:19px}#chat-modal .scanner-modal-content>div:first-child>div{min-width:0;flex:1}#chat-modal #chat-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}';document.head.append(style);}
    }
  }

  // Check for associated request note
  let associatedReq = null;
  if (typeof userRequests !== 'undefined' && Array.isArray(userRequests)) {
    associatedReq = userRequests.find(r => r.id === requestId);
  }
  if (!associatedReq && typeof volunteerRequests !== 'undefined' && Array.isArray(volunteerRequests)) {
    associatedReq = volunteerRequests.find(r => r.id === requestId);
  }

  const existingNoteStrip = document.getElementById('chat-mission-note-strip');
  if (existingNoteStrip) existingNoteStrip.remove();

  if (associatedReq && associatedReq.comment) {
    const isGeLang = typeof currentLanguage !== 'undefined' ? currentLanguage === 'ge' : true;
    const noteStrip = document.createElement('div');
    noteStrip.id = 'chat-mission-note-strip';
    noteStrip.style.cssText = 'background: rgba(218,80,11, 0.08); border-bottom: 1px solid rgba(218,80,11, 0.2); padding: 8px 16px; font-size: 0.78rem; display: flex; align-items: flex-start; gap: 8px; color: var(--heading, #171717); font-family: var(--font-firago, sans-serif);';
    noteStrip.innerHTML = `
      <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">edit_note</span>
      <div style="flex: 1; min-width: 0;">
        <strong style="color: var(--primary, #da500b); font-size: 0.72rem; display: block; font-weight: 700;">${isGeLang ? 'შშმ პირის დამატებითი შენიშვნა / კომენტარი:' : 'Requester Note / Special Instructions:'}</strong>
        <span style="display: block; font-weight: 500; color: var(--text, #404040); line-height: 1.35; margin-top: 2px;" data-mission-note></span>
      </div>
    `;
    noteStrip.querySelector('[data-mission-note]').textContent = associatedReq.comment;
    const chatModalContent = document.querySelector('#chat-modal .scanner-modal-content');
    if (chatModalContent) {
      const chatMessages = document.getElementById('chat-messages-container');
      if (chatMessages) {
        chatModalContent.insertBefore(noteStrip, chatMessages);
      }
    }
  }
  
  const isGroup=String(requestId).startsWith('group:');
  const otherName = isGroup ? (currentLanguage==='ge'?'მისიის ჯგუფური ჩატი':'Mission group chat') : (String(requestId).startsWith('friend:') || currentUser.role === 'requester' ? (volunteerName || associatedReq?.volunteer_name) : (requesterName || associatedReq?.user_name)) || acText('მონაწილე','Participant');
  const titleEl = document.getElementById('chat-title');
  const subtitleEl = document.getElementById('chat-subtitle');
  acComposer('chat-composer-form',requestId==='administration');
  if (titleEl) titleEl.textContent = requestId==='administration'?acText('ადმინისტრაცია','Administration'):otherName;
  if (subtitleEl) subtitleEl.textContent = requestId==='administration'?acText('ოფიციალური შეტყობინებები','Official announcements'):isGroup ? (groupChat?.group_participants||[]).join(' · ') : (currentLanguage === 'ge' ? 'აქტიური საუბარი' : 'Active conversation');
  
  const container = document.getElementById('chat-messages-container');
  if (container) container.innerHTML = imvLoadingSkeleton('messages', acText('შეტყობინებები იტვირთება…', 'Loading messages…'));
  
  // The chat replaces the current account/mission overlay instead of sitting behind it.
  if (typeof window.closeMobileMissions === 'function') window.closeMobileMissions();
  if (typeof closeCabinetModal === 'function') closeCabinetModal();
  if (typeof closeChatListModal === 'function') closeChatListModal();
  modal.classList.add('active');
  positionPaletteChatList();
  if (typeof window.syncMobileDockPill === 'function') window.syncMobileDockPill();
  
  loadChatMessages(true);
  
  if (chatPollingInterval) clearInterval(chatPollingInterval);
  chatPollingInterval = setInterval(() => {
    if(!document.hidden)loadChatMessages(false);
  }, 3000);
}

function closeChatModal() {
  const modal = document.getElementById('chat-modal');
  if (modal) modal.classList.remove('active');
  activeChatRequestId = null;
  if (chatPollingInterval) {
    clearInterval(chatPollingInterval);
    chatPollingInterval = null;
  }
}

async function loadChatMessages(scrollToBottom = false) {
  if (!activeChatRequestId) return;
  const loadedRequestId = activeChatRequestId;
  const container = document.getElementById('chat-messages-container');
  if (!container) return;
  try {
    const data=await window.loadIncrementalFeed('/chat.php',{request_id:loadedRequestId,delta:1,lang:currentLanguage},'modal-thread:'+loadedRequestId);
    data.messages=data.rows;
    if(activeChatRequestId===loadedRequestId&&String(loadedRequestId).startsWith('group:')&&data.group_participants)document.getElementById('chat-subtitle').textContent=data.group_participants.join(' · ');
    if (activeChatRequestId !== loadedRequestId) return;
    if (!data.changed && !scrollToBottom && !container.querySelector('.imv-skeleton, .imv-chat-load-error')) return;
    if (data.success) {
      if (data.messages.length === 0) {
        container.innerHTML = `<div style="text-align:center; padding:40px 20px; color:var(--text-light); font-family:var(--font-firago); font-size:0.84rem;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; vertical-align: middle; color: #e7550c; margin-right: 4px;">waving_hand</span> ${currentLanguage === 'ge' ? 'მიესალმეთ ერთმანეთს ჩატში!' : 'Say hello to each other in chat!'}</div>`;
        return;
      }
      
      let html = '';
      data.messages.forEach(msg => {
        if(msg.kind==='admin_announcement'){html+=acAnnouncement(msg);return;}
        if (msg.kind === 'companion_event') {
          const escape = value => String(value || '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
          const isGe = currentLanguage === 'ge';
          const label = msg.event_type === 'offered' ? (isGe ? 'მეგზურმა დახმარება შემოგთავაზათ' : 'Volunteer offered help') : (isGe ? 'მეგზურის დახმარება დადასტურდა' : 'Volunteer help confirmed');
          const missionId=msg.mission_id||msg.request_id;
          html += `<article class="chat-companion-event"><small>${isGe ? 'მეგზურობის განაცხადი' : 'Companion request'}</small><a href="/?mission=${encodeURIComponent(missionId)}" data-mission-link="${escape(missionId)}"><strong>${label}${msg.request_code?' · '+escape(msg.request_code):''}</strong></a><span>${escape(msg.place_title)}</span>${msg.date_time ? `<span>${escape(msg.date_time)}</span>` : ''}${msg.meeting_point ? `<span>${escape(msg.meeting_point)}</span>` : ''}</article>`;
          return;
        }
        const isMe = msg.sender_id === currentUser.id;
        const bubbleClass = isMe ? 'sent' : 'received';
        const timeStr = new Date(msg.timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        const imageUrl = imvChatImage(msg.image_url);
        const imgHtml = imageUrl ? `<img src="${vrEscape(imageUrl)}" class="chat-bubble-image" onclick="openChatImageLightbox(this.src)" alt="Chat Image" style="cursor:pointer">` : '';
        const avatarUrl = imvChatAvatar(msg.sender_avatar);
        const senderName = vrEscape(msg.sender_name || '');
        const avatarChar = vrEscape(String(msg.sender_name || 'U').charAt(0).toUpperCase());
        const guideAvatar = msg.sender_is_mission_guide === true
          ? ` class="chat-guide-avatar" role="img" aria-label="${senderName} · ${acText('მოხალისე','Volunteer')}"`
          : '';
        const avatarHtml = avatarUrl
          ? `<img src="${vrEscape(avatarUrl)}"${guideAvatar} style="width:28px;height:28px;border-radius:50%;object-fit:cover;flex-shrink:0" title="${senderName}">`
          : `<div${guideAvatar} style="width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0" title="${senderName}">${avatarChar}</div>`;
        html += `
          <div style="display: flex; align-items: flex-end; gap: 8px; width: 100%; margin-bottom: 6px; justify-content: ${isMe ? 'flex-end' : 'flex-start'};">
            ${!isMe ? avatarHtml : ''}
            <div class="chat-bubble ${bubbleClass}" style="max-width: 70%; margin: 0;">
              <div style="font-weight: 700; font-size: 0.72rem; margin-bottom: 3px; opacity: 0.95;">${senderName}</div>
              ${msg.message ? `<div style="white-space:pre-wrap;overflow-wrap:anywhere">${vrEscape(msg.message)}</div>` : ''}
              ${imgHtml}
              <span class="chat-message-meta">${timeStr}</span>
            </div>
            ${isMe ? avatarHtml : ''}
          </div>
        `;
      });
      const oldScroll=container.scrollTop,nearBottom=container.scrollHeight-container.clientHeight-oldScroll<80;
      container.innerHTML = html;
      if (scrollToBottom || nearBottom) {
        container.scrollTo({top:container.scrollHeight,behavior:'instant'});
      }
      if(!scrollToBottom&&!nearBottom){container.scrollTop=oldScroll;window.imvChatNewMessages?.(container,Math.max(0,data.messages.length-chatMessagesSeenCount));}
      chatMessagesSeenCount = data.messages.length;

      if (data.messages.length > 0) {
        const latestByRequest = new Map();
        data.messages.forEach(msg => latestByRequest.set(msg.request_id, msg));
        await Promise.all([...latestByRequest].map(([requestId,msg])=>markChatRead(requestId,msg)));
      }
    }
  } catch (err) {
    console.error("Failed to load chat messages:", err);
    if (activeChatRequestId === loadedRequestId && container.querySelector('.imv-skeleton')) {
      container.innerHTML = '<p class="imv-chat-load-error" role="status">' +
        acText('შეტყობინებები ვერ ჩაიტვირთა.', 'Could not load messages.') + '</p>';
    }
  }
}

async function sendChatMessage(event, customImageUrl = null) {
  event?.preventDefault();if(!activeChatRequestId)return;
  await window.imvEnsureChatTools();
  return window.imvChatSend({inputId:'chat-message-input',requestId:activeChatRequestId,imageUrl:customImageUrl,load:loadChatMessages,isCurrent:()=>activeChatRequestId});
}

async function handleChatPhotoUpload(event) {window.imvChatPickPhoto(event,'chat-message-input',activeChatRequestId);}

function openChatImageLightbox(src) {
  const modal = document.getElementById('chat-lightbox-modal');
  const img = document.getElementById('chat-lightbox-img');
  const downloadLink = document.getElementById('chat-lightbox-download');
  
  if (modal && img) {
    img.src = src;
    if (downloadLink) downloadLink.href = src;
    modal.classList.add('active');
  }
}

function closeChatImageLightbox() {
  const modal = document.getElementById('chat-lightbox-modal');
  if (modal) {
    modal.classList.remove('active');
  }
}

function openChatListModal() {
  if(innerWidth>768){window.closeNotificationCenter?.();window.closeRailAccountMenu?.();}
  const modal = document.getElementById('chat-list-modal');
  if (!modal) return;
  modal.style.removeProperty('display');
  if (modal.classList.contains('active')) {
    modal.classList.remove('active');
    return;
  }
  modal.classList.add('active');
  positionPaletteChatList();
  
  renderChatList();
}

function closeChatListModal() {
  const modal = document.getElementById('chat-list-modal');
  if (modal) modal.classList.remove('active');
}

// A completed touch uses the dock button's normal click action even if the
// browser drops its synthesized click while the dock is still initializing.
const mobileChatButton = document.getElementById('mobile-chat-btn');
if (mobileChatButton) {
  let start = null;
  mobileChatButton.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.changedTouches[0] : null;
  }, {passive: true});
  mobileChatButton.addEventListener('touchcancel', () => { start = null; }, {passive: true});
  mobileChatButton.addEventListener('touchend', event => {
    const touch = event.changedTouches[0];
    const began = start;
    start = null;
    if (!began || touch.identifier !== began.identifier || event.touches.length ||
        !event.cancelable || event.defaultPrevented ||
        Math.hypot(touch.clientX - began.clientX, touch.clientY - began.clientY) > 10 ||
        !mobileChatButton.contains(document.elementFromPoint(touch.clientX, touch.clientY))) return;
    event.preventDefault();
    mobileChatButton.click();
  }, {passive: false});
}

function formatUserActivityStatus(lastActiveTimestamp) {
  if (!lastActiveTimestamp) {
    return currentLanguage === 'ge' ? 'offline' : 'offline';
  }
  const now = Math.floor(Date.now() / 1000);
  const diff = now - lastActiveTimestamp;
  
  if (diff <= 15) {
    return currentLanguage === 'ge' ? 'ონლაინ' : 'Online';
  }
  
  if (diff < 60) {
    return currentLanguage === 'ge' ? `აქტიური იყო ${diff} წამის წინ` : `Active ${diff}s ago`;
  }
  
  const diffMins = Math.floor(diff / 60);
  if (diffMins < 60) {
    return currentLanguage === 'ge' ? `აქტიური იყო ${diffMins} წუთის წინ` : `Active ${diffMins}m ago`;
  }
  
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) {
    return currentLanguage === 'ge' ? `აქტიური იყო ${diffHours} საათის წინ` : `Active ${diffHours}h ago`;
  }
  
  const diffDays = Math.floor(diffHours / 24);
  return currentLanguage === 'ge' ? `აქტიური იყო ${diffDays} დღის წინ` : `Active ${diffDays}d ago`;
}

// Shared conversation controls for the desktop popup and the mobile drawer.
function imvChatListSurface(container, drawer) {
  const owner = String(currentUser.id);
  let state = container._chatListState;
  if (state && state.owner === owner) return state;
  state?.toolbar.remove();
  container.replaceChildren();
  const toolbar = document.createElement('div');
  toolbar.className = 'imv-chat-toolbar';
  toolbar.innerHTML = `<div class="imv-chat-search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input type="search" autocomplete="off"><button type="button" class="imv-chat-clear" hidden><span aria-hidden="true">×</span></button></div><div class="imv-chat-filters" role="group"></div><p class="imv-chat-results" role="status" aria-live="polite" aria-atomic="true"></p>`;
  container.before(toolbar);
  container.classList.add('imv-chat-list');
  state = {owner, container, toolbar, drawer, chats: [], query: '', filter: 'all', limit: 30, generation: 0, loading: false, hasMore: false};
  container._chatListState = state;
  const input = toolbar.querySelector('input');
  const clear = toolbar.querySelector('button');
  input.addEventListener('input', () => {state.query = input.value; imvRenderChatList(state);});
  clear.addEventListener('click', () => {state.query = ''; input.value = ''; imvRenderChatList(state); input.focus();});
  const filters = toolbar.querySelector('.imv-chat-filters');
  for (const key of ['all', 'unread', 'groups']) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.chatFilter = key;
    button.addEventListener('click', () => {state.filter = key; container.scrollTop = 0; imvRenderChatList(state);});
    filters.append(button);
  }
  return state;
}

function imvConversationName(chat) {
  if (chat.is_admin_chat) return acText('ადმინისტრაცია', 'Administration');
  if (chat.is_group_chat) return acText('მისიის ჯგუფური ჩატი', 'Mission group chat');
  return (String(chat.requester_id) === String(currentUser.id) ? chat.volunteer_name : chat.user_name) || acText('მომხმარებელი', 'User');
}

function imvChatPlaceTitle(chat) {
  const title = chat.place_title || '';
  if (currentLanguage !== 'en' || !title || !Array.isArray(window.places)) return title;
  const placeId = String(chat.place_id || '');
  const place = window.places.find(item => placeId
    ? String(item.id) === placeId
    : item.titleGE === title);
  return place?.titleEN || title;
}

function imvChatConversations(requests) {
  const conversations = new Map();
  for (const chat of requests) {
    if (chat.chat_hidden || !['offered', 'accepted', 'completed'].includes(chat.status) ||
      !(chat.is_group_chat || String(chat.requester_id) === String(currentUser.id) || String(chat.volunteer_id) === String(currentUser.id))) continue;
    const key = chat.is_admin_chat ? 'administration' : chat.is_group_chat || String(chat.id).startsWith('friend:') ? String(chat.id) : JSON.stringify([String(chat.requester_id), String(chat.volunteer_id)].sort());
    const existing = conversations.get(key);
    const unread = isChatUnread(chat);
    if (!existing) conversations.set(key, {...chat, conversation_unread: unread});
    else {
      const anyUnread = existing.conversation_unread || unread;
      if (Number(chat.last_message?.timestamp || 0) > Number(existing.last_message?.timestamp || 0)) Object.assign(existing, chat);
      existing.conversation_unread = anyUnread;
    }
  }
  return [...conversations.values()].sort((a, b) => Number(!!b.is_admin_chat) - Number(!!a.is_admin_chat) || Number(b.last_message?.timestamp || b.timestamp || 0) - Number(a.last_message?.timestamp || a.timestamp || 0));
}

function imvRenderChatList(state) {
  if (typeof currentUser === 'undefined' || String(currentUser?.id) !== state.owner) return;
  const {container, toolbar} = state;
  const input = toolbar.querySelector('input');
  input.placeholder = acText('მოძებნე ჩატებში', 'Search chats');
  input.setAttribute('aria-label', acText('ძიება სახელით, ადგილით ან შეტყობინებით', 'Search by name, place or message'));
  const clear = toolbar.querySelector('.imv-chat-clear');
  clear.hidden = !state.query;
  clear.setAttribute('aria-label', acText('ძიების გასუფთავება', 'Clear search'));
  toolbar.querySelector('.imv-chat-filters').setAttribute('aria-label', acText('ჩატების ფილტრი', 'Filter chats'));
  const labels = {all: acText('ყველა', 'All'), unread: acText('წაუკითხავი', 'Unread'), groups: acText('ჯგუფები', 'Groups')};
  toolbar.querySelectorAll('[data-chat-filter]').forEach(button => {
    button.textContent = labels[button.dataset.chatFilter];
    button.setAttribute('aria-pressed', String(button.dataset.chatFilter === state.filter));
  });
  const query = state.query.trim().toLocaleLowerCase();
  const matches = state.chats.filter(chat => {
    if (state.filter === 'unread' && !chat.conversation_unread) return false;
    if (state.filter === 'groups' && !chat.is_group_chat) return false;
    return !query || [imvConversationName(chat), chat.place_title, imvChatPlaceTitle(chat), acBody(chat.last_message), ...(chat.group_participants || [])].join(' ').toLocaleLowerCase().includes(query);
  });
  toolbar.querySelector('.imv-chat-results').textContent = state.loading && !state.chats.length ? acText('ჩატები იტვირთება…', 'Loading chats…') : `${matches.length} ${acText('ჩატი', 'chats')}${state.hasMore ? acText(' · მეტი ჩატიც ხელმისაწვდომია', ' · more chats available') : ''}`;
  container._feedObserver?.disconnect();
  container.replaceChildren();
  if (!matches.length && state.loading && !state.chats.length) {
    container.innerHTML = imvLoadingSkeleton('conversations', acText('ჩატები იტვირთება…', 'Loading chats…'));
  } else if (!matches.length) {
    const empty = document.createElement('p');
    empty.className = 'imv-chat-empty';
    empty.textContent = state.error ? acText('ჩატები ვერ ჩაიტვირთა. სცადე თავიდან.', 'Could not load chats. Please retry.') : query ? acText('ჩატი ვერ მოიძებნა. სცადე სხვა სახელი ან გაასუფთავე ძიება.', 'No chats found. Try another name or clear your search.') : state.filter === 'unread' ? acText('წაუკითხავი ჩატი არ გაქვს.', 'You have no unread chats.') : state.filter === 'groups' ? acText('ჯგუფური ჩატი ჯერ არ გაქვს.', 'You have no group chats yet.') : acText('აქტიური ჩატი ჯერ არ გაქვს.', 'You have no active chats yet.');
    container.append(empty);
  }
  for (const chat of matches) {
    if (chat.is_admin_chat) {
      const template = document.createElement('template');
      template.innerHTML = acCard({...chat, last_read_message_id: chat.last_read_message_id}, state.drawer);
      template.content.firstElementChild.dataset.chatId = String(chat.id);
      container.append(template.content);
      continue;
    }
    const name = imvConversationName(chat);
    const mine = String(chat.requester_id) === state.owner;
    const avatar = mine ? chat.volunteer_avatar : chat.user_avatar;
    const row = document.createElement('button');
    row.type = 'button';
    row.dataset.chatId = String(chat.id);
    row.className = 'imv-chat-row' + (chat.conversation_unread ? ' unread' : '');
    row.setAttribute('aria-label', name + (chat.conversation_unread ? ' · ' + acText('წაუკითხავი', 'Unread') : ''));
    row.innerHTML = '<span class="imv-chat-avatar"></span><span class="imv-chat-copy"><span class="imv-chat-row-top"><strong></strong><time></time></span><span class="imv-chat-preview"></span><span class="imv-chat-place"></span></span>';
    const avatarHost = row.querySelector('.imv-chat-avatar');
    avatarHost.textContent = chat.is_group_chat ? '↗' : name.charAt(0).toUpperCase();
    if (avatar && /^(https?:\/\/|\/|assets\/)/i.test(avatar) && !String(avatar).startsWith('//')) {
      const image = document.createElement('img');
      image.src = avatar;
      image.alt = '';
      image.loading = 'lazy';
      image.addEventListener('error', () => image.remove(), {once: true});
      avatarHost.append(image);
    }
    row.querySelector('strong').textContent = name;
    const stamp = Number(chat.last_message?.timestamp || 0);
    if (stamp > 0 && Number.isFinite(stamp)) {
      const date = new Date(stamp * 1000);
      if (!Number.isNaN(date.getTime())) {
        row.querySelector('time').dateTime = date.toISOString();
        row.querySelector('time').textContent = date.toLocaleDateString(currentLanguage === 'en' ? 'en-GB' : 'ka-GE', {day: 'numeric', month: 'short'});
      }
    }
    row.querySelector('.imv-chat-preview').textContent = chat.last_message ? acBody(chat.last_message) || acText('ფოტო', 'Photo') : acText('საუბარი ჯერ არ დაწყებულა', 'No messages yet');
    row.querySelector('.imv-chat-place').textContent = imvChatPlaceTitle(chat) || (chat.is_group_chat ? `${(chat.group_participants || []).length} ${acText('მონაწილე', 'participants')}` : '');
    if (chat.conversation_unread) {
      const dot = document.createElement('span');
      dot.className = 'imv-chat-unread';
      dot.setAttribute('aria-hidden', 'true');
      row.append(dot);
    }
    row.addEventListener('click', () => {
      if (String(currentUser?.id) !== state.owner) return;
      if (state.drawer) openDrawerChatThread(chat.id, name, imvChatPlaceTitle(chat), avatar || '', chat.comment || '');
      else openChatModalFromList(chat.id, chat.user_name || '', chat.volunteer_name || '');
    });
    container.append(row);
  }
  if (state.error) {
    const retry = document.createElement('button');
    retry.type = 'button'; retry.className = 'imv-chat-retry';
    retry.textContent = acText('თავიდან ცდა', 'Retry');
    retry.onclick = () => imvLoadConversationList(container, state.drawer, false);
    container.append(retry);
  } else if (state.hasMore && !state.loading) {
    window.attachFeedMore(container, true, () => imvLoadConversationList(container, state.drawer, true));
    // Search must not silently crawl every page; the user chooses to load more.
    container._feedObserver?.disconnect();
  }
}

async function imvLoadConversationList(container, drawer, more) {
  if (!container || typeof currentUser === 'undefined' || !currentUser?.id) return;
  acStyles();
  const state = imvChatListSurface(container, drawer);
  if (more && state.loading) return;
  const generation = ++state.generation;
  state.limit = more ? state.limit + 30 : 30;
  state.loading = true; state.error = false;
  imvRenderChatList(state);
  const feedKey = drawer ? 'loadDrawerChatList' : 'renderChatList';
  try {
    const [feed, groupData, friendData] = await Promise.all([
      window.loadIncrementalFeed('/get_requests.php', {feed: 'chat', limit: state.limit}, feedKey),
      fetch('/chat.php?group_list=1', {cache: 'no-store'}).then(r => {if (!r.ok) throw Error('groups'); return r.json();}),
      fetch('/chat.php?friend_list=1', {cache: 'no-store'}).then(r => {if (!r.ok) throw Error('friends'); return r.json();})
    ]);
    if (generation !== state.generation || String(currentUser?.id) !== state.owner) return;
    const groups = groupData.success ? groupData.chats : [];
    const friends = friendData.success ? friendData.chats : [];
    const groupRequests = new Set(groups.map(chat => String(chat.group_request_id)));
    const requests = [...feed.rows.filter(chat => !groupRequests.has(String(chat.id))), ...groups, ...friends];
    window.friendChatUnreadCount = friends.filter(isChatUnread).length;
    updateChatUnreadFromRequests(requests);
    state.chats = imvChatConversations(requests);
    state.hasMore = !!feed.has_more;
  } catch (_) {
    if (generation !== state.generation || String(currentUser?.id) !== state.owner) return;
    state.error = true;
  } finally {
    if (generation === state.generation && String(currentUser?.id) === state.owner) {
      state.loading = false;
      imvRenderChatList(state);
    }
  }
}

// The notification poll owns live updates; keep the visible list and badges in sync.
window.addEventListener('imv:chat-feed', event => {
  const detail = event.detail;
  if (!detail || typeof currentUser === 'undefined' || String(currentUser?.id) !== detail.owner) return;
  for (const container of document.querySelectorAll('.imv-chat-list')) {
    const state = container._chatListState;
    if (!state || state.owner !== detail.owner || state.loading || !container.getClientRects().length) continue;
    const modal = container.closest('#chat-list-modal');
    if (modal && !modal.classList.contains('active')) continue;
    const drawer = container.closest('.drawer-view');
    if (drawer && !drawer.classList.contains('active')) continue;
    const chats = imvChatConversations(detail.requests);
    const signature = JSON.stringify(chats);
    if (state.liveSignature === signature) continue;
    state.liveSignature = signature;
    const scroll = container.scrollTop;
    const focused = container.contains(document.activeElement) ? document.activeElement?.dataset.chatId : null;
    state.chats = chats;
    state.hasMore = detail.hasMore;
    state.error = false;
    imvRenderChatList(state);
    if (focused) [...container.querySelectorAll('[data-chat-id]')].find(row => row.dataset.chatId === focused)?.focus({preventScroll:true});
    container.scrollTop = scroll;
  }
});

async function renderChatList(more = false) {
  return imvLoadConversationList(document.getElementById('chat-list-container'), false, more);
}

function openChatModalFromList(requestId, requesterName, volunteerName) {
  closeChatListModal();
  openChatModal(requestId, requesterName, volunteerName);
}

function positionPaletteChatList() {
  const modal = document.getElementById('chat-modal')?.classList.contains('active')
    ? document.getElementById('chat-modal') : document.getElementById('chat-list-modal');
  if (!modal?.classList.contains('active')) return;
  const enabled = innerWidth > 768 && getComputedStyle(document.documentElement).getPropertyValue('--palette-single-pane').trim() === '1';
  modal.classList.toggle('palette-chat-callout', enabled);
  if (!enabled) return;
  const rail = document.getElementById('apple-desktop-rail');
  const anchor = ['rail-auth-menu-messages','rail-btn-messages'].map(id=>document.getElementById(id)).find(el=>el?.getBoundingClientRect().height);
  const panel = modal.querySelector('.scanner-modal-content');
  if (!rail || !panel) return;
  const rect = anchor?.getBoundingClientRect() || rail.getBoundingClientRect();
  const drawer = document.querySelector('.desktop-left-column');
  const left = Math.min(rail.getBoundingClientRect().right + 4, innerWidth - 120);
  const width = Math.min((drawer?.offsetWidth || 440) - 4, innerWidth - left - 16);
  const height = (drawer?.getBoundingClientRect().height || innerHeight - 32) / 2;
  panel.style.setProperty('--chat-callout-width', width + 'px');
  panel.style.setProperty('--chat-callout-height', height + 'px');
  panel.style.setProperty('--chat-callout-left', left + 'px');
  const top = Math.max(16, Math.min(rect.top - 10, innerHeight - height - 16));
  panel.style.setProperty('--chat-callout-top', top + 'px');
  panel.style.setProperty('--chat-arrow-y', Math.max(20, Math.min(rect.top + rect.height / 2 - top, height - 20)) + 'px');
}
addEventListener('resize', positionPaletteChatList);
document.addEventListener('click', event => {
  const modal = document.getElementById('chat-list-modal');
  if (modal?.classList.contains('active') && modal.classList.contains('palette-chat-callout') &&
      !modal.querySelector('.scanner-modal-content').contains(event.target) &&
      !event.target.closest('#rail-auth-menu-messages,#rail-btn-messages')) closeChatListModal();
});
document.addEventListener('keydown', event => { if(event.key==='Escape')closeChatListModal(); });
