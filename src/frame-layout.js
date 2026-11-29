/** @param {import('./domain-types.js').Run} run */
export function frameLayout(run){
 const low=run.type==='Low Grid';
 return {height:low?1.25:2.1,slots:low?24:44,spine:run.type==='High L-Grid'?-run.depth/2+.035:0};
}

export function highGridHasPartition(run){
 return (run.type==='High L-Grid'||run.type==='High T-Grid')&&run.covered!==false;
}

export function highGridReturn(run){
 if(!highGridHasPartition(run))return null;
 const {height,spine}=frameLayout(run);
 return {x:run.width/2-(run.coverEdgeGapMm??20)/1000,z:spine+.015,depth:1,width:.016,height};
}
export function highGridReturnEnvelope(run){
 const wall=highGridReturn(run);
 if(!wall)return null;
 const angle=run.rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
 return {id:run.id,x:run.x+wall.x*c-wall.z*s,z:run.z+wall.x*s+wall.z*c,
  width:.16*Math.abs(c)+wall.depth*Math.abs(s),depth:.16*Math.abs(s)+wall.depth*Math.abs(c),height:wall.height};
}

/** @param {import('./domain-types.js').Run} run */
export function frameCoverPanels(run){
 if((!run.covered&&!highGridHasPartition(run))||run.type==='TG 2.0')return [];
 const {height,spine}=frameLayout(run),bayWidth=run.width/run.bays;
 const width=bayWidth-2*(run.coverEdgeGapMm??20)/1000;
 const depth=(run.coverThicknessMm??(highGridHasPartition(run)?16:11))/1000;
 if(width<=0)return [];
 return Array.from({length:run.bays},(_,index)=>({
  x:(index+.5)*bayWidth-run.width/2,z:spine+.015,width,depth,height:height-.12,bottom:.06
 }));
}

/** @param {import('./domain-types.js').Run} run */
export function frameOccluders(run){
 const {height,spine}=frameLayout(run);
 const angle=run.rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
 const box=(x,width,depth)=>({
  id:run.id,x:run.x+x*c-spine*s,z:run.z+x*s+spine*c,
  width:Math.abs(c)*width+Math.abs(s)*depth,depth:Math.abs(s)*width+Math.abs(c)*depth,height
 });
 const panels=frameCoverPanels(run).map(panel=>({
  ...box(panel.x,panel.width,panel.depth),
  x:run.x+panel.x*c-panel.z*s,z:run.z+panel.x*s+panel.z*c,
  height:panel.height+panel.bottom,bottom:panel.bottom
 }));
 if(highGridHasPartition(run))return [...panels,highGridReturnEnvelope(run)];
 return [...panels,...Array.from({length:run.bays+1},(_,index)=>box(run.width*(index/run.bays-.5),.035,.035))];
}
