import { highGridReturnEnvelope } from './frame-layout.js';
import { plannedDisplayEnvelopes } from './planned-displays.js';
import { footprint,gap,overlaps } from './layout.js';
import { withinFloor } from './floor-boundary.js';
import { attachmentObstacles,displayTargets } from './display-placement.js';

export function layoutEnvelopes(run){
 return [footprint(run),...attachmentObstacles([run]),...displayTargets([run]),...plannedDisplayEnvelopes(run),...[highGridReturnEnvelope(run)].filter(Boolean)];
}

function clearanceSegment(a,b){
 function closest(centreA,sizeA,centreB,sizeB){
  const minA=centreA-sizeA/2,maxA=centreA+sizeA/2;
  const minB=centreB-sizeB/2,maxB=centreB+sizeB/2;
  if(maxA<minB)return [maxA,minB];
  if(maxB<minA)return [minA,maxB];
  const shared=(Math.max(minA,minB)+Math.min(maxA,maxB))/2;
  return [shared,shared];
 }
 const [x1,x2]=closest(a.x,a.width,b.x,b.width);
 const [z1,z2]=closest(a.z,a.depth,b.z,b.depth);
 return [{x:x1,z:z1},{x:x2,z:z2}];
}

export function inspectLayout(runs,architecture,threshold=1.2){
 const rows=runs.map(run=>({run,shapes:layoutEnvelopes(run)}));
 const issues=[];
 for(const [index,{run,shapes}] of rows.entries()){
  if(shapes.some(shape=>!withinFloor(shape,architecture.boundary)))issues.push({kind:'outside',ids:[run.id]});
  for(const obstacle of architecture.obstacles){
   const feature=obstacle.name??obstacle.id??'fixed obstacle';
   const ids=[run.id];
   if(shapes.some(shape=>overlaps(shape,obstacle))){
    issues.push({kind:'structure',ids,feature});
    continue;
   }
   let nearest,minimum=Infinity;
   for(const shape of shapes){
    const distance=gap(shape,obstacle);
    if(distance<minimum){minimum=distance;nearest=shape;}
   }
   if(minimum>.002&&minimum<threshold){
    issues.push({kind:'gap',ids,feature,metres:minimum,segment:clearanceSegment(nearest,obstacle)});
   }
  }
  for(const other of rows.slice(index+1)){
   let minimum=Infinity,collision=false,nearest;
   for(const a of shapes)for(const b of other.shapes){
    if(overlaps(a,b))collision=true;
    const distance=gap(a,b);
    if(distance<minimum){minimum=distance;nearest=[a,b];}
   }
   const ids=[run.id,other.run.id];
   if(collision)issues.push({kind:'overlap',ids});
   else if(minimum>.002&&minimum<threshold)issues.push({kind:'gap',ids,metres:minimum,segment:clearanceSegment(...nearest)});
  }
 }
 return issues.sort((a,b)=>Number(a.kind==='gap')-Number(b.kind==='gap'));
}
