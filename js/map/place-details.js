let placeDetailsPreviousFocus = null;
let placeDetailsRestoreExpandedDrawer = false;
let placeDetailsPreviousMapCamera = null;
let placeDetailsLayoutObserver = null;
let placeDetailsPhotos = [];
let placeDetailsReadController = null;
function placeWebsiteHref(value) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value) || /[\\\x00-\x20\x7f]/.test(value)) return '';
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/\.+$/, '');
    if (url.username || url.password || url.port || !/\.[a-z][a-z0-9-]*$/.test(host)
        || /\.(?:local|localhost|internal|home|lan)$/.test(host)) return '';
    return url.href;
  } catch {
    return '';
  }
}

async function openPlaceCorrection(placeId, button) {
  const form = button.closest('.place-details-summary')?.querySelector('.place-correction-form');
  if (!form || !form.matches('.place-correction-form')) return;
  form.hidden = !form.hidden;
  if (form.hidden) return;
  const en = currentLanguage === 'en';
  const file = form.elements.photo, caption = form.querySelector('[data-file-caption]');
  file.onchange = () => { caption.textContent = file.files[0]?.name || caption.dataset.fileCaption; };
  file.onchange();
  const status = form.querySelector('.place-correction-status');
  const submit = form.querySelector('[type="submit"]');
  if (form.dataset.csrf) { submit.disabled = false; form.elements.category.focus(); return; }
  status.textContent = en ? 'Loading…' : 'იტვირთება…';
  try {
    const response = await fetch('/place-corrections.php', {credentials:'same-origin', cache:'no-store'});
    if (response.status === 401) { closePlaceDetails(); window.openAuthModal?.(); return; }
    const data = await response.json();
    if (!response.ok || !data.success || !data.csrf) throw Error('load');
    form.dataset.csrf = data.csrf;
    submit.disabled = false;
    status.textContent = '';
    if (!form.hidden && form.isConnected) form.elements.category.focus();
  } catch (_) { status.textContent = en ? 'Could not load. Close the form and try again.' : 'ფორმა ვერ ჩაიტვირთა. დახურე და სცადე ხელახლა.'; }
}

async function submitPlaceCorrection(event, placeId) {
  event.preventDefault();
  const form = event.currentTarget;
  const en = currentLanguage === 'en';
  const status = form.querySelector('.place-correction-status');
  const submit = form.querySelector('[type="submit"]');
  if (submit.disabled || !form.reportValidity()) return;
  const file = form.elements.photo.files[0];
  if (file && file.size > 5 * 1024 * 1024) { status.textContent = en ? 'The photo must be under 5 MB.' : 'ფოტოს მაქსიმალური ზომაა 5 MB.'; return; }
  const body = new FormData(form);
  body.set('place_id', String(placeId));
  body.set('csrf', form.dataset.csrf || '');
  submit.disabled = true;
  status.textContent = en ? 'Sending…' : 'იგზავნება…';
  try {
    const response = await fetch('/place-corrections.php', {method:'POST', credentials:'same-origin', body});
    const data = await response.json();
    if (!response.ok || !data.success) throw Error(data.error || 'server');
    const trigger = form.closest('.place-details-summary')?.querySelector('.place-correction-trigger');
    trigger.textContent = en ? '✓ Report sent' : '✓ შეტყობინება გაგზავნილია';
    trigger.disabled = true;
    const success = document.createElement('p');
    success.setAttribute('role', 'status');
    success.textContent = en ? 'Thank you. Your report has been sent to the administration.' : 'გმადლობთ. ინფორმაცია ადმინისტრაციას გადაეგზავნა.';
    form.replaceChildren(success);
  } catch (error) {
    const messages = {
      fields: en ? 'Choose a category and enter 10–3000 characters.' : 'აირჩიე კატეგორია და ჩაწერე 10–3000 სიმბოლო.',
      photo: en ? 'Use a JPG, PNG or WebP photo under 5 MB.' : 'აირჩიე JPG, PNG ან WebP ფოტო, მაქსიმუმ 5 MB.',
      rate: en ? 'Too many reports. Please try later.' : 'გაგზავნის ლიმიტი ამოიწურა. მოგვიანებით სცადე.',
      login: en ? 'Please sign in again before sending.' : 'გასაგზავნად საჭიროა ხელახლა ავტორიზაცია.',
      csrf: en ? 'Reload the page and try again.' : 'განაახლე გვერდი და სცადე ხელახლა.'
    };
    status.textContent = messages[error.message] || (en ? 'Could not send. Your text is kept; try again.' : 'გაგზავნა ვერ მოხერხდა. ტექსტი შენარჩუნებულია — სცადე ხელახლა.');
    submit.disabled = false;
  }
}
let placePhotoLightboxIndex = 0;
let placePhotoLightboxPreviousFocus = null;

function placePhotoSourceUrl(value) {
  if (typeof value !== 'string' || !value || value.length > 2048) return '';
  try {
    const url = new URL(value);
    if (url.username || url.password) return '';
    if (url.origin === 'https://commons.wikimedia.org' && url.pathname.startsWith('/wiki/File:')) return url.href;
    if (url.origin === 'https://www.google.com' && url.pathname.startsWith('/maps/')) return url.href;
  } catch (_) {}
  return '';
}

function renderPlacePhotoLightbox() {
  const viewer = document.getElementById('place-photo-lightbox');
  const photo = placeDetailsPhotos[placePhotoLightboxIndex];
  if (!viewer || !photo) return;
  const isEn = currentLanguage === 'en';
  const label = placePhotoLabels[photo.category][isEn ? 1 : 0];
  const image = viewer.querySelector('.place-photo-lightbox-image');
  image.onerror = () => { image.onerror = null; image.src = photo.thumb; };
  image.src = photo.full;
  viewer.querySelector('.place-photo-lightbox-image').alt = label;
  viewer.querySelector('.place-photo-lightbox-caption').textContent = label;
  viewer.querySelector('.place-photo-lightbox-count').textContent = `${placePhotoLightboxIndex + 1} / ${placeDetailsPhotos.length}`;
  const credit = viewer.querySelector('.place-photo-lightbox-credit');
  const source = placePhotoSourceUrl(photo.source_url);
  credit.hidden = !photo.credit;
  if (photo.credit) {
    credit.textContent = photo.license ? `${photo.credit} · ${photo.license}` : photo.credit;
    credit.href = source || photo.full;
  }
  viewer.querySelectorAll('.place-photo-lightbox-nav').forEach(button => { button.hidden = placeDetailsPhotos.length < 2; });
}

function openPlacePhotoLightbox(index) {
  if (!placeDetailsPhotos[index]) return;
  let viewer = document.getElementById('place-photo-lightbox');
  if (!viewer) {
    viewer = document.createElement('div');
    viewer.id = 'place-photo-lightbox';
    viewer.className = 'place-photo-lightbox';
    viewer.hidden = true;
    viewer.innerHTML = `
      <div class="place-photo-lightbox-backdrop" onclick="closePlacePhotoLightbox()"></div>
      <div class="place-photo-lightbox-dialog" role="dialog" aria-modal="true" aria-label="${currentLanguage === 'en' ? 'Photo viewer' : 'ფოტოს დათვალიერება'}">
        <button type="button" class="place-photo-lightbox-close" onclick="closePlacePhotoLightbox()" aria-label="${currentLanguage === 'en' ? 'Close photo' : 'ფოტოს დახურვა'}">&times;</button>
        <button type="button" class="place-photo-lightbox-nav place-photo-lightbox-prev" onclick="stepPlacePhotoLightbox(-1)" aria-label="${currentLanguage === 'en' ? 'Previous photo' : 'წინა ფოტო'}">&#8249;</button>
        <figure class="place-photo-lightbox-figure">
          <img class="place-photo-lightbox-image" alt="">
          <figcaption><span class="place-photo-lightbox-caption"></span><span class="place-photo-lightbox-count"></span></figcaption>
          <a class="place-photo-lightbox-credit" target="_blank" rel="noopener noreferrer" hidden></a>
        </figure>
        <button type="button" class="place-photo-lightbox-nav place-photo-lightbox-next" onclick="stepPlacePhotoLightbox(1)" aria-label="${currentLanguage === 'en' ? 'Next photo' : 'შემდეგი ფოტო'}">&#8250;</button>
      </div>`;
    document.body.appendChild(viewer);
    let touchStartX = 0;
    viewer.addEventListener('touchstart', event => { touchStartX = event.changedTouches[0]?.screenX || 0; }, { passive: true });
    viewer.addEventListener('touchend', event => {
      const distance = (event.changedTouches[0]?.screenX || 0) - touchStartX;
      if (Math.abs(distance) > 55 && placeDetailsPhotos.length > 1) stepPlacePhotoLightbox(distance < 0 ? 1 : -1);
    }, { passive: true });
  }
  placePhotoLightboxPreviousFocus = document.activeElement;
  placePhotoLightboxIndex = index;
  renderPlacePhotoLightbox();
  viewer.hidden = false;
  document.body.classList.add('place-photo-lightbox-open');
  viewer.querySelector('.place-photo-lightbox-close').focus();
}

function closePlacePhotoLightbox() {
  const viewer = document.getElementById('place-photo-lightbox');
  if (!viewer || viewer.hidden) return;
  viewer.hidden = true;
  viewer.querySelector('.place-photo-lightbox-image').removeAttribute('src');
  document.body.classList.remove('place-photo-lightbox-open');
  if (placePhotoLightboxPreviousFocus && document.contains(placePhotoLightboxPreviousFocus)) placePhotoLightboxPreviousFocus.focus();
}

function stepPlacePhotoLightbox(direction) {
  if (placeDetailsPhotos.length < 2) return;
  placePhotoLightboxIndex = (placePhotoLightboxIndex + direction + placeDetailsPhotos.length) % placeDetailsPhotos.length;
  renderPlacePhotoLightbox();
}

document.addEventListener('keydown', event => {
  const viewer = document.getElementById('place-photo-lightbox');
  if (!viewer || viewer.hidden) return;
  if (event.key === 'Escape') { event.stopImmediatePropagation(); closePlacePhotoLightbox(); }
  else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    event.stopImmediatePropagation();
    stepPlacePhotoLightbox(event.key === 'ArrowRight' ? 1 : -1);
  } else if (event.key === 'Tab') {
    const focusable = [...viewer.querySelectorAll('button:not([hidden]), a:not([hidden])')];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});

function useSinglePanePlaceDetails() {
  return window.innerWidth > 768;
}

function syncPlaceDetailsDesktopLayout() {
  if (window.innerWidth <= 768 || !document.body.classList.contains('place-details-open')) return;
  const rail = document.getElementById('apple-desktop-rail');
  const drawer = document.querySelector('.desktop-left-column');
  if(document.body.classList.contains('desktop-command-shell')){
    // The shell already knows its dimensions; avoid forcing layout after DOM insertion.
    const expanded=document.body.classList.contains('palette-rail-expanded');
    const left=(expanded?216:72)+16;
    const width=drawer?.classList.contains('places-expanded')?Math.max(550,Math.min(760,innerWidth-290)):550;
    const values={'--place-details-left':left+'px','--place-details-width':Math.min(width,innerWidth-left-16)+'px'};
    for(const [key,value]of Object.entries(values))if(document.body.style.getPropertyValue(key)!==value)document.body.style.setProperty(key,value);
    return;
  }
  const railCollapsed = rail?.classList.contains('collapsed') || rail?.classList.contains('rail-collapsed') || drawer?.classList.contains('rail-collapsed');
  const railRight = rail ? rail.getBoundingClientRect().right : (railCollapsed ? 68 : 216);
  const drawerOpen = drawer && !drawer.classList.contains('drawer-closed');
  const shellGap=document.body.classList.contains('desktop-command-shell')?16:0;
  const left = (useSinglePanePlaceDetails()?railRight:(window.innerWidth >= 1250 && drawerOpen ? drawer.getBoundingClientRect().right : railRight))+shellGap;
  const contentWidth=drawer?.classList.contains('places-expanded')?drawer.getBoundingClientRect().width:(parseFloat(getComputedStyle(document.body).getPropertyValue('--shell-content-width'))||440);
  const width = Math.min(contentWidth, window.innerWidth - left-shellGap);
  const leftValue = `${Math.round(left)}px`;
  const widthValue = `${Math.round(width)}px`;
  if (document.body.style.getPropertyValue('--place-details-left') !== leftValue) {
    document.body.style.setProperty('--place-details-left', leftValue);
  }
  if (document.body.style.getPropertyValue('--place-details-width') !== widthValue) {
    document.body.style.setProperty('--place-details-width', widthValue);
  }
  document.querySelector('#place-details-overlay .place-details-panel')?.classList.toggle('compact', width < 600);
}

window.addEventListener('resize', () => {
  syncPlaceDetailsDesktopLayout();
  if (window.innerWidth <= 768 && document.body.classList.contains('place-details-open') && typeof map !== 'undefined' && map?.resize) map.resize();
});

function escapePlaceDetail(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

async function sharePlaceDetails(placeId) {
  const url = getPlacePermalinkUrl(placeId);
  const title = document.querySelector('#place-details-overlay .place-details-heading h2')?.textContent || document.title;
  if (navigator.share) {
    try { await navigator.share({ title, url }); } catch (error) { if (error.name !== 'AbortError') console.error(error); }
  } else if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url);
      showToast(currentLanguage === 'en' ? 'Link copied' : 'ბმული დაკოპირებულია', 'success');
    } catch (error) { console.error(error); }
  }
}

const placePhotoLabels = {
  place: ['ობიექტი', 'Place'], entrance: ['შესასვლელი', 'Entrance'],
  interior: ['შიდა სივრცე', 'Interior'], restroom: ['სველი წერტილი', 'Restroom'],
  parking: ['პარკინგი', 'Parking']
};

function selectPlaceDetailsTab(tab) {
  const panel = document.querySelector('#place-details-overlay .place-details-panel');
  if (!panel) return;
  panel.querySelectorAll('.place-details-tab').forEach(button => {
    const selected = button.dataset.tab === tab;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-selected', selected ? 'true' : 'false');
  });
  panel.querySelectorAll('.place-details-tab-panel').forEach(section => {
    section.hidden = section.dataset.tabPanel !== tab;
  });
  if (window.innerWidth <= 1050) {
    panel.querySelector('.place-details-layout').scrollTop = panel.querySelector('.place-details-summary').offsetHeight;
  } else {
    panel.querySelector('.place-details-scroll').scrollTop = 0;
  }
}

function stepPlaceHeroPhoto(direction) {
  const hero = document.getElementById('place-details-hero');
  if (!hero || placeDetailsPhotos.length < 2) return;
  const index = (Number(hero.dataset.photoIndex) + direction + placeDetailsPhotos.length) % placeDetailsPhotos.length;
  hero.dataset.photoIndex = String(index);
  hero.querySelector('.place-details-hero-open img').src = placeDetailsPhotos[index].thumb;
  hero.querySelector('.place-details-hero-open').setAttribute('onclick', `openPlacePhotoLightbox(${index})`);
  hero.querySelector('.place-details-hero-count').textContent = `${index + 1} / ${placeDetailsPhotos.length}`;
}

function loadAvailablePlacePhoto(photo) {
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve({ ...photo, thumb: image.src });
    image.onerror = () => {
      if (image.dataset.triedFull || photo.thumb === photo.full) { resolve(null); return; }
      image.dataset.triedFull = '1';
      image.src = photo.full;
    };
    image.src = photo.thumb;
  });
}

async function loadPlacePhotos(placeId) {
  const signal = placeDetailsReadController?.signal;
  const gallery = document.getElementById('place-details-gallery');
  if (!gallery) return;
  const isEn = currentLanguage === 'en';
  try {
    const response = await fetch(`api/v1/place-photos/?place_id=${placeId}`, { credentials: 'same-origin', signal });
    if (!response.ok) throw new Error('photos unavailable');
    const data = await response.json();
    if (signal?.aborted || !gallery.isConnected || gallery.dataset.placeId !== String(placeId)) return;
    let photos = (Array.isArray(data.photos) ? data.photos : []).filter(photo =>
      placePhotoLabels[photo.category] &&
      /^(?:https:\/\/images\.inclusivemap\.app\/)?uploads\/place-photos\/[a-f0-9]{32}-(thumb|full)\.(webp|jpg)$/.test(photo.thumb) &&
      /^(?:https:\/\/images\.inclusivemap\.app\/)?uploads\/place-photos\/[a-f0-9]{32}-(thumb|full)\.(webp|jpg)$/.test(photo.full)
    );
    const place = Array.isArray(places) ? places.find(item => Number(item.id) === Number(placeId)) : null;
    const venueUrl = place?.venuePhotoUrl || '';
    if (/^https:\/\/images\.inclusivemap\.app\/uploads\/(tourism-photos|tourism|place-photos)\/[a-f0-9]{32}(?:-(?:thumb|full))?\.(webp|jpg|png)$/.test(venueUrl) && !photos.some(photo => photo.thumb === venueUrl || photo.full === venueUrl)) {
      photos.push({ category: 'place', thumb: venueUrl, full: venueUrl });
    }
    if (place?.category === 'parking' && venueUrl === 'images/accessible-parking.webp') {
      photos.push({ category: 'place', thumb: venueUrl, full: venueUrl });
    }
    if (/^https:\/\/lh3\.googleusercontent\.com\/[A-Za-z0-9_./=\-]+$/.test(venueUrl)) {
      photos.push({ category: 'place', thumb: venueUrl, full: venueUrl,
        credit: 'Google Maps', source_url: place.googleMapsLink || '' });
    }
    const requestedPhotoCount = photos.length;
    photos = (await Promise.all(photos.map(loadAvailablePlacePhoto))).filter(Boolean);
    if (signal?.aborted || !gallery.isConnected || gallery.dataset.placeId !== String(placeId)) return;
    const unavailable = requestedPhotoCount > 0 && !photos.length;
    const unavailableText = isEn ? 'Photo is temporarily unavailable from its source.' : 'ფოტო წყაროდან დროებით ვერ იტვირთება.';
    placeDetailsPhotos = photos;
    const hero = document.getElementById('place-details-hero');
    const photoCount = document.getElementById('place-details-photo-count');
    if (photoCount) photoCount.textContent = photos.length ? ` (${photos.length})` : '';
    if (hero) {
      const firstPhoto = photos.find(photo => photo.is_cover) || photos.find(photo => photo.category === 'place') || photos[0];
      const heroIndex = Math.max(0, photos.indexOf(firstPhoto));
      hero.dataset.photoIndex = String(heroIndex);
      hero.hidden = false;
      if (!firstPhoto) hero.innerHTML = `<div class="place-details-photo-placeholder" role="status"><span class="material-symbols-rounded" aria-hidden="true">image</span><span>${unavailable ? unavailableText : (isEn ? 'No photos yet' : 'ფოტოები ჯერ არ არის')}</span></div>`;
      if (firstPhoto) hero.innerHTML = `<button type="button" class="place-details-hero-open" onclick="openPlacePhotoLightbox(${heroIndex})" aria-label="${isEn ? 'Enlarge photo' : 'ფოტოს გადიდება'}"><img src="${firstPhoto.thumb}" alt="" loading="lazy" decoding="async"></button>
        ${photos.length > 1 ? `<button type="button" class="place-details-hero-nav place-details-hero-prev" onclick="stepPlaceHeroPhoto(-1)" aria-label="${isEn ? 'Previous photo' : 'წინა ფოტო'}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6 9 12l6 6"/></svg></button>
        <button type="button" class="place-details-hero-nav place-details-hero-next" onclick="stepPlaceHeroPhoto(1)" aria-label="${isEn ? 'Next photo' : 'შემდეგი ფოტო'}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>
        <span class="place-details-hero-count" aria-live="polite" aria-atomic="true">${heroIndex + 1} / ${photos.length}</span>` : ''}
        <div class="place-details-hero-tools">
          <button type="button" class="place-details-save" ${placeBookmarkAttributes(placeId)} onclick="toggleSavePlace(${placeId}, event)">${placeBookmarkIcon()}</button>
          <button type="button" onclick="sharePlaceDetails(${placeId})" aria-label="${isEn ? 'Share place' : 'ობიექტის გაზიარება'}"><span class="material-symbols-rounded" aria-hidden="true">ios_share</span></button>
        </div>`;
    }
    gallery.innerHTML = photos.length ? photos.map((photo, index) => {
      const label = placePhotoLabels[photo.category][isEn ? 1 : 0];
      const source = placePhotoSourceUrl(photo.source_url);
      const credit = photo.credit ? `<a class="place-details-photo-credit" href="${escapePlaceDetail(source || photo.full)}" target="_blank" rel="noopener noreferrer">${escapePlaceDetail(photo.credit)}${photo.license ? ` · ${escapePlaceDetail(photo.license)}` : ''}</a>` : '';
      return `<div class="place-details-photo-item"><button type="button" class="place-details-photo" onclick="openPlacePhotoLightbox(${index})" aria-label="${isEn ? 'Enlarge' : 'გადიდება'}: ${label}"><img src="${photo.thumb}" alt="${label}" loading="lazy" decoding="async" width="480" height="320"><span>${label}</span></button>${credit}</div>`;
    }).join('') : `<p class="place-details-no-photos">${unavailable ? unavailableText : (isEn ? 'No photos yet' : 'ფოტოები ჯერ არ არის')}</p>`;
    document.querySelectorAll('#place-details-overlay .place-details-criterion-photos').forEach(container => {
      const matching = photos.map((photo, index) => ({ photo, index }))
        .filter(({ photo }) => photo.category === container.dataset.photoCategory);
      container.innerHTML = matching.length ? `<div class="place-details-criterion-photo-grid">${matching.map(({ photo, index }) => `
        <button type="button" onclick="openPlacePhotoLightbox(${index})" aria-label="${isEn ? 'Enlarge photo' : 'ფოტოს გადიდება'}: ${escapePlaceDetail(placePhotoLabels[photo.category][isEn ? 1 : 0])}">
          <img src="${photo.thumb}" alt="${escapePlaceDetail(placePhotoLabels[photo.category][isEn ? 1 : 0])}" loading="lazy" decoding="async" width="480" height="320">
        </button>`).join('')}</div>` : `<div class="place-details-photo-placeholder"><span class="material-symbols-rounded" aria-hidden="true">image</span><span>${isEn ? 'No photo of this space yet' : 'ამ სივრცის ფოტო ჯერ არ არის'}</span></div>`;
    });
  } catch (_) {
    if (signal?.aborted) return;
    if (gallery.isConnected && gallery.dataset.placeId === String(placeId)) {
      gallery.textContent = isEn ? 'Photos are unavailable' : 'ფოტოები ვერ ჩაიტვირთა';
      const status = document.querySelector('#place-details-hero [role="status"]');
      if (status) status.textContent = gallery.textContent;
    }
  }
}

async function submitPlacePhoto(event, placeId) {
  event.preventDefault();
  const form = event.currentTarget;
  const status = form.querySelector('.place-details-upload-status');
  const files = form._selectedPhotos?.length ? [...form._selectedPhotos] : [...form.querySelector('input[type=file]').files];
  const isEn = currentLanguage === 'en';
  if (!files.length || files.length > 3 || files.some(file => !file.type.startsWith('image/') || file.size > 10 * 1024 * 1024)) {
    status.textContent = isEn ? 'Choose up to 3 images, each smaller than 10 MB.' : 'აირჩიეთ მაქსიმუმ 3 ფოტო, თითოეული 10 მბ-ზე ნაკლები.';
    return;
  }
  const button = form.querySelector('button[type=submit]');
  button.disabled = true;
  status.textContent = isEn ? 'Uploading…' : 'იტვირთება…';
  let sent = 0;
  try {
    for (const file of files) {
    const optimized = await optimizePlacePhoto(file);
    const data = new FormData(form);
    data.set('place_id', String(placeId));
    data.set('photo', optimized);
    const response = await fetch('api/v1/place-photos/', { method: 'POST', credentials: 'same-origin', body: data });
    if (!response.ok) throw new Error('upload failed');
    sent++;
    }
    form.reset();
    if (typeof clearReviewPhotoSelection === 'function') clearReviewPhotoSelection();
    status.textContent = isEn ? 'Photo sent for review.' : 'ფოტო გაიგზავნა დასამტკიცებლად.';
  } catch (error) {
    form._selectedPhotos = files.slice(sent);
    const transfer = new DataTransfer(); form._selectedPhotos.forEach(photo => transfer.items.add(photo)); form.querySelector('input[type=file]').files = transfer.files;
    status.textContent = sent ? (isEn ? `${sent} photos sent. Remaining photos were not sent; check the upload limit.` : `${sent} ფოტო გაიგზავნა. დარჩენილი ფოტოები არ გაიგზავნა; გადაამოწმეთ ატვირთვის ლიმიტი.`) : isEn ? 'Upload failed. Please sign in and try again.' : 'ატვირთვა ვერ მოხერხდა. გადაამოწმეთ ავტორიზაცია და სცადეთ ხელახლა.';
  } finally {
    button.disabled = false;
  }
}

function closePlaceDetails() {
  const overlay = document.getElementById('place-details-overlay');
  if (!overlay || overlay.hidden) return;
  placeDetailsReadController?.abort();
  placeDetailsReadController = null;
  closePlacePhotoLightbox();
  overlay.hidden = true;
  document.body.classList.remove('place-details-open');
  const autoHiddenDrawer = document.querySelector('.desktop-left-column.place-details-auto-hidden');
  if (autoHiddenDrawer) {
    autoHiddenDrawer.classList.remove('place-details-auto-hidden', 'drawer-closed');
    document.getElementById('rail-btn-places')?.classList.add('active');
  } else if (window.innerWidth > 768 && useSinglePanePlaceDetails()) {
    window.switchDrawerView?.('places');
  }
  if (placeDetailsRestoreExpandedDrawer && window.innerWidth > 768 && typeof setPlacesDrawerExpanded === 'function') {
    setPlacesDrawerExpanded(true);
  }
  placeDetailsRestoreExpandedDrawer = false;
  document.body.style.removeProperty('--place-details-left');
  document.body.style.removeProperty('--place-details-width');
  if (innerWidth<=768&&typeof map !== 'undefined' && map?.resize) requestAnimationFrame(() => map.resize());
  if (window.innerWidth > 768 && placeDetailsPreviousMapCamera && typeof map !== 'undefined' && map) {
    if (typeof activePopup !== 'undefined' && activePopup) activePopup.remove();
    map.easeTo({ ...placeDetailsPreviousMapCamera, duration: 350, retainPadding: false });
  }
  placeDetailsPreviousMapCamera = null;
  const url = new URL(window.location.href);
  url.searchParams.delete('place');
  history.replaceState(history.state, '', url.toString());
  if (placeDetailsPreviousFocus && document.contains(placeDetailsPreviousFocus)) {
    placeDetailsPreviousFocus.focus({ preventScroll: window.innerWidth > 768 });
  }
}

function openPlaceDetails(placeId, { mapReady } = {}) {
  const id = Number(placeId);
  if (!Number.isInteger(id)) return;
  const place = Array.isArray(places) ? places.find(item => Number(item.id) === id) : null;
  if (!place) return;
  placeDetailsReadController?.abort();
  placeDetailsReadController = new AbortController();
  const readSignal = placeDetailsReadController.signal;
  window.imvSensoryRefresh?.();
  const drawer = document.querySelector('.desktop-left-column');
  if (!document.body.classList.contains('place-details-open')) {
    placeDetailsRestoreExpandedDrawer = window.innerWidth > 768 && !!drawer?.classList.contains('places-expanded');
    placeDetailsPreviousMapCamera = window.innerWidth > 768 && typeof map !== 'undefined' && map
      ? { center: map.getCenter().toArray(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch(), padding: map.getPadding() }
      : null;
  }
  if (window.innerWidth > 768 && !useSinglePanePlaceDetails() && drawer?.classList.contains('places-expanded') && typeof setPlacesDrawerExpanded === 'function') {
    drawer.style.setProperty('transition', 'none', 'important');
    setPlacesDrawerExpanded(false);
    void drawer.offsetWidth;
    requestAnimationFrame(() => drawer.style.removeProperty('transition'));
  }
  if (window.innerWidth > 768 && useSinglePanePlaceDetails() && drawer && !drawer.classList.contains('drawer-closed')) {
    drawer.classList.add('place-details-auto-hidden');
    if (!useSinglePanePlaceDetails()) document.getElementById('rail-btn-places')?.classList.remove('active');
  }
  placeDetailsPhotos = [];

  const isEn = currentLanguage === 'en';
  const details = place.details || {};
  const isParking=place.category==='parking';
  const checkedAt = details.checkedAt || place.accessibilityCheckedAt || '';
  const title = escapePlaceDetail(isEn ? (place.titleEN || place.titleGE) : (place.titleGE || place.titleEN));
  let englishAddress = place.addressEN || place.addressGE || '';
  if (isEn) {
    englishAddress = englishAddress.replace(/რუსთავის\s+გზატკეცილი/gu, 'Rustavi Highway')
      .replace(/\brustavis\s+(?:hwy\.?|highway|gzatketsili)\b/gi, 'Rustavi Highway');
  }
  if (isEn && /[ა-ჰ]/u.test(englishAddress) && typeof transliterateGeorgianToEnglish === 'function') {
    englishAddress = transliterateGeorgianToEnglish(englishAddress);
  }
  const address = escapePlaceDetail(isEn ? englishAddress : (place.addressGE || place.addressEN));
  const criteria = placeAccessCategories.filter(([key]) => isPlaceAccessVisible(place, key)).map(([key, ka, en, icon]) => [key, isEn ? en : ka, icon]);
  const summary = String(details[isEn ? 'summaryEN' : 'summaryGE'] || '').trim();
  const summaryText = summary ? escapePlaceDetail(summary) : (isEn ? 'Information is unknown.' : 'ინფორმაცია უცნობია.');
  const detailsForCategory = key => {
    const lines = [];
    const answerLabel = state => state === 'yes' ? (isEn ? 'Yes' : 'კი') : (isEn ? 'No' : 'არა');
    const extraFields = key === 'interior' ? [['seating', isEn ? 'Accessible seating' : 'ადაპტირებული დასაჯდომი']]
      : key === 'parking' && !isParking ? [['parking_exists', isEn ? 'On-site parking' : 'საკუთარი პარკინგი']]
      : [];
    for (const [field, label] of extraFields) {
      const state = placeAccessFieldStatus(place, field);
      if (state !== 'unknown') lines.push(label + ': ' + answerLabel(state));
    }
    if (key === 'parking' && parkingSpacesLabel(place)) lines.push(parkingSpacesLabel(place));
    return [...new Set(lines)].map(escapePlaceDetail).join('<br>');
  };
  const categoryComments = key => {
    const locale = isEn ? 'EN' : 'GE';
    const fallback = isEn ? 'GE' : 'EN';
    const note = kind => {
      const values = [details[key + kind + locale], details[key + kind + fallback]];
      return values.find(value => typeof value === 'string' && value.trim())?.trim() || '';
    };
    const admin = note('AdminComment'), verified = note('Comment');
    return [
      admin && `<article class="place-access-comment"><small>${isEn ? 'Administrator' : 'ადმინისტრატორი'}</small><p>${escapePlaceDetail(admin)}</p></article>`,
      verified && `<article class="place-access-comment" data-verify-comment><small>Verify</small><p>${escapePlaceDetail(verified)}</p></article>`
    ].filter(Boolean).join('');
  };
  const features = renderPlaceAccessFeatures(place, true, true);
  const osmWheelchair = place.verified || !isPlaceAccessVisible(place, 'entrance')
    ? null : place.osmAccessibility?.wheelchair;
  const wheelchairStatus = osmWheelchair === 'yes'
    ? (isEn ? 'Wheelchair access: yes (OSM)' : 'ეტლით ხელმისაწვდომობა: დიახ (OSM)')
    : osmWheelchair === 'limited'
      ? (isEn ? 'Wheelchair access: limited (OSM)' : 'ეტლით ხელმისაწვდომობა: ნაწილობრივი (OSM)')
      : osmWheelchair === 'no'
        ? (isEn ? 'Wheelchair access: no (OSM)' : 'ეტლით ხელმისაწვდომობა: არა (OSM)')
        : '';
  const rating = place.rating !== null && place.rating !== undefined && Number.isFinite(Number(place.rating))
    ? `★ ${Number(place.rating).toFixed(1)} <small>(${Number(place.accessibilityReviews?.count || 0)})</small>`
    : '';

  let overlay = document.getElementById('place-details-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'place-details-overlay';
    overlay.className = 'place-details-overlay';
    overlay.hidden = true;
    overlay.addEventListener('click', event => { if (event.target === overlay) closePlaceDetails(); });
    document.body.appendChild(overlay);
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || overlay.hidden) return;
      const info = overlay.querySelector('.place-details-info-action[aria-expanded="true"]');
      if (info) { info.click(); info.focus(); return; }
      closePlaceDetails();
    });
  }

  placeDetailsPreviousFocus = document.activeElement !== document.body ? document.activeElement
    : document.querySelector(`#place-card-${id} .place-title-open`);
  const initialCover = (typeof placeCardCovers !== 'undefined' && placeCardCovers[id]) ||
    (typeof venuePhotoUrl === 'function' ? venuePhotoUrl(place) : '');
  const visitAction=`<button type="button" class="public-person-action public-person-visit-place" onclick="markPublicPersonVisited(${id},this)"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21.801 10A10 10 0 1 1 17 3.335"/><path d="m9 11 3 3L22 4"/></svg><span data-visit-label>${isEn ? 'I have been here' : 'აქ ნამყოფი ვარ'}</span></button>`;
  overlay.innerHTML = `
    <section class="place-details-panel" role="dialog" aria-modal="${window.innerWidth <= 768}" aria-label="${title}">
      <div class="place-details-top">
        <button type="button" class="place-details-back" onclick="closePlaceDetails()" aria-label="${isEn ? 'Back to places' : 'ობიექტების სიაში დაბრუნება'}">
           ${isEn ? 'Back' : 'უკან'}
        </button>
        <button type="button" class="place-details-close" onclick="closePlaceDetails()" aria-label="${isEn ? 'Close' : 'დახურვა'}">&times;</button>
      </div>
      <div class="place-details-layout">
        <aside class="place-details-summary">
          <div id="place-details-hero" class="place-details-hero">${initialCover
            ? `<img src="${escapePlaceDetail(initialCover)}" alt="" width="480" height="270" decoding="async">`
            : `<div class="place-details-photo-placeholder" role="status">${isEn ? 'Loading photo…' : 'იტვირთება ფოტო…'}</div>`}</div>
          <div class="place-details-heading">
            <span class="place-details-eyebrow">${isEn ? 'Place details' : 'ობიექტის დეტალები'}</span>
            <div class="place-details-photo-caption"><h2>${title}</h2>
            <p>${address || (isEn ? 'Address unknown' : 'მისამართი უცნობია')}</p></div>
            <div class="place-details-meta">
              <div class="place-details-status-row">
              <div class="place-details-verification${place.verified ? ' is-verified' : ''}">
                ${placeAccessVerificationMark(20)}
                <div class="place-details-verification-copy"><span>${place.verified ? (isEn ? 'Verified' : 'ვერიფიცირებული') : (isEn ? 'Unverified' : 'არავერიფიცირებული')}</span></div>
              </div>
              <div class="place-details-status-actions">
                <button type="button" class="place-details-minor-action place-details-rate" title="${isEn ? 'Rate' : 'შეფასება'}" aria-label="${isEn ? 'Rate' : 'შეფასება'}" onclick="openReviewModal(${id})"><span aria-hidden="true" style="display:grid;place-items:center;width:20px;height:20px"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/></svg></span><span>${isEn ? 'Rate' : 'შეფასება'}</span></button>
              ${window.imvSensoryPlaceActionHtml ? window.imvSensoryPlaceActionHtml(id) : ''}
                <button type="button" class="place-details-minor-action place-details-info-action" aria-expanded="false" aria-controls="place-details-info-options"><span class="material-symbols-rounded" aria-hidden="true">business_center</span><span>${isEn ? 'Information' : 'ინფორმაცია'}</span></button>
              </div>
              <div id="place-details-info-options" class="place-details-info-options" hidden>
                ${!isParking ? `<a href="${isEn ? '/en/business' : '/business'}?topic=request&amp;place=${encodeURIComponent(id)}" target="_blank" rel="noopener noreferrer">${isEn ? 'Edit' : 'რედაქტირება'}</a>` : ''}
                <button type="button" class="place-correction-trigger">${isEn ? 'Report' : 'რეპორტი'}</button>
              </div>
              </div>
              ${window.imvSensoryPlacePanelHtml ? window.imvSensoryPlacePanelHtml(id) : ''}
              ${rating ? `<span>${isEn ? 'Member rating' : 'მომხმარებლების შეფასება'} · ${rating}</span>` : ''}
            </div>
          </div>
          ${criteria.length ? `<section class="place-details-access-summary" aria-label="${isEn ? 'Accessibility summary' : 'ადაპტაციების შეჯამება'}"><h3>${isEn ? 'Accessibility' : 'ადაპტაციები'}</h3><div class="place-details-access-grid">${features}</div></section>` : ''}
          <div class="place-details-actions">
            ${!isParking&&place.companionEnabled!==false?`<button type="button" class="place-details-guide-action" onclick="if(typeof currentUser==='undefined'||!currentUser?.id){openAuthModal();}else{closePlaceDetails();openRequestCompanionModal(${id});}"><span class="material-symbols-rounded" aria-hidden="true">volunteer_activism</span>${isEn ? 'Request companion' : 'მოითხოვე მეგზური'}</button>`:''}
            <button type="button" class="place-details-route-action imv-primary-route" title="${isEn ? 'Route' : 'მარშრუტი'}" aria-label="${isEn ? 'Route' : 'მარშრუტი'}"><span aria-hidden="true" data-mission-icon="route"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg></span><span>${isEn ? 'Route' : 'მარშრუტი'}</span></button>
          </div>
          <form class="place-correction-form" hidden onsubmit="submitPlaceCorrection(event,${id})">
            <h3>${isEn ? 'Report incorrect information' : 'შეგვატყობინე უზუსტობა'}</h3>
            <p class="imv-help">${isEn ? 'Tell us what needs correcting. Our team can contact you through the administration chat.' : 'მოგვწერე, რა არის შესასწორებელი. საჭიროების შემთხვევაში ადმინისტრაცია ჩატში დაგიკავშირდება.'}</p>
            <label class="imv-field"><span class="imv-field-label">${isEn ? 'What is incorrect?' : 'რა არის არასწორი?'}</span><select name="category" class="imv-input" required><option value="" selected disabled>${isEn ? 'Choose a category' : 'აირჩიე კატეგორია'}</option>${[['accessibility','ადაპტაცია','Accessibility'],['address','მისამართი / ლოკაცია','Address / location'],['hours','სამუშაო საათები','Opening hours'],['closed','ობიექტი დახურულია','Place is closed'],['other','სხვა','Other']].map(([key,ge,en])=>`<option value="${key}">${isEn?en:ge}</option>`).join('')}</select></label>
            <label class="imv-field"><span class="imv-field-label">${isEn ? 'Describe the correction' : 'აღწერე უზუსტობა'}</span><textarea name="description" class="imv-input" rows="3" minlength="10" maxlength="3000" required placeholder="${isEn ? 'What changed or needs correcting?' : 'რა შეიცვალა ან როგორ უნდა გასწორდეს?'}"></textarea></label>
            <label class="imv-field"><span class="imv-field-label">${isEn ? 'Photo (optional, up to 5 MB)' : 'ფოტო (არასავალდებულო, მაქს. 5 MB)'}</span><span class="imv-file-control"><input name="photo" type="file" accept="image/jpeg,image/png,image/webp"><span data-file-caption="${isEn ? 'Choose photo' : 'ფოტოს არჩევა'}">${isEn ? 'Choose photo' : 'ფოტოს არჩევა'}</span></span></label>
            <p class="place-correction-status" role="status" aria-live="polite"></p>
            <div class="place-correction-actions"><button type="button" class="imv-btn imv-btn-secondary" onclick="this.closest('form').hidden=true">${isEn ? 'Cancel' : 'გაუქმება'}</button><button type="submit" class="imv-btn imv-btn-primary" disabled>${isEn ? 'Send report' : 'გაგზავნა'}</button></div>
          </form>
        </aside>
        <div class="place-details-content">
          <nav class="place-details-tabs" role="tablist" aria-label="${isEn ? 'Place information' : 'ობიექტის ინფორმაცია'}">
            <button type="button" class="place-details-tab active" data-tab="accessibility" role="tab" aria-selected="true" onclick="selectPlaceDetailsTab('accessibility')">${isEn ? 'Accessibility' : 'ადაპტაცია'}</button>
            <button type="button" class="place-details-tab" data-tab="photos" role="tab" aria-selected="false" onclick="selectPlaceDetailsTab('photos')">${isEn ? 'Photos' : 'ფოტოები'}<span id="place-details-photo-count"></span></button>
            <button type="button" class="place-details-tab" data-tab="about" role="tab" aria-selected="false" onclick="selectPlaceDetailsTab('about')">${isEn ? 'About' : 'შესახებ'}</button>
          </nav>
          <div class="place-details-scroll">
            <section class="place-details-tab-panel" data-tab-panel="accessibility" role="tabpanel">
              ${wheelchairStatus ? `<div class="place-details-info-note">${wheelchairStatus}</div>` : ''}
              ${isParking?`<div class="place-details-info-note"><span>${summaryText} ${/^https:\/\/ms\.gov\.ge\//.test(place.sourceUrl||'')?`<a style="font:inherit" href="${escapePlaceDetail(place.sourceUrl)}" target="_blank" rel="noopener noreferrer">${isEn?'Municipal source':'მუნიციპალური წყარო'}</a>`:''}</span></div>`:''}
              ${!isParking && criteria.length ? `<div class="place-access-contribution" data-place-id="${id}">
                <div class="place-details-place-actions">
                <button type="button" class="place-details-add-access" data-access-toggle aria-expanded="false" aria-controls="place-access-options-${id}">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><g><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M8 12h8"/><path d="M12 8v8"/></g></svg><span>${isEn ? 'Add information' : 'ინფორმაციის დამატება'}</span>
                </button>
                ${visitAction}</div>
                <div id="place-access-options-${id}" class="place-access-panel" hidden>
                  <div class="place-access-choices" role="group" aria-label="${isEn ? 'Accessibility category' : 'ადაპტაციის კატეგორია'}">
                    ${criteria.map(([key, label]) => `<button type="button" data-access-section="${key}">${label}</button>`).join('')}
                  </div>
                  <div class="place-access-inline" hidden></div>
                </div>
                <p class="place-access-feedback" role="status"></p>
              </div>` : `<div class="place-details-place-actions is-parking">${visitAction}</div>`}
              <div class="place-details-criteria">${criteria.map(([key, label, icon]) => {
                const status = placeAccessStatus(place, key);
                const extra = detailsForCategory(key);
                const checks = (key === 'entrance' ? ['step_free', 'ramp'] : [key])
                  .map(field => place.verificationChecks?.[field])
                  .filter(check => check?.answer === status || (status === 'no' && check?.answer === 'na'));
                const criterionDate = status === 'unknown' ? '' :
                  checks.map(check => check.checkedAt).filter(Boolean).sort().pop() || (place.verified ? checkedAt : '');
                return `<section class="place-details-criterion" id="place-details-criterion-${key}">
                  <div class="place-details-criterion-body">
                    <div class="place-details-criterion-photos" data-photo-category="${key}"><div class="place-details-photo-placeholder"><span class="material-symbols-rounded" aria-hidden="true">image</span><span>${isEn ? 'No photo of this space yet' : 'ამ სივრცის ფოტო ჯერ არ არის'}</span></div></div>
                    <div class="place-details-criterion-heading">
                      <strong class="place-details-criterion-title">${placeAccessCategoryIcon(icon,18)}<span>${label}</span></strong>
                      <span class="place-details-criterion-status" data-access-state="${status}">${status === 'yes' ? placeAccessVerificationMark(13) : ''}${placeAccessStatusLabel(status,isEn)}</span>
                    </div>
                    <div class="place-details-criterion-copy">
                      ${extra ? `<p>${extra}</p>` : ''}
                      ${criterionDate ? `<small class="place-details-criterion-date">${isEn ? 'Verified on: ' : 'გადამოწმების თარიღი: '}${escapePlaceDetail(criterionDate)}</small>` : ''}
                    </div>
                  </div>
                  <div class="place-details-criterion-comments" data-access-comments="${key}">${categoryComments(key)}</div>
                </section>`;
              }).join('')}</div>
            </section>
            <section class="place-details-tab-panel" data-tab-panel="photos" role="tabpanel" hidden>
              <h3>${isEn ? 'Place and accessibility photos' : 'ობიექტისა და ადაპტაციის ფოტოები'}</h3>
              <div id="place-details-gallery" class="place-details-gallery" data-place-id="${id}">${isEn ? 'Loading photos…' : 'ფოტოები იტვირთება…'}</div>
            </section>
            <section class="place-details-tab-panel" data-tab-panel="about" role="tabpanel" hidden>
              <h3>${isEn ? 'About this place' : 'ობიექტის შესახებ'}</h3>
              <p>${summaryText}</p>
              <div class="place-details-about-address"><strong>${isEn ? 'Address' : 'მისამართი'}</strong><span>${address || (isEn ? 'Unknown' : 'უცნობია')}</span></div>
              ${[['phone',isEn?'Phone':'ტელეფონი'],['email',isEn?'Email':'ელფოსტა'],['website',isEn?'Website':'ვებსაიტი']].filter(([key])=>typeof place[key]==='string'&&place[key].trim()).map(([key,label])=>{const text=place[key].trim();let href='';if(key==='phone'&&/^[+0-9().\s-]+$/.test(text))href='tel:'+text.replace(/[^+0-9]/g,'');if(key==='email'&&/^[^\s@]+@[^\s@]+$/.test(text))href='mailto:'+text;if(key==='website')href=placeWebsiteHref(text);return `<div class="place-details-about-address"><strong>${label}</strong>${href?`<a href="${escapePlaceDetail(href)}"${key==='website'?' target="_blank" rel="noopener noreferrer"':''}>${escapePlaceDetail(text)}</a>`:`<span>${escapePlaceDetail(text)}</span>`}</div>`;}).join('')}
            </section>
          </div>
        </div>
      </div>
    </section>`;
  const infoButton = overlay.querySelector('.place-details-info-action');
  const infoOptions = overlay.querySelector('.place-details-info-options');
  const closeInfoOptions = () => {
    infoOptions.hidden = true;
    infoButton.setAttribute('aria-expanded', 'false');
  };
  infoButton.addEventListener('click', () => {
    infoOptions.hidden = !infoOptions.hidden;
    infoButton.setAttribute('aria-expanded', String(!infoOptions.hidden));
  });
  infoOptions.addEventListener('click', event => {
    if (!event.target.closest('a,button')) return;
    closeInfoOptions();
    infoButton.focus();
    const report = event.target.closest('.place-correction-trigger');
    if (report) openPlaceCorrection(id, report);
  });
  document.addEventListener('click', event => {
    if (!infoOptions.hidden && !infoOptions.contains(event.target) && !infoButton.contains(event.target)) closeInfoOptions();
  }, { signal: readSignal });
  overlay.querySelector('.place-details-actions .imv-primary-route')?.addEventListener('click', async event => {
    await window.imvWaitForIconAnimation?.(event.currentTarget);
    if (readSignal.aborted) return;
    closePlaceDetails();
    startAccessibleRoute(id);
  }, {once:true});
  overlay.hidden = false;
  document.body.classList.add('place-details-open');
  syncPlaceDetailsDesktopLayout();
  if (!placeDetailsLayoutObserver) {
    placeDetailsLayoutObserver = new MutationObserver(() => {
      syncPlaceDetailsDesktopLayout();
    });
    [document.getElementById('apple-desktop-rail'), document.querySelector('.desktop-left-column')]
      .filter(Boolean).forEach(element => placeDetailsLayoutObserver.observe(element, { attributes: true, attributeFilter: ['class'] }));
  }
  loadPlacePhotos(id);
  const badge = overlay.querySelector('.place-details-verification');
  fetch('/place-current.php?id='+id,{cache:'no-store',signal:readSignal}).then(response=>response.ok?response.json():null).then(result=>{
    if(readSignal.aborted||typeof result?.place?.verified!=='boolean')return;
    place.verified=result.place.verified;
    if(!badge?.isConnected)return;
    badge.classList.toggle('is-verified',place.verified);
    badge.querySelector('.place-details-verification-copy span').textContent=place.verified?(currentLanguage==='en'?'Verified':'ვერიფიცირებული'):(currentLanguage==='en'?'Unverified':'არავერიფიცირებული');
  }).catch(()=>{});

  loadPlaceAccessibilityComments(id);
  overlay.querySelector('.place-details-back').focus({preventScroll:true});
  const url = new URL(window.location.href);
  url.searchParams.set('place', String(id));
  history.replaceState(history.state, '', url.toString());
  if (typeof activePopup !== 'undefined' && activePopup) activePopup.remove();
  if (typeof activePlaceId !== 'undefined') {
    activePlaceId = id;
    if (typeof updateVisibleMarkers === 'function') updateVisibleMarkers();
    document.querySelectorAll('.place-card.active').forEach(card => card.classList.remove('active'));
    document.getElementById(`place-card-${id}`)?.classList.add('active');
  }
  const focusMap = () => {
    if (readSignal.aborted || typeof map === 'undefined' || !map || typeof map.flyTo !== 'function') return;
    const panelRight = document.body.classList.contains('desktop-command-shell')
      ? parseFloat(document.body.style.getPropertyValue('--place-details-left'))+parseFloat(document.body.style.getPropertyValue('--place-details-width'))
      : window.innerWidth>768?overlay.querySelector('.place-details-panel').getBoundingClientRect().right:0;
    const camera = {
      center: [place.lng, place.lat],
      zoom: Math.max(map.getZoom(), 15),
      padding: window.innerWidth > 768 ? { left: Math.round(panelRight + 12), right: 0 } : { bottom: 0 },
      retainPadding: false,
      essential: true
    };
    if (mapReady) map.jumpTo(camera);
    else map.flyTo(camera);
    if (typeof mapboxgl !== 'undefined' && typeof activePopup !== 'undefined') {
      activePopup = new mapboxgl.Popup({
        offset: [0, -20],
        anchor: 'bottom',
        closeButton: false,
        className: 'place-details-map-label'
      }).setLngLat([place.lng, place.lat]).setHTML(`<strong>${title}</strong>`).addTo(map);
    }
  };
  if (mapReady) mapReady.then(focusMap);
  else focusMap();
}

window.openPlaceDetails = openPlaceDetails;
window.closePlaceDetails = closePlaceDetails;

async function loadPlaceAccessibilityComments(placeId, page = 0) {
  const panel = document.querySelector('.place-details-criteria');
  if (!panel) return;
  const signal = placeDetailsReadController?.signal;
  try {
    const response = await fetch('/place-accessibility-comments.php?place_id=' + encodeURIComponent(placeId) + '&page=' + page, {signal});
    if (!response.ok) return;
    const data = await response.json();
    if (signal?.aborted || !panel.isConnected) return;
    const sections = new Map([...panel.querySelectorAll('[data-access-comments]')].map(el => [el.dataset.accessComments, el]));
    const existing = new Set([...panel.querySelectorAll('[data-comment-id]')].map(el => el.dataset.commentId));
    for (const comment of data.comments || []) {
      const target = sections.get(comment.section);
      const id = String(comment.id);
      if (!target || existing.has(id) || typeof comment.text !== 'string') continue;
      const fallback = target.querySelector('[data-verify-comment]');
      if (fallback?.querySelector('p')?.textContent === comment.text.trim()) fallback.remove();
      const article = document.createElement('article');
      article.className = 'place-access-comment';
      article.dataset.commentId = id;
      const by = document.createElement('small');
      by.textContent = [comment.author, comment.date].filter(Boolean).join(' · ');
      const text = document.createElement('p');
      text.textContent = comment.text;
      article.append(by, text);
      target.append(article);
      existing.add(id);
    }
    panel.querySelector('.access-comments-more')?.remove();
    if (data.more) {
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'place-details-add-access access-comments-more';
      more.textContent = currentLanguage === 'en' ? 'More comments' : 'სხვა კომენტარები';
      more.onclick = () => { more.disabled = true; loadPlaceAccessibilityComments(placeId, page + 1); };
      panel.append(more);
    }
  } catch {}
}
