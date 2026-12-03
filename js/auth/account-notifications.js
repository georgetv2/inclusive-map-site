window.userRequests = window.userRequests || [];
// Cache only the rows in each loaded page or map viewport.
window.incrementalFeedCache = new Map();
window.loadIncrementalFeed = async function(endpoint, params, scope, signal) {
  const identity = typeof currentUser !== 'undefined' && currentUser ? String(currentUser.id) : '';
  const key = endpoint + ':' + scope + ':' + identity;
  let state = window.incrementalFeedCache.get(key);
  if (!state) { state = {rows:new Map(),token:''}; window.incrementalFeedCache.set(key,state); }
  const query = new URLSearchParams(params); if(state.token) query.set('since',state.token);
  const response = await fetch(endpoint+'?'+query, {credentials:'same-origin',cache:'no-store',signal});
  if (endpoint === '/get_requests.php' && response.status === 429) rememberMissionRateLimit(response, identity);
  const data = await response.json(); if(!response.ok||!data.success) throw new Error(data.error||'Could not load data');
  const changed = data.reset || data.items.length>0 || data.removed.length>0 || JSON.stringify(state.order)!==JSON.stringify(data.order);
  if(data.reset) state.rows.clear(); for(const id of data.removed)state.rows.delete(String(id));
  for(const row of data.items)state.rows.set(String(row.id),row);
  state.token=data.token;state.order=data.order;data.rows=data.order.map(id=>state.rows.get(String(id))).filter(Boolean);data.changed=changed;
  if(window.incrementalFeedCache.size>24)window.incrementalFeedCache.delete(window.incrementalFeedCache.keys().next().value);
  return data;
};
window.attachFeedMore = function(container, more, callback) {
  if(!container)return;
  container._feedObserver?.disconnect();container.querySelector(':scope > .feed-more')?.remove();if(!more)return;
  const button=document.createElement('button');button.type='button';button.className='feed-more';
  button.textContent=typeof currentLanguage!=='undefined'&&currentLanguage==='en'?'Load more':'მეტის ჩატვირთვა';
  button.style.cssText='display:block;flex-shrink:0;width:100%;min-height:44px;margin:12px 0;padding:10px;border:1px solid var(--border,#e7e7e7);border-radius:12px;background:var(--card-bg,#fff);color:var(--text,#404040);font:400 13px var(--font-firago,sans-serif);cursor:pointer';
  button.onclick=async()=>{if(button.disabled)return;button.disabled=true;try{await callback();}catch(e){console.warn(e);}finally{if(button.isConnected)button.disabled=false;}};container.appendChild(button);
  if('IntersectionObserver' in window){container._feedObserver=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)&&!document.hidden)button.click();},{rootMargin:'100px'});container._feedObserver.observe(button);}
};

async function prepareAvatarUpload(file) {
  if (file.size <= 400 * 1024 && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return file;
  if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) throw new Error('აირჩიეთ ფოტო JPG, PNG ან WebP ფორმატში');

  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('ფოტო ვერ გაიხსნა. სცადეთ JPG, PNG ან WebP ფაილი'));
      img.src = url;
    });
    const scale = Math.min(1, 800 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('ფოტოს დამუშავება ვერ მოხერხდა');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.68));
    if (!blob || blob.size > 400 * 1024) throw new Error('ფოტო ზედმეტად დიდია. სცადეთ სხვა ფოტო');
    return new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(url);
  }
}
window.prepareAvatarUpload = prepareAvatarUpload;

async function handleAvatarUpload(event) {
  const fileInput = event.target;
  if (!fileInput.files || fileInput.files.length === 0) return;
  const file = fileInput.files[0];
  
  // Clear selection
  fileInput.value = '';
  
  // Show loading toast
  showToast(currentLanguage === 'ge' ? 'პროფილის ფოტო იტვირთება...' : 'Uploading profile photo...', 'info');
  
  try {
    const formData = new FormData();
    formData.append('avatar', await prepareAvatarUpload(file));
    const res = await fetch('upload_avatar.php', {
      method: 'POST',
      body: formData
    });
    const data = await res.json();
    if (data.success) {
      // Update current user details
      currentUser.avatar = data.avatar_url;
      localStorage.setItem('inclusivehub_user', JSON.stringify(currentUser));
      
      // Refresh cabinet UI & header UI
      const avatarImg = document.getElementById('cabinet-avatar-img');
      if (avatarImg) avatarImg.src = data.avatar_url;
      const sidebarAvatarImg = document.getElementById('cabinet-sidebar-avatar-img');
      if (sidebarAvatarImg) sidebarAvatarImg.src = data.avatar_url;
      updateAuthProfileUI();
    } else {
      showToast(data.error, 'error');
    }
  } catch (err) {
    console.error("Avatar upload failed:", err);
    showToast(err.message || (currentLanguage === 'ge' ? 'ფოტოს ატვირთვა ვერ მოხერხდა' : 'Avatar upload failed'), 'error');
  }
}

function confirmCompleteRequest(requestId) {
  const msg = currentLanguage === 'ge' 
    ? "ნამდვილად გსურთ დახმარების დასრულებულად მონიშვნა?" 
    : "Are you sure you want to mark this assistance mission as completed?";
  const btnText = currentLanguage === 'ge' ? 'დასრულება' : 'Complete';
  
  showCustomConfirm(msg, btnText, async () => {
    try {
      const res = await fetch('confirm_complete.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id: requestId })
      });
      const data = await res.json();
      if (data.success) {
        showToast(currentLanguage === 'ge' ? 'დახმარება წარმატებით დასრულდა!' : 'Assistance completed!', 'success');
        
        if (typeof renderCabinet === 'function') {
          renderCabinet();
        }
        
        if (typeof isVolunteerMode !== 'undefined' && isVolunteerMode) {
          if (typeof fetchVolunteerRequests === 'function') await fetchVolunteerRequests();
          if (typeof renderVolunteerRequests === 'function') renderVolunteerRequests();
          if (typeof renderPlaces === 'function') renderPlaces();
        }
        
        // If PWD (requester), prompt to rate volunteer after short delay!
        if (data.completed && currentUser && currentUser.role === 'requester') {
          showToast(currentLanguage === 'ge' ? 'გთხოვთ შეაფასოთ მეგზური და ობიექტი.' : 'Please rate the guide and the place.', 'info');
          setTimeout(() => {
            const req = Array.isArray(window.userRequests) ? window.userRequests.find(r => r.id === requestId) : null;
            const volId = (req && req.volunteer_id) ? req.volunteer_id : '';
            if (typeof window.openVolunteerReviewModal === 'function') {
              window.openVolunteerReviewModal(requestId, volId);
            }
          }, 350);
        }
      } else {
        showToast(data.error || (currentLanguage === 'ge' ? 'შეცდომა დასრულებისას' : 'Error completing assistance'), 'error');
      }
    } catch (err) {
      console.error("Complete request failed:", err);
      showToast(currentLanguage === 'ge' ? 'დასრულება ვერ მოხერხდა' : 'Completion failed', 'error');
    }
  });
}

let notificationPollerInterval = null;
let notificationPollAbort = null;
let notificationPollingUser = '';
const confirmedChatReads = new Map();
const missionPollIntervalMs = 5000;
const missionPollReservationMs = 4500;
const missionPollDeadlines = new Map();

function missionPollKey(owner, channel) {
  return 'imv:mission-poll:' + encodeURIComponent(owner) + ':' + channel;
}

function missionPollDeadline(key) {
  try { return Math.max(missionPollDeadlines.get(key) || 0, Number(localStorage.getItem(key)) || 0); }
  catch (_) { return missionPollDeadlines.get(key) || 0; }
}

function setMissionPollDeadline(key, deadline) {
  missionPollDeadlines.set(key, deadline);
  try { localStorage.setItem(key, String(deadline)); } catch (_) {}
}

function rememberMissionRateLimit(response, owner) {
  if (!owner) return;
  const retry = response.headers.get('Retry-After') || '';
  const now = Date.now();
  const deadline = /^\d+$/.test(retry) ? now + Number(retry) * 1000 : Date.parse(retry);
  const key = missionPollKey(owner, 'retry');
  setMissionPollDeadline(key, Math.max(missionPollDeadline(key), deadline > now ? deadline : now + 60000));
}

async function reserveMissionPoll(owner, channel) {
  if (!owner || document.hidden) return false;
  const key = missionPollKey(owner, channel);
  const reserve = () => {
    const now = Date.now();
    if (document.hidden || now < Math.max(missionPollDeadline(key), missionPollDeadline(missionPollKey(owner, 'retry')))) return false;
    setMissionPollDeadline(key, now + missionPollReservationMs);
    return true;
  };
  if (!navigator.locks) return reserve();
  return navigator.locks.request(key, {ifAvailable: true}, lock => !!lock && reserve()).catch(reserve);
}

function chatReadKey(requestId) {
  return String(currentUser?.id || '') + ':' + String(requestId);
}

function isChatUnread(request) {
  const message = request.last_message;
  if (!currentUser || !message || String(message.sender_id) === String(currentUser.id)) return false;
  const saved = confirmedChatReads.get(chatReadKey(request.id)) || '';
  const messageId = String(message.id || '');
  return Boolean(messageId) && messageId !== String(request.last_read_message_id || '') && messageId !== saved;
}

function updateChatUnreadFromRequests(requests) {
  if (!Array.isArray(requests) || !currentUser || !currentUser.id) {
    updateDockChatBadge(0);
    return;
  }
  window.latestChatRequests = requests;
  const conversations = new Set();
  requests.filter(request =>
    !String(request.id).startsWith('friend:') &&
    !request.chat_hidden &&
    ['offered', 'accepted', 'completed'].includes(request.status) &&
    (request.is_group_chat || String(request.requester_id) === String(currentUser.id) || String(request.volunteer_id) === String(currentUser.id)) &&
    isChatUnread(request)
  ).forEach(request => conversations.add(request.is_admin_chat?'administration':request.is_group_chat ? String(request.id)
    : JSON.stringify([String(request.requester_id), String(request.volunteer_id)].sort())));
  updateDockChatBadge(conversations.size);
}

const chatReadInFlight = new Set();

async function markChatRead(requestId, lastMessage) {
  if (!currentUser || !lastMessage || !lastMessage.id) return;
  const userId = String(currentUser.id);
  const request = Array.isArray(window.latestChatRequests)
    ? window.latestChatRequests.find(item => String(item.id) === String(requestId)) : null;
  if (request && String(request.last_read_message_id || '') === String(lastMessage.id)) return;
  const key = requestId + ':' + lastMessage.id;
  if (chatReadInFlight.has(key)) return;
  chatReadInFlight.add(key);
  try {
    const response = await fetch('/chat_read.php', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({request_id: requestId, message_id: lastMessage.id})
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.error || 'Read status could not be saved');
    if (String(currentUser?.id) !== userId) return;
    confirmedChatReads.set(chatReadKey(requestId), String(result.message_id));
    try{localStorage.setItem('chat_last_read_'+requestId,String(lastMessage.timestamp||0));}catch(error){}
    const latestRequest = Array.isArray(window.latestChatRequests)
      ? window.latestChatRequests.find(item => String(item.id) === String(requestId)) : null;
    if (latestRequest) {
      if (!latestRequest.last_message || Number(lastMessage.timestamp || 0) > Number(latestRequest.last_message.timestamp || 0) ||
          (Number(lastMessage.timestamp || 0) === Number(latestRequest.last_message.timestamp || 0) &&
           String(lastMessage.id) >= String(latestRequest.last_message.id))) {
        latestRequest.last_message = lastMessage;
      }
      latestRequest.last_read_message_id = result.message_id;
    }
    if (String(requestId).startsWith('friend:')) {
      const response = await fetch('/chat.php?friend_list=1', {cache:'no-store'});
      const friends = await response.json();
      if (String(currentUser?.id) !== userId) return;
      if (friends.success) window.friendChatUnreadCount = (friends.chats || []).filter(isChatUnread).length;
    }
    updateChatUnreadFromRequests(window.latestChatRequests);
  } catch (error) {
    console.error('Chat read receipt failed:', error);
  } finally {
    chatReadInFlight.delete(key);
  }
}

function updateDockChatBadge(count) {
  const dockDot = document.getElementById('dock-chat-dot');
  const desktopDot = document.getElementById('chat-dot-desktop');
  const mobileDot = document.getElementById('chat-dot-mobile');

  const number = (Number(count) || 0) + (Number(window.friendChatUnreadCount) || 0);
  for (const badge of [dockDot, desktopDot, mobileDot]) {
    if (!badge) continue;
    const text = number > 99 ? '99+' : String(number), display = number > 0 ? 'inline-flex' : 'none';
    if (badge.textContent !== text) badge.textContent = text;
    if (badge.style.display !== display) badge.style.display = display;
  }
  document.querySelectorAll('#mobile-chat-btn, #rail-auth-menu-messages, #rail-btn-messages').forEach(button => {
    button.classList.toggle('has-unread-chat', number > 0);
  });
  if (typeof window.updateRailChatBadges === 'function') window.updateRailChatBadges(number);
}

function startNotificationPolling() {
  const identity = String(currentUser?.id || '');
  if (identity && identity === notificationPollingUser && notificationPollerInterval !== null) return;
  if (typeof startLegacyMissionNotificationPolling === 'function') startLegacyMissionNotificationPolling();
  if (notificationPollerInterval) clearInterval(notificationPollerInterval);
  notificationPollAbort?.abort();
  notificationPollAbort = null;
  window.notificationFeedBusy = false;
  if (identity !== notificationPollingUser) {
    notificationPollingUser = identity;
    window.userRequests = [];
    window.latestChatRequests = [];
    window.latestOutingGroupChats = [];
    window.latestFriendChats = [];
    window.friendChatUnreadCount = 0;
    updateDockChatBadge(0);
  }

  async function poll() {
    if (document.visibilityState === 'hidden') return;
    if (!currentUser?.id) {
      window.friendChatUnreadCount = 0;
      updateDockChatBadge(0);
      updateCabinetBadge(false);
      return;
    }
    if (window.notificationFeedBusy) return;
    const owner = String(currentUser.id);
    const controller = new AbortController();
    notificationPollAbort = controller;
    window.notificationFeedBusy = true;
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      if (!await reserveMissionPoll(owner, 'account') || controller.signal.aborted || String(currentUser?.id) !== owner) return;
      const results = await Promise.allSettled([
        window.loadIncrementalFeed('/get_requests.php', {feed:'mine',limit:10000}, 'notification-mine', controller.signal),
        fetch('/chat.php?group_list=1', {cache:'no-store',signal:controller.signal}).then(response => {if(!response.ok)throw Error('groups');return response.json();}),
        fetch('/chat.php?friend_list=1', {cache:'no-store',signal:controller.signal}).then(response => {if(!response.ok)throw Error('friends');return response.json();}),
        window.loadIncrementalFeed('/get_requests.php', {feed:'chat',limit:10000}, 'notification-chat', controller.signal)
      ]);
      if (controller.signal.aborted || String(currentUser?.id) !== owner) return;
      const feed = results[0].status === 'fulfilled' ? results[0].value : {rows:window.userRequests || []};
      const groupData = results[1].status === 'fulfilled' ? results[1].value : {success:false};
      const groups = groupData.success ? groupData.chats : (window.latestOutingGroupChats || []);
      const groupRequests = new Set(groups.map(chat => String(chat.group_request_id)));
      const friendData = results[2].status === 'fulfilled' ? results[2].value : {success:false};
      const friends = friendData.success ? friendData.chats : (window.latestFriendChats || []);
      window.latestOutingGroupChats = groups;
      window.latestFriendChats = friends;
      window.friendChatUnreadCount = friends.filter(isChatUnread).length;
      const chatFeed = results[3].status === 'fulfilled' ? results[3].value : {rows:window.latestChatRequests || feed.rows};
      const requests = [...chatFeed.rows.filter(chat => !groupRequests.has(String(chat.id)) && !String(chat.id).startsWith('friend:')), ...groups, ...friends];
      updateChatUnreadFromRequests(requests);
      window.dispatchEvent(new CustomEvent('imv:chat-feed', {detail:{owner, requests, hasMore:!!chatFeed.has_more}}));
      const reqData = {success:results[0].status === 'fulfilled', requests:feed.rows};
      if (reqData.success && Array.isArray(reqData.requests)) {
        window.userRequests = reqData.requests;
        updateCabinetBadge(false);
      }
    } catch (error) {
      if (!controller.signal.aborted) console.error('Notification poll failed:', error);
    } finally {
      clearTimeout(timeout);
      if (notificationPollAbort === controller) {
        notificationPollAbort = null;
        window.notificationFeedBusy = false;
      }
    }
  }
  window.refreshChatNotifications = poll;
  poll();
  notificationPollerInterval = setInterval(poll, missionPollIntervalMs);
}

window.addEventListener('imv:account-logout', () => {
  notificationPollAbort?.abort();
  clearInterval(notificationPollerInterval);
  notificationPollerInterval = null;
});

// Browsers pause background timers. Catch up as soon as the page becomes usable.
window.addEventListener('focus', () => window.refreshChatNotifications?.());
window.addEventListener('online', () => window.refreshChatNotifications?.());
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) window.refreshChatNotifications?.();
});


window.toggleDisabilitySubFields = function() {
  const catEl = document.getElementById('edit-disability-category');
  if (!catEl) return;
  const cat = catEl.value;
  syncAccessibilityNeedIcon('edit-disability-category');

  const blindGroup = document.getElementById('subfield-blind-group');
  const otherGroup = document.getElementById('subfield-other-group');
  const wheelchairCheckbox = document.getElementById('edit-uses-wheelchair');

  if (blindGroup) blindGroup.style.display = (cat === 'visually_impaired') ? 'flex' : 'none';
  if (otherGroup) otherGroup.style.display = (cat === 'other') ? 'flex' : 'none';

  toggleWheelchairSpecsVisibility();
};

window.toggleWheelchairSpecsVisibility = function() {
  const wheelchairCheckbox = document.getElementById('edit-uses-wheelchair');
  const wheelchairGroup = document.getElementById('subfield-wheelchair-group');
  if (!wheelchairGroup) return;

  const isChecked = wheelchairCheckbox && wheelchairCheckbox.checked;
  wheelchairGroup.style.display = isChecked ? 'flex' : 'none';
};

window.toggleCabinetEditProfile = function(show) {
  const form = document.getElementById('cabinet-edit-profile-form');
  const viewBlock = document.getElementById('cabinet-profile-view-block');
  
  if (!form) return;
  const cabinetModal = document.getElementById('cabinet-modal');
  if (cabinetModal) cabinetModal.classList.toggle('is-profile-editing', !!show);
  if (show) {
    const coverPicker = document.getElementById('cabinet-mobile-cover-picker');
    const coverButton = document.querySelector('.cabinet-mobile-cover-button');
    if (coverPicker) coverPicker.hidden = true;
    if (coverButton) coverButton.setAttribute('aria-expanded', 'false');
  }
  
  if (show && currentUser) {
    if (typeof switchCabinetMainTab === 'function') {
      switchCabinetMainTab('profile');
    }
    if (typeof switchCabinetMobileEditTab === 'function') switchCabinetMobileEditTab('personal');
    form.noValidate = window.innerWidth <= 768;
    document.getElementById('edit-fullname').value = currentUser.full_name || '';
    document.getElementById('edit-phone').value = currentUser.phone || '';
    document.getElementById('edit-email').value = currentUser.email || '';
    document.getElementById('edit-age').value = currentUser.age || '';
    
    const bioInput = document.getElementById('edit-bio');
    if (bioInput) bioInput.value = currentUser.bio || '';

    // Role-specific sections visibility & pre-fill
    const wheelchairSec = document.getElementById('edit-section-wheelchair');
    const volunteerSec = document.getElementById('edit-section-volunteer');

    if (currentUser.role === 'volunteer') {
      if (wheelchairSec) wheelchairSec.style.display = 'none';
      if (volunteerSec) volunteerSec.style.display = 'flex';

      if (document.getElementById('edit-languages')) document.getElementById('edit-languages').value = currentUser.languages || '';
      if (document.getElementById('edit-transport-type')) document.getElementById('edit-transport-type').value = currentUser.transport_type || '';
      if (document.getElementById('edit-availability')) document.getElementById('edit-availability').value = currentUser.availability_schedule || '';
    } else {
      if (volunteerSec) volunteerSec.style.display = 'none';
      if (wheelchairSec) wheelchairSec.style.display = 'flex';

      const catVal = currentUser.disability_category || '';
      const usesWheelchairVal = typeof currentUser.uses_wheelchair !== 'undefined' ? currentUser.uses_wheelchair : (catVal === 'wheelchair');

      if (document.getElementById('edit-disability-category')) document.getElementById('edit-disability-category').value = catVal;
      if (document.getElementById('edit-uses-wheelchair')) document.getElementById('edit-uses-wheelchair').checked = !!usesWheelchairVal;

      if (document.getElementById('edit-wheelchair-sub-type')) document.getElementById('edit-wheelchair-sub-type').value = currentUser.wheelchair_sub_type || 'manual';
      if (document.getElementById('edit-blind-sub-type')) document.getElementById('edit-blind-sub-type').value = currentUser.blind_sub_type || 'cane';
      syncAccessibilityNeedIcon('edit-blind-sub-type');
      if (document.getElementById('edit-other-disability-text')) document.getElementById('edit-other-disability-text').value = currentUser.other_disability_text || '';

      if (document.getElementById('edit-wheelchair-width')) document.getElementById('edit-wheelchair-width').value = currentUser.wheelchair_width || '';
      if (document.getElementById('edit-wheelchair-length')) document.getElementById('edit-wheelchair-length').value = currentUser.wheelchair_length || '';
      if (document.getElementById('edit-wheelchair-weight')) document.getElementById('edit-wheelchair-weight').value = currentUser.wheelchair_weight || '';
      if (document.getElementById('edit-wheelchair-max-ramp')) document.getElementById('edit-wheelchair-max-ramp').value = currentUser.wheelchair_max_ramp || '';
      if (document.getElementById('edit-special-notes')) document.getElementById('edit-special-notes').value = currentUser.special_notes || '';

      if (typeof toggleDisabilitySubFields === 'function') {
        toggleDisabilitySubFields();
      }
    }

    // Reset password fields
    const curPwd = document.getElementById('edit-current-password');
    if (window.configureInitialPassword) window.configureInitialPassword('edit-');
    if (curPwd) curPwd.value = '';
    const newPwd = document.getElementById('edit-new-password');
    if (newPwd) newPwd.value = '';
    const confirmPwd = document.getElementById('edit-confirm-password');
    if (confirmPwd) confirmPwd.value = '';
    
    form.style.display = 'flex';
    if (viewBlock) viewBlock.style.display = 'none';
  } else {
    form.style.display = 'none';
    if (viewBlock) viewBlock.style.display = 'block';
  }
};

window.toggleEditPasswordVisibility = function() {
  const curPwd = document.getElementById('edit-current-password');
  const newPwd = document.getElementById('edit-new-password');
  const confirmPwd = document.getElementById('edit-confirm-password');
  const btn = document.getElementById('btn-toggle-pwd-view');
  
  if (!newPwd) return;
  
  const isPassword = newPwd.type === 'password';
  const nextType = isPassword ? 'text' : 'password';
  
  if (curPwd) curPwd.type = nextType;
  newPwd.type = nextType;
  if (confirmPwd) confirmPwd.type = nextType;
  
  if (btn) {
    btn.textContent = isPassword 
      ? (currentLanguage === 'ge' ? 'დამალვა' : 'Hide') 
      : (currentLanguage === 'ge' ? 'გამოჩენა' : 'Show');
  }
};

window.handleCabinetEditProfileSubmit = async function(e) {
  e.preventDefault();

  if (window.innerWidth <= 768 && !e.currentTarget.checkValidity()) {
    if (typeof switchCabinetMobileEditTab === 'function') switchCabinetMobileEditTab('personal');
    e.currentTarget.reportValidity();
    return;
  }
  
  const submitBtn = document.getElementById('btn-edit-submit');
  if (submitBtn) submitBtn.disabled = true;
  
  const fullName = document.getElementById('edit-fullname').value.trim();
  const phone = document.getElementById('edit-phone').value.trim();
  const email = document.getElementById('edit-email').value.trim();
  const age = parseInt(document.getElementById('edit-age').value);
  const bio = document.getElementById('edit-bio') ? document.getElementById('edit-bio').value.trim() : '';
  const currentPassword = document.getElementById('edit-current-password') ? document.getElementById('edit-current-password').value : '';
  const newPassword = document.getElementById('edit-new-password') ? document.getElementById('edit-new-password').value : '';
  const confirmPassword = document.getElementById('edit-confirm-password') ? document.getElementById('edit-confirm-password').value : '';

  // Password confirmation check
  if (newPassword.length > 0) {
    if (newPassword !== confirmPassword) {
      showToast(currentLanguage === 'ge' ? 'ახალი პაროლები არ ემთხვევა ერთმანეთს' : 'New passwords do not match', 'error');
      if (submitBtn) submitBtn.disabled = false;
      return;
    }
    if (newPassword.length < 10) {
      showToast(currentLanguage === 'ge' ? 'ახალი პაროლი უნდა იყოს მინიმუმ 10 სიმბოლო' : 'New password must be at least 10 characters', 'error');
      if (submitBtn) submitBtn.disabled = false;
      return;
    }
    if (currentPassword.length === 0) {
      showToast(currentLanguage === 'ge' ? 'გთხოვთ შეიყვანოთ მიმდინარე პაროლი' : 'Please enter your current password', 'error');
      if (submitBtn) submitBtn.disabled = false;
      return;
    }
  }

  const payload = {
    full_name: fullName,
    phone: phone,
    email: email,
    age: age,
    bio: bio,
    current_password: currentPassword,
    new_password: newPassword,
    disability_category: document.getElementById('edit-disability-category') ? document.getElementById('edit-disability-category').value : 'wheelchair',
    uses_wheelchair: document.getElementById('edit-uses-wheelchair') ? document.getElementById('edit-uses-wheelchair').checked : false,
    wheelchair_sub_type: document.getElementById('edit-wheelchair-sub-type') ? document.getElementById('edit-wheelchair-sub-type').value : 'manual',
    blind_sub_type: document.getElementById('edit-blind-sub-type') ? document.getElementById('edit-blind-sub-type').value : 'cane',
    other_disability_text: document.getElementById('edit-other-disability-text') ? document.getElementById('edit-other-disability-text').value.trim() : '',
    wheelchair_width: document.getElementById('edit-wheelchair-width') ? document.getElementById('edit-wheelchair-width').value.trim() : '',
    wheelchair_length: document.getElementById('edit-wheelchair-length') ? document.getElementById('edit-wheelchair-length').value.trim() : '',
    wheelchair_weight: document.getElementById('edit-wheelchair-weight') ? document.getElementById('edit-wheelchair-weight').value.trim() : '',
    wheelchair_max_ramp: document.getElementById('edit-wheelchair-max-ramp') ? document.getElementById('edit-wheelchair-max-ramp').value.trim() : '',
    special_notes: document.getElementById('edit-special-notes') ? document.getElementById('edit-special-notes').value.trim() : '',
    languages: document.getElementById('edit-languages') ? document.getElementById('edit-languages').value.trim() : '',
    transport_type: document.getElementById('edit-transport-type') ? document.getElementById('edit-transport-type').value.trim() : '',
    availability_schedule: document.getElementById('edit-availability') ? document.getElementById('edit-availability').value.trim() : ''
  };
  
  try {
    const res = await fetch('/update_profile.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    
    const data = await res.json();
    if (data.success) {
      if (data.email_change_pending) showToast(data.message, 'info');
      currentUser = data.user;
      localStorage.setItem('inclusivehub_user', JSON.stringify(currentUser));
      
      // Update UI
      updateAuthProfileUI();
      if (typeof renderCabinet === 'function') {
        renderCabinet();
      }
      toggleCabinetEditProfile(false);
    } else {
      showToast(data.error || (currentLanguage === 'ge' ? 'შეცდომა' : 'Error'), 'error');
    }
  } catch (err) {
    console.error("Profile update failed:", err);
    showToast(currentLanguage === 'ge' ? 'კავშირის შეცდომა' : 'Connection error', 'error');
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
};

// ==========================================
