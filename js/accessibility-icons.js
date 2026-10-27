// Font Awesome Free SVGs are hosted locally. See assets/icons/accessibility/LICENSE.txt.
(function () {
  'use strict';
  const names = {
    wheelchair: 'wheelchair', accessible: 'wheelchair', ramp: 'wheelchair', seating: 'wheelchair',
    visually_impaired: 'eye-low-vision', vision: 'person-walking-with-cane', sight: 'person-walking-with-cane',
    blind: 'person-walking-with-cane', cane: 'person-walking-with-cane',
    hearing_impaired: 'ear-deaf', deaf: 'ear-deaf', hearing_disabled: 'ear-deaf',
    sign_language: 'hands-asl-interpreting', deaf_sign: 'hands-asl-interpreting',
    social: 'universal-access', braille: 'braille', hearing: 'ear-listen', other: 'universal-access', '': 'universal-access'
  };
  window.accessibilityIcon = function (key, size) {
    const name = names[key];
    const px = Number(size);
    const style = Number.isFinite(px) && px > 0 ? ' style="font-size:' + Math.min(px, 64) + 'px"' : '';
    if (name) return '<span class="a11y-icon" data-a11y-icon="' + name + '" aria-hidden="true"' + style + '></span>';
    if (key === 'guide_dog') return '<svg class="a11y-guide-dog-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:1em;height:1em;min-width:1em;flex:0 0 auto;font-size:' + (Number.isFinite(px) && px > 0 ? Math.min(px, 64) : 18) + 'px;vertical-align:-0.12em"><path d="M3 8 2 5M3 8v7h12V8l3-4 2 3h2v4h-4v9M5 15v5M12 15v5M15 8H3M7 8V5h6v3"/></svg>';
    const fallback = {toilet:'wc', parking:'local_parking', path:'route', physical:'directions_walk', no_cane:'directions_walk', guide_dog:'pets'}[key];
    return fallback ? '<span class="material-symbols-rounded" aria-hidden="true"' + style + '>' + fallback + '</span>' : '';
  };
  const pickers = new WeakMap();
  let activePicker = null;
  function enhanceNeedSelect(select) {
    if (pickers.has(select)) return pickers.get(select);
    const wrapper = select.parentElement;
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'a11y-picker-trigger';
    trigger.setAttribute('role', 'combobox');
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    const menu = document.createElement('div');
    menu.id = select.id + '-choices';
    menu.className = 'a11y-picker-menu';
    menu.setAttribute('role', 'listbox');
    menu.hidden = true;
    trigger.setAttribute('aria-controls', menu.id);
    wrapper.classList.add('a11y-picker-ready');
    wrapper.appendChild(trigger);
    document.body.appendChild(menu);
    let focused = 0;
    const close = () => {
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      trigger.removeAttribute('aria-activedescendant');
      if (activePicker === picker) activePicker = null;
    };
    const position = () => {
      if (!trigger.isConnected || !trigger.getClientRects().length) { close(); return; }
      const rect = trigger.getBoundingClientRect();
      const viewport = window.visualViewport;
      const left = viewport ? viewport.offsetLeft : 0;
      const top = viewport ? viewport.offsetTop : 0;
      const width = viewport ? viewport.width : window.innerWidth;
      const height = viewport ? viewport.height : window.innerHeight;
      const below = top + height - rect.bottom - 8;
      const above = rect.top - top - 8;
      const upwards = below < 210 && above > below;
      const maxHeight = Math.max(80, Math.min(280, upwards ? above : below));
      menu.style.width = Math.min(rect.width, width - 16) + 'px';
      menu.style.left = Math.max(left + 8, Math.min(rect.left, left + width - menu.offsetWidth - 8)) + 'px';
      menu.style.maxHeight = maxHeight + 'px';
      menu.style.top = (upwards ? rect.top - Math.min(menu.scrollHeight, maxHeight) - 4 : rect.bottom + 4) + 'px';
    };
    const highlight = index => {
      const options = Array.from(menu.children);
      focused = Math.max(0, Math.min(options.length - 1, index));
      options.forEach((option, i) => option.classList.toggle('is-focused', i === focused));
      const option = options[focused];
      if (option) {
        trigger.setAttribute('aria-activedescendant', option.id);
        const bottom = option.offsetTop + option.offsetHeight;
        if (option.offsetTop < menu.scrollTop) menu.scrollTop = option.offsetTop;
        else if (bottom > menu.scrollTop + menu.clientHeight) menu.scrollTop = bottom - menu.clientHeight;
      }
    };
    const update = () => {
      const label = select.closest('.drawer-form-group')?.querySelector('label') || wrapper.previousElementSibling;
      trigger.setAttribute('aria-label', label?.textContent.trim() || select.getAttribute('aria-label') || (document.documentElement.lang.startsWith('en') ? 'Main accessibility need' : 'ძირითადი საჭიროება'));
      const option = select.selectedOptions[0];
      trigger.innerHTML = window.accessibilityIcon(select.value) + '<span class="a11y-picker-text"></span><span class="a11y-picker-chevron" aria-hidden="true"></span>';
      trigger.querySelector('.a11y-picker-text').textContent = option?.textContent || '';
      trigger.disabled = select.disabled;
      menu.replaceChildren();
      Array.from(select.options).forEach((source, index) => {
        const item = document.createElement('div');
        item.id = menu.id + '-' + index;
        item.className = 'a11y-picker-option';
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', String(source.selected));
        item.innerHTML = window.accessibilityIcon(source.value) + '<span></span>';
        item.lastElementChild.textContent = source.textContent;
        item.addEventListener('click', () => choose(index));
        menu.appendChild(item);
      });
      if (!menu.hidden) { position(); highlight(select.selectedIndex); }
    };
    const choose = index => {
      if (!select.options[index] || select.options[index].disabled) return;
      select.selectedIndex = index;
      select.dispatchEvent(new Event('change', {bubbles: true}));
      update(); close(); trigger.focus({preventScroll: true});
    };
    const open = () => {
      if (activePicker && activePicker !== picker) activePicker.close();
      update(); menu.hidden = false; activePicker = picker;
      trigger.setAttribute('aria-expanded', 'true');
      position(); highlight(select.selectedIndex);
    };
    const picker = {close, update, position, trigger, menu};
    pickers.set(select, picker);
    trigger.addEventListener('click', () => menu.hidden ? open() : close());
    trigger.addEventListener('keydown', event => {
      if (['ArrowDown','ArrowUp','Home','End','Enter',' '].includes(event.key)) {
        event.preventDefault();
        if (menu.hidden) { open(); return; }
        if (event.key === 'Enter' || event.key === ' ') choose(focused);
        else highlight(event.key === 'Home' ? 0 : event.key === 'End' ? select.options.length - 1 : focused + (event.key === 'ArrowDown' ? 1 : -1));
      } else if (event.key === 'Escape' && !menu.hidden) { event.preventDefault(); event.stopPropagation(); close(); }
      else if (event.key === 'Tab') close();
    });
    trigger.addEventListener('blur', close);
    menu.addEventListener('pointerdown', event => event.preventDefault());
    select.addEventListener('change', update);
    new MutationObserver(update).observe(select, {childList: true, subtree: true, characterData: true});
    update();
    return picker;
  }
  document.addEventListener('pointerdown', event => {
    if (activePicker && !activePicker.trigger.contains(event.target) && !activePicker.menu.contains(event.target)) activePicker.close();
  });
  window.addEventListener('resize', () => activePicker?.position());
  document.addEventListener('scroll', event => {
    if (activePicker && !activePicker.menu.contains(event.target)) activePicker.position();
  }, true);
  window.visualViewport?.addEventListener('resize', () => activePicker?.position());
  window.syncAccessibilityNeedIcon = function (selectId) {
    const select = document.getElementById(selectId);
    const icon = document.getElementById(selectId + '-icon');
    if (!select || select.hidden) return;
    if (icon) icon.dataset.a11yIcon = names[select.value] || 'universal-access';
    if (selectId === 'edit-disability-category' || selectId === 'drawer-edit-disability-category' || selectId === 'req-assistance-type' || selectId === 'drawer-req-type' || selectId === 'drawer-edit-blind-sub-type' || selectId === 'edit-blind-sub-type') enhanceNeedSelect(select).update();
  };
  document.addEventListener('DOMContentLoaded', () => {
    ['edit-disability-category','drawer-edit-disability-category','req-assistance-type','drawer-req-type','drawer-edit-blind-sub-type','edit-blind-sub-type'].forEach(window.syncAccessibilityNeedIcon);
  });
})();
