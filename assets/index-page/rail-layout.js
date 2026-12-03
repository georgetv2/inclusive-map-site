function toggleAppleRailCollapse() {
      if (innerWidth > 768 && getComputedStyle(document.documentElement).getPropertyValue('--palette-single-pane').trim() === '1') {
        const rail = document.getElementById('apple-desktop-rail');
        const expanded = rail.classList.toggle('palette-rail-expanded');
        document.body.classList.toggle('palette-rail-expanded', expanded);
        rail.classList.toggle('collapsed', !expanded);
        document.querySelector('.desktop-left-column')?.classList.toggle('rail-collapsed', !expanded);
        const button = document.getElementById('apple-rail-collapse-btn');
        const en = document.documentElement.lang === 'en';
        button.setAttribute('aria-expanded', String(expanded));
        button.setAttribute('aria-label', expanded ? (en ? 'Collapse sidebar' : 'მენიუს ჩაკეცვა') : (en ? 'Expand sidebar' : 'მენიუს გახსნა'));
        button.title = button.getAttribute('aria-label');
        window.closeRailAccountMenu?.();
        return;
      }
      const rail = document.getElementById('apple-desktop-rail');
      const col = document.querySelector('.desktop-left-column');
      if (rail) {
        rail.classList.toggle('collapsed');
        const isCollapsed = rail.classList.contains('collapsed');
        try { localStorage.setItem('apple_rail_collapsed', isCollapsed ? '1' : '0'); } catch(e){}
        if (col) {
          col.classList.toggle('rail-collapsed', isCollapsed);
        }
      }
    }

    function togglePlacesDrawer(forceState) {
      const col = document.querySelector('.desktop-left-column');
      const btn = document.getElementById('rail-btn-search');
      if (col) {
        const isClosed = typeof forceState === 'boolean' ? !forceState : !col.classList.contains('drawer-closed');
        col.classList.toggle('drawer-closed', isClosed);
        if (btn) btn.classList.toggle('active', !isClosed);
      }
    }

    function toggleRailHubPopover(event) {
      if (event) event.stopPropagation();
      const pop = document.getElementById('rail-hub-popover');
      if (pop) {
        pop.classList.toggle('active');
      }
    }

    document.addEventListener('click', (e) => {
      const pop = document.getElementById('rail-hub-popover');
      if (pop && !e.target.closest('#rail-btn-hub') && !e.target.closest('#rail-hub-popover')) {
        pop.classList.remove('active');
      }
    });

    window.addEventListener('DOMContentLoaded', () => {
      try {
        const savedRailState = localStorage.getItem('apple_rail_collapsed');
        if ((window.innerWidth > 768 && window.innerWidth <= 1600) || savedRailState === '1') {
          const rail = document.getElementById('apple-desktop-rail');
          const col = document.querySelector('.desktop-left-column');
          if (rail) rail.classList.add('collapsed');
          if (col) col.classList.add('rail-collapsed');
        }
      } catch(e){}
      if (typeof updateAuthProfileUI === 'function') {
        setTimeout(updateAuthProfileUI, 120);
      }
    });;

// The collapsed rail scrolls, so its labels live outside the rail's clipping area.
(function initCollapsedRailLabels() {
  function start() {
    const rail = document.getElementById('apple-desktop-rail');
    if (!rail || document.getElementById('rail-collapsed-tooltip')) return;
    const tooltip = document.createElement('div');
    tooltip.id = 'rail-collapsed-tooltip';
    tooltip.setAttribute('role', 'tooltip');
    document.body.appendChild(tooltip);
    let activeItem = null;
    const selector = '.apple-rail-item, .apple-rail-auth-menu-item, .apple-rail-auth-btn';

    function hide() {
      activeItem = null;
      tooltip.classList.remove('visible');
    }
    function show(item) {
      if (!rail.classList.contains('collapsed') || window.innerWidth <= 768) return hide();
      const label = item.querySelector('.apple-rail-item-label, .auth-menu-label, .apple-rail-auth-text');
      const name = (label ? label.textContent : item.getAttribute('aria-label') || '').trim();
      if (!name) return hide();
      activeItem = item;
      tooltip.textContent = name;
      const rect = item.getBoundingClientRect();
      tooltip.style.left = (rect.right + 10) + 'px';
      tooltip.style.top = Math.max(8, Math.min(window.innerHeight - 44, rect.top + rect.height / 2 - 17)) + 'px';
      tooltip.classList.add('visible');
    }
    rail.addEventListener('pointerover', function (event) {
      const item = event.target.closest(selector);
      if (item && rail.contains(item)) show(item);
    });
    rail.addEventListener('pointerout', function (event) {
      if (activeItem && !activeItem.contains(event.relatedTarget)) hide();
    });
    rail.addEventListener('focusin', function (event) {
      const item = event.target.closest(selector);
      if (item) show(item);
    });
    rail.addEventListener('focusout', hide);
    rail.addEventListener('click', hide);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

// Dynamic Tiles Grid Generator
          function initTilesGrid(containerId) {
            const container = document.getElementById(containerId);
            if (!container) return;
            const grid = container.querySelector('.tiles-grid-background');
            if (!grid) return;
            
            let width = container.offsetWidth;
            let height = container.offsetHeight;
            
            // Handle collapsed accordion or hidden state
            if (width === 0 || height === 0) return;
            const sizeKey=width+':'+height;
            if(grid.dataset.sizeKey===sizeKey)return;
            grid.dataset.sizeKey=sizeKey;
            
            grid.innerHTML = '';
            
            const tileSize = 38; // Square tile size in px
            const cols = Math.ceil(width / tileSize);
            const rows = Math.ceil(height / tileSize);
            
            grid.style.gridTemplateColumns = `repeat(${cols}, ${tileSize}px)`;
            grid.style.gridTemplateRows = `repeat(${rows}, ${tileSize}px)`;
            
            const totalTiles = cols * rows;
            const fragment=document.createDocumentFragment();
            for (let i = 0; i < totalTiles; i++) {
              const tile = document.createElement('div');
              tile.className = 'tile-cell';
              fragment.appendChild(tile);
            }
            grid.appendChild(fragment);
          }

          document.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => {
              initTilesGrid('site-description-box-desktop');
              initTilesGrid('site-description-content');
            }, 100);

            // Hook accordion toggle
            const btn = document.getElementById('btn-toggle-description');
            if (btn) {
              btn.addEventListener('click', () => {
                setTimeout(() => {
                  initTilesGrid('site-description-content');
                }, 260);
              });
            }
          });

          window.addEventListener('resize', () => {
            initTilesGrid('site-description-box-desktop');
            initTilesGrid('site-description-content');
          });

          window.addEventListener('load', () => {
            setTimeout(() => {
              initTilesGrid('site-description-box-desktop');
              initTilesGrid('site-description-content');
            }, 500);
          });;

function repositionSearchBox() {
      const searchBox = document.getElementById('search-box-wrapper');
      const filtersDropdown = document.getElementById('filters-dropdown');
      const mobileSearchTarget = document.getElementById('mobile-search-target');
      const searchFilterSection = document.querySelector('.search-filter-section');
      
      if (!searchBox || !mobileSearchTarget) return;

      if (searchBox.parentElement !== mobileSearchTarget) {
        mobileSearchTarget.appendChild(searchBox);
      }
      if (filtersDropdown && searchFilterSection && filtersDropdown.parentElement !== searchFilterSection) {
        searchFilterSection.appendChild(filtersDropdown);
      }
    }
    window.addEventListener('resize', repositionSearchBox);
    document.addEventListener('DOMContentLoaded', repositionSearchBox);
    setTimeout(repositionSearchBox, 50);;

// The optional palette rail expands in place and keeps the adjacent drawer attached.
addEventListener('DOMContentLoaded', () => {
  if (getComputedStyle(document.documentElement).getPropertyValue('--palette-single-pane').trim() !== '1') return;
  const rail = document.getElementById('apple-desktop-rail'), button = document.getElementById('apple-rail-collapse-btn');
  if (!rail || !button) return;
  button.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16m4-11 3 3-3 3"/></svg>';
  button.setAttribute('aria-expanded','false'); button.setAttribute('aria-controls','apple-desktop-rail');
  button.setAttribute('aria-label', document.documentElement.lang === 'en' ? 'Expand sidebar' : 'მენიუს გახსნა');
  button.title = button.getAttribute('aria-label');
  rail.addEventListener('transitionend', event => { if (event.target === rail && event.propertyName === 'width') dispatchEvent(new Event('resize')); });
  new ResizeObserver(() => { if (document.body.classList.contains('place-details-open')) window.syncPlaceDetailsDesktopLayout?.(); }).observe(rail);
});
