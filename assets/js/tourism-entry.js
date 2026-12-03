/* Keep the entry point available without loading the tourism workspace. */
(() => {
  const script = document.currentScript;
  const en = document.documentElement.lang === 'en' || location.pathname.startsWith('/en');
  const t = (ka, english) => en ? english : ka;
  const modeButton=document.createElement('button');modeButton.type='button';modeButton.className='tm-mode-toggle';
  modeButton.innerHTML='<span class="tm-mode-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9M12 3c-2.5 2.5-3.8 5.5-3.8 9s1.3 6.5 3.8 9"/></svg></span><span class="tm-mode-label">'+t('ტურიზმი','Tourism')+'</span><span class="tm-mode-switch" aria-hidden="true"><i></i></span>';
  modeButton.title=t('ტურიზმის რეჟიმი','Tourism mode');modeButton.setAttribute('aria-label',modeButton.title);modeButton.setAttribute('aria-pressed','false');

  function mountButton() {
    const row = document.getElementById('mobile-quick-controls-v2');
    const parent = innerWidth <= 768 && row ? row : document.body;
    if (modeButton.parentElement !== parent) parent.append(modeButton);
  }
  mountButton();
  const mountObserver = new MutationObserver(mountButton);
  mountObserver.observe(document.body, {childList:true});
  window.addEventListener('resize', mountButton, {passive:true});

  function loadTourism() {
    return window.loadOptionalScript('tourism', script.dataset.workspace).then(() => {
      if (window.setTourismMode === enterTourism) throw new Error('Tourism did not initialize');
      mountObserver.disconnect();
      window.removeEventListener('resize', mountButton);
    });
  }
  function onError(error) {
    console.error('Tourism:', error);
    window.showToast?.(t('ტურიზმი ვერ ჩაიტვირთა. სცადეთ ხელახლა.', 'Tourism could not load. Please retry.'), 'error');
  }
  let navigationRevision = 0;
  function enterTourism(enabled, options) {
    const revision = ++navigationRevision;
    if (!enabled || (typeof currentUser !== 'undefined' && currentUser?.role === 'volunteer')) return;
    return loadTourism().then(() => {
      if (revision === navigationRevision) window.setTourismMode(true, options);
    }).catch(onError);
  }
  window.setTourismMode = enterTourism;
  window.openTourismSavedPlan = plan => loadTourism().then(() => window.openTourismSavedPlan(plan)).catch(onError);
  modeButton.onclick = () => enterTourism(true);
  document.getElementById('rail-btn-tourism')?.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.setTourismMode(true);
  });
  document.getElementById('rail-btn-places')?.addEventListener('click', () => {
    if (window.setTourismMode === enterTourism) enterTourism(false);
  });
  if (/^\/(?:en\/)?tourism\/?$/.test(location.pathname)) enterTourism(true, {updateHistory:false});
})();
