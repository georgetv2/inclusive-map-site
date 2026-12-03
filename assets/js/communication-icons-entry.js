(() => {
  const {runtime} = document.currentScript.dataset;
  const selector = '.desktop-shell-chat,#mobile-chat-btn,#rail-auth-menu-messages,.desktop-shell-missions,#mobile-missions-btn,#mobile-companion-btn[data-dock-service="missions"],.place-details-add-access:not(.access-comments-more),.public-person-visit-place,.place-details-status-actions .place-details-rate,.place-details-status-actions .imv-primary-route,.place-details-sensor,button[data-mission-icon]';
  const active = new WeakMap();
  let load;

  function prepare() {
    load ||= window.loadOptionalScript('communicationIcons',runtime).catch(error => {
      load = null;
      console.error('Icon animations could not load:',error);
    });
    return load;
  }

  function handle(event) {
    const button = event.target.closest?.('button');
    if (!button?.matches(selector) || button.disabled) return;
    if (event.type !== 'click') {
      prepare();
      return;
    }
    if (active.has(button)) return;
    const animation = prepare().then(() => {
      if (button.isConnected) return window.imvAnimateRegistryIcon?.(button);
    }).catch(error => console.error('Icon animation failed:',error)).finally(() => active.delete(button));
    active.set(button,animation);
  }

  window.imvWaitForIconAnimation = button => active.get(button);
  for (const event of ['pointerover','pointerdown','focusin','click']) {
    document.addEventListener(event,handle,{capture:true,passive:true});
  }
})();
