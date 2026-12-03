(() => {
  const form = document.getElementById('business-request-form');
  if (!form) return;
  const en = document.documentElement.lang === 'en';
  const t = (ka, english) => en ? english : ka;
  const kind = document.getElementById('biz-kind');
  const searchWrap = document.getElementById('biz-place-search');
  const search = document.getElementById('biz-venue-search');
  const results = document.getElementById('biz-place-results');
  const placeId = document.getElementById('biz-place-id');
  const venue = document.getElementById('biz-venue');
  const address = document.getElementById('biz-address');
  const googleLink = document.getElementById('biz-google-link');
  const mainPhoto = document.getElementById('biz-venue-photo');
  const currentPhoto = document.getElementById('biz-current-photo');
  const note = document.getElementById('biz-request-note');
  const status = document.getElementById('business-form-status');
  const featureCards = [...form.querySelectorAll('.biz-feature')];
  let places = [];
  let covers = {};
  let loaded = false;
  let selected = null;

  const labels = {
    add: t('ობიექტის დამატება და ატვირთული ფოტოები გამოქვეყნებამდე შემოწმდება.', 'The venue and uploaded photos will be reviewed before publication.'),
    edit: t('რედაქტირების მოთხოვნა არ ნიშნავს ვერიფიკაციას. ცვლილებას ადმინისტრატორი შეამოწმებს და მხოლოდ შემდეგ გამოაქვეყნებს.', 'An edit request does not mean verification. An administrator reviews changes before publishing them.'),
    review: t('თუ წარმოდგენილი მასალა დისტანციური შემოწმებისთვის საკმარისი არ იქნება, ადგილზე ვიზიტის შესათანხმებლად დაგიკავშირდებით.', 'If the submitted material is insufficient for remote verification, we will contact you to arrange an on-site visit.')
  };

  async function loadPlaces() {
    if (loaded) return;
    results.hidden = false;
    results.textContent = t('ობიექტები იტვირთება…', 'Loading venues…');
    try {
      const [placesResponse, coversResponse] = await Promise.all([
        fetch('/api/v1/places'), fetch('/api/v1/place-photos?covers')
      ]);
      if (!placesResponse.ok || !coversResponse.ok) throw new Error();
      const [placeData, coverData] = await Promise.all([placesResponse.json(), coversResponse.json()]);
      places = Array.isArray(placeData.data) ? placeData.data : [];
      covers = coverData.covers || {};
      loaded = true;
      renderResults();
    } catch (_) {
      results.textContent = t('ობიექტები ვერ ჩაიტვირთა. სცადეთ ხელახლა.', 'Could not load venues. Please try again.');
    }
  }

  function placeName(place) { return (en ? place.titleEN || place.titleGE : place.titleGE || place.titleEN) || ''; }
  function placeAddress(place) { return (en ? place.addressEN || place.addressGE : place.addressGE || place.addressEN) || ''; }
  function renderResults() {
    const query = search.value.trim().toLocaleLowerCase();
    results.replaceChildren();
    if (query.length < 2 || selected && search.value === `${placeName(selected)} — ${placeAddress(selected)}`) {
      results.hidden = true;
      search.setAttribute('aria-expanded', 'false');
      return;
    }
    const matches = places.filter(place => `${place.titleGE || ''} ${place.titleEN || ''} ${place.addressGE || ''} ${place.addressEN || ''}`.toLocaleLowerCase().includes(query)).slice(0, 50);
    if (!matches.length) results.textContent = t('ობიექტი ვერ მოიძებნა', 'No venue found');
    for (const place of matches) {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('role', 'option');
      const name = document.createElement('strong');
      name.textContent = placeName(place);
      const location = document.createElement('small');
      location.textContent = placeAddress(place);
      button.append(name, location);
      button.addEventListener('click', () => selectPlace(place));
      results.append(button);
    }
    results.hidden = false;
    search.setAttribute('aria-expanded', 'true');
  }

  function selectPlace(place) {
    selected = place;
    placeId.value = String(place.id);
    search.value = `${placeName(place)} — ${placeAddress(place)}`;
    venue.value = placeName(place);
    address.value = placeAddress(place);
    googleLink.value = place.googleMapsLink || '';
    featureCards.forEach(card => {
      card.querySelector('input[type=checkbox]').checked = (place.features || []).includes(card.dataset.feature);
      updateFeature(card);
    });
    const cover = covers[String(place.id)];
    currentPhoto.hidden = !cover;
    if (cover) currentPhoto.querySelector('img').src = '/' + String(cover).replace(/^\/+/, '');
    results.hidden = true;
    search.setAttribute('aria-expanded', 'false');
  }

  function updateFeature(card) {
    const checked = card.querySelector('input[type=checkbox]').checked;
    card.classList.toggle('is-selected', checked);
    card.querySelector('.biz-feature-details').hidden = !checked;
    if (!checked) {
      const input = card.querySelector('input[type=file]');
      input.value = '';
      showFile(input);
    }
  }

  function updateKind() {
    selected = null;
    placeId.value = '';
    search.value = '';
    results.hidden = true;
    searchWrap.hidden = kind.value === 'add';
    currentPhoto.hidden = true;
    venue.value = '';
    address.value = '';
    googleLink.value = '';
    featureCards.forEach(card => {
      card.querySelector('input[type=checkbox]').checked = false;
      updateFeature(card);
    });
    form.querySelectorAll('input[type=file]').forEach(input => { input.value = ''; showFile(input); });
    document.getElementById('biz-photo-required').hidden = kind.value !== 'add';
    note.textContent = labels[kind.value];
    status.textContent = '';
    if (kind.value !== 'add') return loadPlaces();
  }

  function showFile(input) {
    const zone = input.closest('.biz-dropzone');
    const file = input.files[0];
    zone.classList.toggle('has-file', !!file);
    const previous = zone.querySelector('.biz-upload-previews');
    if (previous) { previous.querySelectorAll('img').forEach(img => URL.revokeObjectURL(img.src)); previous.remove(); }
    const previews = document.createElement('div'); previews.className = 'biz-upload-previews';
    for (const file of input.files) if (file.type.startsWith('image/')) {
      const preview = document.createElement('img');
      preview.className = 'biz-upload-preview';
      preview.alt = '';
      preview.src = URL.createObjectURL(file);
      previews.append(preview);
    }
    zone.prepend(previews);
    let filename = zone.querySelector('.biz-file-name');
    if (!filename) { filename = document.createElement('small'); filename.className = 'biz-file-name'; zone.append(filename); }
    filename.textContent = [...input.files].map(file => file.name).join(', ');
  }

  kind.addEventListener('change', updateKind);
  search.addEventListener('focus', loadPlaces);
  search.addEventListener('input', () => { selected = null; placeId.value = ''; renderResults(); });
  search.addEventListener('keydown', event => {
    if (event.key === 'Escape') { results.hidden = true; search.setAttribute('aria-expanded', 'false'); }
    if (event.key === 'ArrowDown') { const first = results.querySelector('button'); if (first) { event.preventDefault(); first.focus(); } }
  });
  document.addEventListener('click', event => { if (!searchWrap.contains(event.target)) results.hidden = true; });
  featureCards.forEach(card => { card.querySelector('input[type=checkbox]').addEventListener('change', () => updateFeature(card)); updateFeature(card); });
  form.querySelectorAll('.biz-dropzone').forEach(zone => {
    const input = document.getElementById(zone.dataset.input);
    zone.addEventListener('click', event => { if (event.target !== input) input.click(); });
    zone.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); input.click(); } });
    zone.addEventListener('dragover', event => { event.preventDefault(); zone.classList.add('is-dragging'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('is-dragging'));
    zone.addEventListener('drop', event => {
      event.preventDefault(); zone.classList.remove('is-dragging');
      if (event.dataTransfer.files.length) { input.files = event.dataTransfer.files; showFile(input); }
    });
    input.addEventListener('change', () => showFile(input));
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (kind.value !== 'add' && !placeId.value) { status.textContent = t('აირჩიეთ ობიექტი ჩამონათვალიდან.', 'Select a venue from the list.'); search.focus(); return; }
    if (kind.value === 'add' && !mainPhoto.files.length) { status.textContent = t('ატვირთეთ ობიექტის ფოტო.', 'Upload a venue photo.'); mainPhoto.closest('.biz-dropzone').focus(); return; }
    const chosen = featureCards.filter(card => card.querySelector('input[type=checkbox]').checked);
    if (!chosen.length) { status.textContent = t('მონიშნეთ მინიმუმ ერთი ადაპტაციის ტიპი.', 'Select at least one accessibility feature.'); return; }
    if (kind.value === 'add' || kind.value === 'edit') {
      const existing = kind.value === 'edit' && selected ? selected.features || [] : [];
      const missing = chosen.find(card => !existing.includes(card.dataset.feature) && !card.querySelector('input[type=file]').files.length);
      if (missing) { status.textContent = t('თითოეული მონიშნული ადაპტაციისთვის ატვირთეთ ფოტო.', 'Upload a photo for each selected feature.'); missing.querySelector('.biz-dropzone').focus(); return; }
    }
    for (const input of form.querySelectorAll('input[type=file]')) {
      if (input.files.length > 3) { status.textContent = t('თითო ველში მაქსიმუმ 3 ფოტო აირჩიეთ.', 'Choose up to 3 photos per field.'); return; }
      for (const file of input.files) if (file && (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024)) { status.textContent = t('ფოტო უნდა იყოს JPG, PNG ან WebP და არ აღემატებოდეს 5 MB-ს.', 'Photos must be JPG, PNG or WebP and no larger than 5 MB.'); input.closest('.biz-dropzone').focus(); return; }
    }
    const button = form.querySelector('button[type=submit]');
    button.disabled = true;
    status.textContent = t('განაცხადი იგზავნება…', 'Sending request…');
    try {
      const response = await fetch('/business-request.php', { method: 'POST', body: new FormData(form) });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || t('განაცხადი ვერ გაიგზავნა.', 'Could not send request.'));
      form.reset();
      updateKind();
      status.textContent = t('განაცხადი მიღებულია. განხილვის შემდეგ დაგიკავშირდებით.', 'Request received. We will contact you after review.');
    } catch (error) { status.textContent = error.message; }
    finally { button.disabled = false; }
  });
  const params = new URLSearchParams(location.search);
  const requestedPlaceId = Number(params.get('place'));
  const requestedKind = params.get('kind');
  if (Number.isSafeInteger(requestedPlaceId) && requestedPlaceId > 0) {
    kind.value = requestedKind === 'review' ? 'review' : 'edit';
    Promise.resolve(updateKind()).then(() => {
      const requestedPlace = places.find(place => Number(place.id) === requestedPlaceId);
      if (requestedPlace) selectPlace(requestedPlace);
    });
  } else {
    if (requestedKind === 'edit' || requestedKind === 'review') kind.value = requestedKind;
    updateKind();
  }
})();
