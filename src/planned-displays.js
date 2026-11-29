import { shoeReferenceAt } from './running-shoe-references.js';
import { frameLayout } from './frame-layout.js';

export function plannedDisplays(run){
 const {spine}=frameLayout(run),lmPerBay=run.moduleLM??1;
 const authored=new Set((run.merchandising??[]).filter(bar=>bar.items.some(item=>item.product||item.visual)).map(bar=>bar.face+':'+bar.bay));
 const result=[];
 for(const range of run.familyRanges??[]){
  const name=range.name.toLowerCase();
  const category=/shoes/.test(name)?'shoes':/socks|underwear/.test(name)?'socks':
   /apparel|textile|windbreaker/.test(name)?'apparel':/fitness|yoga/.test(name)?'fitness':
   /backpacks/.test(name)?'packs':/hats|beanies/.test(name)?'headwear':/gloves|accessories/.test(name)?'accessories':null;
  if(!category)continue;
  const face=range.face===2?-1:1,projection=Math.min(.30,run.depth*.31);
  const z=spine+face*(.06+projection*.5);
  const levels=category==='apparel'?[.80,1.45]:run.type==='Low Grid'?[.28,.58,.87]:[.55,.91,1.27];
  for(let bay=1;bay<=run.bays;bay++){
   if(authored.has(range.face+':'+bay))continue;
   const lm=(bay-.5)*lmPerBay;
   if(lm<range.from||lm>=range.to)continue;
   result.push({name,displayName:range.name,category,face,z,projection,bay,levels,
    x:(lm/(run.bays*lmPerBay)-.5)*run.width});
  }
 }
 return result;
}

export function plannedTargets(runs){
 return runs.flatMap(run=>{
  const angle=(run.rotation??0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  return plannedDisplays(run).flatMap((bay,index)=>bay.levels.flatMap((level,i)=>{
   const id=run.id+':family:'+index+':'+i;
   const target=(id,product,kind,localX,height)=>({
    id,hostId:run.id,product,kind,category:bay.category,
    x:run.x+localX*c-bay.z*s,z:run.z+localX*s+bay.z*c,
    faceX:-s*bay.face,faceZ:c*bay.face,height
   });
   const targets=[target(id,bay.displayName,'family',bay.x,level+(bay.category==='apparel'?0:.12))];
   for(const side of [-1,1]){
    const shoe=shoeReferenceAt(bay.displayName,bay.bay,side);
    if(shoe)targets.push(target(id+':'+shoe.code,shoe.code,'product',bay.x+side*run.width/run.bays*.21,level+.075));
   }
   return targets;
  }));
 });
}

export function plannedDisplayEnvelopes(run){
 const c=Math.abs(Math.cos(run.rotation*Math.PI/180)),s=Math.abs(Math.sin(run.rotation*Math.PI/180));
 const angle=run.rotation*Math.PI/180,bayWidth=run.width/run.bays;
 return plannedDisplays(run).map(display=>{
  const apparel=display.category==='apparel';
  const width=apparel?Math.min(.65,bayWidth*.82):Math.min(.91,bayWidth*.93);
  const depth=apparel?.07:Math.max(.18,display.projection*1.35);
  return {
   x:run.x+display.x*Math.cos(angle)-display.z*Math.sin(angle),
   z:run.z+display.x*Math.sin(angle)+display.z*Math.cos(angle),
   width:c*width+s*depth,depth:s*width+c*depth,
   bottom:Math.min(...display.levels)-(apparel?.21:.015),
   height:Math.max(...display.levels)+(apparel?.26:.34)
  };
 });
}
