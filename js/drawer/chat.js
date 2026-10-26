window.imvEnsureChatTools=window.imvEnsureChatTools||async function(){if(window.imvChatSend)return;if(!window.imvChatToolsLoading)window.imvChatToolsLoading=new Promise((resolve,reject)=>{if(!document.querySelector('link[href*="interface-refinements.css"]')){const css=document.createElement('link');css.rel='stylesheet';css.href='/assets/css/interface-refinements.css?v=20261018-1';document.head.append(css);}const script=document.createElement('script');script.src='/assets/js/interface-refinements.js?v=20261018-1';script.onload=resolve;script.onerror=()=>{window.imvChatToolsLoading=null;reject(Error('Chat tools could not load. Refresh and retry.'));};document.head.append(script);});await window.imvChatToolsLoading;};
/**
 * -------------------------------------------------------------
 * Messages & Live Chat Controller for Native Left Drawer
 * -------------------------------------------------------------
 */

let activeDrawerChatRequestId = null;
let drawerChatPollingInterval = null;
let drawerChatMessagesSeenCount = 0;

/**
 * Loads and renders the list of active conversations in drawer
 */
async function loadDrawerChatList(more = false) {
  const feedKey="loadDrawerChatList";
  if(!more)window[feedKey+"Limit"]=30;else window[feedKey+"Limit"]+=30;
  if (typeof currentUser === 'undefined' || !currentUser || !currentUser.id) {
    switchDrawerView('auth');
    return;
  }

  // Clear active thread polling if any
  if (drawerChatPollingInterval) {
    clearInterval(drawerChatPollingInterval);
    drawerChatPollingInterval = null;
  }
  activeDrawerChatRequestId = null;

  const listSubview = document.getElementById('drawer-chat-list-subview');
  const threadSubview = document.getElementById('drawer-chat-thread-subview');
  const container = document.getElementById('drawer-chat-list-items');

  if (listSubview) listSubview.style.display = 'flex';
  if (threadSubview) threadSubview.style.display = 'none';

  if (!container) return;
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  container.innerHTML = `
    <div style="text-align: center; padding: 30px 20px; color: var(--text-light); font-family: var(--font-firago);">
      <div class="map-spinner" style="width: 24px; height: 24px; border: 2px solid rgba(2, 105, 153, 0.15); border-top-color: var(--primary); border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 10px auto;"></div>
      <span style="font-size: 0.82rem;">${isEn ? 'Loading conversations...' : 'ჩატები იტვირთება...'}</span>
    </div>
  `;

  try {
    const feed=await window.loadIncrementalFeed('/get_requests.php',{feed:'chat',limit:window[feedKey+'Limit']},feedKey);
    const groupData=await(await fetch('/chat.php?group_list=1',{cache:'no-store'})).json();
    const groups=groupData.success?groupData.chats:[],groupRequests=new Set(groups.map(chat=>String(chat.group_request_id)));
    const requests=[...feed.rows.filter(chat=>!groupRequests.has(String(chat.id))),...groups];
    updateChatUnreadFromRequests(requests);

    const activeChats = requests.filter(r => ['offered', 'accepted', 'completed'].includes(r.status) &&
      (r.is_group_chat || (String(r.requester_id) === String(currentUser.id)) || (String(r.volunteer_id) === String(currentUser.id)))
    );

    if (activeChats.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 40px 20px; color: var(--text-light); font-family: var(--font-firago); background: #ffffff; border-radius: 18px; border: 1.5px dashed var(--border, #e2e8f0); margin-top: 10px;">
          <div style="margin-bottom: 10px;"><span class="material-symbols-rounded" style="font-size: 40px; color: #94a3b8;">chat</span></div>
          <div style="font-size: 0.92rem; font-weight: 700; color: var(--heading); margin-bottom: 6px;">
            ${isEn ? 'No Active Conversations' : 'აქტიური მიმოწერა არ გაქვთ'}
          </div>
          <div style="font-size: 0.78rem; line-height: 1.45; color: #64748b;">
            ${isEn ? 'Active chats appear here once a companion request is accepted and confirmed.' : 'ჩატი ხელმისაწვდომი გახდება მაშინ, როდესაც მოხალისე დაადასტურებს მეგზურობის მოთხოვნას.'}
          </div>
        </div>
      `;
      return;
    }

    // Sort chats by latest activity (last message timestamp, fallback to request creation time)
    activeChats.sort((a, b) => {
      if(a.is_admin_chat||b.is_admin_chat)return Number(!!b.is_admin_chat)-Number(!!a.is_admin_chat);
      const aTime = a.last_message ? a.last_message.timestamp : (a.timestamp || 0);
      const bTime = b.last_message ? b.last_message.timestamp : (b.timestamp || 0);
      return bTime - aTime;
    });

    let html = '';
    activeChats.forEach(chat => {
      if(chat.is_admin_chat){html+=acCard(chat,true);return;}
      const isRequesterRole = currentUser.role === 'requester' || (!currentUser.is_volunteer && currentUser.role !== 'volunteer');
      const otherName = chat.is_group_chat ? (isEn?'Mission group chat':'მისიის ჯგუფური ჩატი') : ((isRequesterRole && chat.volunteer_name) ? chat.volunteer_name : (chat.user_name || (isEn ? 'User' : 'მომხმარებელი')));
      const otherAvatar = (isRequesterRole && chat.volunteer_avatar) ? chat.volunteer_avatar : (chat.user_avatar || 'https://www.w3schools.com/howto/img_avatar.png');
      const otherLastActive = isRequesterRole ? chat.volunteer_last_active : chat.user_last_active;
      const statusText = chat.is_group_chat ? chat.group_participants.length+' '+(isEn?'participants':'მონაწილე') : formatDrawerActivityStatus(otherLastActive);

      // Read / Unread status check
      const lastMsg = chat.last_message;
      const isUnread = isChatUnread(chat);

      const msgPreview = lastMsg
        ? (lastMsg.message ? lastMsg.message : (isEn ? 'Photo' : 'ფოტო'))
        : (isEn ? 'No messages yet' : 'საუბარი ჯერ არ დაწყებულა');
      const truncatedPreview = msgPreview.length > 34 ? msgPreview.substring(0, 34) + '...' : msgPreview;
      const safeOtherName = escapeMissionHtml(otherName);
      const safePlaceTitle = escapeMissionHtml(chat.place_title || '');
      const safeComment = escapeMissionHtml(chat.comment || '');

      html += `
        <div class="drawer-chat-card ${isUnread ? 'unread' : ''}" onclick="openDrawerChatThread('${chat.id}', '${safeOtherName.replace(/'/g, "\\'")}', '${safePlaceTitle.replace(/'/g, "\\'")}', '${otherAvatar}', '${safeComment.replace(/'/g, "\\'")}')">
          <div style="position: relative; flex-shrink: 0;">
            <img src="${otherAvatar}" class="drawer-chat-card-avatar" alt="${safeOtherName}" onerror="this.src='https://www.w3schools.com/howto/img_avatar.png';">
            <span style="position: absolute; bottom: 0; right: 0; width: 10px; height: 10px; border-radius: 50%; background-color: #22c55e; border: 2px solid #ffffff;"></span>
          </div>
          <div class="drawer-chat-card-info">
            <div class="drawer-chat-card-top">
              <span class="drawer-chat-card-name">${safeOtherName}</span>
              ${safePlaceTitle ? `<span class="drawer-chat-card-place" title="${safePlaceTitle}"><span class="material-symbols-rounded" style="font-size: 13px; vertical-align: middle; margin-right: 2px;">location_on</span> ${safePlaceTitle}</span>` : ''}
            </div>
            <div class="drawer-chat-card-bottom">
              <span class="drawer-chat-card-msg">${truncatedPreview}</span>
              <span style="font-size: 0.68rem; color: #94a3b8; white-space: nowrap; flex-shrink: 0;">${statusText}</span>
              ${isUnread ? '<span style="width: 8px; height: 8px; border-radius: 50%; background-color: var(--primary); box-shadow: 0 0 6px var(--primary); flex-shrink: 0;"></span>' : ''}
            </div>
          </div>
        </div>
      `;
    });

    container.innerHTML = html;
    window.attachFeedMore(container,feed.has_more,()=>loadDrawerChatList(true));
  } catch (err) {
    console.error('Error loading drawer chat list:', err);
    container.innerHTML = `
      <div style="text-align: center; padding: 20px; color: #ef4444; font-size: 0.8rem;">
        ${isEn ? 'Failed to load conversations.' : 'ჩატების ჩატვირთვა ვერ მოხერხდა.'}
      </div>
    `;
  }
}
window.loadDrawerChatList = loadDrawerChatList;

/**
 * Returns from Chat Thread sub-view back to Conversations List
 */
function backToDrawerChatList() {
  if (drawerChatPollingInterval) {
    clearInterval(drawerChatPollingInterval);
    drawerChatPollingInterval = null;
  }
  activeDrawerChatRequestId = null;

  const listSubview = document.getElementById('drawer-chat-list-subview');
  const threadSubview = document.getElementById('drawer-chat-thread-subview');
  if (listSubview) listSubview.style.display = 'flex';
  if (threadSubview) threadSubview.style.display = 'none';

  loadDrawerChatList();
}
window.backToDrawerChatList = backToDrawerChatList;

/**
 * Opens a specific chat conversation thread directly inside the Drawer
 */
async function openDrawerChatThread(requestId, partnerName, placeTitle, partnerAvatar, noteText) {
  if (typeof currentUser === 'undefined' || !currentUser || !currentUser.id) {
    switchDrawerView('auth');
    return;
  }

  if (requestId!=='administration' && !String(requestId).startsWith('friend:') && !String(requestId).startsWith('group:')) {
    try {const data=await(await fetch('/chat.php?group_for='+encodeURIComponent(requestId),{cache:'no-store'})).json();if(data.success&&data.group){requestId=data.group.id;placeTitle=data.group.place_title;noteText='';}}catch(error){}
  }
  activeDrawerChatRequestId = requestId;
  window.imvRestoreChatDraft?.('drawer-chat-input',activeDrawerChatRequestId);
  acComposer('drawer-chat-composer',requestId==='administration');
  if(requestId==='administration'){partnerName=acText('ადმინისტრაცია','Administration');partnerAvatar='/android-chrome-192x192.png';}
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  // Switch subviews
  const listSubview = document.getElementById('drawer-chat-list-subview');
  const threadSubview = document.getElementById('drawer-chat-thread-subview');
  if (listSubview) listSubview.style.display = 'none';
  if (threadSubview) threadSubview.style.display = 'flex';

  // Update header elements
  const avatarEl = document.getElementById('drawer-thread-avatar');
  const nameEl = document.getElementById('drawer-thread-name');
  const placeBadgeEl = document.getElementById('drawer-thread-place-badge');
  const placeNameEl = document.getElementById('drawer-thread-place-name');
  const noteBannerEl = document.getElementById('drawer-thread-note-banner');
  const noteTextEl = document.getElementById('drawer-thread-note-text');

  if (avatarEl) avatarEl.src = partnerAvatar || 'https://www.w3schools.com/howto/img_avatar.png';
  const statusEl=document.getElementById('drawer-thread-status');if(statusEl)statusEl.textContent=requestId==='administration'?acText('ოფიციალური შეტყობინებები','Official announcements'):acText('აქტიური','Active');
  if (nameEl) nameEl.textContent = String(requestId).startsWith('group:') ? (isEn?'Mission group chat':'მისიის ჯგუფური ჩატი') : (partnerName || (isEn ? 'Companion' : 'მეგზური'));
  document.getElementById('drawer-group-participants')?.remove();
  if(String(requestId).startsWith('group:')&&nameEl){const roster=document.createElement('small');roster.id='drawer-group-participants';roster.style.cssText='display:block;font-size:11px;line-height:1.5;color:var(--text-light);overflow-wrap:anywhere;';nameEl.after(roster);}

  if (placeTitle) {
    if (placeNameEl) placeNameEl.textContent = placeTitle;
    if (placeBadgeEl) placeBadgeEl.style.display = 'inline-flex';
  } else {
    if (placeBadgeEl) placeBadgeEl.style.display = 'none';
  }

  if (noteText) {
    if (noteTextEl) noteTextEl.textContent = noteText;
    if (noteBannerEl) noteBannerEl.style.display = 'flex';
  } else {
    if (noteBannerEl) noteBannerEl.style.display = 'none';
  }

  const container = document.getElementById('drawer-chat-messages-body');
  if (container) {
    container.innerHTML = `
      <div style="text-align: center; padding: 40px 20px; color: var(--text-light); font-family: var(--font-firago);">
        <div class="map-spinner" style="width: 22px; height: 22px; border: 2px solid rgba(2, 105, 153, 0.15); border-top-color: var(--primary); border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 8px auto;"></div>
        <span style="font-size: 0.8rem;">${isEn ? 'Loading messages...' : 'შეტყობინებები იტვირთება...'}</span>
      </div>
    `;
  }

  // Load messages immediately
  loadDrawerChatMessages(true);

  // Setup 3s polling
  if (drawerChatPollingInterval) clearInterval(drawerChatPollingInterval);
  drawerChatPollingInterval = setInterval(() => {
    if(!document.hidden)loadDrawerChatMessages(false);
  }, 3000);

  // Focus input
  setTimeout(() => {
    const input = document.getElementById('drawer-chat-input');
    if (input && requestId!=='administration') input.focus();
  }, 100);
}
window.openDrawerChatThread = openDrawerChatThread;

/**
 * Opens drawer chat thread by requestId alone (queries requests database)
 */
async function openDrawerChatThreadById(requestId) {
  if(requestId==='administration'){await openDrawerChatThread(requestId,'','','','');return;}
  if (typeof currentUser === 'undefined' || !currentUser || !currentUser.id) {
    switchDrawerView('auth');
    return;
  }

  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  try {
    const res = await fetch('/get_requests.php?feed=detail&id='+encodeURIComponent(requestId));
    const data = await res.json();
    const req = data.request;
    if (req) {
      const isRequesterRole = currentUser.role === 'requester' || (!currentUser.is_volunteer && currentUser.role !== 'volunteer');
      const otherName = (isRequesterRole && req.volunteer_name) ? req.volunteer_name : (req.user_name || (isEn ? 'User' : 'მომხმარებელი'));
      const otherAvatar = (isRequesterRole && req.volunteer_avatar) ? req.volunteer_avatar : (req.user_avatar || 'https://www.w3schools.com/howto/img_avatar.png');
      openDrawerChatThread(req.id, otherName, req.place_title, otherAvatar, req.comment);
    } else {
      openDrawerChatThread(requestId, isEn ? 'Companion' : 'მეგზური', '', '', '');
    }
  } catch (err) {
    console.error('Error opening chat thread by id:', err);
    openDrawerChatThread(requestId, isEn ? 'Companion' : 'მეგზური', '', '', '');
  }
}
window.openDrawerChatThreadById = openDrawerChatThreadById;

/**
 * Loads messages for the active drawer chat thread
 */
async function loadDrawerChatMessages(scrollToBottom = false) {
  if (!activeDrawerChatRequestId) return;

  const container = document.getElementById('drawer-chat-messages-body');
  if (!container) return;
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  try {
    const loadedId=activeDrawerChatRequestId;
    const data=await window.loadIncrementalFeed('/chat.php',{request_id:loadedId,delta:1,lang:currentLanguage},'drawer-thread:'+loadedId);
    if(loadedId!==activeDrawerChatRequestId)return;data.messages=data.rows;
    const roster=document.getElementById('drawer-group-participants');if(roster&&data.group_participants)roster.textContent=data.group_participants.join(' · ');
    if(!data.changed&&!scrollToBottom)return;

    if (data.success) {
      if (data.messages.length === 0) {
        container.innerHTML = `
          <div style="text-align: center; padding: 40px 16px; color: #64748b; font-family: var(--font-firago); font-size: 0.84rem; background: #ffffff; border-radius: 14px; border: 1px solid var(--border, #e2e8f0); margin: 20px 0;">
            <div style="margin-bottom: 6px;"><span class="material-symbols-rounded" style="font-size: 36px; color: #eab308;">waving_hand</span></div>
            <div style="font-weight: 700; color: var(--heading); margin-bottom: 4px;">
              ${isEn ? 'Say hello!' : 'მიესალმეთ ერთმანეთს ჩატში!'}
            </div>
            <div style="font-size: 0.76rem; color: #94a3b8;">
              ${isEn ? 'Discuss meeting place, arrival time, and accessibility needs.' : 'შეათანხმეთ შეხვედრის ადგილი, დრო და დამატებითი დეტალები.'}
            </div>
          </div>
        `;
        return;
      }

      let html = '';
      data.messages.forEach(msg => {
        if(msg.kind==='admin_announcement'){html+=acAnnouncement(msg);return;}
        if(msg.kind==='companion_event'){
          const label=msg.event_type==='offered'?(isEn?'Volunteer offered help':'მეგზურმა დახმარება შემოგთავაზათ'):(isEn?'Volunteer help confirmed':'მეგზურის დახმარება დადასტურდა'),missionId=msg.mission_id||msg.request_id;
          html+=`<article class="chat-companion-event"><small>${isEn?'Companion request':'მეგზურობის განაცხადი'}</small><a href="/?mission=${encodeURIComponent(missionId)}" data-mission-link="${escapeMissionHtml(missionId)}"><strong>${label}${msg.request_code?' · '+escapeMissionHtml(msg.request_code):''}</strong></a><span>${escapeMissionHtml(msg.place_title||'')}</span></article>`;return;
        }
        const isMe = msg.sender_id === currentUser.id;
        const timeStr = new Date(msg.timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const safeSender = escapeMissionHtml(msg.sender_name || '');
        const safeText = escapeMissionHtml(msg.message || '');
        const imgHtml = msg.image_url 
          ? `<img src="${msg.image_url}" class="drawer-chat-photo-preview" onclick="window.open('${msg.image_url}', '_blank')" alt="Photo" title="${isEn ? 'Click to view full size' : 'სრულად ნახვა'}">` 
          : '';

        html += `
          <div class="drawer-chat-msg-row ${isMe ? 'outgoing' : 'incoming'}">
            <div class="drawer-chat-bubble">
              ${!isMe ? `<div style="font-weight: 700; font-size: 0.72rem; margin-bottom: 3px; opacity: 0.85;">${safeSender}</div>` : ''}
              ${imgHtml}
              ${safeText ? `<div style="white-space:pre-wrap;overflow-wrap:anywhere">${safeText}</div>` : ''}
              <div class="drawer-chat-time" style="${isMe ? 'color: rgba(255,255,255,0.75); text-align: right;' : ''}">${timeStr}</div>
            </div>
          </div>
        `;
      });

      const oldScroll=container.scrollTop,nearBottom=container.scrollHeight-container.clientHeight-oldScroll<80;
      container.innerHTML = html;

      if (data.messages.length > 0) {
        const latestByRequest=new Map();data.messages.forEach(msg=>latestByRequest.set(msg.request_id,msg));
        await Promise.all([...latestByRequest].map(([requestId,msg])=>markChatRead(requestId,msg)));
      }

      if (scrollToBottom || nearBottom) {
        container.scrollTop = container.scrollHeight;
      }
      if(!scrollToBottom&&!nearBottom){container.scrollTop=oldScroll;window.imvChatNewMessages?.(container,Math.max(0,data.messages.length-drawerChatMessagesSeenCount));}
      drawerChatMessagesSeenCount = data.messages.length;
    }
  } catch (err) {
    console.error('Failed to load drawer chat messages:', err);
  }
}
window.loadDrawerChatMessages = loadDrawerChatMessages;

/**
 * Sends a message from the drawer chat composer
 */
async function sendDrawerChatMessage(event, customImageUrl = null) {
  event?.preventDefault();if(!activeDrawerChatRequestId)return;
  await window.imvEnsureChatTools();
  return window.imvChatSend({inputId:'drawer-chat-input',requestId:activeDrawerChatRequestId,imageUrl:customImageUrl,load:loadDrawerChatMessages,isCurrent:()=>activeDrawerChatRequestId});
}
window.sendDrawerChatMessage = sendDrawerChatMessage;

/**
 * Handles photo upload from drawer composer
 */
async function handleDrawerChatPhotoUpload(event) {window.imvChatPickPhoto(event,'drawer-chat-input',activeDrawerChatRequestId);}
window.handleDrawerChatPhotoUpload = handleDrawerChatPhotoUpload;

/**
 * Format activity status helper for chat list
 */
function formatDrawerActivityStatus(lastActiveTimestamp) {
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  if (!lastActiveTimestamp) {
    return isEn ? 'offline' : 'ხაზგარეშე';
  }
  const now = Math.floor(Date.now() / 1000);
  const diff = now - lastActiveTimestamp;

  if (diff <= 30) {
    return isEn ? 'Online' : 'ონლაინ';
  }
  if (diff < 60) {
    return isEn ? `Active ${diff}s ago` : `აქტიური იყო ${diff} წამის წინ`;
  }
  const diffMins = Math.floor(diff / 60);
  if (diffMins < 60) {
    return isEn ? `Active ${diffMins}m ago` : `აქტიური იყო ${diffMins} წუთის წინ`;
  }
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) {
    return isEn ? `Active ${diffHours}h ago` : `აქტიური იყო ${diffHours} საათის წინ`;
  }
  const diffDays = Math.floor(diffHours / 24);
  return isEn ? `Active ${diffDays}d ago` : `აქტიური იყო ${diffDays} დღის წინ`;
}
window.formatDrawerActivityStatus = formatDrawerActivityStatus;

/**
 * Toggles the "About Inclusive Map" accordion card in the left rail
 */
