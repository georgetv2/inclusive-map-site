(() => {
  'use strict';
  function mount() {
    const view = document.getElementById('drawer-view-places');
    if (!view) return;
    view.classList.add('home-three-view');
    const frame = document.createElement('iframe');
    frame.className = 'home-three-frame';
    frame.title = document.documentElement.lang === 'en' ? 'Explore Inclusive Map' : 'აღმოაჩინე ინკლუზიური რუკა';
    frame.src = '/home-3-content.php' + (new URLSearchParams(location.search).get('lang') === 'en' ? '?lang=en' : '');
    view.append(frame);
    if (window.innerWidth > 768 && typeof setPlacesDrawerExpanded === 'function') setPlacesDrawerExpanded(true);
    function search() { frame.contentWindow?.postMessage({type:'home-three-search', query:(window.innerWidth > 768 ? document.getElementById('desktop-map-search-input') : document.getElementById('search-input'))?.value || ''}, location.origin); }
    document.getElementById('search-input')?.addEventListener('input', search);
    document.getElementById('desktop-map-search-input')?.addEventListener('input', search);
    frame.addEventListener('load', search);
    window.addEventListener('message', event => {
      if (event.origin !== location.origin || event.source !== frame.contentWindow || event.data?.type !== 'home-three-action') return;
      const {kind,id} = event.data;
      if (kind === 'place') {
        const place = typeof places !== 'undefined' && places.find(p => Number(p.id) === Number(id));
        if (place) { focusPlace(Number(id), place.lat, place.lng, false); openPlaceDetails(Number(id)); }
      } else if (kind === 'projects') window.openCommunityProjects?.(id ? Number(id) : undefined);
      else if (kind === 'map') togglePlacesDrawer(false);
      else if (kind === 'companion') openRequestCompanionModal(Number(id));
      else if (kind === 'volunteer') toggleVolunteerMode(true);
      else if (kind === 'assistant') toggleAiChat();
      else if (kind === 'guide') openInclusiveOnboarding();
      else if (kind === 'auth') { if (typeof currentUser !== 'undefined' && currentUser?.id) openCabinetModal(); else openAuthModal(); }
      else if (kind === 'business') window.open('/business', '_blank', 'noopener');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
