/** @typedef {import('./domain-types.js').Run} Run */
const unit=run=>[Math.cos(run.rotation*Math.PI/180),Math.sin(run.rotation*Math.PI/180)];

/** @param {Run} run @param {number} afterBay @param {string} secondId */
export function splitRun(run,afterBay,secondId){
 if(run.type==='TG 2.0'||!Number.isInteger(afterBay)||afterBay<1||afterBay>=run.bays){
  throw Error('Choose a split between grid bays.');
 }
 const [ux,uz]=unit(run),bayWidth=run.width/run.bays,lm=run.moduleLM??1;
 function part(from,to,id){
  const width=(to-from)*bayWidth;
  const offset=(from+to)*bayWidth/2-run.width/2;
  const start=from*lm,end=to*lm;
  return {...run,id,width,bays:to-from,x:run.x+ux*offset,z:run.z+uz*offset,
   merchandising:run.merchandising.filter(bar=>bar.bay>from&&bar.bay<=to).map(bar=>({...bar,bay:bar.bay-from})),
   familyRanges:run.familyRanges?.filter(range=>range.from<end&&range.to>start)
    .map(range=>({...range,from:Math.max(range.from,start)-start,to:Math.min(range.to,end)-start}))};
 }
 return [part(0,afterBay,run.id),part(afterBay,run.bays,secondId)];
}

/** @param {Run} a @param {Run} b */
export function joinRuns(a,b){
 const profile=r=>JSON.stringify([r.type,r.groupId,r.zone,r.family,r.faces,r.moduleLM??1,r.covered,r.coverThicknessMm,r.coverEdgeGapMm,r.coverColor,r.faceZones??Array(r.faces).fill(r.zone)]);
 const mismatch=a.type==='TG 2.0'||profile(a)!==profile(b)||(a.rotation-b.rotation)%360!==0||
  a.bays+b.bays>40||a.width+b.width>60||Math.abs(a.depth-b.depth)>.001||
  Math.abs(a.width/a.bays-b.width/b.bays)>.001;
 if(mismatch)throw Error('Rows need matching grid, selling faces, dimensions and orientation.');
 const [ux,uz]=unit(a),dx=b.x-a.x,dz=b.z-a.z;
 const along=dx*ux+dz*uz,across=dz*ux-dx*uz;
 if(Math.abs(across)>.01||Math.abs(Math.abs(along)-(a.width+b.width)/2)>.01){
  throw Error('Align both rows end to end within 10 mm before joining.');
 }
 const [first,last]=along>0?[a,b]:[b,a];
 const width=first.width+last.width,shift=last.width/2,distance=first.bays*(first.moduleLM??1);
 return {...first,width,bays:first.bays+last.bays,x:first.x+ux*shift,z:first.z+uz*shift,
  merchandising:[...first.merchandising,...last.merchandising.map(bar=>({...bar,bay:bar.bay+first.bays}))],
  familyRanges:[...(first.familyRanges??[]),...(last.familyRanges??[]).map(range=>({...range,from:range.from+distance,to:range.to+distance}))]};
}

const highLowPairs=[['5139976','5281882'],['5312888','5281902'],['5104409','5281871'],['5312889','5281918']];

/** @param {Run} run @param {import('./domain-types.js').GridType} type */
export function replaceGridType(run,type){
 if(type===run.type)return run;
 if(type==='TG 2.0'||run.type==='TG 2.0')throw Error('Add or move TG 2.0 as a separate fixture.');
 const faces=type==='High L-Grid'?1:2;
 if(run.merchandising.some(bar=>bar.face>faces)||run.familyRanges?.some(range=>range.face>faces)){
  throw Error('Clear or move the rear-face assignments before choosing a single-sided grid.');
 }
 const fromLow=run.type==='Low Grid',toLow=type==='Low Grid';
 const oldSlots=fromLow?24:44,newSlots=toLow?24:44;
 const moduleLM=/** @type {.5|1} */ (toLow?run.moduleLM??1:1);
 const ratio=moduleLM/(run.moduleLM??1);
 const groups=new Map();
 for(const bar of run.merchandising){
  const key=bar.bay+'/'+bar.face;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(bar);
 }
 const merchandising=[...groups.values()].flatMap(bars=>{
  if(bars.length>newSlots)throw Error('The destination grid has fewer available slots than the mounted bars.');
  let previous=0;
  return bars.sort((a,b)=>a.slot-b.slot).map((bar,index)=>{
   if(bar.mount==='upright'&&!toLow)throw Error('Move the Low Grid upright shelf before replacing its frame.');
   const ideal=1+Math.round((bar.slot-1)*(newSlots-1)/(oldSlots-1));
   const slot=Math.max(previous+1,Math.min(ideal,newSlots-bars.length+index+1));
   previous=slot;
   return {...bar,slot,items:bar.items.map(item=>{
    if(bar.mount==='upright'||fromLow===toLow)return item;
    const pair=highLowPairs.find(pair=>pair[fromLow?1:0]===item.code);
    if(!pair)throw Error('No confirmed replacement for item '+item.code+'. Move it before converting the grid.');
    return {...item,code:pair[toLow?1:0]};
   })};
  });
 });
 return {...run,type,faces,moduleLM,width:run.width*ratio,
  faceZones:Array.from({length:faces},(_,index)=>run.faceZones?.[index]??run.zone),merchandising,
  familyRanges:run.familyRanges?.map(range=>({...range,from:range.from*ratio,to:range.to*ratio}))};
}
