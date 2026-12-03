    let placeCatalogLoading = true;
    let placeCatalogFailed = false;

    // App Initialization
    async function initializeMapApp() {
      // Apply theme preference from localStorage before map init
      const savedTheme = localStorage.getItem('theme');
      const isDark = savedTheme === 'dark';
      if (isDark) {
        document.body.classList.add('dark-theme');
      } else {
        document.body.classList.remove('dark-theme');
      }

      updateLogo(isDark);
      document.getElementById('places-list').innerHTML = imvLoadingSkeleton('places',
        document.documentElement.lang === 'en' ? 'Loading places…' : 'ობიექტები იტვირთება…');
      
      const mapReady = initMap().catch(error => console.error('Could not initialize the map:', error));
      
      try {
        const configBuster = (window.CACHE_BUSTERS && window.CACHE_BUSTERS.site_config) || Date.now();

        // Parallel fetch config and places databases to save round-trip waterfall times
        const [catRes, configRes, placesRes, reviewData] = await Promise.all([
          fetch('/data_api.php?set=categories'),
          fetch('/data_api.php?set=config&scope=public&t=' + configBuster),
          fetch('/data_api.php?set=places&scope=map'),
          fetch('api/v1/place-reviews/', { credentials: 'same-origin' })
            .then(response => response.ok ? response.json() : null)
            .catch(error => { console.error('Could not load place reviews:', error); return null; })
        ]);

        rawCategories = await catRes.json();
        const siteConfig = await configRes.json();
        places = (await placesRes.json()).filter(place => place.category !== 'tourism');
    window.places = places;
        
        // Build categoryConfig dynamically
        rawCategories.forEach(c => {
          categoryConfig[c.id] = { color: c.color, emoji: c.emoji };
          
          // Map dynamic translations for categories
          t.ge['cat' + c.id.charAt(0).toUpperCase() + c.id.slice(1)] = c.nameGE;
          t.en['cat' + c.id.charAt(0).toUpperCase() + c.id.slice(1)] = c.nameEN;
        });

        // Merge dynamic site config into translation bundles
        Object.assign(t.ge, siteConfig.ge);
        Object.assign(t.en, siteConfig.en);

        // Reviews come from the shared database response.
        places.forEach(place => {
          const sharedReview = reviewData && reviewData.ok && reviewData.places
            ? reviewData.places[place.id] : null;
          place.accessibilityReviews = sharedReview || null;
          place.myAccessibilityReview = reviewData && reviewData.my_reviews
            ? reviewData.my_reviews[place.id] || null : null;
          place.rating = sharedReview && sharedReview.rating !== null && Number.isFinite(Number(sharedReview.rating))
            ? Number(sharedReview.rating) : null;
        });

        for (const place of places) {
          const {titleGE, titleEN, addressGE, addressEN} = place;
          placePermalinkLabels.set(place, {titleGE, titleEN, addressGE, addressEN});
        }
        // Apply cached addresses from localStorage
        try {
          const addressCache = JSON.parse(localStorage.getItem('address_cache') || '{}');
          places.forEach(place => {
            if (addressCache[place.id]) {
              if (addressCache[place.id].addressGE && (!place.addressGE || place.addressGE === 'საქართველო')) place.addressGE = addressCache[place.id].addressGE;
              if (addressCache[place.id].addressEN && (!place.addressEN || place.addressEN === 'Georgia')) place.addressEN = addressCache[place.id].addressEN;
            }
          });
        } catch (e) {
          console.error('Error loading address cache:', e);
        }
      } catch (err) {
        placeCatalogFailed = true;
        console.error("Error loading places database:", err);
      } finally {
        placeCatalogLoading = false;
      }
      try {
        const isEnglish = document.documentElement.lang === 'en' ||
          /^\/en(?:\/|$)/.test(window.location.pathname) || window.location.search.includes('lang=en');
        currentLanguage = isEnglish ? 'en' : 'ge';
        if (typeof updateAllDomTranslations === 'function') {
          updateAllDomTranslations(currentLanguage, { refreshViews: false });
        }
        populateCategories();
        populateCategoryDropdown();
        updateNearMeButtonText();
        if (typeof updateAllSavedPlacesUI === 'function') updateAllSavedPlacesUI();
        const placeRoute = window.imvPlaceRoute;
        if (placeRoute?.brand && places.length) activePlaceBrand = placeRoute.brand;

        const placeId = placeRoute?.id || new URLSearchParams(window.location.search).get('place');
        if (placeId && places.some(place => Number(place.id) === Number(placeId))) {
          openPlaceDetails(placeId, { mapReady });
        }
        if ((placeRoute?.brand && places.length) || document.body.classList.contains('place-details-open')) {
          document.getElementById('place-permalink-summary')?.remove();
        }
      } finally {
        document.documentElement.classList.remove('place-details-initializing');
        renderPlaces();
      }
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initializeMapApp, { once: true });
    } else {
      initializeMapApp();
    }



    // AI Chatbot JS logic
    let aiChatOpen = false;
    let aiChatInitialized = false;
    let aiConversationHistory = [];
    let aiConversationGeneration = 0;
    function resetAiConversation() {
      aiConversationGeneration++;
      aiConversationHistory = [];
      document.getElementById('ai-chat-body')?.replaceChildren();
      const input = document.getElementById('ai-chat-input');
      if (input) input.value = '';
    }
    window.addEventListener('imv:account-logout', resetAiConversation);
    window.addEventListener('imv:ai-account-changed', resetAiConversation);

    function toggleAiChat() {
      const panel = document.getElementById('ai-chat-panel');
      aiChatOpen = !aiChatOpen;
      if (aiChatOpen) {
        if (typeof window.closeAllDockModals === 'function') {
          window.closeAllDockModals('ai-chat-panel');
        }
        if (panel) {
          panel.classList.add('active');
          panel.style.setProperty('display', 'flex', 'important');
        }
        if (!aiChatInitialized) {
          initAiChat();
        }
      } else {
        if (panel) {
          panel.classList.remove('active');
          panel.style.setProperty('display', 'none', 'important');
        }
        if (aiRecommendedPlaceIds) {
          aiRecommendedPlaceIds = null;
          renderPlaces();
        }
      }
      if (typeof updateDockActiveStates === 'function') updateDockActiveStates();
    }
    
    // Expose to window for the dock wrapper
    window.originalToggleAiChat = toggleAiChat;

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
          
          let emoji = '<img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" />';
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
              <div class="ai-suggested-name"></div>
              <div class="ai-suggested-desc"></div>
            </div>
          `;
          card.querySelector('.ai-suggested-name').textContent = title ?? '';
          card.querySelector('.ai-suggested-desc').textContent = address ?? '';
          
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
      if (!text || !window.imvConfirmAIProvider?.()) return;
      const generation = aiConversationGeneration;
      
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
        features: ['entrance', 'interior', 'restroom', 'parking', 'path', 'seating', 'braille']
          .filter(feature => placeMatchesAccessFilter(p, feature)),
        lat: p.lat,
        lng: p.lng,
        addressGE: p.addressGE,
        addressEN: p.addressEN
      }));
      
      const runtimeContact = window.siteConfig?.contact || {};
      const aiEmail = runtimeContact.email || 'info@inclusivehub.ge';
      const managedAiKnowledge = window.siteConfig?.ai_content?.[currentLanguage] || '';
      const systemInstruction = `
You are an expert AI accessibility assistant called "ინკლუზიური მეგზური" (Inclusive Guide) for "Inclusive Hub" (ინკლუზიური ჰაბი) and its "Inclusive Hub Maps".
Your goal is to:
1. Help users find accessible places in Georgia using the maps database below.
2. Answer any questions about the organization "Inclusion Hub" (ინკლუზიური ჰაბი), its mission, courses, research, structure, and contact information.

You must respond in a warm, helpful, and inclusive tone. Keep responses relatively concise.

Here is the current language of the conversation: ${currentLanguage === 'ge' ? 'Georgian (ქართული)' : 'English'}. Respond in this language.

--- ADMINISTRATOR-APPROVED ORGANIZATION INFORMATION (AUTHORITATIVE) ---
${managedAiKnowledge}

--- INCLUSION HUB (ORGANIZATION INFO) ---
- Name: Inclusion Hub (ინკლუზიური ჰაბი).
- Legal Form: Non-commercial (non-profit) legal entity (ააიპ - არასამეწარმეო არაკომერციული იურიდიული პირი).
- Email: ${aiEmail}.
- For up-to-date organization details, direct the user to Contact in the map panel footer.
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
- 'entrance' (შესასვლელი და პანდუსი / Entrance and ramp)
- 'interior' (შიდა სივრცე / Indoor space)
- 'restroom' (სველი წერტილი / Restroom)
- 'parking' (<img src="assets/fci/automotive.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> პარკინგი / Accessible Parking)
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
        const res = await fetch("ai_proxy.php", {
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
        if (generation !== aiConversationGeneration) return;
        const responseText = data.candidates[0].content.parts[0].text;
        
        const indicator = document.getElementById('ai-loading-indicator');
        if (indicator) indicator.remove();
        
        try {
          const parsed = extractJson(responseText);
          
          let recommendedPlaces = [];
          if (Array.isArray(parsed.recommended_place_ids)) {
            const recommendedIds = new Set(parsed.recommended_place_ids.map(String));
            const filters = parsed.filters || {};
            const features = Array.isArray(filters.features)
              ? filters.features.filter(feature => feature && feature !== 'null') : [];
            const category = filters.category;
            recommendedPlaces = places.filter(place =>
              recommendedIds.has(String(place.id)) &&
              (!category || category === 'null' || category === 'all' || place.category === category) &&
              features.every(feature => placeMatchesAccessFilter(place, feature))
            );
          }
          if (parsed.filters) {
            applyAiFilters(parsed.filters, recommendedPlaces.map(place => place.id));
          }
          
          appendAiMessage('assistant', parsed.message, recommendedPlaces);
          
          aiConversationHistory.push({
            role: "model",
            parts: [{ text: JSON.stringify(parsed) }]
          });
          
        } catch (jsonErr) {
          console.error("AI response could not be parsed");
          appendAiMessage('assistant', responseText);
          aiConversationHistory.push({
            role: "model",
            parts: [{ text: responseText }]
          });
        }
        
      } catch (err) {
        if (generation !== aiConversationGeneration) return;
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

    // Mapbox's trackResize already handles window resize events.

    window.addEventListener('popstate', () => {
      const path = window.location.pathname;
      const lang = /^\/(?:maps\/)?en(?:\/|$)/.test(path) ? 'en' : 'ge';
      if (lang !== currentLanguage) {
        switchLanguage(lang);
      }
    });

    // Accordion Toggle for Site Description Box
    let isDescriptionExpanded = false;
    function toggleDescriptionAccordion(forceState) {
      const content = document.getElementById('site-description-content');
      const arrow = document.getElementById('accordion-arrow');
      if (!content || !arrow) return;
      
      if (typeof forceState === 'boolean') {
        isDescriptionExpanded = forceState;
      } else {
        isDescriptionExpanded = !isDescriptionExpanded;
      }

      if (isDescriptionExpanded) {
        content.style.maxHeight = (content.scrollHeight + 60) + 'px';
        arrow.style.transform = 'rotate(180deg)';
      } else {
        content.style.maxHeight = '0px';
        arrow.style.transform = 'rotate(0deg)';
      }
    }

    function autoInitAccordionState() {
      // Large screens (width >= 1440 AND height >= 900): Expand by default
      // Small/compact screens (laptop/tablet): Collapse by default to guarantee 3-4 cards visible
      const isLargeScreen = window.innerWidth >= 1440 && window.innerHeight >= 900;
      toggleDescriptionAccordion(isLargeScreen);
    }

    // Run smart accordion initialization on load
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', autoInitAccordionState);
    } else {
      setTimeout(autoInitAccordionState, 100);
    }

    function findNearestAccessiblePlace() {
      const isGe = (typeof currentLanguage !== 'undefined' ? currentLanguage : 'ge') === 'ge';
      
      if (!navigator.geolocation) {
        showToast(isGe ? 'გეოლოკაცია არ არის მხარდაჭერილი თქვენს ბრაუზერში' : 'Geolocation is not supported by your browser', 'error');
        return;
      }

      showToast(isGe ? 'ითვლება თქვენი მდებარეობა და უახლოესი ობიექტები...' : 'Locating your position and nearest accessible places...', 'info');

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLat = position.coords.latitude;
          const userLng = position.coords.longitude;

          if (typeof places === 'undefined' || !places || places.length === 0) {
            showToast(isGe ? 'ობიექტების მონაცემები მიუწვდომელია' : 'Place data unavailable', 'error');
            return;
          }

          let candidates = places.filter(p => p && p.lat && p.lng);
          if (candidates.length === 0) {
            showToast(isGe ? 'ობიექტები ვერ მოიძებნა' : 'No places found', 'error');
            return;
          }

          function getDistanceKm(lat1, lon1, lat2, lon2) {
            const R = 6371;
            const dLat = (lat2 - lat1) * Math.PI / 180;
            const dLon = (lon2 - lon1) * Math.PI / 180;
            const a = 
              Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            return R * c;
          }

          let nearestPlace = null;
          let minDistance = Infinity;

          candidates.forEach(place => {
            const pLat = parseFloat(place.lat);
            const pLng = parseFloat(place.lng);
            if (!isNaN(pLat) && !isNaN(pLng)) {
              const dist = getDistanceKm(userLat, userLng, pLat, pLng);
              if (dist < minDistance) {
                minDistance = dist;
                nearestPlace = place;
              }
            }
          });

          if (nearestPlace) {
            const pLat = parseFloat(nearestPlace.lat);
            const pLng = parseFloat(nearestPlace.lng);

            const distText = minDistance < 1 
              ? Math.round(minDistance * 1000) + (isGe ? 'მ' : 'm')
              : minDistance.toFixed(1) + (isGe ? 'კმ' : 'km');

            const name = isGe ? (nearestPlace.name || nearestPlace.name_ge) : (nearestPlace.name_en || nearestPlace.name);

            showToast(
              isGe 
                ? `<img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> უახლოესი ადაპტირებული ობიექტი: ${name} (${distText})`
                : `<img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> Nearest accessible place: ${name} (${distText})`,
              'success'
            );

            if (typeof focusPlace === 'function') {
              focusPlace(nearestPlace.id, pLat, pLng, true);
            }
          }
        },
        (error) => {
          showToast(isGe ? 'გეოლოკაციის მიღება ვერ მოხერხდა (ჩართეთ GPS)' : 'Unable to retrieve location (enable GPS)', 'error');
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    }

    
