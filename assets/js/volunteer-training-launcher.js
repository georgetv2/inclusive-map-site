(() => {
 const compactStyle=document.createElement('style');compactStyle.textContent=`
 @media(max-width:768px){#drawer-view-training:has(>.mobile-window-bar)>.imv-training-mobile-header{display:none!important}}
 [data-volunteer-training-card]:not([hidden]){display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 10px;padding:10px 12px!important;margin-bottom:12px!important;border-radius:12px!important}
 [data-volunteer-training-card]>strong{grid-column:1;grid-row:1;font-size:13px!important;font-weight:500;margin:0!important;line-height:1.4}
 [data-volunteer-training-card]>[data-training-status]{grid-column:1/-1;grid-row:2;margin:0!important;font-size:11px!important;line-height:1.5!important;color:var(--text-light,#737373)}
 [data-volunteer-training-card]>a{grid-column:2;grid-row:1;min-height:30px!important;padding:4px 8px!important;border-radius:8px!important;font-size:11px!important;font-weight:500!important;white-space:nowrap}
 [data-volunteer-training-card].training-completed>a{background:transparent!important;color:var(--primary,#da500b)!important;text-decoration:underline!important}
 .training-profile-progress{grid-column:1/-1;grid-row:3;width:100%;display:grid;grid-template-columns:30px minmax(0,1fr) 34px;align-items:center;gap:8px;margin:5px 0 0}.training-profile-progress[hidden]{display:none!important}.training-profile-progress>div{display:contents}.training-profile-progress [data-course-count]{grid-column:1;grid-row:1}.training-profile-progress [data-course-percent]{grid-column:3;grid-row:1;text-align:right}.training-profile-progress span{font-size:10px;color:var(--text-light,#737373)}.training-profile-progress progress{grid-column:2;grid-row:1;display:block;width:100%;height:4px;accent-color:#cc4b0b}
 #rail-volunteer-training[hidden]{display:none!important}#rail-volunteer-training{display:block;flex-shrink:0;width:100%;box-sizing:border-box;padding:9px 10px;margin:0 0 4px;border:1px solid var(--border,#e7e7e7);border-radius:10px;background:var(--bg-secondary,#f6f6f6);color:var(--text,#404040);text-align:left;font:500 11px var(--font-firago),sans-serif;cursor:pointer}#rail-volunteer-training>span{display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:6px}#rail-volunteer-training progress{display:block;width:100%;height:4px;accent-color:#cc4b0b}#rail-volunteer-training:hover{background:#e7e9ec}body.dark-theme #rail-volunteer-training:hover{background:#373d44}#rail-volunteer-training.course-ready progress{accent-color:#168363}
 .apple-desktop-rail:is(.collapsed,.rail-collapsed) #rail-volunteer-training{padding:7px 5px}.apple-desktop-rail:is(.collapsed,.rail-collapsed) #rail-volunteer-training .rail-training-label{display:none}.apple-desktop-rail:is(.collapsed,.rail-collapsed) #rail-volunteer-training>span{justify-content:center;font-size:10px}
 `;document.head.append(compactStyle);
 let panel,frame,previousFocus,loading=false;
 const en=()=>typeof currentLanguage!=='undefined'&&currentLanguage==='en';
 function railProgress(){
  let button=document.getElementById('rail-volunteer-training');
  const bottom=document.querySelector('.apple-rail-bottom'),menu=document.getElementById('rail-auth-quick-menu');
  if(!button&&bottom){button=document.createElement('button');button.id='rail-volunteer-training';button.type='button';button.hidden=true;button.innerHTML='<span><span class="rail-training-label"></span><span data-course-count></span></span><progress max="7" value="0"></progress>';button.onclick=()=>window.openVolunteerTraining();bottom.insertBefore(button,menu||bottom.firstChild);}
  return button;
 }
 function profileProgress(card,progress){
  let box=card.querySelector('.training-profile-progress');
  if(!box){box=document.createElement('div');box.className='training-profile-progress';box.innerHTML='<div><span data-course-count></span><span data-course-percent></span></div><progress max="7" value="0"></progress>';card.querySelector('a').before(box);}
  box.hidden=false;box.querySelector('[data-course-count]').textContent=progress.done+' / '+progress.total;box.querySelector('[data-course-percent]').textContent=progress.percent+'%';const bar=box.querySelector('progress');bar.max=progress.total;bar.value=progress.done;bar.setAttribute('aria-label',en()?'Overall course progress':'კურსის საერთო პროგრესი');
 }
 function closeTraining(){
  if(!panel?.classList.contains('active'))return;
  frame.src='about:blank';window.refreshVolunteerTraining();
  if(innerWidth<=768){togglePlacesDrawer(false);window.openCabinetModal?.()}else switchDrawerView('cabinet','training-return');
  if(previousFocus?.isConnected&&previousFocus.getClientRects().length)previousFocus.focus();
 }
 window.refreshVolunteerTraining=async()=>{
  const original=document.getElementById('volunteer-training-card');if(!original)return;
  const mobile=innerWidth<=768;
  const target=mobile?document.querySelector('#cabinet-modal .cabinet-mobile-social'):document.querySelector('#cabinet-modal .cabinet-main-tabs-bar');
  if(target){let copy=document.getElementById('volunteer-training-modal-card');if(!copy){copy=original.cloneNode(true);copy.id='volunteer-training-modal-card';}if(mobile){if(copy.parentElement!==target)target.append(copy);}else if(copy.nextElementSibling!==target)target.before(copy);}
  const cards=[...document.querySelectorAll('[data-volunteer-training-card]')];
  const user=typeof currentUser!=='undefined'?currentUser:null,rail=railProgress();cards.forEach(card=>card.hidden=user?.role!=='volunteer');if(user?.role!=='volunteer'){if(rail)rail.hidden=true;return;}if(loading)return;
  loading=true;try{const response=await fetch('/volunteer-training-api.php?summary=1',{cache:'no-store'}),data=await response.json();if(String(currentUser?.id)!==String(user.id))return;
   if(!response.ok||!data.ok||!data.progress.overall)throw Error('unavailable');
   cards.forEach(card=>{const status=card.querySelector('[data-training-status]'),completed=data.progress.completed;card.classList.toggle('training-completed',completed);card.querySelector('strong').textContent=completed?(en()?'✓ Course completed':'✓ კურსი გავლილია'):(en()?'Volunteer course':'მოხალისის კურსი');status.textContent=completed?(en()?'You can now offer help as a companion.':'შეგიძლია მეგზურად დახმარების შეთავაზება.'):(en()?'To offer help: 6 lesson tests + any 1 practical mission.':'მეგზურად ჩასართავად: 6 გაკვეთილი + 1 მისია.');profileProgress(card,data.progress.overall);card.querySelector('a').textContent=completed?(en()?'Review':'გადახედვა'):(data.progress.theory_completed?(en()?'Choose mission':'მისიის არჩევა'):(data.progress.overall.done?(en()?'Continue':'გაგრძელება'):(en()?'Start':'დაწყება')));});
   if(rail){const p=data.progress.overall;rail.hidden=false;rail.classList.toggle('course-ready',data.progress.completed);rail.querySelector('.rail-training-label').textContent=en()?'Volunteer course':'მოხალისის კურსი';rail.querySelector('[data-course-count]').textContent=p.done+'/'+p.total;const bar=rail.querySelector('progress');bar.max=p.total;bar.value=p.done;bar.setAttribute('aria-label',en()?'Overall course progress':'კურსის საერთო პროგრესი');rail.title=(data.progress.completed?(en()?'Course complete — you can offer help':'კურსი გავლილია — შეგიძლია მეგზურად დახმარების შეთავაზება'):(en()?'Complete 7 stages to offer help as a companion':'გაიარე 7 ეტაპი და შესთავაზე დახმარება მეგზურად'))+' · '+p.done+'/'+p.total;rail.setAttribute('aria-label',rail.title);}
  }catch(error){if(rail)rail.hidden=true;cards.forEach(card=>{card.querySelector('[data-training-status]').textContent=en()?'Open course to retry':'გასაგრძელებლად გახსენი კურსი';const bar=card.querySelector('.training-profile-progress');if(bar)bar.hidden=true;});}finally{loading=false;if(String(currentUser?.id||'')!==String(user.id))window.refreshVolunteerTraining();}
 };
 window.openVolunteerTraining=()=>{
  if(typeof currentUser==='undefined'||!currentUser||currentUser.role!=='volunteer'){window.openAuthModal?.();return}
  const column=document.querySelector('.desktop-left-column');if(!column||typeof switchDrawerView!=='function')return;
  previousFocus=document.activeElement;
  if(!panel){
   const style=document.createElement('style');style.textContent=`
    .imv-training-view{display:none;min-width:0;background:var(--palette-surface, #f8f8f8);overflow:hidden}.imv-training-view.active{display:flex;flex-direction:column}.imv-training-view iframe{display:block;width:100%;height:100%;flex:1;min-height:0;border:0}.imv-training-mobile-header{display:none}
    @media(min-width:769px){.desktop-left-column:has(#drawer-view-training.active){width:min(960px,calc(100vw - 576px))!important}.desktop-left-column:has(#drawer-view-training.active) #drawer-expand-btn{display:none!important}.desktop-left-column:has(#drawer-view-training.active):not(.drawer-closed) ~ .map-container .map-floating-filter-bar{left:calc(216px + min(960px,100vw - 576px) + 16px)!important}.desktop-left-column.rail-collapsed:has(#drawer-view-training.active):not(.drawer-closed) ~ .map-container .map-floating-filter-bar{left:calc(68px + min(960px,100vw - 576px) + 16px)!important}}
    @media(max-width:768px){.desktop-left-column #drawer-view-training.active{position:fixed!important;z-index:204700!important;top:var(--mobile-shell-window-top,130px)!important;right:10px!important;bottom:var(--mobile-shell-window-bottom,81px)!important;left:10px!important;width:auto!important;height:auto!important;max-width:520px!important;margin:0 auto!important;overflow:hidden!important;border:0;border-radius:24px;background:#fff;box-shadow:0 16px 42px #17171722}.desktop-left-column.drawer-closed #drawer-view-training{display:none!important}.imv-training-mobile-header{display:flex;flex:none;align-items:center;gap:10px;height:55px;padding:0 12px 0 18px;color:var(--text,#242424);background:var(--card-bg,#fff)}.imv-training-mobile-header strong{flex:1;font-size:14px}.imv-training-mobile-header button{width:36px;height:36px;border:0;border-radius:50%;background:var(--bg-secondary,#f4f4f4);color:inherit;cursor:pointer;font-size:24px}.imv-training-mobile-header button:focus-visible{outline:2px solid #da500b;outline-offset:2px}}`;
   document.head.append(style);panel=document.createElement('div');panel.id='drawer-view-training';panel.className='drawer-view imv-training-view';
   const head=document.createElement('div');head.className='imv-training-mobile-header';const title=document.createElement('strong');title.textContent=en()?'Volunteer course':'მოხალისის კურსი';const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label',en()?'Close course':'კურსის დახურვა');close.onclick=closeTraining;head.append(title,close);panel.append(head);
   frame=document.createElement('iframe');frame.title=en()?'Volunteer orientation course':'მოხალისის მოსამზადებელი კურსი';panel.append(frame);column.append(panel);
   new MutationObserver(()=>{if(!panel.classList.contains('active')&&frame.getAttribute('src')!=='about:blank')frame.src='about:blank'}).observe(panel,{attributes:true,attributeFilter:['class']});
  }
  if(document.getElementById('cabinet-modal')?.classList.contains('active'))window.closeCabinetModal?.();
  frame.src='/volunteer-training.php?embed=1'+(en()?'&lang=en':'');switchDrawerView('training','course');frame.focus();
 };
 document.getElementById('drawer-main-header')?.addEventListener('click',event=>{if(panel?.classList.contains('active')&&event.target.closest('.drawer-header-close-btn:not(.drawer-header-expand-btn)')){event.preventDefault();event.stopPropagation();closeTraining()}},true);
 document.addEventListener('keydown',event=>{if(event.key==='Escape')closeTraining()});
 document.addEventListener('click',event=>{const link=event.target.closest('[data-open-volunteer-training]');if(link){event.preventDefault();window.openVolunteerTraining()}});
 window.addEventListener('message',event=>{if(event.origin!==location.origin||!frame||event.source!==frame.contentWindow)return;if(event.data?.type==='imv-training-close')closeTraining();if(event.data?.type==='imv-training-updated')window.refreshVolunteerTraining()});
 window.addEventListener('load',()=>window.refreshVolunteerTraining());
})();
