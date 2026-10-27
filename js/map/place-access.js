// Match the three-state catalogue interpretation used by city statistics.
function placeAccessStatus(place, feature) {
  const profile = {wheelchair:'entrance',ramp:'ramp',toilet:'toilet',parking:'parking'};
  const google = {wheelchair:'entrance',toilet:'restroom',parking:'parking'};
  const value = place.accessProfile?.[profile[feature]], imported = place.googleAccessibility?.[google[feature]];
  const yes = (Array.isArray(place.features) && place.features.includes(feature)) || value === 'yes' || imported === true;
  const no = value === 'no' || imported === false;
  return yes && no ? 'unknown' : yes ? 'yes' : no ? 'no' : 'unknown';
}
function renderPlaceAccessFeatures(place, showLabels = false, afterPrimary = '') {
  const en = currentLanguage === 'en';
  const labels = {
    wheelchair:['ადაპტირებული შესასვლელი','Accessible entrance'], toilet:['ადაპტირებული საპირფარეშო','Accessible toilet'], parking:['შშმპ პარკინგი','Accessible parking'],
    ramp:['პანდუსი','Ramp'],seating:['ადაპტირებული დასაჯდომი','Accessible seating'],path:['ადაპტირებული ბილიკი','Accessible path'],braille:['ბრაილი','Braille']
  };
  const primary = showLabels ? ['wheelchair','ramp','toilet','parking'] : ['wheelchair','toilet','parking'];
  const features = [...primary,...(Array.isArray(place.features) ? place.features : []).filter(f=>labels[f] && !primary.includes(f))];
  return [...new Set(features)].map((feature,index)=>{
    const state = placeAccessStatus(place,feature), label = labels[feature][en ? 1 : 0];
    const status = en ? {yes:'Available',no:'Not available',unknown:'Information unknown'} : {yes:'არის',no:'არ არის',unknown:'მონაცემი უცნობია'};
    const hint = escapeCategoryText(label + ' - ' + status[state]);
    return `<button type="button" class="place-access-feature" data-access-state="${state}" data-place-access-hint="${hint}" aria-label="${hint}">${accessibilityIcon(feature,18)}${showLabels ? `<span class="place-access-label">${escapeCategoryText(label)}</span>` : ''}<span class="place-access-state" aria-hidden="true">${state === 'yes' ? '✓' : state === 'no' ? '−' : '?'}</span></button>` + (index === primary.length - 1 ? afterPrimary : '');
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
  const button=event.target.closest?.('#places-list .place-access-feature, #place-details-overlay .place-access-feature, #mobile-place-preview .place-access-feature, #drawer-saved-places-list .place-access-feature');
  if(button && event.pointerType!=='touch' && !button.contains(event.relatedTarget))showPlaceAccessHint(button);
});
document.addEventListener('pointerout',event=>{
  if(event.pointerType!=='touch' && placeAccessHintOwner?.contains(event.target) && !placeAccessHintOwner.contains(event.relatedTarget))hidePlaceAccessHint();
});
document.addEventListener('focusin',event=>{const button=event.target.closest?.('#places-list .place-access-feature, #place-details-overlay .place-access-feature, #mobile-place-preview .place-access-feature, #drawer-saved-places-list .place-access-feature');if(button)showPlaceAccessHint(button);});
document.addEventListener('focusout',event=>{if(placeAccessHintOwner?.contains(event.target))hidePlaceAccessHint();});
document.addEventListener('click',event=>{
  const button=event.target.closest?.('#places-list .place-access-feature, #place-details-overlay .place-access-feature, #mobile-place-preview .place-access-feature, #drawer-saved-places-list .place-access-feature');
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
