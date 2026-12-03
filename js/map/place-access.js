function placeAccessVerificationMark(size) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="m23 12-2.44-2.79.34-3.69-3.61-.82L15.4 1.5 12 2.96 8.6 1.5 6.71 4.69 3.1 5.51l.34 3.69L1 12l2.44 2.8-.34 3.69 3.61.82L8.6 22.5l3.4-1.47 3.4 1.46 1.89-3.19 3.61-.82-.34-3.68L23 12zm-13 5-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"/></svg>`;
}

const placeAccessCategories = [
  ['entrance', 'შესასვლელი და პანდუსი', 'Entrance and ramp', 'wheelchair'],
  ['interior', 'შიდა სივრცე', 'Indoor space', 'interior'],
  ['restroom', 'სველი წერტილი', 'Restroom', 'toilet'],
  ['parking', 'პარკინგი', 'Parking', 'parking']
];
const placeAccessFields = {
  step_free: ['entrance', 'entrance', 'wheelchair'],
  ramp: ['ramp', null, 'ramp'],
  interior: ['interior', null, 'interior'],
  restroom: ['toilet', 'restroom', 'toilet'],
  parking: ['parking', 'parking', 'parking'],
  parking_exists: ['parking_exists', null, 'parking_exists'],
  seating: ['seating', 'seating', 'seating'],
  path: ['path', null, 'path']
};

function placeAccessFieldStatus(place, field) {
  const reviewed = place.verificationChecks?.[field]?.answer;
  if (reviewed === 'yes' || reviewed === 'no' || reviewed === 'unknown') return reviewed;
  if (reviewed === 'na') return 'no';
  const [profileKey, googleKey, feature] = placeAccessFields[field];
  const value = place.accessProfile?.[profileKey], imported = googleKey && place.googleAccessibility?.[googleKey];
  const yes = (Array.isArray(place.features) && place.features.includes(feature)) || value === 'yes' || imported === true ||
    (field === 'parking' && Number(place.accessibleParkingSpaces) > 0);
  const no = value === 'no' || imported === false;
  return yes && no ? 'unknown' : yes ? 'yes' : no ? 'no' : 'unknown';
}

function placeAccessStatus(place, category) {
  if (category !== 'entrance') return placeAccessFieldStatus(place, category);
  const entrance = placeAccessFieldStatus(place, 'step_free');
  const ramp = placeAccessFieldStatus(place, 'ramp');
  // A reviewed inaccessible entrance takes precedence over a ramp listed alone.
  if (place.verificationChecks?.step_free?.answer === 'no') return 'no';
  if (entrance === 'yes' || ramp === 'yes') return 'yes';
  return entrance === 'no' || ramp === 'no' ? 'no' : 'unknown';
}

function isPlaceAccessVisible(place, category) {
  return !Array.isArray(place.visibleAccess) || place.visibleAccess.includes(category);
}

function placeMatchesAccessFilter(place, feature) {
  const category = {wheelchair:'entrance', ramp:'entrance', toilet:'restroom'}[feature] || feature;
  if (placeAccessCategories.some(([key]) => key === category)) {
    return isPlaceAccessVisible(place, category) && placeAccessStatus(place, category) === 'yes';
  }
  return Array.isArray(place.features) && place.features.includes(feature);
}

function placeAccessStatusLabel(state, en = currentLanguage === 'en') {
  return (en ? {yes:'Accessible',no:'Not accessible',unknown:'Unknown'}
    : {yes:'ადაპტირებულია',no:'არაადაპტირებულია',unknown:'უცნობია'})[state];
}

function placeAccessCategoryIcon(feature, size) {
  if (feature !== 'interior') return accessibilityIcon(feature, size);
  return `<svg class="place-access-category-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 14V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v9M4 12v6h16v-6M6 18v3M18 18v3M4 14h16"/></svg>`;
}

function renderPlaceAccessFeatures(place, showLabels = false, showUnknownStatus = false) {
  const en = currentLanguage === 'en';
  return placeAccessCategories.filter(([key]) => isPlaceAccessVisible(place, key)).map(([category, ka, english, icon]) => {
    const state = placeAccessStatus(place, category);
    const label = en ? english : ka;
    const status = placeAccessStatusLabel(state, en);
    const hint = escapeCategoryText(label + ' · ' + status);
    const unknownText = showUnknownStatus && state === 'unknown'
      ? `<span class="place-access-unknown-text" aria-hidden="true">${status}</span>`
      : '';
    const labelHtml = showLabels
      ? `<span class="place-access-label">${escapeCategoryText(label)}${unknownText}</span>`
      : '';
    const stateMark = unknownText ? ''
      : `<span class="place-access-state" aria-hidden="true">${state === 'yes' ? '✓' : state === 'no' ? '−' : '?'}</span>`;
    return `<button type="button" class="place-access-feature" data-access-category="${category}" data-access-state="${state}" data-place-access-hint="${hint}" aria-label="${hint}">${placeAccessCategoryIcon(icon,18)}${labelHtml}${stateMark}</button>`;
  }).join('');
}
let placeAccessHint, placeAccessHintOwner;
function hidePlaceAccessHint() {
  if(placeAccessHint)placeAccessHint.hidden=true;
  placeAccessHintOwner?.removeAttribute('aria-describedby');placeAccessHintOwner=null;
}
function showPlaceAccessHint(button) {
  if(!placeAccessHint){
    placeAccessHint=document.createElement('div');placeAccessHint.id='place-access-hint';placeAccessHint.className='place-access-hint';placeAccessHint.setAttribute('role','tooltip');document.body.appendChild(placeAccessHint);
  }
  hidePlaceAccessHint();placeAccessHintOwner=button;button.setAttribute('aria-describedby',placeAccessHint.id);
  placeAccessHint.textContent=button.dataset.placeAccessHint;placeAccessHint.hidden=false;
  const rect=button.getBoundingClientRect(),hint=placeAccessHint.getBoundingClientRect();
  placeAccessHint.style.left=Math.max(10,Math.min(innerWidth-hint.width-10,rect.left+rect.width/2-hint.width/2))+'px';
  placeAccessHint.style.top=(rect.top>=hint.height+18 ? rect.top-hint.height-8 : Math.min(innerHeight-hint.height-10,rect.bottom+8))+'px';
}
// Delegation works for lazy-loaded cards without rescanning the page on map movement.
document.addEventListener('pointerover',event=>{
  const button=event.target.closest?.('#places-list .place-access-feature, #place-details-overlay .place-access-feature, #mobile-place-preview .place-access-feature, #drawer-saved-places-list .place-access-feature, .mission-detail-venue-access .place-access-feature, .mapboxgl-popup .place-access-feature');
  if(button && event.pointerType!=='touch' && !button.contains(event.relatedTarget))showPlaceAccessHint(button);
});
document.addEventListener('pointerout',event=>{
  if(event.pointerType!=='touch' && placeAccessHintOwner?.contains(event.target) && !placeAccessHintOwner.contains(event.relatedTarget))hidePlaceAccessHint();
});
document.addEventListener('focusin',event=>{const button=event.target.closest?.('#places-list .place-access-feature, #place-details-overlay .place-access-feature, #mobile-place-preview .place-access-feature, #drawer-saved-places-list .place-access-feature, .mission-detail-venue-access .place-access-feature, .mapboxgl-popup .place-access-feature');if(button)showPlaceAccessHint(button);});
document.addEventListener('focusout',event=>{if(placeAccessHintOwner?.contains(event.target))hidePlaceAccessHint();});
document.addEventListener('click',event=>{
  const button=event.target.closest?.('#places-list .place-access-feature, #place-details-overlay .place-access-feature, #mobile-place-preview .place-access-feature, #drawer-saved-places-list .place-access-feature, .mission-detail-venue-access .place-access-feature, .mapboxgl-popup .place-access-feature');
  if(button){event.preventDefault();event.stopImmediatePropagation();showPlaceAccessHint(button);}else hidePlaceAccessHint();
},true);
document.addEventListener('scroll',hidePlaceAccessHint,true);
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && placeAccessHint && !placeAccessHint.hidden){event.preventDefault();event.stopImmediatePropagation();hidePlaceAccessHint();}
},true);
window.addEventListener('resize',hidePlaceAccessHint);

function canRequestPlaceCompanion(place) {
  return !!place && place.category !== 'parking' && place.companionEnabled !== false;
}
window.canRequestPlaceCompanion=canRequestPlaceCompanion;
function parkingSpacesLabel(place) {
  const count=Number(place.accessibleParkingSpaces);
  return Number.isInteger(count)&&count>0?(currentLanguage==='ge'?'შშმ ადგილები: ':'Accessible spaces: ')+count:'';
}
