let placeDetailsPreviousFocus = null;
let placeDetailsRestoreExpandedDrawer = false;
let placeDetailsPreviousMapCamera = null;
let placeDetailsLayoutObserver = null;
let placeDetailsPhotos = [];
async function openPlaceCorrection(placeId, button) {
  const form = button.nextElementSibling;
  if (!form || !form.matches('.place-correction-form')) return;
  form.hidden = !form.hidden;
  if (form.hidden) return;
  const en = currentLanguage === 'en';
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
    const trigger = form.previousElementSibling;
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
  const source = /^https:\/\/(?:commons\.wikimedia\.org\/wiki\/File:|www\.google\.com\/maps\/)/.test(photo.source_url || '') ? photo.source_url : '';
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
  return window.innerWidth <= 1800 && getComputedStyle(document.documentElement).getPropertyValue('--palette-single-pane').trim() === '1';
}

function syncPlaceDetailsDesktopLayout() {
  if (window.innerWidth <= 768 || !document.body.classList.contains('place-details-open')) return;
  const rail = document.getElementById('apple-desktop-rail');
  const drawer = document.querySelector('.desktop-left-column');
  const railCollapsed = rail?.classList.contains('collapsed') || rail?.classList.contains('rail-collapsed') || drawer?.classList.contains('rail-collapsed');
  const railRight = rail ? rail.getBoundingClientRect().right : (railCollapsed ? 68 : 216);
  const drawerOpen = drawer && !drawer.classList.contains('drawer-closed');
  const left = window.innerWidth >= 1250 && drawerOpen ? drawer.getBoundingClientRect().right : railRight;
  const width = Math.min(440, window.innerWidth - left);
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

function togglePlaceDetailsSave(placeId, event) {
  toggleSavePlace(placeId, event);
  const button = document.querySelector('#place-details-overlay .place-details-save');
  if (!button) return;
  const saved = isPlaceSaved(placeId);
  button.classList.toggle('active', saved);
  button.setAttribute('aria-pressed', String(saved));
  button.setAttribute('aria-label', currentLanguage === 'en' ? (saved ? 'Remove from saved' : 'Save place') : (saved ? 'შენახულებიდან ამოღება' : 'ობიექტის შენახვა'));
  button.querySelector('.material-symbols-rounded').textContent = saved ? 'bookmark' : 'bookmark_border';
}

async function sharePlaceDetails(placeId) {
  const url = `${window.location.origin}${window.location.pathname}?place=${placeId}`;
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
  const gallery = document.getElementById('place-details-gallery');
  if (!gallery) return;
  const isEn = currentLanguage === 'en';
  try {
    const response = await fetch(`api/v1/place-photos/?place_id=${placeId}`, { credentials: 'same-origin' });
    if (!response.ok) throw new Error('photos unavailable');
    const data = await response.json();
    if (!gallery.isConnected || gallery.dataset.placeId !== String(placeId)) return;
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
    if (!gallery.isConnected || gallery.dataset.placeId !== String(placeId)) return;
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
          <button type="button" class="place-details-save${isPlaceSaved(placeId) ? ' active' : ''}" onclick="togglePlaceDetailsSave(${placeId}, event)" aria-pressed="${isPlaceSaved(placeId)}" aria-label="${isEn ? (isPlaceSaved(placeId) ? 'Remove from saved' : 'Save place') : (isPlaceSaved(placeId) ? 'შენახულებიდან ამოღება' : 'ობიექტის შენახვა')}"><span class="material-symbols-rounded" aria-hidden="true">${isPlaceSaved(placeId) ? 'bookmark' : 'bookmark_border'}</span></button>
          <button type="button" onclick="sharePlaceDetails(${placeId})" aria-label="${isEn ? 'Share place' : 'ობიექტის გაზიარება'}"><span class="material-symbols-rounded" aria-hidden="true">ios_share</span></button>
        </div>`;
    }
    gallery.innerHTML = photos.length ? photos.map((photo, index) => {
      const label = placePhotoLabels[photo.category][isEn ? 1 : 0];
      const source = /^https:\/\/(?:commons\.wikimedia\.org\/wiki\/File:|www\.google\.com\/maps\/)/.test(photo.source_url || '') ? photo.source_url : '';
      const credit = photo.credit ? `<a class="place-details-photo-credit" href="${escapePlaceDetail(source || photo.full)}" target="_blank" rel="noopener noreferrer">${escapePlaceDetail(photo.credit)}${photo.license ? ` · ${escapePlaceDetail(photo.license)}` : ''}</a>` : '';
      return `<div class="place-details-photo-item"><button type="button" class="place-details-photo" onclick="openPlacePhotoLightbox(${index})" aria-label="${isEn ? 'Enlarge' : 'გადიდება'}: ${label}"><img src="${photo.thumb}" alt="${label}" loading="lazy" decoding="async" width="480" height="320"><span>${label}</span></button>${credit}</div>`;
    }).join('') : `<p class="place-details-no-photos">${unavailable ? unavailableText : (isEn ? 'No photos yet' : 'ფოტოები ჯერ არ არის')}</p>`;
    document.querySelectorAll('#place-details-overlay .place-details-criterion-photos').forEach(container => {
      const matching = photos.map((photo, index) => ({ photo, index }))
        .filter(({ photo }) => photo.category === container.dataset.photoCategory);
      container.parentElement.querySelector('.place-details-photo-note').hidden = !matching.length;
      container.innerHTML = matching.length ? `<div class="place-details-criterion-photo-grid">${matching.map(({ photo, index }) => `
        <button type="button" onclick="openPlacePhotoLightbox(${index})" aria-label="${isEn ? 'Enlarge photo' : 'ფოტოს გადიდება'}: ${escapePlaceDetail(placePhotoLabels[photo.category][isEn ? 1 : 0])}">
          <img src="${photo.thumb}" alt="${escapePlaceDetail(placePhotoLabels[photo.category][isEn ? 1 : 0])}" loading="lazy" decoding="async" width="480" height="320">
        </button>`).join('')}</div>` : `<div class="place-details-photo-placeholder"><span class="material-symbols-rounded" aria-hidden="true">image</span><span>${isEn ? 'No photo of this space yet' : 'ამ სივრცის ფოტო ჯერ არ არის'}</span></div>`;
    });
  } catch (_) {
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
  if (typeof map !== 'undefined' && map?.resize) requestAnimationFrame(() => map.resize());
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

function openPlaceDetails(placeId) {
  const id = Number(placeId);
  window.imvSensoryRefresh?.();
  if (!Number.isInteger(id)) return;
  const place = Array.isArray(places) ? places.find(item => Number(item.id) === id) : null;
  if (!place) return;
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
  if (window.innerWidth > 768 && (window.innerWidth <= 1800 || useSinglePanePlaceDetails()) && drawer && !drawer.classList.contains('drawer-closed')) {
    drawer.classList.add('place-details-auto-hidden', 'drawer-closed');
    if (!useSinglePanePlaceDetails()) document.getElementById('rail-btn-places')?.classList.remove('active');
  }
  placeDetailsPhotos = [];

  const isEn = currentLanguage === 'en';
  const details = place.details || {};
  const isParking=place.category==='parking';
  const checkedAt = details.checkedAt || place.accessibilityCheckedAt || '';
  const title = escapePlaceDetail(isEn ? (place.titleEN || place.titleGE) : (place.titleGE || place.titleEN));
  const address = escapePlaceDetail(isEn ? (place.addressEN || place.addressGE) : (place.addressGE || place.addressEN));
  const criteria = isParking ? [['parking',isEn?'Accessible parking spaces':'შშმ პარკირების ადგილები']] : [
    ['entrance', isEn ? 'Entrance and ramp' : 'შესასვლელი და პანდუსი'],
    ['interior', isEn ? 'Interior space' : 'შიდა სივრცე'],
    ['restroom', isEn ? 'Restroom' : 'სველი წერტილი'],
    ['parking', isEn ? 'Parking' : 'პარკინგი']
  ];
  const criterionIconPaths = {
    entrance: '<path d="M4 21h16M6 21V3h12v18M14 12h.01"/>',
    interior: '<path d="M6 14V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v9M4 12v6h16v-6M6 18v3M18 18v3M4 14h16"/>',
    restroom: '<path d="M5 3h6v9H5zM5 12h15a6 6 0 0 1-6 6h-3M11 18v3h7M16 18l2 3"/>',
    parking: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>'
  };
  const knownFeatures = new Set(place.features || []);
  const criterionFeatures = {
    entrance: [['wheelchair', isEn ? 'Wheelchair-accessible entrance' : 'ეტლით ხელმისაწვდომი შესასვლელი'], ['ramp', isEn ? 'Ramp listed' : 'პანდუსი მითითებულია']],
    interior: [['seating', isEn ? 'Wheelchair-accessible seating' : 'ეტლით ხელმისაწვდომი დასაჯდომი ადგილი'], ['path', isEn ? 'Accessible path listed' : 'ადაპტირებული ბილიკი მითითებულია']],
    restroom: [['toilet', isEn ? 'Accessible restroom' : 'ადაპტირებული საპირფარეშო']],
    parking: [['parking', isEn ? 'Accessible parking' : 'შშმ პარკინგი']]
  };
  const value = key => {
    const text = String(details[key + (isEn ? 'EN' : 'GE')] || '').trim();
    if (text) return escapePlaceDetail(text);
    const labels = (criterionFeatures[key] || []).filter(([feature]) => knownFeatures.has(feature)).map(([, label]) => label);
    return labels.length ? labels.map(escapePlaceDetail).join('<br>') : `<span class="place-details-unknown">${isEn ? 'Information is unknown.' : 'ინფორმაცია უცნობია.'}</span>`;
  };
  const features = renderPlaceAccessFeatures(place, true, window.imvSensoryPlaceHtml ? window.imvSensoryPlaceHtml(id, true) : '');
  const osmWheelchair = place.verified ? null : place.osmAccessibility?.wheelchair;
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
      if (event.key === 'Escape' && !overlay.hidden) closePlaceDetails();
    });
  }

  placeDetailsPreviousFocus = document.activeElement !== document.body ? document.activeElement
    : document.querySelector(`#place-card-${id} .place-title-open`);
  const initialCover = (typeof placeCardCovers !== 'undefined' && placeCardCovers[id]) ||
    (typeof venuePhotoUrl === 'function' ? venuePhotoUrl(place) : '');
  overlay.innerHTML = `
    <section class="place-details-panel" role="dialog" aria-modal="${window.innerWidth <= 768}" aria-label="${title}">
      <div class="place-details-top">
        <button type="button" class="place-details-back" onclick="closePlaceDetails()" aria-label="${isEn ? 'Back to places' : 'ობიექტების სიაში დაბრუნება'}">
          <span class="material-symbols-rounded" aria-hidden="true">arrow_back</span> ${isEn ? 'Back' : 'უკან'}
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
            <h2>${title}</h2>
            <p>${address || (isEn ? 'Address unknown' : 'მისამართი უცნობია')}</p>
            <div class="place-details-meta">
              <div class="place-details-verification${place.verified ? ' is-verified' : ''}">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="m23 12-2.44-2.79.34-3.69-3.61-.82L15.4 1.5 12 2.96 8.6 1.5 6.71 4.69 3.1 5.51l.34 3.69L1 12l2.44 2.8-.34 3.69 3.61.82L8.6 22.5l3.4-1.47 3.4 1.46 1.89-3.19 3.61-.82-.34-3.68L23 12zm-13 5-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"/></svg>
                <div class="place-details-verification-copy"><span>${place.verified ? (isEn ? 'Verification confirmed' : 'ვერიფიკაცია დადასტურებულია') : (isEn ? 'Verification unconfirmed' : 'ვერიფიკაცია დაუდასტურებელია')}</span></div>
              </div>
              ${rating ? `<span>${isEn ? 'Member rating' : 'მომხმარებლების შეფასება'} · ${rating}</span>` : ''}
            </div>
          </div>
          <section class="place-details-access-summary" aria-label="${isEn ? 'Accessibility summary' : 'ადაპტაციების შეჯამება'}"><h3>${isEn ? 'Accessibility' : 'ადაპტაციები'}</h3><div class="place-details-access-grid">${features}</div></section>
          <div class="place-details-actions">
            <button type="button" class="place-details-minor-action" onclick="window.imvReadPlace?.(${id},this)"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4 6 8H3v8h3l5 4V4ZM15 8a5 5 0 0 1 0 8M18 5a9 9 0 0 1 0 14"/></svg><span>${isEn ? 'Read aloud' : 'მომასმენინე'}</span></button>
            <button type="button" class="place-details-minor-action" onclick="openReviewModal(${id})"><span class="material-symbols-rounded" aria-hidden="true">rate_review</span><span>${isEn ? 'Rate' : 'შეფასება'}</span></button>
            <button type="button" class="place-details-minor-action imv-primary-route" onclick="closePlaceDetails(); startAccessibleRoute(${id})"><span class="material-symbols-rounded" aria-hidden="true">route</span><span>${isEn ? 'Route' : 'მარშრუტი'}</span></button>
            ${!isParking&&place.companionEnabled!==false?`<button type="button" class="place-details-guide-action" onclick="closePlaceDetails(); openRequestCompanionModal(${id})"><span class="material-symbols-rounded" aria-hidden="true">volunteer_activism</span>${isEn ? 'Request companion' : 'მოითხოვე მეგზური'}</button>`:''}
          </div>
          <div class="place-details-business-link">${!isParking ? `<span class="material-symbols-rounded" aria-hidden="true">business_center</span><span>${isEn ? 'Your business?' : 'თქვენი ობიექტია?'}</span>` : ''}<div class="place-details-business-actions">${!isParking ? `<a href="${isEn ? '/en/business' : '/business'}?place=${encodeURIComponent(id)}#business-form" target="_blank" rel="noopener noreferrer">${isEn ? 'Edit' : 'რედაქტირება'}</a>` : ''}<button type="button" class="place-correction-trigger" onclick="openPlaceCorrection(${id},this)">${isEn ? 'Report' : 'რეპორტი'}</button></div></div>
          <button type="button" class="public-person-action public-person-visit-place" onclick="markPublicPersonVisited(${id},this)">${isEn ? 'I have been here' : 'აქ ნამყოფი ვარ'}</button>
          <form class="place-correction-form" hidden onsubmit="submitPlaceCorrection(event,${id})">
            <h3>${isEn ? 'Report incorrect information' : 'შეგვატყობინე უზუსტობა'}</h3>
            <p class="imv-help">${isEn ? 'Tell us what needs correcting. Our team can contact you through the administration chat.' : 'მოგვწერე, რა არის შესასწორებელი. საჭიროების შემთხვევაში ადმინისტრაცია ჩატში დაგიკავშირდება.'}</p>
            <label class="imv-field"><span class="imv-field-label">${isEn ? 'What is incorrect?' : 'რა არის არასწორი?'}</span><select name="category" class="imv-input" required><option value="" selected disabled>${isEn ? 'Choose a category' : 'აირჩიე კატეგორია'}</option>${[['accessibility','ადაპტაცია','Accessibility'],['address','მისამართი / ლოკაცია','Address / location'],['hours','სამუშაო საათები','Opening hours'],['closed','ობიექტი დახურულია','Place is closed'],['other','სხვა','Other']].map(([key,ge,en])=>`<option value="${key}">${isEn?en:ge}</option>`).join('')}</select></label>
            <label class="imv-field"><span class="imv-field-label">${isEn ? 'Describe the correction' : 'აღწერე უზუსტობა'}</span><textarea name="description" class="imv-input" rows="3" minlength="10" maxlength="3000" required placeholder="${isEn ? 'What changed or needs correcting?' : 'რა შეიცვალა ან როგორ უნდა გასწორდეს?'}"></textarea></label>
            <label class="imv-field"><span class="imv-field-label">${isEn ? 'Photo (optional, up to 5 MB)' : 'ფოტო (არასავალდებულო, მაქს. 5 MB)'}</span><input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></label>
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
              ${isParking?`<div class="place-details-info-note"><span>${value('summary')} ${/^https:\/\/ms\.gov\.ge\//.test(place.sourceUrl||'')?`<a style="font:inherit" href="${escapePlaceDetail(place.sourceUrl)}" target="_blank" rel="noopener noreferrer">${isEn?'Municipal source':'მუნიციპალური წყარო'}</a>`:''}</span></div>`:''}
              <div class="place-details-criteria">${criteria.map(([key, label]) => `
                <section class="place-details-criterion" id="place-details-criterion-${key}"><div class="place-details-criterion-body"><div class="place-details-criterion-photos" data-photo-category="${key}"><div class="place-details-photo-placeholder"><span class="material-symbols-rounded" aria-hidden="true">image</span><span>${isEn ? 'No photo of this space yet' : 'ამ სივრცის ფოტო ჯერ არ არის'}</span></div></div><div class="place-details-criterion-copy"><strong class="place-details-criterion-title"><svg class="place-details-criterion-title-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${criterionIconPaths[key]}</svg><span>${label}</span></strong>${checkedAt ? `<small class="place-details-criterion-date">${isEn ? 'Information dated: ' : 'მონაცემების თარიღი: '}${escapePlaceDetail(checkedAt)}</small>` : ''}<p>${value(key)}</p><small class="place-details-photo-note" hidden>${isEn ? 'Photo shows the space; accessibility is not verified.' : 'ფოტო აჩვენებს სივრცეს; ადაპტაცია დადასტურებული არ არის.'}</small><details class="place-details-criterion-all"><summary>${isEn ? 'View all information' : 'ყველა მონაცემის ნახვა'}</summary><ul>${(criterionFeatures[key] || []).map(([feature, featureLabel]) => `<li>${escapePlaceDetail(featureLabel)}: ${knownFeatures.has(feature) ? (isEn ? 'Listed' : 'მითითებულია') : (isEn ? 'Unconfirmed' : 'დაუდასტურებელია')}</li>`).join('')}</ul><small>${isEn ? 'A photo shows the space; it does not verify accessibility.' : 'ფოტო სივრცეს აჩვენებს; ფოტო თავისთავად ადაპტაციას არ ადასტურებს.'}</small></details></div></div></section>
              `).join('')}</div>
            </section>
            <section class="place-details-tab-panel" data-tab-panel="photos" role="tabpanel" hidden>
              <h3>${isEn ? 'Place and accessibility photos' : 'ობიექტისა და ადაპტაციის ფოტოები'}</h3>
              <div id="place-details-gallery" class="place-details-gallery" data-place-id="${id}">${isEn ? 'Loading photos…' : 'ფოტოები იტვირთება…'}</div>
            </section>
            <section class="place-details-tab-panel" data-tab-panel="about" role="tabpanel" hidden>
              <h3>${isEn ? 'About this place' : 'ობიექტის შესახებ'}</h3>
              <p>${value('summary')}</p>
              <div class="place-details-about-address"><strong>${isEn ? 'Address' : 'მისამართი'}</strong><span>${address || (isEn ? 'Unknown' : 'უცნობია')}</span></div>
            </section>
          </div>
        </div>
      </div>
    </section>`;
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
  overlay.querySelector('.place-details-back').focus();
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
  if (typeof map !== 'undefined' && map && typeof map.flyTo === 'function') {
    const panelRight = overlay.querySelector('.place-details-panel').getBoundingClientRect().right;
    map.flyTo({
      center: [place.lng, place.lat],
      zoom: Math.max(map.getZoom(), 15),
      padding: window.innerWidth > 768 ? { left: Math.round(panelRight + 12), right: 0 } : { bottom: 0 },
      retainPadding: false,
      essential: true
    });
    if (typeof mapboxgl !== 'undefined' && typeof activePopup !== 'undefined') {
      activePopup = new mapboxgl.Popup({
        offset: [0, -20],
        closeButton: false,
        className: 'place-details-map-label'
      }).setLngLat([place.lng, place.lat]).setHTML(`<strong>${title}</strong>`).addTo(map);
    }
  }
}

window.openPlaceDetails = openPlaceDetails;
window.closePlaceDetails = closePlaceDetails;
