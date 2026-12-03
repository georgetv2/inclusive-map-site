// Treat names, contact details and identifiers as data in HTML templates.
function cabinetEscape(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function cabinetJsArgument(value) {
  return cabinetEscape(JSON.stringify(String(value ?? '')));
}
function cabinetImage(value) {
  try { const u = new URL(String(value || '/hub_logo.png'), location.origin); return /^https?:$/.test(u.protocol) ? cabinetEscape(u.href) : '/hub_logo.png'; }
  catch { return '/hub_logo.png'; }
}

function formatMissionDateTime(dateStr, language = currentLanguage, now = new Date()) {
  const isGe = language !== 'en';
  const missing = isGe ? 'მითითებული არ არის' : 'Not specified';
  const match = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
  if (!match) return missing;
  const [, year, month, day, hour, minute] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (date.getUTCFullYear() !== Number(year) || date.getUTCMonth() !== Number(month) - 1 || date.getUTCDate() !== Number(day) || (hour && (Number(hour) > 23 || Number(minute) > 59))) return missing;
  const todayParts = new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Tbilisi', year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(now);
  const part = type => Number(todayParts.find(item => item.type === type).value);
  const days = Math.round((date.getTime() - Date.UTC(part('year'), part('month') - 1, part('day'))) / 86400000);
  const relative = isGe
    ? (days === 0 ? 'დღეს' : days === 1 ? 'ხვალ' : days === -1 ? 'გუშინ' : days > 0 ? days + ' დღეში' : Math.abs(days) + ' დღის წინ')
    : (days === 0 ? 'today' : days === 1 ? 'tomorrow' : days === -1 ? 'yesterday' : days > 0 ? 'in ' + days + ' days' : Math.abs(days) + ' days ago');
  const georgianMonths = ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'];
  const label = isGe
    ? Number(day) + ' ' + georgianMonths[Number(month) - 1]
    : new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'long', timeZone: 'UTC'}).format(date);
  return label + (hour ? ', ' + hour + ':' + minute + (isGe ? ' სთ.' : '') : '') + ' (' + relative + ')';
}

function renderCabinetMobileImpact() {
  const container = document.getElementById('cabinet-mobile-impact');
  if (!container) return;
  const social = document.querySelector('#cabinet-modal .cabinet-mobile-social');
  if (window.innerWidth <= 768) {
    const host = document.querySelector('#cabinet-modal .cabinet-user-header-card');
    if (currentUser?.role === 'volunteer' && host && social?.parentElement !== host) host.querySelector('#cabinet-mobile-overview-stats')?.before(social);
    else if (currentUser?.role !== 'volunteer' && social?.parentElement === host) document.getElementById('cabinet-section-profile')?.prepend(social);
    const identity = document.querySelector('#cabinet-modal .cabinet-user-identity');
    if (identity && container.parentElement !== identity) identity.append(container);
  } else {
    const section = document.getElementById('cabinet-section-profile');
    if (section && social?.parentElement !== section) section.prepend(social);
    if (social && container.parentElement !== social) social.prepend(container);
  }
  document.querySelector('#cabinet-modal .cabinet-mobile-impact-course')?.remove();
  container.hidden = currentUser?.role !== 'volunteer';
  if (container.hidden) { container.innerHTML = ''; return; }
  const isGe = currentLanguage === 'ge';
  const profile = cabinetMobileProfileUser === String(currentUser.id) ? cabinetMobileProfileData : null;
  const hours = Math.max(0, Number(profile?.volunteer_hours ?? currentUser.volunteer_hours) || 0);
  const missions = Math.max(0, Number(profile?.completed_missions ?? currentUser.completed_missions) || 0);
  const reviews = Math.max(0, Number(profile?.total_reviews) || 0);
  const rating = reviews ? (Number(profile.avg_rating) || 0).toFixed(1) : '—';
  const trained = Boolean(profile?.training_completed ?? currentUser.training_completed);
  container.innerHTML = `<div class="cabinet-mobile-impact-values" aria-label="${isGe ? 'მოხალისის სტატისტიკა' : 'Volunteer stats'}"><div><strong>${missions}</strong><span>${isGe ? 'მისია' : 'Missions'}</span></div><div><strong>${hours}</strong><span>${isGe ? 'საათი' : 'Hours'}</span></div><div><strong>${rating}</strong><span>${isGe ? 'შეფასება' : 'Rating'}</span></div></div>`;
  if (trained) {
    const course = document.createElement('button');
    course.type = 'button';
    course.className = 'cabinet-mobile-impact-course';
    course.textContent = `✓ ${isGe ? 'კურსი გავლილია' : 'Course completed'}`;
    course.addEventListener('click', () => window.openVolunteerTraining());
    const role = document.getElementById('cabinet-user-role');
    if (window.innerWidth <= 768 && role) role.insertAdjacentElement('afterend', course);
    else container.append(course);
  }
}

let cabinetMobileFriends = null;
let cabinetMobileFriendsUser = '';
let cabinetMobileFriendsRequest = 0;
let cabinetMobileProfileLoading = false;
let cabinetMobileFriendsExpanded = false;
let cabinetMobileProfileData = null;
let cabinetMobileProfileUser = '';
const cabinetMobileListsExpanded = {visits: false, projects: false};

function mountCabinetMobileCarousel(container, listClass, content, label) {
  container.innerHTML = `<div class="cabinet-mobile-carousel"><div class="${listClass}" tabindex="0" aria-label="${label}">${content}</div></div>`;
}

async function openCabinetPublicProfile(code, section = 'overview') {
  if (!currentUser?.id) return;
  if (typeof closeCabinetModal === 'function') closeCabinetModal();
  await openPublicProfile(code || String(currentUser.id), false, true);
  if (section === 'friends' && publicPersonData?.is_own) {
    publicPersonSection = 'friends';
    renderPublicProfile(publicPersonData);
  }
}

function renderCabinetMobileFriends() {
  const container = document.getElementById('cabinet-mobile-friends');
  if (!container) return;
  const isGe = currentLanguage === 'ge';
  const friends = cabinetMobileFriendsUser === String(currentUser?.id || '') ? cabinetMobileFriends : null;
  const e = escapePublicProfileText;
  const avatar = person => person.avatar ? `<img src="${safePublicProfileImage(person.avatar)}" alt="" loading="lazy">` : e(Array.from(person.name || '?')[0]);
  const list = friends ? friends.map(person => `<button type="button" class="cabinet-mobile-friend-row" ${person.code ? `data-cabinet-friend="${e(person.code)}"` : 'disabled'}><span class="cabinet-mobile-friend-avatar">${avatar(person)}</span><span>${e(person.name)}</span></button>`).join('') : '';
  container.hidden = !cabinetMobileFriendsExpanded || !friends;
  if (container.hidden) container.innerHTML = '';
  else mountCabinetMobileCarousel(container, 'cabinet-mobile-friend-list', list || `<p>${isGe ? 'მეგობრები აქ გამოჩნდებიან.' : 'Friends will appear here.'}</p>`, isGe ? 'მეგობრები' : 'Friends');
  container.querySelectorAll('[data-cabinet-friend]').forEach(button => button.addEventListener('click', () => openCabinetPublicProfile(button.dataset.cabinetFriend)));
}

function renderCabinetMobileCollection(kind) {
  const container = document.getElementById(`cabinet-mobile-${kind}`);
  if (!container) return;
  const profile = cabinetMobileProfileUser === String(currentUser?.id || '') ? cabinetMobileProfileData : null;
  if (!profile || (kind === 'projects' && profile.projects_enabled === false)) { container.hidden = true; return; }
  const isGe = currentLanguage === 'ge';
  const e = escapePublicProfileText;
  const social = profile.social || {};
  const ids = [...new Set([...Object.keys(social.visits || {}), ...(social.place_reviews || []).map(review => String(review.place_id))])];
  const items = kind === 'visits' ? ids.map(id => ({id, ...social.places?.[id]})) : (profile.projects || []);
  const title = kind === 'visits' ? (isGe ? 'ვიზიტები' : 'Visits') : (isGe ? 'პროექტები' : 'Projects');
  const expanded = cabinetMobileListsExpanded[kind];
  const rows = items.map(item => {
    const name = kind === 'visits' ? (isGe ? item.titleGE || item.titleEN : item.titleEN || item.titleGE) || `${isGe ? 'ადგილი' : 'Place'} #${item.id}` : item.title;
    const detail = kind === 'visits' ? '' : (item.city || '');
    const photo = kind === 'visits' ? item.photo : item.photo_path;
    return `<div class="cabinet-mobile-collection-row"><span class="cabinet-mobile-collection-thumb">${photo ? `<img src="${safePublicProfileImage(photo)}" ${kind==='visits'?`data-visit-photo="${e(item.id)}"`:''} alt="" loading="lazy">` : '•'}</span><span class="cabinet-mobile-collection-copy"><strong>${e(name)}</strong>${detail ? `<small>${e(detail)}</small>` : ''}</span></div>`;
  }).join('');
  container.hidden = !expanded;
  if (!expanded) container.innerHTML = '';
  else mountCabinetMobileCarousel(container, 'cabinet-mobile-collection-list', rows || `<p>${isGe ? 'ჯერ არაფერია დამატებული.' : 'Nothing added yet.'}</p>`, title);
  if(kind==='visits'&&expanded&&typeof window.configureVisitPhoto==='function')container.querySelectorAll('[data-visit-photo]').forEach(image=>{const item=items.find(p=>String(p.id)===image.dataset.visitPhoto);if(item)window.configureVisitPhoto(image,item);});
}

function toggleCabinetMobileOverview(target) {
  cabinetMobileFriendsExpanded = target === 'cabinet-mobile-friends';
  cabinetMobileListsExpanded.visits = target === 'cabinet-mobile-visits';
  cabinetMobileListsExpanded.projects = target === 'cabinet-mobile-projects';
  renderCabinetMobileFriends();
  renderCabinetMobileCollection('visits');
  renderCabinetMobileCollection('projects');
  document.querySelectorAll('#cabinet-mobile-overview-stats button').forEach(button => {
    const active = button.dataset.overviewTarget === target;
    button.setAttribute('aria-expanded', String(active));
    button.classList.toggle('is-active', active);
  });
}

async function loadCabinetMobileFriends({background = false} = {}) {
  const userId = String(currentUser?.id || '');
  if (!userId || !document.getElementById('cabinet-mobile-friends')) return;
  if (background && cabinetMobileProfileLoading) return;
  cabinetMobileProfileLoading = true;
  if (cabinetMobileFriendsUser !== userId) {
    cabinetMobileFriendsExpanded = true;
    cabinetMobileListsExpanded.visits = false;
    cabinetMobileListsExpanded.projects = false;
  }
  const overviewStats = document.getElementById('cabinet-mobile-overview-stats');
  if (overviewStats && !background) overviewStats.hidden = true;
  const request = ++cabinetMobileFriendsRequest;
  try {
    const response = await fetch(`/get_public_profile.php?code=${encodeURIComponent(userId)}`, {cache:'no-store'});
    const data = await response.json();
    if (request !== cabinetMobileFriendsRequest || String(currentUser?.id || '') !== userId) return;
    if (!data.success || !data.profile?.is_own) throw new Error('Profile unavailable');
    if (background && cabinetMobileProfileUser === userId &&
        JSON.stringify(cabinetMobileProfileData) === JSON.stringify(data.profile)) return;
    cabinetMobileFriendsUser = userId;
    cabinetMobileFriends = data.profile.social?.friends || [];
    cabinetMobileProfileUser = userId;
    cabinetMobileProfileData = data.profile;
    renderCabinetMobileImpact();
    const summary = document.getElementById('cabinet-mobile-overview-stats');
    if (summary) {
      const profile = data.profile;
      const visits = new Set([...Object.keys(profile.social?.visits || {}), ...(profile.social?.place_reviews || []).map(review => String(review.place_id))]);
      const stats = [
        [cabinetMobileFriends.length, currentLanguage === 'ge' ? 'მეგობარი' : 'Friends', 'cabinet-mobile-friends'],
        [visits.size, currentLanguage === 'ge' ? 'ვიზიტი' : 'Visits', 'cabinet-mobile-visits']
      ];
      if (profile.projects_enabled !== false) stats.push([(profile.projects || []).length, currentLanguage === 'ge' ? 'პროექტი' : 'Projects', 'cabinet-mobile-projects']);
      summary.replaceChildren(...stats.map(([count, label, target]) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.dataset.overviewTarget = target;
        item.setAttribute('aria-controls', target);
        item.setAttribute('aria-expanded', String(target === 'cabinet-mobile-friends' ? cabinetMobileFriendsExpanded : cabinetMobileListsExpanded[target === 'cabinet-mobile-visits' ? 'visits' : 'projects']));
        item.classList.toggle('is-active', target === 'cabinet-mobile-friends' ? cabinetMobileFriendsExpanded : cabinetMobileListsExpanded[target === 'cabinet-mobile-visits' ? 'visits' : 'projects']);
        item.addEventListener('click', () => toggleCabinetMobileOverview(target));
        const value = document.createElement('strong');
        const caption = document.createElement('span');
        value.textContent = String(count);
        caption.textContent = label;
        item.append(value, caption);
        return item;
      }));
      summary.hidden = false;
    }
    renderCabinetMobileFriends();
    renderCabinetMobileCollection('visits');
    renderCabinetMobileCollection('projects');
  } catch (_) {
    if (request !== cabinetMobileFriendsRequest || String(currentUser?.id || '') !== userId) return;
    if (background && cabinetMobileProfileUser === userId && cabinetMobileProfileData) return;
    const container = document.getElementById('cabinet-mobile-friends');
    if (container) {
      container.innerHTML = `<button type="button" class="cabinet-mobile-friends-retry">${currentLanguage === 'ge' ? 'მეგობრების ჩატვირთვა — ხელახლა ცდა' : 'Load friends — try again'}</button>`;
      container.querySelector('button').addEventListener('click', loadCabinetMobileFriends);
    }
  } finally {
    if (request === cabinetMobileFriendsRequest) cabinetMobileProfileLoading = false;
  }
}

function refreshVisibleCabinet() {
  const cabinet = document.getElementById('cabinet-modal');
  if (document.hidden || innerWidth > 768 || !cabinet?.classList.contains('active') ||
      cabinet.classList.contains('is-profile-editing')) return;
  void loadCabinetMobileFriends({background:true});
}
setInterval(refreshVisibleCabinet, 10000);
document.addEventListener('visibilitychange', refreshVisibleCabinet);

function updateCabinetLanguage(lang = currentLanguage) {
  if(typeof window.loadAccessibilityContributions==='function')window.loadAccessibilityContributions();
  const isGe = lang === 'ge';
  document.querySelectorAll('[data-community-contributions-title]').forEach(el=>el.textContent=isGe?'ჩემ მიერ დამატებული ადაპტაციები':'My accessibility contributions');
  document.querySelectorAll('[data-verification-program-title]').forEach(el=>el.textContent=isGe?'ადაპტაციის გადამოწმების პროგრამა':'Accessibility verification programme');
  document.querySelectorAll('[data-verification-program-body]').forEach(el=>el.textContent=isGe?'Verify-ში შეარჩიე ობიექტი რუკაზე და გააგზავნე შემოწმება. პროგრამის განაცხადები Verify-ში ინახება.':'Choose a place on the Verify map and submit a check. Programme submissions are kept in Verify.');
  document.querySelectorAll('[data-verification-program-link]').forEach(el=>el.textContent=isGe?'ადაპტაციის გადამოწმება':'Check accessibility');
  document.querySelectorAll('#cabinet-mobile-overview-stats span').forEach((label, index) => {
    label.textContent = (isGe ? ['მეგობარი', 'ვიზიტი', 'პროექტი'] : ['Friends', 'Visits', 'Projects'])[index];
  });
  const quickEditLabel = document.querySelector('.cabinet-mobile-quick-edit span:last-child');
  if (quickEditLabel) quickEditLabel.textContent = isGe ? 'რედაქტირება' : 'Edit profile';
  const photoLabel = document.querySelector('.cabinet-mobile-photo-actions button:first-child span:last-child');
  if (photoLabel) photoLabel.textContent = isGe ? 'ფოტოს შეცვლა' : 'Change photo';
  if (typeof updatePublicProfileLanguage === 'function') updatePublicProfileLanguage();
  renderCabinetMobileFriends();
  renderCabinetMobileCollection('visits');
  renderCabinetMobileCollection('projects');
  renderCabinetMobileImpact();
  
  // Modal Title & Logout Button
  const txtCabinetTitle = document.getElementById('txt-cabinet-title');
  if (txtCabinetTitle) txtCabinetTitle.textContent = '';
  const cabinetCloseButton = document.querySelector('#cabinet-modal .cabinet-mobile-close-btn');
  if (cabinetCloseButton) cabinetCloseButton.setAttribute('aria-label', isGe ? 'დახურვა' : 'Close');

  const txtCabinetLogoutBtn = document.getElementById('txt-cabinet-logout-btn');
  if (txtCabinetLogoutBtn) txtCabinetLogoutBtn.textContent = isGe ? 'გასვლა' : 'Logout';

  document.querySelectorAll('button[onclick*="logoutUser"]').forEach(btn => {
    const span = btn.querySelector('span:not(.material-symbols-rounded)');
    if (span) {
      span.textContent = isGe ? 'გასვლა' : 'Logout';
    }
    if (btn.hasAttribute('title')) {
      btn.setAttribute('title', isGe ? 'გასვლა' : 'Logout');
    }
  });

  // Main Tabs
  const txtTabMissions = document.getElementById('txt-tab-missions');
  if (txtTabMissions) txtTabMissions.textContent = isGe ? 'მისიები' : 'Missions';

  const txtTabProfile = document.getElementById('txt-tab-profile');
  if (txtTabProfile) txtTabProfile.textContent = isGe ? 'პროფილი' : 'Profile';

  const mobileCoverButton = document.querySelector('.cabinet-mobile-cover-button span:last-child');
  if (mobileCoverButton) mobileCoverButton.textContent = isGe ? 'ქავერის შეცვლა' : 'Change cover';
  const mobileCoverAction = document.querySelector('.cabinet-mobile-cover-button');
  if (mobileCoverAction) {
    const label = isGe ? 'ქავერის შეცვლა' : 'Change cover';
    mobileCoverAction.setAttribute('aria-label', label);
    mobileCoverAction.setAttribute('title', label);
  }
  const mobileCoverPickerLabel = document.querySelector('.cabinet-mobile-cover-picker > span');
  if (mobileCoverPickerLabel) mobileCoverPickerLabel.textContent = isGe ? 'აირჩიეთ ქავერი' : 'Choose a cover';
  const mobileProfileTabs = document.querySelectorAll('.cabinet-mobile-profile-tabs button');
  const volunteerProfile = currentUser && currentUser.role === 'volunteer';
  const mobileTabLabels = isGe ? ['პირადი', volunteerProfile ? 'მოხალისე' : 'საჭიროებები', 'პაროლი'] : ['Personal', volunteerProfile ? 'Volunteer' : 'Needs', 'Password'];
  mobileProfileTabs.forEach((button, index) => {
    const label = button.querySelector('span:last-child');
    if (label) label.textContent = mobileTabLabels[index];
    if (button.dataset.editTab === 'needs') {
      const icon = button.firstElementChild;
      if (icon) icon.outerHTML = volunteerProfile
        ? '<span class="material-symbols-rounded" aria-hidden="true">volunteer_activism</span>'
        : accessibilityIcon('wheelchair', 17);
    }
  });
  const needsHint = document.getElementById('cabinet-edit-needs-hint');
  if (needsHint) needsHint.textContent = isGe ? 'ეს მონაცემები საჯაროდ არ ჩანს. აქტიური მისიის დროს მათ მხოლოდ დადასტურებული მეგზური ხედავს.' : 'These details are not public. Only your confirmed companion sees them during an active mission.';
  const categoryLabel = document.getElementById('cabinet-disability-category-label');
  if (categoryLabel) categoryLabel.textContent = isGe ? 'ძირითადი საჭიროება (არასავალდებულო)' : 'Main accessibility need (optional)';
  const categorySelect = document.getElementById('edit-disability-category');
  if (categorySelect) {
    const labels = isGe ? ['აირჩიეთ საჭიროების შემთხვევაში', 'გადაადგილების მხარდაჭერა', 'უსინათლო / მცირემხედველი', 'სმენადაქვეითებული', 'სხვა სპეციალური საჭიროება'] : ['Choose if applicable', 'Mobility support', 'Visually impaired / Blind', 'Hearing impaired / Deaf', 'Other need'];
    Array.from(categorySelect.options).forEach((option, index) => { option.textContent = labels[index]; });
  }
  const wheelchairLabel = document.querySelector('#edit-uses-wheelchair + label');
  if (wheelchairLabel) wheelchairLabel.textContent = isGe ? 'ვიყენებ ეტლს (ზემოთ არჩეული საჭიროების მიუხედავად)' : 'I use a wheelchair (regardless of the need selected above)';

  // Subfilter Tabs & Desktop Sidebar Subnav
  const isVolunteer = currentUser && currentUser.role === 'volunteer';

  // Desktop Sidebar Navigation Items
  const sidebarNavProfile = document.getElementById('sidebar-nav-profile');
  if (sidebarNavProfile) {
    const span = sidebarNavProfile.querySelector('span');
    if (span) span.textContent = isGe ? 'პროფილი' : 'Profile';
  }
  const sidebarNavMissions = document.getElementById('sidebar-nav-missions');
  if (sidebarNavMissions) {
    const span = sidebarNavMissions.querySelector('span');
    if (span) span.textContent = isGe ? 'მისიები' : 'Missions';
  }
  const sidebarTxtOffered = document.getElementById('sidebar-txt-offered');
  if (sidebarTxtOffered) {
    sidebarTxtOffered.innerHTML = isGe 
      ? (isVolunteer ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #eab308; vertical-align: middle;">waving_hand</span> შეთავაზებები' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #eab308; vertical-align: middle;">waving_hand</span> შეთავაზებები') 
      : (isVolunteer ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #eab308; vertical-align: middle;">waving_hand</span> Offers' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #eab308; vertical-align: middle;">waving_hand</span> Offers');
  }
  const sidebarTxtActive = document.getElementById('sidebar-txt-active');
  if (sidebarTxtActive) {
    sidebarTxtActive.innerHTML = isGe 
      ? (isVolunteer ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">check_circle</span> ჩემი მისიები' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">check_circle</span> დადასტურებული') 
      : (isVolunteer ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">check_circle</span> My Missions' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">check_circle</span> Confirmed');
  }
  const sidebarTxtPending = document.getElementById('sidebar-txt-pending');
  if (sidebarTxtPending) sidebarTxtPending.innerHTML = isGe ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #f59e0b; vertical-align: middle;">schedule</span> მოლოდინში' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #f59e0b; vertical-align: middle;">schedule</span> Pending';

  const sidebarTxtCompleted = document.getElementById('sidebar-txt-completed');
  if (sidebarTxtCompleted) sidebarTxtCompleted.innerHTML = isGe ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #737373; vertical-align: middle;">task_alt</span> შესრულებული' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #737373; vertical-align: middle;">task_alt</span> Completed';

  const missionTabLabels = {
    offered: isGe ? 'შეთავაზებები' : 'Offers',
    active: isVolunteer ? (isGe ? 'ჩემი მისიები' : 'My Missions') : (isGe ? 'დადასტურებული' : 'Confirmed'),
    pending: isGe ? 'მოლოდინში' : 'Pending',
    completed: isGe ? 'შესრულებული' : 'Completed',
    cancelled: isGe ? 'გაუქმებული' : 'Cancelled',
    friends: isGe ? 'მეგობრები' : 'Friends',
    tours: isGe ? 'ტურები' : 'Tours'
  };
  for (const [status, label] of Object.entries(missionTabLabels)) {
    const title = document.getElementById('txt-subfilter-' + status);
    if (title) title.textContent = label;
  }

  // Profile View Card Title & Edit Button
  const txtCabinetPersonalInfo = document.getElementById('txt-cabinet-personal-info');
  if (txtCabinetPersonalInfo) txtCabinetPersonalInfo.textContent = isGe ? 'პირადი მონაცემები' : 'Personal Information';

  const txtCabinetEditProfileBtn = document.getElementById('txt-cabinet-edit-profile-btn');
  if (txtCabinetEditProfileBtn) txtCabinetEditProfileBtn.textContent = isGe ? 'რედაქტირება' : 'Edit';

  // Edit Profile Form
  const txtCabinetEditTitle = document.getElementById('txt-cabinet-edit-title');
  if (txtCabinetEditTitle) txtCabinetEditTitle.textContent = isGe ? 'მონაცემების რედაქტირება' : 'Edit Profile Information';

  const btnEditCancelTop = document.getElementById('btn-edit-cancel-top');
  if (btnEditCancelTop) btnEditCancelTop.textContent = isGe ? 'გაუქმება' : 'Cancel';

  const lblEditFullname = document.getElementById('lbl-edit-fullname');
  if (lblEditFullname) lblEditFullname.textContent = isGe ? 'სრული სახელი' : 'Full Name';

  const lblEditPhone = document.getElementById('lbl-edit-phone');
  if (lblEditPhone) lblEditPhone.textContent = isGe ? 'ტელეფონის ნომერი' : 'Phone Number';

  const lblEditEmail = document.getElementById('lbl-edit-email');
  if (lblEditEmail) lblEditEmail.textContent = isGe ? 'ელფოსტის მისამართი' : 'Email Address';

  const lblEditAge = document.getElementById('lbl-edit-age');
  if (lblEditAge) lblEditAge.textContent = isGe ? 'ასაკი' : 'Age';

  const lblEditBio = document.getElementById('lbl-edit-bio');
  if (lblEditBio) lblEditBio.textContent = isGe ? 'ინფორმაცია ჩემ შესახებ (ბიო)' : 'About Me (Bio)';

  const editBioInput = document.getElementById('edit-bio');
  if (editBioInput) editBioInput.placeholder = isGe ? 'მოკლე ინფორმაცია თქვენს შესახებ...' : 'Brief information about yourself...';

  const txtEditSecTitle = document.getElementById('txt-edit-sec-title');
  if (txtEditSecTitle) txtEditSecTitle.textContent = isGe ? 'პაროლის შეცვლა (სურვილისამებრ)' : 'Change Password (Optional)';

  const editCurrentPassword = document.getElementById('edit-current-password');
  if (editCurrentPassword) editCurrentPassword.placeholder = isGe ? 'მიმდინარე პაროლი' : 'Current Password';

  const editNewPassword = document.getElementById('edit-new-password');
  if (editNewPassword) editNewPassword.placeholder = isGe ? 'ახალი პაროლი' : 'New Password';

  const editConfirmPassword = document.getElementById('edit-confirm-password');
  if (editConfirmPassword) editConfirmPassword.placeholder = isGe ? 'განმეორებით ახალი' : 'Confirm New Password';

  const btnEditCancel = document.getElementById('btn-edit-cancel');
  if (btnEditCancel) btnEditCancel.textContent = isGe ? 'გაუქმება' : 'Cancel';

  const btnEditSubmit = document.getElementById('btn-edit-submit');
  if (btnEditSubmit) btnEditSubmit.textContent = isGe ? 'შენახვა' : 'Save';

  // Subfilter Hint Text
  const currentSubFilter = window.cabinetMissionsSubFilter || 'active';
  const hintTextEl = document.getElementById('cabinet-subfilter-hint-text');
  if (hintTextEl) {
    if (currentSubFilter === 'active') {
      hintTextEl.textContent = isGe ? 'მისიები, რომლებიც არის ორმხრივად დადასტურებული' : 'Missions that are mutually confirmed';
    } else if (currentSubFilter === 'pending') {
      hintTextEl.textContent = isGe ? 'მისიები, სადაც გაგზავნილია მოთხოვნა და ველოდებით დასტურს' : 'Missions with sent request awaiting confirmation';
    } else if (currentSubFilter === 'completed') {
      hintTextEl.textContent = isGe ? 'მისიები, რომლებიც უკვე დასრულდა' : 'Missions that are completed';
    }
  }
}

let cabinetTransitionTimer = null;

window.toggleCabinetMobileCoverPicker = function() {
  const picker = document.getElementById('cabinet-mobile-cover-picker');
  const button = document.querySelector('.cabinet-mobile-cover-button');
  if (!picker || !button) return;
  picker.hidden = !picker.hidden;
  button.setAttribute('aria-expanded', String(!picker.hidden));
};

window.selectCabinetMobileCoverTheme = async function(theme) {
  if (typeof selectDrawerCoverTheme !== 'function') return;
  await selectDrawerCoverTheme(theme);
  const cover = document.getElementById('cabinet-mobile-cover');
  if (cover) cover.dataset.coverTheme = String(Number(currentUser?.cover_theme) || 1);
  const option = document.querySelector('input[name="cabinet-mobile-cover-theme"][value="' + (Number(currentUser?.cover_theme) || 1) + '"]');
  if (option) option.checked = true;
};

window.switchCabinetMobileEditTab = function(tab) {
  const form = document.getElementById('cabinet-edit-profile-form');
  if (!form) return;
  form.dataset.editTab = tab;
  form.querySelectorAll('.cabinet-mobile-profile-tabs button').forEach(button => {
    const active = button.dataset.editTab === tab;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
  });
};

async function renderCabinet(more = false, quiet = false) {
  if (cabinetTransitionTimer) clearTimeout(cabinetTransitionTimer);
  cabinetTransitionTimer = null;
  await ensureCabinetChatModals();
  window.refreshVolunteerTraining?.();
  updateCabinetLanguage(currentLanguage);

  const nameEl = document.getElementById('cabinet-user-name');
  const emailEl = document.getElementById('cabinet-user-email');
  const roleEl = document.getElementById('cabinet-user-role');
  const avatarImg = document.getElementById('cabinet-avatar-img');
  const detailsEl = document.getElementById('cabinet-user-details');
  const listContainer = document.getElementById('cabinet-requests-list');

  if (!currentUser) return;
  if (window.innerWidth <= 768) loadCabinetMobileFriends();

  const userAvatarUrl = (currentUser.avatar && currentUser.avatar.trim()) ? currentUser.avatar : '/images/default-avatar.svg';

  if (avatarImg) {
    avatarImg.src = userAvatarUrl;
  }
  const mobileCover = document.getElementById('cabinet-mobile-cover');
  const cabinetModal = document.getElementById('cabinet-modal');
  if (cabinetModal) cabinetModal.dataset.coverRole = currentUser.role === 'volunteer' ? 'volunteer' : 'requester';
  const coverTheme = Number(currentUser.cover_theme) || 1;
  if (mobileCover) mobileCover.dataset.coverTheme = String(coverTheme);
  const mobileCoverOption = document.querySelector('input[name="cabinet-mobile-cover-theme"][value="' + coverTheme + '"]');
  if (mobileCoverOption) mobileCoverOption.checked = true;

  const sidebarAvatarImg = document.getElementById('cabinet-sidebar-avatar-img');
  if (sidebarAvatarImg) {
    sidebarAvatarImg.src = userAvatarUrl;
  }

  const sidebarUserName = document.getElementById('cabinet-sidebar-user-name');
  if (sidebarUserName) {
    sidebarUserName.textContent = currentUser.full_name || currentUser.name || '';
  }

  const sidebarUserRole = document.getElementById('cabinet-sidebar-user-role');
  if (sidebarUserRole) {
    const isVol = currentUser.role === 'volunteer';
    sidebarUserRole.innerHTML = isVol
      ? `<span style="padding: 3px 10px; border-radius: 10px; font-size: 0.72rem; font-weight: 600; background: rgba(16, 185, 129, 0.12); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.25); display: inline-flex; align-items: center; gap: 4px;">${currentLanguage === 'ge' ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">volunteer_activism</span> მოხალისე' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">volunteer_activism</span> Volunteer'}</span>`
      : `<span style="padding: 3px 10px; border-radius: 10px; font-size: 0.72rem; font-weight: 600; background: rgba(218,80,11, 0.12); color: #da500b; border: 1px solid var(--palette-line,#e7e7e4); display: inline-flex; align-items: center; gap: 4px;">${currentLanguage === 'ge' ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #da500b; vertical-align: middle;">person</span> ბენეფიციარი' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #da500b; vertical-align: middle;">person</span> Beneficiary'}</span>`;
  }

  if (nameEl) nameEl.textContent = currentUser.full_name || currentUser.name || '';
  const mobileBio = document.getElementById('cabinet-mobile-header-bio');
  if (mobileBio) {
    mobileBio.textContent = currentUser.bio || '';
    mobileBio.hidden = !mobileBio.textContent.trim();
  }
  if (emailEl) emailEl.textContent = currentUser.email || '';
  if (roleEl) {
    if (currentUser.role === 'volunteer') {
      roleEl.className = 'badge-role volunteer';
      roleEl.innerHTML = currentLanguage === 'ge' ? 'მოხალისე / ასისტენტი' : 'Volunteer / Helper';
    } else {
      roleEl.className = 'badge-role requester';
      roleEl.innerHTML = currentLanguage === 'ge' ? 'ბენეფიციარი' : 'Requester';
    }
  }

  if (detailsEl) {
    const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
    const userObj = currentUser || {};
    let html = `
      <div style="display: flex; flex-direction: column; gap: 10px; font-family: var(--font-firago); font-size: 0.86rem; box-sizing: border-box; padding: 4px 0;">
        <div style="display: flex; align-items: center; border: none; padding: 2px 0;">
          <span style="width: 140px; font-weight: 600; color: #737373; flex-shrink: 0;">${isGe ? 'ელ-ფოსტა:' : 'Email:'}</span>
          <span style="font-weight: 500; color: var(--heading, #171717); word-break: break-all;">${userObj.email || '-'}</span>
        </div>
        <div style="display: flex; align-items: center; border: none; padding: 2px 0;">
          <span style="width: 140px; font-weight: 600; color: #737373; flex-shrink: 0;">${isGe ? 'ტელეფონი:' : 'Phone:'}</span>
          <span style="font-weight: 500; color: var(--heading, #171717);">${cabinetEscape(userObj.phone || '-')}</span>
        </div>
        <div style="display: flex; align-items: center; border: none; padding: 2px 0;">
          <span style="width: 140px; font-weight: 600; color: #737373; flex-shrink: 0;">${isGe ? 'ასაკი:' : 'Age:'}</span>
          <span style="font-weight: 500; color: var(--heading, #171717);">${userObj.age ? userObj.age + (isGe ? ' წლის' : ' yrs') : '-'}</span>
        </div>
        <div style="display: flex; align-items: flex-start; border: none; padding: 2px 0;">
          <span style="width: 140px; font-weight: 600; color: #737373; flex-shrink: 0;">${isGe ? 'ჩემს შესახებ:' : 'About me:'}</span>
          <span style="font-weight: 500; color: var(--heading, #171717); flex: 1; line-height: 1.45;">${cabinetEscape(userObj.bio || '-')}</span>
        </div>
      </div>
    `;

    if (userObj.role === 'volunteer') {
      const volHours = userObj.volunteer_hours || 0;
      const missions = userObj.completed_missions || 0;
      html += `
        <div class="cabinet-legacy-volunteer-stats" style="margin-top: 12px; font-size: 0.84rem; font-family: var(--font-firago);">
          <div style="font-weight: 700; color: #16a34a; margin-bottom: 8px;">${isGe ? '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 18px; color: #16a34a; vertical-align: middle;">volunteer_activism</span> მოხალისის სტატისტიკა:' : '<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; color: #16a34a; vertical-align: middle;">volunteer_activism</span> Volunteer Stats:'}</div>
          <div style="display: flex; gap: 12px;">
            <div style="flex: 1; padding: 10px 12px; border-radius: 12px; background: rgba(34, 197, 94, 0.06); text-align: center; border: 1px solid rgba(34, 197, 94, 0.15);">
              <div style="font-size: 1.2rem; font-weight: 800; color: #16a34a;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; vertical-align: middle; margin-right: 2px;">schedule</span> ${volHours} ${isGe ? 'სთ' : 'hrs'}</div>
              <div style="font-size: 0.74rem; color: #737373; font-weight: 600; margin-top: 2px;">${isGe ? 'გატარებული დრო' : 'Time spent'}</div>
            </div>
            <div style="flex: 1; padding: 10px 12px; border-radius: 12px; background: rgba(218,80,11, 0.06); text-align: center; border: 1px solid var(--palette-line,#e7e7e4);">
              <div style="font-size: 1.2rem; font-weight: 800; color: #da500b;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; vertical-align: middle; margin-right: 2px;">task_alt</span> ${missions}</div>
              <div style="font-size: 0.74rem; color: #737373; font-weight: 600; margin-top: 2px;">${isGe ? 'შესრულებული მისია' : 'Completed missions'}</div>
            </div>
          </div>
        </div>
      `;
    }

    detailsEl.innerHTML = html;
  }

  // Activate active main tab navigation
  switchCabinetMainTab(window.cabinetMainTab || 'missions');

  if (listContainer && !quiet && !more) {
    listContainer.innerHTML = imvLoadingSkeleton('missions', currentLanguage === 'ge' ? 'მისიები იტვირთება…' : 'Loading missions…');
  }
  
  try {
    const filterToStatus={active:'accepted',offered:'offered',pending:'pending',past:'past',completed:'completed',cancelled:'cancelled'};
    let chosen=window.cabinetMissionsSubFilter;
    if (['friends','tours'].includes(chosen)) chosen = window.cabinetMissionsSubFilter = 'pending';
    if(!chosen){const first=await window.loadOutingMissionFeed({feed:'mine',limit:1},'cabinet-counts');chosen=first.counts.offered?'offered':first.counts.accepted?'active':first.counts.pending&&currentUser.role!=='volunteer'?'pending':first.counts.past?'past':first.counts.completed?'completed':first.counts.cancelled?'cancelled':'completed';window.cabinetMissionsSubFilter=chosen;}
    const scope=String(currentUser.id)+':'+chosen;if(window.cabinetFeedScope!==scope){window.cabinetFeedScope=scope;window.cabinetFeedLimit=30;}if(more)window.cabinetFeedLimit+=30;
    const feed=await window.loadOutingMissionFeed({feed:'mine',status:filterToStatus[chosen]||'accepted',limit:window.cabinetFeedLimit},'cabinet:'+scope);
    const requests=feed.rows;
    
    markRequestsAsSeen(requests);
    window.cabinetRequestsData = requests;
    
    // The mine feed authorizes rows before redacting participant IDs.
    const userRequests = requests;

    const badgeEl = document.getElementById('cabinet-missions-badge');
    if (badgeEl) badgeEl.textContent = Object.values(feed.counts).reduce((n,c)=>n+c,0);
    
    const offeredRequests = userRequests.filter(r => r.status === 'offered');
    const activeRequests = userRequests.filter(r => r.status === 'accepted' || r.status === 'confirmed');
    const pendingRequests = userRequests.filter(r => r.status === 'pending' || r.status === 'friends');
    const completedRequests = userRequests.filter(r => r.status === 'completed');
    
    const cntOffered = document.getElementById('cnt-subfilter-offered');
    const cntActive = document.getElementById('cnt-subfilter-active');
    const cntPending = document.getElementById('cnt-subfilter-pending');
    const cntCompleted = document.getElementById('cnt-subfilter-completed');

    if (cntOffered) cntOffered.textContent = feed.counts.offered||0;
    if (cntActive) cntActive.textContent = feed.counts.accepted||0;
    if (cntPending) cntPending.textContent = feed.counts.pending||0;
    if (cntCompleted) cntCompleted.textContent = feed.counts.completed||0;
    const pastButton = document.getElementById('cabinet-subfilter-past');
    if (pastButton) {
      pastButton.style.display = feed.counts.past || chosen === 'past' ? 'inline-flex' : 'none';
      document.getElementById('cnt-subfilter-past').textContent = feed.counts.past || 0;
    }

    // Sync Desktop Sidebar Subnav Badges
    const sideCntOffered = document.getElementById('sidebar-cnt-offered');
    const sideCntActive = document.getElementById('sidebar-cnt-active');
    const sideCntPending = document.getElementById('sidebar-cnt-pending');
    const sideCntCompleted = document.getElementById('sidebar-cnt-completed');
    if (sideCntOffered) sideCntOffered.textContent = feed.counts.offered||0;
    if (sideCntActive) sideCntActive.textContent = feed.counts.accepted||0;
    if (sideCntPending) sideCntPending.textContent = feed.counts.pending||0;
    if (sideCntCompleted) sideCntCompleted.textContent = feed.counts.completed||0;

    const isVolunteerUser = currentUser && currentUser.role === 'volunteer';

    const sideSubPending = document.getElementById('sidebar-subitem-pending');
    if (sideSubPending) {
      sideSubPending.style.display = isVolunteerUser ? 'none' : 'flex';
    }

    const btnOffered = document.getElementById('cabinet-subfilter-offered');
    const btnActive = document.getElementById('cabinet-subfilter-active');
    const btnPending = document.getElementById('cabinet-subfilter-pending');
    const btnCompleted = document.getElementById('cabinet-subfilter-completed');

    if (btnPending) {
      btnPending.style.display = isVolunteerUser ? 'none' : 'inline-flex';
    }

    let currentSubFilter = window.cabinetMissionsSubFilter;
    if (isVolunteerUser && currentSubFilter === 'pending') {
      currentSubFilter = offeredRequests.length > 0 ? 'offered' : 'active';
    }

    if (!currentSubFilter) {
      if (offeredRequests.length > 0) {
        currentSubFilter = 'offered';
      } else if (activeRequests.length > 0) {
        currentSubFilter = 'active';
      } else if (!isVolunteerUser && pendingRequests.length > 0) {
        currentSubFilter = 'pending';
      } else {
        currentSubFilter = 'offered';
      }
    }

    document.querySelectorAll('.cabinet-subfilter-nav > [data-mission-icon]').forEach(button => {
      const selected = button.id === 'cabinet-subfilter-' + currentSubFilter;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });

    const activeOfferedBg = '#eab308';
    const activeActiveBg = '#22c55e';
    const activePendingBg = '#be460a';
    const activeCompletedBg = '#6b7280';
    const activeColor = '#ffffff';
    const inactiveBg = 'var(--palette-surface, #f8f8f8)';
    const inactiveColor = 'var(--text)';

    if (btnOffered) {
      btnOffered.style.background = currentSubFilter === 'offered' ? activeOfferedBg : inactiveBg;
      btnOffered.style.color = currentSubFilter === 'offered' ? activeColor : inactiveColor;
    }
    if (btnActive) {
      btnActive.style.background = currentSubFilter === 'active' ? activeActiveBg : inactiveBg;
      btnActive.style.color = currentSubFilter === 'active' ? activeColor : inactiveColor;
    }
    if (btnPending) {
      btnPending.style.background = currentSubFilter === 'pending' ? activePendingBg : inactiveBg;
      btnPending.style.color = currentSubFilter === 'pending' ? activeColor : inactiveColor;
    }
    if (btnCompleted) {
      btnCompleted.style.background = currentSubFilter === 'completed' ? activeCompletedBg : inactiveBg;
      btnCompleted.style.color = currentSubFilter === 'completed' ? activeColor : inactiveColor;
    }

    const isGe = currentLanguage === 'ge';

    const hintTextEl = document.getElementById('cabinet-subfilter-hint-text');
    if (hintTextEl) {
      if (currentSubFilter === 'cancelled') {hintTextEl.textContent=isGe?'გაუქმებული მისიები':'Cancelled missions';} else if (currentSubFilter === 'offered') {
        if (currentUser && currentUser.role === 'volunteer') {
          hintTextEl.textContent = isGe ? 'შეთავაზებები, რომლებიც გაუგზავნეთ შშმ პირს და ელოდებით დასტურს' : 'Offers sent to requesters awaiting confirmation';
        } else {
          hintTextEl.textContent = isGe ? 'მოხალისეების შემოთავაზებები, რომლებიც ელოდება თქვენს დადასტურებას' : 'Volunteer offers awaiting your confirmation';
        }
      } else if (currentSubFilter === 'past') {
        hintTextEl.textContent = isGe ? 'დადასტურებული მისიები, რომელთა დაგეგმილი თარიღი გავიდა და ჯერ არ დასრულებულა' : 'Confirmed missions whose scheduled date has passed and are still awaiting completion';
      } else if (currentSubFilter === 'active') {
        hintTextEl.textContent = isGe ? 'მისიები, რომლებიც არის ორმხრივად დადასტურებული' : 'Mutually confirmed active missions';
      } else if (currentSubFilter === 'pending') {
        hintTextEl.textContent = isGe ? 'მოთხოვნები, რომლებსაც მეგზური ჯერ არ ჰყავს, და მოწვევები, რომლებიც შენს პასუხს ელოდება' : 'Requests looking for a companion and invitations waiting for your reply';
      } else if (currentSubFilter === 'completed') {
        hintTextEl.textContent = isGe ? 'მისიები, რომლებიც უკვე დასრულდა' : 'Missions that are completed';
      }
    }

    let filteredRequests = [];
    if (currentSubFilter === 'offered') {
      filteredRequests = offeredRequests;
    } else if (currentSubFilter === 'active' || currentSubFilter === 'past') {
      filteredRequests = activeRequests;
    } else if (currentSubFilter === 'pending') {
      filteredRequests = pendingRequests;
    } else if (currentSubFilter === 'completed') {
      filteredRequests = completedRequests;
    } else if(currentSubFilter==='cancelled'){filteredRequests=userRequests.filter(r=>r.status==='cancelled');}

    if (currentSubFilter === 'completed' && currentUser && currentUser.role === 'requester') {
      // Unrated completed missions FIRST, then rated missions (secondary sort: newest first)
      filteredRequests.sort((a, b) => {
        const aUnrated = !a.rating || a.rating === 0;
        const bUnrated = !b.rating || b.rating === 0;
        if (aUnrated && !bUnrated) return -1;
        if (!aUnrated && bUnrated) return 1;
        return (b.timestamp || 0) - (a.timestamp || 0);
      });
    } else {
      filteredRequests.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    }

    if (!filteredRequests || filteredRequests.length === 0) {
      if (listContainer) {
        listContainer.innerHTML = `<div style="text-align:center; padding:24px 12px; color:var(--text-light); font-family:var(--font-firago); font-size: 0.84rem;">${isGe ? 'ამ კატეგორიაში მოთხოვნები არ არის' : 'No requests in this category'}</div>`;
      }
      return;
    }
    

    let html = '';
    let nextCabinetTransition = Infinity;
    filteredRequests.forEach(req => {
      let typeLabel = req.assistance_type || (isGe ? 'ზოგადი დახმარება' : 'General Assistance');
      if (req.assistance_type === 'guide') typeLabel = isGe ? 'გამყოლი / გზის ჩვენება' : 'Guide / Wayfinding';
      if (req.assistance_type === 'wheelchair') typeLabel = isGe ? 'ეტლით ასისტენტი' : 'Wheelchair Assistant';
      if (req.assistance_type === 'vision' || req.assistance_type === 'sight') typeLabel = isGe ? 'ორიენტაციასა და გადაადგილებაში დახმარება' : 'Vision and wayfinding assistance';
      if (req.assistance_type === 'physical') typeLabel = isGe ? 'ფიზიკური დახმარება' : 'Physical assistance';
      if (req.assistance_type === 'social') typeLabel = isGe ? 'თანხლება / კომპანიონი' : 'Companion support';
      if (req.assistance_type === 'deaf_sign') typeLabel = isGe ? 'ჟესტური ენის თარგმანი' : 'Sign Language Interpreter';
      if (req.assistance_type === 'other') typeLabel = isGe ? 'სხვა დახმარება' : 'Other Assistance';

      let statusBadge = '';
      if (req.status === 'pending') {
        statusBadge = `<span style="padding: 2px 6px; border-radius: 10px; background: rgba(234, 179, 8, 0.1); color: #eab308; font-size: 0.7rem; font-weight: 700;">${isGe ? 'მოლოდინში' : 'Pending'}</span>`;
      } else if (req.status === 'offered') {
        statusBadge = `<span style="padding: 2px 6px; border-radius: 10px; background: rgba(245,129,71, 0.1); color: var(--primary); font-size: 0.7rem; font-weight: 700;">${isGe ? 'შეთავაზებული' : 'Offered'}</span>`;
      } else if (req.status === 'accepted') {
        statusBadge = `<span style="padding: 2px 6px; border-radius: 10px; background: rgba(34, 197, 94, 0.1); color: #22c55e; font-size: 0.7rem; font-weight: 700;">${isGe ? 'მიღებული' : 'Accepted'}</span>`;
      } else if (req.status === 'completed') {
        statusBadge = `<span style="padding: 2px 6px; border-radius: 10px; background: rgba(162,162,162, 0.1); color: #a2a2a2; font-size: 0.7rem; font-weight: 700;">${isGe ? 'დასრულებული' : 'Completed'}</span>`;
      }

      if (req.status === 'friends') statusBadge = `<span class="drawer-mission-status friends">${isGe ? 'მეგობრები' : 'Friends'}</span>`;
      let chatButtonHtml = '';
      if ((req.status === 'offered' || req.status === 'accepted') && (req.volunteer_id === currentUser.id || req.requester_id === currentUser.id)) {
        chatButtonHtml = `
          <button type="button" class="mobile-mission-chat" onclick="openChatModal(${cabinetJsArgument(req.id)})" style="width: 100%; padding: 6px 10px; border-radius: 8px; background: var(--primary); color: white; font-weight: 700; border: none; cursor: pointer; font-size: 0.76rem; font-family: var(--font-firago); margin-top: 4px; display: inline-flex; align-items: center; justify-content: center; gap: 4px;">
            <span class="material-symbols-rounded" aria-hidden="true" style="font-size:16px">chat</span> ${isGe ? 'ჩატის გახსნა' : 'Open Chat'}
          </button>
        `;
      }

      let completionHtml = '';
      if (!req.outing_readonly && String(req.requester_id) === String(currentUser.id) && ['accepted', 'confirmed'].includes(req.status)) {
        const scheduledEnd = window.imvMissionScheduledEnd?.(req) ?? NaN;
        if (Number.isFinite(scheduledEnd) && scheduledEnd > Date.now()) nextCabinetTransition = Math.min(nextCabinetTransition, scheduledEnd);
        completionHtml = !Number.isFinite(scheduledEnd) || Date.now() < scheduledEnd
          ? `<div style="padding: 8px; color: var(--text-light); font-size: 0.76rem; font-family: var(--font-firago);">${isGe ? 'დასრულების დადასტურება დანიშნული დროის შემდეგ გამოჩნდება.' : 'Completion will be available after the scheduled time.'}</div>`
          : `
          <button type="button" class="mobile-mission-complete" onclick="confirmCompleteRequest(${cabinetJsArgument(req.id)})" style="width: 100%; padding: 6px 10px; border-radius: 8px; background: #22c55e; color: white; font-weight: 700; border: none; cursor: pointer; font-size: 0.76rem; font-family: var(--font-firago); margin-top: 4px; display: inline-flex; align-items: center; justify-content: center; gap: 4px;">
            <span class="material-symbols-rounded" aria-hidden="true" style="font-size:15px">check_circle</span> ${isGe ? 'დასრულება' : 'Complete'}
          </button>
        `;
      }

      if(req.status==='cancelled')statusBadge=`<span class="mission-cancelled-badge">${isGe?'გაუქმებული':'Cancelled'}</span>`;
      let statusHtml = '';
      if (req.status === 'offered') {
        if (currentUser.role === 'requester') {
          statusHtml = `
            <div style="padding: 10px 12px; border-radius: 12px; background: rgba(245,129,71, 0.06); border: 1px solid var(--palette-line,#e7e7e4); margin-bottom: 8px;">
              <div style="font-size: 0.72rem; font-weight: 700; color: var(--primary); margin-bottom: 6px; font-family: var(--font-firago);">
                ${isGe ? 'მოხალისემ შემოგთავაზათ დახმარება:' : 'Volunteer offered help:'}
              </div>
              <div style="display: flex; align-items: center; gap: 10px; cursor: pointer;" onclick="openPublicProfile(${cabinetJsArgument(req.volunteer_id)})">
                <img src="${cabinetImage((typeof currentUser !== 'undefined' && currentUser && (currentUser.id === req.volunteer_id || currentUser.username === req.volunteer_id || currentUser.full_name === req.volunteer_name) && currentUser.avatar) ? currentUser.avatar : (req.volunteer_avatar || '/hub_logo.png'))}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid #22c55e; background: white;" onerror="this.onerror=null; this.src='/hub_logo.png';" />
                <div>
                  <div style="font-weight: 800; font-size: 0.88rem; color: #171717; font-family: var(--font-firago);">${cabinetEscape(req.volunteer_name || (isGe ? 'ვერიფიცირებული მოხალისე' : 'Volunteer'))}</div>
                  <div style="font-size: 0.72rem; color: #16a34a; font-weight: 700;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; vertical-align: middle; color: #16a34a; margin-right: 2px;">verified</span> ${isGe ? 'ვერიფიცირებული მოხალისე (ნახე პროფილი)' : 'Verified Volunteer (View Profile)'}</div>
                </div>
              </div>
            </div>
            <div style="display: flex; gap: 6px;">
              <button onclick="confirmOffer(${cabinetJsArgument(req.id)})" style="flex: 1; padding: 8px; border-radius: 8px; background: #22c55e; color: white; font-weight: 800; border: none; cursor: pointer; font-size: 0.78rem; font-family: var(--font-firago);">
                <img src="/assets/fci/approval.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${isGe ? 'დათანხმება' : 'Accept'}
              </button>
              <button onclick="declineOffer(${cabinetJsArgument(req.id)})" style="flex: 1; padding: 8px; border-radius: 8px; background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2); font-weight: 800; cursor: pointer; font-size: 0.78rem; font-family: var(--font-firago);">
                ✕ ${isGe ? 'უარყოფა' : 'Decline'}
              </button>
            </div>
          `;
        } else {
          statusHtml = `
            <div style="padding: 10px 12px; border-radius: 12px; background: rgba(234, 179, 8, 0.06); border: 1px solid rgba(234, 179, 8, 0.18); font-size: 0.76rem; font-family: var(--font-firago);">
              <div style="font-size: 0.72rem; font-weight: 700; color: #b45309; margin-bottom: 6px;">
                ${isGe ? 'თქვენ შესთავაზეთ დახმარება მომხმარებელს:' : 'You offered help to:'}
              </div>
              <div style="display: flex; align-items: center; gap: 10px; cursor: pointer;" onclick="openPublicProfile(${cabinetJsArgument(req.requester_id)})">
                <img src="${cabinetImage((typeof currentUser !== 'undefined' && currentUser && (currentUser.id === req.requester_id || currentUser.username === req.requester_id || currentUser.full_name === req.user_name) && currentUser.avatar) ? currentUser.avatar : (req.user_avatar || '/hub_logo.png'))}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid var(--palette-line,#e7e7e4); background: white;" onerror="this.onerror=null; this.src='/hub_logo.png';" />
                <div>
                  <div style="font-weight: 800; font-size: 0.88rem; color: #171717;">${cabinetEscape(req.user_name || (isGe ? 'მომხმარებელი' : 'User'))}</div>
                  <div style="font-size: 0.72rem; color: #da500b; font-weight: 700;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; vertical-align: middle; color: #f59e0b; margin-right: 2px;">hourglass_empty</span> ${isGe ? 'ველოდებით ბენეფიციარის დასტურს' : 'Awaiting confirmation'}</div>
                </div>
              </div>
            </div>
          `;
        }
      } else if (req.status === 'accepted') {
        if (currentUser.role === 'requester') {
          statusHtml = `
            <div class="status-completed-text" style="padding: 10px 12px; border-radius: 12px; background: rgba(34, 197, 94, 0.06); border: 1px solid rgba(34, 197, 94, 0.18); font-size: 0.78rem; line-height: 1.4; margin-bottom: 8px; font-family: var(--font-firago);">
              <div style="font-size: 0.72rem; font-weight: 700; color: #166534; margin-bottom: 6px;">
                ${isGe ? 'დადასტურებული მოხალისე:' : 'Confirmed Volunteer:'}
              </div>
              <div style="display: flex; align-items: center; gap: 10px; cursor: pointer; margin-bottom: 6px;" onclick="openPublicProfile(${cabinetJsArgument(req.volunteer_id)})">
                <img src="${cabinetImage((typeof currentUser !== 'undefined' && currentUser && (currentUser.id === req.volunteer_id || currentUser.username === req.volunteer_id || currentUser.full_name === req.volunteer_name) && currentUser.avatar) ? currentUser.avatar : (req.volunteer_avatar || '/hub_logo.png'))}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid #22c55e; background: white;" onerror="this.onerror=null; this.src='/hub_logo.png';" />
                <div>
                  <div style="font-weight: 800; font-size: 0.88rem; color: #171717;">${cabinetEscape(req.volunteer_name || '')}</div>
                  <div style="font-size: 0.72rem; color: #16a34a; font-weight: 700;"><img src="/assets/fci/phone.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${cabinetEscape(req.volunteer_phone || (isGe ? 'ნომერი მითითებულია' : 'Phone available'))}</div>
                </div>
              </div>
              ${req.comment ? `
                <div style="margin-top: 8px; background: rgba(218,80,11, 0.08); border: 1px solid var(--palette-line,#e7e7e4); border-left: 4px solid var(--palette-line,#e7e7e4); padding: 8px 12px; border-radius: 10px; font-size: 0.82rem; line-height: 1.45; color: #171717; font-family: var(--font-firago);">
                  <div style="font-weight: 700; color: #da500b; font-size: 0.75rem; margin-bottom: 3px; display: flex; align-items: center; gap: 4px;">
                    <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">edit_note</span> ${isGe ? 'შშმ პირის დამატებითი შენიშვნა / კომენტარი:' : 'Requester Note / Special Instructions:'}
                  </div>
                  <div style="color: var(--text, #404040); font-weight: 500;">${cabinetEscape(req.comment)}</div>
                </div>
              ` : ''}
            </div>
            <div class="mobile-mission-action-row">${chatButtonHtml}${completionHtml}</div>
          `;
        } else {
          statusHtml = `
            <div class="status-completed-text" style="padding: 10px 12px; border-radius: 12px; background: rgba(34, 197, 94, 0.06); border: 1px solid rgba(34, 197, 94, 0.18); font-size: 0.78rem; line-height: 1.4; margin-bottom: 8px; font-family: var(--font-firago);">
              <div style="font-size: 0.72rem; font-weight: 700; color: #166534; margin-bottom: 6px;">
                ${isGe ? 'დახმარება დადასტურებულია! ბენეფიციარი:' : 'Assistance confirmed! Requester:'}
              </div>
              <div style="display: flex; align-items: center; gap: 10px; cursor: pointer; margin-bottom: 6px;" onclick="openPublicProfile(${cabinetJsArgument(req.requester_id)})">
                <img src="${cabinetImage((typeof currentUser !== 'undefined' && currentUser && (currentUser.id === req.requester_id || currentUser.username === req.requester_id || currentUser.full_name === req.user_name) && currentUser.avatar) ? currentUser.avatar : (req.user_avatar || '/hub_logo.png'))}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid var(--palette-line,#e7e7e4); background: white;" onerror="this.onerror=null; this.src='/hub_logo.png';" />
                <div>
                  <div style="font-weight: 800; font-size: 0.88rem; color: #171717;">${cabinetEscape(req.user_name || '')}</div>
                  <div style="font-size: 0.72rem; color: #da500b; font-weight: 700;"><img src="/assets/fci/phone.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${cabinetEscape(req.user_phone || (isGe ? 'ნომერი მითითებულია' : 'Phone available'))}</div>
                </div>
              </div>
              ${req.comment ? `
                <div style="margin-top: 8px; background: rgba(218,80,11, 0.08); border: 1px solid var(--palette-line,#e7e7e4); border-left: 4px solid var(--palette-line,#e7e7e4); padding: 8px 12px; border-radius: 10px; font-size: 0.82rem; line-height: 1.45; color: #171717; font-family: var(--font-firago);">
                  <div style="font-weight: 700; color: #da500b; font-size: 0.75rem; margin-bottom: 3px; display: flex; align-items: center; gap: 4px;">
                    <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 15px; vertical-align: middle; margin-right: 3px;">edit_note</span> ${isGe ? 'შშმ პირის დამატებითი შენიშვნა / კომენტარი:' : 'Requester Note / Special Instructions:'}
                  </div>
                  <div style="color: var(--text, #404040); font-weight: 500;">${cabinetEscape(req.comment)}</div>
                </div>
              ` : ''}
            </div>
            <div class="mobile-mission-action-row">${chatButtonHtml}${completionHtml}</div>
          `;
        }
      } else if (req.status === 'completed' && req.completion_reason !== 'no_volunteer') {
        const partnerName = (currentUser.role === 'volunteer') ? (req.user_name || (isGe ? 'უცნობია' : 'Unknown')) : (req.volunteer_name || (isGe ? 'უცნობია' : 'Unknown'));
        const partnerPhone = (currentUser.role === 'volunteer') ? (req.user_phone || '-') : (req.volunteer_phone || '-');
        const partnerRoleLabel = (currentUser.role === 'volunteer')
          ? (isGe ? 'ბენეფიციარი / მომთხოვნი:' : 'Beneficiary:')
          : (isGe ? 'მოხალისე / ასისტენტი:' : 'Volunteer:');

        let ratingBlockHtml = '';
        if (currentUser.role === 'requester') {
          const placeId = Number(req.place_id);
          if (req.rating) {
            const stars = '★'.repeat(req.rating) + '☆'.repeat(5 - req.rating);
            ratingBlockHtml = `
              <button disabled style="width: 100%; margin-top: 6px; padding: 6px 10px; border-radius: 8px; background: rgba(234, 179, 8, 0.12); color: #b45309; font-weight: 700; border: 1px solid rgba(234, 179, 8, 0.3); cursor: not-allowed; font-size: 0.76rem; font-family: var(--font-firago); display: inline-flex; align-items: center; justify-content: space-between; gap: 4px;">
                <span><img src="/assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${isGe ? 'შეფასებულია' : 'Rated'} (${stars})</span>
                <span style="font-size: 0.68rem; opacity: 0.85;"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 13px; vertical-align: middle;">lock</span> ${isGe ? 'სახელი დამალულია' : 'Name hidden'}</span>
              </button>
            `;
          } else {
            ratingBlockHtml = `
              <button onclick="openVolunteerReviewModal(${cabinetJsArgument(req.id)}, ${cabinetJsArgument(req.volunteer_id)})" style="width: 100%; margin-top: 6px; padding: 6px 10px; border-radius: 8px; background: #eab308; color: white; font-weight: 700; border: none; cursor: pointer; font-size: 0.76rem; font-family: var(--font-firago); display: inline-flex; align-items: center; justify-content: center; gap: 4px;">
                <img src="/assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${isGe ? 'მოხალისის შეფასება' : 'Rate Volunteer'}
              </button>
            `;
          }

        }

        if(!req.outing_id&&typeof renderMissionPlaceReviewButton==='function')ratingBlockHtml+=renderMissionPlaceReviewButton(req);
        statusHtml = `
          <div class="status-completed-text" style="padding: 6px 8px; border-radius: 6px; background: rgba(34, 197, 94, 0.06); border: 1px solid rgba(34, 197, 94, 0.15); font-size: 0.74rem; font-family: var(--font-firago);">
            <div style="color: var(--text);">
              ${partnerRoleLabel} <strong>${cabinetEscape(partnerName)}</strong>
              ${(partnerPhone && partnerPhone !== '-') ? `<span style="color: var(--text-light); margin-left: 4px;">(${cabinetEscape(partnerPhone)})</span>` : ''}
            </div>
          </div>
          ${req.outing_readonly?`<button type="button" class="vr-link" onclick="openVolunteerPrivateFeedback(${cabinetJsArgument(req.id)},'','feedback')">${isGe?'პირადი უკუკავშირი':'Private feedback'}</button>`:''}${ratingBlockHtml}<button type="button" class="vr-link" onclick="openVolunteerPrivateFeedback(${cabinetJsArgument(req.id)})">${isGe?'პრობლემის კონფიდენციალურად შეტყობინება':'Report a problem privately'}</button>
        `;
      }
      
      let cardBorderLeft = '3px solid #eab308';
      if (req.status === 'offered') {
        cardBorderLeft = '3px solid var(--primary)';
      } else if (req.status === 'accepted') {
        cardBorderLeft = '3px solid #22c55e';
      } else if (req.status === 'completed') {
        cardBorderLeft = '3px solid #a2a2a2';
      }
 
      let deleteBtnHtml = '';
      if (currentUser.role === 'requester' && !req.outing_readonly && req.status !== 'completed') {
        deleteBtnHtml = `
          <button onclick="deleteRequest(${cabinetJsArgument(req.id)})" style="background: none; border: none; color: #ef4444; cursor: pointer; padding: 2px 6px; font-size: 0.74rem; font-family: var(--font-firago); font-weight: 600; display: inline-flex; align-items: center; gap: 2px; border-radius: 4px;">
            <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 16px; vertical-align: middle; margin-right: 3px;">delete</span> ${isGe ? 'წაშლა' : 'Delete'}
          </button>
        `;
      }

      const outingActions = window.renderOutingMissionActions?.(req) || '';
      if (req.outing_readonly) statusHtml = outingActions;
      else statusHtml += outingActions;
      html += `
        <div class="cabinet-mission-card" style="padding:10px 12px; border: 1px solid var(--border); border-left: ${cardBorderLeft}; border-radius:10px; margin-bottom:8px; background: var(--card-bg); box-shadow: var(--shadow-sm); box-sizing: border-box;">
          <div class="cabinet-mission-heading" style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 4px;">
            <h5 style="margin:0; font-size:0.86rem; font-weight:700; color:var(--heading); font-family:var(--font-firago); line-height: 1.3; flex: 1; word-break: break-word; padding-right: 6px;">${cabinetEscape(req.place_title || (isGe ? 'ობიექტი' : 'Place'))}</h5>
            <div style="display: flex; align-items: center; gap: 4px;">
              ${statusBadge}
              ${deleteBtnHtml}
            </div>
          </div>
          
          ${window.renderOutingMissionTags?.(req) || ''}
          <div class="cabinet-mission-details">
            <div class="cabinet-mission-detail cabinet-mission-assistance">
              <span class="cabinet-mission-assistance-icon">${accessibilityIcon(req.assistance_type, 18)}</span>
              <span class="cabinet-mission-label">${isGe ? 'სპეციალური საჭიროება' : 'Special need'}</span>
              <span class="cabinet-mission-value">${cabinetEscape(typeLabel)}</span>
            </div>
            <div class="cabinet-mission-detail">
              <span class="material-symbols-rounded" aria-hidden="true">place</span>
              <span class="cabinet-mission-label">${isGe ? 'შეხვედრის ადგილი' : 'Meeting point'}</span>
              <span class="cabinet-mission-value">${cabinetEscape(req.meeting_point || '-')}</span>
            </div>
            <div class="cabinet-mission-detail">
              <span class="material-symbols-rounded" aria-hidden="true">calendar_today</span>
              <span class="cabinet-mission-label">${isGe ? 'თარიღი და დრო' : 'Date and time'}</span>
              <span class="cabinet-mission-value">${formatMissionDateTime(req.date_time)}</span>
            </div>
            ${req.hours_calculated ? `
              <div class="cabinet-mission-detail">
                <span class="material-symbols-rounded" aria-hidden="true">schedule</span>
                <span class="cabinet-mission-label">${isGe ? 'ხანგრძლივობა' : 'Duration'}</span>
                <span class="cabinet-mission-value">${Math.round(Number(req.hours_calculated)*60)} ${isGe ? 'წთ' : 'min'}</span>
              </div>
            ` : ''}
          </div>
          
          ${typeof renderRequestNeeds === 'function' ? renderRequestNeeds(req) : ''}
          ${typeof renderRequesterProfileNeeds === 'function' ? renderRequesterProfileNeeds(req) : ''}
          <div class="cabinet-mission-actions" style="padding-top: 8px; margin-top: 8px;">
            ${statusHtml}
          </div>
        </div>
      `;
    });
    listContainer.innerHTML = html;
    window.compactMissionCards?.(listContainer,filteredRequests);
    window.attachFeedMore(listContainer,feed.has_more,()=>renderCabinet(true));
    if (nextCabinetTransition < Infinity && nextCabinetTransition - Date.now() < 2147483000) {
      cabinetTransitionTimer = setTimeout(() => {
        if (listContainer.getClientRects().length && window.cabinetMissionsSubFilter === currentSubFilter) {
          void renderCabinet(false, true);
        }
      }, Math.max(0, nextCabinetTransition - Date.now() + 1000));
    }

    // Fetch ratings for all rendered offer badges
    document.querySelectorAll('[data-volunteer-id]').forEach(async badge => {
      const volId = badge.getAttribute('data-volunteer-id');
      if (!volId) return;
      try {
        const res = await fetch(`/get_reviews.php?volunteer_id=${volId}`);
        const rdata = await res.json();
        if (rdata.success && rdata.review_count > 0) {
          badge.innerHTML = `
            <span onclick="openReviewsListModal('${volId}')" style="cursor:pointer; text-decoration:underline;">
              <img src="/assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${rdata.average_rating} (${rdata.review_count} ${currentLanguage === 'ge' ? 'შეფასება' : 'reviews'})
            </span>
          `;
        } else {
          badge.innerHTML = `<span><img src="/assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: sub; display: inline-block;"> ${currentLanguage === 'ge' ? 'ახალი მოხალისე (შეფასებების გარეშე)' : 'New volunteer (no reviews)'}</span>`;
        }
      } catch (e) {
        console.error("Failed to load rating for volunteer:", volId, e);
      }
    });
  } catch (err) {
    console.error("Cabinet render failed:", err);
    listContainer.innerHTML = `<div style="color:#ef4444; padding:20px; text-align:center;">${currentLanguage === 'ge' ? 'შეცდომა ჩატვირთვისას' : 'Failed to load'}</div>`;
  }
}

const offerConfirmInFlight = new Set();
async function confirmOffer(requestId) {
  if (offerConfirmInFlight.has(requestId)) return;
  offerConfirmInFlight.add(requestId);
    try {
      const res = await fetch('/confirm_offer.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id: requestId })
      });
      const data = await res.json();
      if (data.success) {
        showToast(currentLanguage === 'ge' ? 'მოხალისის დახმარება დადასტურებულია!' : 'Volunteer offer confirmed!', 'success');
        if (typeof fetchVolunteerRequests === 'function') {
          await fetchVolunteerRequests();
        }
        renderCabinet();
        if (isVolunteerMode) {
          renderVolunteerRequests();
        }
      } else {
        showToast(data.error, 'error');
      }
    } catch (err) {
      console.error("Confirm offer failed:", err);
      showToast(currentLanguage === 'ge' ? 'დადასტურება ვერ მოხერხდა' : 'Confirmation failed', 'error');
    } finally { offerConfirmInFlight.delete(requestId); }
}

function declineOffer(requestId) {
  const msg = currentLanguage === 'ge' 
    ? "ნამდვილად გსურთ მოხალისის შეთავაზების უარყოფა?" 
    : "Are you sure you want to decline this volunteer's offer?";
  const btnText = currentLanguage === 'ge' ? 'უარყოფა' : 'Decline';
  
  showCustomConfirm(msg, btnText, async () => {
    try {
      const res = await fetch('/decline_offer.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id: requestId })
      });
      const data = await res.json();
      if (data.success) {
        showToast(currentLanguage === 'ge' ? 'მოხალისის შეთავაზება უარყოფილია.' : 'Volunteer offer declined.', 'success');
        renderCabinet();
        if (isVolunteerMode) {
          await fetchVolunteerRequests();
          renderVolunteerRequests();
        }
      } else {
        showToast(data.error, 'error');
      }
    } catch (err) {
      console.error("Decline offer failed:", err);
      showToast(currentLanguage === 'ge' ? 'უარყოფა ვერ მოხერხდა' : 'Declining failed', 'error');
    }
  });
}

function deleteRequest(requestId) {
  const msg = currentLanguage === 'ge' 
    ? "ნამდვილად გსურთ დახმარების მოთხოვნის გაუქმება (წაშლა)?" 
    : "Are you sure you want to cancel (delete) this request?";
  const btnText = currentLanguage === 'ge' ? 'წაშლა' : 'Delete';
  
  showCustomConfirm(msg, btnText, async () => {
    try {
      const res = await fetch('/delete_request.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id: requestId })
      });
      const data = await res.json();
      if (data.success) {
        showToast(currentLanguage === 'ge' ? 'მოთხოვნა წარმატებით გაუქმდა!' : 'Request successfully cancelled!', 'success');
        renderCabinet();
        
        // Also refresh volunteer requests on maps
        if (typeof fetchVolunteerRequests === 'function') {
          await fetchVolunteerRequests();
        }
        if (typeof renderPlaces === 'function') {
          renderPlaces();
        } else if (typeof renderVolunteerRequests === 'function') {
          renderVolunteerRequests();
        }
      } else {
        showToast(data.error, 'error');
      }
    } catch (err) {
      console.error("Delete request failed:", err);
      showToast(currentLanguage === 'ge' ? 'წაშლა ვერ მოხერხდა' : 'Deletion failed', 'error');
    }
  });
}

function showRouteOnMap(destLat, destLng, startLat, startLng) {
  closeCabinetModal();
  
  if (!isVolunteerMode) {
    toggleVolunteerMode(true);
  }
  
  const targetMap = (typeof window.map !== 'undefined' && window.map) ? window.map : map;
  if (destLat && destLng && targetMap) {
    targetMap.flyTo({ center: [destLng, destLat], zoom: 15, essential: true });
  }
  
  if (startLat && startLng) {
    drawRouteLine([startLat, startLng], [destLat, destLng]);
  }
}
