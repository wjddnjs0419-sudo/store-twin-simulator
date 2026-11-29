import { plannedDisplayEnvelopes } from './planned-displays.js';
import { frameOccluders,highGridHasPartition,highGridReturnEnvelope } from './frame-layout.js';
import { displayTargets, attachmentObstacles } from './display-placement.js';
import { footprint } from './layout.js';

import { inside } from './floor-boundary.js';

/** @param {import('./domain-types.js').Architecture} architecture
 * @param {import('./domain-types.js').Run[]} runs */
export function makeNavigation(architecture,runs,{step=.25,radius=.22}={}){
 const {boundary}=architecture;
 const minX=Math.min(...boundary.map(p=>p[0])),minZ=Math.min(...boundary.map(p=>p[1]));
 const cols=Math.ceil((Math.max(...boundary.map(p=>p[0]))-minX)/step);
 const rows=Math.ceil((Math.max(...boundary.map(p=>p[1]))-minZ)/step);
 const fixtures=runs.map(run=>({...footprint(run),id:run.id,height:run.fixedFixture?.height??(run.type==='Low Grid'?1.25:2.1)}));
 const products=displayTargets(runs).map(target=>({...target,
  bottom:target.height-target.displayHeight/2,height:target.height+target.displayHeight/2}));
 const elements=[...architecture.obstacles,...attachmentObstacles(runs),...products];
 const opticalObstacles=[...elements,...runs.flatMap((run,index)=>run.covered===undefined&&!highGridHasPartition(run)||run.type==='TG 2.0'
  ?[fixtures[index]]:frameOccluders(run))];
 const walkingObstacles=[...elements,...fixtures,...runs.flatMap(plannedDisplayEnvelopes),...runs.map(highGridReturnEnvelope).filter(Boolean)].filter(o=>(o.bottom??0)<1.8);
 const point=id=>({x:minX+(id%cols+.5)*step,z:minZ+(Math.floor(id/cols)+.5)*step});
 const walkable=new Uint8Array(cols*rows);
 const margin=radius+step/2;
 function hasClearance(x,z,clearance){
  return [-clearance,clearance].every(dx=>[-clearance,clearance].every(dz=>inside(x+dx,z+dz,boundary))) &&
   !walkingObstacles.some(o=>Math.abs(o.x-x)<=o.width/2+clearance&&Math.abs(o.z-z)<=o.depth/2+clearance);
 }
 for(let id=0;id<walkable.length;id++){
  const {x,z}=point(id);
  walkable[id]=hasClearance(x,z,margin)?1:0;
 }
 function canShift(a,b){
  const samples=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/(step/2)));
  for(let i=0;i<=samples;i++)if(!hasClearance(a.x+(b.x-a.x)*i/samples,a.z+(b.z-a.z)*i/samples,radius+step/4))return false;
  return true;
 }
 const entranceSnapRadius=.9;
 function approachClear(target,x,z){
  const steps=Math.max(1,Math.ceil(Math.hypot(x-target.x,z-target.z)/(step/2)));
  for(let i=0;i<=steps;i++){
   const px=target.x+(x-target.x)*i/steps,pz=target.z+(z-target.z)*i/steps;
   if(walkingObstacles.some(o=>Math.abs(o.x-px)<=o.width/2+radius&&Math.abs(o.z-pz)<=o.depth/2+radius))return false;
  }
  return true;
 }
 const snaps=new Map();
 function snap(target){
  if(target.blockedEntrance)return -1;
  const isEntrance=target.isEntrance===true||(architecture.entrances??[]).some(p=>p.x===target.x&&p.z===target.z);
  const key=[target.x,target.z,isEntrance,target.maxSnapDistance,target.approachFace?.id].join(',');
  if(snaps.has(key))return snaps.get(key);
  let nearest=-1,best=isEntrance?entranceSnapRadius**2:(target.maxSnapDistance??Infinity)**2;
  for(let id=0;id<walkable.length;id++)if(walkable[id]){
   const {x,z}=point(id),d=(x-target.x)**2+(z-target.z)**2;
   const face=target.approachFace;
   if(face&&(x-face.x)*face.faceX+(z-face.z)*face.faceZ<=0)continue;
   if(d<best&&(!isEntrance||approachClear(target,x,z))){best=d;nearest=id;}
  }
  snaps.set(key,nearest);return nearest;
 }
 function route(from,to){
  const start=snap(from),end=snap(to);
  if(start<0||end<0)return [];
  const parent=new Int32Array(walkable.length).fill(-1);
  const cost=new Int32Array(walkable.length).fill(-1);
  const tx=end%cols,tz=Math.floor(end/cols);
  const heuristic=(x,z)=>Math.abs(tx-x)+Math.abs(tz-z);
  const heap=[];
  const before=(a,b)=>a.f!==b.f?a.f<b.f:a.g!==b.g?a.g>b.g:a.id<b.id;
  function push(entry){
   let i=heap.length;heap.push(entry);
   while(i>0){
    const p=(i-1)>>1;
    if(before(heap[p],entry))break;
    heap[i]=heap[p];i=p;
   }
   heap[i]=entry;
  }
  function pop(){
   const root=heap[0],tail=heap.pop();
   if(!heap.length)return root;
   let i=0;
   while(i*2+1<heap.length){
    let child=i*2+1;
    if(child+1<heap.length&&before(heap[child+1],heap[child]))child++;
    if(before(tail,heap[child]))break;
    heap[i]=heap[child];i=child;
   }
   heap[i]=tail;return root;
  }
  cost[start]=0;parent[start]=start;
  push({id:start,g:0,f:heuristic(start%cols,Math.floor(start/cols))});
  while(heap.length){
   const {id,g}=pop();
   if(cost[id]!==g)continue;
   if(id===end)break;
   const x=id%cols,z=Math.floor(id/cols);
   for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
    const a=x+dx,b=z+dz,next=b*cols+a;
    if(a<0||a>=cols||b<0||b>=rows||!walkable[next]||(cost[next]>=0&&cost[next]<=g+1))continue;
    cost[next]=g+1;parent[next]=id;
    push({id:next,g:g+1,f:g+1+heuristic(a,b)});
   }
  }
  if(parent[end]<0)return [];
  const path=[point(end)];
  for(let id=end;id!==start;){id=parent[id];path.push(point(id));}
  return path.reverse();
 }
 function canSee(from,to,{eyeHeight=1.6,displayHeight=1.4}={}){
  const dx=to.x-from.x,dz=to.z-from.z;
  return !opticalObstacles.some(obstacle=>{
   if(obstacle.id&&(obstacle.id===to.id||obstacle.id===to.hostId))return false;
   let near=0,far=1;
   for(const [origin,delta,centre,width] of [[from.x,dx,obstacle.x,obstacle.width],[from.z,dz,obstacle.z,obstacle.depth]]){
    const min=centre-width/2,max=centre+width/2;
    if(Math.abs(delta)<1e-9){if(origin<min||origin>max)return false;continue;}
    const a=(min-origin)/delta,b=(max-origin)/delta;
    near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
    if(far<near)return false;
   }
   const rayY=t=>eyeHeight+(displayHeight-eyeHeight)*t;
   return near<1&&far>0&&(obstacle.height??Infinity)>=Math.min(rayY(near),rayY(far))&&
    (obstacle.bottom??0)<=Math.max(rayY(near),rayY(far));
  });
 }
 const entranceSamples=(architecture.entrances??[]).map(entry=>{
  if(!entry.span)return [entry];
  const [a,b]=entry.span;
  const segments=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.4));
  return Array.from({length:segments},(_,index)=>{
   const t=(index+.5)/segments;
   return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,isEntrance:true};
  });
 });
 const entranceApproaches=entranceSamples.map(points=>points.filter(point=>snap(point)>=0));
 function inaccessibleFloor(){
  const visited=new Uint8Array(walkable.length),queue=[];
  for(const entry of entranceApproaches.flat()){
   const start=snap(entry);
   if(visited[start])continue;
   visited[start]=1;queue.push(start);
  }
  for(let head=0;head<queue.length;head++){
   const id=queue[head],x=id%cols,z=Math.floor(id/cols);
   for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
    const a=x+dx,b=z+dz,next=b*cols+a;
    if(a<0||a>=cols||b<0||b>=rows||!walkable[next]||visited[next])continue;
    visited[next]=1;queue.push(next);
   }
  }
  const cells=[];
  for(let id=0;id<walkable.length;id++)if(walkable[id]&&!visited[id])cells.push(point(id));
  return {cells,step};
 }
 return {floorGrid:{minX,minZ,cols,rows,step,walkable},scenarioObstacles:architecture.obstacles,route,canSee,canShift,inaccessibleFloor,entranceApproaches,entranceSampleCounts:entranceSamples.map(points=>points.length),
  blockedEntrances:entranceApproaches.flatMap((points,index)=>points.length?[]:[index+1])};
}
