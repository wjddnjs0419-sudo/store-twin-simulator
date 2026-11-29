import { actionMannequins } from './action-mannequin-layout.js';
import {runningMannequin,mannequinMount,placeRunningMannequin,cylindricalShoeDisplay} from './running-mannequins.js';
import {createStoreInterior,contactShadow} from './store-interior.js';
import {createCustomer} from './customer-model.js';
import {checkoutQueueSlots} from './customer-simulation.js';
import {makeNavigation} from './navigation.js';
import { loadShoeProfiles } from './shoe-shapes.js';
import { localModelLibrary } from './model-storage.js';
import { zoneCells } from './l65-zone-overlay.js';
import { calibratedL65 } from './plan-calibration.js';
import { mountL65SourceCounts } from './source-counts.js';
import { decodeStoreProfile, profilePrefix } from './store-profile.js';
import { l65Architecture } from './l65-architecture.js';
import { scenarioLibrary } from './scenario-library.js';
import { mountAnalysis } from './analysis-panel.js';
import { mountFlowPreview } from './flow-preview.js';
import * as T from 'three';
import { fittingRoomAccess } from './fitting-room.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './style.css';

import {xScale,zScale,shell,baseline as l65Baseline,createScenario,footprint,validRuns} from './layout.js';
import {mountEditor} from './store-editor.js';
import {drawRun,drawPlanningRun} from './store-grid.js';
const requestedStore=new URLSearchParams(location.search).get('store');
const storeControl=document.querySelector('#store-profile');
const profileStatus=storeControl.querySelector('[role=status]');
let profile;
if(requestedStore){
 try{profile=decodeStoreProfile(localStorage.getItem(profilePrefix+requestedStore));}
 catch(e){profileStatus.textContent='Could not open saved profile. Showing the L65 store.';}
}
const storeId=profile?.id??'l65';
const models=localModelLibrary(storeId);
const architecture=profile?.architecture??l65Architecture;
const baseline=profile?.baseline??l65Baseline;
let savedProposal;
try{
 const saved=JSON.parse(localStorage.getItem(storeId+'-move-v1')??'null');
 if(validRuns(saved))savedProposal=saved;
}catch{}
const scenario=createScenario(savedProposal??baseline);
const library=scenarioLibrary({getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)},storeId);
const floorBounds=new T.Box2().setFromPoints(architecture.boundary.map(([x,z])=>new T.Vector2(x,z)));
const centre=floorBounds.getCenter(new T.Vector2()),span=floorBounds.getSize(new T.Vector2());
function saveProfile(next){
 const key=profilePrefix+next.id;
 const previous=localStorage.getItem(key);
 if(previous&&JSON.stringify(JSON.parse(previous))!==JSON.stringify(next))throw Error('This store ID already exists. Use a new ID for the revised profile.');
 localStorage.setItem(key,JSON.stringify(next));
 location.search='?store='+encodeURIComponent(next.id);
}
storeControl.querySelector('input').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
  if(file.size>10_000_000)throw Error('Store profile exceeds 10 MB.');
  saveProfile(decodeStoreProfile(await file.text()));
 }catch(error){profileStatus.textContent=error.message;}
};
const storeList=storeControl.querySelector('select');
storeList.add(new Option('L65 Cheongnyangni',''));
try{
 for(let i=0;i<localStorage.length;i++){
  const key=localStorage.key(i);
  if(!key.startsWith(profilePrefix))continue;
  try{const saved=decodeStoreProfile(localStorage.getItem(key));storeList.add(new Option(saved.name,saved.id));}catch{}
 }
}catch{}
storeList.value=profile?.id??'';
storeList.onchange=()=>{location.search=storeList.value?'?store='+encodeURIComponent(storeList.value):'';};
const calibration=document.querySelector('#calibrate-l65');
if(profile)calibration.remove();
calibration.querySelector('form').onsubmit=e=>{
 e.preventDefault();
 const fields=new FormData(e.currentTarget);
 try{saveProfile(calibratedL65(fields.get('id'),Number(fields.get('width')),Number(fields.get('depth'))));}
 catch(error){calibration.querySelector('[role=status]').textContent=error.message;}
};
if(profile){
 document.querySelector('.intro h1').textContent=profile.name;
 document.querySelector('.intro p').textContent=profile.calibration?'Planning workspace with user-entered horizontal and vertical spans.':'Planning workspace for the imported store profile.';
 document.querySelector('#l65-source').remove();
}
if(!profile)mountL65SourceCounts(document.querySelector('#l65-source'));
const scene = new T.Scene();
scene.background = new T.Color('#e9eef1');
const viewOptions = document.querySelector('#view-options');
viewOptions.addEventListener('click', () => {
 viewOptions.setAttribute('aria-expanded', String(viewOptions.getAttribute('aria-expanded') !== 'true'));
});
const viewport = document.querySelector('#viewport');
const renderer = new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(2,devicePixelRatio));
viewport.append(renderer.domElement);
const camera = new T.OrthographicCamera(-1,1,1,-1,.1,200);
camera.layers.enable(1);camera.layers.enable(2);
const controls = new OrbitControls(camera,renderer.domElement);
controls.maxPolarAngle = Math.PI*.48;
controls.minZoom=.45; controls.maxZoom=9;
const fillLight=new T.HemisphereLight(0xffffff,0xb8c5d3,2);scene.add(fillLight);
const sun = new T.DirectionalLight(0xffffff,2);sun.position.set(-10,28,13);scene.add(sun);

function layer(name, visible=true){
 const group=new T.Group();scene.add(group);group.visible=visible;
 const label=document.createElement('label');label.style.cssText='display:flex;align-items:center;gap:8px;margin:10px 0';
 const input=document.createElement('input');input.type='checkbox';input.checked=visible;input.style.cssText='width:auto;min-height:0;margin:0';
 input.onchange=()=>{group.visible=input.checked;draw();};
 label.append(input,name);document.querySelector('#layers').append(label);return group;
}
if(!profile||profile.calibration){
 sun.target.position.set(centre.x,0,centre.y);scene.add(sun.target);
 sun.position.copy(sun.target.position).add(new T.Vector3(-7,22,-5));
 const reach=Math.max(span.x,span.y)*.69;
 Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,near:.1,far:80});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
 sun.shadow.bias=-.0004;sun.shadow.normalBias=.018;sun.shadow.radius=2.5;
 sun.shadow.autoUpdate=false;
}
const original=profile?null:layer('Original drawing',false), boundary=layer('Building outline'), rooms=layer('Service areas'), fixtures=layer('Fixture rows');
if(!profile){
 const commercialZones=layer('PDF sport zone extents',false);
 for(const cell of zoneCells(architecture.boundary)){
  const mesh=new T.Mesh(new T.PlaneGeometry(cell.width,cell.depth),
   new T.MeshBasicMaterial({color:cell.color,transparent:true,opacity:.46,depthWrite:false}));
  mesh.rotation.x=-Math.PI/2;mesh.position.set(cell.x,.023,cell.z);commercialZones.add(mesh);
 }
}
const unit=new T.BoxGeometry(1,1,1),matrix=new T.Matrix4();
const geometries=new Map();
function box(group,color,x,z,w,d,h,bottom=0){
 const key=group.id+color;
 if(!geometries.has(key)) geometries.set(key,{group,color,matrices:[]});
 matrix.makeScale(w*xScale,h,d*zScale);matrix.setPosition(x*xScale,bottom+h/2,z*zScale);
 geometries.get(key).matrices.push(matrix.clone());
}

const shape=new T.Shape(architecture.boundary.map(([x,z])=>new T.Vector2(x,-z)));
const slab=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:'#fafaf9'}));slab.rotation.x=-Math.PI/2;scene.add(slab);
const planFloor=slab.material;
const interior=(!profile||profile.calibration)&&architecture.entrances[0]?.span?
 createStoreInterior(architecture,draw):null;
if(interior){scene.add(interior.group);slab.receiveShadow=true;}
if(original){
const paper=new T.Mesh(new T.PlaneGeometry(501*xScale,517*zScale),new T.MeshBasicMaterial({transparent:true,opacity:.87}));
paper.rotation.x=-Math.PI/2;paper.position.set(250.5*xScale,.015,258.5*zScale);original.add(paper);
new T.TextureLoader().load('./reference/l65-plan-p2.jpg',tex=>{tex.colorSpace=T.SRGBColorSpace;paper.material.map=tex;paper.material.needsUpdate=true;draw();},undefined,()=>{paper.visible=false;document.querySelector('#layers label').append(' (missing local file)');});
}
function outline(a,b,dashed){
 const points=[a,b].map(([x,z])=>new T.Vector3(x*xScale,.045,z*zScale));
 const line=new T.Line(new T.BufferGeometry().setFromPoints(points),dashed?new T.LineDashedMaterial({color:'#728599',dashSize:.23,gapSize:.16}):new T.LineBasicMaterial({color:'#3a4956'}));line.computeLineDistances();line.layers.set(5);boundary.add(line);
}
if(!profile){
for(let i=0;i<shell.length;i++){
 if(i!==5)outline(shell[i],shell[(i+1)%shell.length],[0,4,7].includes(i));
}
// East-side door symbols indicate locations; exact jambs are unverified.
for(const [start,end] of [[292,331],[362,399],[430,463]])outline([476,start],[476,end],true);
}else{
 for(let i=0;i<architecture.boundary.length;i++){
  const points=[architecture.boundary[i],architecture.boundary[(i+1)%architecture.boundary.length]];
  outline(...points.map(([x,z])=>[x/xScale,z/zScale]),false);
 }
}
const checks=layer(profile?'Entrances':'Aisle estimates & entrances',true);
function planLabel(x,z,text,group=checks,labelWidth=2.65,labelHeight=.23){
 const canvas=document.createElement('canvas');
 canvas.width=512;canvas.height=100;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#233950';ctx.fillRect(0,0,512,100);
 ctx.fillStyle='white';ctx.font='bold 50px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,50,488);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:false}));
 sprite.position.set(x*xScale,labelHeight,z*zScale);sprite.scale.set(labelWidth,.42,1);sprite.renderOrder=2;sprite.layers.set(5);group.add(sprite);
}
function aisle(x1,z1,x2,z2){
 const a=new T.Vector3(x1*xScale,.15,z1*zScale), b=new T.Vector3(x2*xScale,.15,z2*zScale);
 const tick=new T.Vector3(b.z-a.z,0,a.x-b.x).normalize().multiplyScalar(.12);
 const points=[a,b,...[a,b].flatMap(p=>[p.clone().sub(tick),p.clone().add(tick)])];
 checks.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:'#234571'})));
 planLabel((x1+x2)/2,(z1+z2)/2-8,'≈ '+a.distanceTo(b).toFixed(1)+' m');
}
if(!profile){
aisle(125,365,175,365);
aisle(404,311,404,351);
}
architecture.entrances.forEach((entry,i)=>{
 if(entry.span){
  const points=entry.span.map(point=>new T.Vector3(point.x,.19,point.z));
  checks.add(new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:'#2563eb'})));
 }
 planLabel(entry.x/xScale,entry.z/zScale,entry.name??'Entry '+(i+1));
});
checks.traverse(part=>part.layers.set(5));
original?.traverse(part=>part.layers.set(5));
camera.layers.enable(5);
const fittingDoors=new Map(),fixedModels=new Map();
for(const feature of [...architecture.obstacles,...(architecture.externalAreas??[])]){
 const layer=new T.Group();
 (feature.kind==='structure'?boundary:rooms).add(layer);
 if(architecture.obstacles.includes(feature))fixedModels.set(feature.id,{feature,layer});
 const x=feature.x/xScale,z=feature.z/zScale,w=feature.width/xScale,d=feature.depth/zScale;
 if(['cash-1','cash-2','staff','fitting-1','fitting-2'].includes(feature.id)){
  planLabel(x,z,feature.name,rooms,Math.min(1.8,feature.width),feature.height+.14);
 }
 if(feature.id?.startsWith('cash-')||feature.id==='cash'){
  box(layer,'#82817a',x,z,w,d,feature.height*.10);
  box(layer,feature.color??'#c6ac70',x,z,w*.94,d*.94,feature.height*.84,feature.height*.10);
  box(layer,'#f2e1a6',x,z,w,d,feature.height*.06,feature.height*.94);
  box(layer,'#233044',x+w*.16,z,w*.13,d*.40,.23,feature.height);
  if(feature.id==='cash-1'||feature.id==='cash-2'){
   const cashier=createCustomer(feature.id==='cash-1'?0:1,{staff:true});
   cashier.pose(feature.x+feature.width/2+.38,feature.z,Math.PI,0,false);
   layer.add(cashier.group);
  }
 }else if(feature.id==='hiking-mannequin'){
  box(layer,'#69745e',x,z,w,d,.035);
  const mannequin=createCustomer(2,{hiking:true});
  const entrance=architecture.entrances[1];
  mannequin.pose(feature.x+.07,feature.z,Math.atan2(entrance.z-feature.z,entrance.x-feature.x-.07),0,false);
  mannequin.group.position.y=.035;
  layer.add(mannequin.group);
 }else if(feature.id==='running-shoe-podium'||feature.id==='hiking-shoe-podium'){
  const stand=cylindricalShoeDisplay(Math.min(feature.width,feature.depth)/2,feature.height);
  stand.position.set(feature.x,0,feature.z);layer.add(stand);
 }else if(feature.id==='brick'){
  box(layer,feature.color,x,z-d/4,w,d/2,feature.height-.024);
  box(layer,'#a57e6a',x,z+d/4,w,d/2,feature.height-.024);
  for(const target of actionMannequins(feature,architecture.entrances[0])){
   const figure=runningMannequin(target.female);
   placeRunningMannequin(figure,target.female,target.x,feature.height,target.z,target.facing);
   layer.add(mannequinMount(feature.x,feature.height,target.z,target.x),figure);
  }
 }else if(feature.id==='staff'){
  box(layer,feature.color,x,z,w,d,feature.height);
  if(!profile||profile.calibration){
   const doorZ=z-d/2+d*(8.5/70);
   const doorX=x-w/2;
   box(layer,'#596775',doorX-.32,doorZ,.64,d*(15/70),2.15);
   box(layer,'#80909d',doorX-.43,doorZ,.22,d*(12.5/70),2.04,.05);
   box(layer,'#d8dfe4',doorX-.59,doorZ+d*(4/70),.24,1.75,.045,1.03);
  }
 }else if(feature.id==='clothing-return-bin'){
  const width=feature.width,depth=feature.depth,height=feature.height;
  const drop=.18,wall=.028,deck=Math.hypot(depth,drop);
  box(layer,feature.color,x,z,w,d,height-drop);
  const bin=new T.Group();
  bin.position.set(feature.x,0,feature.z);layer.add(bin);
  const dark=new T.MeshStandardMaterial({color:feature.color,roughness:.66});
  for(const side of [-1,1]){
   const outline=new T.Shape();
   outline.moveTo(-depth/2,height-drop);outline.lineTo(depth/2,height-drop);
   outline.lineTo(-depth/2,height);outline.closePath();
   const end=new T.Mesh(new T.ShapeGeometry(outline),dark);
   end.material.side=T.DoubleSide;end.rotation.y=-Math.PI/2;
   end.position.x=side*(width-wall)/2;bin.add(end);
  }
  const panel=new T.Shape();
  panel.moveTo(-width/2,-deck/2);panel.lineTo(width/2,-deck/2);
  panel.lineTo(width/2,deck/2);panel.lineTo(-width/2,deck/2);panel.closePath();
  for(const side of [-1,1]){
   const opening=new T.Path();
   opening.absellipse(side*width*.25,0,width*.17,deck*.18,0,Math.PI*2,true);
   panel.holes.push(opening);
  }
  const lid=new T.Mesh(new T.ExtrudeGeometry(panel,{depth:.014,bevelEnabled:false}),
   new T.MeshStandardMaterial({color:'#284fbb',roughness:.58}));
  lid.rotation.x=-Math.PI/2+Math.atan2(drop,depth);
  lid.position.y=height-drop/2;bin.add(lid);
  const label=document.createElement('canvas');label.width=512;label.height=256;
  const ink=label.getContext('2d');ink.fillStyle='#21242a';ink.fillRect(0,0,512,256);
  ink.fillStyle='#fff';ink.textAlign='center';ink.font='bold 43px sans-serif';
  ink.fillText('Clothes & hangers',256,105);ink.font='30px sans-serif';ink.fillText('Return here',256,162);
  const texture=new T.CanvasTexture(label);texture.colorSpace=T.SRGBColorSpace;
  const notice=new T.Mesh(new T.PlaneGeometry(width*.86,width*.43),new T.MeshBasicMaterial({map:texture}));
  notice.position.set(0,height*.55,depth/2+.002);bin.add(notice);
 }else if(feature.id?.startsWith('fitting-')){
  const {front,doorWidth}=fittingRoomAccess(feature);
  const panel='#b6c3c9',wall=.055,sideWidth=(feature.width-doorWidth)/2;
  const doorHeight=Math.min(2,feature.height-.10);
  box(layer,panel,x,z-d/2,w,wall/zScale,feature.height);
  for(const side of [-1,1]){
   box(layer,panel,x+side*(w-wall/xScale)/2,z,wall/xScale,d,feature.height);
   box(layer,panel,x+side*(w+doorWidth/xScale)/4,front/zScale,
    sideWidth/xScale,wall/zScale,feature.height);
  }
  box(layer,panel,x,front/zScale,doorWidth/xScale,wall/zScale,feature.height-doorHeight,doorHeight);
  box(layer,'#f0e4c3',x,z,w,d,.018);
  const hinge=new T.Group();
  hinge.position.set(feature.x-doorWidth/2,0,front);
  const door=new T.Mesh(unit,new T.MeshStandardMaterial({color:'#697880',roughness:.85}));
  door.position.set(doorWidth/2,doorHeight/2,0);door.scale.set(doorWidth-.018,doorHeight-.035,.04);
  const handle=new T.Mesh(unit,new T.MeshStandardMaterial({color:'#dce2e2',roughness:.45}));
  handle.position.set(doorWidth-.15,doorHeight*.53,.04);handle.scale.set(.10,.025,.065);
  hinge.add(door,handle);layer.add(hinge);fittingDoors.set(feature.id,hinge);
 }else if(feature.id?.startsWith('dump-')){
  const iron='#303336',rim=feature.height,tray=.12,tube=.022;
  const tx=tube/xScale,tz=tube/zScale;
  // Placeholder stock for simulation. The traced plan establishes the bins only.
  for(const [offset,color] of [[-.25,'#bd8360'],[0,'#697e90'],[.25,'#667b66']]){
   box(layer,color,x,z+d*offset,w*.62,d*.19,.14,rim-tray+.018);
  }
  const legX=(w-tx)/2,legZ=(d-tz)/2;
  box(layer,'#3b3e40',x,z,w,d,.018,rim-tray);
  for(const side of [-1,1]){
   for(const end of [-1,1]){
    box(layer,iron,x+side*legX,z+end*legZ,tx,tz,rim-tray);
   }
   // Thin tray panels with separate steel rims.
   box(layer,iron,x,z+side*legZ,w,.012/zScale,tray,rim-tray);
   box(layer,iron,x+side*legX,z,.012/xScale,d,tray,rim-tray);
   box(layer,iron,x,z+side*legZ,w,tz,tube,rim-tube);
   box(layer,iron,x+side*legX,z,tx,d,tube,rim-tube);
   box(layer,iron,x,z+side*legZ,w,tz,tube,.055);
   box(layer,iron,x+side*legX,z,tx,d,tube,.055);
  }
 }else box(layer,feature.color??'#677683',x,z,w,d,feature.height);
}
const colors={Running:'#cb8187',Hiking:'#71a593',Seasonal:'#638fc8','Fitness & HSA':'#b076b4',TG:'#479ba4'};
for(const [name,color] of Object.entries(colors)){
 const p=document.createElement('p');p.className='muted';p.style.margin='5px 0';const icon=document.createElement('span');icon.style.cssText='display:inline-block;width:12px;height:12px;margin-right:8px;background:'+color;p.append(icon,name);document.querySelector('#legend').append(p);
}
function updateFittingDoors(openings){
 for(const [id,door] of fittingDoors)door.rotation.y=(openings.get(id)??0)*Math.PI*.55;
}
for(const {group,color,matrices} of geometries.values()){
 const mesh=new T.InstancedMesh(unit,new T.MeshStandardMaterial({color,roughness:.83}),matrices.length);
 matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
}
const queueLayer=layer('Checkout queue positions',false);
const queueMarker=new T.CircleGeometry(.105,16).rotateX(-Math.PI/2);
const queueInk=new T.MeshBasicMaterial({color:'#366e9e'});
let queueRuns,queueSpacing;
function updateQueue(runs,spacing){
 if(queueRuns===runs&&queueSpacing===spacing)return;
 queueRuns=runs;queueSpacing=spacing;
 queueLayer.clear();
 if(!architecture.checkout)return;
 const slots=checkoutQueueSlots(makeNavigation(architecture,runs),architecture.checkout,architecture.queueAnchor,spacing,architecture.queueTurn);
 for(const [index,point] of slots.entries()){
  const marker=new T.Mesh(queueMarker,queueInk);
  marker.position.set(point.x,.085,point.z);
  if(index===0)marker.scale.setScalar(1.45);
  queueLayer.add(marker);
 }
}
const eyeCamera=new T.PerspectiveCamera(67,1,.12,100);
eyeCamera.layers.enable(1);
const entranceCamera=new T.PerspectiveCamera(49,1,.08,110);
entranceCamera.layers.enable(1);entranceCamera.layers.enable(2);entranceCamera.layers.enable(4);entranceCamera.layers.enable(6);
const entranceButton=document.querySelector('#entrance-view');
entranceButton.hidden=!interior;
let entranceView=false,customerView=false, customer=null;
const walkCamera=new T.PerspectiveCamera(67,1,.12,100);
walkCamera.layers.enable(1);
const walkButton=document.querySelector('#walk'),walkControls=document.querySelector('#walk-controls');
const walkActor=createCustomer(0),walkPosition=new T.Vector3();
scene.add(walkActor.group);walkActor.group.visible=false;
const walkPerspective=document.querySelector('#walk-perspective');
let firstPerson=false;
const walkStatus=document.querySelector('#walk-status');
const canvas=renderer.domElement;
canvas.tabIndex=0;
canvas.setAttribute('aria-label','Store layout');
let walking=false, heading=0, pitch=0, walkLook=null, walkRuns, walkNavigation;
const getCamera=()=>entranceView?entranceCamera:walking?walkCamera:customerView&&customer?eyeCamera:camera;
let walkTravel=0,walkWeight=0,actorHeading=0,walkFrame=0;
const walkRendered=new T.Vector3();
function orientWalk(){
 const forward=new T.Vector3(Math.cos(heading),0,Math.sin(heading));
 walkActor.group.visible=walking&&!firstPerson;
 walkActor.pose(walkRendered.x,walkRendered.z,walkWeight?actorHeading:heading,performance.now()/1000,walkWeight,{distance:walkTravel});
 if(firstPerson){
  walkCamera.position.copy(walkRendered).add(new T.Vector3(0,1.6,0));
  walkCamera.lookAt(walkCamera.position.clone().addScaledVector(forward,Math.cos(pitch)).add(new T.Vector3(0,Math.sin(pitch),0)));
 }else{
  const elevation=T.MathUtils.clamp(.56-pitch,.22,1.14);
  const target=walkRendered.clone().add(new T.Vector3(0,1.15,0));
  walkCamera.position.copy(target).addScaledVector(forward,-3.8*Math.cos(elevation));
  walkCamera.position.y+=3.8*Math.sin(elevation);
  if(interior&&renderStyle.value==='realistic')walkCamera.position.y=Math.min(2.68,walkCamera.position.y);
  const offset=walkCamera.position.clone().sub(target);
  const sight=new T.Ray(target,offset.clone().normalize());
  let distance=offset.length();
  for(const obstacle of [...architecture.obstacles,...activeRuns.map(run=>({...footprint(run),height:run.fixedFixture?.height??(run.type==='Low Grid'?1.25:2.1)}))]){
   const box=new T.Box3(
    new T.Vector3(obstacle.x-obstacle.width/2,obstacle.bottom??0,obstacle.z-obstacle.depth/2),
    new T.Vector3(obstacle.x+obstacle.width/2,obstacle.height??2.7,obstacle.z+obstacle.depth/2));
   const hit=sight.intersectBox(box,new T.Vector3());
   if(hit)distance=Math.min(distance,Math.max(.35,hit.distanceTo(target)-.18));
  }
  sight.at(distance,walkCamera.position);
  walkCamera.lookAt(target.addScaledVector(forward,.8));
 }
 walkCamera.updateMatrixWorld();
 draw();
}
walkPerspective.onclick=()=>{
 firstPerson=!firstPerson;
 walkPerspective.textContent=firstPerson?'Third person':'First person';
 document.querySelector('#mode').textContent=firstPerson?'Eye-level editor':'Third-person editor';
 orientWalk();
 canvas.focus({preventScroll:true});
};
function navigationForWalk(){
 if(walkRuns!==activeRuns){walkRuns=activeRuns;walkNavigation=makeNavigation(architecture,activeRuns);}
 return walkNavigation;
}
function setWalking(enabled){
 cancelAnimationFrame(walkFrame);walkWeight=0;walkRendered.copy(walkPosition);
 walking=enabled;
 walkActor.group.visible=enabled&&!firstPerson;
 walkControls.hidden=!enabled;
 if(enabled)canvas.setAttribute('aria-describedby','walk-help');
 else canvas.removeAttribute('aria-describedby');
 controls.enabled=!enabled&&!customerView;
 walkLook=null;
}
function moveWalk(code){
 const direction={KeyW:[1,0],ArrowUp:[1,0],KeyS:[-1,0],ArrowDown:[-1,0],KeyA:[0,-1],ArrowLeft:[0,-1],KeyD:[0,1],ArrowRight:[0,1]}[code];
 if(!walking||!direction)return false;
 const [forward,right]=direction, from=walkPosition;
 const step=.25;
 const to={x:from.x+(Math.cos(heading)*forward-Math.sin(heading)*right)*step,z:from.z+(Math.sin(heading)*forward+Math.cos(heading)*right)*step};
 if(navigationForWalk().canShift(from,to)){
  cancelAnimationFrame(walkFrame);
  const start=walkRendered.clone(),started=performance.now(),travelStart=walkTravel;
  from.set(to.x,0,to.z);walkStatus.textContent='';
  const distance=start.distanceTo(from),duration=Math.max(100,distance/1.4*1000);
  actorHeading=Math.atan2(from.z-start.z,from.x-start.x);
  function advance(now){
   const t=Math.min(1,(now-started)/duration);
   walkRendered.lerpVectors(start,from,t);walkTravel=travelStart+t*distance;
   walkWeight=Math.min(1,(1-t)*5);
   orientWalk();
   if(t<1)walkFrame=requestAnimationFrame(advance);
  }
  walkFrame=requestAnimationFrame(advance);
 }else walkStatus.textContent='Path blocked. Try another direction.';
 return true;
}
canvas.addEventListener('keydown',event=>{if(!walkLook&&moveWalk(event.code))event.preventDefault();});
for(const button of walkControls.querySelectorAll('[data-walk]'))button.onclick=()=>moveWalk(button.dataset.walk);
canvas.addEventListener('pointerdown',event=>{
 if(!walking||!event.isPrimary||event.defaultPrevented||event.button!==0||walkLook)return;
 walkLook={id:event.pointerId,x:event.clientX,y:event.clientY};
 canvas.focus({preventScroll:true});
 canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove',event=>{
 if(walkLook?.id!==event.pointerId)return;
 heading-=(event.clientX-walkLook.x)*.006;
 pitch=T.MathUtils.clamp(pitch+(event.clientY-walkLook.y)*.006,-1.1,1.1);
 Object.assign(walkLook,{x:event.clientX,y:event.clientY});
 orientWalk();
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,event=>{
 if(walkLook?.id===event.pointerId)walkLook=null;
});
function updateCustomer(point){
 customer=point;
 if(point){
  const height=point.eyeHeight??1.6;
  eyeCamera.position.set(point.x,height,point.z);
  eyeCamera.lookAt(point.x+Math.cos(point.heading)*5,height-.08,point.z+Math.sin(point.heading)*5);
 }
}
const renderStyle=document.querySelector('#render-style');
const compareButton=document.querySelector('#compare-layouts');
const compareLabels=document.querySelector('#comparison-labels');
const accessOverlay=new T.Group();
scene.add(accessOverlay);
const baselineFixtures=new T.Group();
scene.add(baselineFixtures);
baselineFixtures.visible=false;
let comparing=false;
const planBackground=scene.background,interiorBackground=new T.Color('#c7c6bd');
let lastAppearance;
function draw(){
 const view=getCamera();
 const realistic=Boolean(interior)&&renderStyle.value==='realistic';
 const immersive=realistic&&view.isPerspectiveCamera;
 const finishedFloor=realistic&&(immersive||!plan);
 const appearance=Number(immersive)*2+Number(finishedFloor);
 if(appearance!==lastAppearance){
  lastAppearance=appearance;
  if(interior)interior.group.visible=immersive;
  renderer.shadowMap.enabled=immersive;sun.castShadow=immersive;
  if(immersive)sun.shadow.needsUpdate=true;
  slab.material=finishedFloor?interior.floorMaterial:planFloor;
  for(const cam of [walkCamera,eyeCamera]){
   if(immersive){cam.layers.disable(5);cam.layers.enable(4);cam.layers.enable(6);}
   else{cam.layers.enable(5);cam.layers.disable(4);cam.layers.disable(6);}
  }
  if(finishedFloor)camera.layers.enable(4);else camera.layers.disable(4);
  scene.background=immersive?interiorBackground:planBackground;
  fillLight.intensity=immersive?1.28:2;sun.intensity=immersive?.93:2;
  renderer.toneMapping=immersive?T.ACESFilmicToneMapping:T.NoToneMapping;
 }
 if(!comparing){renderer.render(scene,getCamera());return;}
 const {x:width,y:height}=renderer.getSize(new T.Vector2()),middle=Math.floor(width/2);
 if(!middle||!height)return;
 const showFixtures=fixtures.visible,showAccess=accessOverlay.visible,showQueue=queueLayer.visible;
 queueLayer.visible=false;
 accessOverlay.visible=false;
 renderer.setScissorTest(true);
 for(const [isBaseline,left,right] of [[true,0,middle],[false,middle,width]]){
  fixtures.visible=showFixtures&&!isBaseline;
  baselineFixtures.visible=showFixtures&&isBaseline;
  renderer.setViewport(left,0,right-left,height);renderer.setScissor(left,0,right-left,height);
  renderer.render(scene,camera);
 }
 fixtures.visible=showFixtures;baselineFixtures.visible=false;accessOverlay.visible=showAccess;queueLayer.visible=showQueue;
 renderer.setScissorTest(false);renderer.setViewport(0,0,width,height);
}
let plan=true;
const planButton=document.querySelector('#top');
const orbitButton=document.querySelector('#orbit');
const customerButton=document.querySelector('#customer-view');
function syncCameraButtons(){
 const overview=!entranceView&&!walking&&!customerView;
 for(const [button,active] of [[planButton,overview&&plan],[orbitButton,overview&&!plan],[entranceButton,entranceView],[walkButton,walking],[customerButton,customerView]]){
  button.setAttribute('aria-pressed',String(active));
 }
}
function reset(){
 entranceView=false;customerView=false;setWalking(false);syncCameraButtons();
 controls.target.set(profile?centre.x:13,0,profile?centre.y:13);
 camera.up.set(0,1,0);
 camera.position.copy(controls.target).add(plan?new T.Vector3(0,55,.001):new T.Vector3(21,33,30).multiplyScalar(profile?Math.max(span.x,span.y)/24:1));
 controls.enableRotate=!plan;camera.zoom=1;camera.updateProjectionMatrix();controls.update();draw();
 document.querySelector('#mode').textContent=plan?'Plan view':'3D overview';
}
planButton.onclick=()=>{plan=true;reset();};
orbitButton.onclick=()=>{plan=false;reset();};
entranceButton.onclick=()=>{
 if(entranceView){reset();return;}
 if(comparing)setComparison(false);
 customerView=false;setWalking(false);controls.enabled=false;entranceView=true;
 if(renderStyle.value!=='realistic'){renderStyle.value='realistic';renderStyle.onchange();}
 syncCameraButtons();
 document.querySelector('#mode').textContent='Main entrance';draw();
};
walkButton.onclick=()=>{
 if(walking){reset();return;}
 if(comparing)setComparison(false);
 const nav=navigationForWalk();
 let start,entry;
 for(const candidates of nav.entranceApproaches){
  entry=candidates[Math.floor(candidates.length/2)];
  if(entry){[start]=nav.route(entry,entry);if(start)break;}
 }
 if(!start){
  [start]=nav.route({x:centre.x,z:centre.y},{x:centre.x,z:centre.y});
 }
 if(!start)return;
 entranceView=false;
 heading=entry?Math.atan2(start.z-entry.z,start.x-entry.x):0;
 pitch=-.13;
 firstPerson=false;walkPerspective.textContent='First person';
 walkPosition.set(start.x,0,start.z);walkTravel=0;
 setWalking(true);syncCameraButtons();walkStatus.textContent='';
 document.querySelector('#mode').textContent='Third-person editor';
 orientWalk();canvas.focus({preventScroll:true});
};
customerButton.onclick=()=>{
 entranceView=false;customerView=true;controls.enabled=false;syncCameraButtons();
 document.querySelector('#mode').textContent='Customer eye level';
 draw();
};
controls.addEventListener('change',draw);
function resize(){
 const w=viewport.clientWidth,h=viewport.clientHeight;
 if(!w||!h)return;
 renderer.setSize(w,h);
 const aspect=w/h;
 if(interior){
  const entry=architecture.entrances[0],width=Math.abs(entry.span[1].z-entry.span[0].z);
  const distance=Math.min(12,Math.max(5.3,width*1.94/(2*Math.tan(T.MathUtils.degToRad(entranceCamera.fov/2))*aspect)));
  entranceCamera.aspect=aspect;entranceCamera.updateProjectionMatrix();
  entranceCamera.position.set(interior.wallX-distance,1.58,entry.z);
  entranceCamera.lookAt(entry.x+4,1.72,entry.z);
 }
 const layoutAspect=comparing?aspect/2:aspect;
 eyeCamera.aspect=aspect;eyeCamera.updateProjectionMatrix();
 walkCamera.aspect=aspect;walkCamera.updateProjectionMatrix();
 const half=profile?Math.max(span.y,span.x/layoutAspect)*.8:Math.max(13.5,13.5/layoutAspect);
 camera.left=-half*layoutAspect;camera.right=half*layoutAspect;camera.top=half;camera.bottom=-half;
 camera.updateProjectionMatrix();draw();
}
new ResizeObserver(resize).observe(viewport);
reset();

const fixedPickMaterial=new T.MeshBasicMaterial({visible:false});
const fixedMaterials=new Map();
const fixedOutlineMaterial=new T.LineBasicMaterial({color:'#244bcc'});
function drawFixedFixture(run,selected){
 const root=new T.Group(),{height,color,template}=run.fixedFixture;
 root.userData.runId=run.id;
 root.position.set(run.x,0,run.z);
 root.rotation.y=-T.MathUtils.degToRad(run.rotation);
 const original=fixedModels.get(template);
 if(renderStyle.value==='realistic'&&original){
  const model=original.layer.clone();
  model.position.set(-original.feature.x,0,-original.feature.z);
  const scaled=new T.Group();
  scaled.scale.set(run.width/original.feature.width,height/(original.feature.height??2.7),run.depth/original.feature.depth);
  scaled.add(model);root.add(scaled);
 }else{
  if(!fixedMaterials.has(color))fixedMaterials.set(color,new T.MeshStandardMaterial({color}));
  const box=new T.Mesh(unit,fixedMaterials.get(color));
  box.position.y=height/2;box.scale.set(run.width,height,run.depth);root.add(box);
 }
 const target=new T.Mesh(unit,fixedPickMaterial);
 target.position.y=height/2;target.scale.set(run.width,height,run.depth);root.add(target);
 if(selected){
  const outline=new T.LineSegments(fixedEdges,fixedOutlineMaterial);
  outline.position.copy(target.position);outline.scale.copy(target.scale);root.add(outline);
 }
 return root;
}
const fixedEdges=new T.EdgesGeometry(unit);
function populateFixtures(group,runs,selected){
 for(const obj of [...group.children]){
  obj.traverse(child=>{if(child.isInstancedMesh)child.dispose();});
  group.remove(obj);
 }
 for(const run of runs){
  const isSelected=selected.has(run.id);
  const model=run.fixedFixture?drawFixedFixture(run,isSelected):renderStyle.value==='planning'?drawPlanningRun(run,isSelected,colors):drawRun(run,isSelected,colors,draw);
  if(interior&&renderStyle.value==='realistic'){
   model.traverse(part=>{
    if(part.isMesh&&part.material.visible&&part.material.depthWrite&&!part.material.transparent){
     part.castShadow=true;part.receiveShadow=true;
    }
   });
   const shadow=contactShadow(run.width+.45,run.depth+.46);shadow.layers.set(4);model.add(shadow);
  }
  group.add(model);
 }
}
function updateScene(runs,selected){
 sun.shadow.needsUpdate=true;
 populateFixtures(fixtures,comparing?scenario.runs:runs,comparing?new Set():selected);
 draw();
}
const flowPanel=document.createElement('section');flowPanel.className='card';
document.querySelector('.workspace aside').prepend(flowPanel);
const analysisPanel=document.createElement('section');analysisPanel.className='card';
flowPanel.after(analysisPanel);
const analysis=mountAnalysis(analysisPanel,{isL65:!profile||Boolean(profile.calibration),onQueueSpacing:spacing=>{updateQueue(activeRuns,spacing);draw();},scene,architecture,baseline,library,storeId,baselineName:profile?'Store baseline':'PDF baseline',getProposal:()=>scenario.runs,showLayout:runs=>updateScene(runs,new Set()),draw});
let activeRuns=scenario.runs, lastProposal=scenario.runs, activeSelection=new Set();
const clearFlow=mountFlowPreview(flowPanel,{scene,architecture,models,getRuns:()=>activeRuns,getConfig:analysis.getPlaybackConfig,onCustomer:updateCustomer,onFittingDoors:updateFittingDoors,draw});
const showLayout=(runs,selected)=>{
 if(activeRuns!==runs)clearFlow();
 if(lastProposal!==scenario.runs){lastProposal=scenario.runs;analysis.clear(true);}
 activeRuns=runs;activeSelection=selected;
 updateQueue(runs,queueSpacing??.65);
 updateScene(runs,selected);
};
let mode;
const editor=mountEditor({scenario,library,storeId,models,architecture,baseline,fixtures,accessOverlay,viewport,renderer,getCamera,controls,restoreControls:()=>{controls.enabled=!entranceView&&!walking&&!customerView;},updateScene:showLayout,draw,scene,canSelect:()=>!entranceView&&!comparing&&!customerView&&(mode==='implementation'||mode==='merchandising'),canDrag:()=>mode==='implementation'});

function setComparison(enabled){
 if(enabled){editor.cancelPlacement();if(walking||entranceView)reset();}
 comparing=enabled;
 compareButton.setAttribute('aria-pressed',String(enabled));
 compareLabels.hidden=!enabled;
 if(enabled)populateFixtures(baselineFixtures,baseline,new Set());
 updateScene(activeRuns,activeSelection);
 resize();
}
compareButton.onclick=()=>setComparison(!comparing);
renderStyle.onchange=()=>{
 if(entranceView&&renderStyle.value!=='realistic')reset();
 if(comparing)populateFixtures(baselineFixtures,baseline,new Set());
 if(mode==='analysis')analysis.setVisible(true);
 else updateScene(activeRuns,activeSelection);
};

const modeButtons=[...document.querySelectorAll('[data-mode]')];
function setMode(next){
 if(next===mode)return;
 editor.cancelDrag();
 if(walking&&next!=='implementation'&&next!=='merchandising')reset();
 if(comparing)setComparison(false);
 if(mode==='simulation'){clearFlow();if(customerView)reset();}
 if(mode==='analysis')updateScene(activeRuns,activeSelection);
 mode=next;
 for(const button of modeButtons){
  const active=button.dataset.mode===mode||(!button.hasAttribute('data-editor-mode')&&button.dataset.mode==='implementation'&&mode==='merchandising');
  button.setAttribute('aria-pressed',String(active));
 }
 editor.setMode(mode);
 walkButton.hidden=mode!=='implementation'&&mode!=='merchandising';
 compareButton.hidden=mode!=='implementation';
 flowPanel.hidden=mode!=='simulation';
 analysisPanel.hidden=mode!=='analysis';
 entranceButton.hidden=!interior||mode==='analysis';
 if(entranceView&&mode==='analysis')reset();
 document.querySelector('#customer-view').hidden=mode!=='simulation';
 for(const context of document.querySelectorAll('[data-context]'))context.hidden=mode!=='implementation';
 analysis.setVisible(mode==='analysis');
}
for(const button of modeButtons)button.onclick=()=>setMode(button.dataset.mode);
setMode('implementation');
if(interior&&new URLSearchParams(location.search).get('view')==='entrance')entranceButton.click();
models.ready.then(({restored})=>{
 if(!restored)return;
 if(comparing)populateFixtures(baselineFixtures,baseline,new Set());
 if(mode==='analysis')analysis.setVisible(true);else updateScene(activeRuns,activeSelection);
});

loadShoeProfiles().then(loaded=>{
 if(!loaded)return;
 if(comparing)populateFixtures(baselineFixtures,baseline,new Set());
 if(mode==='analysis')analysis.setVisible(true);else updateScene(activeRuns,activeSelection);
});
