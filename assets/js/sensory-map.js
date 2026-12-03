/* Roads and observed environment overlays, started on first enable. */
export function installSensoryLayer({S,mapRef,color,level,groups,matches,venueEstimate}){
 function applyLayer(){const m=mapRef();if(!m?.isStyleLoaded())return;const style=m.getStyle();const before=style.layers.find(l=>l.source==='places-src')?.id;
  const roads=style.layers.find(l=>l['source-layer']==='road'&&l.type==='line');
  if(roads&&!m.getLayer('imv-sensory-roads'))m.addLayer({id:'imv-sensory-roads',type:'line',source:roads.source,'source-layer':'road',minzoom:9,filter:['in',['get','class'],['literal',['motorway','trunk','primary','secondary','tertiary','street','street_limited','pedestrian','path','service']]],layout:{visibility:S.enabled?'visible':'none','line-cap':'round','line-join':'round'},paint:{'line-color':['match',['get','class'],['motorway','trunk','primary'],color[3],['secondary','tertiary'],color[2],color[1]],'line-width':['interpolate',['linear'],['zoom'],9,3,13,['match',['get','class'],['motorway','trunk','primary'],28,['secondary','tertiary'],19,9],16,['match',['get','class'],['motorway','trunk','primary'],66,['secondary','tertiary'],44,20],19,100],'line-opacity':.65,'line-blur':3}},before);
  const parks=style.layers.find(l=>l['source-layer']==='landuse'&&l.type==='fill');
  if(parks&&!m.getLayer('imv-sensory-parks'))m.addLayer({id:'imv-sensory-parks',type:'fill',source:parks.source,'source-layer':'landuse',filter:['in',['get','class'],['literal',['park','wood','grass','national_park']]],layout:{visibility:S.enabled?'visible':'none'},paint:{'fill-color':color[1],'fill-opacity':.23}},before);
  for(const id of ['imv-sensory-roads','imv-sensory-parks'])if(m.getLayer(id))m.setLayoutProperty(id,'visibility',S.enabled&&S.roads?'visible':'none');
  const features=[];if(typeof places!=='undefined')for(const p of places){if(p.category==='parking'&&!window.imvParkingPinsEnabled)continue;for(const g of groups(p.id)){if((g.setting!=='outside'&&g.method!=='microphone')||g.day!==S.day||g.period!==S.period)continue;const val=majority(g,'noise');if(!val)continue;features.push({type:'Feature',geometry:{type:'Point',coordinates:[Number(p.lng),Number(p.lat)]},properties:{level:val==='quiet'?1:val==='moderate'?2:3,count:g.count}});break;}}
  for(const [id,location] of Object.entries(S.locations||{})){const g=groups(id).find(g=>g.day===S.day&&g.period===S.period&&(g.setting==='outside'||g.method==='microphone'));const val=g&&majority(g,'noise');if(val)features.push({type:'Feature',geometry:{type:'Point',coordinates:[location.lng,location.lat]},properties:{level:val==='quiet'?1:val==='moderate'?2:3,count:g.count}});}
  if(!m.getSource('imv-sensory-observed'))m.addSource('imv-sensory-observed',{type:'geojson',data:{type:'FeatureCollection',features}});else m.getSource('imv-sensory-observed').setData({type:'FeatureCollection',features});
  if(!m.getLayer('imv-sensory-observed'))m.addLayer({id:'imv-sensory-observed',type:'circle',source:'imv-sensory-observed',layout:{visibility:S.enabled?'visible':'none'},paint:{'circle-radius':7,'circle-color':['match',['get','level'],1,color[1],2,color[2],color[3]],'circle-stroke-width':2,'circle-stroke-color':'#fff'}},before);
  m.setLayoutProperty('imv-sensory-observed','visibility',S.enabled?'visible':'none');
  const venues=typeof places!=='undefined'?places.filter(p=>(p.category!=='parking'||window.imvParkingPinsEnabled)&&(!S.filter||matches(p))).map(p=>({type:'Feature',geometry:{type:'Point',coordinates:[Number(p.lng),Number(p.lat)]},properties:{id:p.id,level:venueEstimate(p).level}})).filter(f=>f.properties.level>0&&f.geometry.coordinates.every(Number.isFinite)):[];
  if(!m.getSource('imv-sensory-venues'))m.addSource('imv-sensory-venues',{type:'geojson',data:{type:'FeatureCollection',features:venues}});else m.getSource('imv-sensory-venues').setData({type:'FeatureCollection',features:venues});
  if(!m.getLayer('imv-sensory-venues'))m.addLayer({id:'imv-sensory-venues',type:'circle',source:'imv-sensory-venues',layout:{visibility:S.enabled&&S.venues?'visible':'none'},paint:{'circle-radius':['interpolate',['linear'],['zoom'],9,7,13,20,16,38],'circle-color':['match',['get','level'],1,color[1],2,color[2],color[3]],'circle-opacity':.62,'circle-blur':.2,'circle-stroke-width':1,'circle-stroke-color':'#fff','circle-stroke-opacity':.55}},'imv-sensory-observed');
  m.setLayoutProperty('imv-sensory-venues','visibility',S.enabled&&S.venues?'visible':'none');
 }
 function bindMap(){
  const map=mapRef();
  if(!map)return false;
  map.on('style.load',applyLayer);
  if(map.isStyleLoaded())applyLayer();
  return true;
 }
 if(!bindMap()){
  let attempts=0;
  const timer=setInterval(()=>{if(bindMap()||++attempts>=120)clearInterval(timer);},500);
 }
 return applyLayer;
}
