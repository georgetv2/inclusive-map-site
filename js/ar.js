// AR View state variables
let arStream = null;
let arLocationWatchId = null;
let arUserCoords = null;
let arHeading = 0;
let manualHeadingOffset = 0;
let arActive = false;
let arAnimationFrameId = null;
let useManualSwipe = false;

// Touch tracking for manual swipe fallback
let isSwiping = false;
let startX = 0;

function openArView() {
  if (arActive) return;
  
  const modal = document.getElementById('ar-modal');
  modal.classList.add('active');
  arActive = true;
  
  updateArStatus('კამერის მომზადება...', 'Preparing camera...', '#eab308');
  
  // Reset heading offsets
  manualHeadingOffset = 0;
  arHeading = 0;
  useManualSwipe = false;
  const instruction = document.getElementById('ar-swipe-instruction');
  if (instruction) instruction.style.display = 'none';

  // 1. Request camera
  navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'environment' },
    audio: false
  })
  .then(stream => {
    arStream = stream;
    const video = document.getElementById('ar-video');
    video.srcObject = stream;
    
    // 2. Request geolocation
    startWatchingArLocation();
    
    // 3. Request orientation (Compass)
    startWatchingArOrientation();
    
    // 4. Start rendering loop
    arAnimationFrameId = requestAnimationFrame(renderArLoop);
  })
  .catch(err => {
    console.error("Camera access failed for AR:", err);
    alert(currentLanguage === 'ge' 
      ? "კამერასთან დაკავშირება ვერ მოხერხდა. AR რეჟიმისთვის საჭიროა კამერის ნებართვა." 
      : "Could not access the camera. AR mode requires camera permission.");
    closeArView();
  });
}

function closeArView() {
  arActive = false;
  
  if (arAnimationFrameId) {
    cancelAnimationFrame(arAnimationFrameId);
    arAnimationFrameId = null;
  }
  
  const modal = document.getElementById('ar-modal');
  modal.classList.remove('active');
  
  if (arStream) {
    arStream.getTracks().forEach(track => track.stop());
    arStream = null;
  }
  
  if (arLocationWatchId !== null) {
    navigator.geolocation.clearWatch(arLocationWatchId);
    arLocationWatchId = null;
  }
  
  window.removeEventListener('deviceorientation', handleArOrientation, true);
  window.removeEventListener('deviceorientationabsolute', handleArOrientation, true);
  
  // Clear floating cards
  const container = document.getElementById('ar-overlay-container');
  if (container) container.innerHTML = '';
}

function updateArStatus(geText, enText, color) {
  const badge = document.getElementById('ar-status-badge');
  const dot = document.getElementById('ar-status-dot');
  const text = document.getElementById('ar-status-text');
  
  if (dot) dot.style.backgroundColor = color;
  if (text) text.textContent = currentLanguage === 'ge' ? geText : enText;
}

function startWatchingArLocation() {
  if (!navigator.geolocation) {
    updateArStatus('GPS არ არის მხარდაჭერილი', 'GPS not supported', '#ef4444');
    return;
  }
  
  updateArStatus('ლოკაციის დადგენა...', 'Acquiring GPS...', '#eab308');
  
  arLocationWatchId = navigator.geolocation.watchPosition(
    position => {
      arUserCoords = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };
      // Also update map's global userLocation
      userLocation = arUserCoords;
      
      updateArStatus('აქტიური', 'Active', '#22c55e');
    },
    err => {
      console.warn("AR geolocation failed, using fallback:", err);
      if (userLocation) {
        arUserCoords = userLocation;
        updateArStatus('აქტიური (GPS დაბალი სიზუსტით)', 'Active (Low precision GPS)', '#eab308');
      } else {
        updateArStatus('GPS კავშირი ვერ მოხერხდა', 'GPS connection failed', '#ef4444');
      }
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
  );
}

function startWatchingArOrientation() {
  const handlePermission = () => {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission()
        .then(permissionState => {
          if (permissionState === 'granted') {
            window.addEventListener('deviceorientation', handleArOrientation, true);
          } else {
            enableSwipeFallback();
          }
        })
        .catch(err => {
          console.warn("DeviceOrientation permission error:", err);
          enableSwipeFallback();
        });
    } else {
      if ('ondeviceorientationabsolute' in window) {
        window.addEventListener('deviceorientationabsolute', handleArOrientation, true);
      } else if ('ondeviceorientation' in window) {
        window.addEventListener('deviceorientation', handleArOrientation, true);
      } else {
        enableSwipeFallback();
      }
    }
  };

  // Trigger on click anywhere inside modal if requestPermission requires user gesture
  const modal = document.getElementById('ar-modal');
  const triggerGesture = () => {
    handlePermission();
    modal.removeEventListener('click', triggerGesture);
  };
  modal.addEventListener('click', triggerGesture);
  
  // Try calling immediately as well
  handlePermission();
  
  // Set up touch swiping on overlay for fallback rotation
  const overlay = document.getElementById('ar-overlay-container');
  overlay.style.pointerEvents = 'auto'; // allow touching overlay
  
  overlay.addEventListener('touchstart', e => {
    isSwiping = true;
    startX = e.touches[0].clientX;
  });
  
  overlay.addEventListener('touchmove', e => {
    if (!isSwiping) return;
    const currentX = e.touches[0].clientX;
    const diffX = currentX - startX;
    
    // 1px diff = 0.4 degrees rotation
    manualHeadingOffset -= diffX * 0.4;
    startX = currentX;
    
    // Also trigger instructions show
    enableSwipeFallback();
  });
  
  overlay.addEventListener('touchend', () => {
    isSwiping = false;
  });
}

function enableSwipeFallback() {
  useManualSwipe = true;
  const instruction = document.getElementById('ar-swipe-instruction');
  if (instruction) instruction.style.display = 'block';
}

function handleArOrientation(event) {
  let heading = 0;
  
  if (event.webkitCompassHeading !== undefined) {
    heading = event.webkitCompassHeading;
  } else if (event.alpha !== null) {
    // For Android absolute heading
    heading = 360 - event.alpha;
  } else {
    enableSwipeFallback();
    return;
  }
  
  arHeading = heading;
  
  // Rotate radar/compass UI
  const compassEl = document.getElementById('ar-compass');
  if (compassEl) {
    compassEl.style.transform = `rotate(${-heading}deg)`;
  }
}

// Calculate bearing degrees from coordinates (0 = North, 90 = East, etc.)
function calculateBearing(lat1, lon1, lat2, lon2) {
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const lat1Rad = lat1 * Math.PI / 180;
  const lat2Rad = lat2 * Math.PI / 180;
  
  const y = Math.sin(dLon) * Math.cos(lat2Rad);
  const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) - Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon);
  
  const brng = Math.atan2(y, x);
  return (brng * 180 / Math.PI + 360) % 360;
}

// Render loop updating floating elements positions
function renderArLoop() {
  if (!arActive) return;
  
  const container = document.getElementById('ar-overlay-container');
  if (!container || !arUserCoords || typeof places === 'undefined') {
    arAnimationFrameId = requestAnimationFrame(renderArLoop);
    return;
  }
  
  // User heading is the device heading + manual swipe offset
  const finalHeading = (arHeading + manualHeadingOffset + 3600) % 360;
  
  // Filter places to only those within 100 meters
  const arPlaces = places.map(p => {
    const dist = calculateArDistance(arUserCoords.lat, arUserCoords.lng, p.lat, p.lng) * 1000;
    const bearing = calculateBearing(arUserCoords.lat, arUserCoords.lng, p.lat, p.lng);
    return { ...p, distance: dist, bearing: bearing };
  })
  .filter(p => p.distance <= 100)
  .sort((a, b) => a.distance - b.distance) // Sort closest first
  .slice(0, 8) // Limit to top 8 closest places
  .sort((a, b) => b.distance - a.distance); // Re-sort: further ones first for proper z-indexing (so closer ones render on top)
  
  const fov = 70; // 70 degrees horizontal field of view
  
  let cardsHtml = '';
  const placedCards = []; // Keep track of coordinates to stack overlapping cards
  
  arPlaces.forEach((place) => {
    // Calculate relative bearing
    let diffAngle = place.bearing - finalHeading;
    // Normalize to -180 to 180
    if (diffAngle > 180) diffAngle -= 360;
    if (diffAngle < -180) diffAngle += 360;
    
    // Check if within FOV
    if (Math.abs(diffAngle) < fov / 2) {
      // Calculate horizontal position (x)
      const xPercent = 50 + (diffAngle / (fov / 2)) * 50;
      
      // Calculate vertical position (y)
      // Further places are higher, closer are lower
      // Scale from 35% (further) to 70% (closer)
      const maxDistance = 100;
      const t = place.distance / maxDistance; // 0 (here) to 1 (far)
      const yPercent = 70 - t * 35; // 35% to 70% screen height
      
      // Anti-overlapping stacking logic
      let adjustedY = yPercent;
      let adjustedX = xPercent;
      
      const minDiffX = 45; // screen width % threshold for horizontal closeness
      const minDiffY = 12; // screen height % threshold for vertical overlap
      
      let attempts = 0;
      let hasOverlap = true;
      while (hasOverlap && attempts < 5) {
        hasOverlap = false;
        for (const pc of placedCards) {
          const dx = Math.abs(pc.x - adjustedX);
          const dy = Math.abs(pc.y - adjustedY);
          
          if (dx < minDiffX && dy < minDiffY) {
            hasOverlap = true;
            adjustedY -= 12; // Shift up by 12% of screen height
            attempts++;
            break;
          }
        }
      }
      
      placedCards.push({ x: adjustedX, y: adjustedY });
      
      // Scale size of cards based on distance
      const scale = Math.max(0.65, 1 - t * 0.45);
      const opacity = Math.max(0.4, 1 - t * 0.6);
      
      const config = categoryConfig[place.category] || { color: '#6b7280', emoji: '🏢' };
      const title = currentLanguage === 'ge' ? place.titleGE : place.titleEN;
      
      // Accessibility color badge
      const ratingColor = place.rating >= 4.2 ? '#22c55e' : place.rating >= 3.5 ? '#eab308' : '#ef4444';
      
      cardsHtml += `
        <div class="ar-floating-card" style="
          position: absolute;
          left: ${adjustedX}%;
          top: ${adjustedY}%;
          transform: translate(-50%, -50%) scale(${scale});
          opacity: ${opacity};
          pointer-events: auto;
          z-index: ${Math.round(1000 - place.distance)};
          background: rgba(15, 23, 42, 0.85);
          border: 1.5px solid ${config.color};
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255,255,255,0.1);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          border-radius: 16px;
          padding: 10px 14px;
          width: 220px;
          color: white;
          font-family: var(--font-firago);
          cursor: pointer;
          user-select: none;
          transition: transform 0.1s ease-out;
        " onclick="event.stopPropagation(); selectArPlace(${place.id})">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 6px; margin-bottom: 4px;">
            <h4 style="margin: 0; font-size: 0.85rem; font-weight: 700; color: white; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1;">${title}</h4>
            <span style="font-size: 0.72rem; padding: 2px 5px; border-radius: 8px; background: ${config.color}20; border: 1px solid ${config.color}30; color: ${config.color}; font-weight: 700; white-space: nowrap;">
              ${config.emoji} ${place.distance.toFixed(0)}m
            </span>
          </div>
          
          <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 6px; border-top: 1px dashed rgba(255,255,255,0.15); padding-top: 6px;">
            <div style="display: flex; gap: 3px;">
              ${place.features.slice(0, 3).map(f => {
                const icon = f === 'ramp' ? '♿' : f === 'toilet' ? '🚻' : f === 'parking' ? '🚗' : '🔠';
                return `<span style="font-size: 0.8rem;" title="${f}">${icon}</span>`;
              }).join('')}
            </div>
            
            <div style="display: flex; align-items: center; gap: 3px;">
              <span style="color: #eab308; font-size: 0.82rem;">★</span>
              <span style="font-size: 0.75rem; font-weight: 700; color: ${ratingColor};">${(place.rating || 4.2).toFixed(1)}</span>
            </div>
          </div>
        </div>
      `;
    }
  });
  
  container.innerHTML = cardsHtml;
  
  // Rotate/animate swipe fallback compass UI
  const compassEl = document.getElementById('ar-compass');
  if (compassEl && useManualSwipe) {
    compassEl.style.transform = `rotate(${-manualHeadingOffset}deg)`;
  }
  
  arAnimationFrameId = requestAnimationFrame(renderArLoop);
}

function selectArPlace(placeId) {
  closeArView();
  // Call the global function in map.js to show and focus this place in detail!
  if (typeof focusPlace === 'function' && typeof places !== 'undefined') {
    const pl = places.find(p => p.id === placeId);
    if (pl) {
      focusPlace(pl.id, pl.lat, pl.lng, true);
    }
  }
}

function deg2radAr(deg) {
  return deg * (Math.PI / 180);
}

function calculateArDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2radAr(lat2 - lat1);
  const dLon = deg2radAr(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2radAr(lat1)) * Math.cos(deg2radAr(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
}

