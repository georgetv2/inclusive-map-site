(function () {
  'use strict';
  const root = document.getElementById('drawer-view-statistics');
  if (!root) return;
  const el = id => document.getElementById('cs-' + id);
  const english = () => document.documentElement.lang === 'en' || (typeof currentLanguage !== 'undefined' && currentLanguage === 'en');
  const t = (ka, en) => english() ? en : ka;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const params = new URLSearchParams(location.search);
  const state = {region: params.get('stats_region') || '', city: params.get('stats_city') || '', category: params.get('stats_category') || '', metric: params.get('stats_metric') || 'wheelchair'};
  const features = {wheelchair:['ეტლით შესვლა','Wheelchair entrance'],ramp:['პანდუსი','Ramp'],toilet:['ადაპტირებული საპირფარეშო','Accessible restroom'],parking:['შშმპ პარკინგი','Accessible parking']};
  const categories = {cafe:['კვება','Food & drink'],bank:['ბანკები','Banks'],pharmacy:['აფთიაქები','Pharmacies'],clinic:['კლინიკები','Clinics'],dentist:['სტომატოლოგია','Dentists'],shop:['მაღაზიები','Shops'],mall:['სავაჭრო ცენტრები','Shopping centres'],hotel:['სასტუმროები','Hotels'],park:['პარკები / ბაღები','Parks / gardens'],museum:['მუზეუმები','Museums'],library:['ბიბლიოთეკები','Libraries'],metro:['მეტრო','Metro'],parking:['პარკინგი','Parking'],kids_activity:['საბავშვო აქტივობები','Children’s activities'],cinema:['კინოთეატრები','Cinemas'],theatre:['თეატრები','Theatres'],electronics:['ტექნიკა','Electronics'],entertainment:['გასართობი სივრცეები','Entertainment'],beauty:['სილამაზის სალონები','Beauty salons'],school:['სკოლები','Schools'],kindergarten:['საბავშვო ბაღები','Kindergartens'],exchange:['სავალუტო','Currency exchange'],notary:['სანოტარო','Notaries'],restaurant:['რესტორნები','Restaurants'],other:['სხვა','Other']};
  let data = null, busy = false, request = null, lastFetch = 0, wasOpen = false;
  const number = n => Number(n).toLocaleString(english() ? 'en-US' : 'ka-GE');
  const percent = (part, total) => total ? Math.round(part / total * 100) : null;
  const featureLabel = key => (features[key] || features.wheelchair)[english() ? 1 : 0];
  const categoryLabel = key => categories[key]?.[english() ? 1 : 0] || key;
  function options(id, rows, label, chosen) {
    el(id).innerHTML = `<option value="">${esc(label)}</option>` + rows.map(([key, title]) => `<option value="${esc(key)}">${esc(title)}</option>`).join('');
    if (rows.some(([key]) => key === chosen)) el(id).value = chosen;
    return el(id).value;
  }
  function fillFilters() {
    const names = new Map(data.groups.filter(g => g.region).map(g => [g.region, english() ? g.region : g.regionKa]));
    for (const g of data.tourism) if (g.region && !names.has(g.region)) names.set(g.region, g.region);
    state.region = options('region', [...names].sort((a,b) => a[1].localeCompare(b[1])), t('ყველა რეგიონი','All regions'), state.region);
    const cities = new Map(data.groups.filter(g => g.city && (!state.region || g.region === state.region)).map(g => [g.city, english() ? g.city : g.cityKa]));
    state.city = options('city', [...cities].sort((a,b) => a[1].localeCompare(b[1])), t('ყველა ქალაქი','All cities'), state.city);
    state.category = options('category', [...new Set(data.groups.map(g => g.category))].map(c => [c, categoryLabel(c)]).sort((a,b) => a[1].localeCompare(b[1])), t('ყველა კატეგორია','All categories'), state.category);
    if (!features[state.metric]) state.metric = 'wheelchair';
    el('metric').innerHTML = Object.keys(features).map(f => `<option value="${f}">${esc(featureLabel(f))}</option>`).join('');
    el('metric').value = state.metric;
  }
  const emptyTotals = () => ({count:0,verified:0,dated:0,features:Object.fromEntries(Object.keys(features).map(f => [f,{yes:0,no:0,unknown:0}]))});
  function add(total, group) {
    total.count += group.count; total.verified += group.verified; total.dated += group.dated;
    for (const f of Object.keys(features)) for (const value of ['yes','no','unknown']) total.features[f][value] += group.features[f][value];
    return total;
  }
  function selectedGroups() {
    return data.groups.filter(g => (!state.region || g.region === state.region) && (!state.city || g.city === state.city) && (!state.category || g.category === state.category));
  }
  function bar(values, total) {
    return `<div class="cs-bar" aria-hidden="true">${['yes','no','unknown'].map(value => `<span class="${value}" style="width:${total ? values[value]/total*100 : 0}%"></span>`).join('')}</div>`;
  }
  function cityRows() {
    const rows = new Map();
    for (const group of selectedGroups()) {
      if (!group.city) continue;
      if (!rows.has(group.city)) rows.set(group.city, {...emptyTotals(), city:group.city, cityKa:group.cityKa, region:group.region, regionKa:group.regionKa});
      add(rows.get(group.city), group);
    }
    return [...rows.values()].sort((a,b) => b.count-a.count || a.city.localeCompare(b.city));
  }
  function render() {
    const rows = selectedGroups(), total = rows.reduce(add, emptyTotals());
    const stat = (title, value, note) => `<article class="cs-stat"><span>${esc(title)}</span><strong>${number(value)}</strong><small>${esc(note)}</small></article>`;
    el('summary').innerHTML = stat(t('აღრიცხული ობიექტები','Recorded places'),total.count,t('არჩეულ კატალოგში','In the selected catalogue')) + stat(t('გადამოწმების ნიშნით','Marked verified'),total.verified,t('ობიექტის ჩანაწერის სტატუსი','Status of the place record')) + stat(t('დათარიღებული ჩანაწერები','Dated records'),total.dated,t('მითითებულია შემოწმების თარიღი','A check date is recorded'));
    el('scope').textContent = `${number(total.count)} ${t('ობიექტი','places')}`;
    el('features').innerHTML = Object.keys(features).map(f => {
      const values = total.features[f], p = percent(values.yes,total.count);
      return `<article class="cs-feature"><h4>${esc(featureLabel(f))}</h4><strong>${p === null ? '—' : p+'%'}</strong><small>${t('მითითებულია','recorded')}</small>${bar(values,total.count)}<small>${number(values.yes)} / ${number(total.count)} ${t('ობიექტი','places')}</small><p>${t('დაფიქსირებულია: არ არის','Recorded unavailable')}: ${number(values.no)}<br>${t('უცნობია / წინააღმდეგობრივია','Unknown / conflicting')}: ${number(values.unknown)}</p></article>`;
    }).join('');
    const comparisons = cityRows();
    el('city-list').innerHTML = comparisons.length ? `<div class="cs-city-row cs-city-heading" aria-hidden="true"><span>${t('ქალაქი / დასახლება','City / settlement')}</span><span>${t('ობიექტები','Places')}</span><span>${t('მითითებულია','Recorded')}</span><span>${t('უცნობია','Unknown')}</span></div>` + comparisons.map(city => {
      const values=city.features[state.metric],p=percent(values.yes,city.count);
      return `<article class="cs-city-row"><div><strong>${esc(english()?city.city:city.cityKa)}</strong><small>${esc(english()?city.region:city.regionKa)}</small>${bar(values,city.count)}</div><span>${number(city.count)}</span><div><strong class="cs-city-percent">${p}%</strong><small>${number(values.yes)} / ${number(city.count)}</small></div><div>${number(values.unknown)}<small>${city.count<20?t('მცირე ნიმუში','Small sample'):t('დასაზუსტებელია','Needs checking')}</small></div></article>`;
    }).join('') : `<p class="cs-empty">${t('ამ არჩევანით ქალაქის მონაცემი არ მოიძებნა. სცადე სხვა ფილტრი.','No city records match these filters. Try another selection.')}</p>`;
    const tourism = data.tourism.filter(g => (!state.city || g.city === state.city) && (!state.region || g.region === state.region)).reduce((n,g)=>n+g.count,0);
    el('context').innerHTML = `<article><h3>${t('ტურისტული კატალოგი','Tourism catalogue')}</h3><strong>${number(tourism)}</strong><p>${t('არჩეული ტერიტორიის ადგილები. ცალკე კატალოგია და ობიექტების ზემოთ მოცემულ ჯამს არ ემატება. კატეგორიის ფილტრი აქ არ მოქმედებს.','Places in the selected area. A separate catalogue, not added to the place total above. The category filter does not apply here.')}</p></article><article><h3>${t('აქტიური დადასტურებული ბარიერები','Active confirmed barriers')}</h3><strong>${data.barriers===null?'—':number(data.barriers)}</strong><p>${t('მთელ ბაზაში · ყველა ქალაქი. ქალაქებზე ზუსტი მიბმა ჯერ არ გვაქვს, ამიტომ ეს მაჩვენებელი ფილტრებით არ იცვლება.','Across the entire database · all cities. Precise city assignment is not yet available, so filters do not change this figure.')}</p></article>`;
    const missing=rows.filter(g=>!g.city).reduce((n,g)=>n+g.count,0);
    el('location-note').hidden = missing === 0;
    el('location-note').textContent = `${number(missing)} ${t('ობიექტზე ქალაქი დასაზუსტებელია. ისინი საერთო ჯამში შედის, ქალაქების შედარებაში — არა.','places have no confirmed city. They are included in the total but excluded from city comparisons.')}`;
    el('method-copy').innerHTML = [
      t('პროცენტი = დადებითი ჩანაწერების რაოდენობა ÷ არჩეული კატალოგის ობიექტები × 100. ეს არ არის ქალაქის საერთო ინკლუზიურობის ქულა ან ყველა არსებული ობიექტის აღწერა.','Percentage = positive records ÷ places in the selected catalogue × 100. This is not a city-wide inclusion score or a census of all existing places.'),
      t('„მითითებულია“ ეფუძნება ობიექტის features, accessProfile და googleAccessibility ველებს. უარყოფითად ვითვლით მხოლოდ პირდაპირ უარყოფით ჩანაწერს. ცარიელი ველი და წყაროებს შორის წინააღმდეგობა უცნობია. პანდუსი ავტომატურად ეტლით შესვლიდან არ გამოითვლება.','“Recorded” uses the features, accessProfile and googleAccessibility fields. Only explicit negative entries count as unavailable. Missing or conflicting records are unknown. A ramp is not inferred from wheelchair access.'),
      t('გადამოწმების ნიშანი და თარიღის არსებობა არ ნიშნავს, რომ ყველა პირობა ადგილზე ან ახლახან გადამოწმდა. ამჟამინდელ მდგომარეობას ვიზიტამდე გადაამოწმე.','A verification marker or recorded date does not mean every feature was checked on site or recently. Confirm current conditions before a visit.'),
      t('ქალაქი ამოიცნობა აშკარა city ველით ან მისამართის ქალაქის ნაწილით; რეგიონი — კატალოგის შესაბამისობით. უცნობი მდებარეობები ქალაქის შედარებაში არ შედის.','City is matched from an explicit city field or a city component of the address; region uses the catalogue mapping. Unknown locations are excluded from city comparisons.') + ` ${t('ამ არჩევანში ქალაქის გარეშე','Without a city in this selection')}: ${number(missing)}.`,
      t('იდენტური Google Place ID-ის მქონე ჩანაწერები ერთხელ ითვლება. ტურიზმის სარკისებრი ჩანაწერები და აშკარად სატესტოდ მონიშნული ობიექტები გამორიცხულია. ტურისტული კატალოგი ცალკე ჩანს.','Records sharing a Google Place ID count once. Tourism mirror records and explicitly marked test/demo places are excluded. The tourism catalogue is shown separately.'),
      t('შედარება დალაგებულია რაოდენობით და არ არის საუკეთესო ქალაქების რეიტინგი. 20-ზე ნაკლები ჩანაწერი მცირე ნიმუშად არის მონიშნული. მონაცემები ახლდება ხუთწუთიანი ქეშით; „განახლება“ სერვერის გამოთვლის დროს არ აჩქარებს.','Comparisons are ordered by count, not a best-city ranking. Fewer than 20 records is marked as a small sample. Data uses a five-minute cache; Refresh does not force a server recomputation.')
    ].map(p=>`<p>${esc(p)}</p>`).join('') + `<p>${t('მეთოდოლოგიის ვერსია','Method version')}: ${esc(data.methodVersion)} · ${t('გამორიცხული ჩანაწერები','Excluded records')}: ${number(data.excluded)}</p>`;
    el('export').disabled = !comparisons.length;
    el('updated').textContent = `${data.stale?t('ქეშირებული მონაცემები','Cached data'):t('მონაცემების დრო','Data as of')}: ${new Date(data.generatedAt).toLocaleString('en-GB',{timeZone:'Asia/Tbilisi',dateStyle:'short',timeStyle:'short',hourCycle:'h23'})}`;
  }
  function open() { const col=root.closest('.desktop-left-column');return root.classList.contains('active') && !col?.classList.contains('drawer-closed'); }
  async function load() {
    if (busy) return;
    busy=true;el('refresh').disabled=true;root.setAttribute('aria-busy','true');el('error').hidden=true;
    if(!data)el('updated').textContent=t('მონაცემები იტვირთება…','Loading data…');
    request=new AbortController();const timer=setTimeout(()=>request.abort(),25000);
    try {
      const response=await fetch('/city-statistics.php',{signal:request.signal,credentials:'omit'}),next=await response.json();
      if(!response.ok||!next.ok||!Array.isArray(next.groups))throw Error('unavailable');
      data=next;lastFetch=Date.now();fillFilters();render();
    } catch(error) {
      el('error').textContent=data?t('განახლება ვერ მოხერხდა. ქვემოთ ბოლო მიღებული მონაცემებია; მათი დრო მითითებულია.','Refresh failed. The last received data remains below with its timestamp.'):t('მონაცემები ვერ ჩაიტვირთა. სცადე ხელახლა „განახლების“ ღილაკით.','Data could not be loaded. Try the Refresh button.');
      el('error').hidden=false;if(!data)el('updated').textContent=t('მონაცემები მიუწვდომელია','Data unavailable');
    } finally {clearTimeout(timer);busy=false;el('refresh').disabled=false;root.removeAttribute('aria-busy');}
  }
  function sync() {
    const active=open();
    root.classList.toggle('mobile-dock-window-open',active&&innerWidth<=768);
    if(active&&!wasOpen&&(!data||Date.now()-lastFetch>300000))load();
    wasOpen=active;
    const video=root.querySelector('video'),play=active&&innerWidth>768&&!document.hidden&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
    if(play){if(!video.src)video.src=video.dataset.src;video.play().catch(()=>{});}else video.pause();
  }
  for(const id of ['region','city','category','metric'])el(id).addEventListener('change',()=>{state[id]=el(id).value;if(id==='region')state.city='';fillFilters();render();});
  el('refresh').onclick=load;
  function shareUrl() {const url=new URL(english()?'/en':'/',location.origin);url.searchParams.set('view','statistics');for(const key of Object.keys(state))if(state[key])url.searchParams.set('stats_'+key,state[key]);return url.href;}
  el('share').onclick=async()=>{try{await navigator.clipboard.writeText(shareUrl());el('share').textContent=t('დაკოპირებულია','Copied');setTimeout(()=>el('share').textContent=t('ბმულის კოპირება','Copy link'),1800);}catch(error){el('error').hidden=false;el('error').textContent=t('ბმული: ','Link: ')+shareUrl();}};
  el('export').onclick=()=>{
    const rows=[['city','region','category_filter','feature','places','recorded_yes','recorded_no','unknown','percent_of_recorded_places','generated_at','method_version'],...cityRows().map(c=>[c.city,c.region,state.category||'all',state.metric,c.count,c.features[state.metric].yes,c.features[state.metric].no,c.features[state.metric].unknown,percent(c.features[state.metric].yes,c.count),data.generatedAt,data.methodVersion])];
    const safe=value=>{let s=String(value??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
    const blob=new Blob(['\ufeff'+rows.map(row=>row.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='inclusive-map-cities-'+data.generatedAt.slice(0,10)+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
  const col=root.closest('.desktop-left-column');if(col)new MutationObserver(sync).observe(col,{attributes:true,attributeFilter:['class']});
  addEventListener('resize',sync);document.addEventListener('visibilitychange',()=>{sync();if(open()&&!document.hidden&&Date.now()-lastFetch>300000)load();});
  setInterval(()=>{if(open()&&!document.hidden&&Date.now()-lastFetch>300000)load();},60000);
  matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change',sync);
  sync();
})();
