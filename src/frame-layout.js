/** @param {import('./domain-types.js').Run} run */
export function frameLayout(run){
 const low=run.type==='Low Grid';
 return {height:low?1.25:2.1,slots:low?24:44,spine:run.type==='High L-Grid'?-run.depth/2+.035:0};
}

export function isHighGrid(run){
 return run.type==='High L-Grid'||run.type==='High T-Grid';
}

/** @param {import('./domain-types.js').Run} run */
export function highGridFeet(run){
 if(!isHighGrid(run))return [];
 const {spine}=frameLayout(run),postWidth=.034;
 const reaches=run.type==='High L-Grid'?[Math.min(.44,run.depth/2-spine)]:[-Math.min(.44,run.depth/2),Math.min(.44,run.depth/2)];
 return Array.from({length:run.bays+1},(_,bay)=>reaches.map(reach=>({
  x:run.width*(bay/run.bays-.5),spine,reach,postWidth
 }))).flat();
}

// Local-space boxes shared by the rendered base and its floor projection.
/** @param {import('./domain-types.js').Run} run */
export function frameBaseParts(run){
 if(!isHighGrid(run))return [{x:0,y:.035,z:0,width:run.width,height:.07,depth:run.depth,kind:'deck'}];
 const {spine}=frameLayout(run),span=run.width/run.bays;
 const wirePlane=run.type==='High T-Grid'?spine:spine-.024;
 const rails=Array.from({length:run.bays},(_,bay)=>({
  x:span*(bay+.5)-run.width/2,y:.09,z:wirePlane,width:span-.034,height:.038,depth:.033,kind:'rail'
 }));
 const feet=highGridFeet(run).flatMap(({x,spine,reach,postWidth})=>[
  {x,y:.039,z:spine+reach/2,width:postWidth+.012,height:.045,depth:Math.abs(reach),kind:'foot'},
  {x,y:.012,z:spine+reach-Math.sign(reach)*.028,width:.042,height:.024,depth:.046,kind:'foot'}
 ]);
 return [...rails,...feet];
}

/** @param {import('./domain-types.js').Run} run */
export function frameBaseFootprints(run){
 const angle=run.rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
 return frameBaseParts(run).map(({x,z,width,depth})=>({
  x:run.x+x*c-z*s,z:run.z+x*s+z*c,
  width:width*Math.abs(c)+depth*Math.abs(s),depth:width*Math.abs(s)+depth*Math.abs(c)
 }));
}

export function highGridHasPartition(run){
 return isHighGrid(run)&&run.covered!==false;
}

export function highGridReturn(run){
 if(!isHighGrid(run)||run.covered!==undefined)return null;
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
 if(highGridHasPartition(run)){
  const partition=highGridReturnEnvelope(run);
  return partition?[...panels,partition]:panels;
 }
 return [...panels,...Array.from({length:run.bays+1},(_,index)=>box(run.width*(index/run.bays-.5),.035,.035))];
}
