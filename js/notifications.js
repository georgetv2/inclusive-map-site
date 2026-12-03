// ==========================================
// TOAST NOTIFICATIONS & REALTIME POLLING
// ==========================================
function showNotificationToast(title, desc, type = 'success') {
  showToast(title + (desc ? ' — ' + desc : ''), type);
}

let notificationPollInterval = null;
let pendingRequestsIds = []; // For requesters
let knownRequestIds = []; // For volunteers (all pending requests)
let offeredRequestIds = []; // For volunteers (requests offered by me)
let volunteerNotificationSnapshot = '';

function refreshVolunteerPinsFromNotifications() {
  if (typeof scheduleVolunteerFeed === 'function') scheduleVolunteerFeed();
  else fetchVolunteerRequests().then(() => renderVolunteerRequests());
}

let chatMessagesLastTimestamp = {};

function startLegacyMissionNotificationPolling() {
  if (notificationPollInterval) clearInterval(notificationPollInterval);
  volunteerNotificationSnapshot = '';
  if (!currentUser) return;
  const owner = String(currentUser.id);
  let initialized = false;
  let busy = false;

  async function poll() {
    if (busy || String(currentUser?.id) !== owner) return;
    busy = true;
    try {
      if (!await reserveMissionPoll(owner, 'legacy') || String(currentUser?.id) !== owner) return;
      const res = await fetch('/get_requests.php?t=' + Date.now());
      if (res.status === 429) rememberMissionRateLimit(res, owner);
      if (!res.ok) return;
      const requests = await res.json();
      if (!Array.isArray(requests) || String(currentUser?.id) !== owner) return;
      if (typeof window.refreshMobileMissionsFromRequests === 'function') window.refreshMobileMissionsFromRequests(requests);

      if (!initialized) {
        const now = Math.floor(Date.now() / 1000);
        for (const request of requests) {
          if (request.status === 'accepted') chatMessagesLastTimestamp[request.id] = now;
        }
        pendingRequestsIds = requests.filter(r => r.requester_id === currentUser.id && r.status === 'pending').map(r => r.id);
        knownRequestIds = requests.filter(r => r.status === 'pending').map(r => r.id);
        offeredRequestIds = requests.filter(r => r.volunteer_id === currentUser.id && r.status === 'offered').map(r => r.id);
        initialized = true;
        return;
      }
      
      if (currentUser.role === 'requester') {
        const myRequests = requests.filter(r => r.requester_id === currentUser.id);
        
        myRequests.forEach(req => {
          const index = pendingRequestsIds.indexOf(req.id);
          if (index > -1) {
            // Check if status changed from pending to offered
            if (req.status === 'offered') {
              const title = currentLanguage === 'ge' ? 'მოხალისის შემოთავაზება!' : 'Volunteer Help Offered!';
              const desc = currentLanguage === 'ge' 
                ? `მოხალისემ ${req.volunteer_name} შემოგთავაზათ დახმარება: ${req.place_title}. გთხოვთ დაადასტუროთ კაბინეტიდან.`
                : `Volunteer ${req.volunteer_name} offered to help: ${req.place_title}. Please confirm from your profile.`;
              
              showNotificationToast(title, desc, 'success');
              playNotificationSound();
              
              // Remove from pending tracking
              pendingRequestsIds.splice(index, 1);
              
              // Refresh cabinet if open
              if (document.getElementById('cabinet-modal') && document.getElementById('cabinet-modal').classList.contains('active')) {
                renderCabinet(false, true);
              }
            }
          } else {
            // Track if it goes back or is new
            if (req.status === 'pending' && !pendingRequestsIds.includes(req.id)) {
              pendingRequestsIds.push(req.id);
            }
          }
        });
        
      } else if (currentUser.role === 'volunteer') {
        // 1. Check for new requests
        const currentPending = requests.filter(r => r.status === 'pending');
        currentPending.forEach(req => {
          if (!knownRequestIds.includes(req.id)) {
            // New request found!
            const title = currentLanguage === 'ge' ? 'ახალი მოთხოვნა!' : 'New Request!';
            const desc = currentLanguage === 'ge'
              ? `მომთხოვნმა ${req.user_name} მოითხოვა მეგზური: ${req.place_title}`
              : `Requester ${req.user_name} requested assistance: ${req.place_title}`;
              
            showNotificationToast(title, desc, 'info');
            playNotificationSound();
            
            knownRequestIds.push(req.id);
            
            // Refresh volunteer UI if active
            if (isVolunteerMode) {
              refreshVolunteerPinsFromNotifications();
            }
          }
        });
        
        // Update known IDs list to remove requests that are no longer pending
        knownRequestIds = knownRequestIds.filter(id => requests.some(r => r.id === id && r.status === 'pending'));
        
        // 2. Check if my offers have been accepted
        const myOffers = requests.filter(r => r.volunteer_id === currentUser.id && r.status === 'accepted');
        myOffers.forEach(req => {
          if (offeredRequestIds.includes(req.id)) {
            // Request was accepted by requester!
            const title = currentLanguage === 'ge' ? 'შეთავაზება დადასტურდა!' : 'Offer Confirmed!';
            const desc = currentLanguage === 'ge'
              ? `მომთხოვნმა ${req.user_name} დაადასტურა თქვენი შემოთავაზება: ${req.place_title}`
              : `Requester ${req.user_name} confirmed your offer for: ${req.place_title}`;
              
            showNotificationToast(title, desc, 'success');
            playNotificationSound();
            
            // Remove from offered tracking
            const idx = offeredRequestIds.indexOf(req.id);
            if (idx > -1) offeredRequestIds.splice(idx, 1);
            
            // Refresh volunteer UI if active
            if (isVolunteerMode) {
              fetchVolunteerRequests().then(() => renderVolunteerRequests());
            }
            // Also refresh cabinet if open (as volunteer might have their own cabinet views)
            if (document.getElementById('cabinet-modal') && document.getElementById('cabinet-modal').classList.contains('active')) {
              renderCabinet();
            }
          }
        });
        
        // Sync offered tracking with active offered states
        const activeOffered = requests.filter(r => r.volunteer_id === currentUser.id && r.status === 'offered').map(r => r.id);
        activeOffered.forEach(id => {
          if (!offeredRequestIds.includes(id)) {
            offeredRequestIds.push(id);
          }
        });
        

        // Realtime map pin status sync for active volunteer mode (only if data changed!)
        if (isVolunteerMode) {
          const currentRequestsJson = JSON.stringify(requests);
          if (currentRequestsJson !== volunteerNotificationSnapshot) {
            volunteerNotificationSnapshot = currentRequestsJson;
            refreshVolunteerPinsFromNotifications();
          }
        }
      }
      
    } catch (err) {
      console.error("Notification polling failed:", err);
    } finally {
      busy = false;
    }
  }
  notificationPollInterval = setInterval(poll, missionPollIntervalMs);
  void poll();
}

// Play notification alert chime
function playNotificationSound() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
    osc.frequency.setValueAtTime(880.00, audioCtx.currentTime + 0.15); // A5
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.4);
  } catch (e) {
    console.error("Failed to play notification audio:", e);
  }
}

// Call authentication status check on initialization
window.addEventListener('DOMContentLoaded', () => {
  if (typeof initAddressAutocomplete === 'function') {
    initAddressAutocomplete();
  }
  if (typeof checkAuthStatus === 'function') {
    checkAuthStatus();
  }
});
