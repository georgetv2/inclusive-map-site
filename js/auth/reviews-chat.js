window.imvEnsureChatTools=window.imvEnsureChatTools||async function(){if(window.imvChatSend)return;if(!window.imvChatToolsLoading)window.imvChatToolsLoading=new Promise((resolve,reject)=>{if(!document.querySelector('link[href*="interface-refinements.css"]')){const css=document.createElement('link');css.rel='stylesheet';css.href='/assets/css/interface-refinements.css?v=20261018-1';document.head.append(css);}const script=document.createElement('script');script.src='/assets/js/interface-refinements.js?v=20261018-1';script.onload=resolve;script.onerror=()=>{window.imvChatToolsLoading=null;reject(Error('Chat tools could not load. Refresh and retry.'));};document.head.append(script);});await window.imvChatToolsLoading;};
async function acOpenPhoto(src){if(!document.getElementById('chat-lightbox-modal')&&typeof ensureCabinetChatModals==='function')await ensureCabinetChatModals();document.getElementById('chat-lightbox-modal')?.style.setProperty('z-index','400150','important');openChatImageLightbox(src);}
const acText=(ge,en)=>currentLanguage==='en'?en:ge;
function acStyles(){if(document.getElementById('admin-chat-style'))return;const link=document.createElement('link');link.id='admin-chat-style';link.rel='stylesheet';link.href='/assets/css/admin-chat.css?v=20261015.2';document.head.append(link);}
function acBody(message){return currentLanguage==='en'?(message?.message_en||message?.message_ge||message?.message||''):(message?.message_ge||message?.message_en||message?.message||'');}
function acCard(chat,drawer=false){acStyles();const unread=isChatUnread(chat),preview=acBody(chat.last_message)||acText('ფოტო','Photo');return `<button type="button" class="ac-pinned-card ${unread?'unread':''}" onclick="${drawer?"openDrawerChatThread('administration','','','','')":"openChatModalFromList('administration','','')"}" aria-label="${acText('ადმინისტრაციის ჩატი','Administration chat')}${unread?' · '+acText('წაუკითხავი','Unread'):''}"><span class="ac-team-icon material-symbols-rounded" aria-hidden="true">verified</span><span class="ac-card-copy"><strong>${acText('ადმინისტრაცია','Administration')} <svg class="ac-pin" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m16 3 5 5-4 1-3 5v4l-4-4-5-3 4-1 3-3 1-4Z"/><path d="m10 14-6 6"/></svg></strong><span>${vrEscape(preview)}</span><small>Inclusive Map · ${acText('ოფიციალური შეტყობინებები','Official announcements')}</small></span>${unread?'<span class="ac-unread-dot" aria-hidden="true"></span>':''}</button>`;}
function acComposer(formId,isAdmin){acStyles();const form=document.getElementById(formId);if(!form)return;form.classList.toggle('ac-composer-hidden',isAdmin);if(isAdmin)form.style.setProperty('display','none','important');else form.style.setProperty('display','flex','important');const id=formId+'-admin-note';document.getElementById(id)?.remove();if(isAdmin){const note=document.createElement('p');note.id=id;note.className='ac-readonly-note';note.textContent=acText('ადმინისტრაციის ოფიციალური შეტყობინებები · ეს ჩატი ყოველთვის შენთან რჩება.','Official announcements from our team · This conversation stays pinned.');form.before(note);}}
function acAnnouncement(msg){acStyles();const image=/^\/uploads\/admin-chat\/[a-f0-9]{32}\.(jpg|png|webp|gif)$/.test(msg.image_url||'')?`<img src="${vrEscape(msg.image_url)}" alt="${acText('ადმინისტრაციის შეტყობინების ფოტო','Image from the Inclusive Map team')}" loading="lazy" tabindex="0" role="button" onclick="acOpenPhoto(this.src)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();acOpenPhoto(this.src)}">`:'';const action=msg.action_key==='training'?`<button type="button" class="ac-message-action" onclick="closeChatModal();window.openVolunteerTraining?.()">${acText('კურსის დაწყება / გაგრძელება','Start / continue course')} <span aria-hidden="true">↗</span></button>`:msg.action_key==='features'?`<button type="button" class="ac-message-action" onclick="closeChatModal();openDockModal('dock-modal-about')">${acText('გაიცანი Inclusive Map','Explore Inclusive Map')} <span aria-hidden="true">↗</span></button>`:'';return `<article class="ac-announcement"><div class="ac-message-head"><span class="material-symbols-rounded" aria-hidden="true">verified</span> Inclusive Map <small>${acText('ადმინისტრაცია','Team')}</small></div>${image}<p>${vrEscape(acBody(msg))}</p>${action}<time datetime="${new Date(msg.timestamp*1000).toISOString()}">${vrEscape(new Date(msg.timestamp*1000).toLocaleString(currentLanguage==='en'?'en-GB':'ka-GE',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}))}</time></article>`;}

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
      const back=document.createElement('button');back.type='button';back.className='chat-return-list';back.setAttribute('aria-label',acText('ჩატების სიაში დაბრუნება','Back to conversations'));back.innerHTML='<span class="material-symbols-rounded" aria-hidden="true">arrow_back</span><span>'+acText('უკან','Back')+'</span>';back.onclick=event=>{event.stopPropagation();closeChatModal();openChatListModal();};header.prepend(back);
      if(!document.getElementById('chat-return-list-style')){const style=document.createElement('style');style.id='chat-return-list-style';style.textContent='#chat-modal .chat-return-list{display:none}@media(max-width:768px){#chat-modal .chat-return-list{display:inline-flex;align-items:center;gap:3px;flex:none;min-height:36px;padding:5px 7px;border:0;border-radius:9px;background:var(--background,#f1f5f9);color:var(--heading,#172b43);font:600 12px var(--font-firago),sans-serif;cursor:pointer}#chat-modal .chat-return-list .material-symbols-rounded{font-size:19px}#chat-modal .scanner-modal-content>div:first-child>div{min-width:0;flex:1}#chat-modal #chat-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}';document.head.append(style);}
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
    noteStrip.style.cssText = 'background: rgba(2, 132, 199, 0.08); border-bottom: 1px solid rgba(2, 132, 199, 0.2); padding: 8px 16px; font-size: 0.78rem; display: flex; align-items: flex-start; gap: 8px; color: var(--heading, #0f172a); font-family: var(--font-firago, sans-serif);';
    noteStrip.innerHTML = `
      <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; vertical-align: middle;">edit_note</span>
      <div style="flex: 1; min-width: 0;">
        <strong style="color: var(--primary, #0284c7); font-size: 0.72rem; display: block; font-weight: 700;">${isGeLang ? 'შშმ პირის დამატებითი შენიშვნა / კომენტარი:' : 'Requester Note / Special Instructions:'}</strong>
        <span style="display: block; font-weight: 500; color: var(--text, #334155); line-height: 1.35; margin-top: 2px;">${associatedReq.comment}</span>
      </div>
    `;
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
  if (container) container.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-light); font-family:var(--font-firago);">${currentLanguage === 'ge' ? 'ჩატვირთვა...' : 'Loading...'}</div>`;
  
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
  try {
    const data=await window.loadIncrementalFeed('/chat.php',{request_id:loadedRequestId,delta:1,lang:currentLanguage},'modal-thread:'+loadedRequestId);
    data.messages=data.rows;
    if(activeChatRequestId===loadedRequestId&&String(loadedRequestId).startsWith('group:')&&data.group_participants)document.getElementById('chat-subtitle').textContent=data.group_participants.join(' · ');
    if(!data.changed&&!scrollToBottom)return;
    if (activeChatRequestId !== loadedRequestId) return;
    if (data.success) {
      const container = document.getElementById('chat-messages-container');
      if (!container) return;
      if (data.messages.length === 0) {
        container.innerHTML = `<div style="text-align:center; padding:40px 20px; color:var(--text-light); font-family:var(--font-firago); font-size:0.84rem;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; vertical-align: middle; color: #3b82f6; margin-right: 4px;">waving_hand</span> ${currentLanguage === 'ge' ? 'მიესალმეთ ერთმანეთს ჩატში!' : 'Say hello to each other in chat!'}</div>`;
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
        
        let imgHtml = '';
        if (msg.image_url) {
          imgHtml = `<img src="${msg.image_url}" class="chat-bubble-image" onclick="openChatImageLightbox('${msg.image_url}')" alt="Chat Image" style="cursor: pointer;">`;
        }
        
        const avatarUrl = msg.sender_avatar || 'https://www.w3schools.com/howto/img_avatar.png';
        const avatarChar = msg.sender_name ? msg.sender_name.charAt(0).toUpperCase() : 'U';
        
        const avatarHtml = msg.sender_avatar
          ? `<img src="${msg.sender_avatar}" style="width: 28px; height: 28px; border-radius: 50%; object-fit: cover; flex-shrink: 0;" title="${msg.sender_name}">`
          : `<div style="width: 28px; height: 28px; border-radius: 50%; background: linear-gradient(135deg, var(--primary), var(--secondary)); display: flex; align-items: center; justify-content: center; color: white; font-size: 0.75rem; font-weight: 700; flex-shrink: 0;" title="${msg.sender_name}">${avatarChar}</div>`;
        
        html += `
          <div style="display: flex; align-items: flex-end; gap: 8px; width: 100%; margin-bottom: 6px; justify-content: ${isMe ? 'flex-end' : 'flex-start'};">
            ${!isMe ? avatarHtml : ''}
            <div class="chat-bubble ${bubbleClass}" style="max-width: 70%; margin: 0;">
              <div style="font-weight: 700; font-size: 0.72rem; margin-bottom: 3px; opacity: 0.95;">${msg.sender_name}</div>
              ${msg.message ? `<div style="white-space:pre-wrap;overflow-wrap:anywhere">${msg.message}</div>` : ''}
              ${imgHtml}
              <span class="chat-message-meta">${timeStr}</span>
            </div>
            ${isMe ? avatarHtml : ''}
          </div>
        `;
      });
      const oldScroll=container.scrollTop,nearBottom=container.scrollHeight-container.clientHeight-oldScroll<80;
      container.innerHTML = html;
      
      if (data.messages.length > 0) {
        const latestByRequest = new Map();
        data.messages.forEach(msg => latestByRequest.set(msg.request_id, msg));
        await Promise.all([...latestByRequest].map(([requestId,msg])=>markChatRead(requestId,msg)));
      }
      
      if (scrollToBottom || nearBottom) {
        container.scrollTop = container.scrollHeight;
      }
      if(!scrollToBottom&&!nearBottom){container.scrollTop=oldScroll;window.imvChatNewMessages?.(container,Math.max(0,data.messages.length-chatMessagesSeenCount));}
      chatMessagesSeenCount = data.messages.length;
    }
  } catch (err) {
    console.error("Failed to load chat messages:", err);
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

async function renderChatList(more = false) {
  const feedKey="renderChatList";
  if(!more)window[feedKey+"Limit"]=30;else window[feedKey+"Limit"]+=30;
  const container = document.getElementById('chat-list-container');
  if (!container) return;
  
  container.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-light); font-family:var(--font-firago);">${currentLanguage === 'ge' ? 'იტვირთება ჩატები...' : 'Loading chats...'}</div>`;
  
  try {
    const feed=await window.loadIncrementalFeed('/get_requests.php',{feed:'chat',limit:window[feedKey+'Limit']},feedKey);
    const groupData=await(await fetch('/chat.php?group_list=1',{cache:'no-store'})).json();
    const groups=groupData.success?groupData.chats:[];
    const groupRequests=new Set(groups.map(chat=>String(chat.group_request_id)));
    const requests=[...feed.rows.filter(chat=>!groupRequests.has(String(chat.id))),...groups];
    updateChatUnreadFromRequests(requests);

    
    const requestChats = requests.filter(r => !r.chat_hidden && ['offered', 'accepted', 'completed'].includes(r.status) &&
      (r.is_group_chat || (String(r.requester_id) === String(currentUser.id)) || (String(r.volunteer_id) === String(currentUser.id)))
    );
    const conversations = new Map();
    requestChats.forEach(chat => {
      const key = chat.is_admin_chat?'administration':chat.is_group_chat ? chat.id : JSON.stringify([String(chat.requester_id), String(chat.volunteer_id)].sort());
      const existing = conversations.get(key);
      if (!existing) conversations.set(key, {...chat, conversation_unread:isChatUnread(chat)});
      else {
        existing.conversation_unread = existing.conversation_unread || isChatUnread(chat);
        if ((chat.last_message?.timestamp || 0) > (existing.last_message?.timestamp || 0)) {
          const unread = existing.conversation_unread;
          Object.assign(existing, chat, {conversation_unread:unread});
        }
      }
    });
    const activeChats = Array.from(conversations.values());
    
    if (activeChats.length === 0) {
      container.innerHTML = `<div style="text-align:center; padding:30px; color:var(--text-light); font-family:var(--font-firago); font-weight:600;">${currentLanguage === 'ge' ? 'აქტიური ჩატი არ გაქვთ.' : 'You have no active chats.'}</div>`;
      return;
    }
    
    // Sort chats by latest activity (last message timestamp, fallback to request creation time)
    activeChats.sort((a, b) => {
      if(a.is_admin_chat||b.is_admin_chat)return Number(!!b.is_admin_chat)-Number(!!a.is_admin_chat);
      const aTime = a.last_message ? a.last_message.timestamp : (a.timestamp || 0);
      const bTime = b.last_message ? b.last_message.timestamp : (b.timestamp || 0);
      return bTime - aTime;
    });
    
    let html = '';
    activeChats.forEach(chat => {
      if(chat.is_admin_chat){html+=acCard(chat);return;}
      const isRequester = String(chat.requester_id) === String(currentUser.id);
      const otherName = chat.is_group_chat ? (currentLanguage==='ge'?'მისიის ჯგუფური ჩატი':'Mission group chat') : (isRequester ? chat.volunteer_name : chat.user_name);
      const otherAvatar = isRequester ? chat.volunteer_avatar : chat.user_avatar;
      const otherLastActive = isRequester ? chat.volunteer_last_active : chat.user_last_active;
      const statusText = chat.is_group_chat ? chat.group_participants.length+' '+(currentLanguage==='ge'?'მონაწილე':'participants') : formatUserActivityStatus(otherLastActive);
      
      let avatarHtml = '';
      if (otherAvatar) {
        avatarHtml = `
          <div style="position: relative; flex-shrink: 0;">
            <img src="${otherAvatar}" style="width: 44px; height: 44px; border-radius: 50%; object-fit: cover; border: 1.5px solid var(--border);">
            <span style="position: absolute; bottom: 1px; right: 1px; width: 10px; height: 10px; border-radius: 50%; background-color: #22c55e; border: 2px solid var(--card-bg);"></span>
          </div>
        `;
      } else {
        const avatarChar = otherName ? otherName.charAt(0).toUpperCase() : 'U';
        avatarHtml = `
          <div style="position: relative; flex-shrink: 0;">
            <div style="width: 44px; height: 44px; border-radius: 50%; background: linear-gradient(135deg, #00acec, #2563eb); color: white; font-weight: 700; font-size: 1.05rem; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(0, 172, 236, 0.25);">
              ${avatarChar}
            </div>
            <span style="position: absolute; bottom: 1px; right: 1px; width: 10px; height: 10px; border-radius: 50%; background-color: #22c55e; border: 2px solid var(--card-bg);"></span>
          </div>
        `;
      }

      // Read / Unread status check
      const lastMsg = chat.last_message;
      const isUnread = chat.conversation_unread;
      
      const unreadClass = isUnread ? 'unread' : '';
      const unreadBadgeHtml = isUnread ? '<span style="width: 8px; height: 8px; border-radius: 50%; background-color: var(--primary); box-shadow: 0 0 6px var(--primary); flex-shrink: 0;"></span>' : '';
      
      // Last message preview snippet
      const msgPreview = chat.last_message 
        ? (chat.last_message.message ? chat.last_message.message : (currentLanguage === 'ge' ? '<img src="/assets/fci/camera_identification.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block; " alt="" /> ფოტო' : '<img src="/assets/fci/camera_identification.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block; " alt="" /> Photo'))
        : (currentLanguage === 'ge' ? 'საუბარი ჯერ არ დაწყებულა' : 'No messages yet');
      const truncatedPreview = msgPreview.length > 32 ? msgPreview.substring(0, 32) + '...' : msgPreview;
      
      html += `
        <div class="chat-list-item ${unreadClass}" onclick="openChatModalFromList('${chat.id}', '${chat.user_name.replace(/'/g, "\\'")}', '${chat.volunteer_name.replace(/'/g, "\\'")}')">
          ${avatarHtml}
          <div class="chat-list-details" style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
              <span class="chat-list-name" style="font-weight: ${isUnread ? '800' : '600'}; font-size: 0.88rem; color: ${isUnread ? 'var(--heading)' : 'var(--text-light)'}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${otherName}</span>
              <span class="chat-list-time" style="font-size: 0.68rem; color: var(--text-light); white-space: nowrap; flex-shrink: 0;">${statusText}</span>
            </div>
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 2px;">
              <span style="font-size: 0.78rem; color: ${isUnread ? 'var(--heading)' : 'var(--text-light)'}; font-weight: ${isUnread ? '700' : '400'}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1;">
                ${truncatedPreview}
              </span>
              <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                <span style="font-size: 0.7rem; padding: 2px 6px; border-radius: 6px; background: rgba(0, 172, 236, 0.08); color: var(--primary); font-weight: 600; max-width: 110px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                  <img src="/assets/fci/radar.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> ${chat.place_title}
                </span>
                ${unreadBadgeHtml}
              </div>
            </div>
          </div>
        </div>
      `;
    });
    container.innerHTML = html;
  } catch (err) {
    console.error("Failed to load chat list:", err);
    container.innerHTML = `<div style="text-align:center; padding:20px; color:#ef4444; font-family:var(--font-firago); font-weight:600;">${currentLanguage === 'ge' ? 'შეცდომა ჩატვირთვისას' : 'Error loading chats'}</div>`;
  }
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
