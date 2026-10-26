// Lazy route analysis. DEM values describe terrain; they do not certify a pavement or ramp.
const tiles=new Map();
function checkTerrainSignal(signal) { if(signal?.aborted)throw new DOMException('Terrain analysis cancelled','AbortError'); }
export function distance(a,b) {
  const rad=Math.PI/180,p=(b[1]-a[1])*rad,q=(b[0]-a[0])*rad;
  const h=Math.sin(p/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin(q/2)**2;
  return 6371000*2*Math.asin(Math.min(1,Math.sqrt(h)));
}
export function sampleLine(coordinates,spacing=40) {
  if(!Array.isArray(coordinates)||coordinates.length<2)return [];
  const vertices=[{coord:coordinates[0],distance:0}];
  for(let i=1;i<coordinates.length;i++)vertices.push({coord:coordinates[i],distance:vertices[i-1].distance+distance(coordinates[i-1],coordinates[i])});
  const length=vertices.at(-1).distance,step=Math.max(spacing,length/1200),samples=[];let index=1;
  const positions=[];for(let d=0;d<length;d+=step)positions.push(d);positions.push(length);
  for(const d of positions) {
    while(index<vertices.length-1&&vertices[index].distance<d)index++;
    const a=vertices[index-1],b=vertices[index],ratio=b.distance===a.distance?0:(d-a.distance)/(b.distance-a.distance);
    const coord=[a.coord[0]+(b.coord[0]-a.coord[0])*ratio,a.coord[1]+(b.coord[1]-a.coord[1])*ratio];
    const elevation=Number.isFinite(a.coord[2])&&Number.isFinite(b.coord[2])?a.coord[2]+(b.coord[2]-a.coord[2])*ratio:null;
    samples.push({coord,distance:d,elevation});
  }
  return {samples,vertices,length};
}
async function readTile(x,y,token,signal) {
  checkTerrainSignal(signal);
  const key=x+','+y;
  if(!tiles.has(key)) {
    if(tiles.size>=64)tiles.delete(tiles.keys().next().value);
    const controller=new AbortController();
    const entry={controller,users:0,pending:true,promise:null};
    const request=(async()=>{
      const timer=setTimeout(()=>controller.abort(),12000);let blob;
      try {
        const response=await fetch(`https://api.mapbox.com/v4/mapbox.terrain-rgb/13/${x}/${y}@2x.pngraw?access_token=${encodeURIComponent(token)}`,{signal:controller.signal});
        if(!response.ok)throw Error('elevation_unavailable');
        blob=await response.blob();
      } finally {clearTimeout(timer);}
      const bitmap=await createImageBitmap(blob),canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
      const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(bitmap,0,0);bitmap.close();
      return {pixels:context.getImageData(0,0,canvas.width,canvas.height).data,width:canvas.width,height:canvas.height};
    })();
    entry.promise=request;tiles.set(key,entry);
    request.then(()=>{entry.pending=false;},()=>{entry.pending=false;if(tiles.get(key)===entry)tiles.delete(key);});
  }
  const entry=tiles.get(key);entry.users++;
  return new Promise((resolve,reject)=>{
    let settled=false;
    const finish=(callback,value)=>{
      if(settled)return;settled=true;signal?.removeEventListener('abort',cancel);entry.users--;
      if(entry.pending&&!entry.users){if(tiles.get(key)===entry)tiles.delete(key);entry.controller.abort();}
      callback(value);
    };
    const cancel=()=>finish(reject,new DOMException('Terrain analysis cancelled','AbortError'));
    signal?.addEventListener('abort',cancel,{once:true});
    entry.promise.then(value=>finish(resolve,value),error=>finish(reject,error));
    if(signal?.aborted)cancel();
  });
}
export async function terrainElevations(points,token,signal) {
  checkTerrainSignal(signal);
  if(!token)return points.map(()=>null);
  const refs=points.map(point=>{
    const n=8192,xf=(point[0]+180)/360*n,yf=(1-Math.asinh(Math.tan(point[1]*Math.PI/180))/Math.PI)/2*n;
    return {x:Math.floor(xf),y:Math.floor(yf),fx:xf-Math.floor(xf),fy:yf-Math.floor(yf)};
  });
  const unique=[...new Map(refs.map(ref=>[ref.x+','+ref.y,ref])).values()],loaded=new Map();
  // Bounded downloads. Identical tiles are shared across route alternatives and walking legs.
  for(let i=0;i<unique.length;i+=4)await Promise.all(unique.slice(i,i+4).map(async ref=>{
    checkTerrainSignal(signal);
    try{loaded.set(ref.x+','+ref.y,await readTile(ref.x,ref.y,token,signal));}catch(error){checkTerrainSignal(signal);loaded.set(ref.x+','+ref.y,null);}
  }));
  checkTerrainSignal(signal);
  return refs.map(ref=>{
    const tile=loaded.get(ref.x+','+ref.y);if(!tile)return null;
    const px=Math.max(0,Math.min(tile.width-1,ref.fx*tile.width)),py=Math.max(0,Math.min(tile.height-1,ref.fy*tile.height));
    const x0=Math.floor(px),y0=Math.floor(py),x1=Math.min(x0+1,tile.width-1),y1=Math.min(y0+1,tile.height-1);
    const height=(x,y)=>{const i=(y*tile.width+x)*4;if(tile.pixels[i+3]===0)return null;return -10000+(tile.pixels[i]*65536+tile.pixels[i+1]*256+tile.pixels[i+2])*.1;};
    const values=[height(x0,y0),height(x1,y0),height(x0,y1),height(x1,y1)];if(values.some(value=>value===null||value < -500||value>9000))return null;
    const dx=px-x0,dy=py-y0;
    return values[0]*(1-dx)*(1-dy)+values[1]*dx*(1-dy)+values[2]*(1-dx)*dy+values[3]*dx*dy;
  });
}
export function measureSamples(line,heights,limit=6) {
  const {samples,vertices,length}=line;
  // Median smoothing reduces isolated DEM noise. Grade is measured over roughly 80 m.
  const smooth=heights.map((height,i)=>{
    if(!Number.isFinite(height))return null;
    const neighbours=heights.slice(Math.max(0,i-1),Math.min(heights.length,i+2));
    if(neighbours.some(value=>!Number.isFinite(value)))return height;
    const sorted=[...neighbours].sort((a,b)=>a-b);return sorted.length===3?sorted[1]:height;
  });
  let ascent=0,descent=0,maxUp=0,maxDown=0,covered=0,steepDistance=0,vertexIndex=1;
  const features=[],profile=samples.map((sample,i)=>({distance:sample.distance,elevation:smooth[i]}));
  for(let i=0;i<samples.length-1;i++) {
    const a=samples[i],b=samples[i+1],span=b.distance-a.distance;
    if(span<=0)continue;
    let grade=null;
    const left=Math.max(0,i-1),right=Math.min(samples.length-1,i+1),window=samples[right].distance-samples[left].distance;
    if(window>=30&&smooth.slice(left,right+1).every(Number.isFinite)&&Number.isFinite(smooth[i+1])) {
      grade=(smooth[right]-smooth[left])/window*100;covered+=span;
      maxUp=Math.max(maxUp,grade);maxDown=Math.max(maxDown,-grade);
      const change=smooth[i+1]-smooth[i];if(change>=.5)ascent+=change;else if(change<=-.5)descent-=change;
      if(Math.abs(grade)>=limit)steepDistance+=span;
    }
    const coordinates=[a.coord.slice(0,2)];
    while(vertexIndex<vertices.length&&vertices[vertexIndex].distance<=a.distance)vertexIndex++;
    while(vertexIndex<vertices.length&&vertices[vertexIndex].distance<b.distance)coordinates.push(vertices[vertexIndex++].coord.slice(0,2));
    coordinates.push(b.coord.slice(0,2));
    features.push({type:'Feature',geometry:{type:'LineString',coordinates},properties:{grade,level:grade===null?'unknown':Math.abs(grade)>=limit?'steep':Math.abs(grade)>=3?'moderate':'low'}});
  }
  const available=covered>0;
  return {available,length,coverage:length?covered/length:0,ascent:available?ascent:null,descent:available?descent:null,maxUp:available?maxUp:null,maxDown:available?maxDown:null,steepDistance:available?steepDistance:null,profile,features,limit};
}
export async function analyzeLine(coordinates,token,limit=6,signal) {
  checkTerrainSignal(signal);
  const line=sampleLine(coordinates);if(!line.samples)return {available:false,features:[],profile:[],coverage:0};
  const hasHeight=line.samples.every(sample=>Number.isFinite(sample.elevation));
  const heights=hasHeight?line.samples.map(sample=>sample.elevation):await terrainElevations(line.samples.map(sample=>sample.coord),token,signal);
  checkTerrainSignal(signal);
  return {...measureSamples(line,heights,limit),source:hasHeight?'openrouteservice':'Mapbox Terrain-RGB'};
}
export function normalizeOrs(feature) {
  const data=feature.properties,modifiers={0:'left',1:'right',2:'sharp left',3:'sharp right',4:'slight left',5:'slight right',12:'slight left',13:'slight right'};
  const steps=(data.segments||[]).flatMap(segment=>(segment.steps||[]).map(step=>({distance:step.distance,name:step.name||'',maneuver:{type:step.type===11?'depart':step.type===10?'arrive':step.type===7?'roundabout':modifiers[step.type]?'turn':'continue',modifier:modifiers[step.type]||'',instruction:step.instruction||''}})));
  return {geometry:feature.geometry,distance:data.summary.distance,duration:data.summary.duration,legs:[{steps}],provider:'openrouteservice'};
}
export function combine(analyses) {
  const length=analyses.reduce((sum,item)=>sum+(item.length||0),0),valid=analyses.filter(item=>item.available);
  return {available:valid.length>0,length,coverage:length?analyses.reduce((sum,item)=>sum+(item.length||0)*(item.coverage||0),0)/length:0,
    ascent:valid.length?valid.reduce((sum,item)=>sum+item.ascent,0):null,descent:valid.length?valid.reduce((sum,item)=>sum+item.descent,0):null,
    maxUp:valid.length?Math.max(...valid.map(item=>item.maxUp)):null,maxDown:valid.length?Math.max(...valid.map(item=>item.maxDown)):null,
    steepDistance:valid.length?valid.reduce((sum,item)=>sum+item.steepDistance,0):null,features:analyses.flatMap(item=>item.features),profiles:analyses.map(item=>item.profile),source:[...new Set(analyses.map(item=>item.source))].join(', ')};
}
export function summaryHtml(analysis,en=false) {
  const t=(ka,eng)=>en?eng:ka;
  if(!analysis?.available)return '<p>'+t('სიმაღლის სანდო მონაცემი ამ მონაკვეთისთვის ვერ მივიღეთ. უცნობი დახრილობა ბრტყელ გზას არ ნიშნავს.','Elevation data could not be assessed for this section. Unknown slope does not mean flat terrain.')+'</p>';
  const fmt=value=>Number(value).toFixed(1),profiles=analysis.profiles||[analysis.profile],known=profiles.flat().filter(point=>Number.isFinite(point.elevation));
  let graph='';
  if(known.length>1) {
    const min=Math.min(...known.map(point=>point.elevation)),max=Math.max(...known.map(point=>point.elevation)),range=Math.max(5,max-min),length=Math.max(1,analysis.length);let offset=0;
    const paths=profiles.map(profile=>{let path='',broken=true;for(const point of profile){if(!Number.isFinite(point.elevation)){broken=true;continue;}const x=8+(offset+point.distance)/length*304,y=72-(point.elevation-min)/range*60;path+=(broken?'M':'L')+x.toFixed(1)+' '+y.toFixed(1)+' ';broken=false;}offset+=profile.at(-1)?.distance||0;return '<path d="'+path+'"/>';}).join('');
    graph='<svg viewBox="0 0 320 84" width="100%" role="img" aria-label="'+t('სიმაღლის სავარაუდო პროფილი','Estimated elevation profile')+'"><path d="M8 74H312" stroke="#cbd5e1"/><g fill="none" stroke="#0284c7" stroke-width="2">'+paths+'</g></svg><div>'+t('სიმაღლე: ','Elevation: ')+Math.round(min)+'–'+Math.round(max)+' '+t('მ','m')+'</div>';
  }
  return '<div class="imv-terrain-stats"><span>'+t('ჯამური ასვლა','Total ascent')+'<strong>↑ '+Math.round(analysis.ascent)+' '+t('მ','m')+'</strong></span><span>'+t('ჯამური დაშვება','Total descent')+'<strong>↓ '+Math.round(analysis.descent)+' '+t('მ','m')+'</strong></span><span>'+t('მაქს. აღმართი','Max. uphill')+'<strong>≈ '+fmt(analysis.maxUp)+'%</strong></span><span>'+t('მაქს. დაღმართი','Max. downhill')+'<strong>≈ '+fmt(analysis.maxDown)+'%</strong></span></div>'+graph+
    '<p>'+t('მონაცემით დაფარულია: ','Data coverage: ')+Math.round(analysis.coverage*100)+'% · '+t('არჩეულ ზღვარზე ციცაბო მონაკვეთი: ','At or above selected slope limit: ')+Math.round(analysis.steepDistance)+' '+t('მ','m')+'</p>'+
    '<p>'+t('წყარო: ','Source: ')+(String(analysis.source).includes('openrouteservice')?'<a style="font:inherit" href="https://openrouteservice.org/" target="_blank" rel="noopener noreferrer">openrouteservice</a> · <a style="font:inherit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>':'<a style="font:inherit" href="https://www.mapbox.com/" target="_blank" rel="noopener noreferrer">Mapbox Terrain-RGB</a>')+'</p>';
}
