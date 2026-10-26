function initMap() {
      mapboxgl.accessToken = 'pk.eyJ1IjoiaW5jbHVzaXZlaHViIiwiYSI6ImNtcm8xZXdsZDNlajkzMHNlaTE5eGVkc28ifQ.CEx4DWcpAsggvvRoIQj4xA';
      
      // Coordinates of Tbilisi
      map = new mapboxgl.Map({
        container: 'map',
        style: 'mapbox://styles/mapbox/streets-v12',
        center: [44.781220, 41.712110], // Mapbox uses [lng, lat]
        zoom: 13,
        attributionControl: false
      });

      // Add navigation controls (zoom in / zoom out)
      map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'bottom-right');

      map.on('load', () => {
        setupMapboxLayers();
        setMapLanguage(currentLanguage);
        setup3DBuildings();
        
        // Listen to map viewport changes to update HTML markers dynamically
        map.on('moveend', updateVisibleMarkersHTML);
        
        // Trigger initial data load
        updateVisibleMarkers();
      });

      // Handle cluster clicks to zoom in
      map.on('click', 'clusters', (e) => {
        const features = map.queryRenderedFeatures(e.point, { layers: ['clusters'] });
        const clusterId = features[0].properties.cluster_id;
        map.getSource('places-src').getClusterExpansionZoom(clusterId, (err, zoom) => {
          if (err) return;
          map.easeTo({
            center: features[0].geometry.coordinates,
            zoom: zoom + 0.5
          });
        });
      });

      // Interactive cursor on cluster hover
      map.on('mouseenter', 'clusters', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'clusters', () => {
        map.getCanvas().style.cursor = '';
      });
    }

    function setupMapboxLayers() {
      if (!map.getSource('places-src')) {
        map.addSource('places-src', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
          cluster: true,
          clusterMaxZoom: 15,
          clusterRadius: 50
        });

        // Add clusters layer (circles)
        map.addLayer({
          id: 'clusters',
          type: 'circle',
          source: 'places-src',
          filter: ['has', 'point_count'],
          paint: {
            'circle-color': [
              'step',
              ['get', 'point_count'],
              'rgba(37, 99, 235, 0.75)', // primary blue
              30,
              'rgba(29, 78, 216, 0.85)',
              100,
              'rgba(30, 58, 138, 0.9)'
            ],
            'circle-radius': [
              'step',
              ['get', 'point_count'],
              18,
              30,
              24,
              100,
              30
            ],
            'circle-stroke-width': 3,
            'circle-stroke-color': '#fff'
          }
        });

        // Add cluster count labels
        map.addLayer({
          id: 'cluster-count',
          type: 'symbol',
          source: 'places-src',
          filter: ['has', 'point_count'],
          layout: {
            'text-field': ['get', 'point_count_abbreviated'],
            'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
            'text-size': 12
          },
          paint: {
            'text-color': '#ffffff'
          }
        });

        // Invisible points layer used to query visible pins in viewport
        map.addLayer({
          id: 'unclustered-point',
          type: 'circle',
          source: 'places-src',
          filter: ['!', ['has', 'point_count']],
          paint: {
            'circle-radius': 1,
            'circle-opacity': 0
          }
        });
      }
    }

    function setMapLanguage(lang) {
      if (!map) return;
      const style = map.getStyle();
      if (!style || !style.layers) return;

      const labelFields = {
        'ge': ['coalesce', ['get', 'name_ka'], ['get', 'name_ge'], ['get', 'name']],
        'en': ['coalesce', ['get', 'name_en'], ['get', 'name']]
      };

      const textExpression = labelFields[lang] || labelFields['ge'];

      style.layers.forEach(layer => {
        if (layer.type === 'symbol' && layer.layout && layer.layout['text-field']) {
          if (layer.id !== 'cluster-count') {
            map.setLayoutProperty(layer.id, 'text-field', textExpression);
          }
        }
      });
    }

    function setup3DBuildings() {
      if (!map) return;
      const layers = map.getStyle().layers;
      const labelLayer = layers.find(
        (layer) => layer.type === 'symbol' && layer.layout && layer.layout['text-field']
      );
      const labelLayerId = labelLayer ? labelLayer.id : null;

      map.addLayer(
        {
          'id': 'add-3d-buildings',
          'source': 'composite',
          'source-layer': 'building',
          'filter': ['==', 'extrude', 'true'],
          'type': 'fill-extrusion',
          'minzoom': 15,
          'paint': {
            'fill-extrusion-color': '#aaa',
            'fill-extrusion-height': [
              'interpolate',
              ['linear'],
              ['zoom'],
              15,
              0,
              15.05,
              ['get', 'height']
            ],
            'fill-extrusion-base': [
              'interpolate',
              ['linear'],
              ['zoom'],
              15,
              0,
              15.05,
              ['get', 'min_height']
            ],
            'fill-extrusion-opacity': 0.6
          }
        },
        labelLayerId
      );
    }

    function initTileLayer() {
      // No-op for Mapbox GL JS
    }

    // Toggle light/dark themes instantly (handles map dark mode via CSS filter)
    function toggleTheme() {
      const isDark = document.body.classList.toggle('dark-theme');
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
      updateLogo(isDark);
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
      if (logoImg) {
        if (currentLanguage === 'en') {
          logoImg.src = 'images/logo_maps_en.webp?v=6';
        } else {
          logoImg.src = isDark ? 'images/logo_maps_dark.webp?v=6' : 'images/logo_maps_light.webp?v=6';
        }
      }
    }

    // Swapping languages
    function switchLanguage(lang) {
      currentLanguage = lang;
      
      // Update URL path dynamically using history.pushState
      const newPath = lang === 'en' ? '/en' : '/';
      if (window.location.pathname !== newPath) {
        window.history.pushState({ lang: lang }, '', newPath);
      }
      
      // Update logo
      const isDark = document.body.classList.contains('dark-theme');
      updateLogo(isDark);

      // Update logo link
      const logoLink = document.getElementById('logo-maps-link');
      if (logoLink) {
        logoLink.href = lang === 'en' ? 'https://inclusivemap.app/en' : 'https://inclusivemap.app';
      }

      if (typeof updateAuthProfileUI === 'function') {
        updateAuthProfileUI();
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
      
      // Update toggle buttons active class
      document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.classList.toggle('active', btn.textContent.toLowerCase() === lang);
      });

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
      const txtMobileToggle = document.getElementById('txt-mobile-toggle');
      if (txtMobileToggle) {
        txtMobileToggle.textContent = isMobileListView ? t[lang].viewMap : t[lang].viewList;
      }
      
      const navScannerLabel = document.getElementById('mobile-nav-scanner-label');
      if (navScannerLabel) {
        navScannerLabel.textContent = lang === 'ge' ? 'სკანერი' : 'Scanner';
      }
      const navAssistantLabel = document.getElementById('mobile-nav-assistant-label');
      if (navAssistantLabel) {
        navAssistantLabel.textContent = lang === 'ge' ? 'ასისტენტი' : 'Assistant';
      }
      
      const navToggleBtn = document.getElementById('mobile-nav-toggle');
      if (navToggleBtn) {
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
      
      const sidebarFooter = document.getElementById('txt-sidebar-footer');
      if (sidebarFooter) {
        sidebarFooter.textContent = t[lang].disclaimer;
      }
      
      const siteDescDesktop = document.getElementById('txt-site-description-desktop');
      if (siteDescDesktop) {
        siteDescDesktop.innerHTML = t[lang].siteDescription;
      }
      const siteDescMobile = document.getElementById('txt-site-description-mobile');
      if (siteDescMobile) {
        siteDescMobile.innerHTML = t[lang].siteDescription;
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
        scannerBtnAnalyze.innerHTML = `🔍 <span>${lang === 'ge' ? 'ანალიზი' : 'Analyze'}</span>`;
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

      // 1. Authenticate (Login/Register) Modal Translation
      const txtAuthTitle = document.getElementById('txt-auth-title');
      if (txtAuthTitle) {
        txtAuthTitle.textContent = lang === 'ge' ? '🔑 ავტორიზაცია' : '🔑 Authentication';
      }
      const tabAuthLogin = document.getElementById('tab-auth-login');
      if (tabAuthLogin) {
        tabAuthLogin.textContent = lang === 'ge' ? 'შესვლა' : 'Login';
      }
      const tabAuthRegister = document.getElementById('tab-auth-register');
      if (tabAuthRegister) {
        tabAuthRegister.textContent = lang === 'ge' ? 'რეგისტრაცია' : 'Register';
      }
      const lblLoginUsername = document.getElementById('lbl-login-username');
      if (lblLoginUsername) {
        lblLoginUsername.textContent = lang === 'ge' ? 'მომხმარებლის სახელი' : 'Username';
      }
      const loginUsernameInput = document.getElementById('login-username');
      if (loginUsernameInput) {
        loginUsernameInput.placeholder = ' ';
      }
      const lblLoginPassword = document.getElementById('lbl-login-password');
      if (lblLoginPassword) {
        lblLoginPassword.textContent = lang === 'ge' ? 'პაროლი' : 'Password';
      }
      const loginPasswordInput = document.getElementById('login-password');
      if (loginPasswordInput) {
        loginPasswordInput.placeholder = ' ';
      }
      const btnLoginSubmit = document.getElementById('btn-login-submit');
      if (btnLoginSubmit) {
        btnLoginSubmit.textContent = lang === 'ge' ? 'შესვლა' : 'Login';
      }

      const lblRegFullname = document.getElementById('lbl-reg-fullname');
      if (lblRegFullname) {
        lblRegFullname.textContent = lang === 'ge' ? 'სრული სახელი' : 'Full Name';
      }
      const regFullnameInput = document.getElementById('reg-fullname');
      if (regFullnameInput) {
        regFullnameInput.placeholder = ' ';
      }
      const lblRegPhone = document.getElementById('lbl-reg-phone');
      if (lblRegPhone) {
        lblRegPhone.textContent = lang === 'ge' ? 'ტელეფონის ნომერი' : 'Phone Number';
      }
      const regPhoneInput = document.getElementById('reg-phone');
      if (regPhoneInput) {
        regPhoneInput.placeholder = ' ';
      }
      const lblRegEmail = document.getElementById('lbl-reg-email');
      if (lblRegEmail) {
        lblRegEmail.textContent = lang === 'ge' ? 'ელფოსტა' : 'Email';
      }
      const regEmailInput = document.getElementById('reg-email');
      if (regEmailInput) {
        regEmailInput.placeholder = ' ';
      }
      const lblRegAge = document.getElementById('lbl-reg-age');
      if (lblRegAge) {
        lblRegAge.textContent = lang === 'ge' ? 'ასაკი' : 'Age';
      }
      const regAgeInput = document.getElementById('reg-age');
      if (regAgeInput) {
        regAgeInput.placeholder = ' ';
      }
      const lblRegUsername = document.getElementById('lbl-reg-username');
      if (lblRegUsername) {
        lblRegUsername.textContent = lang === 'ge' ? 'მომხმარებლის სახელი' : 'Username';
      }
      const regUsernameInput = document.getElementById('reg-username');
      if (regUsernameInput) {
        regUsernameInput.placeholder = ' ';
      }
      const lblRegPassword = document.getElementById('lbl-reg-password');
      if (lblRegPassword) {
        lblRegPassword.textContent = lang === 'ge' ? 'პაროლი' : 'Password';
      }
      const regPasswordInput = document.getElementById('reg-password');
      if (regPasswordInput) {
        regPasswordInput.placeholder = ' ';
      }
      const lblRegRole = document.getElementById('lbl-reg-role');
      if (lblRegRole) {
        lblRegRole.textContent = lang === 'ge' ? 'რეგისტრაციის ტიპი' : 'Registration Type';
      }
      const regRoleSelect = document.getElementById('reg-role');
      if (regRoleSelect) {
        regRoleSelect.options[0].textContent = lang === 'ge' ? '♿ მსურს დახმარების მოთხოვნა (შშმ პირი)' : '♿ Request assistance (PWD)';
        regRoleSelect.options[1].textContent = lang === 'ge' ? '🙋‍♂️ ვარ მოხალისე' : "🙋‍♂️ I'm a volunteer";
      }
      const lblRegAgreeTerms = document.getElementById('lbl-reg-agree-terms');
      if (lblRegAgreeTerms) {
        lblRegAgreeTerms.innerHTML = lang === 'ge' 
          ? 'ვეთანხმები <a href="#" onclick="openTermsModal(event)" style="color: var(--primary); font-weight: 700; text-decoration: underline;">წესებს და პირობებს</a>' 
          : 'I agree to the <a href="#" onclick="openTermsModal(event)" style="color: var(--primary); font-weight: 700; text-decoration: underline;">Terms and Conditions</a>';
      }
      const btnRegisterSubmit = document.getElementById('btn-register-submit');
      if (btnRegisterSubmit) {
        btnRegisterSubmit.textContent = lang === 'ge' ? 'რეგისტრაცია' : 'Register';
      }

      // 2. Personal Cabinet Modal Translation
      const txtCabinetTitle = document.getElementById('txt-cabinet-title');
      if (txtCabinetTitle) {
        txtCabinetTitle.textContent = lang === 'ge' ? 'პირადი კაბინეტი' : 'Personal Cabinet';
      }
      const txtCabinetEditBtn = document.getElementById('txt-cabinet-edit-btn');
      if (txtCabinetEditBtn) {
        txtCabinetEditBtn.textContent = lang === 'ge' ? 'რედაქტირება' : 'Edit';
      }
      const txtCabinetEditTitle = document.getElementById('txt-cabinet-edit-title');
      if (txtCabinetEditTitle) {
        txtCabinetEditTitle.textContent = lang === 'ge' ? 'პროფილის რედაქტირება' : 'Edit Profile';
      }
      const lblEditFullname = document.getElementById('lbl-edit-fullname');
      if (lblEditFullname) {
        lblEditFullname.textContent = lang === 'ge' ? 'სრული სახელი' : 'Full Name';
      }
      const lblEditPhone = document.getElementById('lbl-edit-phone');
      if (lblEditPhone) {
        lblEditPhone.textContent = lang === 'ge' ? 'ტელეფონის ნომერი' : 'Phone Number';
      }
      const lblEditEmail = document.getElementById('lbl-edit-email');
      if (lblEditEmail) {
        lblEditEmail.textContent = lang === 'ge' ? 'ელფოსტა' : 'Email';
      }
      const lblEditAge = document.getElementById('lbl-edit-age');
      if (lblEditAge) {
        lblEditAge.textContent = lang === 'ge' ? 'ასაკი' : 'Age';
      }
      const lblEditPassword = document.getElementById('lbl-edit-password');
      if (lblEditPassword) {
        lblEditPassword.textContent = lang === 'ge' ? 'ახალი პაროლი (სურვილისამებრ)' : 'New Password (Optional)';
      }
      const editPasswordInput = document.getElementById('edit-password');
      if (editPasswordInput) {
        editPasswordInput.placeholder = lang === 'ge' ? '🔑 ახალი პაროლი' : '🔑 new password';
      }
      const btnEditCancel = document.getElementById('btn-edit-cancel');
      if (btnEditCancel) {
        btnEditCancel.textContent = lang === 'ge' ? 'გაუქმება' : 'Cancel';
      }
      const btnEditSubmit = document.getElementById('btn-edit-submit');
      if (btnEditSubmit) {
        btnEditSubmit.textContent = lang === 'ge' ? 'შენახვა' : 'Save';
      }

      // 3. Companion Request Modal Translation
      const txtRequestModalTitle = document.getElementById('txt-request-modal-title');
      if (txtRequestModalTitle) {
        txtRequestModalTitle.textContent = lang === 'ge' ? '🤝 მეგზურის მოთხოვნა' : '🤝 Request a Guide';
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
        reqAssistanceTypeSelect.options[0].textContent = lang === 'ge' ? '🤝 სოციალური კომპანიონი / მეგობარი' : '🤝 Social Companion / Friend';
        reqAssistanceTypeSelect.options[1].textContent = lang === 'ge' ? '♿ ეტლის ტარება / გადაადგილება' : '♿ Wheelchair assistance';
        reqAssistanceTypeSelect.options[2].textContent = lang === 'ge' ? '👁️ ორიენტაცია / მხედველობის დახმარება' : '👁️ Orientation / Vision assistance';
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
        txtAcceptModalTitle.textContent = lang === 'ge' ? '🤝 მოხალისის დადასტურება' : '🤝 Volunteer Confirmation';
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
      const chatMessageInput = document.getElementById('chat-message-input');
      if (chatMessageInput) {
        chatMessageInput.placeholder = lang === 'ge' ? 'ჩაწერეთ შეტყობინება...' : 'Type a message...';
      }

      // 6. Review Modals Translation
      const volunteerReviewModalTitle = document.getElementById('volunteer-review-modal-title');
      if (volunteerReviewModalTitle) {
        volunteerReviewModalTitle.textContent = lang === 'ge' ? '⭐ შეაფასეთ მოხალისე' : '⭐ Rate the Volunteer';
      }
      const reviewsListModalTitle = document.getElementById('reviews-list-modal-title');
      if (reviewsListModalTitle) {
        reviewsListModalTitle.textContent = lang === 'ge' ? '⭐ მოხალისის შეფასებები' : '⭐ Volunteer Reviews';
      }
      const chatListModalTitle = document.getElementById('chat-list-modal-title');
      if (chatListModalTitle) {
        chatListModalTitle.textContent = lang === 'ge' ? '💬 მიმდინარე ჩატები' : '💬 Current Chats';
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

    // Populate the UGC form select dropdown dynamically
    function populateCategoryDropdown() {
      const select = document.getElementById('place-category');
      if (select) {
        select.innerHTML = rawCategories.map(c => `
          <option value="${c.id}">${c.emoji} ${currentLanguage === 'ge' ? getCategoryLabelWithoutEmoji(c.nameGE) : getCategoryLabelWithoutEmoji(c.nameEN)}</option>
        `).join('');
      }
    }

    // Helper to get category name without emoji
    function getCategoryLabelWithoutEmoji(label) {
      return label.replace(/^[\s\p{Emoji}\u200d\uFE0F]+\s*/u, '');
    }

    // Helper to calculate and return place opening hours configuration
    function getPlaceOpeningHours(place) {
      const cat = place.category;
      const title = (place.titleGE || '').toLowerCase();
      
      // 24/7 pharmacies
      if (cat === 'pharmacy' && (title.includes('პსპ') || title.includes('ავერსი') || title.includes('ჯიპისი') || title.includes('psp') || title.includes('aversi') || title.includes('gpc'))) {
        return {
          textGE: "24/7 (ყოველდღე)",
          textEN: "24/7 (Every day)",
          schedule: { 0: [0, 24], 1: [0, 24], 2: [0, 24], 3: [0, 24], 4: [0, 24], 5: [0, 24], 6: [0, 24] }
        };
      }
      
      if (cat === 'pharmacy') {
        return {
          textGE: "09:00 - 22:00 (ყოველდღე)",
          textEN: "09:00 - 22:00 (Every day)",
          schedule: { 0: [9, 22], 1: [9, 22], 2: [9, 22], 3: [9, 22], 4: [9, 22], 5: [9, 22], 6: [9, 22] }
        };
      }
      
      if (cat === 'cafe' || cat === 'restaurant') {
        return {
          textGE: "10:00 - 23:00 (ყოველდღე)",
          textEN: "10:00 - 23:00 (Every day)",
          schedule: { 0: [10, 23], 1: [10, 23], 2: [10, 23], 3: [10, 23], 4: [10, 23], 5: [10, 23], 6: [10, 23] }
        };
      }
      
      if (cat === 'bank') {
        return {
          textGE: "10:00 - 18:00 (ორშ-პარ), 10:00 - 14:00 (შაბ)",
          textEN: "10:00 - 18:00 (Mon-Fri), 10:00 - 14:00 (Sat)",
          schedule: { 1: [10, 18], 2: [10, 18], 3: [10, 18], 4: [10, 18], 5: [10, 18], 6: [10, 14] }
        };
      }
      
      if (cat === 'park') {
        return {
          textGE: "24/7 (ყოველდღე)",
          textEN: "24/7 (Every day)",
          schedule: { 0: [0, 24], 1: [0, 24], 2: [0, 24], 3: [0, 24], 4: [0, 24], 5: [0, 24], 6: [0, 24] }
        };
      }
      
      return {
        textGE: "09:00 - 18:00 (ორშ-პარ)",
        textEN: "09:00 - 18:00 (Mon-Fri)",
        schedule: { 1: [9, 18], 2: [9, 18], 3: [9, 18], 4: [9, 18], 5: [9, 18] }
      };
    }

    // Helper to evaluate if place is currently open
    function checkIfOpen(place) {
      const now = new Date();
      const day = now.getDay();
      const hour = now.getHours();
      
      const hoursInfo = getPlaceOpeningHours(place);
      const hoursToday = hoursInfo.schedule[day];
      
      if (!hoursToday) return { open: false, text: hoursInfo[currentLanguage === 'ge' ? 'textGE' : 'textEN'] };
      
      const [start, end] = hoursToday;
      const isOpen = hour >= start && hour < end;
      return {
        open: isOpen,
        text: hoursInfo[currentLanguage === 'ge' ? 'textGE' : 'textEN']
      };
    }

    // Category colors & icons configurations (loaded dynamically from categories.json)
    let categoryConfig = {};
    let rawCategories = [];

    // Calculate distance between two points in km (Haversine formula)
    function calculateDistance(lat1, lon1, lat2, lon2) {
      const R = 6371; // Radius of the earth in km
      const dLat = deg2rad(lat2 - lat1);
      const dLon = deg2rad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const d = R * c; // Distance in km
      return d;
    }

    function deg2rad(deg) {
      return deg * (Math.PI / 180);
    }

    // Geolocation toggle handler
    function toggleNearMe() {
      aiRecommendedPlaceIds = null;
      const btn = document.getElementById('btn-near-me');
      
      if (userLocation) {
        // Disable Near Me
        userLocation = null;
        btn.classList.remove('active');
        if (userLocationMarker) {
          userLocationMarker.remove();
          userLocationMarker = null;
        }
        if (map.getLayer('user-circle-layer')) map.removeLayer('user-circle-layer');
        if (map.getLayer('user-circle-outline')) map.removeLayer('user-circle-outline');
        if (map.getSource('user-circle')) map.removeSource('user-circle');
        userLocationCircle = null;
        updateNearMeButtonText();
        renderPlaces();
      } else {
        // Enable Near Me
        if (navigator.geolocation) {
          btn.innerHTML = `<span>⏳</span> <span>${currentLanguage === 'ge' ? 'გეოლოკაცია...' : 'Locating...'}</span>`;
          navigator.geolocation.getCurrentPosition(
            position => {
              userLocation = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
              };
              btn.classList.add('active');
              updateNearMeButtonText();
              
              if (userLocationMarker) {
                userLocationMarker.remove();
              }
              if (map.getLayer('user-circle-layer')) map.removeLayer('user-circle-layer');
              if (map.getLayer('user-circle-outline')) map.removeLayer('user-circle-outline');
              if (map.getSource('user-circle')) map.removeSource('user-circle');
              
              // Pulsing blue dot for user location in Mapbox GL JS
              const pulsingEl = document.createElement('div');
              pulsingEl.className = 'user-location-marker';
              pulsingEl.innerHTML = `<div style="
                width: 16px;
                height: 16px;
                background: #2563eb;
                border: 3px solid white;
                border-radius: 50%;
                box-shadow: 0 0 0 6px rgba(37, 99, 235, 0.4);
              "></div>`;
              
              userLocationMarker = new mapboxgl.Marker({ element: pulsingEl })
                .setLngLat([userLocation.lng, userLocation.lat])
                .addTo(map);
              
              // Draw 2km blue circle around user (2000m) using GeoJSON Polygon
              function createGeoJSONCircle(center, radiusInKm, points = 64) {
                const coords = {
                  latitude: center[1],
                  longitude: center[0]
                };
                const km = radiusInKm;
                const ret = [];
                const distanceX = km / (111.32 * Math.cos(coords.latitude * Math.PI / 180));
                const distanceY = km / 110.57;

                for (let i = 0; i < points; i++) {
                  const theta = (i / points) * (2 * Math.PI);
                  const x = distanceX * Math.cos(theta);
                  const y = distanceY * Math.sin(theta);
                  ret.push([coords.longitude + x, coords.latitude + y]);
                }
                ret.push(ret[0]); // close the polygon

                return {
                  type: 'Feature',
                  geometry: {
                    type: 'Polygon',
                    coordinates: [ret]
                  }
                };
              }

              map.addSource('user-circle', {
                type: 'geojson',
                data: createGeoJSONCircle([userLocation.lng, userLocation.lat], 2)
              });

              map.addLayer({
                id: 'user-circle-layer',
                type: 'fill',
                source: 'user-circle',
                layout: {},
                paint: {
                  'fill-color': '#2563eb',
                  'fill-opacity': 0.08
                }
              });

              map.addLayer({
                id: 'user-circle-outline',
                type: 'line',
                source: 'user-circle',
                layout: {},
                paint: {
                  'line-color': '#2563eb',
                  'line-width': 1.5
                }
              });

              userLocationCircle = true; // Mark as loaded

              // Fly to user location
              map.flyTo({
                center: [userLocation.lng, userLocation.lat],
                zoom: 14,
                essential: true,
                duration: 1500
              });
              
              renderPlaces();
            },
            error => {
              console.error("Error getting geolocation:", error);
              alert(currentLanguage === 'ge' ? "გეოლოკაციაზე წვდომა უარყოფილია ან ვერ ხერხდება ლოკაციის დადგენა." : "Geolocation access denied or failed to retrieve location.");
              btn.classList.remove('active');
              updateNearMeButtonText();
            }
          );
        } else {
          alert(currentLanguage === 'ge' ? "თქვენს ბრაუზერს არ აქვს გეოლოკაციის მხარდაჭერა." : "Geolocation is not supported by your browser.");
        }
      }
    }

    function updateNearMeButtonText() {
      const btn = document.getElementById('btn-near-me');
      if (!btn) return;
      const text = currentLanguage === 'ge' ? 'ჩემთან ახლოს' : 'Near Me';
      btn.innerHTML = `
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
        <span class="btn-near-me-text">${text}</span>
      `;
    }

    function toggleFiltersDropdown() {
      const dropdown = document.getElementById('filters-dropdown');
      const btn = document.getElementById('btn-toggle-filters');
      if (!dropdown || !btn) return;
      
      const isOpen = dropdown.classList.toggle('active');
      btn.classList.toggle('active', isOpen);
    }

    function updateFiltersBtnState() {
      const btn = document.getElementById('btn-toggle-filters');
      if (!btn) return;
      
      const hasActiveFeatures = activeFeatures.length > 0;
      const hasActiveCategory = activeCategory !== 'all';
      const isFiltered = hasActiveFeatures || hasActiveCategory;
      
      const totalFiltersCount = activeFeatures.length + (hasActiveCategory ? 1 : 0);
      
      btn.classList.toggle('filtered', isFiltered);
      
      const countBadge = document.getElementById('filters-count-badge');
      if (countBadge) {
        if (isFiltered) {
          countBadge.textContent = totalFiltersCount;
          countBadge.style.display = 'inline-flex';
        } else {
          countBadge.style.display = 'none';
        }
      }
    }

    function toggleFeatureFilter(feature) {
      aiRecommendedPlaceIds = null;
      const idx = activeFeatures.indexOf(feature);
      if (idx > -1) {
        activeFeatures.splice(idx, 1);
      } else {
        activeFeatures.push(feature);
      }
      
      const btn = document.querySelector(`.feature-filter-btn[data-feature="${feature}"]`);
      if (btn) {
        btn.classList.toggle('active');
      }
      
      renderPlaces();
    }

    function createMapboxMarkerElement(place, isSelected) {
      const el = document.createElement('div');
      el.className = 'custom-marker-container';
      updateMapboxMarkerStyle({ getElement: () => el }, place, isSelected);
      return el;
    }

    function updateMapboxMarkerStyle(marker, place, isSelected) {
      const el = marker.getElement();
      const config = categoryConfig[place.category] || { color: '#6b7280', emoji: '🏢' };
      const markerColor = config.color;
      const markerEmoji = config.emoji;
      const markerSize = isSelected ? 42 : 34;
      const borderStyle = isSelected ? '3px solid #fff' : '2.5px solid #fff';
      const shadowStyle = isSelected ? '0 8px 20px rgba(0,0,0,0.3)' : '0 4px 10px rgba(0,0,0,0.15)';
      const zIndex = isSelected ? 9999 : 100;
      
      el.innerHTML = `<div class="marker-pin" style="
        width: ${markerSize}px;
        height: ${markerSize}px;
        background: ${markerColor};
        border: ${borderStyle};
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        box-shadow: ${shadowStyle};
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        z-index: ${zIndex};
      ">
        <div style="
          transform: rotate(45deg);
          color: white;
          font-size: ${isSelected ? '17px' : '14px'};
          display: flex;
          align-items: center;
          justify-content: center;
          user-select: none;
        ">
          ${markerEmoji}
        </div>
      </div>`;
    }

    // Populate Categories
    function populateCategories() {
      const catsContainer = document.getElementById('categories-list');
      const cats = [
        { id: 'all', label: t[currentLanguage].catAll },
        ...rawCategories.map(c => ({
          id: c.id,
          label: currentLanguage === 'ge' ? c.nameGE : c.nameEN
        }))
      ];

      catsContainer.innerHTML = cats.map(c => `
        <button class="category-btn ${activeCategory === c.id ? 'active' : ''}" onclick="selectCategory('${c.id}')">
          ${c.label}
        </button>
      `).join('');
    }

    // Category Selector
    function selectCategory(catId) {
      aiRecommendedPlaceIds = null;
      activeCategory = catId;
      populateCategories();
      renderPlaces();
    }

    // Search input handler (debounced for maximum performance)
    let searchTimeout = null;
    function handleSearch() {
      aiRecommendedPlaceIds = null;
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        searchQuery = document.getElementById('search-input').value.toLowerCase();
        renderPlaces();
      }, 150);
    }

    // Filter places based on search + category
    function getFilteredPlaces() {
      if (aiRecommendedPlaceIds && aiRecommendedPlaceIds.length > 0) {
        return places.filter(place => aiRecommendedPlaceIds.includes(place.id));
      }
      let filtered = places.filter(place => {
        const matchesCategory = activeCategory === 'all' || place.category === activeCategory;
        
        const title = (currentLanguage === 'ge' ? place.titleGE : place.titleEN).toLowerCase();
        const address = (currentLanguage === 'ge' ? place.addressGE : place.addressEN).toLowerCase();
        const matchesSearch = title.includes(searchQuery) || address.includes(searchQuery);

        const matchesFeatures = activeFeatures.length === 0 || activeFeatures.every(f => (place.features || []).includes(f));

        return matchesCategory && matchesSearch && matchesFeatures;
      });

      if (userLocation) {
        filtered.forEach(place => {
          place.distance = calculateDistance(userLocation.lat, userLocation.lng, place.lat, place.lng);
        });
        filtered = filtered.filter(place => place.distance <= 2);
        filtered.sort((a, b) => a.distance - b.distance);
      }

      return filtered;
    }

    let renderedPlacesCount = 40;
    let currentFilteredPlaces = [];

    // Render single place card HTML string
    function renderPlaceCardHtml(place) {
      const title = currentLanguage === 'ge' ? place.titleGE : place.titleEN;
      const address = currentLanguage === 'ge' ? place.addressGE : place.addressEN;
      const catKey = 'cat' + place.category.charAt(0).toUpperCase() + place.category.slice(1);
      const catLabel = t[currentLanguage][catKey] || place.category || '';
      const config = categoryConfig[place.category] || { color: '#6b7280', emoji: '🏢' };
      const cleanCatLabel = getCategoryLabelWithoutEmoji(catLabel);
      
      const verifiedHtml = place.verified ? `
        <div class="verified-badge" title="${currentLanguage === 'ge' ? 'ვერიფიცირებულია Inclusive Hub-ის მიერ' : 'Verified by Inclusive Hub'}">
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="color: #22c55e;"><polyline points="20 6 9 17 4 12"/></svg>
          <span>${currentLanguage === 'ge' ? 'ვერიფიცირებული' : 'Verified'}</span>
        </div>
      ` : '';
      
      const distanceHtml = (place.distance !== undefined) ? `
        <span class="feature-badge" style="background-color: rgba(37, 99, 235, 0.08); border-color: rgba(37, 99, 235, 0.15); color: #2563eb; font-weight: 700;">
          📍 ${place.distance < 1 
            ? Math.round(place.distance * 1000) + (currentLanguage === 'ge' ? ' მეტრი' : ' m')
            : place.distance.toFixed(1) + (currentLanguage === 'ge' ? ' კმ' : ' km')}
        </span>
      ` : '';

      const featuresHtml = place.features.map(f => `
        <span class="feature-badge accessible" title="${t[currentLanguage][f]}">
          ${f === 'ramp' ? '♿' : f === 'toilet' ? '🚻' : f === 'parking' ? '🚗' : '🔠'}
          ${currentLanguage === 'ge' 
            ? (f === 'ramp' ? 'პანდუსი' : f === 'toilet' ? 'სველი წერტილი' : f === 'parking' ? 'პარკინგი' : 'ბრაილი') 
            : (f === 'ramp' ? 'Ramp' : f === 'toilet' ? 'Toilet' : f === 'parking' ? 'Parking' : 'Braille')}
        </span>
      `).join('');

      const reviews = getPlaceAccessibilityDetails(place);
      const rampPercent = reviews.rampTotal > 0 ? Math.round((reviews.ramp / reviews.rampTotal) * 100) : 100;
      const toiletPercent = reviews.toiletTotal > 0 ? Math.round((reviews.toilet / reviews.toiletTotal) * 100) : 100;
      const spacePercent = reviews.spaceTotal > 0 ? Math.round((reviews.space / reviews.spaceTotal) * 100) : 100;

      const breakdownHtml = activePlaceId === place.id ? `
        <div class="accessibility-breakdown-card" style="margin-top: 12px; border-top: 1px dashed var(--border); padding-top: 10px; display: flex; flex-direction: column; gap: 6px; font-size: 0.78rem;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span>♿ ${currentLanguage === 'ge' ? 'პანდუსი / შესასვლელი' : 'Entrance / Ramp'}</span>
            <strong style="color: ${rampPercent >= 70 ? '#22c55e' : rampPercent >= 40 ? '#eab308' : '#ef4444'}">${rampPercent}%</strong>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span>🚻 ${currentLanguage === 'ge' ? 'სველი წერტილი' : 'Restroom'}</span>
            <strong style="color: ${toiletPercent >= 70 ? '#22c55e' : toiletPercent >= 40 ? '#eab308' : '#ef4444'}">${toiletPercent}%</strong>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span>🪑 ${currentLanguage === 'ge' ? 'შიდა სივრცე' : 'Interior Space'}</span>
            <strong style="color: ${spacePercent >= 70 ? '#22c55e' : spacePercent >= 40 ? '#eab308' : '#ef4444'}">${spacePercent}%</strong>
          </div>
        </div>
      ` : '';

      const openStatus = checkIfOpen(place);
      const statusHtml = `
        <span class="status-badge ${openStatus.open ? 'open' : 'closed'}" style="
          padding: 2px 8px;
          border-radius: 20px;
          font-size: 0.68rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          line-height: 1;
          height: 18px;
          box-sizing: border-box;
          background-color: ${openStatus.open ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)'};
          color: ${openStatus.open ? '#22c55e' : '#ef4444'};
          border: 1px solid ${openStatus.open ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'};
        ">
          <span style="width: 6px; height: 6px; border-radius: 50%; background-color: ${openStatus.open ? '#22c55e' : '#ef4444'}; display: inline-block;"></span>
          ${openStatus.open ? (currentLanguage === 'ge' ? 'ღიაა' : 'Open') : (currentLanguage === 'ge' ? 'დაკეტილია' : 'Closed')}
        </span>
      `;

      return `
        <div 
          class="place-card ${activePlaceId === place.id ? 'active' : ''}" 
          id="place-card-${place.id}"
          onclick="focusPlace(${place.id}, ${place.lat}, ${place.lng}, true)"
        >
          <div class="place-header">
            <h3 class="place-title">${title}</h3>
            <span class="place-tag" style="background-color: ${config.color}10; color: ${config.color}; border: 1px solid ${config.color}20;">
              ${cleanCatLabel}
            </span>
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0; align-items: center;">
            ${statusHtml}
            <span style="font-size: 0.72rem; color: var(--text-light); font-family: var(--font-firago);">${openStatus.text}</span>
            ${verifiedHtml ? '<div style="margin-left: auto;">' + verifiedHtml + '</div>' : ''}
          </div>
          
          <div class="place-address">
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"/><circle cx="12" cy="10" r="3"/></svg>
            <span>${address}</span>
          </div>

          <div class="place-features">
            ${distanceHtml}
            ${featuresHtml}
          </div>

          <!-- Rating & Reactions Section -->
          <div class="place-rating-section" onclick="event.stopPropagation();">
            <div class="rating-badge-container" title="${currentLanguage === 'ge' ? 'ადაპტაციის რეიტინგი' : 'Accessibility Rating'}">
              <div class="rating-stars">
                ${Array.from({ length: 5 }, (_, i) => {
                  const isFilled = i < Math.round(place.rating || 4);
                  return `<span class="star ${isFilled ? 'filled' : ''}">★</span>`;
                }).join('')}
              </div>
              <span class="rating-score-text">${(place.rating || 4.2).toFixed(1)}</span>
            </div>
            
            <div class="place-reactions" style="display: flex; align-items: center; gap: 8px;">
              <button 
                class="btn-reaction ${place.userReaction === 'like' ? 'active-like' : ''}" 
                onclick="handleReaction(${place.id}, 'like')"
                title="${currentLanguage === 'ge' ? 'მომწონს ადაპტაცია' : 'Like Accessibility'}"
              >
                👍 <span class="reaction-count">${place.likes || 0}</span>
              </button>
              <button 
                class="btn-reaction ${place.userReaction === 'dislike' ? 'active-dislike' : ''}" 
                onclick="handleReaction(${place.id}, 'dislike')"
                title="${currentLanguage === 'ge' ? 'არ მომწონს / არაადაპტირებულია' : 'Dislike / Inaccessible'}"
              >
                👎 <span class="reaction-count">${place.dislikes || 0}</span>
              </button>
              <button 
                class="btn-reaction" 
                onclick="openReviewModal(${place.id})"
                style="padding: 2px 8px; font-size: 0.72rem; border-radius: 20px; border: 1.5px solid var(--primary); color: var(--primary); background: transparent; cursor: pointer; display: flex; align-items: center; gap: 4px; height: 32px; font-family: var(--font-firago);"
                title="${currentLanguage === 'ge' ? 'დეტალური შეფასება' : 'Detailed Review'}"
              >
                📝 ${currentLanguage === 'ge' ? 'შეფასება' : 'Rate'}
              </button>
            </div>
          </div>

          ${breakdownHtml}

          <div class="place-actions">
            <button class="btn-action btn-action-primary" onclick="event.stopPropagation(); focusPlace(${place.id}, ${place.lat}, ${place.lng}, true)">
              ${t[currentLanguage].showOnMap}
            </button>
            <a href="${place.googleMapsLink || `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`}" target="_blank" rel="noopener noreferrer" class="btn-action btn-action-secondary btn-action-icon-only" onclick="event.stopPropagation();" title="${t[currentLanguage].openGoogleMaps}">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="color: #ea4335;"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>
            </a>
            <button class="btn-action btn-action-secondary btn-action-icon-only" onclick="event.stopPropagation(); sharePlace(${place.id})" title="${t[currentLanguage].shareBtn}">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
            </button>
            <button class="btn-action btn-action-secondary btn-action-companion" onclick="event.stopPropagation(); openRequestCompanionModal(${place.id})" style="border-color: rgba(34, 197, 94, 0.4); color: #22c55e;">
              🤝 <span>${currentLanguage === 'ge' ? 'ვეძებ მეგზურს' : 'Find Companion'}</span>
            </button>
          </div>
        </div>
      `;
    }

    // Attach scroll listener to sidebar for infinite scroll batches
    function setupInfiniteScrollListener(listContainer) {
      listContainer.onscroll = () => {
        if (listContainer.scrollTop + listContainer.clientHeight >= listContainer.scrollHeight - 200) {
          if (renderedPlacesCount < currentFilteredPlaces.length) {
            const nextBatch = currentFilteredPlaces.slice(renderedPlacesCount, renderedPlacesCount + 40);
            renderedPlacesCount += 40;
            
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = nextBatch.map(place => renderPlaceCardHtml(place)).join('');
            while (tempDiv.firstChild) {
              listContainer.appendChild(tempDiv.firstChild);
            }
          }
        }
      };
    }

    // Render Places list and Map markers
    function renderPlaces() {
      updateFiltersBtnState();
      if (isVolunteerMode) {
        // Clear category markers
        Object.keys(markersOnScreen).forEach(id => {
          if (markersOnScreen[id]) markersOnScreen[id].remove();
        });
        placeMarkers = {};
        markersOnScreen = {};

        // Reset map source
        if (map && map.getSource('places-src')) {
          map.getSource('places-src').setData({
            type: 'FeatureCollection',
            features: []
          });
        }
        
        renderVolunteerRequests();
        return;
      }
      const filtered = getFilteredPlaces();
      currentFilteredPlaces = filtered;
      const listContainer = document.getElementById('places-list');
      
      // Clear markers
      Object.keys(markersOnScreen).forEach(id => {
        if (markersOnScreen[id]) markersOnScreen[id].remove();
      });
      placeMarkers = {};
      markersOnScreen = {};

      if (filtered.length === 0) {
        listContainer.innerHTML = `
          <div class="no-results">
            <svg aria-hidden="true" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
            <p>${t[currentLanguage].noResults}</p>
          </div>
        `;
        return;
      }

      // Reset scroll rendering batch size
      renderedPlacesCount = 40;
      const initialBatch = filtered.slice(0, renderedPlacesCount);
      listContainer.innerHTML = initialBatch.map(place => renderPlaceCardHtml(place)).join('');
      
      // Setup infinite scroll
      setupInfiniteScrollListener(listContainer);

      // Render visible Map Markers
      updateVisibleMarkers();
    }

    let activePopup = null;
    let markersOnScreen = {};

    // Dynamic marker rendering for high performance
    function updateVisibleMarkers() {
      if (!map) return;
      const source = map.getSource('places-src');
      if (!source) return;

      if (isVolunteerMode) {
        source.setData({
          type: 'FeatureCollection',
          features: []
        });
        updateVisibleMarkersHTML();
        return;
      }

      const filtered = getFilteredPlaces();
      
      const geojson = {
        type: 'FeatureCollection',
        features: filtered.map(place => ({
          type: 'Feature',
          properties: {
            id: place.id,
            category: place.category,
            titleGE: place.titleGE,
            titleEN: place.titleEN,
            addressGE: place.addressGE,
            addressEN: place.addressEN,
            verified: place.verified,
            features: JSON.stringify(place.features),
            lat: place.lat,
            lng: place.lng
          },
          geometry: {
            type: 'Point',
            coordinates: [place.lng, place.lat]
          }
        }))
      };

      source.setData(geojson);
      
      // Update HTML markers on screen based on visible features
      updateVisibleMarkersHTML();
    }

    function updateVisibleMarkersHTML() {
      if (!map) return;
      const source = map.getSource('places-src');
      if (!source) return;

      if (isVolunteerMode) {
        // Clear all category HTML markers from screen
        Object.keys(markersOnScreen).forEach(id => {
          if (markersOnScreen[id]) markersOnScreen[id].remove();
        });
        markersOnScreen = {};
        placeMarkers = {};
        return;
      }

      // Query rendered unclustered points in viewport and filter out duplicates
      const rawFeatures = map.queryRenderedFeatures({ layers: ['unclustered-point'] });
      const features = [];
      const seenIds = new Set();
      rawFeatures.forEach(feature => {
        if (feature && feature.properties) {
          const id = feature.properties.id;
          if (id && !seenIds.has(id)) {
            seenIds.add(id);
            features.push(feature);
          }
        }
      });
      const newMarkers = {};

      features.forEach(feature => {
        const props = feature.properties;
        const id = props.id;
        const coords = feature.geometry.coordinates;
        
        let placeFeatures = [];
        try {
          placeFeatures = typeof props.features === 'string' ? JSON.parse(props.features) : props.features;
        } catch (e) {
          placeFeatures = props.features || [];
        }

        const place = {
          id: id,
          category: props.category,
          titleGE: props.titleGE,
          titleEN: props.titleEN,
          addressGE: props.addressGE,
          addressEN: props.addressEN,
          verified: typeof props.verified === 'string' ? JSON.parse(props.verified) : !!props.verified,
          features: placeFeatures,
          lat: props.lat,
          lng: props.lng
        };

        const isSelected = activePlaceId === place.id;

        if (!markersOnScreen[id]) {
          const el = createMapboxMarkerElement(place, isSelected);
          const markerSize = isSelected ? 42 : 34;

          const marker = new mapboxgl.Marker({
            element: el,
            anchor: 'bottom'
          })
          .setLngLat(coords)
          .addTo(map);

          const popupContent = createPopupContent(place);
          const popup = new mapboxgl.Popup({
            offset: [0, -markerSize],
            closeOnClick: true
          })
          .setHTML(popupContent);

          marker.setPopup(popup);

          el.addEventListener('click', (e) => {
            e.stopPropagation();
            focusPlace(place.id, place.lat, place.lng, false);
          });

          newMarkers[id] = marker;
        } else {
          newMarkers[id] = markersOnScreen[id];
          updateMapboxMarkerStyle(newMarkers[id], place, isSelected);
        }
      });

      // Remove markers no longer visible in viewport
      Object.keys(markersOnScreen).forEach(id => {
        if (!newMarkers[id]) {
          markersOnScreen[id].remove();
        }
      });

      markersOnScreen = newMarkers;
      placeMarkers = newMarkers; // Sync globally
    }

    // Helper to generate dynamic popup HTML content
    function createPopupContent(place) {
      const title = currentLanguage === 'ge' ? place.titleGE : place.titleEN;
      const address = currentLanguage === 'ge' ? place.addressGE : place.addressEN;
      const catKey = 'cat' + place.category.charAt(0).toUpperCase() + place.category.slice(1);
      const catLabel = t[currentLanguage][catKey] || place.category || '';
      const cleanCatLabel = getCategoryLabelWithoutEmoji(catLabel);
      const config = categoryConfig[place.category] || { color: '#6b7280', emoji: '🏢' };

      const popupFeaturesHtml = place.features.map(f => `
        <span class="popup-feature-badge accessible" title="${t[currentLanguage][f]}">
          ${f === 'ramp' ? '♿' : f === 'toilet' ? '🚻' : f === 'parking' ? '🚗' : '🔠'}
          ${currentLanguage === 'ge' 
            ? (f === 'ramp' ? 'პანდუსი' : f === 'toilet' ? 'სველი წერტილი' : f === 'parking' ? 'პარკინგი' : 'ბრაილი') 
            : (f === 'ramp' ? 'Ramp' : f === 'toilet' ? 'Toilet' : f === 'parking' ? 'Parking' : 'Braille')}
        </span>
      `).join(' ');

      const popupDistanceHtml = (place.distance !== undefined) ? `
        <span class="popup-feature-badge" style="background-color: rgba(37, 99, 235, 0.08); color: #2563eb; font-weight: 700;">
          📍 ${place.distance < 1 
            ? Math.round(place.distance * 1000) + (currentLanguage === 'ge' ? ' მ' : ' m')
            : place.distance.toFixed(1) + (currentLanguage === 'ge' ? ' კმ' : ' km')}
        </span>
      ` : '';

      const popupVerifiedHtml = place.verified ? `
        <div class="verified-badge" style="margin-top: 4px; margin-bottom: 4px;" title="${currentLanguage === 'ge' ? 'ვერიფიცირებულია Inclusive Hub-ის მიერ' : 'Verified by Inclusive Hub'}">
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="color: #22c55e; margin-right: 2px;"><polyline points="20 6 9 17 4 12"/></svg>
          <span>${currentLanguage === 'ge' ? 'ვერიფიცირებული' : 'Verified'}</span>
        </div>
      ` : '';

      const reviews = getPlaceAccessibilityDetails(place);
      const rampPercent = reviews.rampTotal > 0 ? Math.round((reviews.ramp / reviews.rampTotal) * 100) : 100;
      const toiletPercent = reviews.toiletTotal > 0 ? Math.round((reviews.toilet / reviews.toiletTotal) * 100) : 100;
      const spacePercent = reviews.spaceTotal > 0 ? Math.round((reviews.space / reviews.spaceTotal) * 100) : 100;

      const openStatus = checkIfOpen(place);
      const popupStatusHtml = `
        <div style="display: flex; align-items: center; gap: 6px; margin: 4px 0;">
          <span class="status-badge ${openStatus.open ? 'open' : 'closed'}" style="
            padding: 2px 6px;
            border-radius: 20px;
            font-size: 0.65rem;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            line-height: 1;
            background-color: ${openStatus.open ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)'};
            color: ${openStatus.open ? '#22c55e' : '#ef4444'};
            border: 1px solid ${openStatus.open ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'};
          ">
            <span style="width: 5px; height: 5px; border-radius: 50%; background-color: ${openStatus.open ? '#22c55e' : '#ef4444'}; display: inline-block;"></span>
            ${openStatus.open ? (currentLanguage === 'ge' ? 'ღიაა' : 'Open') : (currentLanguage === 'ge' ? 'დაკეტილია' : 'Closed')}
          </span>
          <span style="font-size: 0.68rem; color: var(--text-light); font-family: var(--font-firago);">${openStatus.text}</span>
        </div>
      `;

      return `
        <div style="font-family: var(--font-firago); min-width: 220px; max-width: 280px;">
          <div style="margin-bottom: 6px; display: flex; flex-direction: column; gap: 4px;">
            <span class="popup-tag" style="background-color: ${config.color}15; color: ${config.color}; border: 1px solid ${config.color}25; align-self: flex-start;">
              ${cleanCatLabel}
            </span>
            ${popupVerifiedHtml}
          </div>
          ${popupStatusHtml}
          <div class="popup-title">${title}</div>
          <div class="popup-address">
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"/><circle cx="12" cy="10" r="3"/></svg>
            <span>${address}</span>
          </div>
          <div class="popup-features">
            ${popupDistanceHtml}
            ${popupFeaturesHtml}
          </div>
          <div style="display: flex; align-items: center; gap: 4px; margin-top: 8px; font-size: 0.8rem; font-weight: 700; color: #eab308;">
            ★ <span style="color: var(--text);">${(place.rating || 4.2).toFixed(1)}</span>
            <span style="color: var(--text-light); font-size: 0.72rem; font-weight: 500; margin-left: 2px;">
              (${place.likes || 0} ${currentLanguage === 'ge' ? 'ხმა' : 'votes'})
            </span>
          </div>

          <!-- Accessibility Breakdown -->
          <div class="accessibility-breakdown" style="margin-top: 8px; border-top: 1px dashed var(--border); padding-top: 8px; font-size: 0.72rem; display: flex; flex-direction: column; gap: 4px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span>♿ ${currentLanguage === 'ge' ? 'პანდუსი / შესასვლელი' : 'Entrance / Ramp'}</span>
              <strong style="color: ${rampPercent >= 70 ? '#22c55e' : rampPercent >= 40 ? '#eab308' : '#ef4444'}">${rampPercent}%</strong>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span>🚻 ${currentLanguage === 'ge' ? 'სველი წერტილი' : 'Restroom'}</span>
              <strong style="color: ${toiletPercent >= 70 ? '#22c55e' : toiletPercent >= 40 ? '#eab308' : '#ef4444'}">${toiletPercent}%</strong>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span>🪑 ${currentLanguage === 'ge' ? 'შიდა სივრცე' : 'Interior Space'}</span>
              <strong style="color: ${spacePercent >= 70 ? '#22c55e' : spacePercent >= 40 ? '#eab308' : '#ef4444'}">${spacePercent}%</strong>
            </div>
          </div>

          <div style="margin-top: 8px; display: flex; gap: 6px; align-items: center; width: 100%;">
            <a href="${place.googleMapsLink || `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`}" target="_blank" rel="noopener noreferrer" class="btn-action btn-action-primary" style="padding: 6px 12px; font-size: 0.72rem; text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 4px; flex-grow: 1; margin: 0; box-sizing: border-box; height: 32px;">
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
              <span>${t[currentLanguage].openGoogleMaps}</span>
            </a>
            <button onclick="openReviewModal(${place.id})" class="btn-action" style="padding: 6px 12px; font-size: 0.72rem; border: 1.5px solid var(--primary); background: transparent; color: var(--primary); display: flex; align-items: center; justify-content: center; gap: 4px; border-radius: 8px; cursor: pointer; flex-grow: 1; font-family: var(--font-firago); height: 32px; box-sizing: border-box; line-height: 1;">
              📝 <span>${currentLanguage === 'ge' ? 'შეფასება' : 'Rate'}</span>
            </button>
          </div>
          <button onclick="openRequestCompanionModal(${place.id})" class="btn-action" style="margin-top: 6px; width: 100%; padding: 6px 12px; font-size: 0.72rem; border: 1.5px solid #22c55e; background: transparent; color: #22c55e; display: flex; align-items: center; justify-content: center; gap: 4px; border-radius: 8px; cursor: pointer; font-family: var(--font-firago); height: 32px; box-sizing: border-box;">
            🤝 <span>${currentLanguage === 'ge' ? 'ვეძებ მეგზურს' : 'Find Companion'}</span>
          </button>
        </div>
      `;
    }

    // Focus on specific place on card click
    function focusPlace(placeId, lat, lng, openPopup) {
      // Update previously active marker to normal style
      if (activePlaceId && placeMarkers[activePlaceId]) {
        const prevPlace = places.find(p => p.id === activePlaceId);
        if (prevPlace) {
          updateMapboxMarkerStyle(placeMarkers[activePlaceId], prevPlace, false);
        }
      }

      activePlaceId = placeId;
      
      // Update active card styling
      document.querySelectorAll('.place-card').forEach(card => card.classList.remove('active'));
      
      let activeCard = document.getElementById(`place-card-${placeId}`);
      if (!activeCard) {
        const idx = currentFilteredPlaces.findIndex(p => p.id === placeId);
        if (idx !== -1 && idx >= renderedPlacesCount) {
          renderedPlacesCount = Math.min(currentFilteredPlaces.length, idx + 20);
          const batch = currentFilteredPlaces.slice(0, renderedPlacesCount);
          const listContainer = document.getElementById('places-list');
          listContainer.innerHTML = batch.map(place => renderPlaceCardHtml(place)).join('');
          setupInfiniteScrollListener(listContainer);
          activeCard = document.getElementById(`place-card-${placeId}`);
        }
      }
      
      if (activeCard) {
        activeCard.classList.add('active');
        if (window.innerWidth > 768 || isMobileListView) {
          activeCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }

      // Update new active marker to selected style
      if (placeMarkers[placeId]) {
        const newPlace = places.find(p => p.id === placeId);
        if (newPlace) {
          updateMapboxMarkerStyle(placeMarkers[placeId], newPlace, true);
        }
      }

      // Fly to coordinates & Open popup
      const place = places.find(p => p.id === placeId);
      if (place) {
        const popupContent = createPopupContent(place);
        const markerSize = activePlaceId === placeId ? 42 : 34;

        if (openPopup) {
          // Triggered by sidebar card click: Fly to it and open popup
          map.flyTo({
            center: [lng, lat],
            zoom: 16,
            essential: true,
            duration: 1000,
            padding: { bottom: window.innerWidth <= 768 ? 160 : 0 }
          });
          setTimeout(() => {
            if (activePopup) activePopup.remove();
            activePopup = new mapboxgl.Popup({
              offset: [0, -markerSize],
              closeOnClick: true
            })
            .setLngLat([lng, lat])
            .setHTML(popupContent)
            .addTo(map);
          }, 1100);
        } else {
          // Triggered by direct marker click on map: center and open popup immediately
          map.flyTo({
            center: [lng, lat],
            zoom: Math.max(map.getZoom(), 15),
            essential: true,
            duration: 600,
            padding: { bottom: window.innerWidth <= 768 ? 160 : 0 }
          });
          setTimeout(() => {
            if (activePopup) activePopup.remove();
            activePopup = new mapboxgl.Popup({
              offset: [0, -markerSize],
              closeOnClick: true
            })
            .setLngLat([lng, lat])
            .setHTML(popupContent)
            .addTo(map);
          }, 650);
        }
      }

      // If mobile view, switch to map on click
      if (window.innerWidth <= 768 && openPopup) {
        toggleMobileView(false); // force show map
      }

      // Fetch high-fidelity address if current address is just "Georgia" or "საქართველო"
      const currentPlace = places.find(p => p.id === placeId);
      if (currentPlace && (currentPlace.addressGE === 'საქართველო' || currentPlace.addressEN === 'Georgia' || !currentPlace.addressGE)) {
        const fetchUrl = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=${currentLanguage === 'ge' ? 'ka' : 'en'}`;
        fetch(fetchUrl, { headers: { 'User-Agent': 'InclusiveHubMaps/1.0' } })
          .then(res => res.json())
          .then(data => {
            if (data && data.display_name) {
              let cleanAddress = data.display_name;
              const addrObj = data.address;
              if (addrObj) {
                const road = addrObj.road || addrObj.pedestrian || addrObj.suburb || '';
                const houseNum = addrObj.house_number || '';
                const cityPart = addrObj.city || addrObj.town || addrObj.village || '';
                if (road) {
                  cleanAddress = road + (houseNum ? ' ' + houseNum : '') + (cityPart ? ', ' + cityPart : '');
                } else if (cityPart) {
                  cleanAddress = cityPart;
                }
              }

              // Update in array
              if (currentLanguage === 'ge') {
                currentPlace.addressGE = cleanAddress;
              } else {
                currentPlace.addressEN = cleanAddress;
              }

              // Update DOM card address
              const cardAddrSpan = document.querySelector(`#place-card-${placeId} .place-address span`);
              if (cardAddrSpan) {
                cardAddrSpan.textContent = cleanAddress;
              }

              // Update Leaflet popup
              if (placeMarkers[placeId]) {
                const newPopupContent = createPopupContent(currentPlace);
                placeMarkers[placeId].setPopupContent(newPopupContent);
              }

              // Cache to localStorage
              try {
                const cache = JSON.parse(localStorage.getItem('address_cache') || '{}');
                cache[placeId] = {
                  addressGE: currentLanguage === 'ge' ? cleanAddress : currentPlace.addressGE,
                  addressEN: currentLanguage === 'en' ? cleanAddress : currentPlace.addressEN
                };
                localStorage.setItem('address_cache', JSON.stringify(cache));
              } catch (e) {
                console.error(e);
              }
            }
          })
          .catch(err => console.error('Geocoding error:', err));
      }
    }

    // Detailed Accessibility Reviews Storage & Retrieval
    function getPlaceAccessibilityDetails(place) {
      const localData = localStorage.getItem(`reviews_${place.id}`);
      if (localData) {
        try {
          return JSON.parse(localData);
        } catch(e) {}
      }

      // Seed data based on existing likes & dislikes
      const likes = place.likes || 0;
      const dislikes = place.dislikes || 0;
      const total = likes + dislikes;

      if (total === 0) {
        return {
          ramp: 0, rampTotal: 0,
          toilet: 0, toiletTotal: 0,
          space: 0, spaceTotal: 0,
          staff: 0, staffTotal: 0
        };
      }

      // Seed realistic distribution of votes
      return {
        ramp: Math.round(likes * 0.9),
        rampTotal: total,
        toilet: Math.round(likes * 0.75),
        toiletTotal: Math.round(total * 0.8),
        space: Math.round(likes * 0.85),
        spaceTotal: total,
        staff: Math.round(likes * 0.95),
        staffTotal: total
      };
    }

    let currentlyReviewingPlaceId = null;

    function openReviewModal(placeId) {
      const place = places.find(p => p.id === placeId);
      if (!place) return;

      currentlyReviewingPlaceId = placeId;
      
      const title = currentLanguage === 'ge' ? place.titleGE : place.titleEN;
      document.getElementById('review-place-title').textContent = title;

      // Setup translations inside modal
      if (currentLanguage === 'ge') {
        document.getElementById('txt-review-modal-title').textContent = "შეაფასე ხელმისაწვდომობა";
        document.getElementById('txt-review-ramp-label').textContent = "პანდუსი & შესასვლელი";
        document.getElementById('txt-opt-ramp-yes').textContent = "კომფორტულია";
        document.getElementById('txt-opt-ramp-hard').textContent = "ციცაბოა/რთული";
        document.getElementById('txt-opt-ramp-no').textContent = "არ არის";

        document.getElementById('txt-review-toilet-label').textContent = "სველი წერტილი (ტუალეტი)";
        document.getElementById('txt-opt-toilet-yes').textContent = "ადაპტირებულია";
        document.getElementById('txt-opt-toilet-hard').textContent = "ჩვეულებრივია";
        document.getElementById('txt-opt-toilet-no').textContent = "არ არის";

        document.getElementById('txt-review-space-label').textContent = "შიდა სივრცე / გასასვლელები";
        document.getElementById('txt-opt-space-yes').textContent = "ფართოა";
        document.getElementById('txt-opt-space-hard').textContent = "ვიწროა/რთულია";
        document.getElementById('txt-opt-space-no').textContent = "გაუვალია";

        document.getElementById('txt-review-staff-label').textContent = "მომსახურე პერსონალი";
        document.getElementById('txt-opt-staff-yes').textContent = "დამხმარეა";
        document.getElementById('txt-opt-staff-hard').textContent = "ნეიტრალური";
        document.getElementById('txt-opt-staff-no').textContent = "უხეშია";

        document.getElementById('txt-review-cancel-btn').textContent = "გაუქმება";
        document.getElementById('txt-review-submit-btn').textContent = "შეფასება";
      } else {
        document.getElementById('txt-review-modal-title').textContent = "Rate Accessibility";
        document.getElementById('txt-review-ramp-label').textContent = "Entrance & Ramp";
        document.getElementById('txt-opt-ramp-yes').textContent = "Accessible";
        document.getElementById('txt-opt-ramp-hard').textContent = "Steep/Hard";
        document.getElementById('txt-opt-ramp-no').textContent = "No Ramp";

        document.getElementById('txt-review-toilet-label').textContent = "Restroom (Toilet)";
        document.getElementById('txt-opt-toilet-yes').textContent = "Accessible";
        document.getElementById('txt-opt-toilet-hard').textContent = "Standard";
        document.getElementById('txt-opt-toilet-no').textContent = "No Restroom";

        document.getElementById('txt-review-space-label').textContent = "Interior Space";
        document.getElementById('txt-opt-space-yes').textContent = "Spacious";
        document.getElementById('txt-opt-space-hard').textContent = "Narrow/Hard";
        document.getElementById('txt-opt-space-no').textContent = "Inaccessible";

        document.getElementById('txt-review-staff-label').textContent = "Staff Assistance";
        document.getElementById('txt-opt-staff-yes').textContent = "Helpful";
        document.getElementById('txt-opt-staff-hard').textContent = "Neutral";
        document.getElementById('txt-opt-staff-no').textContent = "Indifferent";

        document.getElementById('txt-review-cancel-btn').textContent = "Cancel";
        document.getElementById('txt-review-submit-btn').textContent = "Submit";
      }

      // Reset radio buttons
      const form = document.getElementById('review-form');
      form.reset();

      // If user previously submitted, pre-select options
      const previouslySaved = localStorage.getItem(`my_review_${placeId}`);
      if (previouslySaved) {
        try {
          const prev = JSON.parse(previouslySaved);
          if (prev.ramp !== undefined) form.elements['review-ramp'].value = prev.ramp;
          if (prev.toilet !== undefined) form.elements['review-toilet'].value = prev.toilet;
          if (prev.space !== undefined) form.elements['review-space'].value = prev.space;
          if (prev.staff !== undefined) form.elements['review-staff'].value = prev.staff;
        } catch(e) {}
      }

      // Show modal
      document.getElementById('review-modal').classList.add('active');
    }

    function closeReviewModal(event = null) {
      if (event && event.preventDefault) event.preventDefault();
      document.getElementById('review-modal').classList.remove('active');
      currentlyReviewingPlaceId = null;
    }

    function submitReview(event) {
      event.preventDefault();
      if (!currentlyReviewingPlaceId) return;

      const placeId = currentlyReviewingPlaceId;
      const place = places.find(p => p.id === placeId);
      if (!place) return;

      const form = document.getElementById('review-form');
      
      // Get values
      const rampRadio = form.querySelector('input[name="review-ramp"]:checked');
      const toiletRadio = form.querySelector('input[name="review-toilet"]:checked');
      const spaceRadio = form.querySelector('input[name="review-space"]:checked');
      const staffRadio = form.querySelector('input[name="review-staff"]:checked');

      if (!rampRadio || !toiletRadio || !spaceRadio || !staffRadio) {
        alert(currentLanguage === 'ge' ? 'გთხოვთ შეავსოთ ყველა კითხვა!' : 'Please answer all questions!');
        return;
      }

      const rampVal = parseInt(rampRadio.value, 10);
      const toiletVal = parseInt(toiletRadio.value, 10);
      const spaceVal = parseInt(spaceRadio.value, 10);
      const staffVal = parseInt(staffRadio.value, 10);

      // Fetch current stats
      const stats = getPlaceAccessibilityDetails(place);

      // Check if user previously voted
      const previouslySaved = localStorage.getItem(`my_review_${placeId}`);
      if (previouslySaved) {
        // Adjust existing review numbers
        try {
          const prev = JSON.parse(previouslySaved);
          
          if (prev.ramp === 1) stats.ramp = Math.max(0, stats.ramp - 1);
          if (prev.ramp !== undefined) stats.rampTotal = Math.max(0, stats.rampTotal - 1);

          if (prev.toilet === 1) stats.toilet = Math.max(0, stats.toilet - 1);
          if (prev.toilet !== undefined) stats.toiletTotal = Math.max(0, stats.toiletTotal - 1);

          if (prev.space === 1) stats.space = Math.max(0, stats.space - 1);
          if (prev.space !== undefined) stats.spaceTotal = Math.max(0, stats.spaceTotal - 1);

          if (prev.staff === 1) stats.staff = Math.max(0, stats.staff - 1);
          if (prev.staff !== undefined) stats.staffTotal = Math.max(0, stats.staffTotal - 1);
        } catch(e) {}
      }

      // Add new review numbers
      if (rampVal === 1) stats.ramp += 1;
      stats.rampTotal += 1;

      if (toiletVal === 1) stats.toilet += 1;
      stats.toiletTotal += 1;

      if (spaceVal === 1) stats.space += 1;
      stats.spaceTotal += 1;

      if (staffVal === 1) stats.staff += 1;
      stats.staffTotal += 1;

      // Save user choices
      localStorage.setItem(`my_review_${placeId}`, JSON.stringify({
        ramp: rampVal,
        toilet: toiletVal,
        space: spaceVal,
        staff: staffVal
      }));

      // Save updated overall stats
      localStorage.setItem(`reviews_${placeId}`, JSON.stringify(stats));

      // Recalculate average rating
      const totalCriteria = 4;
      const scoresSum = (
        (stats.ramp / stats.rampTotal) +
        (stats.toilet / stats.toiletTotal) +
        (stats.space / stats.spaceTotal) +
        (stats.staff / stats.staffTotal)
      );
      const accessibilityScore = 1.0 + ((scoresSum / totalCriteria) * 4.0); // 1 to 5 scale
      place.rating = parseFloat(accessibilityScore.toFixed(1));
      localStorage.setItem(`rating_${placeId}`, place.rating);

      // Close modal
      closeReviewModal();

      // Update Leaflet popup content
      if (placeMarkers[placeId]) {
        const newPopupContent = createPopupContent(place);
        placeMarkers[placeId].setPopupContent(newPopupContent);
      }

      // Re-render list
      renderPlaces();

      // Show temporary thank you message
      alert(currentLanguage === 'ge' ? 'გმადლობთ შეფასებისთვის!' : 'Thank you for your rating!');
    }

    // Handle accessibility feedback (Like / Dislike reactions)
    function handleReaction(placeId, type) {
      const place = places.find(p => p.id === placeId);
      if (!place) return;

      // Initialize state properties if missing
      if (place.likes === undefined) place.likes = 0;
      if (place.dislikes === undefined) place.dislikes = 0;
      if (!place.userReaction) place.userReaction = null;

      const previousReaction = place.userReaction;

      if (type === 'like') {
        if (previousReaction === 'like') {
          // Undo like
          place.likes = Math.max(0, place.likes - 1);
          place.userReaction = null;
        } else {
          // Apply like
          place.likes += 1;
          if (previousReaction === 'dislike') {
            place.dislikes = Math.max(0, place.dislikes - 1);
          }
          place.userReaction = 'like';
        }
      } else if (type === 'dislike') {
        if (previousReaction === 'dislike') {
          // Undo dislike
          place.dislikes = Math.max(0, place.dislikes - 1);
          place.userReaction = null;
        } else {
          // Apply dislike
          place.dislikes += 1;
          if (previousReaction === 'like') {
            place.likes = Math.max(0, place.likes - 1);
          }
          place.userReaction = 'dislike';
        }
      }

      // Recalculate accessibility score based on likes ratio and random base rating
      const totalReactions = place.likes + place.dislikes;
      if (totalReactions > 0) {
        const likeRatio = place.likes / totalReactions;
        // Map ratio to 1-5 scale (from 2.5 to 5.0 stars)
        place.rating = 2.0 + (likeRatio * 3.0);
      }

      // Save reaction locally in localStorage to persist user choice
      localStorage.setItem(`reaction_${placeId}`, place.userReaction || '');
      localStorage.setItem(`likes_${placeId}`, place.likes);
      localStorage.setItem(`dislikes_${placeId}`, place.dislikes);
      localStorage.setItem(`rating_${placeId}`, place.rating);

      // Re-render place cards to update UI
      renderPlaces();
    }

    // Copy place sharing link to clipboard
    function sharePlace(placeId) {
      const url = `${window.location.origin}${window.location.pathname}?place=${placeId}`;
      navigator.clipboard.writeText(url).then(() => {
        alert(currentLanguage === 'ge' ? 'ლინკი წარმატებით დაკოპირდა!' : 'Link copied successfully!');
      }).catch(err => {
        console.error('Could not copy link:', err);
      });
    }



    let currentWizardStep = 1;
    let addressItemCount = 0;

    function getCategoryDropdownHtml() {
      let optionsHtml = '';
      rawCategories.forEach(c => {
        // Emojis are removed per user request: "ემოჯები არ უნდა კატეგორიებს ობიექტის დამატებაში"
        const name = currentLanguage === 'ge' ? c.nameGE : c.nameEN;
        optionsHtml += `<option value="${c.id}">${name}</option>`;
      });

      // Add "Other" (სხვა) category at the end per user request
      const otherName = currentLanguage === 'ge' ? 'სხვა' : 'Other';
      optionsHtml += `<option value="other">${otherName}</option>`;

      return `
        <select class="form-control branch-category" required style="height: 42px;">
          ${optionsHtml}
        </select>
      `;
    }

    function toggleTermsAccept(checkbox) {
      const nextBtn = document.getElementById('btn-wizard-next-1');
      if (nextBtn) {
        nextBtn.disabled = !checkbox.checked;
        nextBtn.style.opacity = checkbox.checked ? '1' : '0.5';
      }
    }

    function goToWizardStep(step) {
      currentWizardStep = step;
      
      document.querySelectorAll('.wizard-slide').forEach(slide => {
        slide.classList.remove('active');
      });
      const targetSlide = document.getElementById(`wizard-slide-${step}`);
      if (targetSlide) targetSlide.classList.add('active');

      const progressLine = document.getElementById('wizard-progress-line');
      if (progressLine) {
        const percent = ((step - 1) / 2) * 100;
        progressLine.style.width = percent + '%';
      }

      for (let i = 1; i <= 3; i++) {
        const node = document.getElementById(`step-node-${i}`);
        if (node) {
          node.className = 'wizard-step-node';
          if (i < step) {
            node.classList.add('completed');
            node.innerHTML = '✓';
          } else if (i === step) {
            node.classList.add('active');
            node.innerHTML = i;
          } else {
            node.innerHTML = i;
          }
        }
      }
    }

    function addNewAddressItem() {
      addressItemCount++;
      const container = document.getElementById('wizard-addresses-container');
      if (!container) return;

      const itemCard = document.createElement('div');
      itemCard.className = 'address-item-card';
      itemCard.id = `address-item-${addressItemCount}`;
      
      itemCard.innerHTML = `
        <div class="address-item-header">
          <span class="address-item-title">📍 ფილიალი #${container.children.length + 1}</span>
          <button type="button" class="btn-delete-address" onclick="removeAddressItem(this)">წაშლა</button>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 700; margin-bottom: 4px;">დასახელება (ქართულად) *</label>
            <input type="text" class="form-control branch-title-ge" required placeholder="მაგ. საბურთალოს ფილიალი">
          </div>
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 700; margin-bottom: 4px;">დასახელება (ინგლისურად) *</label>
            <input type="text" class="form-control branch-title-en" required placeholder="e.g. Saburtalo Branch">
          </div>
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 700; margin-bottom: 4px;">მისამართი (ქართულად) *</label>
            <input type="text" class="form-control branch-address-ge" required placeholder="მაგ. პეკინის გამზირი 15">
          </div>
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 700; margin-bottom: 4px;">მისამართი (ინგლისურად) *</label>
            <input type="text" class="form-control branch-address-en" required placeholder="e.g. 15 Pekini Ave">
          </div>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 700; margin-bottom: 4px;">კატეგორია *</label>
            ${getCategoryDropdownHtml()}
          </div>
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 700; margin-bottom: 4px;">ლოკაცია (კოორდინატები) *</label>
            <div style="display: flex; gap: 8px;">
              <input type="text" class="form-control branch-coords" required placeholder="41.712110, 44.781220" style="flex: 1;">
              <button type="button" class="btn-action btn-action-secondary" onclick="getFormCoordsForBranch(this)" style="flex: none; padding: 0 10px; font-size: 0.74rem; font-family: var(--font-firago); height: 42px;">
                GPS
              </button>
            </div>
          </div>
        </div>
        <div class="form-group">
          <label style="font-size: 0.75rem; font-weight: 700; display: block; margin-bottom: 6px;">ადაპტაციის ტიპები</label>
          <div class="checkbox-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <label class="checkbox-label" style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; cursor: pointer; user-select: none;">
              <input type="checkbox" class="branch-feat-ramp" checked style="width: 16px; height: 16px; cursor: pointer;"> ♿ პანდუსი
            </label>
            <label class="checkbox-label" style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; cursor: pointer; user-select: none;">
              <input type="checkbox" class="branch-feat-toilet" style="width: 16px; height: 16px; cursor: pointer;"> 🚻 საპირფარეშო
            </label>
            <label class="checkbox-label" style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; cursor: pointer; user-select: none;">
              <input type="checkbox" class="branch-feat-parking" style="width: 16px; height: 16px; cursor: pointer;"> 🚗 პარკინგი
            </label>
            <label class="checkbox-label" style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; cursor: pointer; user-select: none;">
              <input type="checkbox" class="branch-feat-braille" style="width: 16px; height: 16px; cursor: pointer;"> 🔠 ბრაილი/ბილიკი
            </label>
          </div>
        </div>
      `;
      container.appendChild(itemCard);
      updateAddressHeaders();
    }

    function removeAddressItem(btn) {
      const container = document.getElementById('wizard-addresses-container');
      if (!container) return;
      if (container.children.length <= 1) {
        alert(currentLanguage === 'ge' ? 'მინიმუმ ერთი მისამართი აუცილებელია!' : 'At least one address is required!');
        return;
      }
      btn.closest('.address-item-card').remove();
      updateAddressHeaders();
    }

    function updateAddressHeaders() {
      const container = document.getElementById('wizard-addresses-container');
      if (!container) return;
      Array.from(container.children).forEach((card, index) => {
        const titleEl = card.querySelector('.address-item-title');
        if (titleEl) {
          titleEl.textContent = currentLanguage === 'ge' ? `📍 ფილიალი #${index + 1}` : `📍 Branch #${index + 1}`;
        }
      });
    }

    function getFormCoordsForBranch(btn) {
      const parent = btn.closest('.form-group');
      const input = parent ? parent.querySelector('.branch-coords') : null;
      if (!input) return;

      const originalText = btn.textContent;
      btn.textContent = currentLanguage === 'ge' ? '...' : '...';
      btn.disabled = true;

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          position => {
            const lat = position.coords.latitude.toFixed(6);
            const lng = position.coords.longitude.toFixed(6);
            input.value = `${lat}, ${lng}`;
            btn.textContent = originalText;
            btn.disabled = false;
          },
          error => {
            console.error("Branch geolocation error:", error);
            alert(currentLanguage === 'ge' 
              ? "კოორდინატების დადგენა ვერ მოხერხდა. გთხოვთ შეიყვანოთ ხელით." 
              : "Could not retrieve GPS coordinates. Please type them manually.");
            btn.textContent = originalText;
            btn.disabled = false;
          }
        );
      } else {
        alert(currentLanguage === 'ge' ? "ბრაუზერს არ აქვს გეოლოკაციის მხარდაჭერა." : "Geolocation not supported by browser.");
        btn.textContent = originalText;
        btn.disabled = false;
      }
    }

    function openAddPlaceModal() {
      const modal = document.getElementById('add-place-modal');
      if (modal) {
        modal.classList.add('active');
        
        const termsCheckbox = document.getElementById('terms-accept-checkbox');
        if (termsCheckbox) termsCheckbox.checked = false;
        toggleTermsAccept({ checked: false });
        
        const orgNameInput = document.getElementById('wizard-org-name');
        if (orgNameInput) orgNameInput.value = '';
        const contactNameInput = document.getElementById('wizard-contact-name');
        if (contactNameInput) contactNameInput.value = '';
        const contactPhoneInput = document.getElementById('wizard-contact-phone');
        if (contactPhoneInput) contactPhoneInput.value = '';
        const contactEmailInput = document.getElementById('wizard-contact-email');
        if (contactEmailInput) contactEmailInput.value = '';
        
        const container = document.getElementById('wizard-addresses-container');
        if (container) {
          container.innerHTML = '';
          addressItemCount = 0;
          addNewAddressItem();
        }

        goToWizardStep(1);
      }
    }

    function closeAddPlaceModal(e) {
      if (e) e.preventDefault();
      const modal = document.getElementById('add-place-modal');
      if (modal) {
        modal.classList.remove('active');
      }
    }

    function submitWizardForm(e) {
      e.preventDefault();

      const orgName = document.getElementById('wizard-org-name').value.trim();
      const contactName = document.getElementById('wizard-contact-name').value.trim();
      const contactPhone = document.getElementById('wizard-contact-phone').value.trim();
      const contactEmail = document.getElementById('wizard-contact-email').value.trim();

      const container = document.getElementById('wizard-addresses-container');
      const addressCards = container ? container.querySelectorAll('.address-item-card') : [];

      if (!orgName || !contactName || !contactPhone || !contactEmail) {
        alert(currentLanguage === 'ge' ? 'გთხოვთ შეავსოთ ორგანიზაციის ყველა საკონტაქტო ველი.' : 'Please fill in all contact fields.');
        return;
      }

      if (addressCards.length === 0) {
        alert(currentLanguage === 'ge' ? 'გთხოვთ დაამატოთ მინიმუმ ერთი მისამართი.' : 'Please add at least one address.');
        return;
      }

      const addresses = [];
      for (let i = 0; i < addressCards.length; i++) {
        const card = addressCards[i];
        const titleGe = card.querySelector('.branch-title-ge').value.trim();
        const titleEn = card.querySelector('.branch-title-en').value.trim();
        const addressGe = card.querySelector('.branch-address-ge').value.trim();
        const addressEn = card.querySelector('.branch-address-en').value.trim();
        const category = card.querySelector('.branch-category').value;
        const coordsVal = card.querySelector('.branch-coords').value.trim();
        
        const features = [];
        if (card.querySelector('.branch-feat-ramp').checked) features.push('ramp');
        if (card.querySelector('.branch-feat-toilet').checked) features.push('toilet');
        if (card.querySelector('.branch-feat-parking').checked) features.push('parking');
        if (card.querySelector('.branch-feat-braille').checked) features.push('braille');

        if (!titleGe || !titleEn || !addressGe || !addressEn || !coordsVal) {
          alert(currentLanguage === 'ge' ? `გთხოვთ შეავსოთ ფილიალი #${i+1}-ის ყველა ველი.` : `Please fill in all fields for branch #${i+1}.`);
          return;
        }

        const parts = coordsVal.split(',');
        if (parts.length !== 2) {
          alert(currentLanguage === 'ge' 
            ? `ფილიალი #${i+1}-ის კოორდინატების ფორმატი არასწორია. გამოიყენეთ: lat, lng` 
            : `Invalid coordinates format for branch #${i+1}. Use: lat, lng`);
          return;
        }

        const lat = parseFloat(parts[0].trim());
        const lng = parseFloat(parts[1].trim());
        if (isNaN(lat) || isNaN(lng)) {
          alert(currentLanguage === 'ge' 
            ? `ფილიალი #${i+1}-ის კოორდინატები უნდა შედგებოდეს ციფრებისგან.` 
            : `Coordinates for branch #${i+1} must be valid numbers.`);
          return;
        }

        addresses.push({
          titleGE: titleGe,
          titleEN: titleEn,
          addressGE: addressGe,
          addressEN: addressEn,
          category: category,
          lat: lat,
          lng: lng,
          features: features,
          photo: null
        });
      }

      const submitBtn = document.getElementById('btn-wizard-submit');
      const originalText = submitBtn.textContent;
      submitBtn.textContent = currentLanguage === 'ge' ? 'იგზავნება...' : 'Submitting...';
      submitBtn.disabled = true;

      fetch('submit_place_request.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          org_name: orgName,
          contact_name: contactName,
          contact_phone: contactPhone,
          contact_email: contactEmail,
          addresses: addresses
        })
      })
      .then(res => res.json())
      .then(data => {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;

        if (data.success) {
          document.getElementById('invoice-branches-count').textContent = addresses.length + (currentLanguage === 'ge' ? ' ფილიალი' : ' branches');
          document.getElementById('invoice-total-amount').textContent = data.amount + ' GEL';
          document.getElementById('invoice-ref-code').textContent = data.invoice_code;

          const today = new Date();
          const tomorrow = new Date(today);
          tomorrow.setDate(tomorrow.getDate() + 1);
          const nextYear = new Date(tomorrow);
          nextYear.setFullYear(nextYear.getFullYear() + 1);

          const formatDate = (d) => {
            const day = String(d.getDate()).padStart(2, '0');
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const year = d.getFullYear();
            return `${day}.${month}.${year}`;
          };

          const rangeText = `${formatDate(tomorrow)} - ${formatDate(nextYear)}`;
          const periodEl = document.getElementById('invoice-period-range');
          if (periodEl) periodEl.textContent = rangeText;

          const printBtn = document.getElementById('btn-download-invoice');
          if (printBtn) {
            printBtn.setAttribute('href', `print_invoice.php?code=${data.invoice_code}`);
          }

          goToWizardStep(3);
        } else {
          alert(data.error || (currentLanguage === 'ge' ? 'შეცდომა განაცხადის გაგზავნისას' : 'Error submitting request'));
        }
      })
      .catch(err => {
        console.error("UGC submit error:", err);
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
        alert(currentLanguage === 'ge' ? 'ქსელის შეცდომა განაცხადის გაგზავნისას' : 'Network error submitting request');
      });
    }

    // Expose wizard helpers globally
    window.openAddPlaceModal = openAddPlaceModal;
    window.closeAddPlaceModal = closeAddPlaceModal;
    window.toggleTermsAccept = toggleTermsAccept;
    window.goToWizardStep = goToWizardStep;
    window.addNewAddressItem = addNewAddressItem;
    window.removeAddressItem = removeAddressItem;
    window.getFormCoordsForBranch = getFormCoordsForBranch;
    window.submitWizardForm = submitWizardForm;

    // Toggle Mobile Views (List vs Map)
    function toggleMobileView(forceShowMap = null) {
      const sidebar = document.getElementById('sidebar');
      const toggleBtn = document.getElementById('mobile-toggle');
      const navToggleBtn = document.getElementById('mobile-nav-toggle');
      
      if (forceShowMap !== null) {
        isMobileListView = !forceShowMap;
      } else {
        isMobileListView = !isMobileListView;
      }

      if (isMobileListView) {
        sidebar.classList.remove('hidden');
        if (toggleBtn) {
          toggleBtn.innerHTML = `
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
            <span id="txt-mobile-toggle">${t[currentLanguage].viewMap}</span>
          `;
        }
        if (navToggleBtn) {
          navToggleBtn.innerHTML = `
            <div class="mobile-nav-icon">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
            </div>
            <span class="mobile-nav-label">${currentLanguage === 'ge' ? 'რუკა' : 'Map'}</span>
          `;
        }
      } else {
        sidebar.classList.add('hidden');
        if (toggleBtn) {
          toggleBtn.innerHTML = `
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 9h22M1 4h22M1 14h22M1 19h22"/></svg>
            <span id="txt-mobile-toggle">${t[currentLanguage].viewList}</span>
          `;
        }
        if (navToggleBtn) {
          navToggleBtn.innerHTML = `
            <div class="mobile-nav-icon">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M1 9h22M1 4h22M1 14h22M1 19h22"/></svg>
            </div>
            <span class="mobile-nav-label">${currentLanguage === 'ge' ? 'სია' : 'List'}</span>
          `;
        }
        // Recalculate map size since it was hidden
        setTimeout(() => {
          if (map && map.resize) map.resize();
        }, 100);
      }
    }

    function adjustLayoutForScreenSize() {
      const searchSection = document.querySelector('.search-filter-section');
      const sidebar = document.getElementById('sidebar');
      const appContainer = document.querySelector('.app-container');
      const mainContentArea = document.querySelector('.main-content-area');
      
      if (!searchSection || !sidebar || !appContainer) return;
      
      if (window.innerWidth <= 768) {
        // Mobile: Move search-filter-section directly under app-container, above main-content-area
        if (searchSection.parentNode !== appContainer) {
          if (mainContentArea && mainContentArea.parentNode === appContainer) {
            appContainer.insertBefore(searchSection, mainContentArea);
          } else {
            appContainer.appendChild(searchSection);
          }
        }
      } else {
        // Desktop: Move search-filter-section inside sidebar, above places-list
        if (searchSection.parentNode !== sidebar) {
          if (sidebar.firstChild) {
            sidebar.insertBefore(searchSection, sidebar.firstChild);
          } else {
            sidebar.appendChild(searchSection);
          }
        }
      }

      // Classic Mapbox layout fix: resize map after DOM layout shifts
      setTimeout(() => {
        if (typeof map !== 'undefined' && map && map.resize) {
          map.resize();
        }
      }, 250);
    }

    // App Initialization
    window.onload = async () => {
      // Apply theme preference from localStorage before map init
      const savedTheme = localStorage.getItem('theme');
      const isDark = savedTheme === 'dark';
      if (isDark) {
        document.body.classList.add('dark-theme');
      } else {
        document.body.classList.remove('dark-theme');
      }

      initMap();
      updateLogo(isDark);
      
      try {
        // Fetch Categories config
        const catRes = await fetch('categories.json?t=' + Date.now());
        rawCategories = await catRes.json();
        
        // Build categoryConfig dynamically
        rawCategories.forEach(c => {
          categoryConfig[c.id] = { color: c.color, emoji: c.emoji };
          
          // Map dynamic translations for categories
          t.ge['cat' + c.id.charAt(0).toUpperCase() + c.id.slice(1)] = c.nameGE;
          t.en['cat' + c.id.charAt(0).toUpperCase() + c.id.slice(1)] = c.nameEN;
        });

        // Fetch Site Config copywriting
        const configRes = await fetch('site_config.json?t=' + Date.now());
        const siteConfig = await configRes.json();
        
        // Merge dynamic site config into translation bundles
        Object.assign(t.ge, siteConfig.ge);
        Object.assign(t.en, siteConfig.en);
      } catch (err) {
        console.error("Error loading configuration files:", err);
      }

      try {
        let cacheBuster = Date.now();
        try {
          const headRes = await fetch('osm_places.json', { method: 'HEAD' });
          const lastMod = headRes.headers.get('Last-Modified');
          if (lastMod) cacheBuster = lastMod;
        } catch (e) {
          console.warn("HEAD request failed, fallback to timestamp:", e);
        }
        
        const response = await fetch('osm_places.json?t=' + encodeURIComponent(cacheBuster));
        places = await response.json();
        
        // Restore user submitted places from localStorage
        const savedPlaces = JSON.parse(localStorage.getItem('user_submitted_places') || '[]');
        places.push(...savedPlaces);
        
        // Seed rating and reaction metrics with realistic randomized data
        places.forEach(place => {
          if (place.userSubmitted) return; // Skip seeding for user submitted places
          
          // Seed realistic verification photos for ~15% of places (when place.id % 7 === 0) or metro stations
          if (!place.photo) {
            if (place.category === 'metro') {
              place.photo = 'https://images.unsplash.com/photo-1542718610-a1d656d1884c?q=80&w=600&auto=format&fit=crop';
            } else if (place.id % 7 === 0) {
              if (place.category === 'cafe') {
                place.photo = 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=600&auto=format&fit=crop';
              } else if (place.category === 'park') {
                place.photo = 'https://images.unsplash.com/photo-1519331379826-f10be5486c6f?q=80&w=600&auto=format&fit=crop';
              } else if (place.category === 'hotel') {
                place.photo = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=600&auto=format&fit=crop';
              } else {
                place.photo = 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?q=80&w=600&auto=format&fit=crop';
              }
            }
          }
          
          // Check if local override exists in localStorage
          const localReaction = localStorage.getItem(`reaction_${place.id}`);
          const localLikes = localStorage.getItem(`likes_${place.id}`);
          const localDislikes = localStorage.getItem(`dislikes_${place.id}`);
          const localRating = localStorage.getItem(`rating_${place.id}`);

          if (localReaction !== null) {
            place.userReaction = localReaction || null;
            place.likes = parseInt(localLikes, 10) || 0;
            place.dislikes = parseInt(localDislikes, 10) || 0;
            place.rating = parseFloat(localRating) || 4.2;
          } else {
            // Seed a consistent seed based on place ID (so refresh doesn't change them randomly)
            const seed = (place.id * 73) % 131; // pseudo-random seed between 0 and 130
            // Likes range: 20 to 150
            const likesCount = 20 + seed; 
            // Dislikes: 0 to 12
            const dislikesCount = (place.id * 17) % 13;
            
            place.likes = likesCount;
            place.dislikes = dislikesCount;
            place.userReaction = null;
            
            // Recalculate realistic rating
            const total = likesCount + dislikesCount;
            const ratio = likesCount / total;
            place.rating = 2.0 + (ratio * 3.0); // Rating scale 1-5 (mostly 4+ since likes are higher)
          }
        });

        // Apply cached addresses from localStorage
        try {
          const addressCache = JSON.parse(localStorage.getItem('address_cache') || '{}');
          places.forEach(place => {
            if (addressCache[place.id]) {
              if (addressCache[place.id].addressGE) place.addressGE = addressCache[place.id].addressGE;
              if (addressCache[place.id].addressEN) place.addressEN = addressCache[place.id].addressEN;
            }
          });
        } catch (e) {
          console.error('Error loading address cache:', e);
        }

        // Transliterate Georgian titles and addresses to English if titleEN/addressEN contains Georgian characters
        places.forEach(place => {
          if (place.addressGE && (!place.addressEN || place.addressEN === place.addressGE || /[ა-ჰ]/.test(place.addressEN))) {
            place.addressEN = transliterateGeorgianToEnglish(place.addressGE);
          }
          if (place.titleGE && (!place.titleEN || place.titleEN === place.titleGE || /[ა-ჰ]/.test(place.titleEN))) {
            place.titleEN = transliterateGeorgianToEnglish(place.titleGE);
          }
        });
      } catch (err) {
        console.error("Error loading places database:", err);
      }
      adjustLayoutForScreenSize();
      // Determine initial language based on URL path or query param
      let initialLang = 'ge';
      if (window.location.pathname.endsWith('/en') || window.location.pathname.endsWith('/en/') || window.location.search.includes('lang=en')) {
        initialLang = 'en';
      }
      switchLanguage(initialLang);

      // Check URL query parameters for targeted place ID
      const urlParams = new URLSearchParams(window.location.search);
      const placeIdParam = urlParams.get('place');
      if (placeIdParam) {
        const placeId = parseInt(placeIdParam, 10);
        const place = places.find(p => p.id === placeId);
        if (place) {
          setTimeout(() => {
            focusPlace(place.id, place.lat, place.lng, true);
          }, 800);
        }
      }
    };



    // AI Chatbot JS logic
    let aiChatOpen = false;
    let aiChatInitialized = false;
    let aiConversationHistory = [];

    function toggleAiChat() {
      const panel = document.getElementById('ai-chat-panel');
      aiChatOpen = !aiChatOpen;
      if (aiChatOpen) {
        panel.classList.add('active');
        if (!aiChatInitialized) {
          initAiChat();
        }
      } else {
        panel.classList.remove('active');
        if (aiRecommendedPlaceIds) {
          aiRecommendedPlaceIds = null;
          renderPlaces();
        }
      }
    }

    function initAiChat() {
      aiChatInitialized = true;
      const body = document.getElementById('ai-chat-body');
      body.innerHTML = '';
      
      const welcomeText = currentLanguage === 'ge' 
        ? 'გამარჯობა! მე ვარ თქვენი ინკლუზიური მეგზური. მითხარით, სად გსურთ წასვლა და რა სპეციალური საჭიროებები გაქვთ?'
        : 'Hello! I am your inclusive guide. Tell me where you want to go and what special needs you have?';
        
      appendAiMessage('assistant', welcomeText);
      
      document.getElementById('txt-ai-chat-title').textContent = currentLanguage === 'ge' ? 'ინკლუზიური მეგზური' : 'Inclusive Guide';
      document.getElementById('txt-ai-chat-subtitle').textContent = currentLanguage === 'ge' ? 'ხელოვნური ინტელექტი' : 'AI Assistant';
      document.getElementById('ai-chat-input').placeholder = currentLanguage === 'ge' ? 'ჰკითხეთ ასისტენტს...' : 'Ask the assistant...';
    }

    function appendAiMessage(role, text, recommendedPlaces = []) {
      const body = document.getElementById('ai-chat-body');
      
      const msgDiv = document.createElement('div');
      msgDiv.className = `ai-msg ai-msg-${role}`;
      msgDiv.textContent = text;
      body.appendChild(msgDiv);
      
      if (recommendedPlaces && recommendedPlaces.length > 0) {
        recommendedPlaces.forEach(place => {
          const card = document.createElement('div');
          card.className = 'ai-suggested-place';
          
          let emoji = '📍';
          if (place.category === 'cafe') emoji = '☕';
          else if (place.category === 'pharmacy') emoji = '💊';
          else if (place.category === 'bank') emoji = '🏦';
          else if (place.category === 'hotel') emoji = '🏨';
          else if (place.category === 'park') emoji = '🌳';
          
          const title = currentLanguage === 'ge' ? place.titleGE : place.titleEN;
          const address = currentLanguage === 'ge' ? place.addressGE : place.addressEN;
          
          card.innerHTML = `
            <div class="ai-suggested-thumb">${emoji}</div>
            <div class="ai-suggested-info">
              <div class="ai-suggested-name">${title}</div>
              <div class="ai-suggested-desc">${address}</div>
            </div>
          `;
          
          card.onclick = () => {
            const isVisible = currentFilteredPlaces.some(p => p.id === place.id);
            if (!isVisible) {
              activeCategory = 'all';
              searchQuery = '';
              activeFeatures = [];
              const searchInput = document.getElementById('search-input');
              if (searchInput) searchInput.value = '';
              document.querySelectorAll('.feature-filter-btn').forEach(btn => btn.classList.remove('active'));
              populateCategories();
              renderPlaces();
            }
            setTimeout(() => {
              focusPlace(place.id, place.lat, place.lng, true);
              if (window.innerWidth <= 768) {
                toggleAiChat();
              }
            }, isVisible ? 0 : 300);
          };
          body.appendChild(card);
        });
      }
      
      body.scrollTop = body.scrollHeight;
    }

    async function sendAiMessage(event) {
      if (event) event.preventDefault();
      
      const input = document.getElementById('ai-chat-input');
      const text = input.value.trim();
      if (!text) return;
      
      input.value = '';
      appendAiMessage('user', text);
      
      const body = document.getElementById('ai-chat-body');
      const loadingDiv = document.createElement('div');
      loadingDiv.className = 'ai-chat-loading';
      loadingDiv.id = 'ai-loading-indicator';
      loadingDiv.innerHTML = '<span></span><span></span><span></span>';
      body.appendChild(loadingDiv);
      body.scrollTop = body.scrollHeight;
      
      const lightweightPlaces = places.slice(0, 120).map(p => ({
        id: p.id,
        titleGE: p.titleGE,
        titleEN: p.titleEN,
        category: p.category,
        features: p.features,
        lat: p.lat,
        lng: p.lng,
        addressGE: p.addressGE,
        addressEN: p.addressEN
      }));
      
      const systemInstruction = `
You are an expert AI accessibility assistant called "ინკლუზიური მეგზური" (Inclusive Guide) for "Inclusive Hub" (ინკლუზიური ჰაბი) and its "Inclusive Hub Maps".
Your goal is to:
1. Help users find accessible places in Georgia using the maps database below.
2. Answer any questions about the organization "Inclusion Hub" (ინკლუზიური ჰაბი), its mission, courses, research, structure, and contact information.

You must respond in a warm, helpful, and inclusive tone. Keep responses relatively concise.

Here is the current language of the conversation: ${currentLanguage === 'ge' ? 'Georgian (ქართული)' : 'English'}. Respond in this language.

--- INCLUSION HUB (ORGANIZATION INFO) ---
- Name: Inclusion Hub (ინკლუზიური ჰაბი).
- Legal Form: Non-commercial (non-profit) legal entity (ააიპ - არასამეწარმეო არაკომერციული იურიდიული პირი).
- Director: Giorgi Tavadze (გიორგი თავაძე).
- Address: 9a Shalva Nutsubidze St, Apt 11, Tbilisi (ქ.თბილისი, შალვა ნუცუბიძის ქუჩა 9ა, ბინა 11).
- Email: info@inclusivehub.ge.
- Mission: Raising public awareness about PwD (people with disabilities), breaking stereotypes and stigma, and promoting full social integration.
- Services & Features:
  1. Accessible Maps (ინკლუზიური რუკა): Interactive map of accessible locations. Allows PwD users to submit companion/guide requests, and volunteers to accept them.
  2. Academy (აკადემია & ტესტები): Training for law students, lawyers, and public officials. Courses:
     - "შშმ პირთა უფლებები და საერთაშორისო სტანდარტები" (PwD Rights & International Standards - CRPD)
     - "სტრატეგიული სამართალწარმოება და ადვოკატირება" (Strategic Litigation & Advocacy)
     - "უნივერსალური დიზაინი და ციფრული მისაწვდომობა" (Universal Design & Digital Accessibility - WCAG standards)
  3. Research Center (კვლევითი ცენტრი): Publishes accessibility and employment research, including:
     - "უმაღლესი საგანმანათლებლო დაწესებულებების ფიზიკური და საინფორმაციო მისაწვდომობის შეფასება საქართველოში"
     - "შშმ პირთა დასაქმების სამართლებრივი ჩარჩო: საერთაშორისო სტანდარტები და ქართული რეალობა"
     - "მეთოდოლოგიური გზამკვლევი ადვოკატებისთვის: სტრატეგიული სამართალწარმოება შშმ პირთა უფლებებზე"
  4. Accessibility Panel (მისაწვდომობის მართვის პანელი): Built-in site options for contrast, font size, dyslexia font, highlight links, and screen reader.

--- MAPS DATABASE ---
Available categories: ${rawCategories.map(c => c.id).join(', ')}.
Available features for accessibility:
- 'ramp' (♿ პანდუსი / Wheelchair Ramp)
- 'toilet' (🚻 საპირფარეშო / Accessible Restroom)
- 'parking' (🚗 პარკინგი / Accessible Parking)
- 'braille' (🔠 ბრაილის შრიფტი ან ტაქტილური ბილიკი / Tactile Paving or Braille)

Here is the database of places (JSON format):
${JSON.stringify(lightweightPlaces)}

You must analyze the user's request.
Your response MUST be a valid JSON object with this EXACT structure (do not include any other text outside the JSON):
{
  "message": "Friendly response to the user in the selected language. If they ask about the organization, answer their question directly. If they ask for place recommendations but do not specify accessibility needs, ask a clarifying question about accessibility (Scenario B). Otherwise, describe the places found (Scenario A).",
  "filters": {
    "category": "category_slug_or_null",
    "features": ["list", "of", "needed", "features", "or", "empty"],
    "search_text": "any_search_query_or_null"
  },
  "recommended_place_ids": [1, 2, 3] (list of matching place IDs from the database, max 3)
}
`;

      aiConversationHistory.push({
        role: "user",
        parts: [{ text: text }]
      });
      
      try {
        const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=CONFIGURE_SERVER_SIDE_API_KEY", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemInstruction }]
            },
            contents: aiConversationHistory,
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: {
                type: "OBJECT",
                properties: {
                  message: { type: "STRING" },
                  filters: {
                    type: "OBJECT",
                    properties: {
                      category: { type: "STRING" },
                      features: {
                        type: "ARRAY",
                        items: { type: "STRING" }
                      },
                      search_text: { type: "STRING" }
                    },
                    required: ["category", "features", "search_text"]
                  },
                  recommended_place_ids: {
                    type: "ARRAY",
                    items: { type: "INTEGER" }
                  }
                },
                required: ["message", "filters", "recommended_place_ids"]
              }
            }
          })
        });
        
        const data = await res.json();
        const responseText = data.candidates[0].content.parts[0].text;
        
        const indicator = document.getElementById('ai-loading-indicator');
        if (indicator) indicator.remove();
        
        try {
          const parsed = extractJson(responseText);
          
          if (parsed.filters) {
            applyAiFilters(parsed.filters, parsed.recommended_place_ids);
          }
          
          let recommendedPlaces = [];
          if (parsed.recommended_place_ids && parsed.recommended_place_ids.length > 0) {
            recommendedPlaces = places.filter(p => parsed.recommended_place_ids.includes(p.id));
          }
          
          appendAiMessage('assistant', parsed.message, recommendedPlaces);
          
          aiConversationHistory.push({
            role: "model",
            parts: [{ text: JSON.stringify(parsed) }]
          });
          
        } catch (jsonErr) {
          console.error("JSON parsing error:", jsonErr, responseText);
          appendAiMessage('assistant', responseText);
          aiConversationHistory.push({
            role: "model",
            parts: [{ text: responseText }]
          });
        }
        
      } catch (err) {
        console.error("Gemini API call failed:", err);
        const indicator = document.getElementById('ai-loading-indicator');
        if (indicator) indicator.remove();
        
        appendAiMessage('assistant', currentLanguage === 'ge' 
          ? 'უკაცრავად, კავშირის შეცდომაა. გთხოვთ სცადოთ მოგვიანებით.'
          : 'Sorry, there was a connection error. Please try again later.');
      }
    }

    function extractJson(text) {
      const firstBrace = text.indexOf('{');
      const lastBrace = text.lastIndexOf('}');
      if (firstBrace === -1 || lastBrace === -1 || lastBrace < firstBrace) {
        throw new Error("No JSON found in response");
      }
      return JSON.parse(text.substring(firstBrace, lastBrace + 1));
    }

    function applyAiFilters(filters, recommendedIds = []) {
      if (recommendedIds && recommendedIds.length > 0) {
        aiRecommendedPlaceIds = [...recommendedIds];
      } else {
        aiRecommendedPlaceIds = null;
      }
      let cat = filters.category;
      if (!cat || cat === 'null' || cat === 'all' || cat === '') {
        activeCategory = 'all';
      } else {
        activeCategory = cat;
      }
      populateCategories();
      
      let search = filters.search_text;
      if (!search || search === 'null' || search === 'all' || search === '') {
        searchQuery = '';
      } else {
        searchQuery = search.toLowerCase();
      }
      
      const searchInput = document.getElementById('search-input');
      if (searchInput) {
        searchInput.value = searchQuery;
      }
      
      const features = filters.features || [];
      activeFeatures = features.filter(f => f && f !== 'null' && f !== '');
      
      document.querySelectorAll('.feature-filter-btn').forEach(btn => {
        const feat = btn.getAttribute('data-feature');
        if (activeFeatures.includes(feat)) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
      
      renderPlaces();
    }

    window.addEventListener('resize', adjustLayoutForScreenSize);

    window.addEventListener('popstate', () => {
      const path = window.location.pathname;
      const lang = (path.endsWith('/en') || path.endsWith('/en/')) ? 'en' : 'ge';
      if (lang !== currentLanguage) {
        switchLanguage(lang);
      }
    });

    // Accordion Toggle for Site Description Box
    let isDescriptionExpanded = false;
    function toggleDescriptionAccordion() {
      const content = document.getElementById('site-description-content');
      const arrow = document.getElementById('accordion-arrow');
      if (!content || !arrow) return;
      
      isDescriptionExpanded = !isDescriptionExpanded;
      if (isDescriptionExpanded) {
        content.style.maxHeight = content.scrollHeight + 'px';
        arrow.style.transform = 'rotate(180deg)';
      } else {
        content.style.maxHeight = '0px';
        arrow.style.transform = 'rotate(0deg)';
      }
    }