(() => {
  'use strict';
  const {workspace}=document.currentScript.dataset;
  let lastEventId=null,eventsLoading=false,projectsAvailable;
  function loadProjects(){
    return window.loadOptionalScript('communityProjects',workspace).then(()=>true).catch(error=>{
      console.error(error);
      if(typeof showToast==='function')showToast(document.documentElement.lang==='en'
        ? 'Projects could not load. Please try again.'
        : 'პროექტები ვერ ჩაიტვირთა. სცადე ხელახლა.','error');
      return false;
    });
  }
  const openProjects=(...args)=>loadProjects().then(loaded=>{
    if(loaded&&window.openCommunityProjects!==openProjects)return window.openCommunityProjects(...args);
  });
  window.openCommunityProjects=openProjects;
  function applyProjectAvailability(enabled){
    const changed=projectsAvailable!==enabled;
    projectsAvailable=enabled;
    const toggle=document.getElementById('map-projects-toggle');
    if(toggle){
      toggle.hidden=!enabled;
      if(!enabled)toggle.setAttribute('aria-pressed','false');
    }
    window.siteConfig ||= {};
    window.siteConfig.features ||= {};
    window.siteConfig.features.projects=enabled;
    document.documentElement.classList.toggle('projects-disabled',!enabled);
    window.applyCommunityProjectAvailability?.(enabled);
    if(changed){
      window.syncMapPinHints?.(typeof isVolunteerMode!=='undefined'&&isVolunteerMode);
      document.querySelectorAll('iframe[src*="home-3-content.php"]').forEach(frame=>{if(frame.getAttribute('src'))frame.src=frame.getAttribute('src');});
    }
  }
  const projectsPrefix = document.documentElement.lang === 'en' ? '/en/projects' : '/projects';
  const projectIdFromPath = path => path.startsWith(projectsPrefix + '/') ? (path.match(/-([a-f0-9]{24})\/?$/i)?.[1] || null) : null;
  const isProjectsPath = path => path === projectsPrefix || path === projectsPrefix + '/' || !!projectIdFromPath(path);
  function setupProjectMapToggle(){
    if(document.getElementById('map-projects-toggle')||document.body.classList.contains('v2-portal'))return;
    const button=document.createElement('button');button.type='button';button.id='map-projects-toggle';
    button.innerHTML='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m3 10v-3a6 6 0 0 0-2-4"/></svg>';
    const sync=()=>{const label=document.documentElement.lang==='en'?'Projects on the map':'პროექტები რუკაზე';button.setAttribute('aria-label',label);button.dataset.tooltip=label;button.hidden=window.siteConfig?.features?.projects===false;};sync();
    button.setAttribute('aria-pressed','false');
    button.onclick=async()=>{
      const enabled=button.getAttribute('aria-pressed')!=='true';
      button.setAttribute('aria-pressed',String(enabled));
      const loaded=await loadProjects();
      if(!loaded){button.setAttribute('aria-pressed','false');return;}
      if(button.getAttribute('aria-pressed')===String(enabled))window.setCommunityProjectPins?.(enabled);
    };
    document.body.append(button);new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setupProjectMapToggle);else setupProjectMapToggle();
  window.imvProjectPinsEnabled=false;
  function showProjectEvent(event) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'live-notification-toast';
    toast.dataset.projectNotice = '1';
    toast.style.cssText = 'background:#fff;color:#242424;border:1px solid #e3e3e3;border-radius:16px;padding:14px 16px;box-shadow:0 12px 35px #24242430;pointer-events:auto;cursor:pointer;max-width:340px';
    const title = document.createElement('strong');
    const body = document.createElement('div');
    title.textContent = event.title;
    body.textContent = event.body;
    body.style.cssText = 'font-size:13px;margin-top:5px';
    toast.append(title, body);
    toast.addEventListener('click', () => {
      window.openCommunityProjects(event.project_id, event.kind === 'message' ? 'chat' : event.kind === 'update' ? 'updates' : 'overview');
      toast.remove();
    });
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 8000);
  }
  async function refreshProjectEvents() {
    if (eventsLoading || document.visibilityState === 'hidden') return;
    eventsLoading = true;
    try {
      const response = await fetch('/projects_api.php?events=1', { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) return;
      const data = await response.json();
      if (!data.success) return;
      applyProjectAvailability(!data.disabled);
      if(data.disabled)lastEventId=null;
      const count = Number(data.unread_count) || 0;
      ['rail-projects-badge', 'dock-projects-badge'].forEach(id => {
        const badge = document.getElementById(id);
        if (!badge) return;
        const text = count > 99 ? '99+' : String(count), display = count ? '' : 'none';
        if (badge.textContent !== text) badge.textContent = text;
        if (badge.style.display !== display) badge.style.display = display;
      });
      const events = data.events || [];
      const newest = events.length ? Number(events[0].id) : 0;
      if (lastEventId !== null && newest > lastEventId) {
        events.filter(item => Number(item.id) > lastEventId).reverse().slice(-3).forEach(showProjectEvent);
      }
      lastEventId = Math.max(lastEventId || 0, newest);
    } catch (_) { /* A temporary network failure must not interrupt the map. */ }
    finally { eventsLoading = false; }
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.target === '_blank') return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || (url.pathname !== '/projects.php' && !isProjectsPath(url.pathname))) return;
    event.preventDefault();
    window.openCommunityProjects(url.searchParams.get('project') || projectIdFromPath(url.pathname));
  });
  function openFromLocation(fromHistory=false){
    const params=new URLSearchParams(location.search);
    if(isProjectsPath(location.pathname)){
      window.openCommunityProjects(projectIdFromPath(location.pathname),undefined,undefined,true);
      return true;
    }
    if(params.has('community_projects')||params.has('community_project')){
      window.openCommunityProjects(params.get('community_project'),undefined,undefined,fromHistory);
      return true;
    }
    return false;
  }
  window.communityProjectsEntry={projectsPrefix,projectIdFromPath,isProjectsPath,refreshProjectEvents,applyProjectAvailability,openFromLocation};
  window.addEventListener('popstate',()=>{
    if(window.openCommunityProjects===openProjects)openFromLocation(true);
  });
  window.addEventListener('load',()=>openFromLocation());
  applyProjectAvailability(window.siteConfig?.features?.projects!==false);
  refreshProjectEvents();
  setInterval(refreshProjectEvents,4000);
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible')refreshProjectEvents();
  });
})();
