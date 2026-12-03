const W=1080,H=1528;
const safeText=value=>String(value??'').replace(/[\u0000-\u001f]/g,' ').trim();
export function tourOfflineModel({state,plan,places,name,city,region,en=false,clock,code='',generatedAt=new Date()}){
  const t=(ka,english)=>en?english:ka,byId=new Map(places.map(p=>[p.id,p]));
  const time=offset=>{const v=clock(state.time,offset);return v.text+(v.day?' +'+v.day+' '+t('დღე','day'):'');};
  return {en,days:plan.daysUsed||1,daily:plan.daily||[],code:safeText(code),title:safeText(state.title)||t('ჩემი ტურისტული ტური','My sightseeing tour'),date:state.date||t('თარიღი არჩეული არ არის','Date not selected'),start:state.time,generated:generatedAt.toLocaleDateString(en?'en-GB':'ka-GE'),estimated:plan.estimated,total:plan.total,distance:plan.distance,visits:plan.visits,travel:plan.travel,breaks:plan.breaks,buffer:plan.buffer,mode:state.mode,transfers:plan.transfers,remaining:plan.remaining,
    stops:state.stops.map((stop,i)=>{
      const p=byId.get(stop.id),scheduled=plan.schedule.find(s=>!s.place.isBreak&&s.place.id===stop.id),food=plan.sequence.find(s=>s.isBreak&&s.stopId===stop.id),details=p.passport?.details||{};
      let address=en?(p.addressEn||p.addressEN):(p.addressKa||p.addressGE);if(!address&&typeof p.address==='string')address=p.address;
      return {id:p.id,day:scheduled?.day||1,number:i+1,name:safeText(name(p)),location:[city(p),region(p)].filter(Boolean).map(safeText).join(' · '),address:safeText(address),coordinates:Number(p.lat).toFixed(5)+', '+Number(p.lng).toFixed(5),arrival:time(scheduled?.arrival||0),departure:time(scheduled?.departure||0),minutes:stop.minutes,breakMinutes:stop.breakMinutes||0,breakKind:stop.breakKind,food:food?safeText((en?food.name:food.nameKa)||food.name):'',toilet:food?!!food.hasToilet:null,photoSource:safeText(p.imageSource||p.images?.[0]?.source),entrance:details.entrance||'unknown',surface:details.surface||'unknown',note:safeText(details[en?'noteEn':'noteKa']).slice(0,220)};
    })};
}

// Canvas uses the site's loaded font, including Georgian; exports need no remote fonts.
export function renderTourPages(model,assets,{createCanvas=()=>document.createElement('canvas'),font='Arial, sans-serif'}={}){
  const t=(ka,en)=>model.en?en:ka,pages=[];let canvas,c,y,pageNumber=0;
  const setFont=(size,weight=400)=>{c.font=weight+' '+size+'px '+font;};
  function text(value,x,top,width,size=23,weight=400,maxLines=3,color='#702906'){
    setFont(size,weight);c.fillStyle=color;c.textBaseline='top';
    const words=safeText(value).split(/\s+/),lines=[];let line='';
    for(const word of words){
      if(c.measureText((line?line+' ':'')+word).width>width&&line){lines.push(line);line='';}
      // Split long unbroken names so coordinates/URLs cannot escape a card.
      if(c.measureText(word).width>width){for(const char of word){if(c.measureText(line+char).width>width){lines.push(line);line='';}line+=char;}}else line+=(line?' ':'')+word;
    }
    if(line)lines.push(line);
    if(lines.length>maxLines){lines.length=maxLines;while(lines.at(-1)&&c.measureText(lines.at(-1)+'…').width>width)lines[lines.length-1]=lines.at(-1).slice(0,-1);lines[lines.length-1]+='…';}
    lines.forEach((line,i)=>c.fillText(line,x,top+i*size*1.4));return lines.length*size*1.4;
  }
  function imageContain(image,x,top,width,height){const scale=Math.min(width/image.width,height/image.height);c.drawImage(image,x,top,image.width*scale,image.height*scale);}
  function newPage(first=false){
    canvas=createCanvas();canvas.width=W;canvas.height=H;c=canvas.getContext('2d');if(!c)throw Error(t('ბარათის შექმნა ვერ მოხერხდა.','Could not create the card.'));pages.push(canvas);pageNumber++;
    c.fillStyle='#ffffff';c.fillRect(0,0,W,H);imageContain(assets.logo,64,42,270,68);
    text(t('ინკლუზიური ტურიზმი','INCLUSIVE TOURISM'),650,64,366,20,600,1,'#c94a0b');
    c.fillStyle='#eaeaea';c.fillRect(64,128,952,2);
    text(t('შენახულია','Saved')+' '+model.generated,64,H-56,700,17,400,1,'#757575');text(String(pageNumber),956,H-56,60,17,600,1);
    y=158;
    if(first){
      y+=text(model.title,64,y,952,39,600,2)+15;
      text((model.code?model.code+' · ':'')+model.date+' · '+model.start+' · '+t('გაჩერებები: ','Stops: ')+model.stops.length,64,y,952,23,400,1);y+=45;
      c.fillStyle='#f5f5f5';c.fillRect(64,y,952,132);c.fillStyle='#f36721';c.fillRect(64,y,6,132);
      text(Math.round(model.total)+' '+t('წთ','min')+'   /   '+(model.distance/1000).toFixed(1)+' km',86,y+17,900,31,600,1);
      text(t('ვიზიტი','Visits')+' '+model.visits+' · '+t('გზა','Travel')+' '+model.travel+' · '+t('შესვენება','Breaks')+' '+model.breaks+' · '+t('მარაგი','Buffer')+' '+model.buffer,86,y+66,900,21,400,1);
      text(model.estimated?t('მანძილი და მგზავრობის დრო წინასწარი შეფასებაა.','Distance and travel time are preliminary estimates.'):t('გზის მონაცემები დათვლილია შენახვის მომენტისთვის.','Route data was calculated at the time of saving.'),86,y+100,900,18,400,1);y+=151;
    }
  }
  const status=value=>({yes:t('კი','Yes'),no:t('არა','No'),partial:t('ნაწილობრივ','Partial')})[value]||t('დასაზუსტებელია','Not recorded');
  const surfaces={asphalt:t('ასფალტი','Asphalt'),paved:t('მყარი საფარი','Paved'),cobblestone:t('ქვაფენილი','Cobblestone'),gravel:t('ხრეში','Gravel'),ground:t('გრუნტი','Ground')};
  newPage(true);
  let currentDay=0;
  for(const stop of model.stops){
    const dayChanged=model.days>1&&stop.day!==currentDay;
    if(y+382+(dayChanged?36:0)>H-90)newPage();
    if(dayChanged){text(t('დღე ','Day ')+stop.day,64,y,952,23,600,1,'#c94a0b');y+=36;currentDay=stop.day;}
    c.fillStyle='#f7f7f7';c.fillRect(64,y,952,358);const image=assets.photos.get(stop.id);
    if(image){c.save();c.beginPath();c.rect(80,y+16,300,224);c.clip();const scale=Math.max(300/image.width,224/image.height);c.drawImage(image,80+(300-image.width*scale)/2,y+16+(224-image.height*scale)/2,image.width*scale,image.height*scale);c.restore();}
    else{text(t('ფოტო ვერ ჩაიტვირთა','Photo unavailable'),96,y+96,270,22,400,2);}
    text(image?.offlineSource||stop.photoSource,80,y+249,300,16,400,2,'#757575');
    text(String(stop.number).padStart(2,'0')+'  /  '+stop.arrival+' – '+stop.departure,408,y+18,584,21,600,1,'#c94a0b');
    let top=y+56;top+=text(stop.name,408,top,584,29,600,2)+9;top+=text(stop.location,408,top,584,21,400,1)+7;
    top+=text(stop.address||t('ქუჩის მისამართი მითითებული არ არის.','Street address not recorded.'),408,top,584,19,400,2)+6;
    text(stop.coordinates,408,top,584,20,400,1,'#757575');
    const visit=t('ვიზიტი: ','Visit: ')+stop.minutes+' '+t('წთ','min');
    let rest=stop.breakMinutes?' · '+(stop.breakKind==='food'?t('კვება','Food'):t('დასვენება','Rest'))+': '+stop.breakMinutes+' '+t('წთ','min'):'';
    text(visit+rest,80,y+286,912,21,600,1);
    if(stop.food)text(stop.food+' · WC '+(stop.toilet?t('მითითებულია','recorded'):t('დასაზუსტებელია','not recorded')),80,y+318,912,19,400,1);
    else text(t('უსაფეხურო შესასვლელი: ','Step-free entrance: ')+status(stop.entrance)+' · '+t('საფარი: ','Surface: ')+(surfaces[stop.surface]||t('დასაზუსტებელია','Not recorded')),80,y+318,912,19,400,1);
    y+=382;
  }
  const notes=[t('ეს ბარათი ინტერნეტის გარეშეც იხსნება. მასში პირდაპირი ნავიგაცია და ცოცხალი განახლებები არ არის.','This card opens offline. It does not provide live navigation or updates.'),t('დროები გეგმაა; სამუშაო საათები და გზის მიმდინარე მდგომარეობა გადაამოწმეთ.','Times are planned; check opening hours and current route conditions.')];
  if(model.remaining<0)notes.push(t('გეგმა დროის ბიუჯეტს აჭარბებს: ','Plan exceeds the time budget by: ')+Math.abs(Math.round(model.remaining))+' '+t('წთ','min'));
  if(model.transfers)notes.push(t('ქალაქებს შორის ადაპტირებული ტრანსპორტი ცალკე შეთანხმებას საჭიროებს.','Accessible intercity transport must be arranged separately.'));
  if(assets.missing)notes.push(assets.missing+' '+t('ადგილის ფოტო ვერ ჩამოიტვირთა; ადგილზე ინფორმაცია შენარჩუნებულია.','place photos could not be downloaded; their stop details are included.'));
  if(y+370>H-90)newPage();
  text(t('მოგზაურობის ჩანაწერები','TRAVEL NOTES'),64,y,952,23,600,1,'#c94a0b');y+=41;
  for(const note of notes)y+=text(note,64,y,952,20,400,3)+13;
  text('inclusivemap.app',64,H-83,900,18,600,1,'#c94a0b');
  return pages;
}

// A single portrait card; every selected stop receives its own cell.
export function renderTourJpg(model,assets,{createCanvas=()=>document.createElement('canvas'),font='Arial, sans-serif'}={}){
  const canvas=createCanvas();canvas.width=1080;canvas.height=1920;const c=canvas.getContext('2d'),t=(ka,en)=>model.en?en:ka;
  if(!c)throw Error('export_unavailable');c.fillStyle='#fff';c.fillRect(0,0,1080,1920);
  function text(value,x,y,width,height,size=22,bold=false,color='#702906'){
    const words=safeText(value).split(/\s+/);let lines=[];
    // Fit the complete value, including long names, rather than removing stops or text.
    for(;;){c.font=(bold?'600 ':'400 ')+size+'px '+font;lines=[];let line='';
      for(const word of words){if(c.measureText((line?line+' ':'')+word).width>width&&line){lines.push(line);line='';}for(const char of (line?' ':'')+word){if(c.measureText(line+char).width>width&&line){lines.push(line);line='';}line+=char;}}
      if(line)lines.push(line);if(lines.length*size*1.28<=height||size<=9)break;size--;
    }
    c.fillStyle=color;c.textBaseline='top';lines.forEach((line,i)=>c.fillText(line,x,y+i*size*1.28));
  }
  const logo=assets.logo,scale=Math.min(280/logo.width,68/logo.height);c.drawImage(logo,48,36,logo.width*scale,logo.height*scale);
  text(t('ინკლუზიური ტურიზმი','INCLUSIVE TOURISM'),610,55,422,36,23,true,'#c94a0b');
  text(model.title,48,128,984,62,42,true);
  text((model.code?model.code+' · ':'')+model.date+' · '+model.start+' · '+t('გაჩერებები: ','Stops: ')+(model.totalStops||model.stops.length),48,204,984,38,25);
  c.fillStyle='#f5f5f5';c.fillRect(48,259,984,125);
  text(Math.round(model.total)+' '+t('წთ','min')+' / '+(model.distance/1000).toFixed(1)+' km',68,274,944,40,32,true);
  text(t('ვიზიტი','Visits')+' '+model.visits+' · '+t('გზა','Travel')+' '+model.travel+' · '+t('შესვენება','Breaks')+' '+model.breaks+' · '+t('მარაგი','Buffer')+' '+model.buffer,68,321,944,28,23);
  text(model.estimated?t('მანძილი და დრო წინასწარი შეფასებაა.','Distance and time are preliminary estimates.'):t('გზა დათვლილია შენახვის მომენტისთვის.','Route calculated at the time of saving.'),68,353,944,25,18);
  const cols=1,rows=Math.ceil(model.stops.length/cols),gap=16,top=412,bottom=1680,cw=(984-gap*(cols-1))/cols,ch=Math.min(220,(bottom-top-gap*(rows-1))/rows);
  model.stops.forEach((s,i)=>{
    const x=48+(i%cols)*(cw+gap),y=top+Math.floor(i/cols)*(ch+gap),pad=12,pw=Math.min(240,Math.max(72,(ch-59)*4/3)),ph=ch-24,tx=x+pw+24,tw=cw-pw-36;
    c.fillStyle='#f6f6f6';c.fillRect(x,y,cw,ch);const img=assets.photos.get(s.id);
    if(img){const ih=Math.max(55,ph-35),k=Math.max(pw/img.width,ih/img.height);c.save();c.beginPath();c.rect(x+pad,y+pad,pw,ih);c.clip();c.drawImage(img,x+pad+(pw-img.width*k)/2,y+pad+(ih-img.height*k)/2,img.width*k,img.height*k);c.restore();}
    else text(t('ფოტო მიუწვდომელია','Photo unavailable'),x+pad,y+pad,pw,ph-35,18);
    text(img?.offlineSource||s.photoSource,x+pad,y+ch-36,pw,28,13,false,'#757575');
    const unit=(ch-24)/8;
    text(s.number+'. '+s.arrival+' – '+s.departure,tx,y+12,tw,unit,21,true,'#c94a0b');
    text(s.name,tx,y+12+unit,tw,unit*2,cols===2?25:32,true);
    text(s.location+(s.address?' · '+s.address:''),tx,y+12+unit*3,tw,unit*1.5,21);
    text(s.coordinates,tx,y+12+unit*4.5,tw,unit,18,false,'#757575');
    text(t('ვიზიტი: ','Visit: ')+s.minutes+' '+t('წთ','min')+(s.breakMinutes?' · '+(s.breakKind==='food'?t('კვება: ','Food: '):t('დასვენება: ','Rest: '))+s.breakMinutes+' '+t('წთ','min'):''),tx,y+12+unit*5.5,tw,unit,19,true);
    const status=({yes:t('კი','yes'),no:t('არა','no'),partial:t('ნაწილობრივ','partial')})[s.entrance]||'?';
    text(s.food?s.food+' · WC '+(s.toilet?'✓':'?'):t('უსაფეხურო შესასვლელი: ','Step-free entrance: ')+status,tx,y+12+unit*6.5,tw,unit*1.5,18);
  });
  const notes=[t('შენახული ბარათი ინტერნეტის გარეშეც იხსნება. ცოცხალი ნავიგაცია არ შედის.','Saved card opens offline. Live navigation is not included.')];
  if(model.transfers)notes.push(t('ადაპტირებული საქალაქთაშორისო ტრანსპორტი ცალკე შეთანხმებას საჭიროებს.','Accessible intercity transport must be arranged separately.'));
  if(model.remaining<0)notes.push(t('დროის ბიუჯეტის გადაჭარბება: ','Time budget exceeded by: ')+Math.abs(Math.round(model.remaining))+' '+t('წთ','min'));
  if(assets.missing)notes.push(assets.missing+' '+t('ფოტო ვერ ჩაიტვირთა.','photos could not load.'));
  text(notes.join(' '),48,Math.min(1710,top+rows*(ch+gap)+14),984,112,21);
  text('inclusivemap.app',48,1850,650,32,25,true,'#c94a0b');text(model.generated,790,1853,242,30,21);
  return canvas;
}

// One portrait image per planned day; long legacy days are split into readable pages.
export function renderTourJpgPages(model,assets,options={}){
  const days=[...new Set(model.stops.map(s=>s.day||1))],pages=[];
  for(const day of days){
    const stops=model.stops.filter(s=>(s.day||1)===day),report=(model.daily||[]).find(d=>d.day===day);
    for(let i=0;i<stops.length;i+=6){
      const title=days.length>1?model.title+' · '+(model.en?'Day ':'დღე ')+day:model.title;
      const pageTitle=stops.length>6?title+' ('+(i/6+1)+'/'+Math.ceil(stops.length/6)+')':title;
      const relativeTime=value=>String(value).replace(/ \+(\d+) (.+)$/,(_,n,label)=>Number(n)>day-1?' +'+(Number(n)-day+1)+' '+label:'');
      let date=model.date;if(/^\d{4}-\d{2}-\d{2}$/.test(date)){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+day-1);date=d.toISOString().slice(0,10);}
      pages.push(renderTourJpg({...model,...report,title:pageTitle,date,totalStops:stops.length,stops:stops.slice(i,i+6).map(s=>({...s,arrival:relativeTime(s.arrival),departure:relativeTime(s.departure)}))},assets,options));
    }
  }return pages;
}

// Store already-compressed JPG files in a ZIP, avoiding multiple-download prompts.
export async function tourJpgZip(files){
  const encoder=new TextEncoder(),parts=[],central=[];let offset=0;
  const table=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
  const header=(size)=>{const bytes=new Uint8Array(size);return [bytes,new DataView(bytes.buffer)];};
  for(const file of files){
    const name=encoder.encode(file.name),bytes=new Uint8Array(await file.arrayBuffer());let crc=0xffffffff;for(const byte of bytes)crc=table[(crc^byte)&255]^(crc>>>8);crc=(crc^0xffffffff)>>>0;
    const [local,v]=header(30);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,bytes.length,true);v.setUint32(22,bytes.length,true);v.setUint16(26,name.length,true);
    parts.push(local,name,bytes);
    const [entry,c]=header(46);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(14,33,true);c.setUint32(16,crc,true);c.setUint32(20,bytes.length,true);c.setUint32(24,bytes.length,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);central.push(entry,name);offset+=30+name.length+bytes.length;
  }
  const size=central.reduce((n,b)=>n+b.length,0),[end,e]=header(22);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,size,true);e.setUint32(16,offset,true);
  return new Blob([...parts,...central,end],{type:'application/zip'});
}

export function jpegPagesToPdf(images,width=W,height=H){
  const encoder=new TextEncoder(),parts=[],offsets=[0];let length=0;
  const push=value=>{const bytes=typeof value==='string'?encoder.encode(value):value;parts.push(bytes);length+=bytes.length;};
  const object=(id,body)=>{offsets[id]=length;push(id+' 0 obj\n');push(body);push('\nendobj\n');};
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const pages=images.map((_,i)=>3+i*3),pageHeight=595.28*height/width;
  object(1,'<< /Type /Catalog /Pages 2 0 R >>');object(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+pages.map(id=>id+' 0 R').join(' ')+'] >>');
  images.forEach((bytes,i)=>{const id=pages[i];object(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 '+pageHeight.toFixed(2)+'] /Resources << /XObject << /Photo '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>');
    offsets[id+1]=length;push((id+1)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n');push(bytes);push('\nendstream\nendobj\n');
    const content='q 595.28 0 0 '+pageHeight.toFixed(2)+' 0 0 cm /Photo Do Q';object(id+2,'<< /Length '+encoder.encode(content).length+' >>\nstream\n'+content+'\nendstream');
  });
  const start=length;push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(let i=1;i<offsets.length;i++)push(String(offsets[i]).padStart(10,'0')+' 00000 n \n');push('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF');
  return new Blob(parts,{type:'application/pdf'});
}

function decodeImage(blob){return new Promise((resolve,reject)=>{const url=URL.createObjectURL(blob),image=new Image(),timer=setTimeout(()=>{URL.revokeObjectURL(url);reject(Error('image_timeout'));},10000);image.onload=()=>{clearTimeout(timer);URL.revokeObjectURL(url);resolve(image);};image.onerror=()=>{clearTimeout(timer);URL.revokeObjectURL(url);reject(Error('image_unavailable'));};image.src=url;});}
async function loadImage(url){const r=await fetch(url,{signal:AbortSignal.timeout(22000)});if(!r.ok)throw Error('image_unavailable');const image=await decodeImage(await r.blob());image.offlineSource=r.headers.get('X-Tourism-Photo-Source')||'';return image;}
const jpegBlob=canvas=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('export_unavailable')),'image/jpeg',.9));
export async function downloadOfflineTour(model,{format='pdf',font='Arial, sans-serif',progress=()=>{}}={}){
  if(!['pdf','jpg'].includes(format)||!model.stops.length)throw Error('invalid_export');
  const t=(ka,en)=>model.en?en:ka,photos=new Map();let missing=0,next=0,done=0;
  // A missing logo must never produce an unbranded export.
  let logo;try{logo=await loadImage('/images/logo-desktop-heart-20261014-opt.webp');}catch(e){throw Error(t('ლოგო ვერ ჩაიტვირთა. გადაამოწმე ინტერნეტი და სცადე თავიდან.','The logo could not load. Check your connection and retry.'));}
  await Promise.all(Array.from({length:Math.min(3,model.stops.length)},async()=>{while(next<model.stops.length){const stop=model.stops[next++];try{photos.set(stop.id,await loadImage('/tourism-offline-photo.php?id='+encodeURIComponent(stop.id)));}catch(e){missing++;}done++;progress(done,model.stops.length);}}));
  if(document.fonts){await Promise.all([document.fonts.load('400 29px '+font,'ქართული English'),document.fonts.load('600 29px '+font,'ქართული English')]);await document.fonts.ready;}
  const pages=format==='pdf'?renderTourPages(model,{logo,photos,missing},{font}):renderTourJpgPages(model,{logo,photos,missing},{font});
  try{
    const stem='inclusive-map-tour-'+(model.date.match(/^\d{4}-\d{2}-\d{2}$/)?model.date:new Date().toISOString().slice(0,10));
    const files=[];
    if(format==='pdf'){
      const images=[];for(const page of pages){images.push(new Uint8Array(await(await jpegBlob(page)).arrayBuffer()));page.width=page.height=1;}
      const blob=jpegPagesToPdf(images);files.push(new File([blob],stem+'.pdf',{type:blob.type}));
    }else{
      for(const [i,page] of pages.entries()){const blob=await jpegBlob(page);files.push(new File([blob],stem+(pages.length>1?'-'+String(i+1).padStart(2,'0'):'')+'.jpg',{type:blob.type}));page.width=page.height=1;}
    }
    if(innerWidth<=768&&navigator.canShare?.({files})){try{await navigator.share({files,title:model.title});return {missing,pages:pages.length,cancelled:false};}catch(e){if(e.name==='AbortError')return {missing,cancelled:true};}}
    const blob=files.length>1?await tourJpgZip(files):files[0],filename=files.length>1?stem+'.zip':files[0].name;
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);return {missing,pages:pages.length,cancelled:false};
  }finally{pages.forEach(page=>{page.width=page.height=1;});}

}
