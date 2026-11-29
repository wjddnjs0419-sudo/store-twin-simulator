import { drawAttachment } from './attachment-geometry.js';
import { visuals } from './visual-merch.js';
import catalogue from './lab-catalog.json' with { type:'json' };
const definitions=new Map(catalogue.map(item=>[item.code,item]));
export const storeBeam={size:[1,.023,.024]};
export const attachmentGauge=.005;
const nominalDepth={5104408:120,5139979:500,5433314:330,'UNVERIFIED-TG-FLAT-PEG':180};

export function localAttachments(run,bar){
 const span=run.width/run.bays,face=bar.face===2?-1:1;
 const low=run.type==='Low Grid',height=low?1.25:2.1;
 const spine=run.type==='High L-Grid'?-run.depth/2+.035:0;
 const x=span*(bar.bay-.5)-run.width/2;
 const y=.12+(height-.18)*bar.slot/(low?24:44), z=spine+face*.026;
 return {x,y,z,span,face,upright:bar.mount==='upright',front:bar.mount==='upright'?z:z+face*storeBeam.size[2]/2,items:bar.items.map(attachment=>({
  ...attachment,definition:definitions.get(attachment.code),display:visuals[attachment.visual]??(attachment.product?visuals['Product sample']:null),x:x+(attachment.offset-.5)*(span-.06),reach:(definitions.get(attachment.code)?.projectionMm??nominalDepth[attachment.code]??360)/1000
 }))};
}

export function attachmentDisplayPosition(item,y,z,face,upright){
 const shelfTorso=item.code==='5428599'&&item.visual==='Jacket torso';
 const height=item.display.size[1];
 return {x:item.x+(shelfTorso?.26:0),y:displayCentreY(y,height,upright||shelfTorso),
  z:item.definition?.kind==='u'&&item.visual?.startsWith('Hanging ')?z+face*(storeBeam.size[2]/2+item.reach):z+face*item.reach*.62};
}

export function displayTargets(runs){
 return runs.flatMap(run=>(run.merchandising??[]).flatMap((bar,barIndex)=>{
  const {items,y,z,face,upright,front}=localAttachments(run,bar);
  const rotation=run.rotation*Math.PI/180, c=Math.cos(rotation),s=Math.sin(rotation);
  return items.flatMap((item,i)=>{
   if(!item.display)return [];
   const [width,height,depth]=item.display.size;
   const local=attachmentDisplayPosition(item,y,z,face,upright);
   return [{id:run.id+':'+barIndex+':'+i,hostId:run.id,product:item.product,visual:item.visual,
    x:run.x+local.x*c-local.z*s,z:run.z+local.x*s+local.z*c,
    faceX:-s*face,faceZ:c*face,height:local.y,
    width:Math.abs(c)*width+Math.abs(s)*depth,depth:Math.abs(s)*width+Math.abs(c)*depth,displayHeight:height}];
  });
 }));
}

const envelopeCache=new Map();
function attachmentEnvelope(item){
 const key=item.code+':'+item.reach+':'+(item.widthMm??'');
 if(envelopeCache.has(key))return envelopeCache.get(key);
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 function include(low,high){
  for(let axis=0;axis<3;axis++){min[axis]=Math.min(min[axis],low[axis]);max[axis]=Math.max(max[axis],high[axis]);}
 }
 function box(x,y,z,w,h,d){
  include([x-w/2,y-h/2,z-d/2],[x+w/2,y+h/2,z+d/2]);
 }
 if(item.definition)drawAttachment(item.definition,0,0,0,item.reach,storeBeam,{
  box,rod:(a,b,r)=>include(a.map((v,i)=>Math.min(v,b[i])-r),a.map((v,i)=>Math.max(v,b[i])+r)),
  black:undefined,wood:undefined,gauge:attachmentGauge,rodScale:1,widthMm:item.widthMm
 });
 if(!Number.isFinite(min[0]))box(0,0,item.reach/2,.018,.018,item.reach);
 const envelope={center:min.map((v,i)=>(v+max[i])/2),size:max.map((v,i)=>v-min[i])};
 envelopeCache.set(key,envelope);return envelope;
}

export function attachmentObstacles(runs){
 return runs.flatMap(run=>(run.merchandising??[]).flatMap((bar,barIndex)=>{
  const {items,y,z,face,upright,front}=localAttachments(run,bar);
  const angle=run.rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  return items.map((item,i)=>{
   const {center,size}=attachmentEnvelope(item);
   const localX=item.x+face*center[0],localZ=front+face*center[2];
   return {
    id:run.id+':'+barIndex+':'+i+':mount',
    x:run.x+localX*c-localZ*s,z:run.z+localX*s+localZ*c,
    width:Math.abs(c)*size[0]+Math.abs(s)*size[2],
    depth:Math.abs(s)*size[0]+Math.abs(c)*size[2],
    bottom:y+center[1]-size[1]/2,height:y+center[1]+size[1]/2
   };
  });
 }));
}

export function displayCentreY(slotHeight,assetHeight,upright){
 return upright?slotHeight+.008+assetHeight/2:Math.max(0,slotHeight-assetHeight-.01)+assetHeight/2;
}
