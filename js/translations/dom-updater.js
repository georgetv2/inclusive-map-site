/**
 * Executes a full, instant dynamic translation of the entire page DOM
 */
function updateAllDomTranslations(lang, options = {}) {
  const d = window.translationsDict[lang] || window.translationsDict.ge;
  const isEn = lang === 'en';

  const setTxt = (selector, text) => {
    if (!text) return;
    const el = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (el && el.textContent !== text) el.textContent = text;
  };
  const setHtml = (selector, html) => {
    if (!html) return;
    const el = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (el && el.innerHTML !== html) el.innerHTML = html;
  };
  const setAttr = (selector, attr, val) => {
    if (!val) return;
    const el = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (el && el.getAttribute(attr) !== val) el.setAttribute(attr, val);
  };

  // 1. Apple Rail Items
  const railItems = [
    { id: 'rail-btn-places', text: typeof isVolunteerMode !== 'undefined' && isVolunteerMode ? (isEn ? 'Missions' : 'მისიები') : d.railPlaces },
    { id: 'rail-btn-saved', text: d.railSaved },
    { id: 'rail-btn-companion', text: d.railCompanion },
    { id: 'rail-btn-scanner', text: d.railScanner },
    { id: 'rail-btn-assistant', text: d.railAssistant },
    { id: 'rail-btn-messages', text: d.railMessages },
    { id: 'rail-btn-add-place', text: isEn ? 'For businesses' : 'ბიზნესისთვის' },
    { id: 'rail-btn-hub', text: d.railHub }
  ];
  railItems.forEach(item => {
    const el = document.getElementById(item.id);
    if (el) {
      el.title = item.text;
      if (item.id === 'rail-btn-places') el.setAttribute('aria-label', item.text);
      const lbl = el.querySelector('.apple-rail-item-label');
      if (lbl) lbl.textContent = item.text;
    }
  });

  setTxt('#rail-group-main-label', d.railGroupMain);
  setTxt('#rail-group-smart-label', d.railGroupSmart);
  setTxt('#rail-about-title', d.railAboutTitle);
  setHtml('#rail-about-desc', d.railAboutDesc);
  setTxt('.apple-rail-about-btn', d.railAboutBtn);
  document.querySelectorAll('.apple-rail-vol-label').forEach(el => el.textContent = d.railVolLabel);
  document.querySelectorAll('.apple-rail-auth-text').forEach(el => el.textContent = d.railAuthText);

  // Quick Auth Menu items in rail
  setTxt('#rail-auth-txt-missions', lang === 'ge' ? 'ჩემი მისიები' : 'My Missions');
  setAttr('#rail-auth-menu-missions', 'title', lang === 'ge' ? 'ჩემი მისიები' : 'My Missions');
  setTxt('#rail-auth-txt-messages', lang === 'ge' ? 'ჩატი' : 'Chat');
  setAttr('#rail-auth-menu-messages', 'title', lang === 'ge' ? 'ჩატი' : 'Chat');
  setAttr('#rail-auth-menu-messages', 'aria-label', lang === 'ge' ? 'ჩატი' : 'Chat');
  setTxt('#rail-auth-txt-saved', lang === 'ge' ? 'შენახული' : 'Saved');
  setAttr('#rail-auth-menu-saved', 'title', lang === 'ge' ? 'შენახული' : 'Saved');
  setTxt('#rail-auth-txt-profile', lang === 'ge' ? 'პროფილი' : 'Profile');
  setAttr('#rail-auth-menu-profile', 'title', lang === 'ge' ? 'პროფილი' : 'Profile');
  setTxt('#rail-auth-txt-logout', lang === 'ge' ? 'გასვლა' : 'Logout');
  setAttr('#rail-auth-menu-logout', 'title', lang === 'ge' ? 'გასვლა' : 'Logout');

  // 2. Header Elements
  setTxt('.btn-add-place-text', d.btnAddPlace);
  setTxt('.btn-auth-text', d.railAuthText);
  setAttr('#theme-toggle', 'title', d.themeToggle);

  // 3. Search & Filter Bar in Places Drawer
  setAttr('#search-input', 'placeholder', d.searchPlaceholder);
  setTxt('#txt-mode-places', d.modePlaces);
  setTxt('#txt-mode-volunteer', d.modeVolunteer);
  setTxt('#lbl-near-me-text', d.nearMe);
  setTxt('#lbl-filter-text', d.filters);
  setTxt('#txt-map-chip-all-filters', d.filters);
  setTxt('#txt-filter-features-label', d.filterFeaturesLabel);
  setTxt('#txt-filter-categories-label', d.filterCategoriesLabel);
  setTxt('#txt-sidebar-subtitle', d.catalogSubtitle);

  // 4. Saved Drawer
  setTxt('#txt-saved-count-label', d.savedPlacesTitle);
  setTxt('#btn-clear-saved', d.clearAll);
  setTxt('#txt-cab-saved-count-label', d.mySavedPlaces);

  // 5. Companion Drawer - Guest Card & Benefits
  const guestCard = document.getElementById('drawer-companion-guest-card');
  if (guestCard) {
    const guestTitle = guestCard.querySelector('.drawer-comp-guest-title');
    if (guestTitle) guestTitle.textContent = d.compWelcomeTitle || d.compGuestTitle;
    const guestSub = guestCard.querySelector('.drawer-comp-guest-sub');
    if (guestSub) guestSub.textContent = d.compWelcomeSub || d.compGuestSub;

    const boxes = guestCard.querySelectorAll('.drawer-comp-benefit-box');
    if (boxes.length >= 2) {
      // Member box
      const memTitle = boxes[0].querySelector('.drawer-comp-benefit-title');
      const memSub = boxes[0].querySelector('.drawer-comp-benefit-desc');
      if (memTitle && d.compWelcomeMemberTitle) memTitle.textContent = d.compWelcomeMemberTitle;
      if (memSub && d.compWelcomeMemberSub) memSub.textContent = d.compWelcomeMemberSub;
      const memBullets = boxes[0].querySelectorAll('li span:last-child');
      if (memBullets.length >= 3) {
        memBullets[0].innerHTML = `<strong>${d.compBenefit1Title}</strong> ${d.compBenefit1Desc}`;
        memBullets[1].innerHTML = `<strong>${d.compBenefit2Title}</strong> ${d.compBenefit2Desc}`;
        memBullets[2].innerHTML = `<strong>${d.compBenefit3Title}</strong> ${d.compBenefit3Desc}`;
      }
      // Volunteer box
      const volTitle = boxes[1].querySelector('.drawer-comp-benefit-title');
      if (volTitle) volTitle.textContent = d.compWelcomeVolunteerTitle || d.compVolTitle;
      const volSub = boxes[1].querySelector('.drawer-comp-benefit-desc');
      if (volSub) volSub.textContent = d.compWelcomeVolunteerSub || d.compVolSub;
      const volBullets = boxes[1].querySelectorAll('li span:last-child');
      if (volBullets.length >= 3) {
        volBullets[0].innerHTML = `<strong>${d.compVolBenefit1Title}</strong> ${d.compVolBenefit1Desc}`;
        volBullets[1].innerHTML = `<strong>${d.compVolBenefit2Title}</strong> ${d.compVolBenefit2Desc}`;
        volBullets[2].innerHTML = `<strong>${d.compVolBenefit3Title}</strong> ${d.compVolBenefit3Desc}`;
      }
    }

    const actions = guestCard.querySelectorAll('.drawer-comp-guest-actions button');
    if (actions.length >= 2) {
      actions[0].innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">login</span><span>${d.compWelcomeSignIn || d.compBtnSignIn}</span>`;
      actions[1].innerHTML = `<span class="material-symbols-rounded" aria-hidden="true">volunteer_activism</span><span>${d.compWelcomeVolunteer || d.compBtnBecomeVol}</span>`;
    }
  }

  // 6. Companion Drawer - Volunteer Box
  const volCard = document.getElementById('drawer-companion-volunteer-card');
  if (volCard) {
    const badge = volCard.querySelector('.drawer-comp-card-badge');
    if (badge) badge.innerHTML = `<span class="material-symbols-rounded" style="font-size: 14px; vertical-align: middle; color: #16a34a; margin-right: 3px;">check_circle</span> ${d.compVolAreaBadge}`;
    const h3 = volCard.querySelector('h3');
    if (h3) h3.textContent = d.compVolAreaHeading;
    const p = volCard.querySelector('p');
    if (p) p.textContent = d.compVolAreaDesc;
    const btn = volCard.querySelector('button');
    if (btn) btn.innerHTML = `<span class="material-symbols-rounded" style="font-size: 18px; vertical-align: middle; margin-right: 4px;">assignment</span> ${d.compVolAreaBtn}`;
  }

  // 7. Companion Drawer - Request Form
  setTxt('.drawer-comp-change-btn', d.compChangeVenue);
  setTxt('.drawer-comp-pick-title', d.compWhereToGo);
  setTxt('.drawer-comp-pick-sub', d.compChooseOrType);
  setTxt('.drawer-comp-pick-divider span', d.compOr);
  setAttr('#drawer-req-custom-destination', 'placeholder', d.compCustomDestPlaceholder);
  const companionBrowseBtn = document.querySelector('.drawer-comp-browse-btn');
  if (companionBrowseBtn) {
    companionBrowseBtn.setAttribute('aria-label', d.compPickMapBtn);
    companionBrowseBtn.setAttribute('title', d.compPickMapBtn);
  }

  const placeSelect = document.getElementById('drawer-companion-place-select');
  if (placeSelect && placeSelect.options.length > 0) {
    placeSelect.options[0].textContent = d.compSelectPlaceholder;
  }

  const assistSelect = document.getElementById('drawer-req-type');
  if (assistSelect && assistSelect.options.length >= 4) {
    assistSelect.options[0].textContent = d.compAssistWheelchair;
    assistSelect.options[1].textContent = d.compAssistSight;
    assistSelect.options[2].textContent = d.compAssistPhysical;
    assistSelect.options[3].textContent = d.compAssistSocial;
  }

  setTxt('#lbl-drawer-req-date', d.compDateLabel);
  setTxt('#lbl-drawer-req-start', d.compStartLabel);
  setTxt('#lbl-drawer-req-end', d.compEndLabel);
  setTxt('#txt-drawer-duration-label', d.compDurationLabel);
  setTxt('label[for="drawer-req-pickup"]', d.compPickupLabel);
  setTxt('#drawer-pickup-geo-btn span', d.compMyLocationBtn);
  setAttr('#drawer-req-pickup', 'placeholder', d.compPickupPlaceholder);
  setAttr('#drawer-req-name', 'placeholder', d.compNamePlaceholder);
  setAttr('#drawer-req-phone', 'placeholder', '599 00 00 00');
  setAttr('#drawer-req-notes', 'placeholder', d.compNotesPlaceholder);
  const compSubmitBtn = document.querySelector('#drawer-view-companion button[type="submit"]');
  if (compSubmitBtn) {
    compSubmitBtn.innerHTML = `<span class="material-symbols-rounded" style="font-size: 18px; vertical-align: middle; margin-right: 4px;">send</span> ${d.compSubmitBtn}`;
  }

  // 8. AI Scanner Drawer
  setTxt('.drawer-scanner-title', d.scannerDrawerTitle);
  setTxt('.drawer-scanner-sub', d.scannerDrawerSub);
  setTxt('.drawer-scanner-drop-title', d.scannerDropTitle);
  setTxt('.drawer-scanner-drop-sub', d.scannerDropSub);
  setTxt('#drawer-scanner-btn-label', d.scannerStartBtn);
  setTxt('.drawer-scanner-loading-title', d.scannerLoadingTitle);
  setTxt('.drawer-scanner-loading-sub', d.scannerLoadingSub);
  setTxt('.drawer-scanner-analysis-head span:last-child', d.scannerAnalysisHead);
  setTxt('#drawer-scanner-report-btn', d.scannerReportBarrierBtn);
  setTxt('.drawer-info-title', d.scannerBannerTitle);
  setTxt('.drawer-info-desc', d.scannerBannerDesc);

  // 9. AI Assistant Drawer
  setAttr('#drawer-ai-input', 'placeholder', d.aiPlaceholder);

  // 10. Hub Services Drawer
  setTxt('#drawer-view-hub .drawer-section-title h4', d.hubTitle);
  setTxt('#drawer-view-hub .drawer-section-desc', d.hubSub);
  const hubCards = document.querySelectorAll('.drawer-hub-card');
  const hubData = [
    { title: d.hubSvc1Title, desc: d.hubSvc1Desc },
    { title: d.hubSvc2Title, desc: d.hubSvc2Desc },
    { title: d.hubSvc3Title, desc: d.hubSvc3Desc },
    { title: d.hubSvc4Title, desc: d.hubSvc4Desc },
    { title: d.hubSvc5Title, desc: d.hubSvc5Desc },
    { title: d.hubSvc6Title, desc: d.hubSvc6Desc }
  ];
  hubCards.forEach((card, idx) => {
    if (hubData[idx]) {
      const tEl = card.querySelector('.drawer-hub-title');
      const dEl = card.querySelector('.drawer-hub-desc');
      if (tEl) tEl.textContent = hubData[idx].title;
      if (dEl) dEl.textContent = hubData[idx].desc;
    }
  });

  // 11. Auth Drawer
  setTxt('#drawer-tab-login', d.authTabSignIn);
  setTxt('#drawer-tab-reg', d.authTabRegister);
  setTxt('#drawer-auth-login-section h4', d.authWelcomeTitle);
  setTxt('#drawer-auth-login-section .drawer-section-desc', d.authWelcomeDesc);
  setTxt('#drawer-auth-login-section .drawer-form-group:nth-child(1) label', d.authEmailUserLabel);
  setTxt('#drawer-auth-login-section .drawer-form-group:nth-child(2) label', d.authPassLabel);
  setTxt('#drawer-auth-login-section button[type="submit"]', d.authSignInBtn);
  setTxt('#drawer-auth-reg-section h4', d.authRegTitle);
  setTxt('#drawer-auth-reg-section .drawer-section-desc', d.authRegDesc);
  setTxt('#drawer-auth-reg-section button[type="submit"]', d.authRegSubmitBtn);

  const regRoleSelect = document.getElementById('drawer-reg-role');
  if (regRoleSelect && regRoleSelect.options && regRoleSelect.options.length >= 2) {
    regRoleSelect.options[0].textContent = d.authRoleMember;
    regRoleSelect.options[1].textContent = d.authRoleVolunteer;
  }

  // 12. Cabinet Drawer
  setAttr('.drawer-avatar-camera-btn', 'title', d.cabChangePhoto);
  setTxt('.drawer-cabinet-edit-btn span', d.cabEditProfile);
  setTxt('#txt-cab-vol-stats-title', d.cabVolStatsTitle);
  setTxt('#txt-cab-vol-hours-label', d.cabVolHoursLabel);
  setTxt('#txt-cab-vol-missions-label', d.cabVolMissionsLabel);
  setTxt('#txt-cab-hrs-unit', d.cabHrsUnit);

  const cabRoleEl = document.getElementById('drawer-cabinet-role');
  if (cabRoleEl && typeof currentUser !== 'undefined' && currentUser) {
    const isVol = currentUser.role === 'volunteer' || currentUser.is_volunteer;
    cabRoleEl.innerHTML = isVol
      ? (lang === 'en' ? '<span class="material-symbols-rounded" style="font-size: 14px; color: #16a34a; vertical-align: middle;">check_circle</span> Volunteer' : '<span class="material-symbols-rounded" style="font-size: 14px; color: #16a34a; vertical-align: middle;">check_circle</span> მოხალისე')
      : (lang === 'en' ? 'Member' : 'მომხმარებელი');
  }

  const cabTabMissions = document.getElementById('drawer-cab-tab-missions');
  if (cabTabMissions) {
    const s = cabTabMissions.querySelector('span:not(.material-symbols-rounded)');
    if (s) s.textContent = d.cabTabMissions;
  }
  const cabTabSaved = document.getElementById('drawer-cab-tab-saved');
  if (cabTabSaved) {
    const s = cabTabSaved.querySelector('span:not(.material-symbols-rounded):not(.drawer-tab-badge)');
    if (s) s.textContent = d.cabTabSaved;
  }
  const cabTabProfile = document.getElementById('drawer-cab-tab-profile');
  if (cabTabProfile) {
    const s = cabTabProfile.querySelector('span:not(.material-symbols-rounded)');
    if (s) s.textContent = d.cabTabProfile;
  }

  // Cabinet Missions Subfilter Tabs
  setTxt('#drawer-subfilter-offered .drawer-status-tab-label', d.cabSubfilterOffered);
  setTxt('#drawer-subfilter-active .drawer-status-tab-label', d.cabSubfilterActive);
  setTxt('#drawer-subfilter-pending .drawer-status-tab-label', d.cabSubfilterPending);
  setTxt('#drawer-subfilter-completed .drawer-status-tab-label', d.cabSubfilterCompleted);
  setTxt('.drawer-vol-switch-title', d.cabVolModeTitle);
  setTxt('.drawer-vol-switch-desc', d.cabVolModeDesc);
  setTxt('.drawer-cabinet-missions-section h4', d.cabMissionsSectionTitle);

  // Cabinet Profile Edit Form
  setTxt('#txt-cab-back-missions', d.cabBackToMissions);
  setTxt('#txt-cab-edit-profile-title', d.cabEditProfileTitle);
  setTxt('#drawer-edit-profile-form .drawer-section-card:nth-child(1) h4', d.cabPersonalDetailsTitle);
  setTxt('label[for="drawer-edit-fullname"]', d.authFullnameLabel);
  setTxt('label[for="drawer-edit-phone"]', d.compPhoneLabel);
  setTxt('label[for="drawer-edit-age"]', d.cabAgeLabel);
  setTxt('label[for="drawer-edit-email"]', d.cabEmailLabel);
  setTxt('label[for="drawer-edit-bio"]', d.cabBioLabel);
  setAttr('#drawer-edit-bio', 'placeholder', d.cabBioPlaceholder);

  setTxt('#drawer-edit-section-wheelchair h4', d.cabMobilityTitle);
  setTxt('label[for="drawer-edit-disability-category"]', d.cabDisabilityCatLabel);
  const disCat = document.getElementById('drawer-edit-disability-category');
  if (disCat) {
    const labels = {
      '': lang === 'ge' ? 'აირჩიეთ საჭიროების შემთხვევაში' : 'Choose if applicable',
      wheelchair: lang === 'ge' ? 'გადაადგილების მხარდაჭერა' : 'Mobility support',
      visually_impaired: d.cabDisabilityOptVision,
      hearing_impaired: d.cabDisabilityOptHearing,
      other: d.cabDisabilityOptOther
    };
    Array.from(disCat.options).forEach(option => {
      if (Object.prototype.hasOwnProperty.call(labels, option.value)) option.textContent = labels[option.value];
    });
    if (typeof syncAccessibilityNeedIcon === 'function') syncAccessibilityNeedIcon(disCat.id);
  }
  setTxt('label[for="drawer-edit-uses-wheelchair"]', d.cabUsesWheelchairLabel);
  const wcType = document.getElementById('drawer-edit-wheelchair-sub-type');
  if (wcType && wcType.options.length >= 3) {
    wcType.options[0].textContent = d.cabWcOptManual;
    wcType.options[1].textContent = d.cabWcOptElectric;
    wcType.options[2].textContent = d.cabWcOptScooter;
  }
  setTxt('label[for="drawer-edit-special-notes"]', d.cabCompanionNotesLabel);
  setAttr('#drawer-edit-special-notes', 'placeholder', d.cabCompanionNotesPlaceholder);

  setTxt('#drawer-edit-section-volunteer h4', d.cabVolCapsTitle);
  setAttr('#drawer-edit-languages', 'placeholder', d.cabVolLangsPlaceholder);
  setAttr('#drawer-edit-transport-type', 'placeholder', d.cabVolTransportPlaceholder);
  setAttr('#drawer-edit-availability', 'placeholder', d.cabVolSchedulePlaceholder);

  setTxt('#drawer-edit-submit-btn', d.cabSaveProfileBtn);
  setTxt('#txt-cabinet-logout-btn', d.cabLogoutBtn);

  // 13. Refresh Live Component State
  if (typeof updateDrawerHeader === 'function' && typeof currentDrawerView !== 'undefined') {
    updateDrawerHeader(currentDrawerView);
  }
  if (typeof updateDrawerCompanionDuration === 'function') {
    updateDrawerCompanionDuration();
  }
  if (options.refreshViews !== false && typeof updateAllSavedPlacesUI === 'function') {
    updateAllSavedPlacesUI();
  }
  if (options.refreshViews !== false && typeof loadDrawerMissions === 'function') {
    loadDrawerMissions();
  }
  if (options.refreshViews !== false && typeof renderPlaces === 'function') {
    renderPlaces();
  }
  if (typeof updateAuthModalLanguage === 'function') {
    updateAuthModalLanguage(lang);
  }
}
window.updateAllDomTranslations = updateAllDomTranslations;
