export function separateCustomers(positions,previous,canShift,spacing){
 if(!canShift||spacing<=0)return positions;
 const result=[];
 const prior=new Map(previous.map(point=>[point.id,point]));
 const order=[...positions.filter(p=>p.queued),...positions.filter(p=>!p.queued)];
 for(const point of order){
  const nearby=result.concat(order.slice(result.length+1));
  const clearance=candidate=>nearby.reduce((min,other)=>Math.min(min,Math.hypot(candidate.x-other.x,candidate.z-other.z)),Infinity);
  if(point.queued||clearance(point)>=spacing){result.push(point);continue;}
  let best=point,bestGap=clearance(point);
  const start=prior.get(point.id)??point;
  for(const side of [1,-1,.5,-.5]){
   const shift=spacing*side;
   const candidate={...point,x:point.x-Math.sin(point.heading)*shift,z:point.z+Math.cos(point.heading)*shift};
   const gap=clearance(candidate);
   if(gap<=bestGap||!canShift(point,candidate)||!canShift(start,candidate))continue;
   best=candidate;bestGap=gap;
   if(gap>=spacing)break;
  }
  result.push(best);
 }
 return result;
}
