(()=>{
'use strict';
let dialog=null,frame=null,lastFocus=null,profilePromise=null;
const english=()=>typeof currentLanguage!=='undefined'&&currentLanguage==='en';
const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
window.configureVisitPhoto=(image,item)=>{const candidates=[...new Set([item.photo,...(item.photoFallbacks||[])].filter(Boolean))];let next=0;function attempt(){while(next<candidates.length){try{const url=new URL(candidates[next++],location.origin);if(url.protocol!=='https:'&&url.origin!==location.origin)continue;image.src=url.href;return;}catch{}}const holder=image.parentElement;image.remove();if(holder&&!holder.textContent.trim())holder.textContent=Array.from(item.titleGE||item.titleEN||'?')[0];}image.onerror=attempt;attempt();};
function open(params){if(typeof currentUser==='undefined'||!currentUser?.id){if(typeof openAuthModal==='function')openAuthModal();return;}if(!dialog){dialog=document.createElement('dialog');dialog.className='access-contribution-dialog';dialog.setAttribute('aria-label',english()?'Accessibility information':'ადაპტაციის ინფორმაცია');frame=document.createElement('iframe');frame.title=english()?'Add accessibility information':'ადაპტაციის ინფორმაციის დამატება';frame.allow='camera';dialog.append(frame);document.body.append(dialog);dialog.addEventListener('cancel',event=>{event.preventDefault();frame.contentWindow?.postMessage({type:'imv-contribution-close-request'},location.origin);});}lastFocus=document.activeElement;frame.src='/accessibility-contribution.php?'+new URLSearchParams(params);dialog.showModal();}
const inlineFrames = new Map();
function closeInline(entry, submitted = false) {
  inlineFrames.delete(entry.frame.contentWindow);
  entry.form.replaceChildren();
  entry.form.hidden = true;
  entry.choices.hidden = false;
  entry.panel.hidden = true;
  entry.toggle.setAttribute('aria-expanded', 'false');
  if (submitted) entry.feedback.textContent = english() ? 'Sent for review.' : 'განაცხადი გაიგზავნა.';
  if (entry.toggle.isConnected) entry.toggle.focus({preventScroll: true});
}
document.addEventListener('click', event => {
  const button = event.target.closest('[data-access-toggle], [data-access-section]');
  const host = button?.closest('.place-access-contribution');
  if (!host) return;
  const toggle = host.querySelector('[data-access-toggle]');
  const panel = host.querySelector('.place-access-panel');
  const choices = host.querySelector('.place-access-choices');
  const form = host.querySelector('.place-access-inline');
  const feedback = host.querySelector('.place-access-feedback');
  const existing = form.querySelector('iframe');
  if (button === toggle) {
    if (existing) {
      const entry = inlineFrames.get(existing.contentWindow);
      if (entry?.ready) existing.contentWindow.postMessage({type:'imv-contribution-close-request'}, location.origin);
      else if (entry) closeInline(entry);
      return;
    }
    panel.hidden = !panel.hidden;
    toggle.setAttribute('aria-expanded', String(!panel.hidden));
    feedback.textContent = '';
    return;
  }
  if (existing) return;
  if (typeof currentUser === 'undefined' || !currentUser?.id) {
    if (typeof openAuthModal === 'function') openAuthModal();
    return;
  }
  for (const [source, entry] of inlineFrames) {
    if (!entry.panel.isConnected) inlineFrames.delete(source);
  }
  const inlineFrame = document.createElement('iframe');
  const heading = document.createElement('h3');
  heading.textContent = button.textContent.trim();
  inlineFrame.title = heading.textContent;
  inlineFrame.allow = 'camera';
  inlineFrame.src = '/accessibility-contribution.php?' + new URLSearchParams({place_id:host.dataset.placeId,section:button.dataset.accessSection,inline:'1'});
  choices.hidden = true;
  form.hidden = false;
  form.append(heading, inlineFrame);
  inlineFrames.set(inlineFrame.contentWindow, {frame:inlineFrame,form,panel,toggle,choices,feedback,ready:false});
});
addEventListener('message', event => {
  if (event.origin !== location.origin) return;
  const entry = inlineFrames.get(event.source);
  if (!entry) return;
  if (!entry.panel.isConnected) {
    inlineFrames.delete(event.source);
    return;
  }
  if (event.data?.type === 'imv-contribution-size') {
    const height = event.data.height;
    if (!Number.isFinite(height) || height < 1) return;
    entry.ready = true;
    entry.frame.style.height = Math.ceil(height) + 'px';
  }
  const submitted = event.data?.type === 'imv-contribution-submitted';
  if (submitted || event.data?.type === 'imv-contribution-close') {
    closeInline(entry, submitted);
    window.loadAccessibilityContributions(true);
  }
});
window.openAccessibilityContributions=()=>open({mine:'1'});
addEventListener('message',event=>{if(event.origin!==location.origin||event.source!==frame?.contentWindow)return;if(event.data?.type==='imv-contribution-close'){dialog.close();frame.src='about:blank';lastFocus?.focus();window.loadAccessibilityContributions(true);}if(event.data?.type==='imv-contribution-submitted')window.loadAccessibilityContributions(true);});
const historyPages = new WeakMap();
function historyLabel(status) {
  const en = english();
  return ({pending:en?'Sent':'გაგზავნილია',approved:en?'Confirmed':'დადასტურებულია',changes_requested:en?'Sent':'გაგზავნილია',rejected:en?'Declined':'უარყოფილია'})[status] || '';
}
function historyRow(row) {
  const item = document.createElement('article');
  item.className = 'community-contribution-row';
  const sent = row.submitted_at || row.created_at;
  const date = document.createElement('time');
  if (sent) {
    const parsed = new Date(sent.includes('T') ? sent : sent.replace(' ','T')+'Z');
    if (!Number.isNaN(parsed.getTime())) {
      date.dateTime = parsed.toISOString();
      date.textContent = new Intl.DateTimeFormat(english()?'en-GB':'ka-GE', {timeZone:'Asia/Tbilisi',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(parsed);
    }
  }
  item.innerHTML = `<strong>${escape(row.title)}</strong><span class="community-contribution-status status-${escape(row.status==='changes_requested'?'pending':row.status)}">${escape(historyLabel(row.status))}</span>`;
  item.append(date);
  return item;
}
async function historyPage(offset) {
  const response = await fetch('/accessibility-contribution-api.php?' + new URLSearchParams({action:'mine',limit:'3',offset:String(offset)}), {credentials:'same-origin',cache:'no-store'});
  if (!response.ok) throw Error('history_unavailable');
  return response.json();
}
function appendHistory(host, data, state) {
  for (const row of data.submissions||[]) {
    if (historyLabel(row.status)) host.insertBefore(historyRow(row), state.more);
  }
  state.offset = data.nextOffset;
  state.more.hidden = !data.hasMore;
  state.more.textContent = english()?'View all contributions · +3':'ყველა განაცხადის ნახვა · +3';
}
window.loadAccessibilityContributions = async(force=false) => {
  const hosts = [...document.querySelectorAll('[data-community-contribution-list]')];
  if (!hosts.length||typeof currentUser==='undefined'||!currentUser?.id) return;
  const uid = String(currentUser.id), key = uid+':'+english();
  const targets = hosts.filter(host=>force||host.dataset.loaded!==key);
  if (!targets.length) return;
  try {
    if (!profilePromise) profilePromise=historyPage(0).finally(()=>profilePromise=null);
    const data = await profilePromise;
    if (String(currentUser?.id)!==uid) return;
    for (const host of targets) {
      host.dataset.loaded=key;
      host.onclick=null;
      host.replaceChildren();
      const more = document.createElement('button');
      more.type='button';more.className='community-contribution-all';
      const state={offset:0,more,busy:false};historyPages.set(host,state);
      host.append(more);
      appendHistory(host,data,state);
      if (!data.submissions?.length) {
        const empty=document.createElement('p');
        empty.textContent=english()?'No contributions yet. Open a place to add accessibility information.':'დამატებული ინფორმაცია ჯერ არ გაქვს. დასაწყებად გახსენი ობიექტი.';
        host.prepend(empty);
      }
      more.addEventListener('click',async()=>{
        if(state.busy)return;
        state.busy=true;more.disabled=true;
        try {
          const next=await historyPage(state.offset);
          if (String(currentUser?.id)!==uid||historyPages.get(host)!==state||!host.isConnected) return;
          appendHistory(host,next,state);
        }catch {more.textContent=english()?'Could not load — try again':'ვერ ჩაიტვირთა — ხელახლა ცდა';}
        finally {state.busy=false;more.disabled=false;}
      });
    }
  }catch {
    for (const host of targets) {
      host.innerHTML=`<button type="button">${english()?'Could not load — try again':'ვერ ჩაიტვირთა — ხელახლა ცდა'}</button>`;
      host.onclick=()=>window.loadAccessibilityContributions(true);
    }
  }
};
})();
