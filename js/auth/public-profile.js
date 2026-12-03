let publicPersonFriendsObserver;
// Public profiles share the existing map drawer, including direct profile links.
let publicPersonRequest = 0;
let publicPersonData = null;
let publicPersonReturn = null;
let publicPersonReturnToCabinet = false;
let publicPersonReturnContext = '';
let publicPersonCsrf = '';
let publicPersonSection = 'overview';
const publicPersonEn = () => (typeof currentLanguage !== 'undefined' && currentLanguage === 'en');
const publicPersonText = (ge, en) => publicPersonEn() ? en : ge;
function publicPersonIcon(name) {
  const paths = {
    place: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
    edit: '<path d="m16 3 5 5-12 12H4v-5L16 3Z"/><path d="m14 5 5 5"/>',
    link: '<path d="m10 13 4-4M8 15H6a4 4 0 0 1 0-8h4M16 9h2a4 4 0 0 1 0 8h-4"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
    translate: '<path d="M3 5h12M9 3v2M5 5c0 5 4 9 8 11M13 5c0 5-4 9-8 11M14 21l4-10 4 10M15 18h6"/>',
    diversity_3: '<circle cx="12" cy="7" r="3"/><path d="M6 21v-3a6 6 0 0 1 12 0v3M4 9a3 3 0 0 0 0 6M20 9a3 3 0 0 1 0 6M2 21v-2M22 21v-2"/>',
    person_off: '<circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
  };
  return `<svg class="public-person-icon" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.person_off}</svg>`;
}

function updatePublicProfileReturnControls() {
  const mission = publicPersonReturnContext === 'missions';
  const backLabel = mission ? publicPersonText('მისიებში', 'Missions') : publicPersonText('უკან', 'Back');
  const headerButton = document.querySelector('#drawer-view-public-profile .public-person-mobile-header button');
  if (headerButton) {
    headerButton.classList.toggle('returns-to-cabinet', publicPersonReturnToCabinet || mission);
    headerButton.setAttribute('aria-label', mission ? publicPersonText('უკან მისიებში', 'Back to missions') : publicPersonReturnToCabinet ? publicPersonText('უკან პროფილში', 'Back to profile') : publicPersonText('პროფილის დახურვა', 'Close profile'));
    const label = headerButton.querySelector('.public-person-return-label');
    if (label) label.textContent = mission ? backLabel : publicPersonReturnToCabinet ? publicPersonText('პროფილში', 'Back') : '';
  }
  const desktopButton = document.querySelector('#drawer-view-public-profile .public-person-origin-back');
  if (desktopButton) desktopButton.textContent = backLabel;
}

async function openPublicProfile(codeOrId, fromHistory = false, returnToCabinet = false, returnContext = '') {
  const container = document.getElementById('public-person-content');
  if (!container || typeof switchDrawerView !== 'function') return;
  const request = ++publicPersonRequest;
  if (!document.getElementById('drawer-view-public-profile')?.classList.contains('active')) {
    publicPersonReturnToCabinet = returnToCabinet;
    publicPersonReturnContext = returnContext;
    publicPersonReturn = {
      view: typeof currentDrawerView !== 'undefined' ? currentDrawerView : 'places',
      url: /^\/(?:en\/)?[uv]\//.test(location.pathname) ? '/' : location.pathname + location.search + location.hash
    };
  }
  publicPersonData = null;
  publicPersonSection = 'overview';
  updatePublicProfileReturnControls();
  switchDrawerView('public-profile', { code: codeOrId });
  container.innerHTML = `<div class="public-person-loading" role="status">${publicPersonText('პროფილის ჩატვირთვა…', 'Loading profile…')}</div>`;
  try {
    const res = await fetch(`/get_public_profile.php?code=${encodeURIComponent(codeOrId)}`, { cache: 'no-store' });
    const data = await res.json();
    if (request !== publicPersonRequest || !document.getElementById('drawer-view-public-profile')?.classList.contains('active') || document.querySelector('.desktop-left-column')?.classList.contains('drawer-closed')) return;
    if (!data.success || !data.profile) {
      container.innerHTML = `<div class="public-person-empty">${publicPersonIcon('person_off')}<h3>${publicPersonText('პროფილი მიუწვდომელია', 'Profile unavailable')}</h3><p>${publicPersonText('პროფილი შეიძლება იყოს პირადი ან ბმული არასწორი.', 'This profile may be private, or the link may be incorrect.')}</p></div>`;
      return;
    }
    publicPersonData = data.profile;
    publicPersonCsrf = data.csrf || '';
    renderPublicProfile(data.profile);
    const path = (publicPersonEn() ? '/en/' : '/') + data.profile.full_code;
    if (!fromHistory && data.profile.is_public && location.pathname !== path) {
      history.pushState({ ...history.state, publicProfile: data.profile.full_code }, '', path);
    }
  } catch (err) {
    if (request !== publicPersonRequest) return;
    container.innerHTML = `<div class="public-person-empty"><h3>${publicPersonText('პროფილი ვერ ჩაიტვირთა', 'Could not load profile')}</h3><p>${publicPersonText('შეამოწმეთ კავშირი და ხელახლა სცადეთ.', 'Check your connection and try again.')}</p><button type="button" class="public-person-action" id="public-person-retry">${publicPersonText('ხელახლა ცდა', 'Try again')}</button></div>`;
    container.querySelector('#public-person-retry')?.addEventListener('click', () => openPublicProfile(codeOrId, fromHistory));
  }
}

function closePublicProfileModal() {
  publicPersonFriendsObserver?.disconnect();
  ++publicPersonRequest;
  publicPersonData = null;
  const previous = publicPersonReturn;
  const reopenCabinet = publicPersonReturnToCabinet;
  const returnContext = publicPersonReturnContext;
  publicPersonReturn = null;
  publicPersonReturnToCabinet = false;
  publicPersonReturnContext = '';
  if (/^\/(?:en\/)?[uv]\//.test(location.pathname)) history.replaceState(history.state, '', previous?.url || '/');
  switchDrawerView(previous?.view === 'public-profile' ? 'places' : (previous?.view || 'places'), {});
  if (reopenCabinet && typeof window.openCabinetModal === 'function') {
    window.cabinetMainTab = returnContext === 'missions' ? 'missions' : 'profile';
    window.openCabinetModal();
  } else if (returnContext === 'missions' && window.innerWidth <= 768) {
    window.openMobileMissions?.(true);
  }
  // Close any legacy profile overlay retained for old callers.
  const legacy = document.getElementById('public-profile-modal');
  if (legacy) { legacy.style.display = 'none'; legacy.classList.remove('active'); }
}

function openOwnPublicProfile() {
  if (typeof currentUser === 'undefined' || !currentUser?.id) return;
  openPublicProfile(String(currentUser.id));
}

function escapePublicProfileText(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function safePublicProfileImage(value) {
  try {
    const url = new URL(value, window.location.origin);
    return url.protocol === 'https:' || url.origin === window.location.origin ? escapePublicProfileText(url.href) : '/assets/hub_logo.png';
  } catch (_) { return '/assets/hub_logo.png'; }
}

function publicPersonGalleryImage(value) {
  if (typeof value !== 'string' || !/^(?:\/?|https:\/\/images\.inclusivemap\.app\/)uploads\/place-photos\/[a-f0-9]{32}-(?:full|thumb)\.(?:webp|jpg)$/.test(value)) return '';
  return new URL(value, window.location.origin).href;
}

function renderPublicProfile(p) {
  const container = document.getElementById('public-person-content');
  if (!container) return;
  publicPersonFriendsObserver?.disconnect();
  const t = publicPersonText, e = escapePublicProfileText;
  const isOwn = p.is_own === true && typeof currentUser !== 'undefined' &&
    !!currentUser?.id && String(currentUser.id) === String(p.id);
  const header = document.querySelector('#drawer-view-public-profile .public-person-mobile-header');
  if (header) {
    const label = header.querySelector('strong');
    const button = header.querySelector('button');
    if (label) label.textContent = isOwn ? t('ჩემი საჯარო პროფილი', 'My public profile') : t('საჯარო პროფილი', 'Public profile');
    if (button) updatePublicProfileReturnControls();
  }
  const projectsEnabled = p.projects_enabled !== false && window.siteConfig?.features?.projects !== false;
  const projects = projectsEnabled && Array.isArray(p.projects) ? p.projects : [];
  const name = p.full_name || p.username || t('მომხმარებელი', 'Member');
  const initials = String(name).trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('');
  const role = p.role === 'volunteer' ? t('მეგზური', 'Volunteer') : '';
  const theme = Math.max(1, Math.min(10, Number(p.cover_theme) || 1));
  const date = p.created_at ? new Date(p.created_at + 'T12:00:00') : null;
  const geMonths = ['იანვარი','თებერვალი','მარტი','აპრილი','მაისი','ივნისი','ივლისი','აგვისტო','სექტემბერი','ოქტომბერი','ნოემბერი','დეკემბერი'];
  const joined = date && !Number.isNaN(date.getTime()) ? (publicPersonEn() ? new Intl.DateTimeFormat('en', { year: 'numeric', month: 'long' }).format(date) : geMonths[date.getMonth()] + ' ' + date.getFullYear()) : '';
  const social = p.social || {};
  const visitIds = [...new Set([...Object.keys(social.visits || {}), ...(social.place_reviews || []).map(r => String(r.place_id))])];
  const friends = social.friends || [];
  const metric = (number, label) => `<div class="public-person-metric"><strong>${e(number)}</strong><span>${label}</span></div>`;
  container.dataset.coverRole = p.role === 'volunteer' ? 'volunteer' : 'requester';
  container.innerHTML = `
    <article class="public-person-identity">
      <div class="public-person-cover" data-cover-theme="${theme}" aria-hidden="true"><span></span><span></span><span></span></div>
      <div class="public-person-identity-body">
        <div class="public-person-avatar">${p.avatar ? `<img src="${safePublicProfileImage(p.avatar)}" alt="${e(name)}">` : `<span>${e(initials)}</span>`}</div>
        <div class="public-person-info">
          <div class="public-person-name-row"><h2>${e(name)}</h2>${!isOwn?publicPersonHeaderFriend(p):''}</div>
          <div class="public-person-status-row">${role ? `<span class="public-person-role">${role}</span>` : ''}
          <div class="vr-profile-review-tools">${p.role==='volunteer'?`<button type="button" class="vr-profile-rating" data-profile-volunteer-reviews aria-label="${Number(p.total_reviews)>0?Number(p.avg_rating).toFixed(1)+' / 5 · '+Number(p.total_reviews)+' '+t('შეფასება','reviews'):t('ჯერ არ შეფასებულა','Not rated yet')}" title="${Number(p.total_reviews)>0?Number(p.avg_rating).toFixed(1)+' / 5 · '+Number(p.total_reviews)+' '+t('შეფასება','reviews'):t('ჯერ არ შეფასებულა','Not rated yet')}"><strong>★ ${Number(p.total_reviews)>0?Number(p.avg_rating).toFixed(1):'—'}</strong>${Number(p.total_reviews)>0?`<span>(${Number(p.total_reviews)})</span>`:''}</button>`:''}</div>${p.role==='volunteer'&&p.training_completed?`<span class="vr-profile-training">✓ ${t('კურსი გავლილია','Training completed')}</span>`:''}${p.role==='volunteer'?`<span class="public-person-mission-total">${Number(p.completed_missions)||0} ${t('მისია','missions')}</span>`:''}</div>
        </div>
        ${isOwn ? `<div class="public-person-actions public-person-identity-actions">
          <button type="button" class="public-person-action" data-profile-edit aria-label="${t('პროფილის რედაქტირება', 'Edit profile')}" title="${t('პროფილის რედაქტირება', 'Edit profile')}">${publicPersonIcon('edit')}</button>
        </div>` : ''}
        <div class="public-person-intro-row"><div class="public-person-intro" aria-label="${t('ჩემს შესახებ', 'About me')}">${p.bio ? `<p class="public-person-bio">${e(p.bio)}</p>` : ''}<p class="public-person-meta">${p.languages ? e(p.languages) : ''}${p.languages && joined ? ' · ' : ''}${joined ? t('პროექტს შემოუერთდა', 'Joined the project') + ' ' + e(joined) : ''}</p></div><div class="public-person-impact"></div></div>
        <div class="public-person-mobile-stats"><div><strong>${friends.length}</strong><span>${t('მეგობარი', 'Friends')}</span></div><div><strong>${visitIds.length}</strong><span>${t('ვიზიტი', 'Visits')}</span></div></div>
      </div>
    </article>
    <nav class="public-person-tabs" aria-label="${t('პროფილის სექციები','Profile sections')}">${[['overview',t('მიმოხილვა','Overview')],['visits',t('ვიზიტები','Visits')],['friends',t('მეგობრები','Friends')]].map(([key,label])=>`<button type="button" data-person-section="${key}" aria-pressed="${publicPersonSection===key}">${label}${key==='visits' ? ` <span>${visitIds.length}</span>` : key==='friends' ? ` <span>${friends.length}</span>` : ''}${key==='friends' && isOwn && p.social?.requests?.some(r=>r.direction==='incoming')?'<span class="public-person-dot"></span>':''}</button>`).join('')}</nav>
    <div id="public-person-overview"${publicPersonSection!=='overview'?' hidden':''}>
    <div class="public-person-overview-previews">${publicPersonOverviewPreviews(p, visitIds, friends)}</div>
    ${projectsEnabled ? `<section class="public-person-projects"><div class="public-person-section-heading"><h3>${t('პროექტებში ჩართულობა', 'Project involvement')}</h3><span>${projects.length}</span></div>
      ${projects.length ? `<div class="public-person-project-grid">${projects.map((project, index) => `<button type="button" class="public-person-project" data-profile-project="${index}">
        ${project.photo_path ? `<img src="${safePublicProfileImage(project.photo_path)}" alt="" loading="lazy">` : `<div class="public-person-project-art" aria-hidden="true">${publicPersonIcon('diversity_3')}</div>`}
        <span class="public-person-project-body"><span class="public-person-project-status">${project.status === 'completed' ? t('დასრულებული', 'Completed') : t('გუნდი იკრიბება', 'Building a team')}</span><strong>${e(project.title)}</strong><span class="public-person-project-city">${e(project.city)}</span><span class="public-person-project-link">${t('პროექტის ნახვა', 'View project')}</span></span>
      </button>`).join('')}</div>` : `<div class="public-person-empty public-person-empty-small">${publicPersonIcon('diversity_3')}<p>${t('ახალი ამბები აქ დაიწყება — პირველ პროექტთან ერთად.', 'This story starts with the first project.')}</p></div>`}
    </section>` : ''}
    </div><div id="public-person-social-panel"${publicPersonSection==='overview'?' hidden':''}></div>
  `;
  container.querySelector('.public-person-identity')?.classList.toggle('is-own', isOwn);
  const friendRow=container.querySelector('.public-person-preview-people');
  if(friendRow&&friends.length){
    const fit=()=>{const avatars=[...friendRow.querySelectorAll('.public-person-preview-avatar')],more=friendRow.querySelector('.public-person-preview-more'),capacity=Math.max(1,Math.floor((friendRow.clientWidth+6)/58)),shown=avatars.length<=capacity?avatars.length:Math.max(0,capacity-1);avatars.forEach((avatar,index)=>avatar.hidden=index>=shown);if(more){more.hidden=shown===avatars.length;more.textContent='+'+(avatars.length-shown);}};
    publicPersonFriendsObserver=new ResizeObserver(fit);publicPersonFriendsObserver.observe(friendRow);
  }
  container.querySelector('[data-profile-volunteer-reviews]')?.addEventListener('click',()=>openReviewsListModal(p.id));
  container.querySelectorAll('[data-preview-section]').forEach(button=>button.addEventListener('click',()=>container.querySelector(`[data-person-section="${button.dataset.previewSection}"]`)?.click()));
  container.querySelectorAll('[data-preview-person]').forEach(button=>button.addEventListener('click',()=>openPublicProfile(button.dataset.previewPerson)));
  container.querySelectorAll('[data-preview-place]').forEach(button=>button.addEventListener('click',()=>{if(typeof openPlaceDetails==='function')openPlaceDetails(Number(button.dataset.previewPlace));}));
  container.querySelectorAll('[data-person-section]').forEach(button=>button.addEventListener('click',()=>{
    publicPersonSection=button.dataset.personSection;
    container.querySelector('#public-person-overview').hidden=publicPersonSection!=='overview';
    container.querySelector('#public-person-social-panel').hidden=publicPersonSection==='overview';
    container.querySelectorAll('[data-person-section]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    renderPublicPersonSocial(p,isOwn);
  }));
  renderPublicPersonSocial(p,isOwn);
  container.querySelectorAll('[data-header-friend-action]').forEach(button=>button.addEventListener('click',()=>runPublicPersonAction(button,button.dataset.headerFriendAction,{target:p.id})));
  container.querySelector('[data-header-friend-login]')?.addEventListener('click',()=>{if(typeof switchDrawerView==='function')switchDrawerView('auth',{});});
  container.querySelector('.public-person-avatar img')?.addEventListener('error', event => {
    const fallback = document.createElement('span'); fallback.textContent = initials; event.target.replaceWith(fallback);
  }, { once: true });
  container.querySelectorAll('[data-person-chat]').forEach(b=>b.addEventListener('click',()=>openPublicPersonChat(b.dataset.personChat,b.dataset.personName)));
  container.querySelector('[data-profile-edit]')?.addEventListener('click', async () => {
    if(window.innerWidth<=768){
      try{
        if(typeof window.ensureCabinetStylesLoaded==='function')await window.ensureCabinetStylesLoaded();
        if(typeof ensureCabinetChatModals==='function')await ensureCabinetChatModals();
        closePublicProfileModal();
        await window.openCabinetModal();
        window.toggleCabinetEditProfile(true);
      }catch(error){window.showToast?.(t('რედაქტირება ვერ გაიხსნა. სცადე ხელახლა.','Could not open editing. Please try again.'),'error');}
      return;
    }
    closePublicProfileModal();
    switchDrawerView('cabinet', {});
    let attempts = 0;
    const waitForCabinet = () => {
      if (!document.getElementById('drawer-view-cabinet')?.classList.contains('active')) { if (++attempts < 30) setTimeout(waitForCabinet, 80); return; }
      if (typeof toggleDrawerEditProfile === 'function') toggleDrawerEditProfile(true);
    };
    setTimeout(waitForCabinet, 100);
  });
  container.querySelectorAll('[data-profile-project]').forEach(button => button.addEventListener('click', () => {
    const project = projects[Number(button.dataset.profileProject)];
    if (project && typeof window.openCommunityProjects === 'function') {
      closePublicProfileModal();
      window.openCommunityProjects(project.id, undefined, project.title);
    }
  }));

}


function publicPersonPlacePhoto(place) {
  if(place.photo)return place.photo;
  const mapPlace=typeof places!=='undefined' && Array.isArray(places) ? places.find(item=>String(item.id)===String(place.id)) : null;
  return place.venuePhotoUrl || mapPlace?.venuePhotoUrl || '';
}
function publicPersonOverviewPreviews(p, visitIds, friends) {
  const t=publicPersonText,e=escapePublicProfileText,s=p.social||{};
  const heading=(title,count,section)=>`<div class="public-person-section-heading"><h3>${title} <small>${count}</small></h3><button type="button" data-preview-section="${section}">${t('ყველას ნახვა','See all')}</button></div>`;
  const friendPreview=friends.map(person=>`<button type="button" class="public-person-preview-avatar" ${person.is_public?`data-preview-person="${e(person.code)}"`:'disabled'} aria-label="${e(person.name)}">${person.avatar?`<img src="${safePublicProfileImage(person.avatar)}" alt="">`:e(Array.from(person.name||'?')[0])}</button>`).join('');
  const placePreview=visitIds.slice(0,5).map(id=>{const place=s.places?.[id];if(!place)return '';const name=publicPersonEn()?(place.titleEN||place.titleGE):(place.titleGE||place.titleEN);return `<button type="button" class="public-person-preview-place" data-preview-place="${Number(id)}"><span>${publicPersonPlacePhoto(place)?`<img src="${safePublicProfileImage(publicPersonPlacePhoto(place))}" alt="" loading="lazy">`:publicPersonIcon('place')}</span><strong>${e(name)}</strong></button>`;}).join('');
  return `<section class="public-person-preview-panel">${heading(t('მეგობრები','Friends'),friends.length,'friends')}<div class="public-person-preview-people">${friendPreview}${friends.length?`<button class="public-person-preview-more" type="button" data-preview-section="friends" hidden></button>`:''}${!friends.length?`<p>${t('მეგობრები აქ გამოჩნდებიან.','Friends will appear here.')}</p>`:''}</div></section><section class="public-person-preview-panel">${heading(t('ვიზიტები','Visits'),visitIds.length,'visits')}<div class="public-person-preview-places">${placePreview}${!visitIds.length?`<p>${t('გაზიარებული ვიზიტები აქ გამოჩნდება.','Shared visits will appear here.')}</p>`:''}</div></section>`;
}

function copyProfileLink(url) {
  const t = publicPersonText;
  if (!navigator.clipboard) { prompt(t('დააკოპირეთ ბმული:', 'Copy link:'), url); return; }
  navigator.clipboard.writeText(url).then(() => {
    if (typeof showToast === 'function') showToast(t('ბმული დაკოპირდა', 'Link copied'), 'success');
  }).catch(() => prompt(t('დააკოპირეთ ბმული:', 'Copy link:'), url));
}

function shareProfileFacebook(url) {
  window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url), '_blank', 'noopener,width=600,height=400');
}

function checkUrlProfileRoute() {
  const match = location.pathname.match(/^\/(?:en\/)?(u|v)\/([^/]+)\/?$/i) ||
    location.pathname.match(/^\/(u|v)([0-9a-zA-Z]{5,})\/?$/i) ||
    location.hash.match(/^#(u|v)\/([^/]+)$/i) || location.search.match(/[?&](u|v)=([^&]+)/i);
  if (match) setTimeout(() => openPublicProfile(match[1] + '/' + decodeURIComponent(match[2]), true), 400);
}

window.openOwnPublicProfile = openOwnPublicProfile;
function updatePublicProfileLanguage() {
  const label = document.querySelector('.public-person-mobile-header strong');
  if (label) label.textContent = publicPersonText('საჯარო პროფილი', 'Public profile');
  const close = document.querySelector('.public-person-mobile-header button');
  if (close) close.setAttribute('aria-label', publicPersonText('პროფილის დახურვა', 'Close profile'));
  if (publicPersonData) renderPublicProfile(publicPersonData);
}
window.updatePublicProfileLanguage = updatePublicProfileLanguage;
window.addEventListener('popstate', () => {
  if (/^\/(?:en\/)?[uv]\//.test(location.pathname)) checkUrlProfileRoute();
  else if (document.getElementById('drawer-view-public-profile')?.classList.contains('active')) {
    const reopenCabinet = publicPersonReturnToCabinet;
    const returnContext = publicPersonReturnContext;
    const previousView = publicPersonReturn?.view;
    publicPersonReturnToCabinet = false;
    ++publicPersonRequest; publicPersonData = null; publicPersonReturn = null; publicPersonReturnContext = '';
    switchDrawerView(previousView === 'public-profile' ? 'places' : (previousView || 'places'), {});
    if (reopenCabinet && typeof window.openCabinetModal === 'function') {
      window.cabinetMainTab = returnContext === 'missions' ? 'missions' : 'profile';
      window.openCabinetModal();
    } else if (returnContext === 'missions' && window.innerWidth <= 768) {
      window.openMobileMissions?.(true);
    }
  }
});

// Returning to another map tool must not leave its URL pointing to a profile.
function observePublicPersonDrawer() {
  const view = document.getElementById('drawer-view-public-profile');
  const column = document.querySelector('.desktop-left-column');
  if (!view || !column) return;
  const observer = new MutationObserver(() => {
    if (view.classList.contains('active') && column.classList.contains('place-details-auto-hidden')) return;
    if (!publicPersonData || (view.classList.contains('active') && !column.classList.contains('drawer-closed'))) return;
    const reopenCabinet = publicPersonReturnToCabinet;
    const returnContext = publicPersonReturnContext;
    ++publicPersonRequest;
    publicPersonData = null;
    if (/^\/(?:en\/)?[uv]\//.test(location.pathname)) history.replaceState(history.state, '', publicPersonReturn?.url || '/');
    publicPersonReturn = null;
    publicPersonReturnToCabinet = false;
    publicPersonReturnContext = '';
    if (reopenCabinet && typeof window.openCabinetModal === 'function') {
      window.cabinetMainTab = returnContext === 'missions' ? 'missions' : 'profile';
      window.openCabinetModal();
    } else if (returnContext === 'missions' && window.innerWidth <= 768) {
      window.openMobileMissions?.(true);
    }
  });
  observer.observe(view, { attributes: true, attributeFilter: ['class'] });
  observer.observe(column, { attributes: true, attributeFilter: ['class'] });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observePublicPersonDrawer);
else observePublicPersonDrawer();


function checkProfileCompletionHint() {
  // Profile completion reminders are intentionally disabled.
}

window.openPublicProfile = openPublicProfile;
window.closePublicProfileModal = closePublicProfileModal;
window.copyProfileLink = copyProfileLink;
window.shareProfileFacebook = shareProfileFacebook;
window.checkUrlProfileRoute = checkUrlProfileRoute;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    updateAuthProfileUI();
    checkAuthStatus();
    checkUrlProfileRoute();
  });
} else {
  updateAuthProfileUI();
  checkAuthStatus();
  checkUrlProfileRoute();
}


// Real-Time Password Strength Meter & Breached Password Check
function initPasswordStrengthMeter() {
  const passInput = document.getElementById('reg-password');
  const meterContainer = document.getElementById('password-strength-container');
  const textEl = document.getElementById('pass-strength-text');
  const warningEl = document.getElementById('pass-breached-warning');
  const bar1 = document.getElementById('pass-bar-1');
  const bar2 = document.getElementById('pass-bar-2');
  const bar3 = document.getElementById('pass-bar-3');
  const bar4 = document.getElementById('pass-bar-4');
  
  if (!passInput || !meterContainer) return;
  
  const commonBreachedPasswords = [
    '123456', 'password', '12345678', 'qwerty', '123456789', '12345', '1234',
    '111111', 'admin', 'welcome', 'login', 'secret', 'password1', '123123',
    'georgia', 'tbilisi', 'test', 'iloveyou', 'sakartvelo', 'inclusive'
  ];
  
  passInput.addEventListener('input', () => {
    const val = passInput.value;
    if (!val) {
      meterContainer.style.display = 'none';
      return;
    }
    meterContainer.style.display = 'block';
    
    // Check breached/trivial
    const isBreached = commonBreachedPasswords.includes(val.toLowerCase());
    if (isBreached) {
      warningEl.style.display = 'block';
      warningEl.textContent = currentLanguage === 'ge' ? 'ეს პაროლი მეტისმეტად მარტივია ან გაჟონილ ბაზებშია. გთხოვთ აირჩიოთ უფრო რთული პაროლი.' : 'This password is too weak or found in known data breaches. Please choose a stronger password.';
    } else {
      warningEl.style.display = 'none';
    }
    
    // Evaluate strength score (0 to 4)
    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
    if (/\d/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    
    const colors = ['#ef4444', '#f59e0b', '#e7550c', '#10b981'];
    const labelsGE = ['ძალიან სუსტი', 'სუსტი', 'საშუალო', 'ძლიერი'];
    const labelsEN = ['Very Weak', 'Weak', 'Medium', 'Strong'];
    
    [bar1, bar2, bar3, bar4].forEach((b, idx) => {
      if (idx < score) {
        b.style.background = colors[score - 1];
      } else {
        b.style.background = '#e7e7e7';
      }
    });
    
    textEl.textContent = currentLanguage === 'ge' ? labelsGE[score - 1] || 'ძალიან სუსტი' : labelsEN[score - 1] || 'Very Weak';
    textEl.style.color = colors[score - 1] || '#ef4444';
  });
}
document.addEventListener('DOMContentLoaded', initPasswordStrengthMeter);

function publicPersonOwn(p) {
  return p?.is_own === true && typeof currentUser !== 'undefined' && !!currentUser?.id && String(currentUser.id) === String(p.id);
}
async function publicPersonSocialPost(action, fields = {}) {
  if (typeof currentUser === 'undefined' || !currentUser?.id || !publicPersonCsrf) throw new Error('auth');
  const response = await fetch('/get_public_profile.php', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,csrf:publicPersonCsrf,...fields})});
  const data = await response.json(); if (!response.ok || !data.success) throw new Error('save');
  return data;
}
async function refreshPublicPersonSocial() {
  const id=publicPersonData?.id; if(!id)return;
  const response=await fetch('/get_public_profile.php?code='+encodeURIComponent(id),{cache:'no-store'});
  const data=await response.json(); if(!data.success||String(publicPersonData?.id)!==String(id))return;
  publicPersonCsrf=data.csrf||'';
  if(JSON.stringify(publicPersonData)===JSON.stringify(data.profile))return;
  const scroll=document.getElementById('public-person-content')?.scrollTop||0;
  publicPersonData=data.profile; renderPublicProfile(data.profile);
  const container=document.getElementById('public-person-content'); if(container)container.scrollTop=scroll;
}
function publicPersonHeaderFriend(p) {
  const t=publicPersonText,relation=p.social?.relationship||'none';
  if(relation==='blocked')return '';
  const loggedIn=typeof currentUser!=='undefined'&&!!currentUser?.id;
  const action=relation==='incoming'?'friend_accept':relation==='outgoing'?'friend_decline':relation==='accepted'?'':'friend_request';
  const label=relation==='incoming'?t('დადასტურება','Accept request'):relation==='outgoing'?t('მოთხოვნა გაგზავნილია','Request sent'):relation==='accepted'?t('მეგობრები ხართ','Friends'):t('დამეგობრება','Add friend');
  return `<div class="public-person-header-friend"><button type="button" class="public-person-action" ${!loggedIn?'data-header-friend-login':action?`data-header-friend-action="${action}"`:'disabled'} ${relation==='outgoing'?`title="${t('მოთხოვნის გაუქმება','Cancel request')}"`:''}>${publicPersonIcon('diversity_3')}${label}</button>${relation==='accepted'?`<button type="button" class="public-person-action" data-person-chat="${escapePublicProfileText(p.id)}" data-person-name="${escapePublicProfileText(p.full_name||p.username)}" aria-label="${t('მიწერა','Message')}" title="${t('მიწერა','Message')}">${publicPersonIcon('chat')}</button>`:''}</div>`;
}
async function runPublicPersonAction(button, action, fields) {
  button.disabled=true;
  try {await publicPersonSocialPost(action,fields);await refreshPublicPersonSocial();if(action.startsWith('friend_'))await updatePublicPersonFriendNotice();}
  catch (_) {if(typeof showToast==='function')showToast(publicPersonText('შენახვა ვერ მოხერხდა. განაახლეთ პროფილი და სცადეთ ხელახლა.','Could not save. Reopen the profile and try again.'),'error');}
  finally {button.disabled=false;}
}
function renderPublicPersonSocial(p,isOwn) {
  const panel=document.getElementById('public-person-social-panel'); if(!panel)return;
  const t=publicPersonText,e=escapePublicProfileText,s=p.social||{},section=publicPersonSection;
  const empty=text=>`<div class="public-person-empty public-person-empty-small"><p>${text}</p></div>`;

  const getPlace=id=>s.places?.[String(id)] || (typeof places!=='undefined'&&Array.isArray(places)?places.find(place=>String(place.id)===String(id)):null);
  const placeCard=(id,footer='')=>{const place=getPlace(id);if(!place)return '';return `<article class="public-person-place"><button type="button" data-person-place="${Number(id)}"><span class="public-person-visit-photo">${publicPersonPlacePhoto(place)?`<img src="${safePublicProfileImage(publicPersonPlacePhoto(place))}" alt="" loading="lazy">`:publicPersonIcon('place')}</span><strong>${e(publicPersonEn()?(place.titleEN||place.titleGE):(place.titleGE||place.titleEN))}</strong><span>${e(publicPersonEn()?(place.addressEN||place.addressGE):(place.addressGE||place.addressEN))}</span><small>${t('დეტალურად ნახვა','View details')}</small></button>${footer}</article>`;};
  const people=(person,actions='')=>`<article class="public-person-friend"><button type="button" ${person.is_public?`data-person-profile="${e(person.code)}"`:'disabled'}><span class="public-person-friend-avatar">${person.avatar?`<img src="${safePublicProfileImage(person.avatar)}" alt="">`:e(Array.from(person.name||'?')[0])}</span><strong>${e(person.name||t('მომხმარებელი','Member'))}</strong></button><div>${actions}</div></article>`;
  const friendButton=(person,action,label)=>`<button type="button" class="public-person-action" data-person-friend-action="${action}" data-person-target="${e(person.id)}">${label}</button>`;
  if(section==='visits') {
    const entries=Object.entries(s.visits||{}); const visitedIds=new Set(entries.map(([id])=>String(id))); (s.place_reviews||[]).forEach(r=>{if(!visitedIds.has(String(r.place_id)))entries.push([String(r.place_id),'']);});
    const reviewFooter=id=>{const r=(s.place_reviews||[]).find(r=>String(r.place_id)===String(id));if(!r)return '';const labels={ramp:t('პანდუსი','Ramp'),toilet:t('სველი წერტილი','Restroom'),space:t('სივრცე','Space'),staff:t('პერსონალი','Staff'),parking:t('პარკირება','Parking')};return '<div class="public-person-review-choices">'+Object.entries(labels).filter(([key])=>[-1,0,1].includes(r.choices?.[key])).map(([key,label])=>'<span><b>'+label+'</b><em class="choice-'+Number(r.choices?.[key])+'">'+(Number(r.choices?.[key])===1?t('კარგი','Good'):Number(r.choices?.[key])===0?t('საშუალო','Fair'):t('რთული','Difficult'))+'</em></span>').join('')+'</div>';};
    panel.innerHTML=`<div class="public-person-section-heading"><h3>${t('ვიზიტები','Visits')} · ${entries.length}</h3><button type="button" class="public-person-back" data-person-overview>${t('უკან','Back')}</button></div>${isOwn?`<p class="public-person-section-note">${t('მონიშნეთ მხოლოდ ის ადგილები, სადაც ნამდვილად იყავით. ობიექტის დეტალებში გამოიყენეთ „აქ ვიყავი“.','Mark places you have actually visited. Use “I have been here” in the place details.')}</p><button type="button" class="public-person-action" id="public-person-add-visit">${t('ადგილის მონიშვნა','Mark a place')}</button><div id="public-person-place-picker"></div>`:''}<div class="public-person-place-grid">${entries.map(([id,date])=>placeCard(id,reviewFooter(id)+`<div class="public-person-place-footer"><small>${e(date)}</small>${isOwn?`<button type="button" data-person-remove-visit="${Number(id)}">${t('მოხსნა','Remove')}</button>`:''}</div>`)).join('')}</div>${!entries.length?empty(t('მონახულებული ადგილები ჯერ არ არის გაზიარებული.','No visited places have been shared yet.')):''}`;
    panel.querySelector('#public-person-add-visit')?.addEventListener('click',()=>publicPersonPlacePicker(panel.querySelector('#public-person-place-picker'),new Set(),false,async id=>{await publicPersonSocialPost('visit_add',{place_id:id});await refreshPublicPersonSocial();}));
  } else if(section==='reviews') {
    const labels={ramp:t('პანდუსი','Ramp'),toilet:t('სველი წერტილი','Restroom'),space:t('სივრცე','Space'),staff:t('პერსონალი','Staff'),parking:t('პარკირება','Parking')};
    panel.innerHTML=`<div class="public-person-section-heading"><h3>${t('ჩემი შეფასებები','My reviews')}</h3><span>${(s.place_reviews||[]).length}</span></div><div class="public-person-place-grid">${(s.place_reviews||[]).map(r=>placeCard(r.place_id,`<div class="public-person-review-choices">${Object.entries(labels).filter(([key])=>[-1,0,1].includes(r.choices?.[key])).map(([key,label])=>`<span><b>${label}</b><em class="choice-${Number(r.choices?.[key])}">${Number(r.choices?.[key])===1?t('კარგი','Good'):Number(r.choices?.[key])===0?t('საშუალო','Fair'):t('რთული','Difficult')}</em></span>`).join('')}</div>`)).join('')}</div>${!(s.place_reviews||[]).length?empty(t('ობიექტებზე დატოვებული შეფასებები აქ გამოჩნდება.','Reviews left on places will appear here.')):''}`;
  } else if(section==='collections') {
    panel.innerHTML=`<div class="public-person-section-heading"><h3>${t('ჩემი კოლექციები','My collections')}</h3>${isOwn?`<button type="button" class="public-person-action" id="public-person-new-collection">${t('ახალი კოლექცია','New collection')}</button>`:''}</div><div id="public-person-collection-editor"></div>${(s.collections||[]).map((c,index)=>`<article class="public-person-collection"><div class="public-person-section-heading"><h3>${e(c.title)}</h3>${isOwn?`<button type="button" class="public-person-action" data-person-edit-collection="${index}">${t('რედაქტირება','Edit')}</button>`:''}</div>${isOwn?`<p class="public-person-section-note">${c.public?t('საჯარო კოლექცია','Public collection'):t('მხოლოდ ჩემთვის','Only me')}</p>`:''}<div class="public-person-place-grid">${(c.place_ids||[]).map(id=>placeCard(id)).join('')}</div>${!c.place_ids?.length?empty(t('ჯერ დაამატეთ ადგილები.','Add your first places.')):''}</article>`).join('')}${!(s.collections||[]).length?empty(t('შეკრიბეთ ადგილები თქვენი ამბის მიხედვით — კაფეები, გასეირნება ან საყვარელი სივრცეები.','Bring places together around your story — cafés, outings or favorite spaces.')):''}`;
    panel.querySelector('#public-person-new-collection')?.addEventListener('click',()=>publicPersonCollectionEditor(null));
    panel.querySelectorAll('[data-person-edit-collection]').forEach(b=>b.addEventListener('click',()=>publicPersonCollectionEditor(s.collections[Number(b.dataset.personEditCollection)])));
  } else if(section==='friends') {
    const incoming=(s.requests||[]).filter(r=>r.direction==='incoming'),outgoing=(s.requests||[]).filter(r=>r.direction==='outgoing');
    let relation='';
    if(!isOwn && publicPersonCsrf && typeof currentUser!=='undefined'&&currentUser?.id && String(currentUser.id)!==String(p.id)) {
      const target={id:p.id};
      const controls=s.relationship==='accepted'?friendButton(target,'friend_remove',t('მეგობრებიდან წაშლა','Delete friend')):s.relationship==='incoming'?friendButton(target,'friend_accept',t('დადასტურება','Accept'))+friendButton(target,'friend_decline',t('უარი','Decline')):s.relationship==='outgoing'?friendButton(target,'friend_decline',t('მოთხოვნის გაუქმება','Cancel request')):s.relationship==='blocked'?`<p>${t('დამეგობრება მიუწვდომელია','Friendship unavailable')}</p>`:friendButton(target,'friend_request',t('დამეგობრება','Add friend'));
      relation=`<div class="public-person-friend-controls">${controls}${s.relationship!=='blocked'?friendButton(target,'friend_block',t('დაბლოკვა','Block')):''}</div>`;
    }
    panel.innerHTML=`<div class="public-person-section-heading"><h3>${t('მეგობრები','Friends')}</h3><span>${(s.friends||[]).length}</span></div>${relation}${isOwn&&incoming.length?`<h4>${t('შემოსული მოთხოვნები','Incoming requests')}</h4>${incoming.map(person=>people(person,friendButton(person,'friend_accept',t('დადასტურება','Accept'))+friendButton(person,'friend_decline',t('უარი','Decline')))).join('')}`:''}${isOwn&&outgoing.length?`<h4>${t('გაგზავნილი მოთხოვნები','Sent requests')}</h4>${outgoing.map(person=>people(person,friendButton(person,'friend_decline',t('გაუქმება','Cancel')))).join('')}`:''}${(s.friends||[]).map(person=>people(person,isOwn?`<button type="button" class="public-person-action" data-person-chat="${e(person.id)}" data-person-name="${e(person.name)}">${t('მიწერა','Message')}</button>`+friendButton(person,'friend_remove',t('წაშლა','Delete'))+friendButton(person,'friend_block',t('დაბლოკვა','Block')):'')).join('')}${!(s.friends||[]).length?empty(t('მეგობრები აქ გამოჩნდებიან დამეგობრების დადასტურების შემდეგ.','Friends appear here after a request is accepted.')):''}${isOwn&&s.blocked?.length?`<h4>${t('დაბლოკილი მომხმარებლები','Blocked members')}</h4>${s.blocked.map(person=>people(person,friendButton(person,'friend_unblock',t('განბლოკვა','Unblock')))).join('')}`:''}`;
  } else { panel.innerHTML=''; return; }
  if (section === 'visits' && s.photos?.length) {
    const photos = s.photos.map(photo => {
      const full = publicPersonGalleryImage(photo.full);
      const thumb = publicPersonGalleryImage(photo.thumb);
      if (!full && !thumb) return '';
      return `<a href="${e(full || thumb)}" target="_blank" rel="noopener"><img src="${e(thumb || full)}" alt="${t('ობიექტის ფოტო','Place photo')}" loading="lazy"></a>`;
    }).join('');
    if (photos) panel.insertAdjacentHTML('beforeend', `<h4>${t('ჩემი ფოტოები','My photos')}</h4><div class="public-person-user-photos">${photos}</div>`);
  }
  panel.querySelector('[data-person-overview]')?.addEventListener('click',()=>document.querySelector('[data-person-section="overview"]')?.click());
  panel.querySelectorAll('[data-person-visibility]').forEach(input=>input.addEventListener('change',()=>runPublicPersonAction(input,'visibility',{section:input.dataset.personVisibility,public:input.checked})));
  panel.querySelectorAll('[data-person-remove-visit]').forEach(b=>b.addEventListener('click',()=>runPublicPersonAction(b,'visit_remove',{place_id:Number(b.dataset.personRemoveVisit)})));
  panel.querySelectorAll('[data-person-chat]').forEach(b=>b.addEventListener('click',()=>openPublicPersonChat(b.dataset.personChat,b.dataset.personName)));
  panel.querySelectorAll('[data-person-friend-action]').forEach(b=>b.addEventListener('click',()=>runPublicPersonAction(b,b.dataset.personFriendAction,{target:b.dataset.personTarget})));
  panel.querySelectorAll('[data-person-place]').forEach(b=>b.addEventListener('click',()=>{if(typeof openPlaceDetails==='function')openPlaceDetails(Number(b.dataset.personPlace));}));
  panel.querySelectorAll('[data-person-profile]').forEach(b=>b.addEventListener('click',()=>openPublicProfile(b.dataset.personProfile)));
  panel.querySelectorAll('.public-person-friend-avatar img').forEach(img=>img.addEventListener('error',()=>{img.remove();},{once:true}));
}
function publicPersonPlacePicker(host, selected, multiple, choose) {
  const t=publicPersonText,e=escapePublicProfileText;
  host.innerHTML=`<input type="search" class="public-person-field" aria-label="${t('ადგილის მოძებნა','Search places')}" placeholder="${t('მოძებნეთ სახელი ან მისამართი','Search by name or address')}"><div class="public-person-picked"></div><div class="public-person-picker-results"></div>`;
  const input=host.querySelector('input'),results=host.querySelector('.public-person-picker-results'),picked=host.querySelector('.public-person-picked');
  function render() {
    const all=typeof places!=='undefined'&&Array.isArray(places)?places:[];
    const query=input.value.trim().toLocaleLowerCase();
    const list=query?all.filter(p=>[p.titleGE,p.titleEN,p.addressGE,p.addressEN].join(' ').toLocaleLowerCase().includes(query)).slice(0,15):all.filter(p=>selected.has(Number(p.id))||(typeof getSavedPlaceIds==='function'&&getSavedPlaceIds().includes(Number(p.id)))).slice(0,15);
    picked.innerHTML=multiple?`<span>${t('არჩეული ადგილები','Selected places')}: ${selected.size} / 50</span>${Array.from(selected).map(id=>{const p=all.find(p=>Number(p.id)===id);return `<button type="button" data-unpick="${id}">${e(p?(publicPersonEn()?(p.titleEN||p.titleGE):(p.titleGE||p.titleEN)):id)} ×</button>`;}).join('')}`:'';
    results.innerHTML=list.length?list.map(p=>`<button type="button" data-pick="${Number(p.id)}" aria-pressed="${selected.has(Number(p.id))}"><strong>${e(publicPersonEn()?(p.titleEN||p.titleGE):(p.titleGE||p.titleEN))}</strong><small>${e(publicPersonEn()?(p.addressEN||p.addressGE):(p.addressGE||p.addressEN))}</small></button>`).join(''):`<p>${query?t('ვერ მოიძებნა','No places found'):t('დაიწყეთ ძიება ან აირჩიეთ შენახული ადგილი.','Search for a place, or choose a saved place.')}</p>`;
    results.querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',async()=>{const id=Number(b.dataset.pick);if(multiple){if(selected.has(id))selected.delete(id);else if(selected.size<50)selected.add(id);render();}else{b.disabled=true;try{await choose(id);}catch(_){b.disabled=false;if(typeof showToast==='function')showToast(t('მონიშვნა ვერ მოხერხდა','Could not mark this place'),'error');}}}));
    picked.querySelectorAll('[data-unpick]').forEach(b=>b.addEventListener('click',()=>{selected.delete(Number(b.dataset.unpick));render();}));
  }
  input.addEventListener('input',render);render();
}
function publicPersonCollectionEditor(collection) {
  const host=document.getElementById('public-person-collection-editor');if(!host||!publicPersonOwn(publicPersonData))return;
  const t=publicPersonText,e=escapePublicProfileText,selected=new Set((collection?.place_ids||[]).map(Number));
  host.innerHTML=`<form class="public-person-collection-form"><h3>${collection?t('კოლექციის რედაქტირება','Edit collection'):t('შექმენით თქვენი კოლექცია','Create your collection')}</h3><label>${t('კოლექციის სახელი','Collection name')}<input class="public-person-field" name="title" maxlength="90" required value="${e(collection?.title||'')}" placeholder="${t('მაგ. ჩემი საყვარელი კაფეები','e.g. My favorite cafés')}"></label><label class="public-person-visibility"><span>${t('საჯაროდ გამოჩნდეს','Visible on my public profile')}</span><input type="checkbox" name="public" ${collection?.public?'checked':''}></label><div class="public-person-editor-picker"></div><div class="public-person-actions"><button class="public-person-action public-person-action-primary" type="submit">${t('შენახვა','Save')}</button><button class="public-person-action" type="button" data-editor-close>${t('გაუქმება','Cancel')}</button>${collection?`<button class="public-person-action" type="button" data-collection-remove>${t('კოლექციის წაშლა','Delete collection')}</button>`:''}</div></form>`;
  publicPersonPlacePicker(host.querySelector('.public-person-editor-picker'),selected,true);
  host.querySelector('[data-editor-close]').addEventListener('click',()=>host.innerHTML='');
  host.querySelector('[data-collection-remove]')?.addEventListener('click',event=>{if(confirm(t('წავშალოთ ეს კოლექცია?','Delete this collection?')))runPublicPersonAction(event.currentTarget,'collection_remove',{collection_id:collection.id});});
  host.querySelector('form').addEventListener('submit',async event=>{event.preventDefault();const form=event.currentTarget;await runPublicPersonAction(form.querySelector('[type=submit]'),'collection_save',{collection_id:collection?.id||'',title:form.elements.title.value,public:form.elements.public.checked,place_ids:Array.from(selected)});});
}
async function markPublicPersonVisited(placeId,button) {
  if(typeof currentUser==='undefined'||!currentUser?.id){if(typeof switchDrawerView==='function')switchDrawerView('auth',{});return;}
  if(button)button.disabled=true;
  try {
    const own=await(await fetch('/get_public_profile.php?code='+encodeURIComponent(currentUser.id),{cache:'no-store'})).json();
    if(!own.success||own.profile.is_own!==true)throw new Error('auth');
    publicPersonCsrf=own.csrf;
    await publicPersonSocialPost('visit_add',{place_id:Number(placeId)});
    if(button){(button.querySelector('[data-visit-label]')||button).textContent=publicPersonText('მონიშნულია — აქ ვიყავი','Marked — I have been here');button.disabled=true;}
    if(publicPersonData?.id===own.profile.id)await refreshPublicPersonSocial();
    if(!button&&typeof showToast==='function')showToast(publicPersonText('მონახულებულ ადგილებში დაემატა','Added to visited places'),'success');
  }catch(_){if(button)button.disabled=false;if(typeof showToast==='function')showToast(publicPersonText('მონიშვნა ვერ მოხერხდა','Could not mark this place'),'error');}
}
window.markPublicPersonVisited=markPublicPersonVisited;
async function updatePublicPersonFriendNotice() {
  if(updatePublicPersonFriendNotice.busy)return;
  if(typeof currentUser==='undefined'||!currentUser?.id){window.friendChatUnreadCount=0;document.querySelectorAll('.public-person-friend-notice').forEach(b=>b.remove());return;}
  const id=String(currentUser.id);
  updatePublicPersonFriendNotice.busy=true;
  try {
    const chats=await(await fetch('/chat.php?friend_list=1',{cache:'no-store'})).json();
    if(typeof currentUser==='undefined'||String(currentUser?.id)!==id)return;
    if(chats.success) {
      const unread=chats.chats.filter(chat=>chat.last_message&&String(chat.last_message.sender_id)!==id&&String(chat.last_message.id)!==String(chat.last_read_message_id));
      window.friendChatUnreadCount=unread.length;
      if(typeof updateChatUnreadFromRequests==='function')updateChatUnreadFromRequests(window.latestChatRequests||[]);
    }
    document.querySelectorAll('.public-person-friend-notice').forEach(b=>b.remove());
  }catch(_){}finally{updatePublicPersonFriendNotice.busy=false;}
}
window.updatePublicPersonFriendNotice=updatePublicPersonFriendNotice;
setInterval(()=>{if(!document.hidden)updatePublicPersonFriendNotice();},5000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updatePublicPersonFriendNotice();});
window.addEventListener('focus',()=>updatePublicPersonFriendNotice());
setInterval(()=>{
  if(document.hidden||!publicPersonData||!publicPersonCsrf||!document.getElementById('drawer-view-public-profile')?.classList.contains('active')||document.querySelector('.desktop-left-column')?.classList.contains('drawer-closed')||document.querySelector('.public-person-collection-form')||document.querySelector('#public-person-place-picker input'))return;
  refreshPublicPersonSocial().catch(()=>{});
},5000);

async function openPublicPersonChat(id,name) { if(typeof currentUser==='undefined'||!currentUser?.id)return; if(typeof openChatModal==='function')await openChatModal('friend:'+id,currentUser.full_name||'',name||''); }

window.addEventListener('volunteer-review-updated',()=>{if(publicPersonData&&document.getElementById('drawer-view-public-profile')?.classList.contains('active'))openPublicProfile(publicPersonData.id,true);});
