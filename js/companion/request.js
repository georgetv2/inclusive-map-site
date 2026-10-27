function getMapboxInstance() {
  if (typeof window.map !== 'undefined' && window.map && typeof window.map.getCanvasContainer === 'function') {
    return window.map;
  }
  if (typeof map !== 'undefined' && map && typeof map.getCanvasContainer === 'function') {
    return map;
  }
  return null;
}


// Privacy helpers for unauthorized request cards
function formatVolunteerCardLocation(addressStr, isAuthorized, isGe) {
  if (!addressStr) return isGe ? 'საქართველო' : 'Georgia';
  if (isAuthorized) return addressStr;
  const lower = addressStr.toLowerCase();
  if (lower.includes('საქართველო') || lower.includes('georgia')) return isGe ? 'საქართველო' : 'Georgia';
  if (lower.includes('ბათუმ') || lower.includes('batumi')) return isGe ? 'ბათუმი' : 'Batumi';
  if (lower.includes('ქუთაის') || lower.includes('kutaisi')) return isGe ? 'ქუთაისი' : 'Kutaisi';
  if (lower.includes('რუსთავ') || lower.includes('rustavi')) return isGe ? 'რუსთავი' : 'Rustavi';
  if (lower.includes('თელავ') || lower.includes('telavi')) return isGe ? 'თელავი' : 'Telavi';
  if (lower.includes('გორი') || lower.includes('gori')) return isGe ? 'გორი' : 'Gori';
  if (lower.includes('ზუგდიდ') || lower.includes('zugdidi')) return isGe ? 'ზუგდიდი' : 'Zugdidi';
  if (lower.includes('ფოთ') || lower.includes('poti')) return isGe ? 'ფოთი' : 'Poti';
  return isGe ? 'საქართველო' : 'Georgia';
}

function formatVolunteerCardDate(dateTimeStr, isAuthorized, isGe) {
  if (!dateTimeStr) return '';
  if (isAuthorized) return dateTimeStr;

  const geMonths = ['', 'იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'];
  const enMonths = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const isoMatch = dateTimeStr.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const month = parseInt(isoMatch[2], 10);
    const day = parseInt(isoMatch[3], 10);
    return isGe ? `${day} ${geMonths[month] || month}` : `${enMonths[month] || month} ${day}`;
  }

  const slashMatch = dateTimeStr.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (slashMatch) {
    const day = parseInt(slashMatch[1], 10);
    const month = parseInt(slashMatch[2], 10);
    return isGe ? `${day} ${geMonths[month] || month}` : `${enMonths[month] || month} ${day}`;
  }

  return dateTimeStr.split('(')[0].split(' ')[0].trim();
}


function clearVolunteerMarkers() {
  if (Array.isArray(volunteerMarkers)) {
    volunteerMarkers.forEach(m => { try { if (m && typeof m.remove === 'function') m.remove(); } catch(e){} });
  }
  if (typeof volunteerMarkersMap === 'object' && volunteerMarkersMap) {
    Object.values(volunteerMarkersMap).forEach(m => { try { if (m && typeof m.remove === 'function') m.remove(); } catch(e){} });
  }
  volunteerMarkers = [];
  volunteerMarkersMap = {};
  if (typeof activeRouteLine !== 'undefined' && activeRouteLine) {
    clearActiveRoute();
  }
}
window.clearVolunteerMarkers = clearVolunteerMarkers;

// ==========================================
// VOLUNTEER & COMPANION SYSTEM HANDLERS
// ==========================================
let volunteerRequests = [];
let volunteerMarkers = [];
let volunteerMarkersMap = {};
let autocompleteTimeout = null;
let activeRouteLine = null;
let activeMeetingMarker = null;
let activeStartPopup = null;
let activeDestPopup = null;

// Open Request Companion Modal
function updateCompanionRequestModalLanguage(lang) {
  const isEn = lang === 'en';
  
  const title = document.getElementById('txt-request-modal-title');
  if (title) title.innerHTML = isEn ? '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Request a Companion Guide' : '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> მეგზურის მოთხოვნა';

  const desc = document.getElementById('txt-request-modal-desc');
  if (desc) desc.textContent = isEn 
    ? 'Fill out the request form so a volunteer can assist you in reaching and navigating this location.' 
    : 'შეავსეთ განაცხადი, რათა მოხალისე დაგეხმაროთ ამ ადგილზე მისვლასა და ადაპტაციაში.';

  const lblName = document.getElementById('lbl-req-name');
  if (lblName) lblName.textContent = isEn ? 'Your Name' : 'თქვენი სახელი';

  const nameInput = document.getElementById('req-user-name');
  if (nameInput) nameInput.placeholder = isEn ? 'e.g. Alex' : 'მაგ. გიორგი';

  const lblPhone = document.getElementById('lbl-req-phone');
  if (lblPhone) lblPhone.textContent = isEn ? 'Phone Number (for volunteer)' : 'ტელეფონის ნომერი (მოხალისისთვის)';

  const phoneInput = document.getElementById('req-user-phone');
  if (phoneInput) phoneInput.placeholder = isEn ? 'e.g. +995 599 123 456' : 'მაგ. 599 123 456';

  const lblType = document.getElementById('lbl-req-type');
  if (lblType) lblType.textContent = isEn ? 'Type of Assistance' : 'დახმარების ტიპი';

  const typeSelect = document.getElementById('req-assistance-type');
  if (typeSelect && typeSelect.options.length >= 3) {
    typeSelect.options[0].textContent = isEn ? 'Social Companion / Friendly Guide' : 'სოციალური კომპანიონი / მეგობარი';
    typeSelect.options[1].textContent = isEn ? 'Wheelchair Pushing / Mobility Support' : 'ეტლის ტარება / გადაადგილება';
    typeSelect.options[2].textContent = isEn ? 'Orientation / Visual Assistance' : 'ორიენტაცია / მხედველობის დახმარება';
  }

  const lblDate = document.getElementById('lbl-req-date');
  if (lblDate) lblDate.textContent = isEn ? 'Date' : 'თარიღი';

  const lblTime = document.getElementById('lbl-req-time');
  if (lblTime) lblTime.textContent = isEn ? 'Time' : 'დრო';

  const lblMeeting = document.getElementById('lbl-req-meeting');
  if (lblMeeting) lblMeeting.textContent = isEn ? 'Pickup Location (Where to meet you)' : 'საწყისი მისამართი (საიდან წაგიყვანოთ)';

  const meetingInput = document.getElementById('req-meeting-point');
  if (meetingInput) meetingInput.placeholder = isEn ? 'e.g. Near Rustaveli Metro' : 'მაგ. მეტრო რუსთაველთან';

  const currentLocSpan = document.getElementById('lbl-req-current-location');
  if (currentLocSpan) currentLocSpan.textContent = isEn ? 'My Location' : 'ჩემი ლოკაცია';

  const lblComment = document.getElementById('lbl-req-comment');
  if (lblComment) lblComment.textContent = isEn ? 'Additional Note / Comment (Optional)' : 'დამატებითი შენიშვნა / კომენტარი (სურვილისამებრ)';

  const commentInput = document.getElementById('req-comment');
  if (commentInput) commentInput.placeholder = isEn ? 'e.g. I have a guide dog, or need help with stairs...' : 'მაგ. მყავს გიდი ძაღლი, ან მჭირდება დახმარება კიბეზე ჩასვლისას...';

  const btnCancel = document.getElementById('btn-req-cancel');
  if (btnCancel) btnCancel.textContent = isEn ? 'Cancel' : 'გაუქმება';

  const btnSubmit = document.getElementById('btn-req-submit');
  if (btnSubmit) btnSubmit.textContent = isEn ? 'Send Request' : 'გაგზავნა';
}
window.updateCompanionRequestModalLanguage = updateCompanionRequestModalLanguage;

function updateAcceptRequestModalLanguage(lang) {
  const isEn = lang === 'en';
  
  const title = document.getElementById('txt-accept-modal-title');
  if (title) title.innerHTML = isEn ? '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Volunteer Confirmation' : '<img src="/assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> მოხალისის დადასტურება';

  const desc = document.getElementById('txt-accept-modal-desc');
  if (desc) desc.textContent = isEn 
    ? 'Check your contact details and read the guidelines before offering help.' 
    : 'დახმარების შეთავაზებამდე გადაამოწმე საკონტაქტო ინფორმაცია და გაეცანი რეკომენდაციებს.';

  const lblName = document.getElementById('lbl-vol-name');
  if (lblName) lblName.textContent = isEn ? 'Your Name' : 'თქვენი სახელი';

  const nameInput = document.getElementById('vol-name');
  if (nameInput) nameInput.placeholder = isEn ? 'e.g. Alexander' : 'მაგ. ალექსანდრე';

  const lblPhone = document.getElementById('lbl-vol-phone');
  if (lblPhone) lblPhone.textContent = isEn ? 'Contact Phone Number' : 'საკონტაქტო ტელეფონი';

  const phoneInput = document.getElementById('vol-phone');
  if (phoneInput) phoneInput.placeholder = isEn ? 'e.g. +995 599 987 654' : 'მაგ. 599 987 654';

  const lblAgree = document.getElementById('lbl-vol-agree');
  if (lblAgree) lblAgree.textContent = isEn ? 'I have read and agree to the assistance guidelines' : 'გავეცანი დახმარების წესებს და ვეთანხმები';

  const btnCancel = document.getElementById('btn-vol-cancel');
  if (btnCancel) btnCancel.textContent = isEn ? 'Cancel' : 'გაუქმება';

  const btnSubmit = document.getElementById('btn-vol-submit');
  if (btnSubmit) btnSubmit.textContent = isEn ? 'Send offer' : 'შეთავაზების გაგზავნა';
}
window.updateAcceptRequestModalLanguage = updateAcceptRequestModalLanguage;

function openRequestCompanionModal(placeId) {
  const requested=Array.isArray(places)?places.find(place=>String(place.id)===String(placeId)):null;
  if(requested&&!canRequestPlaceCompanion(requested)){window.showToast?.(currentLanguage==='en'?'Companion requests are not available for parking areas.':'პარკირების ადგილებზე მეგზურის მოთხოვნა არ არის ხელმისაწვდომი.','info');return;}
  if (!currentUser) {
    openAuthModal();
    showModalError('auth-modal', currentLanguage === 'ge' ? 'მოთხოვნის გასაგზავნად გთხოვთ ჯერ გაიაროთ ავტორიზაცია' : 'Please log in to request a guide');
    return;
  }
  
  const modal = document.getElementById('companion-request-modal');
  modal.classList.add('active');
  clearModalError('companion-request-modal');
  updateCompanionRequestModalLanguage(currentLanguage);

  if (currentUser.role !== 'requester') {
    showModalError('companion-request-modal', currentLanguage === 'ge' ? 'დახმარების მოთხოვნა შეუძლიათ მხოლოდ მომთხოვნებს' : 'Only requesters can request assistance');
    const form = document.getElementById('companion-request-form');
    form.style.opacity = '0.5';
    form.querySelectorAll('input, select, button').forEach(el => el.disabled = true);
    return;
  }
  
  const place = places.find(p => p.id === placeId);
  if (!place) return;
  
  document.getElementById('companion-request-form').dataset.imvOwner=String(currentUser.id);
  document.getElementById('req-place-id').value = place.id;
  document.getElementById('req-place-title').value = place.titleGE || place.titleEN || '';
  document.getElementById('req-lat').value = place.lat;
  document.getElementById('req-lng').value = place.lng;
  
  document.getElementById('req-user-name').value = currentUser.full_name || '';
  document.getElementById('req-user-phone').value = currentUser.phone || '';
  const wheelchairSelect = document.getElementById('req-wheelchair-type');
  const usesWheelchair = Object.prototype.hasOwnProperty.call(currentUser, 'uses_wheelchair')
    ? (currentUser.uses_wheelchair === true || currentUser.uses_wheelchair === 1 || currentUser.uses_wheelchair === '1')
    : currentUser.disability_category === 'wheelchair';
  if (wheelchairSelect) wheelchairSelect.value = usesWheelchair ? (currentUser.wheelchair_sub_type || 'manual') : 'none';
  
  document.getElementById('req-meeting-point').value = '';
  document.getElementById('req-start-lat').value = '';
  document.getElementById('req-start-lng').value = '';
  
  // Set current date & default start/end times (2 hour duration) in Asia/Tbilisi
  const tbilisiStr = new Date().toLocaleString('en-US', { timeZone: 'Asia/Tbilisi' });
  const tbilisiNow = new Date(tbilisiStr);
  const pad = n => String(n).padStart(2, '0');
  const dateStr = `${tbilisiNow.getFullYear()}-${pad(tbilisiNow.getMonth() + 1)}-${pad(tbilisiNow.getDate())}`;
  const startStr = `${pad(tbilisiNow.getHours())}:${pad(tbilisiNow.getMinutes())}`;
  
  const endObj = new Date(tbilisiNow.getTime() + 2 * 60 * 60 * 1000);
  const endStr = `${pad(endObj.getHours())}:${pad(endObj.getMinutes())}`;
  
  document.getElementById('req-date').value = dateStr;
  document.getElementById('req-time').value = startStr;
  if (document.getElementById('req-end-time')) {
    document.getElementById('req-end-time').value = endStr;
  }
  updateCompanionRequestDuration();
  initializeCompanionRequestWizard();
  window.imvRestoreFormDraft?.(document.getElementById('companion-request-form'),String(place.id));updateCompanionRequestDuration();
}

function updateCompanionRequestDuration() {
  const startTime = document.getElementById('req-time') ? document.getElementById('req-time').value : '';
  const endTime = document.getElementById('req-end-time') ? document.getElementById('req-end-time').value : '';
  const durationValEl = document.getElementById('req-duration-value');
  
  if (!startTime || !endTime || !durationValEl) return;

  const [h1, m1] = startTime.split(':').map(Number);
  const [h2, m2] = endTime.split(':').map(Number);

  let minutes1 = h1 * 60 + m1;
  let minutes2 = h2 * 60 + m2;

  if (minutes2 <= minutes1) {
    minutes2 += 24 * 60;
  }

  const diffHours = (minutes2 - minutes1) / 60;
  const roundedHours = Math.round(diffHours * 10) / 10;

  const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
  durationValEl.textContent = `${roundedHours} ${isGe ? 'საათი' : 'hours'} (${Math.round(roundedHours * 60)} ${isGe ? 'წთ' : 'min'})`;
  window.currentRequestCalculatedHours = roundedHours;
}
window.updateCompanionRequestDuration = updateCompanionRequestDuration;

function closeRequestCompanionModal() {
  const modal = document.getElementById('companion-request-modal');
  modal.classList.remove('active');
  clearModalError('companion-request-modal');
  const form = document.getElementById('companion-request-form');
  const context=String(document.getElementById('req-place-id').value||'');if(form.dataset.imvSubmitted!=='1'&&currentUser?.role==='requester'&&form.dataset.imvOwner===String(currentUser.id))window.imvSaveFormDraft?.(form,context);else window.imvClearFormDraft?.(form,context);form.dataset.imvSubmitted='0';
  form.reset();
  form.style.opacity = '1';
  form.querySelectorAll('input, select, button').forEach(el => el.disabled = false);
  hideAutocompleteDropdown();
}

async function submitCompanionRequest(event) {
  event.preventDefault();
  clearModalError('companion-request-modal');
  
  const submitBtn = document.getElementById('btn-req-submit');
  const originalText = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = currentLanguage === 'ge' ? 'იგზავნება...' : 'Sending...';

  const userName = document.getElementById('req-user-name').value.trim();
  const userPhone = document.getElementById('req-user-phone').value.trim();
  const startTime = document.getElementById('req-time').value;
  const endTime = document.getElementById('req-end-time') ? document.getElementById('req-end-time').value : '';

  const payload = {
    place_id: document.getElementById('req-place-id').value,
    place_title: document.getElementById('req-place-title').value,
    user_name: userName,
    user_phone: userPhone,
    lat: document.getElementById('req-lat').value,
    lng: document.getElementById('req-lng').value,
    meeting_point: document.getElementById('req-meeting-point').value.trim(),
    start_lat: document.getElementById('req-start-lat').value,
    start_lng: document.getElementById('req-start-lng').value,
    assistance_type: document.getElementById('req-assistance-type').value,
    date_time: document.getElementById('req-date').value + ' (' + startTime + ' - ' + endTime + ')',
    start_time: startTime,
    end_time: endTime,
    hours_calculated: window.currentRequestCalculatedHours || 1.0,
    comment: companionPreparationComment(),
    contact_method: document.getElementById('req-contact-method').value,
    communication_language: document.getElementById('req-communication-language').value,
    wheelchair_type: document.getElementById('req-wheelchair-type').value,
    adapted_vehicle: document.getElementById('req-adapted-vehicle').value,
    assistance_animal: document.getElementById('req-assistance-animal').value,
    sign_language: document.getElementById('req-sign-language').value,
    time_flexibility: document.getElementById('req-time-flexibility').value,
    urgency: document.getElementById('req-urgency').value
  };

  try {
    const res = await fetch('/submit_request.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    
    const data = await res.json();
    if (data.success) {
      document.getElementById('companion-request-form').dataset.imvSubmitted='1';
      closeRequestCompanionModal();
      showToast(currentLanguage === 'ge' ? 'მოთხოვნა წარმატებით გაიგზავნა!' : 'Request sent successfully!', 'success');
      if (document.getElementById('cabinet-modal').classList.contains('active')) {
        renderCabinet();
      }
    } else {
      throw new Error(data.error);
    }
  } catch (err) {
    console.error("Companion request failed:", err);
    showModalError('companion-request-modal', err.message || (currentLanguage === 'ge' ? 'გაგზავნა ვერ მოხერხდა' : 'Request failed'));
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalText;
  }
}

async function useCurrentLocationForStart() {
  const meetingInput = document.getElementById('req-meeting-point');
  const latInput = document.getElementById('req-start-lat');
  const lngInput = document.getElementById('req-start-lng');
  
  meetingInput.value = currentLanguage === 'ge' ? 'მისამართის დადგენა...' : 'Resolving address...';
  
  const resolveAddressAndFill = async (lat, lng) => {
    latInput.value = lat;
    lngInput.value = lng;
    const resolvedAddress = await reverseGeocode(lat, lng);
    if (resolvedAddress) {
      meetingInput.value = resolvedAddress;
    } else {
      meetingInput.value = currentLanguage === 'ge' ? 'ჩემი მიმდინარე ლოკაცია' : 'My Current Location';
    }
  };

  if (userLocation) {
    await resolveAddressAndFill(userLocation.lat, userLocation.lng);
  } else if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      async position => {
        userLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        await resolveAddressAndFill(userLocation.lat, userLocation.lng);
      },
      err => {
        console.error("Geolocation failed:", err);
        meetingInput.value = '';
        showModalError('companion-request-modal', currentLanguage === 'ge' ? 'ლოკაცია ვერ მოიძებნა. გთხოვთ ჩაწეროთ მისამართი ხელით.' : 'Location not found. Please enter address manually.');
      }
    );
  } else {
    meetingInput.value = '';
    showModalError('companion-request-modal', currentLanguage === 'ge' ? 'თქვენს ბრაუზერს არ აქვს გეოლოკაციის მხარდაჭერა.' : 'Geolocation is not supported by your browser.');
  }
}


let companionRequestStep=1;
const companionStepTitles={ge:['შეხვედრის ადგილი','დრო','დახმარების ტიპი','თქვენი საჭიროებები','კონტაქტი','გადამოწმება'],en:['Meeting place','Time','Assistance type','Your needs','Contact','Review']};
const companionShortStepTitles={ge:['ადგილი','დრო','დახმარება','საჭიროებები','კონტაქტი','შეჯამება'],en:['Place','Time','Help','Needs','Contact','Review']};
function syncCompanionRequestStepTrack(step){const en=requestWizardIsEnglish();document.querySelectorAll('#companion-request-modal .companion-step-track li').forEach(function(item){const number=Number(item.dataset.step);item.classList.toggle('is-current',number===step);item.classList.toggle('is-complete',number<step);item.querySelector('.companion-step-label').textContent=companionShortStepTitles[en?'en':'ge'][number-1];if(number===step)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current')})}
function requestWizardIsEnglish(){return(typeof currentLanguage!=='undefined'?currentLanguage:'ge')==='en'}
function requestWizardEscape(v){const e=document.createElement('div');e.textContent=v==null?'':String(v);return e.innerHTML}
function companionSelectText(id){const e=document.getElementById(id);return e&&e.options[e.selectedIndex]?e.options[e.selectedIndex].textContent.trim():''}
function companionPreparationChoices(){return [...document.querySelectorAll('#companion-request-form input[name="req-prep"]:checked')].map(input=>input.closest('label')?.querySelector('span')?.textContent.trim()).filter(Boolean)}
function companionPreparationComment(){const choices=companionPreparationChoices(),comment=document.getElementById('req-comment').value.trim();return [choices.length?(requestWizardIsEnglish()?'Please prepare for: ':'მეგზურისთვის: ')+choices.join(' · '):'',comment].filter(Boolean).join('\n')}
function initializeCompanionRequestWizard(){companionRequestStep=1;const p=document.getElementById('req-place-display'),t=document.getElementById('req-place-title');if(p&&t)p.textContent=t.value||'—';if(typeof syncAccessibilityNeedIcon==='function')syncAccessibilityNeedIcon('req-assistance-type');showCompanionRequestStep(1)}
function validateCompanionRequestStep(step){const en=requestWizardIsEnglish();let a=[];if(step===1)a=['req-meeting-point'];if(step===2)a=['req-date','req-time','req-end-time'];if(step===5)a=['req-user-name','req-user-phone'];for(const id of a){const e=document.getElementById(id);if(!e||!String(e.value||'').trim()){if(e){e.focus();e.reportValidity()}showModalError('companion-request-modal',en?'Please complete this field to continue.':'გასაგრძელებლად შეავსეთ მონიშნული ველი.');return false}}clearModalError('companion-request-modal');return true}
function changeCompanionRequestStep(d){if(d>0&&!validateCompanionRequestStep(companionRequestStep))return;companionRequestStep=Math.max(1,Math.min(6,companionRequestStep+d));showCompanionRequestStep(companionRequestStep)}
function showCompanionRequestStep(step){companionRequestStep=step;document.querySelectorAll('#companion-request-form .companion-step').forEach(function(e){e.classList.toggle('active',Number(e.dataset.requestStep)===step)});const en=requestWizardIsEnglish(),c=document.getElementById('req-step-counter'),title=document.getElementById('req-step-caption'),p=document.getElementById('req-step-progress'),b=document.getElementById('btn-req-back'),n=document.getElementById('btn-req-next'),s=document.getElementById('btn-req-submit');if(c)c.textContent=en?'Step '+step+' of 6':'ნაბიჯი '+step+' / 6';if(title)title.textContent=companionStepTitles[en?'en':'ge'][step-1];if(p)p.style.width=(step*16.6667)+'%';syncCompanionRequestStepTrack(step);if(b)b.style.visibility=step===1?'hidden':'visible';if(n)n.style.display=step===6?'none':'';if(s)s.style.display=step===6?'inline-flex':'none';if(step===6)renderCompanionRequestReview();const shell=document.querySelector('#companion-request-modal .companion-wizard-shell');if(shell)shell.scrollTo({top:0,behavior:'smooth'})}
function renderCompanionRequestReview(){const box=document.getElementById('req-review-summary');if(!box)return;const en=requestWizardIsEnglish(),rows=[['location_on',en?'Route':'მარშრუტი',document.getElementById('req-meeting-point').value+' → '+document.getElementById('req-place-title').value],['schedule',en?'Date and time':'თარიღი და დრო',document.getElementById('req-date').value+', '+document.getElementById('req-time').value+'–'+document.getElementById('req-end-time').value+' · '+companionSelectText('req-time-flexibility')],['volunteer_activism',en?'Assistance':'დახმარება',companionSelectText('req-assistance-type')],['accessibility_new',en?'Needs':'საჭიროებები',[companionSelectText('req-communication-language'),companionSelectText('req-wheelchair-type'),companionSelectText('req-adapted-vehicle'),companionSelectText('req-assistance-animal'),companionSelectText('req-sign-language')].filter(Boolean).join(' · ')],['contact_phone',en?'Contact and urgency':'კონტაქტი და პრიორიტეტი',companionSelectText('req-contact-method')+' · '+companionSelectText('req-urgency')]];const prep=companionPreparationChoices();if(prep.length)rows.push(['checklist',en?'Prepare for':'მომზადებისთვის',prep.join(' · ')]);const comment=document.getElementById('req-comment').value.trim();if(comment)rows.push(['edit_note',en?'Additional information':'დამატებითი ინფორმაცია',comment]);box.innerHTML=rows.map(function(r){return '<div class="companion-review">'+(r[0]==='accessibility_new'?accessibilityIcon('other',22):r[0]==='volunteer_activism'?(accessibilityIcon(document.getElementById('req-assistance-type').value,22)||'<span class="material-symbols-rounded" aria-hidden="true">volunteer_activism</span>'):'<span class="material-symbols-rounded" aria-hidden="true">'+r[0]+'</span>')+'<div><small>'+requestWizardEscape(r[1])+'</small><strong>'+requestWizardEscape(r[2])+'</strong></div></div>'}).join('')}
function renderRequestNeeds(req){if(!req)return'';const en=requestWizardIsEnglish(),d={contact_method:{call:['ზარი','Call'],sms:['SMS','SMS'],chat:['ჩატი','Chat']},communication_language:{ka:['ქართული','Georgian'],en:['ინგლისური','English'],ru:['რუსული','Russian'],other:['სხვა ენა','Other language']},wheelchair_type:{none:['ეტლი არ სჭირდება','No wheelchair'],manual:['მექანიკური ეტლი','Manual wheelchair'],electric:['ელექტრო ეტლი','Electric wheelchair'],scooter:['ელექტრო სკუტერი','Mobility scooter']},adapted_vehicle:{yes:['სჭირდება ადაპტ. ავტომობილი','Adapted vehicle needed'],no:['ავტომობილი არ სჭირდება','No adapted vehicle']},assistance_animal:{yes:['თან ახლავს დამხმარე ცხოველი','Assistance animal'],no:['დამხმარე ცხოველი არა','No assistance animal']},sign_language:{required:['ჟესტური ენა აუცილებელია','Sign language required'],preferred:['ჟესტური ენა სასურველია','Sign language preferred'],no:['ჟესტური ენა არ სჭირდება','No sign language']},time_flexibility:{fixed:['დრო ფიქსირებულია','Fixed time'],'30min':['დრო ±30 წთ','Time ±30 min'],'1hour':['დრო ±1 სთ','Time ±1 hour'],flexible:['დრო მოქნილია','Flexible time']},urgency:{normal:['ჩვეულებრივი','Regular'],soon:['სასწრაფო','Soon'],urgent:['გადაუდებელი','Urgent']}};const labels=[];if(req.is_tour||req.outing_plan?.details?.tourism||(req.outing_stops||[]).some(function(stop){return !!stop.tourism_id}))labels.push({text:en?'Tour':'ტური',icon:'',tour:true});Object.keys(d).forEach(function(k){const v=req[k];if(k==='communication_language'&&v){String(v).split(',').forEach(function(lang){if(d[k][lang])labels.push({text:d[k][lang][en?1:0],icon:''})});return;}if(v&&d[k][v])labels.push({text:d[k][v][en?1:0],icon:k==='sign_language'&&v!=='no'?'sign_language':k==='wheelchair_type'&&v!=='none'?'wheelchair':''})});const canOpenOuting=req.status!=='tours'&&req.outing_id&&/^[a-f0-9]{32}$/.test(req.outing_id)&&typeof currentUser!=='undefined'&&currentUser&&[String(req.requester_id),String(req.volunteer_id)].includes(String(currentUser.id));const outingLink=canOpenOuting?'<button type="button" class="outing-mission-link" onclick="openOutingPlanById(\''+req.outing_id+'\')">'+(en?'View outing plan':'გასვლის გეგმის ნახვა')+'</button>':'';if(!labels.length)return outingLink;return '<div class="companion-needs-card">'+labels.map(function(x){return '<span class="companion-need-chip'+(x.tour?' mission-tour-badge':'')+'">'+(x.tour?'<span class="material-symbols-rounded" aria-hidden="true">explore</span>':'')+(x.icon?accessibilityIcon(x.icon,14):'')+requestWizardEscape(x.text)+'</span>'}).join('')+'</div>'+outingLink}
function renderRequesterProfileNeeds(req) {
  const needs = req && req.requester_profile_needs;
  if (!needs) return '';
  const en = requestWizardIsEnglish();
  const details = [];
  const category = needs.disability_category;
  if (category === 'wheelchair') details.push({text:en ? 'Mobility support' : 'გადაადგილების მხარდაჭერა',icon:'wheelchair'});
  if (category === 'visually_impaired') {
    details.push({text:en ? 'Vision support' : 'მხედველობის მხარდაჭერა',icon:'visually_impaired'});
    const aids = { cane: [ 'თეთრი ხელჯოხი', 'White cane' ], no_cane: [ 'ხელჯოხის გარეშე', 'No cane' ], guide_dog: [ 'გიდი ძაღლი', 'Guide dog' ] };
    if (aids[needs.blind_sub_type]) details.push({text:aids[needs.blind_sub_type][en ? 1 : 0],icon:needs.blind_sub_type==='cane'?'cane':''});
  }
  if (category === 'hearing_impaired') details.push({text:en ? 'Hearing support' : 'სმენის მხარდაჭერა',icon:'hearing_impaired'});
  if (category === 'other' && needs.other_disability_text) details.push(needs.other_disability_text);
  if (needs.uses_wheelchair) {
    const types = { manual: [ 'მექანიკური ეტლი', 'Manual wheelchair' ], electric: [ 'ელექტრო ეტლი', 'Electric wheelchair' ], scooter: [ 'ელექტრო სკუტერი', 'Mobility scooter' ] };
    details.push({text:types[needs.wheelchair_sub_type]?.[en ? 1 : 0] || (en ? 'Uses a wheelchair' : 'იყენებს ეტლს'),icon:'wheelchair'});
    if (needs.wheelchair_width) details.push((en ? 'Chair width: ' : 'ეტლის სიგანე: ') + needs.wheelchair_width + (en ? ' cm' : ' სმ'));
    if (needs.wheelchair_length) details.push((en ? 'Chair length: ' : 'ეტლის სიგრძე: ') + needs.wheelchair_length + (en ? ' cm' : ' სმ'));
    if (needs.wheelchair_weight) details.push((en ? 'Chair weight: ' : 'ეტლის წონა: ') + needs.wheelchair_weight + (en ? ' kg' : ' კგ'));
    if (needs.wheelchair_max_ramp) details.push((en ? 'Maximum ramp: ' : 'პანდუსის მაქს. დახრა: ') + needs.wheelchair_max_ramp + '°');
  }
  if (!details.length && !needs.special_notes) return '';
  return '<div class="companion-needs-card" style="display:block;">'
    + '<strong style="display:block; margin-bottom:6px;">' + (en ? 'Message to the companion' : 'შეტყობინება მეგზურს') + '</strong>'
    + details.map(function(item) { return '<span class="companion-need-chip" style="display:inline-block; margin:0 5px 5px 0;">' + (item.icon ? accessibilityIcon(item.icon,14) : '') + requestWizardEscape(typeof item === 'string' ? item : item.text) + '</span>'; }).join('')
    + (needs.special_notes ? '<div style="font-size:.75rem; margin-top:5px;">' + requestWizardEscape(needs.special_notes) + '</div>' : '')
    + '</div>';
}
window.changeCompanionRequestStep=changeCompanionRequestStep;window.showCompanionRequestStep=showCompanionRequestStep;window.initializeCompanionRequestWizard=initializeCompanionRequestWizard;window.renderRequestNeeds=renderRequestNeeds;
window.renderRequesterProfileNeeds=renderRequesterProfileNeeds;
document.addEventListener('change',function(e){if(e.target&&e.target.name==='req-assistance-choice'){const s=document.getElementById('req-assistance-type');if(s)s.value=e.target.value}});
