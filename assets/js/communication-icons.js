(() => {
  'use strict';

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const running = new WeakMap();

  document.addEventListener('click', event => {
    const button = event.target.closest?.('button[data-notification-center]');
    if (!button || button.disabled || button.getAttribute('aria-disabled') === 'true') return;

    const icon = button.querySelector(':scope > svg');
    if (!icon || !icon.getClientRects().length || running.has(icon)) return;

    const reduced = reducedMotion.matches;
    const frames = reduced
      ? [{opacity: 1}, {opacity: .35, offset: .35}, {opacity: 1}]
      : [
          {rotate: '0deg', transformOrigin: 'center'},
          {rotate: '-13deg', transformOrigin: 'center', offset: .24},
          {rotate: '11deg', transformOrigin: 'center', offset: .5},
          {rotate: '-6deg', transformOrigin: 'center', offset: .75},
          {rotate: '0deg', transformOrigin: 'center'}
        ];
    const animation = icon.animate(frames, {
      duration: reduced ? 360 : 500,
      easing: 'ease-in-out'
    });

    running.set(icon, animation);
    animation.finished.catch(() => {}).finally(() => running.delete(icon));
  }, true);
})();
