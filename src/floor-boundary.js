export function inside(x,z,polygon){
 let hit=false;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const [ax,az]=polygon[i], [bx,bz]=polygon[j];
  if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)hit=!hit;
 }
 return hit;
}

// Plan boundaries are orthogonal. Test each region cut by a boundary vertex.
export function withinFloor(rect,polygon){
 const limits=(centre,extent,axis)=>{
  const lo=centre-extent/2+.001,hi=centre+extent/2-.001;
  const cuts=[lo,...polygon.map(v=>v[axis]).filter(v=>v>lo&&v<hi),hi].sort((a,b)=>a-b);
  return cuts.slice(1).map((v,i)=>(v+cuts[i])/2);
 };
 return limits(rect.x,rect.width,0).every(x=>limits(rect.z,rect.depth,1).every(z=>inside(x,z,polygon)));
}
