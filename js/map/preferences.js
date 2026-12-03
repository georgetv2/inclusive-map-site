// FAVORITES / SAVED PLACES CONTROLLER
    // ==========================================
    let savedPlacesSyncUser = '';
    let savedPlacesSyncPromise = null;
    let savedPlacesSyncedAt = 0;
    let savedPlacesSaveQueue = Promise.resolve();
    const normalizeSavedPlaceIds = ids => Array.from(new Set((Array.isArray(ids) ? ids : []).map(Number).filter(id => Number.isInteger(id) && id > 0)));

    function getSavedPlacesStorageKey() {
      if (typeof currentUser !== 'undefined' && currentUser && currentUser.id) {
        return 'inclusive_user_saved_places_' + currentUser.id;
      }
      return 'inclusive_guest_saved_places';
    }

    function getSavedPlaceIds() {
      const key = getSavedPlacesStorageKey();
      try {
        const raw = localStorage.getItem(key);
        return normalizeSavedPlaceIds(raw ? JSON.parse(raw) : []);
      } catch (e) {
        return [];
      }
    }

    function savePlaceIds(ids, change) {
      const key = getSavedPlacesStorageKey();
      const normalized = normalizeSavedPlaceIds(ids);
      try {
        localStorage.setItem(key, JSON.stringify(normalized));
        updateFavoritesUI();
        updateAllSavedPlacesUI();
      } catch (e) {
        console.error("Failed to save place IDs:", e);
      }
      if (typeof currentUser === 'undefined' || !currentUser?.id) return Promise.resolve();
      const userId = String(currentUser.id);
      const request = savedPlacesSaveQueue.catch(() => {}).then(async () => {
        if (String(currentUser?.id) !== userId) return;
        const response = await fetch('/saved_places.php', {
          method: 'POST', credentials: 'same-origin',
          headers: {'Content-Type':'application/json', 'X-Requested-With':'XMLHttpRequest'},
          body: JSON.stringify(change || {ids: normalized})
        });
        const data = await response.json();
        if (!response.ok || !data.ok) throw new Error(data.error?.message || 'Saved places could not be updated');
        if (String(currentUser?.id) !== userId) return;
        localStorage.setItem(key, JSON.stringify(normalizeSavedPlaceIds(data.ids)));
        savedPlacesSyncedAt = Date.now();
        updateFavoritesUI();
        updateAllSavedPlacesUI();
      });
      savedPlacesSaveQueue = request;
      return request.catch(async error => {
        console.error('Saved places update failed:', error);
        if (String(currentUser?.id) === userId) {
          savedPlacesSyncPromise = null;
          await syncGuestSavedPlacesOnLogin();
          showToast((typeof currentLanguage !== 'undefined' && currentLanguage === 'ge') ? 'შენახული ადგილები ვერ განახლდა. სცადეთ ხელახლა.' : 'Could not update saved places. Please try again.', 'error');
        }
        throw error;
      });
    }

    function isPlaceSaved(placeId) {
      const ids = getSavedPlaceIds();
      return ids.includes(Number(placeId));
    }

    function placeBookmarkLabel(saved) {
      const en = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
      return saved
        ? (en ? 'Remove from saved' : 'შენახულებიდან ამოღება')
        : (en ? 'Save place' : 'ობიექტის შენახვა');
    }

    function placeBookmarkAttributes(placeId) {
      const saved = isPlaceSaved(placeId);
      return `data-save-place-id="${placeId}" aria-pressed="${saved}" aria-label="${placeBookmarkLabel(saved)}"`;
    }

    function placeBookmarkIcon(size = 18) {
      const path = 'M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z';
      return `<svg class="place-bookmark-icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="place-bookmark-fill" d="${path}" fill="currentColor"/><path d="${path}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`;
    }

    async function toggleSavePlace(placeId, event) {
      if (event) {
        event.stopPropagation();
        event.preventDefault();
      }
      if (typeof currentUser === 'undefined' || !currentUser?.id) {
        const en = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
        showToast(en ? 'Please sign in to save this place.' : 'ობიექტის შესანახად საჭიროა ავტორიზაცია.', 'info');
        if (innerWidth > 768 && document.body.classList.contains('place-details-open')) window.closePlaceDetails?.();
        window.openAuthModal?.();
        return;
      }
      if (typeof currentUser !== 'undefined' && currentUser?.id && !await syncGuestSavedPlacesOnLogin()) return;
      const idNum = Number(placeId);
      let ids = getSavedPlaceIds();
      const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
      const isCurrentlySaved = ids.includes(idNum);

      if (isCurrentlySaved) {
        ids = ids.filter(i => i !== idNum);
      } else {
        ids.push(idNum);
      }

      try {
        await savePlaceIds(ids, {place_id: idNum, saved: !isCurrentlySaved});
        showToast(isCurrentlySaved ? (isGe ? 'ობიექტი ამოიღო შენახულებიდან' : 'Removed from saved places') : (isGe ? 'ობიექტი შენახულია' : 'Place saved to favorites'), isCurrentlySaved ? 'info' : 'success');
      } catch (error) { return; }
    }

    function syncGuestSavedPlacesOnLogin() {
      if (typeof currentUser === 'undefined' || !currentUser?.id) return Promise.resolve();
      const userId = String(currentUser.id);
      if (savedPlacesSyncUser === userId && savedPlacesSyncPromise &&
          (savedPlacesSyncedAt === 0 || Date.now() - savedPlacesSyncedAt < 15000)) return savedPlacesSyncPromise;
      savedPlacesSyncUser = userId;
      savedPlacesSyncedAt = 0;
      savedPlacesSyncPromise = (async () => {
        await savedPlacesSaveQueue.catch(() => {});
        if (String(currentUser?.id) !== userId) return false;
        const response = await fetch('/saved_places.php', {credentials:'same-origin', cache:'no-store'});
        const data = await response.json();
        if (!response.ok || !data.ok) throw new Error('Saved places could not be loaded');
        const serverIds = normalizeSavedPlaceIds(data.ids);
        const userKey = getSavedPlacesStorageKey();
        const migrationKey = 'inclusive_saved_places_migrated_' + userId;
        let guestIds = [];
        try { guestIds = normalizeSavedPlaceIds(JSON.parse(localStorage.getItem('inclusive_guest_saved_places') || '[]')); } catch (error) {}
        const legacyIds = localStorage.getItem(migrationKey) === '1' ? [] : getSavedPlaceIds();
        const additions = normalizeSavedPlaceIds([...legacyIds, ...guestIds]);
        let merged = serverIds;
        if (String(currentUser?.id) !== userId) return false;
        if (additions.some(id => !serverIds.includes(id))) {
          const saveResponse = await fetch('/saved_places.php', {
            method:'POST', credentials:'same-origin',
            headers:{'Content-Type':'application/json', 'X-Requested-With':'XMLHttpRequest'},
            body:JSON.stringify({add_ids:additions})
          });
          const saved = await saveResponse.json();
          if (!saveResponse.ok || !saved.ok) throw new Error('Saved places could not be synced');
          merged = normalizeSavedPlaceIds(saved.ids);
        }
        if (String(currentUser?.id) !== userId) return;
        localStorage.setItem(userKey, JSON.stringify(merged));
        localStorage.setItem(migrationKey, '1');
        if (guestIds.length) localStorage.removeItem('inclusive_guest_saved_places');
        updateFavoritesUI();
        savedPlacesSyncedAt = Date.now();
        updateAllSavedPlacesUI();
        return true;
      })().catch(error => {
        if (savedPlacesSyncUser === userId) {
          savedPlacesSyncPromise = null;
          updateAllSavedPlacesUI();
        }
        console.error('Saved places sync failed:', error);
        showToast((typeof currentLanguage !== 'undefined' && currentLanguage === 'ge') ? 'შენახული ადგილები ვერ ჩაიტვირთა. სცადეთ ხელახლა.' : 'Could not load saved places. Please try again.', 'error');
        return false;
      });
      return savedPlacesSyncPromise;
    }

    window.addEventListener('focus', () => {
      if (!document.hidden) void syncGuestSavedPlacesOnLogin();
    });

    function toggleFavoritesDockPopover(event) {
      if (event) event.stopPropagation();
      const popover = document.getElementById('dock-popover-favorites');
      if (!popover) return;
      const isVisible = popover.classList.contains('active');

      const menuPopover = document.getElementById('dock-popover-menu');
      if (menuPopover) menuPopover.classList.remove('active');

      if (isVisible) {
        popover.classList.remove('active');
      } else {
        popover.classList.add('active');
        updateFavoritesUI();
        void syncGuestSavedPlacesOnLogin();
      }
    }

    
    function renderSavedPlacesList(containerId = 'drawer-saved-places-list') {
      const container = document.getElementById(containerId);
      if (!container) return;

      const savedIds = (typeof getSavedPlaceIds === 'function') ? getSavedPlaceIds() : [];
      const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';

      // Update clear all button
      const clearBtn = containerId === 'drawer-saved-places-list' ? document.getElementById('btn-clear-saved') : container.parentElement.querySelector('.btn-clear-saved');
      if (clearBtn) {
        clearBtn.style.display = savedIds.length > 0 ? 'inline-block' : 'none';
        clearBtn.textContent = isGe ? 'ყველას წაშლა' : 'Clear All';
      }

      const countLabel = containerId === 'drawer-saved-places-list' ? document.getElementById('txt-saved-count-label') : document.getElementById('txt-cab-saved-count-label');
      if (countLabel) {
        countLabel.textContent = isGe ? `შენახული ობიექტები (${savedIds.length})` : `Saved Places (${savedIds.length})`;
      }

      const waitingForSavedIds = savedPlacesSyncPromise && !savedPlacesSyncedAt &&
        typeof currentUser !== 'undefined' && String(currentUser?.id) === savedPlacesSyncUser;
      if ((!savedIds.length && waitingForSavedIds) || (savedIds.length && placeCatalogLoading)) {
        container.innerHTML = imvLoadingSkeleton('saved', isGe ? 'შენახული ობიექტები იტვირთება…' : 'Loading saved places…');
        return;
      }

      if (savedIds.length === 0) {
        container.innerHTML = `
          <div style="text-align: center; padding: 40px 16px; color: var(--text-light, #737373); font-family: var(--font-firago);">
            <div style="width: 56px; height: 56px; border-radius: 50%; background: rgba(172,63,9, 0.08); display: inline-flex; align-items: center; justify-content: center; margin-bottom: 12px;">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 28px; color: var(--primary, #da500b);">bookmark_border</span>
            </div>
            <h4 style="margin: 0 0 6px 0; font-weight: 600; font-size: 0.95rem; color: var(--heading, #171717);">${isGe ? 'ჯერ არ გაქვთ შენახული ობიექტები' : 'No Saved Places Yet'}</h4>
            <p style="font-size: 0.8rem; line-height: 1.5; margin: 0; color: #737373;">${isGe ? 'დააჭირეთ შენახვის ღილაკს (🔖) ნებისმიერ ობიექტზე მის სწრაფად საპოვნელად.' : 'Click the bookmark icon (🔖) on any place card to save it for quick access.'}</p>
          </div>
        `;
        return;
      }

      const allPlaces = (typeof places !== 'undefined' && Array.isArray(places)) ? places : [];
      const savedPlaces = allPlaces.filter(p => savedIds.includes(Number(p.id)));

      if (savedPlaces.length === 0) {
        container.textContent = placeCatalogFailed
          ? (isGe ? 'ობიექტები ვერ ჩაიტვირთა.' : 'Could not load places.')
          : (isGe ? 'შენახული ობიექტები ვერ მოიძებნა.' : 'Saved places were not found.');
        return;
      }

      container.classList.add('saved-place-cards');
      if (!container.dataset.placeCardsBound) {
        container.addEventListener('click', event => {
          const button = event.target.closest('.place-category-open');
          if (button && container.contains(button)) openPlaceDetails(Number(button.closest('[data-place-id]').dataset.placeId));
        });
        container.dataset.placeCardsBound = '1';
      }
      container.innerHTML = savedPlaces.map(p => renderPlaceCategoryTile(p, true, false).replace(/ id="place-card-\d+"/, '')).join('');
    }
    window.renderSavedPlacesList = renderSavedPlacesList;

    function updateAllSavedPlacesUI() {
      const savedIds = (typeof getSavedPlaceIds === 'function') ? getSavedPlaceIds() : [];
      const count = savedIds.length;

      const mobileBadge = document.getElementById('mobile-saved-count-badge');
      if (mobileBadge) {
        mobileBadge.textContent = count;
        mobileBadge.style.display = count > 0 ? 'inline-flex' : 'none';
      }
      const mobileSavedButton = document.getElementById('mobile-saved-btn');
      if (mobileSavedButton) {
        const label = currentLanguage === 'ge' ? 'შენახული ადგილები' : 'Saved places';
        mobileSavedButton.setAttribute('aria-label', count > 0 ? `${label} (${count})` : label);
      }

      // 1. Update Rail Badge
      const railBadge = document.getElementById('rail-saved-badge');
      if (railBadge) {
        railBadge.textContent = count;
        railBadge.style.display = count > 0 ? 'inline-flex' : 'none';
      }

      // 2. Update Cabinet Tab Badge
      const cabBadge = document.getElementById('drawer-cab-saved-badge');
      if (cabBadge) {
        cabBadge.textContent = count;
        cabBadge.style.display = count > 0 ? 'inline-flex' : 'none';
      }

      // 3. Update active drawer views if currently viewing saved or cabinet
      const savedView = document.getElementById('drawer-view-saved');
      if (savedView && savedView.classList.contains('active')) {
        renderSavedPlacesList('drawer-saved-places-list');
      }

      const cabSavedPanel = document.getElementById('drawer-cabinet-saved-panel');
      if (cabSavedPanel && cabSavedPanel.style.display !== 'none') {
        renderSavedPlacesList('cabinet-saved-places-list');
      }

      document.querySelectorAll('button[data-save-place-id]').forEach(button => {
        const saved = savedIds.includes(Number(button.dataset.savePlaceId));
        button.setAttribute('aria-pressed', String(saved));
        button.setAttribute('aria-label', placeBookmarkLabel(saved));
      });
    }
    window.updateAllSavedPlacesUI = updateAllSavedPlacesUI;

    async function clearAllSavedPlaces() {
      const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
      if (confirm(isGe ? 'ნამდვილად გსურთ ყველა შენახული ობიექტის წაშლა?' : 'Are you sure you want to clear all saved places?')) {
        if (typeof currentUser !== 'undefined' && currentUser?.id && !await syncGuestSavedPlacesOnLogin()) return;
        try {
          await savePlaceIds([]);
          showToast(isGe ? 'შენახული ობიექტები გასუფთავდა' : 'All saved places cleared', 'info');
        } catch (error) {}
      }
    }
    window.clearAllSavedPlaces = clearAllSavedPlaces;

    function updateFavoritesUI() {
      const savedIds = getSavedPlaceIds();
      const badge = document.getElementById('dock-favorites-count-badge');
      if (badge) {
        if (savedIds.length > 0) {
          badge.textContent = savedIds.length;
          badge.style.display = 'flex';
        } else {
          badge.style.display = 'none';
        }
      }

      const container = document.getElementById('dock-favorites-list');
      if (!container) return;
      const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';

      if (savedIds.length === 0) {
        container.innerHTML = `
          <div style="text-align: center; padding: 20px 10px; color: var(--text-light, #737373); font-size: 0.84rem; font-family: var(--font-firago);">
            <div style="font-size: 2rem; margin-bottom: 6px;"><img src="assets/fci/bookmark.svg" style="width: 32px; height: 32px; vertical-align: middle; display: inline-block; filter: grayscale(100%) opacity(0.4);" alt="" /></div>
            ${isGe ? 'ჯერ არ გაქვთ შენახული ობიექტები' : 'No saved places yet'}
          </div>
        `;
        return;
      }

      const savedPlacesList = places.filter(p => savedIds.includes(Number(p.id)));

      container.innerHTML = savedPlacesList.map(place => {
        const pName = isGe ? (place.titleGE || place.name || place.name_ge) : (place.titleEN || place.name_en || place.name);
        
        let rawScore = place.score !== undefined ? place.score : (place.rating !== undefined ? place.rating : 90);
        let scoreNum = Number(rawScore);
        if (isNaN(scoreNum) || scoreNum <= 0) {
          scoreNum = 90;
        } else if (scoreNum <= 5) {
          scoreNum = Math.round((scoreNum / 5.0) * 100);
        } else {
          scoreNum = Math.round(scoreNum);
        }
        scoreNum = Math.min(100, Math.max(0, scoreNum));
        const scoreText = isGe ? `${accessibilityIcon('wheelchair', 13)} ${scoreNum}% ადაპტირებული` : `♿ ${scoreNum}% Accessible`;

        return `
          <div onclick="focusPlace(${place.id}, ${place.lat}, ${place.lng}, true); toggleFavoritesDockPopover();" style="display: flex; align-items: center; justify-content: space-between; gap: 8px; background: var(--palette-surface, #f8f8f8); padding: 8px 10px; border-radius: 12px; border: none; cursor: pointer; transition: background 0.2s;">
            <div style="display: flex; align-items: center; gap: 8px; overflow: hidden;">
              <span style="font-size: 1.1rem; flex-shrink: 0;"><img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block;" alt="" aria-hidden="true" /></span>
              <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                <div style="font-weight: 400; font-size: 0.8rem; color: var(--heading, #171717); font-family: var(--font-firago); text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${pName}</div>
                <div style="font-size: 0.7rem; color: #15803d; font-weight: 400;">${scoreText}</div>
              </div>
            </div>
            <button onclick="toggleSavePlace(${place.id}, event)" title="${isGe ? 'ამოღება' : 'Remove'}" style="background: none; border: none; cursor: pointer; padding: 4px; flex-shrink: 0;"><img src="assets/fci/bookmark.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block; filter: none;" alt="" /></button>
          </div>
        `;
      }).join('');
    }

    function transliterateGeorgianToEnglish(text) {
      if (!text) return '';
      let result = text;
      const terms = [
        { ge: 'ქუჩა', en: 'St' },
        { ge: 'ქ\\.', en: 'St' },
        { ge: 'გამზირი', en: 'Ave' },
        { ge: 'გამზ\\.', en: 'Ave' },
        { ge: 'შესახვევი', en: 'Turn' },
        { ge: 'შეს\\.', en: 'Turn' },
        { ge: 'ჩიხი', en: 'Lane' },
        { ge: 'მოედანი', en: 'Sq' },
        { ge: 'მოედ\\.', en: 'Sq' },
        { ge: 'გზატკეცილი', en: 'Hwy' },
        { ge: 'გზატ\\.', en: 'Hwy' }
      ];
      terms.forEach(t => {
        const regex = new RegExp(t.ge, 'gi');
        result = result.replace(regex, t.en);
      });
      const charMap = {
        'ა': 'a', 'ბ': 'b', 'გ': 'g', 'დ': 'd', 'ე': 'e', 'ვ': 'v', 'ზ': 'z', 'თ': 't',
        'ი': 'i', 'კ': 'k', 'ლ': 'l', 'მ': 'm', 'ნ': 'n', 'ო': 'o', 'პ': 'p', 'ჟ': 'zh',
        'რ': 'r', 'ს': 's', 'ტ': 't', 'უ': 'u', 'ფ': 'f', 'ქ': 'k', 'ღ': 'gh', 'ყ': 'q',
        'შ': 'sh', 'ჩ': 'ch', 'ც': 'ts', 'ძ': 'dz', 'წ': 'ts', 'ჭ': 'ch', 'ხ': 'kh', 'ჯ': 'j', 'ჰ': 'h'
      };
      let transliterated = '';
      for (let i = 0; i < result.length; i++) {
        const char = result[i];
        const lowerChar = char.toLowerCase();
        if (charMap[char]) {
          transliterated += charMap[char];
        } else if (charMap[lowerChar]) {
          const trans = charMap[lowerChar];
          transliterated += trans.charAt(0).toUpperCase() + trans.slice(1);
        } else {
          transliterated += char;
        }
      }
      return transliterated;
    }

    function updateLogo(isDark) {
      const logoImg = document.getElementById('logo-maps-img');
      const railLogo = document.getElementById('rail-logo-img');
      if (logoImg) logoImg.src = '/images/inclusivemap-wordmark-20261112.webp';
      if (railLogo) railLogo.src = '/images/inclusivemap-wordmark-20261112.webp';
    }

    // Swapping languages with clean page refresh / redirection
    function switchLanguage(lang) {
      const isCurrentlyEn = window.location.pathname.startsWith('/en') || window.location.pathname.startsWith('/maps/en');
      const targetIsEn = (lang === 'en');
      currentLanguage = lang;

      // Persist language in cookie (1 year) and localStorage
      document.cookie = "lang=" + lang + ";path=/;max-age=31536000;Secure;SameSite=Lax";
      try {
        localStorage.setItem('inclusivehub_lang', lang);
      } catch(e) {}

      // Hard redirect if switching to the other language
      if (targetIsEn !== isCurrentlyEn) {
        const placeAlternate = window.imvPlaceRoute?.alternates?.[targetIsEn ? 'en' : 'ka'];
        if (placeAlternate) {
          window.location.href = placeAlternate + window.location.search + window.location.hash;
          return;
        }
        if (/^\/(?:en\/)?tourism\/?$/.test(window.location.pathname)) {
          window.location.href = targetIsEn ? '/en/tourism' : '/tourism';
          return;
        }
        const profileRoute = window.location.pathname.match(/^\/(?:en\/)?([uv]\/[^/]+)\/?$/i);
        if (profileRoute) {
          window.location.href = (targetIsEn ? '/en/' : '/') + profileRoute[1] + window.location.search;
          return;
        }
        if (targetIsEn) {
          window.location.href = '/en';
        } else {
          window.location.href = '/';
        }
        return;
      }

      if (typeof updateAuthProfileUI === 'function') {
        updateAuthProfileUI();
      }

      if (typeof updateCompanionRequestModalLanguage === 'function') {
        updateCompanionRequestModalLanguage(lang);
      }
            // Update Companion Request Drawer duration and labels
      const lblDrawerReqDate = document.getElementById('lbl-drawer-req-date');
      if (lblDrawerReqDate) lblDrawerReqDate.textContent = lang === 'ge' ? 'თარიღი' : 'Date';
      const lblDrawerReqStart = document.getElementById('lbl-drawer-req-start');
      if (lblDrawerReqStart) lblDrawerReqStart.textContent = lang === 'ge' ? 'დაწყება' : 'Start';
      const lblDrawerReqEnd = document.getElementById('lbl-drawer-req-end');
      if (lblDrawerReqEnd) lblDrawerReqEnd.textContent = lang === 'ge' ? 'დასრულება' : 'End';
      const txtDrawerDuration = document.getElementById('txt-drawer-duration-label');
      if (txtDrawerDuration) txtDrawerDuration.textContent = lang === 'ge' ? 'მეგზურობის ხანგრძლივობა:' : 'Assistance Duration:';
      
      const txtCabVolStatsTitle = document.getElementById('txt-cab-vol-stats-title');
      if (txtCabVolStatsTitle) txtCabVolStatsTitle.textContent = lang === 'ge' ? 'მოხალისის სტატისტიკა' : 'Volunteer Statistics';
      const txtCabHrsUnit = document.getElementById('txt-cab-hrs-unit');
      if (txtCabHrsUnit) txtCabHrsUnit.textContent = lang === 'ge' ? 'სთ' : 'hrs';
      const txtCabVolHoursLabel = document.getElementById('txt-cab-vol-hours-label');
      if (txtCabVolHoursLabel) txtCabVolHoursLabel.textContent = lang === 'ge' ? 'გატარებული დრო' : 'Time Contributed';
      const txtCabVolMissionsLabel = document.getElementById('txt-cab-vol-missions-label');
      if (txtCabVolMissionsLabel) txtCabVolMissionsLabel.textContent = lang === 'ge' ? 'შესრულებული მისია' : 'Completed Missions';

      if (typeof updateDrawerCompanionDuration === 'function') {
        updateDrawerCompanionDuration();
      }

      if (typeof updateAcceptRequestModalLanguage === 'function') {
        updateAcceptRequestModalLanguage(lang);
      }
      if (typeof updateAuthModalLanguage === 'function') {
        updateAuthModalLanguage(lang);
      }

      // Translate dynamically added / custom elements
      const txtCabinetLogoutBtn = document.getElementById('txt-cabinet-logout-btn');
      if (txtCabinetLogoutBtn) {
        txtCabinetLogoutBtn.textContent = lang === 'ge' ? 'გასვლა' : 'Logout';
      }
      const lblReqCurrentLocation = document.getElementById('lbl-req-current-location');
      if (lblReqCurrentLocation) {
        lblReqCurrentLocation.textContent = lang === 'ge' ? 'ჩემი ლოკაცია' : 'My Location';
      }
      const lblReviewDesc = document.getElementById('lbl-review-desc');
      if (lblReviewDesc) {
        lblReviewDesc.textContent = lang === 'ge' ? 'გთხოვთ შეაფასოთ მოხალისის მიერ გაწეული დახმარება:' : 'Please rate the assistance provided by the volunteer:';
      }
      const lblReviewComment = document.getElementById('lbl-review-comment');
      if (lblReviewComment) {
        lblReviewComment.textContent = lang === 'ge' ? 'კომენტარი (სურვილისამებრ)' : 'Comment (Optional)';
      }
      const volunteerReviewComment = document.getElementById('volunteer-review-comment');
      if (volunteerReviewComment) {
        volunteerReviewComment.placeholder = lang === 'ge' ? 'დაწერეთ თქვენი აზრი მოხალისეზე...' : 'Write your opinion about the volunteer...';
      }
      const btnReviewSubmit = document.getElementById('btn-review-submit');
      if (btnReviewSubmit) {
        btnReviewSubmit.textContent = lang === 'ge' ? 'შეფასების გაგზავნა' : 'Submit Review';
      }
      const btnChatPhoto = document.getElementById('btn-chat-photo');
      if (btnChatPhoto) {
        btnChatPhoto.title = lang === 'ge' ? 'ფოტოს ატვირთვა' : 'Upload photo';
      }
      const txtMapLoading = document.getElementById('txt-map-loading');
      if (txtMapLoading) {
        txtMapLoading.textContent = lang === 'ge' ? 'რუკა იტვირთება...' : 'Loading map...';
      }
      
      // Update toggle buttons active class (both GE and EN)
      document.querySelectorAll('.lang-btn').forEach(btn => {
        const btnLang = btn.getAttribute('data-lang') || (btn.textContent.trim().toUpperCase().includes('GE') ? 'ge' : 'en');
        btn.classList.toggle('active', btnLang === lang);
      });

      // Update Apple Rail Navigation Items
      const railPlaces = document.getElementById('rail-btn-places');
      if (railPlaces) {
        railPlaces.title = lang === 'ge' ? 'მოძებნე ობიექტი' : 'Search Places';
        const lbl = railPlaces.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'მოძებნე ობიექტი' : 'Search Places';
      }
      const railSaved = document.getElementById('rail-btn-saved');
      if (railSaved) {
        railSaved.title = lang === 'ge' ? 'შენახული ობიექტები' : 'Saved Places';
        const lbl = railSaved.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'შენახულები' : 'Saved';
      }
      const railCompanion = document.getElementById('rail-btn-companion');
      if (railCompanion) {
        railCompanion.title = lang === 'ge' ? 'მეგზურის მოთხოვნა' : 'Request Companion';
        const lbl = railCompanion.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'მეგზური' : 'Companion';
      }
      const railScanner = document.getElementById('rail-btn-scanner');
      if (railScanner) {
        railScanner.title = lang === 'ge' ? 'AI სკანერი' : 'AI Scanner';
        const lbl = railScanner.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'AI სკანერი' : 'AI Scanner';
      }
      const railAssistant = document.getElementById('rail-btn-assistant');
      if (railAssistant) {
        railAssistant.title = lang === 'ge' ? 'AI ასისტენტი' : 'AI Assistant';
        const lbl = railAssistant.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'AI ასისტენტი' : 'AI Assistant';
      }
      const railMessages = document.getElementById('rail-btn-messages');
      if (railMessages) {
        railMessages.title = lang === 'ge' ? 'ჩატი' : 'Chat';
        const lbl = railMessages.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'შეტყობინებები' : 'Messages';
      }
      const railAddPlace = document.getElementById('rail-btn-add-place');
      if (railAddPlace) {
        railAddPlace.title = lang === 'ge' ? 'ბიზნესისთვის' : 'For businesses';
        const lbl = railAddPlace.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'ბიზნესისთვის' : 'For businesses';
      }
      const railHub = document.getElementById('rail-btn-hub');
      if (railHub) {
        railHub.title = lang === 'ge' ? 'ჰაბის სერვისები' : 'Inclusive Hub Services';
        const lbl = railHub.querySelector('.apple-rail-item-label');
        if (lbl) lbl.textContent = lang === 'ge' ? 'ჰაბის სერვისები' : 'Hub Services';
      }
      const railGroupMain = document.getElementById('rail-group-main-label');
      if (railGroupMain) railGroupMain.textContent = lang === 'ge' ? 'მთავარი' : 'Main';
      const railGroupSmart = document.getElementById('rail-group-smart-label');
      if (railGroupSmart) railGroupSmart.textContent = lang === 'ge' ? 'ჭკვიანი სერვისები' : 'Smart services';
      const railAboutTitle = document.getElementById('rail-about-title');
      if (railAboutTitle) railAboutTitle.textContent = lang === 'ge' ? 'ინკლუზიური რუკა' : 'Inclusive Map';
      const railAboutDesc = document.getElementById('rail-about-desc');
      if (railAboutDesc) railAboutDesc.textContent = lang === 'ge' ? 'ნახე, როგორ მუშაობს პლატფორმა' : 'See how the platform works';
      const railAboutBtn = document.querySelector('.apple-rail-about-btn');
      if (railAboutBtn) {
        railAboutBtn.textContent = lang === 'ge' ? 'გაიგე მეტი' : 'Learn More';
      }
      document.querySelectorAll('.apple-rail-vol-label').forEach(el => {
        el.textContent = lang === 'ge' ? 'მოხალისის რეჟიმი' : 'Volunteer Mode';
      });
      document.querySelectorAll('.apple-rail-auth-text').forEach(el => {
        el.textContent = lang === 'ge' ? 'შესვლა' : 'Login';
      });
      document.querySelectorAll('.apple-rail-lang-btn').forEach(btn => {
        btn.classList.toggle('active', btn.textContent.trim().toLowerCase() === lang);
      });

      // Update Search & Filters in Drawer
      const searchInp = document.getElementById('search-input');
      if (searchInp) {
        searchInp.placeholder = lang === 'ge' ? 'ძიება' : 'Search';
        searchInp.setAttribute('aria-label', lang === 'ge' ? 'ძიება' : 'Search');
      }
      const lblNearMe = document.getElementById('lbl-near-me-text');
      if (lblNearMe) {
        lblNearMe.textContent = lang === 'ge' ? 'ჩემთან ახლოს' : 'Near Me';
      }
      const lblFilter = document.getElementById('lbl-filter-text');
      if (lblFilter) {
        lblFilter.textContent = lang === 'ge' ? 'ფილტრები' : 'Filters';
      }

      // Update Drawer Header if function exists
      if (typeof window.updateDrawerHeader === 'function' && typeof currentDrawerView !== 'undefined') {
        window.updateDrawerHeader(currentDrawerView);
      }

      // Update Cabinet Nav Tabs
      const tabMissions = document.getElementById('drawer-cab-tab-missions');
      if (tabMissions) {
        const span = tabMissions.querySelector('span:not(.material-symbols-rounded)');
        if (span) span.textContent = lang === 'ge' ? 'ჩემი მისიები' : 'My Missions';
      }
      const tabSaved = document.getElementById('drawer-cab-tab-saved');
      if (tabSaved) {
        const span = tabSaved.querySelector('span:not(.material-symbols-rounded):not(.drawer-tab-badge)');
        if (span) span.textContent = lang === 'ge' ? 'შენახული ობიექტები' : 'Saved Places';
      }
      const tabProfile = document.getElementById('drawer-cab-tab-profile');
      if (tabProfile) {
        const span = tabProfile.querySelector('span:not(.material-symbols-rounded)');
        if (span) span.textContent = lang === 'ge' ? 'პროფილის რედაქტირება' : 'Edit Profile';
      }

      // Update Saved list UI if present
      if (typeof updateAllSavedPlacesUI === 'function') {
        updateAllSavedPlacesUI();
      }

      // Update text variables on elements
      const sidebarSubtitle = document.getElementById('txt-sidebar-subtitle');
      if (sidebarSubtitle) {
        sidebarSubtitle.textContent = t[lang].catalogSubtitle;
      }
      const txtBtnBack = document.getElementById('txt-btn-back');
      if (txtBtnBack) {
        txtBtnBack.textContent = t[lang].backToSite;
      }
      document.getElementById('search-input').placeholder = t[lang].searchPlaceholder;
      const txtAddPlace = document.querySelector('.btn-add-place-text');
      if (txtAddPlace) {
        txtAddPlace.textContent = lang === 'ge' ? 'ობიექტის დამატება' : 'Add property';
      }
      const txtMobileToggle = document.getElementById('txt-mobile-toggle');
      if (txtMobileToggle) {
        txtMobileToggle.textContent = isMobileListView ? t[lang].viewMap : t[lang].viewList;
      }
      
      const navScannerLabel = document.getElementById('mobile-nav-scanner-label');
      if (navScannerLabel) {
        navScannerLabel.textContent = lang === 'ge' ? 'სკანერი' : 'Scanner';
      }
      const navRouteLabel = document.getElementById('mobile-nav-route-label');
      if (navRouteLabel) {
        navRouteLabel.textContent = lang === 'ge' ? 'მარშრუტი' : 'Route';
      }
      const navChatLabel = document.getElementById('mobile-nav-chat-label');
      if (navChatLabel) {
        navChatLabel.textContent = lang === 'ge' ? 'ჩატი' : 'Chat';
      }
      const navHubLabel = document.getElementById('mobile-nav-hub-label');
      if (navHubLabel) {
        navHubLabel.textContent = lang === 'ge' ? 'ჰაბი' : 'Hub';
      }
      const chatListTitle = document.getElementById('chat-list-modal-title');
      if (chatListTitle) {
        chatListTitle.innerHTML = lang === 'ge' ? '<img src="assets/fci/voice_presentation.svg" style="width: 22px; height: 22px; vertical-align: middle; display: inline-block;" alt="" /> ჩატი' : '<img src="assets/fci/voice_presentation.svg" style="width: 22px; height: 22px; vertical-align: middle; display: inline-block;" alt="" /> Chat';
      }
      
      const navToggleBtn = document.getElementById('mobile-nav-toggle');
      if (navToggleBtn && !navToggleBtn.querySelector('.imv-dock-icon-static')) {
        if (isMobileListView) {
          navToggleBtn.innerHTML = `
            <div class="mobile-nav-icon">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
            </div>
            <span class="mobile-nav-label">${lang === 'ge' ? 'რუკა' : 'Map'}</span>
          `;
        } else {
          navToggleBtn.innerHTML = `
            <div class="mobile-nav-icon">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M1 9h22M1 4h22M1 14h22M1 19h22"/></svg>
            </div>
            <span class="mobile-nav-label">${lang === 'ge' ? 'სია' : 'List'}</span>
          `;
        }
      }
      
      const filtersToggle = document.getElementById('btn-toggle-filters');
      if (filtersToggle) {
        filtersToggle.setAttribute('title', lang === 'ge' ? 'ფილტრი' : 'Filter');
      }
      

      
      const siteDescDesktop = document.getElementById('txt-site-description-desktop');
      if (siteDescDesktop) {
        siteDescDesktop.innerHTML = t[lang].siteDescription;
      }
      const siteDescMobile = document.getElementById('txt-site-description-mobile');
      if (siteDescMobile) {
        siteDescMobile.innerHTML = t[lang].siteDescription;
      }

      const lblSiteDescTitle = document.getElementById('lbl-site-desc-title');
      if (lblSiteDescTitle) {
        lblSiteDescTitle.innerHTML = accessibilityIcon('other', 18) + ' ' + (lang === 'ge' ? 'ინკლუზიური რუკის შესახებ' : 'About Inclusive Maps');
      }

      const btnScrambleDescDesktop = document.getElementById('btn-scramble-desc-desktop');
      if (btnScrambleDescDesktop) {
        btnScrambleDescDesktop.innerHTML = (lang === 'ge' ? 'გაიგე მეტი' : 'Learn More') +
          ' <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="margin-left: 2px; vertical-align: middle;"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>';
      }

      const btnScrambleDescMobile = document.getElementById('btn-scramble-desc-mobile');
      if (btnScrambleDescMobile) {
        btnScrambleDescMobile.innerHTML = (lang === 'ge' ? 'გაიგე მეტი' : 'Learn More') +
          ' <svg aria-hidden="true" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="margin-left: 2px; vertical-align: middle;"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>';
      }
      
      const accTitle = document.getElementById('txt-accordion-title');
      if (accTitle) {
        accTitle.textContent = t[lang].accordionTitle;
      }
      
      const accContent = document.getElementById('site-description-content');
      if (typeof isDescriptionExpanded !== 'undefined' && isDescriptionExpanded && accContent) {
        setTimeout(() => {
          accContent.style.maxHeight = accContent.scrollHeight + 'px';
        }, 50);
      }

      // Update filter labels
      const featuresLabel = document.getElementById('txt-filter-features-label');
      if (featuresLabel) {
        featuresLabel.textContent = (lang === 'ge' ? 'ფილტრები' : 'Filters') + ':';
      }
      const categoriesLabel = document.getElementById('txt-filter-categories-label');
      if (categoriesLabel) {
        categoriesLabel.textContent = (lang === 'ge' ? 'კატეგორია' : 'Category') + ':';
      }

      // Update accessibility feature filter buttons
      document.querySelectorAll('.feature-filter-btn').forEach(btn => {
        const feat = btn.getAttribute('data-feature');
        const key = 'filter' + feat.charAt(0).toUpperCase() + feat.slice(1);
        btn.textContent = t[lang][key];
      });

      // Update Add Place header button
      const addPlaceBtn = document.getElementById('btn-add-place');
      const addPlaceText = document.querySelector('.btn-add-place-text');
      if (addPlaceText) {
        addPlaceText.textContent = t[lang].addPlaceBtn.replace('➕', '').trim();
      }

      // Update UGC form modal contents
      const modalTitle = document.getElementById('txt-modal-title');
      if (modalTitle) modalTitle.textContent = t[lang].addPlaceTitle;
      const nameGe = document.getElementById('txt-label-name-ge');
      if (nameGe) nameGe.textContent = t[lang].labelNameGe;
      const nameEn = document.getElementById('txt-label-name-en');
      if (nameEn) nameEn.textContent = t[lang].labelNameEn;
      const addrGe = document.getElementById('txt-label-address-ge');
      if (addrGe) addrGe.textContent = t[lang].labelAddressGe;
      const addrEn = document.getElementById('txt-label-address-en');
      if (addrEn) addrEn.textContent = t[lang].labelAddressEn;
      const catLabel = document.getElementById('txt-label-category');
      if (catLabel) catLabel.textContent = t[lang].labelCategory;
      const locLabel = document.getElementById('txt-label-location');
      if (locLabel) locLabel.textContent = t[lang].labelLocation;
      const btnGetLoc = document.getElementById('btn-get-location');
      if (btnGetLoc) btnGetLoc.textContent = t[lang].btnGetLocation;
      const photoLabel = document.getElementById('txt-label-photo-url');
      if (photoLabel) photoLabel.textContent = t[lang].labelPhotoUrl;
      const btnSubmit = document.getElementById('btn-form-submit');
      if (btnSubmit) btnSubmit.textContent = t[lang].submitBtn;
      const btnCancel = document.getElementById('btn-form-cancel');
      if (btnCancel) btnCancel.textContent = t[lang].cancelBtn;

      const aiScannerText = document.querySelector('.btn-ai-scanner-text');
      if (aiScannerText) {
        aiScannerText.textContent = lang === 'ge' ? 'AI სკანერი' : 'AI Scanner';
      }
      const scannerTitle = document.getElementById('txt-scanner-title');
      if (scannerTitle) {
        scannerTitle.textContent = lang === 'ge' ? 'AI ბარიერების სკანერი' : 'AI Barrier Scanner';
      }
      const scannerBtnCapture = document.getElementById('scanner-btn-capture');
      if (scannerBtnCapture) {
        scannerBtnCapture.innerHTML = `📸 <span>${lang === 'ge' ? 'ფოტოს გადაღება' : 'Take Photo'}</span>`;
      }
      const scannerBtnRetake = document.getElementById('scanner-btn-retake');
      if (scannerBtnRetake) {
        scannerBtnRetake.innerHTML = `🔄 <span>${lang === 'ge' ? 'თავიდან გადაღება' : 'Retake'}</span>`;
      }
      const scannerBtnAnalyze = document.getElementById('scanner-btn-analyze');
      if (scannerBtnAnalyze) {
        scannerBtnAnalyze.innerHTML = `<img src="assets/fci/search.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> <span>${lang === 'ge' ? 'ანალიზი' : 'Analyze'}</span>`;
      }
      const scannerBtnSubmit = document.getElementById('scanner-btn-submit');
      if (scannerBtnSubmit) {
        scannerBtnSubmit.innerHTML = `📤 <span>${lang === 'ge' ? 'რეპორტის გაგზავნა' : 'Send Report'}</span>`;
      }
      const labelScannerComment = document.getElementById('lbl-scanner-comment');
      if (labelScannerComment) {
        labelScannerComment.textContent = lang === 'ge' ? 'დამატებითი კომენტარი (სურვილისამებრ)' : 'Additional Comment (Optional)';
      }
      const labelScannerAddress = document.getElementById('lbl-scanner-address');
      if (labelScannerAddress) {
        labelScannerAddress.textContent = lang === 'ge' ? 'მისამართი ან ობიექტის სახელი (სურვილისამებრ)' : 'Address or Place Name (Optional)';
      }

      const lblVolunteerModeBtn = document.getElementById('lbl-volunteer-mode-btn');
      if (lblVolunteerModeBtn) {
        lblVolunteerModeBtn.textContent = lang === 'ge' ? 'ვარ მოხალისე' : 'Volunteer';
      }

      // Dock Elements Translation
      const lblDockHub = document.getElementById('lbl-dock-hub');
      if (lblDockHub) lblDockHub.textContent = lang === 'ge' ? 'ჰაბი' : 'Hub';

      const btnDockHub = document.getElementById('dock-btn-hub');
      if (btnDockHub) btnDockHub.setAttribute('title', lang === 'ge' ? 'ინკლუზიური საერთაშორისო ჰაბი' : 'Inclusive International Hub');

      const lblDockAiChat = document.getElementById('lbl-dock-ai-chat');
      if (lblDockAiChat) lblDockAiChat.textContent = lang === 'ge' ? 'ასისტენტი' : 'Assistant';

      const lblDockScanner = document.getElementById('lbl-dock-scanner');
      if (lblDockScanner) lblDockScanner.textContent = lang === 'ge' ? 'სკანერი' : 'Scanner';

      const lblDockQuickFilters = document.getElementById('lbl-dock-quick-filters');
      if (lblDockQuickFilters) lblDockQuickFilters.textContent = lang === 'ge' ? 'ფილტრები' : 'Filters';

      const btnDockQuickFilters = document.getElementById('dock-btn-quick-filters');
      if (btnDockQuickFilters) btnDockQuickFilters.setAttribute('title', lang === 'ge' ? 'ადაპტაციის სწრაფი ფილტრები' : 'Quick Accessibility Filters');

      const txtFilterRamp = document.getElementById('txt-dock-filter-ramp');
      if (txtFilterRamp) txtFilterRamp.textContent = lang === 'ge' ? 'პანდუსი' : 'Ramp';

      const txtFilterToilet = document.getElementById('txt-dock-filter-toilet');
      if (txtFilterToilet) txtFilterToilet.textContent = lang === 'ge' ? 'საპირფარეშო' : 'Accessible Toilet';

      const txtFilterParking = document.getElementById('txt-dock-filter-parking');
      if (txtFilterParking) txtFilterParking.textContent = lang === 'ge' ? 'შშმპ პარკინგი' : 'PWD Parking';

      const txtFilterBraille = document.getElementById('txt-dock-filter-braille');
      if (txtFilterBraille) txtFilterBraille.textContent = lang === 'ge' ? 'ბრაილი / ტაქტილური' : 'Braille / Tactile';

      const lblDockNearMe = document.getElementById('lbl-dock-near-me');
      if (lblDockNearMe) lblDockNearMe.textContent = lang === 'ge' ? 'ჩემთან ახლოს' : 'Near Me';

      const btnDockNearMe = document.getElementById('dock-btn-near-me');
      if (btnDockNearMe) btnDockNearMe.setAttribute('title', lang === 'ge' ? 'ჩემთან უახლოესი ადაპტირებული ობიექტი' : 'Nearest Accessible Venue');

      const dockVolText = document.querySelector('.dock-volunteer-text');
      if (dockVolText) dockVolText.textContent = lang === 'ge' ? 'მოხალისე' : 'Volunteer';

      const dockBtnMenuIcon = document.querySelector('.dock-btn-icon');
      if (dockBtnMenuIcon) {
        dockBtnMenuIcon.setAttribute('title', lang === 'ge' ? 'მენიუ' : 'Menu');
        dockBtnMenuIcon.setAttribute('aria-label', lang === 'ge' ? 'ინფორმაციის მენიუ' : 'Information Menu');
      }

      const txtDockMenuTitle = document.getElementById('txt-dock-menu-title');
      if (txtDockMenuTitle) txtDockMenuTitle.textContent = lang === 'ge' ? 'ინფორმაცია' : 'Information';

      const txtDockMenuAbout = document.getElementById('txt-dock-menu-about');
      if (txtDockMenuAbout) txtDockMenuAbout.textContent = lang === 'ge' ? 'ჩვენს შესახებ' : 'About Us';

      const txtDockMenuFaq = document.getElementById('txt-dock-menu-faq');
      if (txtDockMenuFaq) txtDockMenuFaq.textContent = lang === 'ge' ? 'ხშირად დასმული კითხვები' : 'FAQ';

      const txtDockMenuContact = document.getElementById('txt-dock-menu-contact');
      if (txtDockMenuContact) txtDockMenuContact.textContent = lang === 'ge' ? 'კონტაქტი' : 'Contact Us';

      // Dock Popover Modals Translation
      const dockModalAboutTitle = document.getElementById('txt-dock-modal-about-title');
      if (dockModalAboutTitle) dockModalAboutTitle.textContent = lang === 'ge' ? 'ჩვენს შესახებ' : 'About Us';

      const dockModalAboutBody = document.getElementById('txt-dock-modal-about-body');
      if (dockModalAboutBody) {
        if (lang === 'ge') {
          dockModalAboutBody.innerHTML = `
            <p><span>ინკლუზიური რუკა (Inclusive Maps)</span> წარმოადგენს ა(ა)იპ <span>„ინკლუზიური საერთაშორისო ჰაბის“</span> მოწინავე ტექნოლოგიურ პროექტს, რომელიც შექმნილია შშმ პირებისთვის დამოუკიდებელი გადაადგილებისა და თანაბარი შესაძლებლობების შესაქმნელად.</p>
            <p style="margin-top: 12px;">ჩვენი მისიაა ქვეყანაში ინკლუზიური და ხელმისაწვდომი გარემოს შექმნის ხელშეწყობა. პროექტის ფარგლებში შშმ პირებს ეძლევათ შესაძლებლობა მარტივად მოიძიონ მათ საჭიროებებზე ადაპტირებული საჯარო თუ კერძო სივრცეები (როგორიცაა პანდუსები, ლიფტები, სველი წერტილები და სხვა) და საჭიროების შემთხვევაში დაუკავშირდნენ მოხალისე მეგზურებს, რომლებიც დაეხმარებიან მათ გადაადგილებაში.</p>
            <div style="margin-top: 16px; padding: 16px; background: rgba(172,63,9, 0.05); border-left: 4px solid var(--primary); border-radius: 8px;">
              <h4 style="margin: 0 0 8px 0; font-family: var(--font-firago); font-weight: 400; color: var(--primary);">კერძო სექტორისა და ბიზნესის სოციალური პასუხისმგებლობა</h4>
              <p style="margin: 0; font-size: 0.88rem; color: var(--text);">კომპანიებსა და ბიზნესებს აქვთ უნიკალური შესაძლებლობა განათავსონ თავიანთი ობიექტები ჩვენს პლატფორმაზე. ეს არის საუკეთესო გზა კომპანიებისთვის, რათა <span>გაზარდონ თავიანთი სოციალური პასუხისმგებლობა შშმ პირების მიმართ</span>, აჩვენონ საზოგადოებას, რომ ზრუნავენ თანაბარ ხელმისაწვდომობაზე და გახადონ თავიანთი სერვისები ყველასთვის ხელმისაწვდომი. ხელმისაწვდომი გარემოს პოპულარიზაცია ზრდის ბიზნესის რეპუტაციას და ხელს უწყობს თანასწორ საზოგადოებას.</p>
            </div>
          `;
        } else {
          dockModalAboutBody.innerHTML = `
            <p><span>Inclusive Maps</span> is an innovative technological project by the non-profit organization <span>"Inclusive Hub"</span>, designed to foster independent mobility and equal opportunities for Persons with Disabilities (PWDs).</p>
            <p style="margin-top: 12px;">Our mission is to support the creation of an inclusive and accessible environment across the country. Through the platform, PWDs can easily locate venues adapted to their needs (such as ramps, elevators, accessible restrooms, tactile paving, etc.) and connect with volunteer companions for mobility assistance and socialization.</p>
            <div style="margin-top: 16px; padding: 16px; background: rgba(172,63,9, 0.05); border-left: 4px solid var(--primary); border-radius: 8px;">
              <h4 style="margin: 0 0 8px 0; font-family: var(--font-firago); font-weight: 400; color: var(--primary);">Corporate Social Responsibility (CSR)</h4>
              <p style="margin: 0; font-size: 0.88rem; color: var(--text);">Private companies and businesses have a unique opportunity to feature their venues on our platform. This is the best way for organizations to <span>enhance their corporate social responsibility towards PWDs</span>, demonstrate to the public their commitment to equal accessibility, and make their services accessible to everyone. Promoting an accessible environment enhances corporate reputation and fosters an inclusive society.</p>
            </div>
          `;
        }
      }

      const runtimeContact = window.siteConfig?.contact || {};
      const runtimeBusiness = window.siteConfig?.business || {};
      const escapeRuntime = value => String(value ?? '').replace(/[&<>\"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#039;'}[char]));
      const businessAnnualFee = escapeRuntime(runtimeBusiness.annual_fee ?? 35);
      const contactEmail = escapeRuntime(runtimeContact.email || 'info@inclusivehub.ge');
      const contactPhoneDisplay = escapeRuntime(runtimeContact.phone_display || '+995 591 49 99 66');
      const contactPhoneHref = escapeRuntime(runtimeContact.phone_href || '+995591499966');
      const contactAddressGe = escapeRuntime(runtimeContact.address_ge || '');
      const contactAddressEn = escapeRuntime(runtimeContact.address_en || '');
      const dockModalFaqTitle = document.getElementById('txt-dock-modal-faq-title');
      if (dockModalFaqTitle) dockModalFaqTitle.textContent = lang === 'ge' ? 'ხშირად დასმული კითხვები' : 'Frequently Asked Questions';

      const dockModalFaqBody = document.getElementById('txt-dock-modal-faq-body');
      if (dockModalFaqBody) {
        if (lang === 'ge') {
          dockModalFaqBody.innerHTML = `
            <p style="font-weight: 400; margin-bottom: 4px;">1. ფასიანია თუ არა ობიექტების დამატება?</p>
            <p style="margin-bottom: 16px; color: var(--text-light);">ჩვეულებრივი მომხმარებლებისთვის ობიექტების მონიშვნა სრულიად უფასოა. ბიზნეს კომპანიებისთვის კი მოქმედებს სიმბოლური წლიური მხარდაჭერა ${businessAnnualFee} ლარის ოდენობით, რაც სრულად მოხმარდება მოხალისეობრივი სერვისის განვითარებას.</p>
            <p style="font-weight: 400; margin-bottom: 4px;">2. ვინ არიან მეგზურები?</p>
            <p style="margin-bottom: 16px; color: var(--text-light);">ჩვენი მეგზურები არიან ნებაყოფლობით დარეგისტრირებული მოხალისეები, რომლებსაც სურთ დაეხმარონ შშმ პირებს გადაადგილებაში. მათ გავლილი აქვთ შესაბამისი მოსამზადებელი ინსტრუქტაჟი.</p>
            <p style="font-weight: 400; margin-bottom: 4px;">3. როგორ დავუკავშირდე მოხალისეს?</p>
            <p style="margin-bottom: 8px; color: var(--text-light);">რუკაზე სასურველი ობიექტის არჩევისას გამოჩნდება ღილაკი "მოითხოვე მეგზური". შეავსეთ შეხვედრის დრო და ლოკაცია, რის შემდეგაც უახლოეს მოხალისეს ტელეფონზე მიუვა შეტყობინება.</p>
          `;
        } else {
          dockModalFaqBody.innerHTML = `
            <p style="font-weight: 400; margin-bottom: 4px;">1. Is listing a property paid?</p>
            <p style="margin-bottom: 16px; color: var(--text-light);">For individual users, pinning and submitting venues is completely free. For business entities, a symbolic annual contribution of ${businessAnnualFee} GEL applies, which directly supports the development of the volunteer companion service.</p>
            <p style="font-weight: 400; margin-bottom: 4px;">2. Who are the companions?</p>
            <p style="margin-bottom: 16px; color: var(--text-light);">Our companions are registered volunteers who assist PWDs with mobility, navigation, and social inclusion. They undergo orientation and guidelines.</p>
            <p style="font-weight: 400; margin-bottom: 4px;">3. How do I request a companion?</p>
            <p style="margin-bottom: 8px; color: var(--text-light);">When selecting a venue on the map, click the "Request a Companion" button. Fill in your preferred meeting time and location, and nearby volunteers will be notified instantly.</p>
          `;
        }
      }

      const dockModalContactTitle = document.getElementById('txt-dock-modal-contact-title');
      if (dockModalContactTitle) dockModalContactTitle.textContent = lang === 'ge' ? 'კონტაქტი' : 'Contact Us';

      const dockModalContactBody = document.getElementById('txt-dock-modal-contact-body');
      if (dockModalContactBody) {
        dockModalContactBody.innerHTML = `
          <p>${lang === 'ge' ? 'თუ გაქვთ კითხვები ან გსურთ ჩვენთან თანამშრომლობა, დაგვიკავშირდით ნებისმიერ დროს:' : 'If you have questions or wish to partner with us, reach out at any time:'}</p>
          <div style="margin-top: 16px; display: flex; flex-direction: column; gap: 10px;">
            <p><span style="font-weight: 600;">${lang === 'ge' ? 'ელ-ფოსტა:' : 'Email:'}</span> <a href="mailto:${contactEmail}" style="color: var(--primary); text-decoration: underline; font-weight: 500;">${contactEmail}</a></p>
            <p><span style="font-weight: 600;">${lang === 'ge' ? 'ტელეფონი:' : 'Phone:'}</span> <a href="tel:${contactPhoneHref}" style="color: var(--primary); text-decoration: underline; font-weight: 500;">${contactPhoneDisplay}</a></p>
            <p><span style="font-weight: 600;">${lang === 'ge' ? 'მისამართი:' : 'Address:'}</span> <a href="https://maps.google.com/?q=41.7247,44.7397" target="_blank" rel="noopener noreferrer" style="color: var(--primary); text-decoration: underline; font-weight: 500;">${lang === 'ge' ? contactAddressGe : contactAddressEn}</a></p>
          </div>
        `;
      }
      
      // 1. Authenticate (Login/Register) Modal Translation
      if (typeof updateAuthModalLanguage === 'function') {
        updateAuthModalLanguage(lang);
      }

      // 2. Personal Cabinet Modal Translation
      if (typeof updateCabinetLanguage === 'function') {
        updateCabinetLanguage(lang);
      }
      if (typeof renderCabinet === 'function' && typeof currentUser !== 'undefined' && currentUser) {
        renderCabinet();
      }

      // 3. Companion Request Modal Translation
      const txtRequestModalTitle = document.getElementById('txt-request-modal-title');
      if (txtRequestModalTitle) {
        txtRequestModalTitle.innerHTML = lang === 'ge' ? '<img src="assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> მეგზურის მოთხოვნა' : '<img src="assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Request a Guide';
      }
      const txtRequestModalDesc = document.getElementById('txt-request-modal-desc');
      if (txtRequestModalDesc) {
        txtRequestModalDesc.textContent = lang === 'ge' 
          ? 'შეავსეთ განაცხადი, რათა მოხალისე დაგეხმაროთ ამ ადგილზე მისვლასა და ადაპტაციაში.' 
          : 'Fill out the form so a volunteer can assist you in reaching and navigating this location.';
      }
      const lblReqName = document.getElementById('lbl-req-name');
      if (lblReqName) {
        lblReqName.textContent = lang === 'ge' ? 'თქვენი სახელი' : 'Your Name';
      }
      const reqUserNameInput = document.getElementById('req-user-name');
      if (reqUserNameInput) {
        reqUserNameInput.placeholder = lang === 'ge' ? 'მაგ. გიორგი' : 'e.g. Giorgi';
      }
      const lblReqPhone = document.getElementById('lbl-req-phone');
      if (lblReqPhone) {
        lblReqPhone.textContent = lang === 'ge' ? 'ტელეფონის ნომერი (მოხალისისთვის)' : 'Phone Number (for volunteer)';
      }
      const reqUserPhoneInput = document.getElementById('req-user-phone');
      if (reqUserPhoneInput) {
        reqUserPhoneInput.placeholder = lang === 'ge' ? 'მაგ. 599 123 456' : 'e.g. 599 123 456';
      }
      const lblReqType = document.getElementById('lbl-req-type');
      if (lblReqType) {
        lblReqType.textContent = lang === 'ge' ? 'დახმარების ტიპი' : 'Assistance Type';
      }
      const reqAssistanceTypeSelect = document.getElementById('req-assistance-type');
      if (reqAssistanceTypeSelect) {
        reqAssistanceTypeSelect.options[0].textContent = lang === 'ge' ? '👥 სოციალური კომპანიონი / მეგობარი' : '👥 Social Companion / Friend';
        reqAssistanceTypeSelect.options[1].textContent = lang === 'ge' ? '♿ ეტლის ტარება / გადაადგილება' : '♿ Wheelchair assistance';
        reqAssistanceTypeSelect.options[2].textContent = lang === 'ge' ? '👁️ ორიენტაცია / მხედველობის დახმარება' : '👁️ Orientation / Visual Assistance';
      }
      const lblReqDate = document.getElementById('lbl-req-date');
      if (lblReqDate) {
        lblReqDate.textContent = lang === 'ge' ? 'თარიღი' : 'Date';
      }
      const lblReqTime = document.getElementById('lbl-req-time');
      if (lblReqTime) {
        lblReqTime.textContent = lang === 'ge' ? 'დრო' : 'Time';
      }
      const lblReqMeeting = document.getElementById('lbl-req-meeting');
      if (lblReqMeeting) {
        lblReqMeeting.textContent = lang === 'ge' ? 'საწყისი მისამართი (საიდან წაგიყვანოთ)' : 'Starting Point (where to meet you)';
      }
      const reqMeetingPointInput = document.getElementById('req-meeting-point');
      if (reqMeetingPointInput) {
        reqMeetingPointInput.placeholder = lang === 'ge' ? 'მაგ. მეტრო რუსთაველთან' : 'e.g. Rustaveli Metro Station';
      }
      const btnReqCancel = document.getElementById('btn-req-cancel');
      if (btnReqCancel) {
        btnReqCancel.textContent = lang === 'ge' ? 'გაუქმება' : 'Cancel';
      }
      const btnReqSubmit = document.getElementById('btn-req-submit');
      if (btnReqSubmit) {
        btnReqSubmit.textContent = lang === 'ge' ? 'გაგზავნა' : 'Submit';
      }

      // 4. Volunteer Accept Modal Translation
      const txtAcceptModalTitle = document.getElementById('txt-accept-modal-title');
      if (txtAcceptModalTitle) {
        txtAcceptModalTitle.innerHTML = lang === 'ge' ? '<img src="assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> მოხალისის დადასტურება' : '<img src="assets/fci/collaboration.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Volunteer Confirmation';
      }
      const txtAcceptModalDesc = document.getElementById('txt-accept-modal-desc');
      if (txtAcceptModalDesc) {
        txtAcceptModalDesc.textContent = lang === 'ge' 
          ? 'მიუთითეთ თქვენი სახელი და ნომერი, რათა დაუკავშირდეთ მომხმარებელს.' 
          : 'Provide your name and phone number to contact the requester.';
      }
      const lblVolName = document.getElementById('lbl-vol-name');
      if (lblVolName) {
        lblVolName.textContent = lang === 'ge' ? 'თქვენი სახელი' : 'Your Name';
      }
      const volNameInput = document.getElementById('vol-name');
      if (volNameInput) {
        volNameInput.placeholder = lang === 'ge' ? 'მაგ. ალექსანდრე' : 'e.g. Alexander';
      }
      const lblVolPhone = document.getElementById('lbl-vol-phone');
      if (lblVolPhone) {
        lblVolPhone.textContent = lang === 'ge' ? 'საკონტაქტო ტელეფონი' : 'Contact Phone';
      }
      const volPhoneInput = document.getElementById('vol-phone');
      if (volPhoneInput) {
        volPhoneInput.placeholder = lang === 'ge' ? 'მაგ. 599 987 654' : 'e.g. 599 987 654';
      }
      const lblVolAgree = document.getElementById('lbl-vol-agree');
      if (lblVolAgree) {
        lblVolAgree.textContent = lang === 'ge' ? 'გავეცანი დახმარების წესებს და ვეთანხმები' : 'I have read and agree to the volunteer rules';
      }
      const btnVolCancel = document.getElementById('btn-vol-cancel');
      if (btnVolCancel) {
        btnVolCancel.textContent = lang === 'ge' ? 'გაუქმება' : 'Cancel';
      }
      const btnVolSubmit = document.getElementById('btn-vol-submit');
      if (btnVolSubmit) {
        btnVolSubmit.textContent = lang === 'ge' ? 'დადასტურება' : 'Confirm';
      }

      // 5. Chat Modal Translation
      const chatTitle = document.getElementById('chat-title');
      if (chatTitle) {
        chatTitle.textContent = lang === 'ge' ? 'ჩატი' : 'Chat';
      }
      const chatSubtitle = document.getElementById('chat-subtitle');
      if (chatSubtitle) {
        chatSubtitle.textContent = lang === 'ge' ? 'ონლაინ საუბარი' : 'Online Conversation';
      }
      document.querySelectorAll('#chat-message-input, #drawer-chat-input').forEach(input => {
        input.setAttribute('aria-label', lang === 'ge' ? 'შეტყობინება' : 'Message');
      });

      // 6. Review Modals Translation
      const volunteerReviewModalTitle = document.getElementById('volunteer-review-modal-title');
      if (volunteerReviewModalTitle) {
        volunteerReviewModalTitle.innerHTML = lang === 'ge' ? '<img src="assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> შეაფასეთ მოხალისე' : '<img src="assets/fci/rating.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> Rate the Volunteer';
      }
      const reviewsListModalTitle = document.getElementById('reviews-list-modal-title');
      if (reviewsListModalTitle) {
        reviewsListModalTitle.innerHTML = lang === 'ge' ? '<img src="assets/fci/rating.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block;" alt="" /> მოხალისის შეფასებები' : '<img src="assets/fci/rating.svg" style="width: 20px; height: 20px; vertical-align: middle; display: inline-block;" alt="" /> Volunteer Reviews';
      }
      const chatListModalTitle = document.getElementById('chat-list-modal-title');
      if (chatListModalTitle) {
        chatListModalTitle.innerHTML = lang === 'ge' ? '<img src="assets/fci/voice_presentation.svg" style="width: 22px; height: 22px; vertical-align: middle; display: inline-block;" alt="" /> ჩატი' : '<img src="assets/fci/voice_presentation.svg" style="width: 22px; height: 22px; vertical-align: middle; display: inline-block;" alt="" /> Chat';
      }

      // Re-populate categories and list
      populateCategories();
      populateCategoryDropdown();
      updateNearMeButtonText();
      renderPlaces();
      setMapLanguage(lang);
      if (typeof currentUser !== 'undefined' && currentUser) {
        renderCabinet();
      }
    }

    
