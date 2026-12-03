(function () {
  'use strict';
// Cache only the rows in each loaded page or map viewport.
window.incrementalFeedCache = new Map();
window.loadIncrementalFeed = async function(endpoint, params, scope) {
  const identity = typeof currentUser !== 'undefined' && currentUser ? String(currentUser.id) : '';
  const key = endpoint + ':' + scope + ':' + identity;
  let state = window.incrementalFeedCache.get(key);
  if (!state) { state = {rows:new Map(),token:''}; window.incrementalFeedCache.set(key,state); }
  const query = new URLSearchParams(params); if(state.token) query.set('since',state.token);
  const response = await fetch(endpoint+'?'+query, {credentials:'same-origin',cache:'no-store'});
  const data = await response.json(); if(!response.ok||!data.success) throw new Error(data.error||'Could not load data');
  const changed = data.reset || data.items.length>0 || data.removed.length>0 || JSON.stringify(state.order)!==JSON.stringify(data.order);
  if(data.reset) state.rows.clear(); for(const id of data.removed)state.rows.delete(String(id));
  for(const row of data.items)state.rows.set(String(row.id),row);
  state.token=data.token;state.order=data.order;data.rows=data.order.map(id=>state.rows.get(String(id))).filter(Boolean);data.changed=changed;
  if(window.incrementalFeedCache.size>24)window.incrementalFeedCache.delete(window.incrementalFeedCache.keys().next().value);
  return data;
};
window.attachFeedMore = function(container, more, callback) {
  if(!container)return;
  container._feedObserver?.disconnect();container.querySelector(':scope > .feed-more')?.remove();if(!more)return;
  const button=document.createElement('button');button.type='button';button.className='feed-more';
  button.textContent=typeof currentLanguage!=='undefined'&&currentLanguage==='en'?'Load more':'მეტის ჩატვირთვა';
  button.style.cssText='display:block;flex-shrink:0;width:100%;min-height:44px;margin:12px 0;padding:10px;border:1px solid var(--border,#e7e7e7);border-radius:12px;background:var(--card-bg,#fff);color:var(--text,#404040);font:400 13px var(--font-firago,sans-serif);cursor:pointer';
  button.onclick=async()=>{if(button.disabled)return;button.disabled=true;try{await callback();}catch(e){console.warn(e);}finally{if(button.isConnected)button.disabled=false;}};container.appendChild(button);
  if('IntersectionObserver' in window){container._feedObserver=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)&&!document.hidden)button.click();},{rootMargin:'100px'});container._feedObserver.observe(button);}
};

  const cfg = window.projectsConfig || {};
  const en = cfg.lang === 'en';
  const tr = (ka, english) => en ? english : ka;
  const $ = (selector, root = document) => root.querySelector(selector);
  const grid = $('#cp-grid');
  const projectCards = new Map();
  const overlay = $('#cp-overlay');
  const dialogBody = $('#cp-dialog-body');
  let projects = [];
  let pageLimit=30, feedGeneration=0, renderedGeneration=-1, listBusy=false, listMore=false, searchTimer;
  const detailTokens=new Map();
  let myIds = [];
  let unreadByProject = {};
  let unreadChatByProject = {};
  let userId = '';
  let tab = 'all';
  let activeId = '';
  let activeSection = 'overview';
  let chatReturnSection = 'overview';
  let activeSnapshot = '';
  let refreshing = false;
  let previousFocus = null;
  let toastTimer;
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const icon = (name, extra = '') => `<span class="material-symbols-rounded" ${extra} aria-hidden="true">${name}</span>`;
  const toast = message => { const el = $('#cp-toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3600); };
  const failure = message => { $('#cp-feedback').textContent = message; toast(message); };
  async function api(body) {
    const request = () => {
      if (!body) return fetch('/projects_api.php', { credentials: 'same-origin' });
      if (body.photo instanceof File) {
        const form = new FormData();
        Object.entries(body).forEach(([key, value]) => form.append(key, value&&typeof value==='object'&&!(value instanceof File)?JSON.stringify(value):value));
        form.append('csrf', cfg.csrf);
        return fetch('/projects_api.php', { method: 'POST', credentials: 'same-origin', body: form });
      }
      return fetch('/projects_api.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ ...body, csrf: cfg.csrf }) });
    };
    let response = await request();
    let data = await response.json();
    if (body && response.status === 403 && data.code === 'csrf_expired' && data.csrf) {
      cfg.csrf = data.csrf;
      response = await request();
      data = await response.json();
    }
    if (!response.ok || !data.success) throw new Error(data.error || tr('მოქმედება ვერ შესრულდა.', 'The action could not be completed.'));
    return data;
  }
  const embedded = new URLSearchParams(location.search).get('embed') === '1';
  if (embedded) {
    document.addEventListener('focusin', event => {
      if (parent.innerWidth > 768 || !event.target.closest('#cp-finish-form, #cp-update-form')) return;
      parent.postMessage('community-projects-form-focus', location.origin);
      const field = event.target;
      setTimeout(() => {
        if (document.activeElement !== field) return;
        const dialog = $('.cp-detail-dialog');
        if (!dialog) return;
        const fieldBox = field.getBoundingClientRect();
        const dialogBox = dialog.getBoundingClientRect();
        dialog.scrollTop += fieldBox.top - dialogBox.top - Math.max(20, (dialogBox.height - fieldBox.height) / 2);
      }, 350);
    });
    document.addEventListener('focusout', event => {
      if (!event.target.closest('#cp-finish-form, #cp-update-form')) return;
      setTimeout(() => {
        if (!document.activeElement?.closest('#cp-finish-form, #cp-update-form')) parent.postMessage('community-projects-form-blur', location.origin);
      }, 0);
    });
  }
  const projectUrl = id => {
    const params = new URLSearchParams();
    if (en) params.set('lang', 'en');
    if (embedded) params.set('embed', '1');
    params.set('project', id);
    return '/projects.php?' + params;
  };
  const publicProjectUrl = project => {
    const slug = String(project.title || 'project').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'project';
    return (en ? '/en/projects/' : '/projects/') + encodeURIComponent(slug) + '-' + project.id;
  };
  function renderCards() {
    const term = $('#cp-search').value.trim().toLocaleLowerCase();
    const visible = projects.filter(p => (tab === 'mine' ? (p.is_owner || myIds.includes(p.id)) : tab === 'completed' ? p.status === 'completed' : ['open','active'].includes(p.status)) && (!term || [p.title, p.summary, p.city, p.venue].join(' ').toLocaleLowerCase().includes(term)));
    if (!visible.length) {
      grid.innerHTML = `<div class="cp-empty">${icon(tab === 'mine' ? 'folder_open' : 'diversity_3')}<strong>${tr(tab === 'mine' ? 'შენი პროექტები ჯერ არ არის' : 'ამჯერად პროექტები ვერ მოიძებნა', tab === 'mine' ? 'No projects yet' : 'No projects found')}</strong><span>${tr('შეგიძლია პირველმა დაიწყო ახალი იდეა.', 'You can be the first to start an idea.')}</span></div>`;
      return;
    }
    const rendered = visible.map(p => {
      const openLink = `href="${esc(publicProjectUrl(p))}" data-open="${esc(p.id)}"`;
      const html = `<article class="cp-card">${p.photo_path ? `<a class="cp-card-photo" ${openLink} aria-label="${esc(p.title)}"><img src="${esc(p.photo_path)}" alt="" loading="lazy"></a>` : ''}<div class="cp-card-meta"><span class="cp-status ${p.status === 'completed' ? 'done' : ''}">${p.status === 'completed' ? tr('დასრულებული', 'Completed') : tr('გუნდი იკრიბება', 'Team forming')}</span><span class="cp-card-city">${icon('location_on')} ${esc(p.city)}</span></div><h3><a class="cp-card-title-link" ${openLink}>${esc(p.title)}${unreadByProject[p.id] ? `<span class="cp-unread-count" aria-label="${tr('ახალი შეტყობინებები', 'New notifications')}">${unreadByProject[p.id]}</span>` : ''}</a></h3><p>${esc(p.summary)}</p><div class="cp-card-roles">${(p.roles || []).slice(0, 3).map(role => `<span>${esc(role)}</span>`).join('')}</div><div class="cp-card-foot"><span class="cp-card-author">${esc(p.owner_name)} ${tr('და', 'and')} ${(Number(p.member_count) || 0)+1} ${tr('წევრი', (Number(p.member_count) || 0)+1 === 1 ? 'member' : 'members')}</span><a href="${esc(publicProjectUrl(p))}" data-open="${esc(p.id)}">${tr('გაიგე მეტი', 'Explore')}</a></div></article>`;
      const previous = projectCards.get(p.id);
      if (previous && previous.html === html) return previous.element;
      const template = document.createElement('template');
      template.innerHTML = html;
      const element = template.content.firstElementChild;
      projectCards.set(p.id, { html, element });
      return element;
    });
    const children = Array.from(grid.children);
    if (children.length !== rendered.length || rendered.some((element, index) => children[index] !== element)) {
      grid.replaceChildren(...rendered);
    }
    window.ProjectWorkspace.decorateCards(visible,grid);
  }
  async function load(more = false) {
    if(more&&listBusy)return;
    if(more)pageLimit+=30;
    const generation=feedGeneration;
    const term=$('#cp-search').value.trim();
    listBusy=true;
    if (!more && renderedGeneration !== generation) {
      grid.innerHTML = imvLoadingSkeleton('projects', tr('პროექტები იტვირთება…', 'Loading projects…'));
    }
    try {
      const data=await window.loadIncrementalFeed('/projects_api.php',{paged:1,tab,q:term,limit:pageLimit},'projects:'+tab+':'+term);
      if(generation!==feedGeneration)return;
      projects=data.rows;myIds=data.my_ids||[];userId=data.user_id||'';if(data.csrf)cfg.csrf=data.csrf;listMore=data.has_more;
      $('#cp-feedback').textContent='';
      if(data.changed||more||!grid.children.length||renderedGeneration!==generation){renderCards();renderedGeneration=generation;}
      window.attachFeedMore(grid,listMore,()=>load(true));
    } catch (error) {
      if (generation !== feedGeneration) return;
      if (grid.querySelector('.imv-skeleton')) {
        grid.replaceChildren();
        failure(error.message);
      } else if (!projects.length) {
        failure(error.message);
      }
    }
    finally{if(generation===feedGeneration)listBusy=false;}
  }
  function open(html, wide = false, page = false) {
    const inline = wide || page;
    document.body.classList.toggle('cp-project-create-page',page);
    const wasHidden = overlay.hidden;
    document.body.classList.toggle('cp-project-detail-page',inline);
    const dialog=$('.cp-dialog');dialog.setAttribute('role',inline?'region':'dialog');
    if(inline){dialog.removeAttribute('aria-modal');$('#cp-close').setAttribute('aria-label',tr('უკან პროექტებზე','Back to projects'));$('#cp-close').textContent=tr('პროექტები','Projects');}else{dialog.setAttribute('aria-modal','true');$('#cp-close').setAttribute('aria-label',tr('დახურვა','Close'));$('#cp-close').innerHTML=icon('close');}
    if (wasHidden) previousFocus = document.activeElement;
    dialogBody.innerHTML = html;
    $('.cp-dialog').classList.toggle('cp-detail-dialog', wide);
    overlay.classList.toggle('cp-detail-overlay', wide);
    overlay.hidden = false;
    document.body.style.overflow = inline ? '' : 'hidden';
    if (wasHidden) $('#cp-close').focus();
  }
  function close() {
    delete document.body.dataset.cpEditing;delete dialogBody.dataset.cpDraft;
    document.body.classList.remove('cp-project-detail-page','cp-project-create-page');
    $('.cp-dialog').setAttribute('role','dialog');$('.cp-dialog').setAttribute('aria-modal','true');
    if (embedded && activeId) parent.postMessage({ type: 'community-projects-navigation', id: null }, location.origin);
    overlay.classList.remove('cp-chat-screen');
    overlay.hidden = true;
    dialogBody.innerHTML = '';
    activeId = '';
    activeSnapshot = '';
    document.body.style.overflow = '';
    if (previousFocus && previousFocus.isConnected) previousFocus.focus();
  }
  function requireAccount(page = false) {
    if (cfg.loggedIn) return false;
    open(`<div class="cp-dialog-kicker">${tr('ერთად შევქმნათ', 'CREATE TOGETHER')}</div><h2 id="cp-dialog-title">${tr('შედით ანგარიშში', 'Sign in to continue')}</h2><p>${tr('პროექტის შექმნისა და გუნდში გაწევრიანებისთვის გამოიყენეთ თქვენი Inclusive Map ანგარიში.', 'Use your Inclusive Map account to create projects and join teams.')}</p><a class="cp-button cp-button-dark" ${embedded ? 'target="_top"' : ''} href="${en ? '/en?view=auth' : '/?view=auth'}">${tr('შესვლა / რეგისტრაცია', 'Sign in / Register')} </a>`,false,page);
    return true;
  }
  function createForm(project = null) {
    if(!project?.id)project=null;
    if (requireAccount(true)) return;
    open(`<div class="cp-dialog-kicker">${tr('ახალი იდეა', 'NEW IDEA')}</div><h2 id="cp-dialog-title">${tr('რას შევქმნით ერთად?', 'What shall we create together?')}</h2><p>${tr('მოკლედ აღწერე იდეა და მიუთითე, ვინ დაგჭირდება გუნდში.', 'Describe your idea and the people you need on your team.')}</p><form class="cp-form" id="cp-create-form"><label>${tr('პროექტის სათაური', 'Project title')}<input name="title" minlength="5" maxlength="140" required placeholder="${tr('მაგ. ხელმისაწვდომი კინოჩვენება', 'e.g. An accessible film night')}"></label><label>${tr('რა გვინდა გავაკეთოთ?', 'What do you want to do?')}<textarea name="summary" minlength="20" maxlength="2000" required placeholder="${tr('მიზანი, ვის დაეხმარება და როგორი შედეგი გინდა მიიღოთ…', 'Describe the goal, who benefits and the outcome you want…')}"></textarea></label><div class="cp-form-row"><label>${tr('ქალაქი', 'City')}<input name="city" maxlength="100" required placeholder="${tr('მაგ. თბილისი', 'e.g. Tbilisi')}"></label><label>${tr('სივრცე ან ადგილი (არასავალდებულო)', 'Venue (optional)')}<input name="venue" maxlength="180" placeholder="${tr('კონკრეტული ადგილი', 'Specific place')}"></label></div><div class="cp-form-row"><label>${tr('სავარაუდო თარიღი (არასავალდებულო)', 'Planned date (optional)')}<input name="starts_on" type="date"></label><label>${tr('ვინ გჭირდება გუნდში?', 'Who do you need?')}<input name="roles" maxlength="500" required placeholder="${tr('ორგანიზატორი, თარჯიმანი, ფოტოგრაფი', 'Organiser, interpreter, photographer')}"><small>${tr('გამოყავი როლები მძიმით; მაქსიმუმ 8', 'Separate roles with commas; up to 8')}</small></label></div><div class="cp-map-pick"><span>${icon('location_on')} ${tr('ადგილის მონიშვნა რუკაზე', 'Pin a place on the map')}</span><button type="button" id="cp-pick-map">${tr('მონიშვნა', 'Choose place')}</button></div><div id="cp-picker" hidden></div><small>${tr('ადგილის მონიშვნა არასავალდებულოა. გამოქვეყნებული პროექტი ამ წერტილში გამოჩნდება რუკაზე.', 'Location is optional. Published projects with a pin will appear on the map.')}</small><input type="hidden" name="lat"><input type="hidden" name="lng"><button type="submit" class="cp-button cp-button-dark">${tr('გადახედე პროექტს', 'Review project')} </button></form>`,false,true);
    const create = $('#cp-create-form');
    const originalRoles = $('[name="roles"]', create).closest('label');
    originalRoles.outerHTML = `<div class="cp-role-field"><span>${tr('ვინ გჭირდება გუნდში?', 'Who do you need?')}</span><div id="cp-role-list"><div class="cp-role-row"><input name="roles[]" maxlength="100" required placeholder="${tr('მაგ. ორგანიზატორი', 'e.g. Organiser')}"><button type="button" class="cp-role-remove" hidden aria-label="${tr('როლის წაშლა', 'Remove role')}">${icon('close')}</button></div></div><button type="button" class="cp-add-role" id="cp-add-role">${icon('add')} ${tr('დაამატე როლი', 'Add a role')}</button></div>`;
    const roleList = $('#cp-role-list', create);
    const addRole = $('#cp-add-role', create);
    addRole.addEventListener('click', () => {
      if (roleList.children.length >= 8) return;
      const row = document.createElement('div');
      row.className = 'cp-role-row';
      row.innerHTML = `<input name="roles[]" maxlength="100" required placeholder="${tr('კიდევ ერთი როლი', 'Another role')}"><button type="button" class="cp-role-remove" aria-label="${tr('როლის წაშლა', 'Remove role')}">${icon('close')}</button>`;
      roleList.appendChild(row);
      addRole.disabled = roleList.children.length >= 8;
      $('input', row).focus();
    });
    roleList.addEventListener('click', event => {
      if (!event.target.closest('.cp-role-remove')) return;
      event.target.closest('.cp-role-row').remove();
      addRole.disabled = false;
    });
    const photoField = document.createElement('div');
    photoField.className = 'cp-photo-field';
    photoField.innerHTML = `<span>${tr('პროექტის ფოტო (არასავალდებულო)', 'Project photo (optional)')}</span><div class="cp-photo-dropzone" id="cp-photo-dropzone" role="button" tabindex="0" aria-label="${tr('აირჩიეთ ან ჩააგდეთ პროექტის ფოტო', 'Choose or drop a project photo')}"><input id="cp-photo-input" type="file" accept="image/jpeg,image/png,image/webp" hidden><img id="cp-photo-preview" class="cp-photo-preview" alt="" hidden><div class="cp-photo-prompt">${icon('add_photo_alternate')}<strong>${tr('აირჩიე ან ჩააგდე ფოტო', 'Choose or drop a photo')}</strong><small>JPG, PNG, WebP · ${tr('მაქსიმუმ 5 MB', 'up to 5 MB')}</small></div><button type="button" id="cp-photo-remove" hidden aria-label="${tr('ფოტოს წაშლა', 'Remove photo')}">${icon('close')}</button></div></div>`;
    $('[name="summary"]', create).closest('label').after(photoField);
    const dropzone = $('#cp-photo-dropzone', create);
    const photoInput = $('#cp-photo-input', create);
    const preview = $('#cp-photo-preview', create);
    const removePhoto = $('#cp-photo-remove', create);
    let selectedPhoto = null;
    let photoPreviewUrl = '';
    const selectPhoto = file => {
      if (!file) return;
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
        toast(tr('აირჩიე JPG, PNG ან WebP ფოტო, მაქსიმუმ 5 MB.', 'Choose a JPG, PNG or WebP photo up to 5 MB.'));
        return;
      }
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
      selectedPhoto = file;
      photoPreviewUrl = URL.createObjectURL(file);
      preview.src = photoPreviewUrl;
      preview.hidden = false;
      removePhoto.hidden = false;
      dropzone.classList.add('has-photo');
    };
    dropzone.addEventListener('click', event => { if (!event.target.closest('#cp-photo-remove')) photoInput.click(); });
    dropzone.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); photoInput.click(); } });
    photoInput.addEventListener('change', () => selectPhoto(photoInput.files[0]));
    dropzone.addEventListener('dragover', event => { event.preventDefault(); dropzone.classList.add('drag-over'); });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
    dropzone.addEventListener('drop', event => { event.preventDefault(); dropzone.classList.remove('drag-over'); selectPhoto(event.dataTransfer.files[0]); });
    removePhoto.addEventListener('click', event => { event.stopPropagation(); selectedPhoto = null; photoInput.value = ''; preview.hidden = true; preview.removeAttribute('src'); removePhoto.hidden = true; dropzone.classList.remove('has-photo'); if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl); photoPreviewUrl = ''; });
    $('#cp-pick-map').addEventListener('click', async () => {
      const picker = $('#cp-picker');
      picker.hidden = false;
      $('#cp-pick-map').disabled = true;
      try {
        if (!window.mapboxgl) {
          await new Promise((resolve, reject) => {
            const style = document.createElement('link'); style.rel = 'stylesheet'; style.href = 'https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.css'; document.head.appendChild(style);
            const script = document.createElement('script'); script.src = 'https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.js'; script.onload = resolve; script.onerror = reject; document.head.appendChild(script);
          });
        }
        window.mapboxgl.accessToken = 'pk.eyJ1IjoiaW5jbHVzaXZlaHViIiwiYSI6ImNtcm8xZXdsZDNlajkzMHNlaTE5eGVkc28ifQ.CEx4DWcpAsggvvRoIQj4xA';
        const pickerMap = new window.mapboxgl.Map({ container: picker, style: 'mapbox://styles/mapbox/streets-v12', center: [44.781220, 41.712110], zoom: 11, attributionControl: false });
        let marker;
        pickerMap.on('click', event => {
          if (marker) marker.remove();
          marker = new window.mapboxgl.Marker({ color: '#e6550c' }).setLngLat(event.lngLat).addTo(pickerMap);
          $('[name="lat"]', $('#cp-create-form')).value = event.lngLat.lat.toFixed(7);
          $('[name="lng"]', $('#cp-create-form')).value = event.lngLat.lng.toFixed(7);
          $('#cp-pick-map').textContent = tr('ადგილი მონიშნულია ✓', 'Place selected ✓');
        });
        setTimeout(() => pickerMap.resize(), 80);
      } catch (_) { picker.hidden = true; $('#cp-pick-map').disabled = false; toast(tr('რუკა ვერ ჩაიტვირთა. პროექტის შექმნა მის გარეშეც შეგიძლიათ.', 'Map could not load. You can still create the project.')); }
    });
    const serializeWorkspace=window.ProjectWorkspace.setupForm(create,project);
    $('#cp-create-form').addEventListener('submit', async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const payload = Object.fromEntries(new FormData(form));
      delete payload['roles[]'];
      payload.roles = [...form.querySelectorAll('[name="roles[]"]')].map(input => input.value.trim()).filter(Boolean).slice(0, 8);
      payload.workspace=serializeWorkspace();
      if(new Set(payload.roles).size!==payload.roles.length){toast(tr('როლების სახელები განსხვავებული უნდა იყოს.','Use a different name for each role.'));return;}
      if (selectedPhoto) payload.photo = selectedPhoto;
      if (!payload.roles.length) { toast(tr('მიუთითე მინიმუმ ერთი როლი.', 'Add at least one role.')); return; }
      form.hidden = true;
      const review = document.createElement('div');
      review.className = 'cp-create-review';
      review.innerHTML = `<div class="cp-dialog-kicker">02 / ${tr('გადახედე', 'REVIEW')}</div><h2 id="cp-dialog-title">${tr('მზადაა გამოსაქვეყნებლად?', 'Ready to publish?')}</h2><p>${tr('გადაამოწმე დეტალები. გამოქვეყნების შემდეგ პროექტი ყველასთვის გამოჩნდება.', 'Check the details. Once published, everyone can see the project.')}</p><div class="cp-review-card">${photoPreviewUrl ? `<img class="cp-review-photo" src="${esc(photoPreviewUrl)}" alt="">` : ''}<span class="cp-status">${tr('ახალი იდეა', 'New idea')}</span><h3>${esc(payload.title)}</h3><p>${esc(payload.summary).replace(/\n/g, '<br>')}</p><small>${icon('location_on')} ${esc(payload.city)}${payload.venue ? ' · ' + esc(payload.venue) : ''}</small><div class="cp-role-list">${payload.roles.map(role => `<span>${esc(role)}</span>`).join('')}</div></div><div class="cp-review-actions"><button type="button" class="cp-button cp-button-light" id="cp-review-back"> ${tr('შესწორება', 'Edit')}</button><button type="button" class="cp-button cp-button-dark" id="cp-review-publish">${tr('გამოაქვეყნე პროექტი', 'Publish project')} </button></div>`;
      window.ProjectWorkspace.review(review,payload,project);
      form.after(review);
      const intro = [...dialogBody.children].filter(item => item !== form && item !== review);
      const introTitle = $('#cp-dialog-title', dialogBody);
      introTitle.removeAttribute('id');
      intro.forEach(item => { item.hidden = true; });
      $('#cp-review-back').addEventListener('click', () => { review.remove(); intro.forEach(item => { item.hidden = false; }); introTitle.id = 'cp-dialog-title'; form.hidden = false; form.querySelector('[name="title"]').focus(); });
      $('#cp-review-publish').addEventListener('click', async event => {
        const button = event.currentTarget;
        button.disabled = true;
        try {
          const data = await api({ action: project?'edit':'create', ...(project?{id:project.id}:{}), ...payload });
          await load();
          await detail(data.id);
          if (embedded) parent.postMessage('community-projects-refresh', location.origin);
          if(!project)toast(tr('პროექტი გამოქვეყნდა!', 'Your project is live!'));
        } catch (error) { toast(error.message); button.disabled = false; }
      });
    });
  }
  function memberRow(member, pending) {
    return `<div class="cp-member">${pending ? '' : `<img class="cp-member-avatar" src="${esc(member.avatar || '/images/default-avatar.svg')}" alt="" loading="lazy">`}<span class="cp-member-info"><strong>${esc(member.display_name)}</strong><small>${esc(member.role_label)}</small></span>${pending ? `<span class="cp-member-actions"><button type="button" data-decide="approve" data-user="${esc(member.user_id)}">${tr('მიღება', 'Accept')}</button><button type="button" data-decide="decline" data-user="${esc(member.user_id)}">${tr('უარი', 'Decline')}</button></span>` : ''}</div>`;
  }
  function membersPanel(project) {
    const members = [{ display_name: project.owner_name, role_label: tr('პროექტის ავტორი', 'Project owner'), avatar: project.owner_avatar }, ...(project.members || [])];
    const remaining = members.slice(5);
    return `<div class="cp-detail-panel cp-members-panel"><h3>${tr('პროექტის წევრები', 'Project members')} (${members.length})</h3>${members.slice(0, 5).map(member => memberRow(member, false)).join('')}${remaining.length ? `<details class="cp-members-more"><summary><span class="cp-members-show">${tr('ყველა წევრის ნახვა', 'Show all members')} (+${remaining.length})</span><span class="cp-members-hide">${tr('ჩამონათვალის შეკეცვა', 'Show fewer members')}</span>${icon('expand_more')}</summary><div class="cp-members-rest">${remaining.map(member => memberRow(member, false)).join('')}</div></details>` : ''}</div>`;
  }
  async function detail(id, section = 'overview', listReady) {
    const opening = activeId !== id || overlay.hidden;
    let placeholder;
    if (opening) {
      const label = tr('პროექტი იტვირთება…', 'Loading project…');
      open('<h2 id="cp-dialog-title" class="imv-skeleton-status">' + label + '</h2>' +
        imvLoadingSkeleton('project', label), true);
      placeholder = dialogBody.querySelector('.imv-skeleton');
    }
    try {
      const [data] = await Promise.all([api(null, id), listReady]);
      if (opening && !placeholder.isConnected) return;
      const p = data.project;
      if (activeId !== id) chatReturnSection = 'overview';
      activeId = id;
      renderDetail(p, section);
      if (embedded) parent.postMessage({ type: 'community-projects-navigation', id: p.id, title: p.title }, location.origin);
      else history.replaceState(null, '', projectUrl(id));
    } catch (error) {
      if (opening && !placeholder.isConnected) return;
      if (opening) close();
      failure(error.message);
    }
  }
  function updateChatTabBadge() {
    const button = dialogBody.querySelector('[data-detail-tab="chat"]');
    if (!button) return;
    const count = activeSection === 'chat' ? 0 : (unreadChatByProject[activeId] || 0);
    button.classList.toggle('has-unread', count > 0);
    let badge = button.querySelector('.cp-chat-unread');
    if (count > 0) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'cp-chat-unread';
        button.appendChild(badge);
      }
      badge.textContent = count > 9 ? '9+' : String(count);
      badge.setAttribute('aria-label', tr('ახალი შეტყობინებები', 'New messages') + ': ' + count);
    } else if (badge) badge.remove();
  }
  function openParentChat(p) {
    parent.postMessage({ type: 'community-projects-chat-open', id: p.id, title: p.title, csrf: cfg.csrf, userId }, location.origin);
  }
  function renderDetail(p, section) {
    const id = p.id;
    const owner = p.my_status === 'owner';
    const approved = p.my_status === 'approved';
    const canChat = owner || approved;
    if (section === 'chat' && !canChat) section = 'overview';

    activeSection = section;
    activeSnapshot = JSON.stringify(p);
    let actions = '';
    if (['open','active'].includes(p.status) && !owner) {
      if (p.my_status === 'pending') actions = `<div class="cp-inline-note">${icon('hourglass_top')}${tr('შენი განაცხადი გაგზავნილია. ავტორის პასუხს დაელოდე.', 'Your request was sent. Wait for the project owner.')}</div>`;
      else if (approved) actions = `<div class="cp-inline-note">${icon('verified')}${tr('შენ ამ გუნდის წევრი ხარ.', 'You are a member of this team.')}</div>`;
      else actions = `<form class="cp-form cp-join-form" id="cp-join-form"><label>${tr('რომელი როლით შეუერთდები?', 'Which role would you like?')}<select name="role" required>${(p.roles || []).map(role => `<option value="${esc(role)}">${esc(role)}</option>`).join('')}</select></label><button type="submit" class="cp-button cp-button-dark">${tr('გუნდში გაწევრიანება', 'Request to join')} </button></form>`;
    }
    const overview = `<div class="cp-detail-layout"><div class="cp-detail-main"><div class="cp-detail-panel cp-project-story"><h3>${tr('რას ვქმნით ერთად', 'What we are creating')}</h3><p>${esc(p.summary).replace(/\n/g, '<br>')}</p></div>${p.result_text ? `<div class="cp-detail-panel cp-result-panel"><div class="cp-panel-label">${tr('შედეგი', 'THE RESULT')}</div><h3>${tr('რას მივაღწიეთ', 'What we achieved')}</h3><p>${esc(p.result_text).replace(/\n/g, '<br>')}</p></div>` : ''}${membersPanel(p)}${owner && ['open','active'].includes(p.status) && (p.pending || []).length ? `<div class="cp-detail-panel"><div class="cp-panel-label">${tr('განაცხადები', 'REQUESTS')}</div><h3>${tr('გუნდში გაწევრიანება', 'Join requests')}</h3>${p.pending.map(member => memberRow(member, true)).join('')}</div>` : ''}</div><aside class="cp-detail-side"><div class="cp-detail-panel"><h3>${tr('გვესაჭიროება', 'Needed')}</h3><div class="cp-role-list">${(p.roles || []).map(role => `<span>${esc(role)}</span>`).join('')}</div>${actions.includes('id="cp-join-form"') ? '' : actions}</div>${owner && ['open','active'].includes(p.status) ? `<div class="cp-detail-panel cp-finish-panel"><h3>${tr('დაასრულე პროექტი', 'Complete the project')}</h3><p>${tr('აღწერე მიღწეული შედეგი. ის ყველასთვის გამოჩნდება.', 'Describe the outcome. Everyone will be able to see it.')}</p><form class="cp-form" id="cp-finish-form"><textarea name="result" minlength="20" maxlength="2500" required placeholder="${tr('რა გააკეთეთ და რა შეიცვალა?', 'What did you do and what changed?')}"></textarea><button class="cp-button cp-button-light" type="submit">${tr('გამოაქვეყნე შედეგი', 'Publish result')}</button></form></div>` : ''}</aside></div>`;
    const updates = `<div class="cp-updates-layout"><div class="cp-updates-feed">${(p.updates || []).length ? p.updates.map((item, index) => `<article class="cp-update-card"><div class="cp-update-index">${String((p.updates || []).length - index).padStart(2, '0')}</div><div><div class="cp-update-meta">${esc(item.author_name)} · ${esc(item.created_at)}</div><h3>${esc(item.title)}</h3><p>${esc(item.body).replace(/\n/g, '<br>')}</p></div></article>`).join('') : `<div class="cp-feed-empty">${icon('campaign')}<h3>${tr('სიახლეები ჯერ არ გამოქვეყნებულა', 'No updates yet')}</h3><p>${tr('აქ გამოჩნდება, როგორ ვითარდება პროექტი.', 'Progress updates will appear here.')}</p></div>`}</div>${owner ? `<aside class="cp-update-compose"><div class="cp-panel-label">${tr('ახალი ჩანაწერი', 'NEW UPDATE')}</div><h3>${tr('რა შეიცვალა პროექტში?', 'What is new?')}</h3><p>${tr('მოუყევი ყველას, რაზე მუშაობს გუნდი.', 'Tell everyone what the team is working on.')}</p><form class="cp-form" id="cp-update-form"><label>${tr('სათაური', 'Title')}<input name="title" minlength="4" maxlength="140" required placeholder="${tr('მაგ. პირველი შეხვედრა შედგა', 'e.g. Our first meeting')}"></label><label>${tr('სიახლე', 'Update')}<textarea name="body" minlength="10" maxlength="2500" required placeholder="${tr('რა გააკეთეთ და რა არის შემდეგი ნაბიჯი?', 'What happened and what comes next?')}"></textarea></label><button type="submit" class="cp-button cp-button-dark">${tr('გამოაქვეყნე სიახლე', 'Publish update')} ${icon('north_east')}</button></form></aside>` : ''}</div>`;
    const chat = canChat ? `<section class="cp-messenger"><div class="cp-messenger-head"><span class="cp-messenger-symbol">${icon('forum')}</span><div><h3>${tr('გუნდის ჩატი', 'Team chat')}</h3><p>${tr('საუბარი მხოლოდ გუნდის წევრებისთვისაა', 'Only team members can see this conversation')}</p></div><span class="cp-messenger-count">${(p.members || []).length + 1} ${tr('წევრი', 'members')}</span></div><div class="cp-messenger-messages" id="cp-chat">${(p.messages || []).length ? p.messages.map(msg => `<div class="cp-message ${String(msg.user_id) === String(userId) ? 'own' : ''}"><span class="cp-message-avatar">${esc((msg.display_name || '?').charAt(0))}</span><div class="cp-message-stack"><span class="cp-message-author">${esc(msg.display_name)} <small>${esc(msg.created_at)}</small></span><div class="cp-message-bubble">${esc(msg.body).replace(/\n/g, '<br>')}</div></div></div>`).join('') : `<div class="cp-chat-empty">${icon('waving_hand')}<strong>${tr('საუბარი აქ იწყება', 'Start the conversation')}</strong><span>${tr('მისწერე გუნდს პირველი შეტყობინება.', 'Send the first message to your team.')}</span></div>`}</div><form id="cp-message-form" class="cp-messenger-compose"><label class="cp-sr-only" for="cp-message-body">${tr('შეტყობინება', 'Message')}</label><textarea id="cp-message-body" name="body" rows="1" maxlength="2000" required placeholder="${tr('მიწერე გუნდს…', 'Message your team…')}"></textarea><button type="submit" aria-label="${tr('გაგზავნა', 'Send')}">${icon('send')}</button></form></section>` : '';
    const nav = `<div class="cp-detail-nav" role="tablist" aria-label="${tr('პროექტის ნაწილები', 'Project sections')}"><button type="button" role="tab" aria-selected="${section === 'overview'}" class="${section === 'overview' ? 'active' : ''}" data-detail-tab="overview">${icon('grid_view')}${tr('მიმოხილვა', 'Overview')}</button><button type="button" role="tab" aria-selected="${section === 'updates'}" class="${section === 'updates' ? 'active' : ''}" data-detail-tab="updates">${icon('campaign')}${tr('სიახლეები', 'Updates')}<small>${(p.updates || []).length}</small></button>${canChat ? `<button type="button" role="tab" aria-selected="${section === 'chat'}" class="${section === 'chat' ? 'active' : ''}" data-detail-tab="chat">${icon('chat_bubble')}${tr('ჩატი', 'Chat')}</button>` : ''}</div>`;
    const detailHtml = `<div class="cp-detail-header"><div class="cp-dialog-kicker">${p.status === 'completed' ? tr('დასრულებული პროექტი', 'COMPLETED PROJECT') : tr('გუნდი იკრიბება', 'BUILDING A TEAM')}</div><h2 id="cp-dialog-title">${esc(p.title)}</h2><div class="cp-detail-meta"><span class="cp-detail-location">${icon('location_on')} ${esc(p.city)}${p.venue ? ' · ' + esc(p.venue) : ''}</span>${p.starts_on ? `<span class="cp-detail-date">${icon('event')} ${esc(p.starts_on)}</span>` : ''}<span class="cp-detail-author"><a class="cp-detail-author-link" data-owner-profile="${esc(p.owner_profile_code || p.owner_user_id || '')}" href="/${String(p.owner_profile_code || 'u/' + (p.owner_user_id || '')).split('/').map(encodeURIComponent).join('/')}"><img src="${esc(p.owner_avatar || '/images/default-avatar.svg')}" alt="" width="30" height="30">${esc(p.owner_name)}</a></span></div>${p.photo_path ? `<img class="cp-detail-photo" src="${esc(p.photo_path)}" alt="">` : ''}</div>${nav}<div class="cp-detail-content">${section === 'chat' ? chat : section === 'updates' ? updates : overview}</div>${actions.includes('id="cp-join-form"') ? `<div class="cp-project-join-bar">${actions}</div>` : ''}`;
    open(detailHtml, true);
    dialogBody.querySelector('[data-owner-profile]')?.addEventListener('click', event => {
      if (!embedded || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const code = event.currentTarget.dataset.ownerProfile;
      if (!code) return;
      event.preventDefault();
      parent.postMessage({ type: 'community-projects-profile-open', code }, location.origin);
    });
    delete dialogBody.dataset.cpDraft;
    window.ProjectWorkspace.enhanceDetail(p,section,{api,detail,load,edit:createForm,userId,root:dialogBody});
    dialogBody.oninput=e=>{if(e.target.closest('form')&&!e.target.closest('#cp-message-form'))dialogBody.dataset.cpDraft='1';};
    overlay.classList.remove('cp-chat-screen');
    updateChatTabBadge();
    $('.cp-dialog').scrollTop = 0;
    dialogBody.querySelectorAll('[data-detail-tab]').forEach(button => button.addEventListener('click', () => {
      if (button.dataset.detailTab === 'chat') {
        chatReturnSection = section;
        
      }
      renderDetail(p, button.dataset.detailTab);
    }));
    $('#cp-chat-back')?.addEventListener('click', () => renderDetail(p, chatReturnSection));
    const join = $('#cp-join-form');
    if (join) join.addEventListener('submit', event => submitForm(event, { action: 'join', id }, 'overview'));
    const finish = $('#cp-finish-form');
    if (finish) finish.addEventListener('submit', event => submitForm(event, { action: 'finish', id }, 'overview'));
    const update = $('#cp-update-form');
    if (update) update.addEventListener('submit', event => submitForm(event, { action: 'update', id }, 'updates'));
    const message = $('#cp-message-form');
    if (message) message.addEventListener('submit', event => submitForm(event, { action: 'message', id }, 'chat'));
    dialogBody.querySelectorAll('[data-decide]').forEach(button => button.addEventListener('click', async () => {
      button.disabled = true;
      try { await api({ action: 'decide', id, user_id: button.dataset.user, decision: button.dataset.decide }); await detail(id, 'overview'); await load(); toast(tr('განაცხადი განახლდა.', 'Request updated.')); }
      catch (error) { toast(error.message); button.disabled = false; }
    }));
    const chatScroll = $('#cp-chat');
    if (chatScroll) chatScroll.scrollTop = chatScroll.scrollHeight;
    if (cfg.loggedIn) api({ action: 'events_read', id, section }).then(() => {
      refreshUnread();
      if (embedded) parent.postMessage('community-projects-events', location.origin);
    }).catch(() => {});
  }
  async function submitForm(event, base, refresh) {
    event.preventDefault();
    if (requireAccount()) return;
    const form = event.currentTarget;
    const button = $('button[type="submit"]', form);
    button.disabled = true;
    try {
      await api({ ...base, ...Object.fromEntries(new FormData(form)) });
      if (refresh) await detail(base.id, refresh);
      await load();
      if (embedded && (base.action === 'finish' || base.action === 'update')) parent.postMessage('community-projects-refresh', location.origin);
      toast(tr('შენახულია.', 'Saved.'));
    } catch (error) { toast(error.message); button.disabled = false; }
  }
  // Detail GET uses the same endpoint with a project ID.
  const baseApi = api;
  api = async function (body, id) {
    if (!id) return baseApi(body);
    const query=new URLSearchParams({id,delta:'1'});if(detailTokens.has(id))query.set('since',detailTokens.get(id).token);
    const response = await fetch('/projects_api.php?' + query, { credentials: 'same-origin',cache:'no-store' });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.error || tr('პროექტი ვერ მოიძებნა.', 'Project not found.'));
    if(data.project)detailTokens.set(id,{token:data.token,project:data.project});else if(detailTokens.has(id))data.project=detailTokens.get(id).project;
    return data;
  };
  document.querySelectorAll('#cp-create-hero,#cp-create-secondary,#cp-create-bottom').forEach(button => button.addEventListener('click', createForm));
  $('#cp-close').addEventListener('click', close);
  overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
  document.addEventListener('keydown', event => {
    if (overlay.hidden) return;
    if (event.key === 'Escape') {
      if (activeSection === 'chat' && $('#cp-chat-back')) $('#cp-chat-back').click();
      else close();
      return;
    }
    if(event.key!=='Tab'||document.body.classList.contains('cp-project-detail-page'))return;
    const focusable = [...overlay.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled])')].filter(item => item.offsetParent !== null);
    if (!focusable.length) return;
    if (event.shiftKey && document.activeElement === focusable[0]) { event.preventDefault(); focusable[focusable.length - 1].focus(); }
    else if (!event.shiftKey && document.activeElement === focusable[focusable.length - 1]) { event.preventDefault(); focusable[0].focus(); }
  });
  grid.addEventListener('click', event => { const link = event.target.closest('[data-open]'); if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) { event.preventDefault(); detail(link.dataset.open); } });
  $('#cp-search').addEventListener('input',()=>{clearTimeout(searchTimer);feedGeneration++;pageLimit=30;searchTimer=setTimeout(()=>load(),250);});
  document.querySelectorAll('.cp-tabs button').forEach(button => button.addEventListener('click', () => {
    tab = button.dataset.tab;feedGeneration++;pageLimit=30;
    document.querySelectorAll('.cp-tabs button').forEach(item => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-selected', String(active)); });
    projects=[];grid.replaceChildren();load();
  }));
  async function refreshUnread() {
    if (!cfg.loggedIn || document.visibilityState === 'hidden') return;
    try {
      const response = await fetch('/projects_api.php?events=1', { credentials: 'same-origin', cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.success) return;
      const next = {};
      const nextChat = {};
      (data.events || []).forEach(event => {
        next[event.project_id] = (next[event.project_id] || 0) + 1;
        if (event.kind === 'message') nextChat[event.project_id] = (nextChat[event.project_id] || 0) + 1;
      });
      unreadChatByProject = nextChat;
      updateChatTabBadge();
      if (JSON.stringify(next) !== JSON.stringify(unreadByProject)) { unreadByProject = next; renderCards(); window.attachFeedMore(grid,listMore,()=>load(true)); }
    } catch (_) { /* Keep the current list if notifications are temporarily unavailable. */ }
  }
  const initialList = load();
  const params = new URLSearchParams(location.search);
  const initialProjectId = params.get('project');
  const initialSection = params.get('section');
  if (initialProjectId) {
    detail(initialProjectId, ['overview', 'updates', 'chat'].includes(initialSection) ? initialSection : 'overview', initialList);
  }
  initialList.then(refreshUnread);
  setInterval(refreshUnread, 5000);
  window.addEventListener('message', event => {
    if (embedded && event.source === parent && event.origin === location.origin && event.data === 'community-projects-events') refreshUnread();
  });
  setInterval(async () => {
    if (document.visibilityState === 'hidden' || refreshing || document.body.dataset.cpEditing || dialogBody.dataset.cpDraft) return;
    refreshing = true;
    try {
      if (!activeId || overlay.hidden) { await load(); return; }
      const id = activeId;
      const data = await api(null, id);
      if (id !== activeId || overlay.hidden || activeSnapshot === JSON.stringify(data.project)) return;
      const focused = document.activeElement;
      const field = focused && dialogBody.contains(focused) && focused.matches('input,textarea,select') ? focused : null;
      const selector = field ? (field.id ? '#' + field.id : `[name="${field.name}"]`) : '';
      const value = field ? field.value : '';
      const scroll = $('.cp-dialog').scrollTop;
      const chat = $('#cp-chat');
      const chatNearBottom = chat ? chat.scrollHeight - chat.scrollTop - chat.clientHeight < 80 : false;
      const chatPosition = chat ? chat.scrollTop : 0;
      renderDetail(data.project, activeSection);
      $('.cp-dialog').scrollTop = scroll;
      if (selector) { const replacement = $(selector, dialogBody); if (replacement) { replacement.value = value; replacement.focus(); } }
      const updatedChat = $('#cp-chat');
      if (updatedChat && !chatNearBottom) updatedChat.scrollTop = chatPosition;
    } catch (_) { /* Keep the current view during a temporary network error. */ }
    finally { refreshing = false; }
  }, 4000);
})();

// Animate the introduction only while it is visible.
(() => {
  const video = document.getElementById('cp-project-animation');
  if (!video) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  const sync = () => {
    if (!visible || document.hidden || reduced.matches) { video.pause(); return; }
    video.muted = true;
    if (!video.getAttribute('src')) video.src = video.dataset.src;
    video.play().catch(() => {});
  };
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); }, {threshold: 0.15}).observe(video);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
})();
