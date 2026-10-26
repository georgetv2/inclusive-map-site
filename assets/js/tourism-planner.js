export function createTourPlanner(places,facilities=[],regionOf=p=>p.region||p.city||'') {
  const durations=[10,20,30,40,50,60,90,120],breakDurations=[0,10,15,20,30,45,60],budgets=[60,120,180,240,360,480,720,...Array.from({length:10},(_,i)=>(i+1)*1440)];
  const byId=new Map(places.map(p=>[p.id,p])),foods=new Map(facilities.filter(p=>p.kind==='food').map(p=>[String(p.id),p]));
  const cities=[...new Set(places.map(p=>p.city).filter(Boolean))].sort();
  const regions=[...new Set(places.map(regionOf).filter(Boolean))].sort();
  const distance=(a,b)=>{const r=Math.PI/180,h=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lng-a.lng)*r/2)**2;return 12742000*Math.asin(Math.min(1,Math.sqrt(h)));};
  const transfer=(a,b)=>!!a.city&&!!b.city&&a.city!==b.city&&distance(a,b)>5000;
  function nearbyFood(id){const p=byId.get(id);return p?[...foods.values()].map(v=>({...v,distance:distance(p,v)})).filter(v=>v.distance<=2000).sort((a,b)=>a.distance-b.distance).slice(0,8):[];}
  function normalize(raw={}) {
    const legacyBreaks=new Map((Array.isArray(raw.breaks)?raw.breaks:[]).map(b=>[b.afterId,b]));
    const stops=(Array.isArray(raw.stops)?raw.stops:[]).filter((s,i,a)=>byId.has(s.id)&&a.findIndex(x=>x.id===s.id)===i).map(s=>{
      const b=legacyBreaks.get(s.id),rawMinutes=b?.minutes??s.breakMinutes??0,minutes=breakDurations.includes(rawMinutes)?rawMinutes:0;
      const kind=(b?.kind??s.breakKind)==='food'?'food':'rest',venue=String(b?.venueId??s.breakVenueId??'');
      return {id:s.id,minutes:durations.includes(s.minutes)?s.minutes:30,breakMinutes:minutes,breakKind:kind,breakVenueId:kind==='food'&&nearbyFood(s.id).some(p=>String(p.id)===venue)?venue:''};
    });
    const selectedRegions=Array.isArray(raw.regions)?raw.regions:(Array.isArray(raw.cities)?raw.cities:[]).map(c=>{const p=places.find(p=>p.city===c);return p?regionOf(p):'';});
    return {title:String(raw.title||'').trim().slice(0,140),stops,regions:selectedRegions.filter((r,i,a)=>regions.includes(r)&&a.indexOf(r)===i).slice(0,6),theme:['all','culture','nature','family','quiet'].includes(raw.theme)?raw.theme:'all',mode:raw.mode==='walking'?'walking':'wheelchair',limit:[3,6,10,15].includes(raw.limit)?raw.limit:6,preference:raw.preference==='shortest'?'shortest':'gentle',budget:budgets.includes(raw.budget)?raw.budget:180,date:/^\d{4}-\d{2}-\d{2}$/.test(raw.date||'')?raw.date:'',time:/^([01]\d|2[0-3]):[0-5]\d$/.test(raw.time||'')?raw.time:'10:00',cities:(Array.isArray(raw.cities)?raw.cities:[]).filter((c,i,a)=>cities.includes(c)&&a.indexOf(c)===i).slice(0,6),guideScope:raw.guideScope==='stop'?'stop':'whole',guideStop:stops.some(s=>s.id===raw.guideStop)?raw.guideStop:(stops[0]?.id||''),language:['ka','en','ru','other'].includes(raw.language)?raw.language:'ka',assistance:['wheelchair','sight','physical','social'].includes(raw.assistance)?raw.assistance:(raw.mode==='walking'?'social':'wheelchair')};
  }
  function preferences(state){state=normalize(state);return {...Object.fromEntries(['mode','limit','budget','preference','theme','regions','cities','guideScope','guideStop','language','assistance'].map(k=>[k,state[k]])),breaks:state.stops.filter(s=>s.breakMinutes).map(s=>({afterId:s.id,minutes:s.breakMinutes,kind:s.breakKind,venueId:s.breakVenueId}))};}
  const maxStops=()=>places.length;
  function nodes(state){return state.stops.flatMap(s=>{
    const p=byId.get(s.id),food=s.breakKind==='food'&&s.breakMinutes&&foods.get(s.breakVenueId);
    const main={...p,nodeId:s.id,stopId:s.id,stay:s.minutes,rest:food?0:(s.breakMinutes||0),isBreak:false};
    return food?[main,{...food,city:p.city,nodeId:'break:'+s.id,stopId:s.id,isBreak:true,stay:s.breakMinutes,rest:0}]:[main];
  });}
  function summary(state,route=null){
    const sequence=nodes(state),legs=sequence.slice(1).map((p,i)=>{
      const isTransfer=transfer(sequence[i],p),metres=distance(sequence[i],p)*(isTransfer?1.25:1.35),known=route?.legs?.[i];
      return {from:sequence[i],to:p,transfer:isTransfer,distance:known?.distance??metres,duration:known?.duration??metres/(isTransfer?12.5:state.mode==='walking'?1.1:.7),buffer:isTransfer?10:0};
    });
    const dayMode=state.budget>=1440,requestedDays=dayMode?Math.round(state.budget/1440):1,available=dayMode?requestedDays*480:state.budget;
    let elapsed=0,day=1,used=0;
    const schedule=sequence.map((p,i)=>{
      const move=i?Math.ceil(legs[i-1].duration/60)+legs[i-1].buffer:0,stay=p.stay+p.rest;
      if(dayMode&&used>0&&used+move+stay>480){day++;used=0;elapsed=(day-1)*1440;}
      elapsed+=move;const arrival=elapsed;elapsed+=stay;used+=move+stay;
      return {place:p,arrival,departure:elapsed,day};
    });
    const visits=state.stops.reduce((n,s)=>n+s.minutes,0),breaks=state.stops.reduce((n,s)=>n+(s.breakMinutes||0),0),travel=legs.reduce((n,l)=>n+Math.ceil(l.duration/60),0),buffer=legs.reduce((n,l)=>n+l.buffer,0),total=visits+breaks+travel+buffer;
    const daysUsed=schedule.length?day:0,daily=[];
    for(const [i,item] of schedule.entries()){
      let report=daily.find(d=>d.day===item.day);if(!report){report={day:item.day,visits:0,breaks:0,travel:0,buffer:0,distance:0,total:0};daily.push(report);}
      report.visits+=item.place.isBreak?0:item.place.stay;report.breaks+=item.place.rest+(item.place.isBreak?item.place.stay:0);
      if(i){report.travel+=Math.ceil(legs[i-1].duration/60);report.buffer+=legs[i-1].buffer;report.distance+=legs[i-1].distance;}
      report.total=report.visits+report.breaks+report.travel+report.buffer;
    }
    return {sequence,legs,schedule,visits,breaks,travel,buffer,total,elapsed,dayMode,requestedDays,daysUsed,daily,withinBudget:total<=available&&daysUsed<=requestedDays,distance:legs.reduce((n,l)=>n+l.distance,0),estimated:!route,transfers:legs.filter(l=>l.transfer).length,remaining:available-total};
  }

  function clock(time,offset){const [h,m]=time.split(':').map(Number),n=h*60+m+Math.ceil(offset);return {text:String(Math.floor(n/60)%24).padStart(2,'0')+':'+String(n%60).padStart(2,'0'),day:Math.floor(n/1440)};}
  function dateAt(date,offset,time){if(!date)return '';const d=new Date(date+'T12:00:00Z');if(!Number.isFinite(d.getTime()))return '';d.setUTCDate(d.getUTCDate()+clock(time,offset).day);return d.toISOString().slice(0,10);}
  const length=stops=>stops.slice(1).reduce((n,s,i)=>n+distance(byId.get(stops[i].id),byId.get(s.id)),0);
  function optimize(state){
    if(state.stops.length<3)return state.stops.slice();
    const order=[...(state.regions||[]),...state.stops.map(s=>regionOf(byId.get(s.id)))].filter((c,i,a)=>a.indexOf(c)===i),out=[];
    for(const r of order){const regional=state.stops.filter(s=>regionOf(byId.get(s.id))===r);const cityOrder=[...new Set(regional.map(s=>byId.get(s.id).city))];for(const c of cityOrder){const left=regional.filter(s=>byId.get(s.id).city===c);if(!left.length)continue;
      if(!out.length){const first=left.findIndex(s=>s.id===state.stops[0].id);out.push(left.splice(first>=0?first:0,1)[0]);}
      const group=[];let last=out.at(-1);while(left.length){left.sort((a,b)=>distance(byId.get(last.id),byId.get(a.id))-distance(byId.get(last.id),byId.get(b.id)));last=left.shift();group.push(last);}out.push(...group);
    }}
    for(let pass=0;pass<12;pass++){let improved=false;for(let i=1;i<out.length-1;i++)for(let j=i+1;j<out.length;j++){
      if(byId.get(out[i].id).city!==byId.get(out[j].id).city)continue;
      if(!out.slice(i,j+1).every(s=>byId.get(s.id).city===byId.get(out[i].id).city))continue;
      const candidate=[...out.slice(0,i),...out.slice(i,j+1).reverse(),...out.slice(j+1)];if(length(candidate)+.1<length(out)){out.splice(0,out.length,...candidate);improved=true;}
    }if(!improved)break;}return out;
  }
  function suggest(state,filtered){
    let pool=(state.regions?.length?places:filtered).filter(p=>p.accessibility==='accessible'&&!p.passport?.sourceConflict);
    const filters={culture:p=>['Cultural Monuments','Arts & Culture'].includes(p.category),nature:p=>p.category==='Natural Wonders',family:p=>p.category==='Family Attractions',quiet:p=>p.passport?.details?.quiet==='yes'};
    if(filters[state.theme])pool=pool.filter(filters[state.theme]);
    const first=pool.find(p=>p.id===state.stops[0]?.id)||pool[0];if(!first)return {error:'empty'};
    const order=state.regions?.length?state.regions:[regionOf(first)];let picked=[];
    for(const c of order){const candidates=pool.filter(p=>regionOf(p)===c);if(!candidates.length)return {error:'region',region:c};const previous=picked.length?byId.get(picked.at(-1).id):first;candidates.sort((a,b)=>distance(previous,a)-distance(previous,b));picked.push({id:candidates[0].id,minutes:30,breakMinutes:0,breakKind:'rest',breakVenueId:''});}
    if(!summary({...state,stops:picked}).withinBudget)return {error:'budget'};
    let changed=true;while(changed&&picked.length<maxStops(state)){changed=false;for(const c of order){
      const local=picked.filter(s=>regionOf(byId.get(s.id))===c),anchor=byId.get(local.at(-1).id),candidates=pool.filter(p=>regionOf(p)===c&&!picked.some(s=>s.id===p.id)&&(state.budget>=1440||distance(anchor,p)<5000)).sort((a,b)=>distance(anchor,a)-distance(anchor,b));
      for(const p of candidates){const cityIndex=picked.map(s=>byId.get(s.id).city).lastIndexOf(p.city),atIndex=cityIndex>=0?cityIndex+1:picked.map(s=>regionOf(byId.get(s.id))).lastIndexOf(c)+1,next=picked.slice();next.splice(atIndex,0,{id:p.id,minutes:30,breakMinutes:0,breakKind:'rest',breakVenueId:''});if(summary({...state,stops:next}).withinBudget){picked=next;changed=true;break;}}
      if(picked.length>=maxStops(state))break;
    }}return {stops:picked};
  }
  function passport(state){const selected=state.stops.map(s=>byId.get(s.id)),fields=['entrance','ramp','lift','toilet','parking','tactile','quiet'];return {conflicts:selected.filter(p=>p.passport?.sourceConflict).length,fields:Object.fromEntries(fields.map(k=>[k,{yes:selected.filter(p=>p.passport?.details?.[k]==='yes').length,no:selected.filter(p=>p.passport?.details?.[k]==='no').length,partial:selected.filter(p=>p.passport?.details?.[k]==='partial').length,unknown:selected.filter(p=>!['yes','no','partial'].includes(p.passport?.details?.[k])).length}])),surfaces:selected.map(p=>({id:p.id,surface:p.passport?.details?.surface||'unknown',entrance:p.passport?.details?.entrance||'unknown'}))};}
  return {normalize,preferences,nodes,summary,clock,dateAt,optimize,suggest,passport,nearbyFood,cities,regions,budgets,maxStops,distance,transfer,byId};
}
