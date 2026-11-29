import {hangingGarment} from './hanging-garments.js';
import {jacketTorso} from './running-mannequins.js';
import { layoutEnvelopes } from './layout-inspection.js';
import { addPlannedProducts } from './planned-products.js';
import { frameLayout,frameCoverPanels,highGridHasPartition,highGridReturn } from './frame-layout.js';
import * as T from 'three';
import { modelFor,productModelFor } from './local-models.js';
import { drawAttachment } from './attachment-geometry.js';
import { localAttachments,storeBeam,attachmentGauge,attachmentDisplayPosition } from './display-placement.js';

const geometry=new T.BoxGeometry(), round=new T.CylinderGeometry(1,1,1,10);
const plinthFinish=new T.MeshStandardMaterial({color:'#64686b',roughness:.73,metalness:.12});
const materials=new Map();
const walkPickMaterial=new T.MeshBasicMaterial({visible:false});
const q=new T.Quaternion();
export function drawPlanningRun(run,selected,colors){
 const group=new T.Group();
 group.userData.runId=run.id;
 group.position.set(run.x,0,run.z);
 const footprints=layoutEnvelopes(run);
 const color=selected?'#3868e3':run.type==='TG 2.0'?colors.TG:colors[run.zone];
 for(const [index,shape] of footprints.entries()){
  const fill=index===0?color: '#b4a28a';
  if(!materials.has(fill))materials.set(fill,new T.MeshStandardMaterial({color:fill,roughness:.85}));
  const piece=new T.Mesh(geometry,materials.get(fill));
  piece.position.set(shape.x-run.x,index===0?.10:.045,shape.z-run.z);
  piece.scale.set(shape.width,index===0?.18:.07,shape.depth);
  piece.userData.runId=run.id;
  group.add(piece);
 }
 return group;
}

export function drawRun(run,selected,colors,draw){
 const brick=run.variant==='brick';
 const group=new T.Group(), batches=new Map();
 group.userData.runId=run.id;
 group.position.set(run.x,0,run.z);group.rotation.y=-run.rotation*Math.PI/180;
 const {width:w,bays}=run;
 const d=brick?2*(run.depth-.0175):run.depth;
 if(brick)group.translateZ(run.depth/2-.0175);
 const low=run.type==='Low Grid',tg=run.type==='TG 2.0';
 const {height,slots,spine}=frameLayout(run);
 const h=brick?height/2:height;
 const partition=highGridHasPartition(run);
 const metal=selected?'#174bd4':'#364451',wire=selected?'#698aec':'#73808a';
 function instance(geometry,color,position,rotation,size){
  const key=geometry.id+':'+color;
  if(!batches.has(key))batches.set(key,{geometry,color,matrices:[]});
  batches.get(key).matrices.push(new T.Matrix4().compose(position,rotation,size));
 }
 function box(x,y,z,width,height,depth,color){
  instance(geometry,color,new T.Vector3(x,y,z),q,new T.Vector3(width,height,depth));
 }
 function rod(a,b,r,color){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start);
  const length=delta.length();if(!length)return;
  const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
  instance(round,color,start.lerp(end,.5),rotation,new T.Vector3(r,length,r));
 }
 if(run.faceZones?.length===2&&!selected&&!tg){
  box(0,.035,d/4,w,.07,d/2,colors[run.faceZones[0]]);
  box(0,.035,-d/4,w,.07,d/2,colors[run.faceZones[1]]);
 }else box(0,.035,brick?-d/4:0,w,.07,brick?d/2:d,selected?'#a6bdfc':tg?colors.TG:colors[run.zone]);

 for(let i=0;i<=bays;i++){
  const x=w*(i/bays-.5);
  if(!partition)box(x,h/2,spine,.035,h,.035,metal);
  box(x,.085,brick?-d/4:0,.045,.04,brick?d/2:d,metal);
 }
 if(!partition)for(let i=1;i<=slots;i++)box(0,.12+(h-.18)*i/slots,spine,w,.007,.007,wire);
 if(!partition)for(let i=1;i<bays*6;i++)box(-w/2+w*i/(bays*6),h/2,spine,.006,h,.006,wire);
 for(const panel of frameCoverPanels(run)){
  box(panel.x,panel.bottom+panel.height/2,panel.z,panel.width,panel.height,panel.depth,
   selected?'#8099e6':run.coverColor??(partition?wire:'#69747f'));
 }
 const returnWall=highGridReturn(run);
 if(returnWall){
  const {x,z,width,depth,height}=returnWall;
  box(x,height/2,z,width,height-.14,depth,selected?'#8099e6':run.coverColor??wire);
  for(const side of [-1,1]){
   const postZ=z+side*(depth-.08)/2;
   box(x,height/2,postZ,.045,height,.045,metal);
   box(x,.02,postZ,.16,.04,.08,metal);
  }
 }
 if(tg){
  box(0,h/2,0,w-.05,h-.14,.016,wire);
  for(const side of [-1,1]){
   for(const z of brick?[-d/2]:[-d/2,d/2])box(side*w/2,h/2,z,.035,h,.035,metal);
   box(side*w/2,h,brick?-d/4:0,.035,.035,brick?d/2:d,metal);
  }
 }
 if(brick){
  // The steel shelf sits flush over the rear half of the TG frame.
  box(0,h+.0075,-d/4,w,.015,d/2,'#788792');
  const pegWidth=w,pegDepth=.33,pegY=h*.64,section=.016;
  box(0,pegY,0,w-.035,.023,.024,metal);
  for(const side of [-1,1]){
   box(side*(pegWidth-section)/2,pegY,-pegDepth/2,section,.024,pegDepth,metal);
   box(side*(pegWidth-section)/2,pegY+.013,-.015,.036,.026,.042,metal);
  }
  box(0,pegY,-pegDepth+section/2,pegWidth,.024,section,metal);
  for(const offset of [-.33,0,.33]){
   const jacket=hangingGarment('Hanging top',true);
   const x=pegWidth*offset;
   jacket.position.set(x,pegY-.187,-pegDepth+section/2);
   jacket.rotation.y=Math.PI;
   jacket.traverse(child=>{child.userData.runId=run.id;});
   group.add(jacket);
  }
 }
 for(const bar of run.merchandising){
  const {x,y,z,span,face,upright,front,items}=localAttachments(run,bar);
  if(!upright)box(x,y,z,span-.035,storeBeam.size[1],storeBeam.size[2],metal);
  for(const item of items){
   if(item.definition){
    drawAttachment(item.definition,0,0,0,item.reach,storeBeam,{
     box:(x0,y0,z0,...rest)=>box(item.x+face*x0,y+y0,front+face*z0,...rest),
     rod:(a,b,...rest)=>rod(...[a,b].map(([x0,y0,z0])=>[item.x+face*x0,y+y0,front+face*z0]),...rest),
     black:metal,wood:'#a78358',gauge:attachmentGauge,rodScale:1,widthMm:item.widthMm
    });
   }else box(item.x,y,z+face*item.reach/2,.018,.018,item.reach,metal);
   if(item.display){
    const {size:[width,height,depth],color='#b09a85',blocks=[[0,0,1,1]]}=item.display;
    const position=attachmentDisplayPosition(item,y,z,face,upright);
    const centreY=position.y;
    if(item.visual==='Jacket torso'){
     const model=jacketTorso();
     model.position.set(position.x,centreY-height/2,position.z);
     model.rotation.y=face===-1?Math.PI:0;
     model.traverse(child=>{child.userData.runId=run.id;});
     group.add(model);
     continue;
    }
    const custom=(item.product?productModelFor(item.product,[width,height,depth]):null)??modelFor(item.visual??'Product sample');
    if(custom){
     const holder=new T.Group();holder.position.set(item.x,centreY,z+face*item.reach*.62);
     holder.scale.setScalar(custom.scale);holder.rotation.y=face===-1?Math.PI:0;
     custom.node.traverse(obj=>{obj.userData.runId=run.id;});
     holder.add(custom.node);group.add(holder);
     continue;
    }
    const garment=hangingGarment(item.visual,item.definition?.kind==='u');
    if(garment){
     garment.position.set(position.x,position.y,position.z);
     garment.rotation.y=face===-1?Math.PI:0;
     garment.traverse(child=>{child.userData.runId=run.id;});
     group.add(garment);
     continue;
    }
    for(const [dx,dy,bw,bh] of blocks)box(item.x+dx*width,centreY+dy*height,z+face*item.reach*.62,width*bw,height*bh,depth,color);
   }
  }
 }
 for(const {geometry,color,matrices} of batches.values()){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.68}));
  const mesh=new T.InstancedMesh(geometry,materials.get(color),matrices.length);
  matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.userData.runId=run.id;group.add(mesh);
  if(!selected&&Object.values(colors).includes(color)){
   // Preserve the sport colour for the plan. Eye-level views show the physical plinth finish.
   mesh.layers.set(5);
   const neutral=mesh.clone();neutral.material=plinthFinish;neutral.layers.set(6);group.add(neutral);
  }
 }
 const walkTarget=new T.Mesh(geometry,walkPickMaterial);
 walkTarget.position.y=h/2;
 walkTarget.scale.set(w,h,d);
 walkTarget.layers.set(3);
 group.add(walkTarget);
 addPlannedProducts(group,run,draw);
 return group;
}
