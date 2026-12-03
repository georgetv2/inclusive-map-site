(() => {
'use strict';
if(window.imvChatSend)return;
const en=()=>document.documentElement.lang==='en'||(typeof currentLanguage!=='undefined'&&currentLanguage==='en'),t=(ka,english)=>en()?english:ka;
const user=()=>typeof currentUser!=='undefined'?String(currentUser?.id||'guest'):'guest';
const drafts=new Map(),attachments=new Map(),sending=new Set();
const key=(id,request)=>user()+':'+id+':'+request;
function status(input){const form=input?.closest('form');if(!form)return null;let box=form.querySelector('.imv-chat-status');if(!box){box=document.createElement('div');box.className='imv-chat-status';box.setAttribute('role','status');form.append(box);}return box;}
function clearAttachment(id,request){const token=key(id,request),entry=attachments.get(token);if(entry)URL.revokeObjectURL(entry.url);attachments.delete(token);document.getElementById(id)?.closest('form')?.querySelector('.imv-chat-attachment')?.remove();}
function showAttachment(id,request){const input=document.getElementById(id),entry=attachments.get(key(id,request));if(!input||!entry)return;input.closest('form').querySelector('.imv-chat-attachment')?.remove();const preview=document.createElement('div');preview.className='imv-chat-attachment';const image=document.createElement('img');image.src=entry.url;image.alt=t('გასაგზავნი ფოტო','Photo to send');const caption=document.createElement('span');caption.textContent=t('ფოტო მზადაა გასაგზავნად','Photo ready to send');const cancel=document.createElement('button');cancel.type='button';cancel.textContent=t('გაუქმება','Cancel');cancel.onclick=()=>clearAttachment(id,request);preview.append(image,caption,cancel);input.closest('form').prepend(preview);}
window.imvChatPickPhoto=(event,id,request)=>{const file=event.target.files?.[0];event.target.value='';if(!file||!request)return;const input=document.getElementById(id);if(!file.type.startsWith('image/')){const box=status(input);if(box)box.textContent=t('აირჩიე ფოტო.','Choose an image.');return;}clearAttachment(id,request);attachments.set(key(id,request),{file,url:URL.createObjectURL(file)});status(input)?.replaceChildren();showAttachment(id,request);input.focus();};
function uploadPhoto(file,box){return new Promise((resolve,reject)=>{const xhr=new XMLHttpRequest();xhr.open('POST','/upload_chat_image.php');xhr.responseType='json';xhr.timeout=60000;xhr.upload.onprogress=event=>{if(box)box.textContent=t('იტვირთება ფოტო','Uploading photo')+(event.lengthComputable?' · '+Math.round(event.loaded/event.total*100)+'%':'…');};xhr.onerror=xhr.ontimeout=()=>reject(Error(t('ფოტო ვერ აიტვირთა. სცადე ხელახლა.','Photo upload failed. Please retry.')));xhr.onload=()=>{const data=xhr.response;if(xhr.status>=200&&xhr.status<300&&data?.success)resolve(data.image_url);else reject(Error(data?.error||t('ფოტო ვერ აიტვირთა.','Photo upload failed.')));};const data=new FormData();data.append('image',file);xhr.send(data);});}
window.imvChatSend=async ({inputId,requestId,imageUrl,load,isCurrent})=>{
 const input=document.getElementById(inputId),raw=input?.value||'',message=raw.trim(),token=key(inputId,requestId),attachment=attachments.get(token),box=status(input),form=input?.closest('form');
 if(sending.has(token)||(!message&&!imageUrl&&!attachment))return;
 sending.add(token);const button=form?.querySelector('[type=submit]');if(button){button.disabled=true;button.setAttribute('aria-busy','true');}if(box)box.textContent=t('იგზავნება…','Sending…');
 try{if(attachment&&!imageUrl){imageUrl=attachment.imageUrl||await uploadPhoto(attachment.file,box);attachment.imageUrl=imageUrl;}const response=await fetch('/chat.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({request_id:requestId,message,image_url:imageUrl||''})}),result=await response.json();if(!response.ok||!result.success)throw Error(result.error||t('შეტყობინება ვერ გაიგზავნა.','Message was not sent.'));
  drafts.delete(token);if(isCurrent()===requestId){if(input?.value===raw)input.value='';clearAttachment(inputId,requestId);if(box)box.replaceChildren();await load(true);}if(input)input.dispatchEvent(new Event('input',{bubbles:true}));
 }catch(error){if(input?.value===raw)drafts.set(token,raw);if(box&&isCurrent()===requestId){box.replaceChildren();const text=document.createElement('span');text.textContent=error.message;const retry=document.createElement('button');retry.type='button';retry.textContent=t('ხელახლა გაგზავნა','Retry send');retry.onclick=()=>window.imvChatSend({inputId,requestId,imageUrl,load,isCurrent});box.append(text,retry);}}
 finally{sending.delete(token);if(button){button.disabled=false;button.removeAttribute('aria-busy');}}
};
window.imvChatNewMessages=(container,count)=>{if(count<1)return;let button=container.parentElement.querySelector('.imv-chat-new');if(!button){button=document.createElement('button');button.type='button';button.className='imv-chat-new';container.after(button);button.onclick=()=>{container.scrollTop=container.scrollHeight;button.remove();};container.addEventListener('scroll',()=>{if(container.scrollHeight-container.clientHeight-container.scrollTop<70)container.parentElement.querySelector('.imv-chat-new')?.remove();},{passive:true});}button.textContent=t('ახალი შეტყობინება','New messages')+' ↓';};
function currentChat(id){return id==='drawer-chat-input'?(typeof activeDrawerChatRequestId!=='undefined'?activeDrawerChatRequestId:null):(typeof activeChatRequestId!=='undefined'?activeChatRequestId:null);}
function chatInputs(){
 for(const id of ['chat-message-input','drawer-chat-input']){
  const input=document.getElementById(id);
  if(!input)continue;
  if(!input.dataset.imvComposer){
   input.dataset.imvComposer='1';
   input.addEventListener('input',()=>{
    const request=currentChat(id);
    if(request)drafts.set(key(id,request),input.value);
   });
  }
  const request=currentChat(id);
  if(request&&input.dataset.imvRequest!==String(request)){
   input.dataset.imvRequest=String(request);
   input.value=drafts.get(key(id,request))||'';
   const form=input.closest('form');
   form?.querySelector('.imv-chat-attachment')?.remove();
   form?.querySelector('.imv-chat-status')?.replaceChildren();
   showAttachment(id,request);
  }
 }
 const activity=document.getElementById('drawer-thread-status');if(activity&&/^(აქტიური|Active)$/.test(activity.textContent.trim()))activity.textContent=t('მისიის მიმოწერა','Mission conversation');}
function openResetInAuth(form){
 const drawer=form.id==='drawer-login-form';
 const root=drawer?document.querySelector('#drawer-view-auth .drawer-view-scroll'):document.querySelector('#auth-modal .auth-left-form');
 if(!root||root.querySelector('.imv-reset-panel'))return;
 const hidden=[...root.children].filter(child=>drawer||!child.classList.contains('scanner-header'));
 hidden.forEach(child=>child.classList.add('imv-reset-hidden'));
 const title=document.getElementById('txt-auth-title'),oldTitle=title?.textContent;
 if(!drawer&&title)title.textContent=t('პაროლის აღდგენა','Reset password');
 const panel=document.createElement('section');panel.className='imv-reset-panel';
 const heading=document.createElement('h3');heading.textContent=t('პაროლის აღდგენა','Reset password');
 const description=document.createElement('p');description.textContent=t('მიუთითე ანგარიშის ელფოსტა.','Enter your account email address.');
 const resetForm=document.createElement('form');resetForm.className='imv-reset-form';
 const label=document.createElement('label');label.textContent=t('ელფოსტა','Email');
 const email=document.createElement('input');email.type='email';email.autocomplete='email';email.required=true;email.setAttribute('aria-label',t('ელფოსტა','Email'));
 const submit=document.createElement('button');submit.type='submit';submit.className='imv-reset-submit';submit.textContent=t('აღდგენის ბმულის მიღება','Get reset link');
 const message=document.createElement('p');message.className='imv-reset-status';message.setAttribute('role','status');message.setAttribute('aria-live','polite');
 const back=document.createElement('button');back.type='button';back.className='imv-reset-back';back.textContent=t('შესვლაზე დაბრუნება','Back to sign in');
 label.append(email);resetForm.append(label,submit,message);panel.append(heading,description,resetForm,back);root.append(panel);
 back.onclick=()=>{panel.remove();hidden.forEach(child=>child.classList.remove('imv-reset-hidden'));if(!drawer&&title)title.textContent=oldTitle;form.querySelector('input:not([type=hidden])')?.focus();};
 resetForm.onsubmit=async event=>{event.preventDefault();submit.disabled=true;submit.textContent=t('დაელოდე…','Please wait…');message.classList.remove('is-error');message.textContent='';try{
   const query=en()?'&lang=en':'';
   const tokenResponse=await fetch('/password-reset.php?mode=csrf'+query,{credentials:'same-origin',cache:'no-store'});
   const tokenData=await tokenResponse.json();if(!tokenResponse.ok||!tokenData.csrf)throw Error(t('ვერ შესრულდა. სცადე ხელახლა.','Could not complete this request. Try again.'));
   const response=await fetch('/password-reset.php'+(en()?'?lang=en':''),{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'request',csrf:tokenData.csrf,email:email.value.trim()})});
   const result=await response.json();if(!response.ok||!result.success)throw Error(result.error||t('ვერ შესრულდა. სცადე ხელახლა.','Could not complete this request. Try again.'));
   message.textContent=result.message;email.disabled=true;submit.hidden=true;
  }catch(error){message.classList.add('is-error');message.textContent=error.message||t('ვერ შესრულდა. სცადე ხელახლა.','Could not complete this request. Try again.');submit.disabled=false;submit.textContent=t('აღდგენის ბმულის მიღება','Get reset link');}};
 email.focus();
}
function authFields(){
 for(const form of document.querySelectorAll('#drawer-login-form,#form-auth-login')){if(form.querySelector('.imv-forgot'))continue;const link=document.createElement('a');link.className='imv-forgot';link.href='/password-reset.php'+(en()?'?lang=en':'');link.textContent=t('პაროლი დაგავიწყდა?','Forgot password?');link.onclick=event=>{event.preventDefault();openResetInAuth(form);};(form.querySelector('.apple-auth-options-row')||form.querySelector('#login-remember-me')?.closest('.form-group')||form).append(link);}
 for(const field of document.querySelectorAll('input[type=email]')){field.autocomplete=field.id.includes('login')?'username':'email';field.autocapitalize='none';field.spellcheck=false;}
}
function fieldErrors(){document.addEventListener('invalid',event=>{const input=event.target;if(!input.closest('form')||!input.id)return;input.setAttribute('aria-invalid','true');let hint=document.getElementById(input.id+'-imv-error');if(!hint){hint=document.createElement('span');hint.id=input.id+'-imv-error';hint.className='imv-field-error';(input.closest('.apple-auth-field-wrap, .imv-voice-field')||input).after(hint);}hint.textContent=input.validity.valueMissing?t('შეავსე ეს ველი.','Complete this field.'):input.validity.typeMismatch?t('შეამოწმე შეყვანილი მნიშვნელობა.','Check this value.'):input.validationMessage;input.setAttribute('aria-describedby',[...new Set(((input.getAttribute('aria-describedby')||'')+' '+hint.id).trim().split(/\s+/))].join(' '));},true);document.addEventListener('input',event=>{const input=event.target;if(input.validity?.valid){input.removeAttribute('aria-invalid');document.getElementById(input.id+'-imv-error')?.remove();const descriptions=(input.getAttribute('aria-describedby')||'').split(/\s+/).filter(id=>id!==input.id+'-imv-error'&&id);if(descriptions.length)input.setAttribute('aria-describedby',descriptions.join(' '));else input.removeAttribute('aria-describedby');input.closest('form')?.querySelector('.imv-form-error')?.remove();}});}
window.imvFormError=(formId,fieldId,message)=>{const form=document.getElementById(formId),input=document.getElementById(fieldId);if(!form)return;let box=form.querySelector('.imv-form-error');if(!box){box=document.createElement('div');box.className='imv-form-error imv-field-error';box.setAttribute('role','alert');if(input)(input.closest('.imv-voice-field, .apple-auth-field-wrap')||input).after(box);else form.prepend(box);}else if(input)(input.closest('.imv-voice-field, .apple-auth-field-wrap')||input).after(box);box.textContent=message;if(input){input.setAttribute('aria-invalid','true');input.focus({preventScroll:true});}box.scrollIntoView({block:'nearest'});};
const modalFocus=new WeakMap();let activeModal=null;
function layer(el){let z=0;for(let node=el;node&&node!==document.body;node=node.parentElement)z=Math.max(z,parseInt(getComputedStyle(node).zIndex)||0);return z;}
function visible(el){return !!el&&el.getBoundingClientRect().height>0&&getComputedStyle(el).visibility!=='hidden';}
function modalState(){const dialogs=[...document.querySelectorAll('dialog[open],.scanner-modal-overlay.active,.modal-overlay.active,[role=dialog].active,.tm-photo-lightbox,#place-details-overlay:not([hidden]) .place-details-panel,.tm-tourism-detail-overlay:not([hidden]) [role=dialog]')].filter(visible);const next=dialogs.sort((a,b)=>layer(a)-layer(b)).at(-1)||null;if(next===activeModal)return;if(activeModal){activeModal.removeAttribute('inert');if(!dialogs.includes(activeModal)){const before=modalFocus.get(activeModal);if(before?.isConnected)before.focus({preventScroll:true});}}
 activeModal=next;for(const dialog of dialogs){if(dialog===next||dialog.contains(next))dialog.removeAttribute('inert');else dialog.setAttribute('inert','');}if(next){if(!modalFocus.has(next)||!next.contains(document.activeElement))modalFocus.set(next,document.activeElement);if(!next.contains(document.activeElement))next.querySelector('button,input,textarea,select,a[href]')?.focus({preventScroll:true});}}
document.addEventListener('keydown',event=>{if(event.key!=='Tab'||!activeModal||!visible(activeModal))return;const items=[...activeModal.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled):not([type=hidden]),textarea:not(:disabled),select:not(:disabled),[tabindex="0"]')].filter(visible);if(!items.length)return;const first=items[0],last=items.at(-1);if(event.shiftKey&&(document.activeElement===first||!activeModal.contains(document.activeElement))){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}});
// Preserve ordinary companion fields when a form is closed and opened again. Passwords are excluded.
const formDrafts=new Map();
window.addEventListener('imv:account-logout',()=>{formDrafts.clear();const form=document.getElementById('drawer-companion-form');if(form){form.dataset.imvPrefilled='0';form.querySelector('.imv-prefilled-review')?.remove();const restore=form.querySelector('.imv-resume-draft');if(restore)restore.hidden=true;}});
window.imvSaveFormDraft=(form,context)=>{if(!form||!context)return;const fields={};for(const el of form.querySelectorAll('input[id],select[id],textarea[id]')){if(['password','file'].includes(el.type))continue;fields[el.id]={value:el.value,checked:el.checked,type:el.type};}formDrafts.set(user()+':'+form.id+':'+context,fields);};
window.imvRestoreFormDraft=(form,context)=>{const draft=formDrafts.get(user()+':'+form.id+':'+context);if(!draft)return false;for(const [id,data]of Object.entries(draft)){const el=document.getElementById(id);if(!el||!form.contains(el))continue;el.value=data.value;if(['checkbox','radio'].includes(data.type))el.checked=data.checked;el.dispatchEvent(new Event('change',{bubbles:true}));}return true;};
window.imvClearFormDraft=(form,context)=>formDrafts.delete(user()+':'+form.id+':'+context);
document.addEventListener('input',event=>{const form=event.target.closest('#wizard-data-form');if(form){form.dataset.imvHasDraft='1';form.dataset.imvOwner=user();const button=form.querySelector('.imv-discard-draft');if(button)button.hidden=false;}});
window.addEventListener('imv:companion-submitted',()=>{formDrafts.delete(user()+':drawer-companion-form');const form=document.getElementById('drawer-companion-form');if(form){form.dataset.imvPrefilled='0';form.querySelector('.imv-prefilled-review')?.remove();}});document.addEventListener('input',event=>{const input=event.target,form=input.closest('#drawer-companion-form');if(!form||!input.id||input.type==='password')return;const token=user()+':'+form.id;const draft=formDrafts.get(token)||{};draft[input.id]={value:input.value,checked:input.checked,type:input.type};formDrafts.set(token,draft);});
function companion(){const form=document.getElementById('drawer-companion-form');if(!form)return;const review=document.getElementById('drawer-req-review');if(review){[...review.children].forEach((row,index)=>{if(row.querySelector('[data-imv-edit-step]'))return;const button=document.createElement('button');button.type='button';button.dataset.imvEditStep=String(row.dataset.imvReviewStep||[1,3,4,5,6,6][index]||6);button.className='imv-edit-review';button.textContent=t('შეცვლა','Edit');button.onclick=()=>{window.showDrawerCompanionStep?.(Number(button.dataset.imvEditStep));form.querySelector('.drawer-req-step.active input:not([type=hidden]):not(:disabled),.drawer-req-step.active select:not(:disabled)')?.focus();};row.append(button);});}
 const prefilled=form.dataset.imvPrefilled==='1';if(prefilled&&!form.querySelector('.imv-prefilled-review')){const button=document.createElement('button');button.type='button';button.className='imv-prefilled-review';button.textContent=t('მონაცემები შევსებულია — გადაამოწმე','Details filled in — review');button.onclick=()=>{for(let step=1;step<7;step++){if(window.validateDrawerCompanionStep?.(step)===false){window.showDrawerCompanionStep?.(step);form.querySelector('.drawer-req-step.active input:not([type=hidden]):not(:disabled),.drawer-req-step.active select:not(:disabled)')?.focus();return;}}window.renderDrawerCompanionReview?.();window.showDrawerCompanionStep?.(7);};form.prepend(button);}
 if(!form.dataset.imvDraft){form.dataset.imvDraft='1';const resume=document.createElement('button');resume.type='button';resume.className='imv-resume-draft drawer-btn-secondary';resume.textContent=t('შევსებული პასუხების დაბრუნება','Restore your answers');resume.onclick=()=>{const draft=formDrafts.get(user()+':'+form.id);if(!draft)return;for(const [id,data]of Object.entries(draft)){const el=document.getElementById(id);if(!el||!form.contains(el))continue;el.value=data.value;if(['checkbox','radio'].includes(data.type))el.checked=data.checked;el.dispatchEvent(new Event('change',{bubbles:true}));}window.renderDrawerCompanionReview?.();};form.append(resume);}const resume=form.querySelector('.imv-resume-draft');if(resume)resume.hidden=!formDrafts.has(user()+':'+form.id);
}
function copyCodes(){
 for(const code of document.querySelectorAll('.mission-compact-code,.mission-compact-heading [data-mission-link],.outing-tour-code')){
  if(code.dataset.imvCopy||!/^IMV\d+|^IMT\d+/i.test(code.textContent.trim()))continue;
  code.dataset.imvCopy='1';
  code.parentElement?.querySelectorAll('.imv-copy-code').forEach(button=>button.remove());
  code.removeAttribute('href');code.setAttribute('role','button');code.tabIndex=0;code.style.cursor='pointer';
  const label=/^IMT/i.test(code.textContent.trim())?t('ტურის ნომრის კოპირება','Copy tour number'):t('მისიის კოდის კოპირება','Copy mission code');
  code.title=label;code.setAttribute('aria-label',label);
  const copy=async event=>{
   event.preventDefault();event.stopImmediatePropagation();
   try{await navigator.clipboard.writeText(code.textContent.trim());code.title=t('კოდი კოპირებულია','Code copied');code.setAttribute('aria-label',code.title);}
   catch{const range=document.createRange();range.selectNodeContents(code);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);}
  };
  code.addEventListener('click',copy,true);
  code.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')copy(event);});
 }
}
function filterSummary(){const list=document.getElementById('places-list');if(!list)return;let box=document.getElementById('imv-active-filters');if(!box){box=document.createElement('div');box.id='imv-active-filters';box.className='imv-active-filters';list.before(box);}const active=[...document.querySelectorAll('#map-floating-filter-bar .map-filter-chip.active,.features-filter-container .feature-filter-btn.active')];const found=new Set(),rows=[];for(const chip of active){const feature=chip.dataset.feature;if(!feature||found.has(feature))continue;found.add(feature);const copy=chip.cloneNode(true);copy.querySelectorAll('.material-symbols-rounded,.a11y-icon,.map-chip-close').forEach(el=>el.remove());rows.push({chip,label:chip.getAttribute('aria-label')||copy.textContent.trim()});}if(typeof activeCategory!=='undefined'&&activeCategory!=='all'){const chip=document.querySelector('.category-btn.active,.map-category-chip.active');rows.push({chip:{click:()=>window.selectCategory?.('all')},label:chip?.getAttribute('aria-label')||chip?.textContent.trim()||activeCategory});}if(typeof activeCity!=='undefined'&&activeCity){const label=document.querySelector('.city-button-label')?.textContent.trim()||activeCity;rows.push({chip:{click:()=>typeof setPlaceCity==='function'&&setPlaceCity('')},label});}const fingerprint=rows.map(row=>row.label).join('|');if(box.dataset.items!==fingerprint){box.dataset.items=fingerprint;box.replaceChildren();for(const row of rows){const button=document.createElement('button');button.type='button';button.textContent=row.label+' ×';button.setAttribute('aria-label',t('ფილტრის მოხსნა: ','Remove filter: ')+row.label);button.onclick=()=>row.chip.click();box.append(button);}}box.hidden=!rows.length;}
window.imvPlaceInBounds=place=>{const b=window.imvMapAreaBounds;if(!b)return true;const lng=Number(place.lng),lat=Number(place.lat);return lat>=b.south&&lat<=b.north&&(b.west<=b.east?lng>=b.west&&lng<=b.east:lng>=b.west||lng<=b.east);};
window.imvRestoreChatDraft=(id,request)=>{const input=document.getElementById(id);if(input){delete input.dataset.imvRequest;chatInputs();}};
const originalStepValidation=window.validateDrawerCompanionStep;if(originalStepValidation)window.validateDrawerCompanionStep=function(step){const valid=originalStepValidation(step);if(!valid){const ids=step===3?['drawer-req-pickup','drawer-req-date','drawer-req-start-time','drawer-req-end-time']:step===6?['drawer-req-name','drawer-req-phone']:[];const invalid=ids.map(id=>document.getElementById(id)).find(el=>el&&!el.value.trim());window.imvFormError('drawer-companion-form',invalid?.id||'',invalid?t('შეავსე მონიშნული ველი.','Complete the highlighted field.'):t('შეამოწმე ამ ეტაპის პასუხები.','Check the answers on this step.'));}return valid;};
let scheduled=false;
function wizardDraft(){const form=document.getElementById('wizard-data-form');if(!form||form.querySelector('.imv-discard-draft'))return;const discard=document.createElement('button');discard.type='button';discard.className='imv-discard-draft imv-resume-draft';discard.textContent=t('მონახაზის გასუფთავება','Clear draft');discard.hidden=form.dataset.imvHasDraft!=='1';discard.onclick=()=>{form.dataset.imvHasDraft='0';window.openAddPlaceModal?.();discard.hidden=true;};form.prepend(discard);}
function refresh(){scheduled=false;modalState();wizardDraft();chatInputs();authFields();companion();copyCodes();filterSummary();}
function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(refresh);}
fieldErrors();new MutationObserver(records=>{if(records.some(record=>!(record.target instanceof Element)||!record.target.closest('.mapboxgl-map,.maplibregl-map,.imv-animateui-icon')))schedule();}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','open']});window.addEventListener('load',schedule);window.addEventListener('resize',schedule,{passive:true});schedule();
if(new URLSearchParams(location.search).get('sign_in')==='1')window.addEventListener('load',()=>window.openAuthModal?.());
})();
