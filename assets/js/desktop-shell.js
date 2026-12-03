(() => {
  'use strict';
  const desktop=matchMedia('(min-width:769px)'),t=(ka,en)=>document.documentElement.lang==='en'?en:ka;
  const signed=()=>typeof currentUser!=='undefined'&&!!currentUser?.id;
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
  const svg=path=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
  const icons={toggle:svg('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16m5-11-3 3 3 3"/>'),chat:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><g><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><line x1="16" y1="12" x2="16" y2="12"/><line x1="12" y1="12" x2="12" y2="12"/><line x1="8" y1="12" x2="8" y2="12"/></g></svg>',bell:svg('<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>').replace('stroke-width="1.8"','stroke-width="2"'),user:svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),logout:svg('<path d="M9 4H4v16h5m5-13 5 5-5 5M8 12h11"/>')};
  const originalSwitch=window.switchDrawerView,moves=[];
  let accountKey='',panelFooter,header,toggle,accountPanel,accountBody,accountTitle,accountButton,missionsButton,chatButton,noticeButton,logoutButton,mounted=false,accountView=null,accountHome=null,lastAccountFocus=null,identity='',accountOpenedAt=0;
  function relocate(node,target,before=null){if(typeof target.moveBefore==='function'&&node.isConnected&&target.isConnected)target.moveBefore(node,before);else target.insertBefore(node,before);}
  function move(node,target){if(!node||!target)return;const home=document.createComment('desktop-shell-home');node.before(home);relocate(node,target);moves.push({node,home});}
  function closeAccount(restoreFocus=false){
    if(!accountPanel||accountPanel.hidden)return;
    if(accountView){accountView.classList.remove('active');relocate(accountView,accountHome.parentNode,accountHome);accountHome.remove();accountView=null;accountHome=null;}
    accountPanel.hidden=true;accountButton.setAttribute('aria-expanded','false');
    if(restoreFocus)lastAccountFocus?.focus({preventScroll:true});
  }
  function openAccount(view,data){
    accountOpenedAt=performance.now();
    window.closeMissionDetail?.();window.closeNotificationCenter?.();window.closeChatModal?.();window.closeChatListModal?.();window.closeRailAccountMenu?.();
    closeAccount();
    const column=document.querySelector('.desktop-left-column'),oldViews=[...column.querySelectorAll('.drawer-view.active')],oldClass=column.className;
    const oldView=typeof currentDrawerView==='undefined'?'places':currentDrawerView;
    const title=document.getElementById('drawer-header-title'),icon=document.getElementById('drawer-header-icon'),oldTitle=title.textContent,oldIcon=icon.innerHTML;
    originalSwitch(view,{...data,source:'desktop-header'});
    accountView=document.getElementById('drawer-view-'+view);if(!accountView)return;
    accountHome=document.createComment('desktop-account-view-home');accountView.before(accountHome);relocate(accountView,accountBody);accountView.classList.add('active');
    column.querySelectorAll('.drawer-view.active').forEach(n=>n.classList.remove('active'));oldViews.filter(n=>n!==accountView).forEach(n=>n.classList.add('active'));
    column.className=oldClass;if(typeof currentDrawerView!=='undefined')currentDrawerView=oldView;
    title.textContent=oldTitle;icon.innerHTML=oldIcon;
    document.querySelectorAll('#apple-desktop-rail .apple-rail-item').forEach(n=>n.classList.toggle('active',n.id==='rail-btn-'+oldView&&!column.classList.contains('drawer-closed')));
    accountTitle.textContent=view==='auth'?t('შესვლა / რეგისტრაცია','Sign in / Register'):t('კაბინეტი','My account');
    logoutButton.hidden=!signed();lastAccountFocus=document.activeElement;accountPanel.hidden=false;accountButton.setAttribute('aria-expanded','true');
  }
  function syncAuth(){
    if(!header)return;const authenticated=signed(),next=authenticated?String(currentUser.id):'';accountButton.classList.toggle('is-signed-in',authenticated);
    const avatar=authenticated?document.querySelector('#rail-auth-profile-area .apple-rail-user-avatar'):null;
    const name=authenticated?[currentUser.full_name,currentUser.name].find(value=>typeof value==='string'&&value.trim())?.trim():'';
    const key=JSON.stringify([next,name,avatar?.src||'',document.documentElement.lang]);
    if(key!==accountKey){accountKey=key;accountButton.replaceChildren();
    if(avatar){const image=avatar.cloneNode();image.alt='';accountButton.append(image);}else accountButton.insertAdjacentHTML('afterbegin',icons.user);
    const label=authenticated?(name||t('კაბინეტი','My account')):t('შესვლა','Sign in');
    const action=authenticated?t('კაბინეტის გახსნა','Open account'):label;
    accountButton.append(el('span','',label));
    accountButton.title=name||'';
    accountButton.setAttribute('aria-label',name?label+' · '+action:action);}
    missionsButton.hidden=!authenticated;chatButton.hidden=!authenticated;noticeButton.hidden=!authenticated;
    const badge=document.getElementById('rail-auth-menu-msg-badge'),copy=chatButton.querySelector('b');copy.textContent=badge?.textContent||'';copy.hidden=!badge||badge.style.display==='none'||badge.hidden||!Number(badge.textContent);
    accountButton.setAttribute('aria-haspopup',authenticated?'menu':'dialog');accountButton.setAttribute('aria-controls',authenticated?'rail-account-menu':'desktop-account-panel');
    if(next!==identity){identity=next;if(mounted&&accountView&&authenticated)closeAccount();}
  }
  function syncToggle(){if(!toggle)return;const open=document.getElementById('apple-desktop-rail').classList.contains('palette-rail-expanded');toggle.setAttribute('aria-expanded',String(open));toggle.title=t(open?'გვერდითი პანელის დახურვა':'გვერდითი პანელის გახსნა',open?'Close side panel':'Open side panel');toggle.setAttribute('aria-label',toggle.title);}
  function create(){
    const rail=document.getElementById('apple-desktop-rail'),bar=document.getElementById('map-floating-filter-bar');if(!rail||!bar)return false;
    header=el('div','desktop-shell-header');header.id='desktop-shell-header';header.setAttribute('role','banner');
    const logo=el('a','desktop-shell-logo');logo.href=document.documentElement.lang==='en'?'/en':'/';logo.setAttribute('aria-label','Inclusive Map');const image=el('img');image.src='/images/inclusivemap-wordmark-20261112.webp';image.alt='Inclusive Map';image.width=195;image.height=46;logo.append(image);
    const search=el('div','desktop-shell-search'),actions=el('div','desktop-shell-actions');header.append(logo,search,actions);document.body.append(header);
    toggle=el('button','desktop-shell-toggle');toggle.id='desktop-shell-toggle';toggle.type='button';toggle.innerHTML=icons.toggle;toggle.setAttribute('aria-controls','apple-desktop-rail');toggle.onclick=()=>{window.toggleAppleRailCollapse?.();syncToggle();};rail.prepend(toggle);
    const makeAction=(cls,label,icon,callback)=>{const b=el('button',cls);b.type='button';b.title=label;b.setAttribute('aria-label',label);b.innerHTML=icon;b.onclick=callback;actions.append(b);return b;};
    missionsButton=makeAction('desktop-shell-icon desktop-shell-missions',t('ჩემი მისიები','My missions'),'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><g><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M15.8 9.2a2.5 2.5 0 0 0-3.5 0l-.3.4-.35-.3a2.42 2.42 0 1 0-3.2 3.6l3.6 3.5 3.6-3.5c1.2-1.2 1.1-2.7.2-3.7"/></g></svg>',()=>{closeAccount();window.closeMissionDetail?.();window.closeNotificationCenter?.();window.closeChatListModal?.();window.closeChatModal?.();window.switchDrawerView?.('my-missions',{source:'desktop-header'});});missionsButton.append(el('span','desktop-shell-missions-label',t('ჩემი მისიები','My missions')));
    chatButton=makeAction('desktop-shell-icon desktop-shell-chat',t('ჩატი','Chat'),icons.chat,event=>{event.stopPropagation();closeAccount();window.closeNotificationCenter?.();window.openChatListModal?.();});chatButton.append(el('b'));chatButton.querySelector('b').hidden=true;
    noticeButton=makeAction('desktop-shell-icon imv-notify-button',t('შეტყობინებები','Notifications'),icons.bell,()=>{closeAccount();window.openNotificationCenter?.();});noticeButton.dataset.notificationCenter='1';noticeButton.append(el('span','shell-sr-only',t('შეტყობინებები','Notifications')),el('b'));noticeButton.querySelector('b').hidden=true;
    accountButton=makeAction('desktop-shell-account',t('შესვლა','Sign in'),icons.user,event=>{if(signed()){closeAccount();window.toggleRailAccountMenu?.(event);}else if(accountView)closeAccount(true);else window.switchDrawerView('auth');});accountButton.setAttribute('aria-controls','desktop-account-panel');accountButton.setAttribute('aria-haspopup','dialog');accountButton.setAttribute('aria-expanded','false');
    accountPanel=el('section','desktop-account-panel');accountPanel.id='desktop-account-panel';accountPanel.hidden=true;accountPanel.setAttribute('role','dialog');accountPanel.setAttribute('aria-modal','false');accountPanel.setAttribute('aria-labelledby','desktop-account-title');
    const top=el('div','desktop-account-heading');accountTitle=el('h2');accountTitle.id='desktop-account-title';logoutButton=el('button','desktop-account-logout');logoutButton.type='button';logoutButton.innerHTML=icons.logout;logoutButton.title=t('გასვლა','Log out');logoutButton.setAttribute('aria-label',logoutButton.title);logoutButton.onclick=()=>window.logoutUser?.();
    const close=el('button','desktop-account-close','×');close.type='button';close.setAttribute('aria-label',t('დახურვა','Close'));close.onclick=()=>closeAccount(true);top.append(accountTitle,logoutButton,close);accountBody=el('div','desktop-account-body');accountPanel.append(top,accountBody);document.body.append(accountPanel);
    panelFooter=el('nav','desktop-panel-footer');panelFooter.setAttribute('aria-label',t('დამატებითი ბმულები','Additional links'));panelFooter.hidden=true;
    const privacy=el('a','desktop-panel-privacy',t('კონფიდენციალურობის პოლიტიკა','Privacy policy'));privacy.href=document.documentElement.lang==='en'?'/en/privacy':'/privacy';privacy.target='_blank';privacy.rel='noopener noreferrer';const contact=el('a','desktop-panel-contact',t('კონტაქტი','Contact'));contact.href=document.documentElement.lang==='en'?'/en/contact':'/contact';contact.target='_blank';contact.rel='noopener noreferrer';const links=el('div','desktop-panel-links');links.append(privacy,contact);panelFooter.append(links);document.querySelector('.desktop-left-column').append(panelFooter);
    const controls=el('div','desktop-panel-preferences'),language=el('div','desktop-panel-language');language.setAttribute('role','group');language.setAttribute('aria-label','Language');
    for(const [code,label]of [['ge','GEO'],['en','ENG']]){const button=el('button','',label);button.type='button';button.dataset.language=code;button.onclick=()=>{switchLanguage(code);syncFooter();};language.append(button);}
    const theme=el('button','desktop-panel-theme');theme.type='button';theme.setAttribute('role','switch');theme.innerHTML=svg('<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>');theme.onclick=()=>{toggleTheme();syncFooter();};controls.append(theme,language);panelFooter.prepend(controls);
    new MutationObserver(syncFooter).observe(document.body,{attributes:true,attributeFilter:['class']});
    new MutationObserver(()=>{syncFooter();syncAuth();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});syncFooter();
    document.querySelector('.desktop-left-column').id||= 'desktop-side-content';
    new MutationObserver(syncAuth).observe(document.getElementById('rail-auth-profile-area'),{childList:true});
    const badge=document.getElementById('rail-auth-menu-msg-badge');if(badge)new MutationObserver(syncAuth).observe(badge,{childList:true,attributes:true,characterData:true,subtree:true});
    new MutationObserver(syncToggle).observe(rail,{attributes:true,attributeFilter:['class']});
    return true;
  }
  let footerState='';
  function syncFooter(){
    if(!panelFooter)return;const en=document.documentElement.lang==='en',dark=document.body.classList.contains('dark-theme');
    const state=en+':'+dark+':'+!!panelFooter.querySelector('.apple-rail-business-link');if(state===footerState)return;footerState=state;
    panelFooter.querySelectorAll('[data-language]').forEach(button=>button.setAttribute('aria-pressed',String((button.dataset.language==='en')===en)));
    const theme=panelFooter.querySelector('.desktop-panel-theme');if(theme){theme.setAttribute('aria-checked',String(dark));theme.setAttribute('aria-label',t('მუქი რეჟიმი','Dark mode'));theme.title=t('მუქი რეჟიმი','Dark mode');}
    for(const [cls,path,ka,eng]of [['desktop-panel-privacy','privacy','კონფიდენციალურობის პოლიტიკა','Privacy policy'],['desktop-panel-contact','contact','კონტაქტი','Contact']]){const a=panelFooter.querySelector('.'+cls);if(a){a.textContent=en?eng:ka;a.href=(en?'/en/':'/')+path;}}
    const business=panelFooter.querySelector('.apple-rail-business-link');if(business){business.textContent=t('ბიზნესისთვის','For business');business.href=en?'/en/business':'/business';}
  }
  function activate(){
    if(!desktop.matches){if(mounted){closeAccount();for(const {node,home}of moves.splice(0).reverse()){relocate(node,home.parentNode,home);home.remove();}document.body.classList.remove('desktop-command-shell');header.hidden=true;toggle.hidden=true;panelFooter.hidden=true;mounted=false;}return;}
    if(!header&&!create())return;if(mounted)return;
    const search=header.querySelector('.desktop-shell-search'),bar=document.getElementById('map-floating-filter-bar');move(bar,search);move(bar.querySelector('.desktop-map-location-tab'),bar.querySelector('.desktop-map-search'));move(document.querySelector('#apple-desktop-rail .apple-rail-business-link'),panelFooter.querySelector('.desktop-panel-links'));const business=panelFooter.querySelector('.apple-rail-business-link');if(business)panelFooter.querySelector('.desktop-panel-links').prepend(business);syncFooter();panelFooter.hidden=false;header.hidden=false;toggle.hidden=false;document.body.classList.add('desktop-command-shell');mounted=true;syncAuth();syncToggle();
    window.dispatchEvent(new Event('resize'));
  }
  window.switchDrawerView=function(view,data){
    if(!mounted||!desktop.matches)return originalSwitch?.apply(this,arguments);
    if(view==='auth'&&signed())view='cabinet';
    if(view==='auth')return openAccount(view,data);
    closeAccount();return originalSwitch?.call(this,view,data);
  };
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&mounted&&accountView){event.preventDefault();closeAccount(true);}});
  document.addEventListener('click',event=>{
    if(!mounted||!accountView||event.timeStamp<=accountOpenedAt)return;
    const inside=event.composedPath().some(node=>node===accountPanel||node===accountButton||
      (node instanceof Element&&node.matches('.custom-confirm-overlay,.modal,.scanner-modal,#drawer-cover-options-group')));
    if(!inside)closeAccount();
  });
  window.closeDesktopAccount=()=>closeAccount(true);
  const materialIcon = '.material-icons:not([aria-hidden]),.material-symbols-rounded:not([aria-hidden])';
  function hideDecorativeIcons(root) {
    const icons = root.matches(materialIcon) ? [root] : root.querySelectorAll(materialIcon);
    for (const icon of icons) {
      if (icon.hasAttribute('aria-label') || icon.getAttribute('role') === 'img') continue;
      const control = icon.closest('button,a,[role=button],[role=tab]');
      if (control && !control.matches('[aria-label],[aria-labelledby],[title]')) {
        const label = control.cloneNode(true);
        label.querySelectorAll('.material-icons,.material-symbols-rounded,svg,[aria-hidden=true]').forEach(el=>el.remove());
        if (!label.textContent.trim()) continue;
      }
      icon.setAttribute('aria-hidden','true');
    }
  }
  hideDecorativeIcons(document.body);
  new MutationObserver(records=>{
    for (const record of records) for (const node of record.addedNodes) {
      if (node.nodeType===Node.ELEMENT_NODE) hideDecorativeIcons(node);
    }
  }).observe(document.body,{childList:true,subtree:true});
  desktop.addEventListener('change',activate);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',activate);else activate();
})();
