(function () {
  'use strict';
  const en = document.documentElement.lang === 'en';
  const tr = (ka, english) => en ? english : ka;
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths = {
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    book:'<path d="M12 5v15M3 4h5a4 4 0 0 1 4 2 4 4 0 0 1 4-2h5v15h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3Z"/>',
    plus:'<circle cx="12" cy="12" r="9"/><path d="M12 7v10M7 12h10"/>',
    heart:'<path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
    people:'<circle cx="9" cy="7" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M17 4a3 3 0 0 1 0 6M21 20v-3a6 6 0 0 0-4-5"/>',
    chat:'<path d="M21 15a3 3 0 0 1-3 3H8l-5 4V5a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3Z"/><path d="M7 8h10M7 12h7"/>',
    expand:'<path d="M14 3h7v7M21 3l-7 7M10 21H3v-7M3 21l7-7"/>',
    cafe:'<path d="M3 9h13v7a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4ZM16 10h2a3 3 0 0 1 0 6h-2M6 3v3M10 2v4M14 3v3"/>',
    museum:'<path d="m3 8 9-5 9 5ZM4 21h16M6 11v7M12 11v7M18 11v7"/>',
    park:'<path d="m12 2-7 9h3l-5 7h18l-5-7h3ZM12 18v4"/>',
    tourism:'<circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4 4-2Z"/>',
    clinic:'<path d="M8 3h8v5h5v8h-5v5H8v-5H3V8h5Z"/>',
    shop:'<path d="M3 9h18l-2-6H5ZM5 9v12h14V9M9 21v-7h6v7"/>',
    check:'<circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/>',
    wheelchair:'<circle cx="11" cy="3" r="1.5"/><path d="m10 7 1 6h6l3 6M10 9h6M8 10a6 6 0 1 0 7 9"/>'
  };
  const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name] || paths.shop)+'</svg>';
  document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
  const categories = {cafe:tr('კვება და კაფე','Food & cafés'),shop:tr('მაღაზიები','Shops'),pharmacy:tr('აფთიაქები','Pharmacies'),clinic:tr('კლინიკები','Clinics'),bank:tr('ბანკები','Banks'),mall:tr('სავაჭრო ცენტრები','Shopping centres'),museum:tr('მუზეუმები','Museums'),park:tr('პარკები','Parks'),tourism:tr('ტურიზმი','Tourism'),entertainment:tr('გასართობი ადგილები','Entertainment'),beauty:tr('სილამაზის სალონები','Beauty salons'),cinema:tr('კინოთეატრები','Cinemas'),theatre:tr('თეატრები','Theatres'),kids_activity:tr('საბავშვო აქტივობები','Children’s activities'),electronics:tr('ტექნიკის მაღაზიები','Electronics'),library:tr('ბიბლიოთეკები','Libraries')};
  const featureLabels = {wheelchair:tr('ეტლით ხელმისაწვდომობა','Wheelchair access'),ramp:tr('პანდუსი','Ramp'),toilet:tr('ადაპტირებული საპირფარეშო','Accessible restroom'),parking:tr('შშმ პარკინგი','Accessible parking'),seating:tr('ხელმისაწვდომი დასაჯდომი სივრცე','Accessible seating')};
  const cities = {Tbilisi:['თბილისი','Tbilisi'],Batumi:['ბათუმი','Batumi'],Kutaisi:['ქუთაისი','Kutaisi'],Rustavi:['რუსთავი','Rustavi'],Gori:['გორი','Gori'],Telavi:['თელავი','Telavi'],Borjomi:['ბორჯომი','Borjomi'],Poti:['ფოთი','Poti'],Ureki:['ურეკი','Ureki'],Shekvetili:['შეკვეთილი','Shekvetili'],Tskaltubo:['წყალტუბო','Tskaltubo']};
  const state = {places:[],category:'',features:[],saved:false,limit:12};
  let covers = {}, frameTimer, toastTimer, previousFocus;
  let user = null;
  try { user = JSON.parse(localStorage.getItem('inclusivehub_user') || 'null'); } catch(e) {}
  function savedIds(){return window.v2SavedPlaces.ids(user);}
  function syncSaved(){window.v2SavedPlaces.sync(user,true).then(ok=>{if(ok&&state.places.length)render();});}
  function notify(text){$('#toast').textContent=text;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,2600);}
  const title = p => en ? p.titleEN || p.titleGE : p.titleGE || p.titleEN;
  const address = p => en ? p.addressEN || p.addressGE : p.addressGE || p.addressEN;
  function cityOf(p){if(p.city)return cities[p.city]?.[0] || p.city;const addr=p.addressGE||'';return Object.values(cities).find(pair=>addr.includes(pair[0]))?.[0] || '';}
  function safePhoto(url){if(typeof url!=='string')return '/images/default-project.svg';if(/^\/?(?:uploads\/place-photos\/|images\/)/.test(url))return '/'+url.replace(/^\//,'');try{const u=new URL(url);if(u.protocol==='https:')return u.href;}catch(e){}return '/images/default-project.svg';}
  const photo = p => safePhoto(covers[p.id] || p.venuePhotoUrl);
  function featureText(p){const known=(p.features||[]).filter(f=>featureLabels[f]);return known.length?known.map(f=>featureLabels[f]).join(' · '):tr('ხელმისაწვდომობის დეტალები დასაზუსტებელია.','Accessibility details need confirmation.');}
  function filtered(){const query=$('#search').value.trim().toLocaleLowerCase();const saved=savedIds();return state.places.filter(p=>(!$('#city').value||cityOf(p)===$('#city').value)&&(!state.category||(state.category==='tourism'?p.isTourism:p.category===state.category))&&state.features.every(f=>(p.features||[]).includes(f))&&(!state.saved||saved.includes(Number(p.id)))&&(!query||[p.titleGE,p.titleEN,p.addressGE,p.addressEN].join(' ').toLocaleLowerCase().includes(query)));}
  function render(){
    const results=filtered();const saved=savedIds();
    // Show a variety of venues first, retaining every matching branch below it.
    const seen=new Set(),unique=[],rest=[];
    [...results].sort((a,b)=>Number(!!(b.venuePhotoUrl||covers[b.id]))-Number(!!(a.venuePhotoUrl||covers[a.id]))).forEach(p=>{const name=title(p).toLowerCase();if(!seen.has(name)){seen.add(name);unique.push(p);}else rest.push(p);});
    const shown=[...unique,...rest].slice(0,state.limit);
    $('#places').innerHTML=shown.length?shown.map(p=>`<article class="place-card"><a class="place-photo" href="/place-v2.php?id=${Number(p.id)}${en?'&lang=en':''}" data-place="${Number(p.id)}"><img src="${esc(photo(p))}" alt="" loading="lazy" decoding="async"><span class="category-pill">${icon(p.category)}${esc(categories[p.category]||p.category)}</span></a><button class="save" data-save="${Number(p.id)}" aria-pressed="${saved.includes(Number(p.id))}" aria-label="${esc(tr('ობიექტის შენახვა','Save place'))}">${icon('heart')}</button><div class="place-copy"><a class="place-title" href="/place-v2.php?id=${Number(p.id)}${en?'&lang=en':''}" data-place="${Number(p.id)}">${esc(title(p))}</a><p class="place-address">${esc(address(p))}</p><p class="place-check">${icon(p.verified?'check':'book')}${esc(p.verified?tr('გადამოწმებულია','Verified'):p.accessibilitySource||tr('ბაზაში არსებული ინფორმაცია','Recorded information'))}${p.accessibilityCheckedAt?' · '+esc(p.accessibilityCheckedAt):''}</p><p class="place-features">${esc(featureText(p))}</p><a class="place-more" href="/place-v2.php?id=${Number(p.id)}${en?'&lang=en':''}" data-place="${Number(p.id)}">${tr('დეტალების ნახვა','View details')} →</a></div></article>`).join(''):`<div class="empty">${tr('შესაბამისი ობიექტები ვერ მოიძებნა.','No matching places found.')}<button class="text-button" data-reset>${tr('ფილტრების გასუფთავება','Reset filters')}</button></div>`;
    $('#places').querySelectorAll('img').forEach(img=>img.onerror=function(){this.onerror=null;this.src='/images/default-project.svg';});
    $('#result-count').textContent=tr('ნაპოვნია '+results.length+' ობიექტი','Found '+results.length+' places');
    $('#saved-count').textContent=saved.length?'('+saved.length+')':'';
    $('#saved-toggle').setAttribute('aria-pressed',String(state.saved));
    $('#places-heading').textContent=state.saved?tr('შენახული ობიექტები','Saved places'):tr('აღმოაჩინე ადგილები ხელმისაწვდომობის ინფორმაციით','Explore places with accessibility information');
    $('#clear-filters').hidden=!(state.category||state.features.length||state.saved||$('#search').value);
    $('#active-filters').hidden=!(state.category||state.features.length);
    $('#active-filters').innerHTML=[state.category?categories[state.category]:'',...state.features.map(f=>featureLabels[f])].filter(Boolean).map(text=>'<span class="filter-chip">'+esc(text)+'</span>').join('');
    $('#next-places').hidden=shown.length<2;
  }
  function reset(){state.category='';state.features=[];state.saved=false;state.limit=12;$('#search').value='';render();}
  function collections(){
    const options=[{category:'cafe',icon:'cafe',name:tr('კაფეები და კვების ადგილები','Cafés and food places')},{category:'park',icon:'park',name:tr('პარკები და გარე სივრცეები','Parks and outdoor spaces')},{category:'museum',icon:'museum',name:tr('მუზეუმები და კულტურა','Museums and culture')}];
    const inCity=state.places.filter(p=>!$('#city').value||cityOf(p)===$('#city').value);
    $('#collections').innerHTML=options.map(o=>{const count=inCity.filter(p=>p.category===o.category&&(p.features||[]).includes('wheelchair')).length;return `<button class="collection" data-collection="${o.category}"><span>${icon(o.icon)}</span><span><h3>${o.name}</h3><small>${count} ${tr('ადგილი','places')}</small><p>${tr('ბაზაში მითითებულია ეტლით ხელმისაწვდომობა. გაეცანი დეტალებს ვიზიტამდე.','Recorded wheelchair access. Review details before your visit.')}</p></span></button>`;}).join('');
    const brands=[{name:tr('ვენდისი',"Wendy’s"),id:"wendys",query:"Wendy"},{name:tr('სპარი','SPAR'),id:'spar',query:'SPAR'},{name:tr('თიბისი','TBC'),id:'tbc',query:'TBC'},{name:tr('საქართველოს ბანკი','Bank of Georgia'),id:'bog',query:'Bank of Georgia'},{name:tr('პსპ','PSP'),id:'psp',query:'PSP'},{name:tr('ავერსი','Aversi'),id:'aversi',query:'Aversi'},{name:tr('ჯიპისი','GPC'),id:'gpc',query:'GPC'},{name:tr('გუდვილი','Goodwill'),id:'goodwill',query:'Goodwill'}].filter(b=>inCity.some(p=>(p.titleEN||'').toLowerCase().includes(b.query.toLowerCase())));
    $('#brands').innerHTML=brands.map(b=>`<button class="brand-item" data-brand="${esc(b.query)}"><span class="brand-avatar"><img src="/assets/brands/${b.id}.${['spar','goodwill'].includes(b.id)?'svg':'png'}" alt="" loading="lazy"></span><small>${esc(b.name)}</small></button>`).join('')||'<p>'+tr('ამ ქალაქში ბრენდების მონაცემები ჯერ არ არის.','No brand information in this city yet.')+'</p>';
  }
  function openApp(kind,id){
    if(kind==='map'||kind==='place'){const params=new URLSearchParams();if(en)params.set('lang','en');if($('#search').value)params.set('q',$('#search').value);if($('#city').value)params.set('city',$('#city').value);if(state.category)params.set('category',state.category);if(state.features.length)params.set('features',state.features.join(','));if(kind==='place')params.set('id',id);location.href=(kind==='map'?'/search-v2.php':'/place-v2.php')+(params.size?'?'+params:'');return;}
    const labels={map:tr('რუკა','Map'),place:tr('ობიექტის დეტალები','Place details'),auth:tr('შესვლა და პროფილი','Sign in & profile'),guide:tr('როგორ მუშაობს','How it works'),companion:tr('მეგზურის მოთხოვნა','Request a companion'),volunteer:tr('მოხალისის რეჟიმი','Volunteer mode'),assistant:tr('AI მეგზური','AI guide')};
    const params=new URLSearchParams({view:kind});if(en)params.set('lang','en');if(kind==='place'&&id)params.set('place',id);
    const url='/?'+params;$('#app-title').textContent=labels[kind];$('#app-full-link').href=url;$('#app-status').textContent=tr('იტვირთება…','Loading…');previousFocus=document.activeElement;$('#app-dialog').showModal();
    const frame=$('#app-frame');clearInterval(frameTimer);frame.onload=()=>{if(!$('#app-dialog').open)return;let attempts=0;frameTimer=setInterval(()=>{try{const w=frame.contentWindow;const ready=w.eval("typeof places !== 'undefined' && places.length > 0 && typeof switchDrawerView === 'function'");if(!ready){if(++attempts>120){clearInterval(frameTimer);$('#app-status').textContent=tr('ჩატვირთვა დაგვიანდა. სცადე სრულად გახსნა.','Loading is taking longer. Try opening the full page.');}return;}
      clearInterval(frameTimer);const scripts={auth:"if(typeof currentUser!=='undefined'&&currentUser?.id){openCabinetModal();}else{openAuthModal();}",guide:'openInclusiveOnboarding();',companion:'openRequestCompanionModal('+Number(id||filtered()[0]?.id||state.places[0]?.id)+');',volunteer:'toggleVolunteerMode(true);',assistant:"if(innerWidth<=768){toggleAiChat();}else{switchDrawerView('assistant');}"};if(scripts[kind])w.eval(scripts[kind]);$('#app-status').textContent='';}catch(e){clearInterval(frameTimer);$('#app-status').textContent=tr('გამოიყენე სრულად გახსნის ბმული.','Use the full-page link to continue.');}},150);};frame.src=url;
  }
  $('#app-dialog').addEventListener('close',()=>{clearInterval(frameTimer);$('#app-frame').onload=null;$('#app-frame').src='about:blank';refreshAccount();if(state.places.length)render();previousFocus?.focus();});
  document.addEventListener('click',async event=>{
    const close=event.target.closest('[data-close]');if(close){$('#'+close.dataset.close).close();return;}
    const action=event.target.closest('[data-action]');if(action){openApp(action.dataset.action);return;}
    const link=event.target.closest('[data-place]');if(link&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){event.preventDefault();openApp('place',link.dataset.place);return;}
    const save=event.target.closest('[data-save]');if(save){document.querySelectorAll('[data-save]').forEach(button=>button.disabled=true);try{const added=await window.v2SavedPlaces.toggle(user,Number(save.dataset.save));if(added===null)throw Error('save');render();notify(added?tr('ობიექტი შენახულია','Place saved'):tr('ამოღებულია შენახულებიდან','Removed from saved'));}catch(e){document.querySelectorAll('[data-save]').forEach(button=>button.disabled=false);notify(tr('შენახვა ვერ მოხერხდა','Could not save place'));}return;}
    if(event.target.closest('[data-reset]')){reset();return;}
    const collection=event.target.closest('[data-collection]');if(collection){reset();state.category=collection.dataset.collection;state.features=['wheelchair'];render();$('.explore').scrollIntoView({behavior:'smooth',block:'start'});}
    const brand=event.target.closest('[data-brand]');if(brand){reset();$('#search').value=brand.dataset.brand;render();$('.explore').scrollIntoView({behavior:'smooth',block:'start'});}
  });
  $('#open-filters').onclick=()=>{$('#category').value=state.category;document.querySelectorAll('#features input').forEach(el=>el.checked=state.features.includes(el.value));$('#filters-dialog').showModal();};
  $('#filters-form').onsubmit=event=>{event.preventDefault();state.category=$('#category').value;state.features=[...document.querySelectorAll('#features input:checked')].map(el=>el.value);state.limit=12;$('#filters-dialog').close();render();};
  $('#search-form').onsubmit=event=>{event.preventDefault();render();};let searchTimer;$('#search').oninput=()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>{state.limit=12;render();},150);};
  $('#city').onchange=()=>{state.limit=12;render();collections();};$('#clear-filters').onclick=reset;
  $('#saved-toggle').onclick=()=>{state.saved=!state.saved;state.limit=12;render();$('.explore').scrollIntoView({behavior:'smooth',block:'start'});};
  $('#all-places').onclick=()=>{state.limit=Math.min(48,filtered().length);render();$('#places').scrollLeft=0;};
  $('#next-places').onclick=()=>{const el=$('#places');if(el.scrollLeft+el.clientWidth>=el.scrollWidth-15){state.limit+=12;render();}el.scrollBy({left:el.clientWidth-50,behavior:'smooth'});};
  document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}}));
  $('#features').innerHTML=Object.entries(featureLabels).map(([key,label])=>`<label class="feature-label"><input type="checkbox" value="${key}">${icon(key==='wheelchair'?'wheelchair':'check')}<span>${label}</span></label>`).join('');
  Object.entries(categories).forEach(([key,label])=>$('#category').add(new Option(label,key)));
  function refreshAccount(){try{user=JSON.parse(localStorage.getItem('inclusivehub_user')||'null');}catch(e){user=null;}$('#account-button').textContent=user?.id?(user.full_name?.split(' ')[0]||tr('პროფილი','Profile')):tr('შესვლა','Sign in');syncSaved();}
  refreshAccount();window.addEventListener('storage',()=>{refreshAccount();if(state.places.length)render();});
  async function loadPlaces(){
    try{const [response,photoResponse]=await Promise.all([fetch('/home-v2.php?feed=places'),fetch('/api/v1/place-photos/?covers=1').catch(()=>null)]);if(!response.ok)throw Error('places');state.places=await response.json();if(photoResponse?.ok){const data=await photoResponse.json();if(data.ok)covers=data.covers||{};}
      const present=[...new Set(state.places.map(cityOf).filter(Boolean))].sort((a,b)=>a.localeCompare(b));$('#city').innerHTML='<option value="">'+tr('ყველა ქალაქი','All cities')+'</option>'+present.map(city=>'<option value="'+esc(city)+'">'+esc(en?(Object.values(cities).find(pair=>pair[0]===city)?.[1]||city):city)+'</option>').join('');$('#city').value=present.includes('თბილისი')?'თბილისი':'';render();collections();
    }catch(e){$('#places').innerHTML='<div class="empty">'+tr('ობიექტები ვერ ჩაიტვირთა.','Could not load places.')+' <button class="text-button" id="retry-places">'+tr('ხელახლა ცდა','Retry')+'</button></div>';$('#retry-places').onclick=loadPlaces;}
  }
  async function loadProjects(){if(!$('#projects'))return;try{const r=await fetch('/projects_api.php?paged=1&tab=all&limit=3');if(!r.ok)throw Error('projects');const data=await r.json();if(!data.success)throw Error('projects');const rows=data.items||[];$('#projects').innerHTML=rows.length?rows.slice(0,3).map(p=>`<a class="project-card" href="/projects-v2.php?project=${esc(p.id)}${en?'&lang=en':''}"><img src="${esc(safePhoto(p.photo_path))}" alt="" loading="lazy"><div><h3>${esc(p.title)}</h3><small>${esc(p.city)} · ${Number(p.member_count)||0} ${tr('წევრი','members')}</small><p>${esc(p.summary)}</p></div></a>`).join(''):'<p class="empty">'+tr('ღია პროექტები ჯერ არ არის.','No open projects yet.')+'</p>';$('#projects').querySelectorAll('img').forEach(img=>img.onerror=function(){this.onerror=null;this.src='/images/default-project.svg';});}catch(e){$('#projects').innerHTML='<p class="empty">'+tr('პროექტები ვერ ჩაიტვირთა.','Could not load projects.')+' <button class="text-button" id="retry-projects">'+tr('ხელახლა ცდა','Retry')+'</button></p>';$('#retry-projects').onclick=loadProjects;}}
  loadPlaces();loadProjects();
})();
