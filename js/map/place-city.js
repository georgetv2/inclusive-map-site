    // Cities are inferred from addresses; coordinates cover older records with street-only addresses.
    const cityNames = [
      ['Tbilisi', 'თბილისი'], ['Batumi', 'ბათუმი'], ['Kutaisi', 'ქუთაისი'],
      ['Rustavi', 'რუსთავი'], ['Gori', 'გორი'], ['Zugdidi', 'ზუგდიდი'],
      ['Poti', 'ფოთი'], ['Kobuleti', 'ქობულეთი'], ['Akhaltsikhe', 'ახალციხე'],
      ['Telavi', 'თელავი'], ['Kvareli', 'ყვარელი'], ['Gurjaani', 'გურჯაანი'],
      ['Bolnisi', 'ბოლნისი'], ['Khashuri', 'ხაშური'], ['Samtredia', 'სამტრედია'],
      ['Tskaltubo', 'წყალტუბო'], ['Khoni', 'ხონი'], ['Khobi', 'ხობი'],
      ['Akhmeta', 'ახმეტა'], ['Tsalka', 'წალკა'], ['Bakuriani', 'ბაკურიანი'],
      ['Marneuli', 'მარნეული'], ['Gardabani', 'გარდაბანი'], ['Kaspi', 'კასპი'],
      ['Kareli', 'ქარელი'], ['Borjomi', 'ბორჯომი'], ['Mestia', 'მესტია'],
      ['Martvili', 'მარტვილი'], ['Lagodekhi', 'ლაგოდეხი'], ['Ozurgeti', 'ოზურგეთი'],
      ['Senaki', 'სენაკი'], ['Zestaphoni', 'ზესტაფონი'], ['Sagarejo', 'საგარეჯო'],
      ['Signaghi', 'სიღნაღი'], ['Stepantsminda', 'სტეფანწმინდა'],
      ['Dedoplistskaro', 'დედოფლისწყარო'], ['Dusheti', 'დუშეთი'],
      ['Sachkhere', 'საჩხერე'], ['Vani', 'ვანი'], ['Lanchkhuti', 'ლანჩხუთი'],
      ['Ureki', 'ურეკი'], ['Shekvetili', 'შეკვეთილი'], ['Tsvermaghala', 'წვერმაღალა'],
      ['Abasha', 'აბაშა'], ['Khulo', 'ხულო'], ['Terjola', 'თერჯოლა'],
      ['Baghdati', 'ბაღდათი'], ['Akhalkalaki', 'ახალქალაქი'], ['Aspindza', 'ასპინძა']
    ];
    let cityIndexPlaces = null;
    let cityIndexCount = 0;
    let cityIndexLanguage = '';

    function detectAddressCity(place) {
      if (place.city) {
        const explicit = cityNames.find(([en, ge]) => en.toLowerCase() === String(place.city).toLowerCase() || ge === place.city);
        if (explicit) return explicit[0];
      }
      const address = [place.addressEN, place.addressGE].filter(Boolean).join(', ');
      const parts = address.split(',').map(part => part.trim().replace(/\s+\d{4}$/, ''));
      for (const part of parts.slice(-4)) {
        const match = cityNames.find(([en, ge]) => part.toLowerCase() === en.toLowerCase() || part === ge || (en === 'Tbilisi' && part === "T'bilisi"));
        if (match) return match[0];
      }
      return '';
    }

    function preparePlaceCities() {
      if (cityIndexPlaces === places && cityIndexCount === places.length && cityIndexLanguage === currentLanguage) return;
      cityIndexPlaces = places;
      cityIndexCount = places.length;
      cityIndexLanguage = currentLanguage;
      const located = [];
      places.forEach(place => {
        place._filterCity = detectAddressCity(place);
        if (place._filterCity && Number.isFinite(Number(place.lat)) && Number.isFinite(Number(place.lng))) located.push(place);
      });
      places.forEach(place => {
        if (place._filterCity || place.category !== 'bank' || !Number.isFinite(Number(place.lat)) || !Number.isFinite(Number(place.lng))) return;
        let nearest = null;
        let distance = Infinity;
        located.forEach(candidate => {
          const km = calculateDistance(Number(place.lat), Number(place.lng), Number(candidate.lat), Number(candidate.lng));
          if (km < distance) { distance = km; nearest = candidate; }
        });
        if (nearest && distance <= (nearest._filterCity === 'Tbilisi' ? 15 : 8)) place._filterCity = nearest._filterCity;
      });
      const available = new Set(places.map(place => place._filterCity).filter(Boolean));
      const sortedCities = cityNames.filter(([en]) => available.has(en)).sort((a, b) => (currentLanguage === 'ge' ? a[1] : a[0]).localeCompare(currentLanguage === 'ge' ? b[1] : b[0], currentLanguage === 'ge' ? 'ka' : 'en'));
      ['desktop-city-menu', 'mobile-city-menu'].forEach(id => {
        const menu = document.getElementById(id);
        const list = menu?.querySelector('.city-filter-options');
        if (!list) return;
        list.replaceChildren();
        [['', currentLanguage === 'ge' ? 'ყველა ქალაქი' : 'All cities'], ...sortedCities.map(([en, ge]) => [en, currentLanguage === 'ge' ? ge : en])].forEach(([city, label]) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'city-filter-option';
          button.dataset.city = city;
          button.textContent = label;
          button.addEventListener('click', () => setPlaceCity(city));
          list.appendChild(button);
        });
      });
      updateCityMenuSelection();
    }

    function updateCityMenuSelection() {
      const label = activeCity ? cityNames.find(([en]) => en === activeCity)?.[currentLanguage === 'ge' ? 1 : 0] : (currentLanguage === 'ge' ? 'ქალაქი' : 'City');
      ['desktop-map-city-button', 'mobile-map-city-button'].forEach(id => {
        const button = document.getElementById(id);
        if (!button) return;
        button.querySelector('.city-button-label').textContent = label || activeCity;
        button.classList.toggle('active', !!activeCity);
      });
      document.querySelectorAll('.city-filter-option').forEach(button => {
        const selected = button.dataset.city === activeCity;
        button.classList.toggle('selected', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
    }

    function closeCityMenus() {
      ['desktop', 'mobile'].forEach(view => {
        const menu = document.getElementById(view + '-city-menu');
        const button = document.getElementById(view + '-map-city-button');
        if (menu) menu.hidden = true;
        if (button) button.setAttribute('aria-expanded', 'false');
      });
    }

    function toggleCityMenu(view) {
      const menu = document.getElementById(view + '-city-menu');
      const button = document.getElementById(view + '-map-city-button');
      if (!menu || !button) return;
      const opening = menu.hidden;
      closeCityMenus();
      if (!opening) return;
      const bar = document.getElementById('map-floating-filter-bar');
      if (bar) {
        bar.classList.remove('location-menu-open', 'filter-menu-features', 'filter-menu-categories');
        bar.querySelectorAll('.desktop-map-location-tab, .desktop-map-accessibility-tab, .desktop-map-category-tab').forEach(item => item.setAttribute('aria-expanded', 'false'));
      }
      menu.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      const search = menu.querySelector('input');
      if (search) { search.value = ''; filterCityChoices(search); search.focus(); }
    }
    window.toggleCityMenu = toggleCityMenu;

    function filterCityChoices(input) {
      const menu = input.closest('.city-filter-menu');
      if (!menu) return;
      const query = input.value.trim().toLocaleLowerCase();
      let shown = 0;
      menu.querySelectorAll('.city-filter-option').forEach(button => {
        button.hidden = !!query && !button.textContent.toLocaleLowerCase().includes(query);
        if (!button.hidden) shown++;
      });
      const empty = menu.querySelector('.city-filter-empty');
      if (empty) empty.hidden = shown > 0;
    }
    window.filterCityChoices = filterCityChoices;

    document.addEventListener('click', event => {
      if (!event.target.closest('.desktop-city-filter, .mobile-city-filter')) closeCityMenus();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeCityMenus();
    });

    function setPlaceCity(city) {
      activeCity = city;
      aiRecommendedPlaceIds = null;
      showFlatPlacesForMapSelection = false;
      categoryBrowseOrigin = false;
      updateCityMenuSelection();
      closeCityMenus();
      renderPlaces();
      updateFiltersBtnState();
      const matches = getFilteredPlaces().filter(place => Number.isFinite(Number(place.lat)) && Number.isFinite(Number(place.lng)));
      if (city && matches.length && map && typeof map.fitBounds === 'function') {
        const bounds = matches.reduce((range, place) => range.extend([Number(place.lng), Number(place.lat)]), new mapboxgl.LngLatBounds());
        map.fitBounds(bounds, { padding: 70, maxZoom: 13, duration: 350 });
      }
    }
    window.setPlaceCity = setPlaceCity;

