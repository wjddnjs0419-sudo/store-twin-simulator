import { baseline,xScale,zScale } from './layout.js';
import { l65Architecture } from './l65-architecture.js';
import { decodeStoreProfile } from './store-profile.js';

export const traceSpan={x:431*xScale,z:403*zScale};

export function calibratedL65(id,width,depth){
 if(![width,depth].every(v=>Number.isFinite(v)&&v>=5&&v<=60))throw Error('Enter both field spans in metres (5 to 60).');
 const sx=width/traceSpan.x,sz=depth/traceSpan.z;
 function position(p){return {...p,x:p.x*sx,z:p.z*sz};}
 function block(p){return {...position(p),width:p.width*sx,depth:p.depth*sz};}
 const source=l65Architecture;
 const result={
  schema:'store-profile',version:1,id,name:'L65 · '+id,
  calibration:{source:'PDF p.2 trace and operator-entered field spans',width,depth,xPixels:431,zPixels:403},
  architecture:{
   boundary:source.boundary.map(([x,z])=>[x*sx,z*sz]),entrances:source.entrances.map(entry=>({...position(entry),span:entry.span.map(position)})),
   entryOneShare:source.entryOneShare,
   obstacles:source.obstacles.map(block),externalAreas:source.externalAreas.map(block),
   checkout:position(source.checkout),queueAnchor:position(source.queueAnchor),
   queueTurn:position(source.queueTurn),cashTills:source.cashTills.map(position),checkoutExit:position(source.checkoutExit)
  },
  baseline:baseline.map(run=>{
   const rotated=Math.abs(run.rotation%180)===90;
   return {...position(run),width:run.width*(rotated?sz:sx),depth:run.depth*(rotated?sx:sz)};
  })
 };
 return decodeStoreProfile(JSON.stringify(result));
}
