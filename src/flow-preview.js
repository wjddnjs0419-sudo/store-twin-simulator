import { createHeatOverlay, createRouteOverlay, routeColor } from './flow-overlay.js';
import { customerAsset } from './model-storage.js';
import { createCustomer } from './customer-model.js';
import { simulateCustomers } from './customer-simulation.js';
import * as T from 'three';
import {makeNavigation} from './navigation.js';

export function mountFlowPreview(panel,{scene,architecture,models,getRuns,getConfig,onCustomer,onFittingDoors,draw}){
 panel.innerHTML='<h2>Customer flow</h2><p class="muted">Watch customers move through the layout shown on the plan.</p><button type="button" class="primary-action">Run customers</button> <button type="button">Play route</button> <button type="button">Clear</button><p class="muted" role="status"></p><div class="flow-timeline" hidden><label>Simulation time<input type="range" value="0" min="0" step="1"></label><output></output><div class="slot-actions"><button type="button">Pause</button><label>Speed <select><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option><option value="8">8×</option></select></label></div></div>';
 const [simulate,play,clear]=panel.querySelectorAll('button');
 const eyeButton=document.querySelector('#customer-view');
 const status=panel.querySelector('[role=status]');
 const timeline=panel.querySelector('.flow-timeline');
 const seek=timeline.querySelector('input'),clock=timeline.querySelector('output');
 const toggle=timeline.querySelector('button'),speed=timeline.querySelector('select');
 const originLabel=document.createElement('label');
 originLabel.textContent='Show arrivals from';
 const origin=document.createElement('select');
 origin.setAttribute('aria-label',originLabel.textContent);
 origin.add(new Option('All entrances',''));
 architecture.entrances.forEach((entry,index)=>origin.add(new Option(entry.name??'Entry '+(index+1),String(index))));
 originLabel.append(origin);timeline.append(originLabel);
 const overlayLabel=document.createElement('label');
 overlayLabel.textContent='Floor overlay';
 const overlayMode=document.createElement('select');
 for(const [value,label] of [['routes','Customer paths'],['traffic','Foot traffic heatmap'],['heat','Dwell heatmap'],['off','Off']]){
  overlayMode.add(new Option(label,value));
 }
 const legend=document.createElement('p');legend.className='flow-legend muted';
 overlayLabel.append(overlayMode);timeline.append(overlayLabel,legend);
 let overlay=null;
 function clearOverlay(){
  if(!overlay)return;
  scene.remove(overlay);overlay.geometry.dispose();overlay.material.map?.dispose();overlay.material.dispose();overlay=null;
 }
 const group=new T.Group();scene.add(group);

 const material=new T.LineBasicMaterial({color:'#2155db'});
 const carriedGeometry=new T.BoxGeometry(.18,.14,.10);
 const carriedMaterial=new T.MeshStandardMaterial({color:'#edb258',roughness:.85});
 const activities={
  fixture:'Browsing a fixture',tg:'Browsing TG',brick:'Browsing brick',torso:'Viewing torso',
  'action-mannequin':'Viewing action mannequin','dump-bin':'Browsing dump bin','fitting-queue':'Waiting for a fitting room',
  'fitting-entry':'Opening fitting-room door','fitting-door':'Passing through fitting-room door',
  'fitting-room':'Trying on apparel','fitting-exit':'Opening fitting-room door',
  'fitting-clear':'Leaving fitting room','clothing-return':'Returning apparel',
  'checkout-queue':'Waiting at checkout',checkout:'At checkout',walking:'Walking'
 };
 const assets=document.createElement('details');assets.className='card';
 assets.innerHTML='<summary>Customer 3D model</summary><label>Self-contained model file<input type="file" accept=".glb,.gltf"></label><button type="button">Use default people</button><p class="muted" role="status"></p>';
 panel.append(assets);
 const fileInput=assets.querySelector('input'),resetModel=assets.querySelector('button'),assetStatus=assets.querySelector('[role=status]');
 fileInput.onchange=async()=>{
  const file=fileInput.files[0];fileInput.value='';if(!file)return;
  fileInput.disabled=resetModel.disabled=true;
  try{
   const saved=await models.save('visual',customerAsset,file,reset);
   assetStatus.textContent=saved?'Customer model loaded and saved in this browser.':'Customer model loaded for this session. Browser storage is unavailable.';
  }catch(error){assetStatus.textContent=error.message;}
  finally{fileInput.disabled=resetModel.disabled=false;}
 };
 resetModel.onclick=async()=>{
  fileInput.disabled=resetModel.disabled=true;
  try{await models.remove('visual',customerAsset,reset);assetStatus.textContent='Default people restored.';}
  catch(error){assetStatus.textContent=error.message;}
  finally{fileInput.disabled=resetModel.disabled=false;}
 };
 let frame=0;
 function reset(){
  clearOverlay();origin.onchange=overlayMode.onchange=seek.oninput=toggle.onclick=null;
  cancelAnimationFrame(frame);timeline.hidden=true;eyeButton.disabled=true;onCustomer(null);
  for(const object of [...group.children]){
   group.remove(object);
   if(object.isLine)object.geometry.dispose();
  }
  onFittingDoors(new Map());status.textContent='';draw();
 }
 clear.onclick=reset;
 play.onclick=async()=>{
  await models.ready;reset();
  const nav=makeNavigation(architecture,getRuns());
  if(nav.blockedEntrances.length){status.textContent='No walkable approach at entrance '+nav.blockedEntrances.join(', ')+'.';return;}
  const [from,to]=nav.entranceApproaches.map(points=>points[Math.floor(points.length/2)]);
  const path=nav.route(from,to);
  if(path.length<2){status.textContent='No walkable route between entrances.';return;}
  const demo=createCustomer();
  const points=path.map(p=>new T.Vector3(p.x,.25,p.z));
  group.add(new T.Line(new T.BufferGeometry().setFromPoints(points),material),demo.group);
  const lengths=[0];
  for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+points[i].distanceTo(points[i-1]));
  const distance=lengths.at(-1);
  status.textContent='Estimated walking distance: '+distance.toFixed(1)+' m.';
  const start=performance.now();
  let index=0;
  function step(now){
   const seconds=(now-start)/1000,travel=Math.min(seconds*1.25,distance);
   while(index<points.length-2&&lengths[index+1]<=travel)index++;
   const fraction=(travel-lengths[index])/(lengths[index+1]-lengths[index]||1);
   const at=new T.Vector3().lerpVectors(points[index],points[index+1],fraction);
   const heading=Math.atan2(points[index+1].z-points[index].z,points[index+1].x-points[index].x);
   demo.pose(at.x,at.z,heading,seconds,travel<distance,{distance:travel});
   draw();if(travel<distance)frame=requestAnimationFrame(step);
  }
  frame=requestAnimationFrame(step);
 };
 simulate.onclick=async()=>{
  await models.ready;reset();
  let config;
  try{config=getConfig();}
  catch(error){status.textContent=error.message;return;}
  const runs=getRuns();
  const navigation=makeNavigation(architecture,runs);
  const result=simulateCustomers(navigation,architecture.entrances,runs,
   {...config,checkout:architecture.checkout,queueAnchor:architecture.queueAnchor,queueTurn:architecture.queueTurn,cashTills:architecture.cashTills,checkoutExit:architecture.checkoutExit});
  const customers=Array.from({length:result.agents.length},(_,i)=>createCustomer(i));
  for(const model of customers){
   model.item=new T.Mesh(carriedGeometry,carriedMaterial);
   if(model.itemAnchor)model.item.position.set(0,-.035,.04);
   else model.item.position.set(.25,.87,.12);
   model.item.visible=false;
   (model.itemAnchor??model.group).add(model.item);group.add(model.group);
  }
  const indexById=new Map(result.agents.map((agent,index)=>[agent.id,index]));
  const completed=result.agents.filter(a=>a.completed);
  const entries=architecture.entrances.map((entrance,index)=>
   (entrance.name??'Entry '+(index+1))+' '+result.agents.filter(agent=>agent.entry===index).length);
  status.textContent=completed.length+' of '+result.agents.length+' customers completed their modeled trip. Seed: '+config.seed+
   '. Modeled arrivals · '+entries.join(' · ')+'. Completed trips · '+
   completed.filter(agent=>agent.entry===agent.exit).length+' returned to their entrance · '+
   completed.filter(agent=>agent.entry!==agent.exit).length+' exited across the store. '+
   result.agents.filter(a=>a.events.some(event=>event.kind==='fitting-room')).length+' fitting-room visits · '+
   result.agents.filter(a=>a.events.some(event=>event.kind==='clothing-return')).length+' apparel returns · '+
   result.agents.filter(a=>a.purchase).length+' modeled purchases.';
  // Index gait by recorded travel so scrubbing and playback speed yield the same pose.
  const travelAt=new WeakMap();
  let previousFrame=new Map();
  for(const frame of result.frames){
   for(const point of frame){
    const prior=previousFrame.get(point.id);
    const step=prior?Math.hypot(point.x-prior.x,point.z-prior.z):0;
    // Queue assignments can snap to a distant free slot.
    const stride=step<=config.speed*result.dt+.25?step:0;
    travelAt.set(point,(prior?travelAt.get(prior):0)+stride);
   }
   previousFrame=new Map(frame.map(p=>[p.id,p]));
  }
  const last=result.frames.length-1;
  seek.max=last;timeline.hidden=false;
  let cursor=0, previous=null, running=false, followedId=null;
  function display(){
   const index=Math.floor(cursor), fraction=cursor-index;
   const openings=new Map();
   const nextFrame=result.frames[index+1]??[];
   for(const [points,weight] of [[result.frames[index],1-fraction],[nextFrame,fraction]]){
    for(const point of points)if(point.fittingRoom&&point.doorOpen>0){
     openings.set(point.fittingRoom,(openings.get(point.fittingRoom)??0)+point.doorOpen*weight);
    }
   }
   onFittingDoors(openings);
   const current=result.frames[index].filter(point=>origin.value===''||point.entry===Number(origin.value));
   const following=new Map((result.frames[index+1]??[]).map(point=>[point.id,point]));
   const starts=new Map(current.map(point=>[point.id,point]));
   const points=current.map(point=>{
    const next=following.get(point.id);
    if(!next||!fraction)return point;
    const dx=next.x-point.x,dz=next.z-point.z;
    const throughDoor=point.fittingRoom&&point.fittingRoom===next.fittingRoom&&
     (point.doorOpen>=1||next.doorOpen>=1)&&!point.queued&&!next.queued;
    if((dx||dz)&&!throughDoor&&!navigation.canShift(point,next))return point;
    const turn=next.heading-point.heading;
    return {...point,x:point.x+dx*fraction,z:point.z+dz*fraction,
     heading:point.heading+Math.atan2(Math.sin(turn),Math.cos(turn))*fraction};
   });
   seek.value=index;
   clock.textContent=(index*result.dt).toFixed(1)+' / '+(last*result.dt).toFixed(1)+' s · '+points.length+(origin.value===''?' on floor':' shown');
   const person=points.find(p=>p.id===followedId)??points[0];
   if(person){
    followedId=person.id;
    clock.textContent+=' · '+(activities[person.activity]??'Walking');
    if(person.zone)clock.textContent+=' · '+person.zone;
    if(person.carriedItem){
     const names=[person.carriedItem,person.otherItem].filter(Boolean).map(item=>item.name);
     clock.textContent+=' · Carrying '+names.join(' and ');
    }
   }
   onCustomer(person?{...person,eyeHeight:config.eyeHeight}:null);eyeButton.disabled=!person;
   for(const model of customers)model.group.visible=false;
   const prior=new Map((result.frames[Math.max(0,index-1)]??[]).map(p=>[p.id,p]));
   for(const point of points){
    const model=customers[indexById.get(point.id)];
    if(!model)continue;
    const previous=prior.get(point.id),next=following.get(point.id);
    const start=starts.get(point.id),base=travelAt.get(start);
    const step=next?travelAt.get(next)-base:0;
    const priorStep=previous?base-travelAt.get(previous):step;
    const travel=base+(point===start?0:step*fraction);
    const weight=point.queued?0:Math.min(1,(priorStep*(1-fraction)+step*fraction)/(result.dt*.85));
    const layer=point.id===followedId?2:1;
    if(model.layer!==layer){
     model.layer=layer;model.group.traverse(part=>{if(part.isMesh)part.layers.set(layer);});
    }
    model.item.visible=Boolean(point.carriedItem);
    model.group.visible=true;model.pose(point.x,point.z,point.heading,cursor*result.dt,weight,
     {distance:travel,activity:point.activity,carrying:model.item.visible});
   }
   draw();
  }
  function pause(){
   cancelAnimationFrame(frame);running=false;previous=null;
   toggle.textContent=cursor>=last?'Replay':'Resume';
  }
  function animate(now){
   if(previous!==null)cursor=Math.min(last,cursor+(now-previous)/1000/result.dt*Number(speed.value));
   previous=now;display();
   if(cursor<last)frame=requestAnimationFrame(animate);
   else pause();
  }
  function resume(){
   if(cursor>=last)cursor=0;
   running=true;previous=null;toggle.textContent='Pause';frame=requestAnimationFrame(animate);
  }
  toggle.onclick=()=>{if(running)pause();else resume();};
  seek.oninput=()=>{cursor=seek.valueAsNumber;pause();display();};
  function updateOverlay(){
   clearOverlay();legend.replaceChildren();
   const entry=origin.value===''?null:Number(origin.value);
   if(overlayMode.value==='routes'){
    overlay=createRouteOverlay(result.frames,entry,config.speed*result.dt+.25);
    legend.append('Full-run paths by entrance');
    architecture.entrances.forEach((entrance,i)=>{
     if(entry!==null&&entry!==i)return;
     const key=document.createElement('span');key.className='flow-route-key';
     key.style.setProperty('--route-color',routeColor(i));key.textContent=entrance.name??'Entry '+(i+1);legend.append(key);
    });
   }else if(overlayMode.value!=='off'){
    overlay=createHeatOverlay(result.frames,result.dt,entry,navigation.floorGrid,overlayMode.value==='traffic');
    legend.textContent=overlayMode.value==='traffic'?'Full-run traffic · distinct customers per cell':'Full-run occupancy · cumulative customer time';
    const scale=document.createElement('span');scale.className='flow-heat-key';scale.textContent='Low → High';legend.append(scale);
   }
   legend.hidden=!overlay;
   if(overlay)scene.add(overlay);
  }
  overlayMode.onchange=()=>{updateOverlay();draw();};
  origin.onchange=()=>{followedId=null;updateOverlay();display();};
  updateOverlay();
  display();resume();
 };
 return reset;
}
