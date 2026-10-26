(function () {
  'use strict';
  let selectedProjectPreview = null;
  let projectEntries = [];
  let projectFeedBusy=false,projectFeedTimer;
  let projectPinTotal = 0;
  function scheduleProjectFeed(){clearTimeout(projectFeedTimer);projectFeedTimer=setTimeout(()=>{if(!document.hidden)window.renderCommunityProjectMarkers?.();},300);}
  setInterval(scheduleProjectFeed,15000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)scheduleProjectFeed();});
  function clearProjectMarkers() {
    (window.communityProjectMarkers || []).forEach(marker => marker.remove());
    window.communityProjectMarkers = [];
  }
  function updateProjectGroups() {
    if (window.siteConfig?.features?.projects===false || !window.map || (typeof isVolunteerMode !== 'undefined' && isVolunteerMode)) { clearProjectMarkers(); return; }
    if (projectPinTotal <= (Number.isFinite(Number(window.siteConfig?.managed_ui?.design?.cluster_threshold)) && window.siteConfig.managed_ui.design.cluster_threshold !== '' ? Number(window.siteConfig.managed_ui.design.cluster_threshold) : 200)) {
      const next = projectEntries.map(entry => entry.marker), keep = new Set(next);
      (window.communityProjectMarkers || []).forEach(marker => { if (!keep.has(marker)) marker.remove(); });
      next.forEach(marker => { if (!marker.getElement().isConnected) marker.addTo(window.map); });
      window.communityProjectMarkers = next;
      return;
    }
    const previousMarkers = new Set(window.communityProjectMarkers || []);
    window.communityProjectMarkers = [];
    const showMarker = marker => {
      if (!marker.getElement().isConnected) marker.addTo(window.map);
      window.communityProjectMarkers.push(marker);
      previousMarkers.delete(marker);
    };
    const canvas = window.map.getCanvas();
    const radius = 36;
    const cells = new Map();
    const groups = [];
    projectEntries.forEach(entry => {
      const point = window.map.project(entry.marker.getLngLat());
      if (point.x < -48 || point.y < -48 || point.x > canvas.clientWidth + 48 || point.y > canvas.clientHeight + 48) return;
      const cx = Math.floor(point.x / radius), cy = Math.floor(point.y / radius);
      let group;
      for (let x = cx - 1; x <= cx + 1 && !group; x++) {
        for (let y = cy - 1; y <= cy + 1 && !group; y++) {
          group = (cells.get(x + ',' + y) || []).find(item => Math.hypot(item.point.x - point.x, item.point.y - point.y) < radius);
        }
      }
      if (group) group.entries.push(entry);
      else {
        group = { point, entries: [entry] };
        groups.push(group);
        const key = cx + ',' + cy;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(group);
      }
    });
    groups.forEach(group => {
      if (group.entries.length === 1) {
        const marker = group.entries[0].marker;
        showMarker(marker);
        return;
      }
      const link = document.createElement('button');
      link.type = 'button';
      link.className = 'community-project-cluster';
      link.textContent = String(group.entries.length);
      link.setAttribute('aria-label', document.documentElement.lang === 'en'
        ? group.entries.length + ' projects — zoom in'
        : group.entries.length + ' პროექტი — მოახლოება');
      const bounds = new window.mapboxgl.LngLatBounds();
      let lng = 0, lat = 0;
      group.entries.forEach(entry => {
        const location = entry.marker.getLngLat();
        bounds.extend(location);
        lng += location.lng;
        lat += location.lat;
      });
      link.addEventListener('click', event => {
        event.stopPropagation();
        closeProjectPreview();
        window.communityProjectPopup?.remove();
        window.map.fitBounds(bounds, { padding: 70, maxZoom: Math.min(20, window.map.getZoom() + 3), duration: 400 });
      });
      window.communityProjectMarkers.push(new window.mapboxgl.Marker({ element: link })
        .setLngLat([lng / group.entries.length, lat / group.entries.length]).addTo(window.map));
    });
    previousMarkers.forEach(marker => marker.remove());
    if (selectedProjectPreview && !selectedProjectPreview.marker.isConnected) closeProjectPreview();
    if (window.communityProjectPopup?.isOpen() && !projectEntries.some(entry => entry.marker.getElement().isConnected
      && entry.popup === window.communityProjectPopup)) window.communityProjectPopup.remove();
  }
  window.syncCommunityProjectVisibility = function (volunteerMode) {
    if (volunteerMode) {
      clearProjectMarkers();
      closeProjectPreview();
      window.communityProjectPopup?.remove();
    } else if (projectEntries.length) updateProjectGroups();
    else {
      window.renderCommunityProjectMarkers?.();
    }
  };
  function closeProjectPreview() {
    if (!selectedProjectPreview) return;
    selectedProjectPreview.marker.classList.remove('selected');
    selectedProjectPreview.card.remove();
    selectedProjectPreview = null;
  }
  function showProjectPreview(project, marker) {
    closeProjectPreview();
    document.getElementById('mobile-place-preview')?.remove();
    const en = document.documentElement.lang === 'en';
    const card = document.createElement('article');
    card.className = 'community-project-mobile-preview';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'community-project-mobile-preview-close';
    close.setAttribute('aria-label', en ? 'Close' : 'დახურვა');
    close.textContent = '×';
    close.addEventListener('click', closeProjectPreview);
    const photo = document.createElement('button');
    photo.type = 'button';
    photo.className = 'community-project-mobile-preview-photo';
    photo.setAttribute('aria-label', en ? 'View project' : 'პროექტის ნახვა');
    if (project.photo_path) {
      const image = document.createElement('img');
      image.src = project.photo_path;
      image.alt = '';
      photo.appendChild(image);
    } else photo.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">diversity_3</span>';
    const content = document.createElement('div');
    content.className = 'community-project-mobile-preview-content';
    const status = document.createElement('span');
    status.className = 'community-project-mobile-preview-status';
    status.textContent = project.status === 'completed' ? (en ? 'Completed project' : 'დასრულებული პროექტი') : project.status === 'active' ? (en ? 'In progress' : 'მიმდინარეობს') : (en ? 'Building a team' : 'გუნდი იკრიბება');
    const title = document.createElement('h3');
    title.textContent = project.title;
    const summary = document.createElement('p');
    summary.textContent = project.summary;
    content.append(status, title, summary);
    const view = document.createElement('button');
    view.type = 'button';
    view.className = 'community-project-mobile-preview-view';
    view.textContent = en ? 'View project' : 'პროექტის ნახვა';
    const open = () => { closeProjectPreview(); window.openCommunityProjects(project.id, undefined, project.title); };
    photo.addEventListener('click', open);
    title.addEventListener('click', open);
    view.addEventListener('click', open);
    card.append(close, photo, content, view);
    document.body.appendChild(card);
    marker.classList.add('selected');
    selectedProjectPreview = { marker, card };
  }
  window.renderCommunityProjectMarkers = async function () {
    if (!window.map || typeof window.map.getBounds !== 'function' || !window.mapboxgl) return;
    if (typeof isVolunteerMode !== 'undefined' && isVolunteerMode) return;
    if(projectFeedBusy||document.hidden)return;
    const en = document.documentElement.lang === 'en';
    projectFeedBusy=true;
    try {
      const b=window.map.getBounds(),dx=(b.getEast()-b.getWest())*.15,dy=(b.getNorth()-b.getSouth())*.15;
      const bbox=[Math.max(-180,b.getWest()-dx),Math.max(-90,b.getSouth()-dy),Math.min(180,b.getEast()+dx),Math.min(90,b.getNorth()+dy)].map(v=>v.toFixed(4)).join(',');
      const data=await window.loadIncrementalFeed('/projects_api.php',{map:1,bbox},'project-map:'+bbox);
      applyProjectAvailability(!data.disabled);
      if (data.disabled) return;
      projectPinTotal = Number(data.total ?? data.rows.length);
      data.projects=data.rows;if(!data.changed&&projectEntries.length){updateProjectGroups();return;}
      if (typeof isVolunteerMode !== 'undefined' && isVolunteerMode) return;
      const previousEntries = new Map(projectEntries.map(entry => [String(entry.project.id), entry]));
      projectEntries = [];
      (data.projects || []).filter(project => project.lat !== null && project.lng !== null).forEach(project => {
        const lat = Number(project.lat), lng = Number(project.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        const signature = JSON.stringify([en, project]);
        const previous = previousEntries.get(String(project.id));
        previousEntries.delete(String(project.id));
        if (previous?.signature === signature) { projectEntries.push(previous); return; }
        if (previous) {
          if (selectedProjectPreview?.marker === previous.marker.getElement()) closeProjectPreview();
          previous.popup.remove();
          previous.marker.remove();
        }
        const link = document.createElement('button');
        link.type = 'button';
        link.className = 'community-project-pin';
        link.setAttribute('aria-label', (en ? 'Project: ' : 'პროექტი: ') + project.title);
        link.title = project.title;
        link.innerHTML = '<span class="community-project-pin-face"><span class="material-symbols-rounded" aria-hidden="true">diversity_3</span></span>';
        const content = document.createElement('div');
        content.className = 'community-project-popup-card';
        if (project.photo_path) {
          const photo = document.createElement('img');
          photo.src = project.photo_path;
          photo.alt = '';
          photo.loading = 'lazy';
          content.appendChild(photo);
        }
        const status = document.createElement('span');
        status.className = 'community-project-popup-status';
        status.textContent = project.status === 'completed' ? (en ? 'Completed project' : 'დასრულებული პროექტი') : project.status === 'active' ? (en ? 'In progress' : 'მიმდინარეობს') : (en ? 'Building a team' : 'გუნდი იკრიბება');
        const heading = document.createElement('h3');
        heading.textContent = project.title;
        const summary = document.createElement('p');
        summary.textContent = project.summary.length > 150 ? project.summary.slice(0, 150).trimEnd() + '…' : project.summary;
        const view = document.createElement('button');
        view.type = 'button';
        view.textContent = en ? 'View project' : 'პროექტის ნახვა';
        view.addEventListener('click', () => window.openCommunityProjects(project.id, undefined, project.title));
        content.append(status, heading, summary, view);
        const popup = new window.mapboxgl.Popup({ className: 'community-project-popup', offset: 22, maxWidth: '320px' }).setLngLat([lng, lat]).setDOMContent(content);
        link.addEventListener('click', event => {
          event.stopPropagation();
          if (window.innerWidth <= 768) {
            if (selectedProjectPreview?.marker === link) { closeProjectPreview(); return; }
            showProjectPreview(project, link);
            return;
          }
          if (popup.isOpen()) { popup.remove(); return; }
          if (window.communityProjectPopup) window.communityProjectPopup.remove();
          window.communityProjectPopup = popup;
          popup.addTo(window.map);
        });
        const marker = new window.mapboxgl.Marker({ element: link, anchor: 'bottom' }).setLngLat([lng, lat]);
        projectEntries.push({ project, marker, popup, signature });
      });
      previousEntries.forEach(entry => {
        if (selectedProjectPreview?.marker === entry.marker.getElement()) closeProjectPreview();
        entry.popup.remove();
        entry.marker.remove();
      });
      updateProjectGroups();
      if (!window.communityProjectPreviewMapHook) {
        window.map.on('click', closeProjectPreview);
        window.map.on('moveend', updateProjectGroups);
        window.map.on('moveend', scheduleProjectFeed);
        window.map.on('resize', updateProjectGroups);
        window.communityProjectPreviewMapHook = true;
      }
    } catch (error) { console.warn('Community project markers unavailable', error); }
    finally{projectFeedBusy=false;}
  };

  let panel;
  let previousFocus;
  let lastEventId = null;
  let eventsLoading = false;
  let projectsAvailable = null;
  function applyProjectAvailability(enabled) {
    const changed = projectsAvailable !== enabled;
    projectsAvailable = enabled;
    window.siteConfig = window.siteConfig || {};
    window.siteConfig.features = window.siteConfig.features || {};
    window.siteConfig.features.projects = enabled;
    document.documentElement.classList.toggle('projects-disabled', !enabled);
    if (!enabled) {
      closeProjects();
      closeProjectPreview();
      window.communityProjectPopup?.remove();
      clearProjectMarkers();
      projectEntries.forEach(entry => { entry.marker.remove(); entry.popup.remove(); });
      projectEntries = []; projectPinTotal = 0; lastEventId = null;
      document.querySelectorAll('[data-project-notice]').forEach(node => node.remove());
    }
    if (changed) {
      window.syncMapPinHints?.(typeof isVolunteerMode !== 'undefined' && isVolunteerMode);
      document.querySelectorAll('iframe[src*="home-3-content.php"]').forEach(frame => { if (frame.getAttribute('src')) frame.src = frame.getAttribute('src'); });
      if (enabled) scheduleProjectFeed();
    }
  }
  let nativeChat = null;
  let projectFormFocused = false;
  const projectsPrefix = document.documentElement.lang === 'en' ? '/en/projects' : '/projects';
  const projectIdFromPath = path => path.startsWith(projectsPrefix + '/') ? (path.match(/-([a-f0-9]{24})\/?$/i)?.[1] || null) : null;
  const isProjectsPath = path => path === projectsPrefix || path === projectsPrefix + '/' || !!projectIdFromPath(path);
  function projectPath(id, title) {
    if (!id) return projectsPrefix;
    const slug = String(title || 'project').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'project';
    return projectsPrefix + '/' + encodeURIComponent(slug) + '-' + id;
  }
  function updateProjectUrl(id, title) {
    const path = projectPath(id, title);
    if (location.pathname === path) return;
    history[projectIdFromPath(location.pathname) === id && id ? 'replaceState' : 'pushState'](null, '', path);
  }
  function resetProjectFormViewport() {
    projectFormFocused = false;
    document.body.classList.remove('community-project-form-typing');
    panel?.style.removeProperty('top');
    panel?.style.removeProperty('bottom');
  }
  function syncProjectFormViewport() {
    if (!projectFormFocused || !panel?.classList.contains('active') || !window.visualViewport) return;
    const viewport = window.visualViewport;
    panel.style.setProperty('top', Math.max(8, viewport.offsetTop + 8) + 'px', 'important');
    panel.style.setProperty('bottom', Math.max(8, window.innerHeight - viewport.offsetTop - viewport.height + 8) + 'px', 'important');
  }
  window.visualViewport?.addEventListener('resize', syncProjectFormViewport);
  window.visualViewport?.addEventListener('scroll', syncProjectFormViewport);
  function closeNativeChat() {
    if (!nativeChat) return;
    const chat = nativeChat;
    nativeChat = null;
    clearInterval(chat.timer);
    chat.view.remove();
    panel.classList.remove('community-project-chat-active');
    panel.classList.remove('community-project-chat-typing');
    document.body.classList.remove('community-project-chat-typing');
    panel.style.removeProperty('top');
    panel.style.removeProperty('bottom');
    panel.querySelector('iframe')?.contentWindow?.postMessage('community-projects-events', location.origin);
    refreshProjectEvents();
  }
  function syncNativeChatViewport() {
    if (!nativeChat || document.activeElement !== nativeChat.input || !window.visualViewport) return;
    const viewport = window.visualViewport;
    panel.style.setProperty('top', Math.max(8, viewport.offsetTop + 8) + 'px', 'important');
    panel.style.setProperty('bottom', Math.max(8, window.innerHeight - viewport.offsetTop - viewport.height + 8) + 'px', 'important');
  }
  window.visualViewport?.addEventListener('resize', syncNativeChatViewport);
  window.visualViewport?.addEventListener('scroll', syncNativeChatViewport);
  async function nativeChatPost(chat, body) {
    const send = () => fetch('/projects_api.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, csrf: chat.csrf }) });
    let response = await send();
    let data = await response.json();
    if (response.status === 403 && data.code === 'csrf_expired' && data.csrf) {
      chat.csrf = data.csrf;
      response = await send();
      data = await response.json();
    }
    if (!response.ok || !data.success) throw new Error(data.error || (document.documentElement.lang === 'en' ? 'The action could not be completed.' : 'მოქმედება ვერ შესრულდა.'));
    return data;
  }
  async function refreshNativeChat(chat) {
    if (nativeChat !== chat || document.visibilityState === 'hidden') return;
    if (chat.loading) { chat.pendingRefresh = true; return; }
    chat.loading = true;
    try {
      const query=new URLSearchParams({id:chat.id,delta:'1'});if(chat.detailToken)query.set('since',chat.detailToken);
      const response = await fetch('/projects_api.php?' + query, { credentials: 'same-origin', cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || (document.documentElement.lang === 'en' ? 'Could not load the chat.' : 'ჩატი ვერ ჩაიტვირთა.'));
      if (nativeChat !== chat) return;
      chat.detailToken=data.token;
      if(!data.project)return;
      const messages = data.project.messages || [];
      const key = messages.map(message => message.id).join(',');
      const changed = key !== chat.lastKey;
      if (changed) {
        const nearBottom = chat.messages.scrollHeight - chat.messages.scrollTop - chat.messages.clientHeight < 90;
        chat.messages.replaceChildren();
        if (!messages.length) {
          const empty = document.createElement('p');
          empty.className = 'community-project-chat-empty';
          empty.textContent = chat.en ? 'Start the conversation.' : 'საუბარი აქ იწყება.';
          chat.messages.appendChild(empty);
        }
        messages.forEach(message => {
          const row = document.createElement('div');
          row.className = 'community-project-chat-message' + (String(message.user_id) === String(chat.userId) ? ' own' : '');
          const author = document.createElement('span');
          author.className = 'community-project-chat-author';
          author.textContent = message.display_name + ' · ' + message.created_at;
          const bubble = document.createElement('div');
          bubble.className = 'community-project-chat-bubble';
          bubble.textContent = message.body;
          row.append(author, bubble);
          chat.messages.appendChild(row);
        });
        chat.lastKey = key;
        if (nearBottom || !chat.ready) chat.messages.scrollTop = chat.messages.scrollHeight;
      }
      chat.ready = true;
      chat.status.textContent = '';
      if (changed) {
        await nativeChatPost(chat, { action: 'events_read', id: chat.id, section: 'chat' });
        refreshProjectEvents();
      }
    } catch (error) {
      if (nativeChat === chat) chat.status.textContent = error.message;
    } finally {
      chat.loading = false;
      if (chat.pendingRefresh) { chat.pendingRefresh = false; setTimeout(() => refreshNativeChat(chat), 0); }
    }
  }
  function openNativeChat(data) {
    if (!panel?.classList.contains('active') || window.innerWidth > 768 || !data.id) return;
    closeNativeChat();
    const en = document.documentElement.lang === 'en';
    const view = document.createElement('section');
    view.className = 'community-project-chat-view';
    view.setAttribute('aria-label', en ? 'Team chat' : 'გუნდის ჩატი');
    const head = document.createElement('div');
    head.className = 'community-project-chat-head';
    const titles = document.createElement('div');
    const label = document.createElement('span');
    label.textContent = en ? 'Team chat' : 'გუნდის ჩატი';
    const title = document.createElement('h2');
    title.textContent = data.title || '';
    titles.append(label, title);
    const back = document.createElement('button');
    back.type = 'button';
    back.setAttribute('aria-label', en ? 'Return to project' : 'პროექტზე დაბრუნება');
    back.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">close</span>';
    back.addEventListener('click', closeNativeChat);
    head.append(titles, back);
    const messages = document.createElement('div');
    messages.className = 'community-project-chat-messages';
    messages.setAttribute('aria-live', 'polite');
    const status = document.createElement('div');
    status.className = 'community-project-chat-status';
    status.setAttribute('role', 'status');
    const form = document.createElement('form');
    form.className = 'community-project-chat-compose';
    const input = document.createElement('textarea');
    input.rows = 1;
    input.maxLength = 2000;
    input.required = true;
    input.placeholder = en ? 'Message your team…' : 'მიწერე გუნდს…';
    input.setAttribute('aria-label', en ? 'Message' : 'შეტყობინება');
    const send = document.createElement('button');
    send.type = 'submit';
    send.setAttribute('aria-label', en ? 'Send' : 'გაგზავნა');
    send.innerHTML = '<span class="material-symbols-rounded" aria-hidden="true">send</span>';
    form.append(input, send);
    view.append(head, messages, status, form);
    panel.appendChild(view);
    panel.classList.add('community-project-chat-active');
    const chat = { id: data.id, csrf: data.csrf, userId: data.userId, en, view, messages, status, input, lastKey: null, ready: false, loading: false, pendingRefresh: false, timer: null };
    nativeChat = chat;
    input.addEventListener('focus', () => {
      panel.classList.add('community-project-chat-typing');
      document.body.classList.add('community-project-chat-typing');
      syncNativeChatViewport();
      setTimeout(syncNativeChatViewport, 300);
    });
    input.addEventListener('blur', () => setTimeout(() => {
      if (document.activeElement !== input) {
        panel.classList.remove('community-project-chat-typing');
        document.body.classList.remove('community-project-chat-typing');
        panel.style.removeProperty('top');
        panel.style.removeProperty('bottom');
      }
    }, 100));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const body = input.value.trim();
      if (!body) return;
      send.disabled = true;
      try {
        await nativeChatPost(chat, { action: 'message', id: chat.id, body });
        input.value = '';
        chat.lastKey = null;
        await refreshNativeChat(chat);
      } catch (error) { status.textContent = error.message; }
      finally { send.disabled = false; }
    });
    refreshNativeChat(chat);
    chat.timer = setInterval(() => refreshNativeChat(chat), 4000);
  }
  function showProjectEvent(event) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'live-notification-toast';
    toast.dataset.projectNotice = '1';
    toast.style.cssText = 'background:#fff;color:#152536;border:1px solid #dce5e9;border-radius:16px;padding:14px 16px;box-shadow:0 12px 35px #14253630;pointer-events:auto;cursor:pointer;max-width:340px';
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
      const count = Number(data.unread_count) || 0;
      ['rail-projects-badge', 'dock-projects-badge'].forEach(id => {
        const badge = document.getElementById(id);
        if (!badge) return;
        badge.textContent = count > 99 ? '99+' : String(count);
        badge.style.display = count ? '' : 'none';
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
  function closeProjects(updateUrl = true) {
    if (!panel || !panel.classList.contains('active')) return;
    closeProjectPreview();
    closeNativeChat();
    resetProjectFormViewport();
    togglePlacesDrawer(false);
    panel.classList.remove('active');
    const url = new URL(location.href);
    if (updateUrl !== false && isProjectsPath(url.pathname)) {
      history.pushState(null, '', document.documentElement.lang === 'en' ? '/en' : '/');
    } else if (updateUrl !== false && url.searchParams.has('community_projects')) {
      url.searchParams.delete('community_projects');
      url.searchParams.delete('community_project');
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
    if (previousFocus && previousFocus.isConnected) previousFocus.focus();
  }
  window.openCommunityProjects = function (projectId, section, title, fromHistory = false) {
    if (window.siteConfig?.features?.projects === false) return;
    closeProjectPreview();
    closeNativeChat();
    resetProjectFormViewport();
    if (!panel) {
      const column = document.querySelector('.desktop-left-column');
      if (!column || typeof switchDrawerView !== 'function') return;
      panel = document.createElement('div');
      panel.className = 'drawer-view community-projects-view';
      panel.id = 'drawer-view-projects';
      const en = document.documentElement.lang === 'en';
      panel.innerHTML = `<div class="community-projects-mobile-header"><span class="material-symbols-rounded" aria-hidden="true">diversity_3</span><strong>${en ? 'Projects' : 'პროექტები'}</strong><button type="button" class="community-projects-close" aria-label="${en ? 'Close' : 'დახურვა'}"><span class="material-symbols-rounded" aria-hidden="true">close</span></button></div><iframe title="${en ? 'Build together — Projects' : 'შექმენი ერთად — პროექტები'}"></iframe>`;
      column.appendChild(panel);
      panel.querySelector('button').addEventListener('click', closeProjects);
    }
    previousFocus = document.activeElement;
    const params = new URLSearchParams({ embed: '1' });
    if (document.documentElement.lang === 'en') params.set('lang', 'en');
    if (projectId) params.set('project', projectId);
    if (projectId && section) params.set('section', section);
    const source = '/projects.php?' + params;
    if (projectId || panel.querySelector('iframe').getAttribute('src') !== source) panel.querySelector('iframe').src = source;
    switchDrawerView('projects', projectId || 'list');
    if (!fromHistory) updateProjectUrl(projectId, title);
    if (window.innerWidth <= 768) panel.querySelector('button').focus();
  };
  document.getElementById('drawer-main-header')?.addEventListener('click', event => {
    if (!panel?.classList.contains('active')) return;
    if (!event.target.closest('.drawer-header-close-btn:not(.drawer-header-expand-btn)')) return;
    event.preventDefault();
    event.stopPropagation();
    closeProjects();
  }, true);
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.target === '_blank') return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || (url.pathname !== '/projects.php' && !isProjectsPath(url.pathname))) return;
    event.preventDefault();
    window.openCommunityProjects(url.searchParams.get('project') || projectIdFromPath(url.pathname));
  });
  window.addEventListener('popstate', () => {
    if (isProjectsPath(location.pathname)) window.openCommunityProjects(projectIdFromPath(location.pathname), undefined, undefined, true);
    else closeProjects(false);
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeProjects(); });
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== panel?.querySelector('iframe').contentWindow) return;
    if (event.data?.type === 'community-projects-chat-open') { openNativeChat(event.data); return; }
    if (event.data?.type === 'community-projects-navigation') {
      updateProjectUrl(event.data.id || null, event.data.title || '');
      return;
    }
    if (event.data === 'community-projects-form-focus' && window.innerWidth <= 768) {
      projectFormFocused = true;
      document.body.classList.add('community-project-form-typing');
      syncProjectFormViewport();
      setTimeout(syncProjectFormViewport, 300);
      return;
    }
    if (event.data === 'community-projects-form-blur') { resetProjectFormViewport(); return; }
    if (event.data === 'community-projects-refresh') window.renderCommunityProjectMarkers();
    if (event.data === 'community-projects-events') refreshProjectEvents();
  });
  applyProjectAvailability(window.siteConfig?.features?.projects !== false);
  refreshProjectEvents();
  setInterval(refreshProjectEvents, 4000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshProjectEvents(); });
  const initial = new URLSearchParams(location.search);
  if (isProjectsPath(location.pathname)) window.addEventListener('load', () => window.openCommunityProjects(projectIdFromPath(location.pathname), undefined, undefined, true));
  else if (initial.has('community_projects')) window.addEventListener('load', () => window.openCommunityProjects(initial.get('community_project')));
})();
