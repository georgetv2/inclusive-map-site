    function toggleFiltersDropdown() {
      const dropdown = document.getElementById('filters-dropdown');
      const btn = document.getElementById('btn-toggle-filters');
      if (!dropdown || !btn) return;
      
      const isOpen = dropdown.classList.toggle('active');
      btn.classList.toggle('active', isOpen);
    }

    function updateFiltersBtnState() {
      const btn = document.getElementById('btn-toggle-filters');
      const hasActiveFeatures = activeFeatures.length > 0;
      const hasActiveCategory = activeCategory !== 'all';
      const isFiltered = hasActiveFeatures || hasActiveCategory || !!activeCity;
      document.querySelectorAll('.feature-filter-btn[data-feature],.map-filter-chip.feature-chip').forEach(chip => {
        chip.setAttribute('aria-pressed', String(activeFeatures.includes(chip.getAttribute('data-feature'))));
      });
      
      const totalFiltersCount = activeFeatures.length + (hasActiveCategory ? 1 : 0) + (activeCity ? 1 : 0);
      
      if (btn) btn.classList.toggle('filtered', isFiltered);
      
      const countBadge = document.getElementById('filters-count-badge');
      if (countBadge) {
        if (isFiltered) {
          countBadge.textContent = totalFiltersCount;
          countBadge.style.display = 'inline-flex';
        } else {
          countBadge.style.display = 'none';
        }
      }

      // Update Google-Maps Style Floating Filter Chips on Top of Map
      const mapChipBadge = document.getElementById('map-chip-count-badge');
      if (mapChipBadge) {
        if (isFiltered) {
          mapChipBadge.textContent = totalFiltersCount;
          mapChipBadge.style.display = 'inline-flex';
        } else {
          mapChipBadge.style.display = 'none';
        }
      }

      document.querySelectorAll('.map-filter-chip.feature-chip').forEach(chip => {
        const feat = chip.getAttribute('data-feature');
        if (activeFeatures.includes(feat)) {
          chip.classList.add('active');
        } else {
          chip.classList.remove('active');
        }
      });

      document.querySelectorAll('.map-filter-chip.cat-chip').forEach(chip => {
        const cat = chip.getAttribute('data-category');
        if (activeCategory === cat) {
          chip.classList.add('active');
        } else {
          chip.classList.remove('active');
        }
      });
    }

    function toggleFeatureFilter(feature) {
      aiRecommendedPlaceIds = null;
      const idx = activeFeatures.indexOf(feature);
      if (idx > -1) {
        activeFeatures.splice(idx, 1);
      } else {
        activeFeatures.push(feature);
      }
      
      document.querySelectorAll(`.feature-filter-btn[data-feature="${feature}"]`).forEach(btn => {
        if (activeFeatures.includes(feature)) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });

      // Update badge on dock quick filter button
      const badge = document.getElementById('dock-filters-count-badge');
      const btnQuickFilters = document.getElementById('dock-btn-quick-filters');
      if (badge) {
        if (activeFeatures.length > 0) {
          badge.textContent = activeFeatures.length;
          badge.style.display = 'inline-flex';
          if (btnQuickFilters) btnQuickFilters.classList.add('active');
        } else {
          badge.style.display = 'none';
          if (btnQuickFilters) btnQuickFilters.classList.remove('active');
        }
      }
      
      updateFiltersBtnState();
      renderPlaces();
    }

