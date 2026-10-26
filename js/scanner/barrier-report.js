// ==========================================
// MANUAL BARRIER REPORTING SYSTEM
// ==========================================

function startBarrierLocationSelection() {
  showBarrierReportsPage();
}

let barrierListPage = 1;
let barrierListMode = 'all';

function showBarrierReportsPage(showSuccess = false) {
  const modal = document.getElementById('barrier-report-modal');
  if (!modal) return;
  document.getElementById('barrier-list-view').hidden = false;
  document.getElementById('barrier-form-view').hidden = true;
  document.getElementById('barrier-submit-success').hidden = !showSuccess;
  modal.classList.add('active');
  modal.querySelector('.scanner-modal-content').scrollTop = 0;
  showAllBarrierReports();
}

function startNewBarrierReport() {
  closeBarrierReportModal();
  document.getElementById('barrier-report-form')?.reset();
  removeBarrierPhoto();
  selectBarrierLocationOnMap();
}

function selectBarrierLocationOnMap() {
  window.isSelectingBarrierLocation = true;
  if (window.map) {
    window.map.getCanvas().style.cursor = 'crosshair';
  }
  const banner = document.getElementById('barrier-selection-banner');
  if (banner) {
    banner.style.display = 'flex';
  }
  if (typeof showToast === 'function') {
    showToast(currentLanguage === 'ge' ? 'დააწკაპუნეთ რუკაზე ბარიერის ადგილას' : 'Click on map to mark barrier location', 'info');
  }
}

function cancelBarrierLocationSelection() {
  window.isSelectingBarrierLocation = false;
  if (window.map) {
    window.map.getCanvas().style.cursor = '';
  }
  const banner = document.getElementById('barrier-selection-banner');
  if (banner) {
    banner.style.display = 'none';
  }
  showBarrierReportsPage();
}

function chooseBarrierLocationFromForm() {
  closeBarrierReportModal();
  selectBarrierLocationOnMap();
}

function openBarrierReportModal(lat, lng) {
  const modal = document.getElementById('barrier-report-modal');
  if (!modal) return;
  
  const latInput = document.getElementById('barrier-lat');
  const lngInput = document.getElementById('barrier-lng');
  if (latInput) latInput.value = lat ?? '';
  if (lngInput) lngInput.value = lng ?? '';

  const addrInput = document.getElementById('barrier-address');
  if (addrInput && !addrInput.value) {
    addrInput.value = (lat != null && lng != null) ? `${barrierIsEnglish() ? 'Coordinates' : 'კოორდინატები'}: ${parseFloat(lat).toFixed(5)}, ${parseFloat(lng).toFixed(5)}` : '';
  }

  document.getElementById('barrier-list-view').hidden = true;
  document.getElementById('barrier-form-view').hidden = false;
  document.getElementById('barrier-choose-location').hidden = !(lat == null || lng == null);
  modal.classList.add('active');
  modal.querySelector('.scanner-modal-content').scrollTop = 0;
}

function closeBarrierReportModal() {
  const modal = document.getElementById('barrier-report-modal');
  if (modal) modal.classList.remove('active');
  if (window.isSelectingBarrierLocation) {
    window.isSelectingBarrierLocation = false;
    if (window.map) window.map.getCanvas().style.cursor = '';
    const banner = document.getElementById('barrier-selection-banner');
    if (banner) banner.style.display = 'none';
  }
}

let barrierPhotoBase64 = '';

async function handleBarrierPhotoChange(event) {
  const file = event.target.files[0];
  if (!file) return;
  const label = document.getElementById('txt-barrier-photo-label');
  if (label) label.textContent = currentLanguage === 'en' ? 'Preparing photo...' : 'ფოტო მზადდება...';
  try {
    const optimized = typeof optimizePlacePhoto === 'function' ? await optimizePlacePhoto(file) : file;
    const photo = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Photo could not be opened'));
      reader.readAsDataURL(optimized);
    });
    barrierPhotoBase64 = photo;
    const preview = document.getElementById('barrier-photo-preview');
    const container = document.getElementById('barrier-photo-preview-container');
    if (preview) preview.src = barrierPhotoBase64;
    if (container) container.style.display = 'block';
    if (label) label.textContent = file.name;
  } catch (error) {
    removeBarrierPhoto();
    alert(currentLanguage === 'en' ? 'Could not prepare this photo. Choose another image.' : 'ფოტო ვერ მომზადდა. აირჩიეთ სხვა სურათი.');
  }
}

function removeBarrierPhoto() {
  barrierPhotoBase64 = '';
  const fileInput = document.getElementById('barrier-photo-input');
  if (fileInput) fileInput.value = '';
  const preview = document.getElementById('barrier-photo-preview');
  const container = document.getElementById('barrier-photo-preview-container');
  const label = document.getElementById('txt-barrier-photo-label');
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  
  if (preview) preview.src = '';
  if (container) container.style.display = 'none';
  if (label) label.textContent = isEn ? 'Take photo / Choose file' : 'ფოტოს გადაღება / ფაილის არჩევა';
}
window.removeBarrierPhoto = removeBarrierPhoto;

async function submitBarrierReport(event) {
  event.preventDefault();
  
  if (!barrierPhotoBase64) {
    const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
    alert(isEn ? 'Please attach a photo of the barrier.' : 'გთხოვთ ატვირთოთ ბარიერის ფოტო.');
    return;
  }
  
  const category = document.getElementById('barrier-category')?.value || 'other_barrier';
  const severity = document.querySelector('input[name="barrier-severity"]:checked')?.value || 'warning';
  const address = document.getElementById('barrier-address')?.value || '';
  const comment = document.getElementById('barrier-comment')?.value || '';
  const lat = parseFloat(document.getElementById('barrier-lat')?.value || 0);
  const lng = parseFloat(document.getElementById('barrier-lng')?.value || 0);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
    alert(currentLanguage === 'en' ? 'Please choose the barrier location on the map.' : 'გთხოვთ ბარიერის ადგილი რუკაზე მონიშნოთ.');
    return;
  }

  const payload = {
    photo: barrierPhotoBase64, category, severity, address,
    description: comment, lat, lng
  };

  const submitButton = document.getElementById('btn-barrier-submit');
  if (submitButton) submitButton.disabled = true;
  try {
    const res = await fetch('/barrier_reports.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      try {
        const ids = barrierLocalIds();
        localStorage.setItem('inclusive_map_barrier_report_ids', JSON.stringify([data.id, ...ids.filter(id => id !== data.id)].slice(0, 30)));
      } catch (_) {}
      document.getElementById('barrier-report-form')?.reset();
      removeBarrierPhoto();
      showBarrierReportsPage(true);
    } else {
      alert(data.error || (barrierIsEnglish() ? 'Error sending report' : 'შეცდომა გაგზავნისას'));
    }
  } catch (err) {
    console.error('Submit barrier failed:', err);
    alert(currentLanguage === 'ge' ? 'შეცდომა გაგზავნისას. სცადეთ ხელახლა.' : 'Error sending report. Please try again.');
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
}

let barrierListRequest = 0;

function barrierIsEnglish() {
  return typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
}

function barrierLocalIds() {
  try {
    const ids = JSON.parse(localStorage.getItem('inclusive_map_barrier_report_ids') || '[]');
    return Array.isArray(ids) ? ids.filter(id => /^[a-f0-9]{32}$/.test(id)).slice(0, 30) : [];
  } catch (_) { return []; }
}

function barrierEmptyMessage(message) {
  const node = document.createElement('div');
  node.className = 'barrier-empty';
  node.textContent = message;
  return node;
}

function renderBarrierCard(report) {
  const isEn = barrierIsEnglish();
  const categories = isEn
    ? { stairs_no_ramp: 'Stairs without ramp', blocked_path: 'Blocked path', damaged_ramp: 'Damaged ramp', broken_traffic_light: 'Acoustic traffic light', inaccessible_door: 'Inaccessible entrance', inaccessible_toilet: 'Inaccessible restroom', other_barrier: 'Other barrier' }
    : { stairs_no_ramp: 'კიბე პანდუსის გარეშე', blocked_path: 'ჩახერგილი ბილიკი', damaged_ramp: 'დაზიანებული პანდუსი', broken_traffic_light: 'ხმოვანი შუქნიშანი', inaccessible_door: 'არაადაპტირებული შესასვლელი', inaccessible_toilet: 'არაადაპტირებული საპირფარეშო', other_barrier: 'სხვა ბარიერი' };
  const statuses = isEn
    ? { pending: 'Awaiting review', verified: 'Verified', in_progress: 'In progress', resolved: 'Resolved', rejected: 'Not confirmed' }
    : { pending: 'განხილვაშია', verified: 'დადასტურებულია', in_progress: 'მუშავდება', resolved: 'მოგვარებულია', rejected: 'არ დადასტურდა' };
  const card = document.createElement('article');
  card.className = 'barrier-card';
  if (typeof report.photo_path === 'string' && /^uploads\/barriers\/[a-f0-9]{32}\.(jpg|png|webp)$/.test(report.photo_path)) {
    const photo = document.createElement('img');
    photo.src = '/' + report.photo_path;
    photo.alt = isEn ? 'Barrier photo' : 'ბარიერის ფოტო';
    photo.loading = 'lazy';
    card.appendChild(photo);
  } else {
    const placeholder = document.createElement('div');
    placeholder.className = 'barrier-card-photo';
    card.appendChild(placeholder);
  }
  const info = document.createElement('div');
  info.className = 'barrier-card-info';
  const top = document.createElement('div');
  top.className = 'barrier-card-top';
  const title = document.createElement('strong');
  title.textContent = categories[report.category] || report.category || (isEn ? 'Barrier' : 'ბარიერი');
  const badge = document.createElement('span');
  badge.className = 'barrier-card-badge';
  badge.dataset.status = report.status;
  badge.textContent = statuses[report.status] || report.status;
  top.append(title, badge);
  const address = document.createElement('address');
  address.textContent = report.address || '';
  const date = document.createElement('small');
  date.textContent = String(report.created_at || '').slice(0, 16).replace('T', ' ');
  info.append(top, address, date);
  card.appendChild(info);
  if (report.description) {
    const description = document.createElement('p');
    description.textContent = report.description;
    card.appendChild(description);
  }
  if (barrierListMode === 'mine' && report.moderator_note) {
    const note = document.createElement('p');
    note.textContent = (isEn ? 'Review note: ' : 'განხილვის შენიშვნა: ') + report.moderator_note;
    card.appendChild(note);
  }
  return card;
}

function showAllBarrierReports() {
  barrierListMode = 'all';
  barrierListPage = 1;
  document.getElementById('barrier-my-button').classList.remove('active');
  document.getElementById('barrier-my-button').textContent = barrierIsEnglish() ? 'My reports' : 'ჩემი შეტყობინებები';
  document.getElementById('barrier-list-title').textContent = barrierIsEnglish() ? 'All reports' : 'ყველა შეტყობინება';
  loadPublicBarrierReports(false);
}

async function loadPublicBarrierReports(append = false) {
  if (barrierListMode !== 'all') return;
  const panel = document.getElementById('barrier-public-list');
  const more = document.getElementById('barrier-more-button');
  const count = document.getElementById('barrier-list-count');
  const page = append ? barrierListPage + 1 : 1;
  const request = ++barrierListRequest;
  if (!append) panel.replaceChildren(barrierEmptyMessage(barrierIsEnglish() ? 'Loading reports…' : 'შეტყობინებები იტვირთება…'));
  more.hidden = true;
  try {
    const response = await fetch('/barrier_reports.php?scope=public&page=' + page, { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error('Reports unavailable');
    if (request !== barrierListRequest || barrierListMode !== 'all') return;
    if (!append) panel.replaceChildren();
    data.reports.forEach(report => panel.appendChild(renderBarrierCard(report)));
    if (!panel.children.length) panel.appendChild(barrierEmptyMessage(barrierIsEnglish() ? 'No barriers have been reported yet.' : 'ბარიერები ჯერ არავის შეუტყობინებია.'));
    barrierListPage = page;
    count.textContent = String(data.total || 0);
    more.hidden = !data.has_more;
  } catch (_) {
    if (request !== barrierListRequest) return;
    if (!append) { panel.replaceChildren(); barrierListPage = 0; }
    panel.appendChild(barrierEmptyMessage(barrierIsEnglish() ? 'Could not load reports. Please try again.' : 'შეტყობინებები ვერ ჩაიტვირთა. სცადეთ ხელახლა.'));
    more.hidden = false;
  }
}

async function showMyBarrierReports() {
  if (barrierListMode === 'mine') { showAllBarrierReports(); return; }
  barrierListMode = 'mine';
  const request = ++barrierListRequest;
  const isEn = barrierIsEnglish();
  const ids = barrierLocalIds();
  const panel = document.getElementById('barrier-public-list');
  document.getElementById('barrier-my-button').classList.add('active');
  document.getElementById('barrier-my-button').textContent = isEn ? 'All reports' : 'ყველა შეტყობინება';
  document.getElementById('barrier-list-title').textContent = isEn ? 'My reports' : 'ჩემი შეტყობინებები';
  document.getElementById('barrier-more-button').hidden = true;
  document.getElementById('barrier-list-count').textContent = '';
  panel.replaceChildren(barrierEmptyMessage(isEn ? 'Loading reports…' : 'შეტყობინებები იტვირთება…'));
  try {
    const response = await fetch('/barrier_reports.php?scope=mine&ids=' + encodeURIComponent(ids.join(',')), { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error('Reports unavailable');
    if (request !== barrierListRequest || barrierListMode !== 'mine') return;
    panel.replaceChildren();
    data.reports.forEach(report => panel.appendChild(renderBarrierCard(report)));
    document.getElementById('barrier-list-count').textContent = String(data.reports.length);
    if (!data.reports.length) panel.appendChild(barrierEmptyMessage(isEn ? 'No reports found.' : 'შეტყობინებები არ მოიძებნა.'));
  } catch (_) {
    if (request === barrierListRequest) panel.replaceChildren(barrierEmptyMessage(isEn ? 'Could not load reports. Please try again.' : 'შეტყობინებები ვერ ჩაიტვირთა. სცადეთ ხელახლა.'));
  }
}




