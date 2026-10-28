(function () {
  'use strict';
  const seenKey = 'inclusivehub_onboarding_v1';
  const en = document.documentElement.lang === 'en';
  const words = en ? {
    dontShow:'Don’t show again',guide:'How it works',skip:'Skip',close:'Close',back:'Previous',next:'Next',done:'Start exploring',start:'Show me how it works',welcome:'Welcome to Inclusive Map',intro:'Find a place that fits your needs, request a companion, or help someone else.',member:'I need a companion',volunteer:'I want to volunteer',zoom:'Enlarge screenshot',unzoom:'Back to guide',step:'Step',of:'of'
  } : {
    dontShow:'აღარ მაჩვენო',guide:'როგორ მუშაობს',skip:'გამოტოვება',close:'დახურვა',back:'უკან',next:'შემდეგი',done:'დავიწყოთ',start:'მაჩვენე, როგორ მუშაობს',welcome:'კეთილი იყოს თქვენი მობრძანება ინკლუზიურ რუკაზე',intro:'იპოვეთ თქვენთვის შესაფერისი ადგილი, მოითხოვეთ მეგზური ან დაეხმარეთ სხვას.',member:'მეგზური მჭირდება',volunteer:'მოხალისეობა მინდა',zoom:'სურათის გადიდება',unzoom:'გზამკვლევზე დაბრუნება',step:'ნაბიჯი',of:'/'
  };
  Object.assign(words, window.siteConfig?.managed_ui?.guide_words?.[en ? 'en' : 'ge'] || {});
  const svg = '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14m6-12v14"/></svg>';
  let modal, step=0, volunteering=false, previousFocus, mobile=innerWidth<=768;
  function stages() {
    const managed=window.siteConfig?.managed_ui?.guide?.[en?'en':'ge']?.[volunteering?'volunteer':'member'];
    if(Array.isArray(managed)&&managed.length===5)return managed;
    if(volunteering)return en ? [
      {image:'volunteer',title:'Enable volunteer mode',body:'Turn on volunteer mode on the map to find companion requests. Open a mission pin to see who needs help, where and when.',tip:'Project pins are hidden in this mode so you can focus on missions.'},
      {image:'volunteer-details',title:'Choose a mission you can help with',body:'Check the type of help, meeting point, date and duration. Expand additional information for notes, languages, communication and transport needs.',tip:'Open a person’s name or photo to view their profile when it is public.'},
      {image:'volunteer-offer',title:'Offer help and wait for confirmation',body:'Choose “Offer help” on an open request. Your offer waits for the beneficiary’s confirmation; it does not immediately become your mission.',tip:'Red: open. Yellow: awaiting confirmation. Green: confirmed by both participants. Grey: completed. Your own mission has an extra marker.'},
      {image:'volunteer-missions',title:'Manage your confirmed missions',body:'Open Missions to review your offers and confirmed missions. Use the mission chat to agree on details with the beneficiary and the completion button when the help is finished.',tip:'A green pin may also belong to another volunteer. Look for the extra marker identifying your own mission.'},
      {image:'assistant',title:'Ask the AI guide about volunteering',body:'Use quick questions to learn about mission colours, offering help, confirmation and mission chat. Continue with the suggested questions beneath each answer.',tip:'You can reopen this guide from “How it works” in the menu.'}
    ] : [
      {image:'volunteer',title:'ჩართეთ მოხალისის რეჟიმი',body:'რუკაზე ჩართეთ მოხალისის რეჟიმი მეგზურის მოთხოვნების სანახავად. გახსენით მისიის პინი და ნახეთ, ვის სჭირდება დახმარება, სად და როდის.',tip:'ამ რეჟიმში პროექტების პინები იმალება, რომ მისიების მოძებნა გაგიადვილდეთ.'},
      {image:'volunteer-details',title:'აირჩიეთ მისია, რომელშიც დახმარება შეგიძლიათ',body:'გადაამოწმეთ დახმარების ტიპი, შეხვედრის ადგილი, თარიღი და ხანგრძლივობა. დამატებით ინფორმაციაში ნახეთ შენიშვნები, ენა, კომუნიკაციისა და ტრანსპორტის საჭიროებები.',tip:'სახელზე ან ფოტოზე დაჭერით შეგიძლიათ მომხმარებლის პროფილის ნახვა, თუ ის საჯაროა.'},
      {image:'volunteer-offer',title:'შესთავაზეთ დახმარება და დაელოდეთ დასტურს',body:'ღია მოთხოვნაზე აირჩიეთ „დავეხმარები“. შეთავაზება ბენეფიციარის დასტურს ელოდება; გაგზავნისთანავე ის თქვენს დადასტურებულ მისიად არ იქცევა.',tip:'წითელი — ღია; ყვითელი — დასტურის მოლოდინში; მწვანე — ორმხრივად დადასტურებული; ნაცრისფერი — დასრულებული. თქვენს მისიას დამატებითი ნიშანი აქვს.'},
      {image:'volunteer-missions',title:'მართეთ თქვენი დადასტურებული მისიები',body:'გახსენით „მისიები“ თქვენი შეთავაზებებისა და დადასტურებული მისიების სანახავად. ჩატში ბენეფიციართან შეათანხმეთ დეტალები, დახმარების დასრულების შემდეგ კი გამოიყენეთ დასრულების ღილაკი.',tip:'მწვანე პინი შეიძლება სხვა მოხალისის მისიაც იყოს. საკუთარი მისიის გასარჩევად დააკვირდით დამატებით ნიშანს.'},
      {image:'assistant',title:'ჰკითხეთ AI მეგზურს მოხალისეობაზე',body:'სწრაფი კითხვებით გაიგეთ მისიის ფერების, დახმარების შეთავაზების, დადასტურებისა და ჩატის შესახებ. საუბარი გააგრძელეთ პასუხის ქვეშ შემოთავაზებული შეკითხვებით.',tip:'ამ გზამკვლევის ხელახლა გახსნა მენიუდან, „როგორ მუშაობს“ ღილაკით შეგიძლიათ.'}
    ];
    return en ? [
      {image:'filters',title:'Find the right place',body:'Search by name or address. Choose a city and filter for wheelchair access, a ramp, an adapted restroom or parking.',tip:'A recorded feature helps you decide; it does not guarantee that every part of a venue is accessible.'},
      {image:'details',title:'Check the venue before your visit',body:'Open a blue place pin to view its photos, location and accessibility details. Check the verification information and any missing details.',tip:'Different white icons show venue categories. Blue does not mean verified.'},
      volunteering ? {image:'volunteer',title:'Offer help as a volunteer',body:'Enable volunteer mode and open a mission. Review its details, offer help and wait for the beneficiary’s confirmation.',tip:'Red: open. Yellow: awaiting confirmation. Green: confirmed by both participants. Grey: completed. Your own mission has an extra marker.'} : {image:'companion',title:'Request a volunteer companion',body:'Choose “Request a companion” on a venue. Add your meeting point, time, type of help and any notes, then review and submit.',tip:'The request becomes a confirmed mission only after both participants agree.'},
      {image:'projects',title:'Join a community project',body:'Open Projects, choose a project and review its details and members before joining. Your projects and completed projects have separate tabs.',tip:'Project pins have a team symbol. They are hidden while volunteer mode is enabled.'},
      {image:'assistant',title:'Ask the AI guide',body:'Ask about recorded accessibility features or how the site works. Use quick questions and the suggested questions beneath each answer to continue.',tip:'You can reopen this guide at any time from “How it works” in the menu.'}
    ] : [
      {image:'filters',title:'იპოვეთ თქვენთვის შესაფერისი ადგილი',body:'მოძებნეთ სახელით ან მისამართით. აირჩიეთ ქალაქი და გამოიყენეთ ეტლით ხელმისაწვდომობის, პანდუსის, ადაპტირებული საპირფარეშოსა და პარკინგის ფილტრები.',tip:'ბაზაში მითითებული ნიშანი არჩევაში გეხმარებათ; ის მთელი ობიექტის ადაპტირებას არ ადასტურებს.'},
      {image:'details',title:'ვიზიტამდე გაეცანით ობიექტს',body:'დააჭირეთ ობიექტის ლურჯ პინს და გახსენით დეტალები: ფოტოები, მისამართი და ადაპტაციის ინფორმაცია. ნახეთ, რა არის გადამოწმებული და რა მონაცემი აკლია.',tip:'თეთრი აიქონი ობიექტის კატეგორიას აჩვენებს. ლურჯი ფერი ვერიფიკაციას არ ნიშნავს.'},
      volunteering ? {image:'volunteer',title:'შესთავაზეთ დახმარება მოხალისედ',body:'ჩართეთ მოხალისის რეჟიმი და გახსენით მისია. გაეცანით დეტალებს, შესთავაზეთ დახმარება და დაელოდეთ ბენეფიციარის დასტურს.',tip:'წითელი — ღია; ყვითელი — დასტურის მოლოდინში; მწვანე — ორმხრივად დადასტურებული; ნაცრისფერი — დასრულებული. თქვენს მისიას დამატებითი ნიშანი აქვს.'} : {image:'companion',title:'მოითხოვეთ მოხალისე მეგზური',body:'ობიექტზე აირჩიეთ „მოითხოვე მეგზური“. მიუთითეთ შეხვედრის ადგილი, დრო, დახმარების ტიპი და შენიშვნები. გადაამოწმეთ მონაცემები და გაგზავნეთ მოთხოვნა.',tip:'მისია დადასტურებულია მხოლოდ მაშინ, როცა ორივე მონაწილე თანახმაა.'},
      {image:'projects',title:'შეუერთდით ერთობლივ პროექტს',body:'გახსენით „პროექტები“, აირჩიეთ პროექტი და გაწევრიანებამდე გაეცანით მის აღწერასა და წევრებს. საკუთარი და დასრულებული პროექტები ცალკე ჩანართებშია.',tip:'პროექტის პინზე გუნდის ნიშანია. მოხალისის რეჟიმში პროექტების პინები არ ჩანს.'},
      {image:'assistant',title:'ჰკითხეთ AI მეგზურს',body:'ჰკითხეთ ადაპტაციის მონაცემებზე ან საიტის გამოყენებაზე. გამოიყენეთ სწრაფი კითხვები და პასუხის ქვეშ შემოთავაზებული შეკითხვები საუბრის გასაგრძელებლად.',tip:'ამ გზამკვლევის ხელახლა გახსნა მენიუდან, „როგორ მუშაობს“ ღილაკით შეგიძლიათ.'}
    ];
  }
  function makeModal() {
    if(modal)return;
    modal=document.createElement('dialog');modal.id='inclusive-onboarding';
    modal.setAttribute('aria-labelledby','onboarding-title');
    modal.innerHTML='<div class="onboarding-shell"><div class="onboarding-visual"><button type="button" class="onboarding-image-button"><img alt="" decoding="async"><span class="onboarding-zoom"></span></button></div><div class="onboarding-copy"><div class="onboarding-top"><div class="onboarding-progress" aria-label=""></div><button type="button" class="onboarding-close" aria-label="'+words.close+'">×</button></div><div class="onboarding-text"><span class="onboarding-count"></span><h2 id="onboarding-title"></h2><p class="onboarding-description"></p><div class="onboarding-roles"><button type="button" data-role="member">'+words.member+'</button><button type="button" data-role="volunteer">'+words.volunteer+'</button></div><p class="onboarding-tip"></p></div><label class="onboarding-dismiss-choice"><input type="checkbox" id="onboarding-dont-show"><span>'+words.dontShow+'</span></label><div class="onboarding-actions"><button type="button" class="onboarding-back">'+words.back+'</button><button type="button" class="onboarding-skip">'+words.skip+'</button><button type="button" class="onboarding-next"></button></div></div></div>';
    document.body.appendChild(modal);
    modal.querySelector('.onboarding-close').onclick=finish;
    modal.querySelector('.onboarding-skip').onclick=finish;
    modal.querySelector('.onboarding-back').onclick=()=>{if(step>0){step--;render();}};
    modal.querySelector('.onboarding-next').onclick=()=>{if(step===5)finish();else{step++;render();}};
    modal.querySelectorAll('[data-role]').forEach(button=>button.onclick=()=>{volunteering=button.dataset.role==='volunteer';render();});
    modal.querySelector('.onboarding-image-button').onclick=()=>{modal.classList.toggle('onboarding-enlarged');modal.querySelector('.onboarding-zoom').textContent=modal.classList.contains('onboarding-enlarged')?words.unzoom:words.zoom;};
    modal.addEventListener('cancel',event=>{event.preventDefault();if(modal.classList.contains('onboarding-enlarged')){modal.classList.remove('onboarding-enlarged');render();}else finish();});
    modal.addEventListener('click',event=>{if(event.target===modal)finish();});
  }
  function render() {
    const data=step ? stages()[step-1] : volunteering ? {image:'volunteer',title:en?'Your volunteer guide':'მოხალისის გზამკვლევი',body:en?'Learn how to find a mission, offer help, receive confirmation and communicate with the beneficiary.':'გაიგეთ, როგორ იპოვოთ მისია, შესთავაზოთ დახმარება, მიიღოთ დასტური და დაუკავშირდეთ ბენეფიციარს.',tip:''} : {image:'map',title:words.welcome,body:words.intro,tip:''};
    modal.classList.remove('onboarding-enlarged');
    const image=modal.querySelector('img');const src=(mobile?data.mobile_image:data.desktop_image)||'images/onboarding/'+(mobile?'mobile':'desktop')+'-'+data.image+'.jpg';
    if(image.getAttribute('src')!==src)image.src=src;
    image.alt=data.title;
    image.style.objectPosition=mobile ? ({'volunteer-details':'50% 80%','volunteer-offer':'50% 40%','volunteer-missions':'50% 55%',filters:'50% 12%',details:'50% 35%',companion:'50% 40%',projects:'50% 55%',assistant:'50% 60%'}[data.image]||'center') : 'center';
    modal.querySelector('.onboarding-zoom').textContent=words.zoom;
    modal.querySelector('h2').textContent=data.title;
    modal.querySelector('.onboarding-description').textContent=data.body;
    modal.querySelector('.onboarding-tip').textContent=data.tip;
    modal.querySelector('.onboarding-tip').hidden=!step;
    modal.querySelector('.onboarding-roles').hidden=!!step;
    modal.querySelectorAll('[data-role]').forEach(button=>button.setAttribute('aria-pressed',String((button.dataset.role==='volunteer')===volunteering)));
    const progress=modal.querySelector('.onboarding-progress');
    progress.innerHTML=Array.from({length:5},(_,i)=>'<span class="'+(step>i?'is-active':'')+'"></span>').join('');
    progress.setAttribute('aria-label',step ? words.step+' '+step+' '+words.of+' 5' : words.guide);
    modal.querySelector('.onboarding-count').textContent=step ? words.step+' '+step+' '+words.of+' 5' : words.guide;
    modal.querySelector('.onboarding-back').hidden=step===0;
    modal.querySelector('.onboarding-next').textContent=step===0?words.start:step===5?words.done:words.next;
    modal.querySelector('.onboarding-text').scrollTop=0;
  }
  function finish() {
    if(step===5||modal.querySelector('#onboarding-dont-show').checked){try{localStorage.setItem(seenKey,'seen');}catch(e){}}
    modal.close();document.documentElement.classList.remove('onboarding-open');
    if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
  }
  window.openInclusiveOnboarding=function(){
    makeModal();if(modal.open)return;
    previousFocus=document.activeElement;step=0;mobile=innerWidth<=768;
    const user=typeof currentUser!=='undefined'?currentUser:null;
    volunteering=!!(user&&(user.role==='volunteer'||user.is_volunteer));
    document.querySelector('.ammh-menu')?.classList.remove('open');
    document.querySelector('.mqc2-guide-panel')?.classList.remove('open');
    modal.querySelector("#onboarding-dont-show").checked=false;
    render();modal.showModal();document.documentElement.classList.add('onboarding-open');
    modal.querySelector('.onboarding-next').focus({preventScroll:true});
  };
  function installMenu() {
    const mobileMenu=document.querySelector('.ammh-menu');
    if(mobileMenu&&!mobileMenu.querySelector('[data-onboarding]')){
      const button=document.createElement('button');button.type='button';button.dataset.onboarding='true';button.innerHTML=svg;button.appendChild(document.createTextNode(' '+words.guide));button.onclick=window.openInclusiveOnboarding;mobileMenu.prepend(button);
    }
    const about=document.getElementById('rail-about-card');
    if(about)about.onclick=window.openInclusiveOnboarding;
    const learn=document.querySelector('.mqc2-learn');if(learn)learn.onclick=window.openInclusiveOnboarding;
  }
  function visible(element){return element&&!element.hidden&&element.getClientRects().length&&getComputedStyle(element).visibility!=='hidden';}
  function start() {
    if(window.siteConfig?.features?.onboarding===false)return;
    installMenu();
    setTimeout(installMenu,350);
    // Temporarily disable automatic onboarding; the guide remains available from the menu.
    const autoOpenOnboarding = false;
    if (!autoOpenOnboarding) return;
    let seen=false;try{seen=!!localStorage.getItem(seenKey);}catch(e){seen=true;}
    if(seen||new URLSearchParams(location.search).has('open')||new URLSearchParams(location.search).has('view'))return;
    let attempts=0;
    const timer=setInterval(()=>{
      if(modal?.open){clearInterval(timer);return;}
      if(++attempts>120){clearInterval(timer);return;}
      const blocked=document.hidden||visible(document.getElementById('cookie-consent'))||document.querySelector('dialog[open],.scanner-modal.active,.scanner-modal-overlay.active,.dock-modal.active,.mapboxgl-popup,.ai-chat-panel.active,.place-details-panel.active,.drawer-view.active:not(#drawer-view-places)')||document.activeElement?.matches('input,textarea,select');
      if(blocked)return;
      if(typeof places==='undefined'||!places.length)return;
      clearInterval(timer);window.openInclusiveOnboarding();
    },500);
  }
  window.addEventListener('resize',()=>{if(modal?.open&&mobile!==(innerWidth<=768)){mobile=innerWidth<=768;render();}});
  if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',start);else start();
})();
