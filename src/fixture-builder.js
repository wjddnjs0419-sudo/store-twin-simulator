import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {setHistoryIcon} from './history-button.js';
import {types,overlaps} from './layout.js';
import {frameBaseFootprints,frameLayout,isHighGrid} from './frame-layout.js';
import {localAttachments,attachmentObstacles,displayTargets,storeBeam,attachmentGauge} from './display-placement.js';
import {drawAttachment} from './attachment-geometry.js';
import {drawRun} from './store-grid.js';
import {attachmentIssue,barCodes} from './merch.js';
import {accepts,fixtureLibrary,highBar,instantiate,makeTemplate,mountPart,newGrid,parts,removeMount,resizeAssembly,sameSlot,validateTemplate} from './fixture-assembly.js';
import './fixture-builder.css';

const colors={Running:'#ced9ed',TG:'#ced9ed'};
const categories={bar:'Loading bars',shelf:'Shelves',basket:'Baskets',shoe:'Shoe displays',torso:'Torso supports',cover:'Grid covers',u:'Hanging bars'};
const category=part=>part.code==='UNVERIFIED-TG-FLAT-PEG'?'Communication supports':categories[part.kind]??(['flat','wire','tube','blister','ball'].includes(part.kind)?'Peg hooks':'Other components');
const barPart=run=>parts.find(part=>part.code===barCodes[run.type])??highBar;
const partName=code=>parts.find(part=>part.code===code)?.name??code;
const validColor=0x25ac70,unknownColor=0xe4a335,errorColor=0xd54848;
const evidence=part=>part.code==='5104406'||part.code==='5428596'?'Catalogue code · modeled mounting geometry':'Physical fit or dimensions need verification';
const box=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,8);
function button(label,action){
 const element=document.createElement('button');element.type='button';element.textContent=label;element.onclick=action;return element;
}
const thumbnails=new Map();
function thumbnail(part){
 if(thumbnails.has(part.code))return thumbnails.get(part.code);
 const canvas=document.createElement('canvas');canvas.width=80;canvas.height=72;
 const paths=[];
 const project=([x,y,z])=>[x+z*.46,-y+z*.32];
 const edge=(a,b)=>paths.push([project(a),project(b)]);
 function solid(x,y,z,w,h,d){
  const corners=Array.from({length:8},(_,i)=>[x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2]);
  for(let i=0;i<8;i++)for(const axis of [1,2,4])if(!(i&axis))edge(corners[i],corners[i|axis]);
 }
 if(part.kind==='bar')solid(0,0,0,1,.023,.024);
 else drawAttachment(part,0,0,0,(part.projectionMm??360)/1000,storeBeam,{box:solid,rod:edge,gauge:attachmentGauge,rodScale:1});
 if(!paths.length)return null;
 const points=paths.flat(),xs=points.map(point=>point[0]),ys=points.map(point=>point[1]);
 const width=Math.max(...xs)-Math.min(...xs),height=Math.max(...ys)-Math.min(...ys);
 const scale=Math.min(68/Math.max(.01,width),54/Math.max(.01,height));
 const x=40-(Math.max(...xs)+Math.min(...xs))*scale/2,y=36-(Math.max(...ys)+Math.min(...ys))*scale/2;
 const context=canvas.getContext('2d');context.strokeStyle='#526b8b';context.lineWidth=2;context.beginPath();
 for(const [a,b] of paths){context.moveTo(x+a[0]*scale,y+a[1]*scale);context.lineTo(x+b[0]*scale,y+b[1]*scale);}
 context.stroke();
 const url=canvas.toDataURL();thumbnails.set(part.code,url);return url;
}
export function fixtureThumbnail(run){
 const canvas=document.createElement('canvas');canvas.width=96;canvas.height=64;canvas.className='fixture-thumbnail';canvas.setAttribute('aria-hidden','true');
 const context=canvas.getContext('2d'),frame=frameLayout(run),scale=Math.min(76/run.width,46/frame.height);
 const left=48-run.width*scale/2,base=54,span=run.width/run.bays*scale;
 context.fillStyle='#edf1f7';context.fillRect(0,0,96,64);
 context.fillStyle='#92a5bd';context.fillRect(left-3,base,run.width*scale+6,4);
 for(let bay=0;bay<run.bays;bay++){
  context.fillStyle=run.covered===true?'#c7d3e6':'#e0e7f1';
  context.fillRect(left+bay*span,base-frame.height*scale,span,frame.height*scale);
  context.strokeStyle='#7187a4';context.strokeRect(left+bay*span,base-frame.height*scale,span,frame.height*scale);
 }
 for(const bar of run.merchandising??[]){
  const location=localAttachments({...run,x:0,z:0},bar);
  const x=48+location.x*scale,y=base-location.y*scale;
  context.fillStyle=bar.face===1?'#2353cb':'#8a5a32';
  context.fillRect(x-span*.43,y,span*.86,bar.mount?1:2);
  for(const item of location.items)context.fillRect(48+item.x*scale,y-2,2,5);
 }
 return canvas;
}
function download(item){
 const url=URL.createObjectURL(new Blob([JSON.stringify(item,null,2)],{type:'application/json'}));
 const link=document.createElement('a');link.href=url;link.download=item.name.replace(/[^\w-]+/g,'-')+'.json';link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function openFixtureBuilder(host,{run:initial,apply,onClose}={}){
 const library=fixtureLibrary(localStorage);
 host.innerHTML=`<section class="fixture-builder">
 <div class="builder-heading"><h1>Fixture Builder</h1><div class="slot-actions" data-actions></div></div>
 <nav class="builder-jumps" aria-label="Fixture Builder sections">
 <button type="button" data-section="view">View</button><button type="button" data-section="inventory">Parts</button><button type="button" data-section="properties">Assembly</button><button type="button" data-section="library">Saved</button></nav>
 <div class="builder-columns">
 <aside class="card builder-inventory"><div data-assembly-inventory></div><h2>Components</h2><input type="search" placeholder="Search name or code" aria-label="Search components">
 <select aria-label="Component category"></select><label class="builder-check"><input type="checkbox" checked> Compatible with grid</label><div data-inventory></div></aside>
 <section class="builder-view card"><div class="builder-tools slot-actions"></div><div class="builder-canvas"><div class="builder-placement" hidden><span data-placement-message role="status"></span><button type="button" data-place-beside>Place beside</button><button type="button" data-cancel-placement>Cancel placement</button></div></div><div class="slot-actions builder-selection" role="group" aria-label="Selected component actions" hidden></div>
 <p class="muted" data-guidance>Choose a component, then select a mounting position. Drag to orbit and scroll to zoom.</p><p data-status role="status"></p></section>
 <aside class="card builder-properties"><h2>Assembly</h2><div data-grid></div><div data-settings></div><div data-mounted></div>
 <details><summary>Advanced Settings</summary><p class="muted">Slot mappings and some components use estimated geometry. Review the catalogue sources and technical parameters before installation.</p><a href="./fixture-technical.html" target="_blank" rel="noopener">Open technical inspection</a></details></aside>
 </div>
 <section class="card builder-library"><h2>My Fixtures</h2><div class="slot-actions" data-library-tools></div><div data-library></div></section>
 </section>`;
 const $=selector=>host.querySelector(selector);
 for (const button of host.querySelectorAll('[data-section]')) {
  button.onclick=()=>$('.builder-'+button.dataset.section).scrollIntoView({block:'start'});
 }
 const inventory=$('[data-inventory]'),settings=$('[data-settings]'),mounted=$('[data-mounted]'),status=$('[data-status]');
 const tools=$('.builder-tools'),viewport=$('.builder-canvas');
 const options=$('.builder-inventory select'),search=$('.builder-inventory input[type=search]'),compatibleOnly=$('.builder-inventory input[type=checkbox]');
 const selectionActions=$('.builder-selection'),placementTools=$('.builder-placement');
 const placementMessage=$('[data-placement-message]');
 const undo=[],redo=[];
 let savedName='';
 let run=initial?structuredClone({...initial,x:0,z:0,rotation:0}):newGrid('High L-Grid');
 let original=run,template=null,bay=1,face=1,slot=20,offset=.5,pending=null,selected=null,activeDrag=null,showSlots=false;
 let active=run.id, rows=[{id:active,run,original,x:0,z:0,name:'',savedName:'',template:null}],pendingAssembly=null,assemblySelected=false;
 let assemblySequence=0;
 const floor=new T.Plane(new T.Vector3(0,1,0),0);
 const current=()=>rows.find(row=>row.id===active);
 const worldRun=row=>({...row.run,id:row.id,x:row.x,z:row.z});
 const renderer=new T.WebGLRenderer({antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));viewport.append(renderer.domElement);
 const canvas=renderer.domElement;
 canvas.setAttribute('aria-label','Interactive fixture assembly');canvas.tabIndex=0;
 const scene=new T.Scene();scene.background=new T.Color('#edf1f7');
 const camera=new T.PerspectiveCamera(38,1,.02,200);
 const controls=new OrbitControls(camera,canvas);controls.enableDamping=false;
 scene.add(new T.HemisphereLight(0xffffff,0x6e7c90,2),new T.GridHelper(60,60,0xaebbd0,0xd6deeb));
 const light=new T.DirectionalLight(0xffffff,2);light.position.set(3,7,5);scene.add(light);
 const assembly=new T.Group(),slots=new T.Group(),pick=new T.Group(),ghost=new T.Group(),assemblyPick=new T.Group();
 scene.add(assembly,slots,pick,ghost,assemblyPick);
 const selectedMaterial=new T.MeshBasicMaterial({color:0x2455db,transparent:true,opacity:.32,depthWrite:false});
 const invalidMarker=new T.MeshBasicMaterial({color:errorColor,transparent:true,opacity:.65,depthTest:false});
 const reviewMarker=new T.MeshBasicMaterial({color:unknownColor,transparent:true,opacity:.5,depthTest:false});
 const markerMaterial=new T.MeshBasicMaterial({color:validColor,transparent:true,opacity:.47,depthTest:false});
 const ghostMaterial=new T.MeshStandardMaterial({color:validColor,transparent:true,opacity:.45,depthWrite:false});
 const pickMaterial=new T.MeshBasicMaterial({visible:false});
 const ray=new T.Raycaster();
 const draw=()=>renderer.render(scene,camera);
 controls.addEventListener('change',draw);
 const observer=new ResizeObserver(()=>{
  if(!viewport.clientWidth||!viewport.clientHeight)return;
  renderer.setSize(viewport.clientWidth,viewport.clientHeight);
  camera.aspect=viewport.clientWidth/viewport.clientHeight;camera.updateProjectionMatrix();draw();
 });
 observer.observe(viewport);
 function cameraView(mode='Perspective',fitWorkspace=false){
  const {height}=frameLayout(run);
  let x=current()?.x??0,z=current()?.z??0;
  let extent=Math.max(height,run.width,run.depth);
  if(fitWorkspace&&rows.length){
   const left=Math.min(...rows.map(row=>row.x-row.run.width/2)),right=Math.max(...rows.map(row=>row.x+row.run.width/2));
   const back=Math.min(...rows.map(row=>row.z-row.run.depth/2)),front=Math.max(...rows.map(row=>row.z+row.run.depth/2));
   x=(left+right)/2;z=(back+front)/2;
   extent=Math.max(extent,(right-left)/Math.min(1,camera.aspect),front-back);
  }
  const distance=extent*1.55+.45;
  controls.target.set(x,height/2,z);
  const direction={Front:[0,0,1],Rear:[0,0,-1],Side:[1,0,0],Perspective:[.65,.32,face===1?1:-1]}[mode];
  camera.position.copy(controls.target).add(new T.Vector3(...direction).normalize().multiplyScalar(distance));
  controls.update();draw();
 }
 function report(message='',tone=''){status.textContent=message;status.dataset.tone=tone;}
 function attempt(fn){try{fn();}catch(error){report(error.message,'error');}}
 function dirty(){
  return run!==original||!initial&&name.value!==savedName||
   rows.some(row=>row.id!==active&&(row.run!==row.original||row.name!==row.savedName))||rows.length>1;
 }
 function discard(){return !dirty()||confirm('Discard unsaved assembly changes?');}
 function syncRow(){
  rows=rows.map(row=>row.id===active?{...row,run,original,name:name.value,savedName,template}:row);
 }
 function snapshot(){
  syncRow();return {rows,active};
 }
 function remember(){undo.push(snapshot());redo.length=0;}
 function loadRow(id){
  const row=rows.find(row=>row.id===id);
  active=row?.id??null;
  run=row?.run??newGrid('High L-Grid');original=row?.original??run;template=row?.template??null;
  name.value=row?.name??'';savedName=row?.savedName??'';
  selected=pending=pendingAssembly=null;bay=face=1;slot=20;offset=.5;assemblySelected=Boolean(row)&&!initial;
 }
 function commit(next,selection=null){
  if(next!==run){
   if(!initial&&!canPlace({...current(),run:next}))throw Error('This assembly would overlap another assembly.');
   remember();run=next;syncRow();
  }
  selected=selection;
  if(selection){assemblySelected=false;({bay,face,slot}=selection);offset=selection.index==null?.5:run.merchandising.find(bar=>sameSlot(bar,selection)).items[selection.index].offset;}
  pending=null;refresh();
 }
 function step(from,to){
  if(!from.length)return;
  to.push(snapshot());
  const state=from.pop();rows=state.rows;loadRow(state.active);
  renderActions();refresh();
 }
 function choose(part){if(!current())return;pendingAssembly=null;pending=part;selected=null;assemblySelected=false;offset=.5;report(part.name+' selected. Choose a slot or use Mount here.');refresh();}
 function field(container,label,value,values,onChange){
  const wrapper=document.createElement('label');wrapper.textContent=label;
  const select=document.createElement('select');select.setAttribute('aria-label',label);
  for(const [name,key] of values)select.add(new Option(name,key));
  select.value=value;
  select.onchange=()=>{attempt(()=>onChange(select.value));if(select.isConnected)select.value=value;};
  wrapper.append(select);container.append(wrapper);
  return select;
 }
 const numeric=(count,label=i=>String(i))=>Array.from({length:count},(_,index)=>[label(index+1),index+1]);
 function changeGrid(type,bays){
  const next=resizeAssembly(run,type,bays);
  if(next.type===run.type&&next.bays===run.bays)return;
  commit(next);cameraView();
 }
 const grid=$('[data-grid]');
 function renderProperties(){
  grid.replaceChildren();
  if(!current()){settings.replaceChildren();mounted.textContent='Drag an assembly onto the floor to start.';return;}
  for(const type of types){
   const card=button(type,()=>attempt(()=>changeGrid(type,type==='TG 2.0'?1:run.bays)));
   card.className='grid-card';card.prepend(fixtureThumbnail(newGrid(type)));card.dataset.grid=type;card.setAttribute('aria-pressed',String(run.type===type));grid.append(card);
  }
  settings.replaceChildren();
  const dimensions=document.createElement('p');dimensions.className='muted';
  dimensions.textContent=run.width.toFixed(2)+' m wide · '+frameLayout(run).height.toFixed(2)+' m high · '+run.faces+' selling '+(run.faces===1?'face':'faces');
  settings.append(dimensions);
  if(isHighGrid(run)){
   const evidence=document.createElement('p');evidence.className='muted';
   evidence.textContent='Workbook wire-frame reference. Foot and upright dimensions are approximate.';
   const source=document.createElement('a');source.href='./reference/catalogue/2-55.png';source.target='_blank';source.rel='noopener';source.textContent='Workbook photo · LINEAR row 56';
   evidence.append(' ',source);settings.append(evidence);
   if(initial&&run.covered===undefined){
    const note=document.createElement('p');note.className='muted';
    note.textContent='This row has a legacy partition in the planning layout and visibility model.';
    settings.append(note);
    if(run.covered===undefined)settings.append(button('Remove planning partition',()=>commit({...run,covered:false})));
   }
  }
  field(settings,'Bays',run.bays,numeric(run.type==='TG 2.0'?1:40),n=>changeGrid(run.type,Number(n)));
  if(run.type!=='TG 2.0')field(settings,'Grid cover',String(run.covered===true),[['Open grid','false'],['Covered','true']],value=>commit({...run,covered:value==='true'}));
  field(settings,'Bay',bay,numeric(run.bays),value=>{bay=Number(value);refresh();});
  field(settings,'Selling face',face,numeric(run.faces,i=>i===1?'Front':'Rear'),value=>{face=Number(value);refresh();cameraView(face===1?'Front':'Rear');});
  if(pending||selected||showSlots)field(settings,'Mounting slot',slot,numeric(frameLayout(run).slots),value=>{slot=Number(value);refresh();});
  const horizontal=document.createElement('label');horizontal.textContent='Horizontal position';
  const slider=document.createElement('input');slider.setAttribute('aria-label','Horizontal position');slider.type='range';slider.min='0';slider.max='1';slider.step='.01';slider.value=offset;
  slider.oninput=()=>{offset=Number(slider.value);};horizontal.append(slider);
  const part=pending??(selected&&selectedPart());
  if(part&&part.kind!=='bar'&&part.code!=='5104408')settings.append(horizontal);
  if(pending)settings.append(button('Mount here',()=>place({bay,face,slot,offset})));
  if(selected){
   const bar=run.merchandising.find(entry=>sameSlot(entry,selected)),item=bar?.items[selected.index];
   const label=document.createElement('p');
   label.textContent=item?partName(item.code)+' · '+item.code+' · '+(attachmentIssue(run,bar,item)??'Modeled fit'):'Loading bar · '+barPart(run).code;
   settings.append(label,button('Move to position',()=>place({bay,face,slot,offset},selectedPart(),selected)),
    button('Duplicate component',duplicate));
  }
  mounted.replaceChildren();
  const title=document.createElement('h3');title.textContent='Mounted components';mounted.append(title);
  if(!run.merchandising.length){
   const empty=document.createElement('p');empty.className='muted';
   empty.textContent=initial?'Assembly incomplete or unknown. No mounted components are recorded.':'Choose a component to start assembling.';mounted.append(empty);
  }
  if(run.merchandising.some(bar=>bar.items.some(item=>attachmentIssue(run,bar,item)))){
   const warning=document.createElement('p');warning.className='muted';
   warning.textContent='Some existing attachments have unverified mounting. Select an attachment to see its status.';
   mounted.append(warning);
  }
  for(const bar of run.merchandising){
   const entries=bar.mount?[]:[[undefined,'Loading bar']];
   entries.push(...bar.items.map((item,index)=>[index,partName(item.code)]));
   for(const [index,name] of entries){
    const element=button(name+' · '+bar.bay+'/'+bar.face+'/'+bar.slot,()=>select({...bar,index}));
    element.setAttribute('aria-pressed',String(Boolean(selected&&sameSlot(selected,bar)&&selected.index===index)));
    mounted.append(element);
   }
  }
 }
 function select(selection){
  assemblySelected=false;selected={bay:selection.bay,face:selection.face,slot:selection.slot,index:selection.index};pending=null;
  ({bay,face,slot}=selected);
  offset=run.merchandising.find(entry=>sameSlot(entry,selected))?.items[selected.index]?.offset??.5;
  refresh();
 }
 function selectedPart(){
  const bar=run.merchandising.find(entry=>sameSlot(entry,selected));
  return selected.index==null?barPart(run):parts.find(part=>part.code===bar.items[selected.index].code);
 }
 function place(position,part=pending,source){
  attempt(()=>{
   if(!part)throw Error('This part has no reviewed mounting definition.');
   const result=mountPart(run,part,position,source);
   commit(result.run,result.selection);report(evidence(part),part.kind==='bar'&&part!==highBar?'':'review');
  });
 }
 function duplicate(){
  if(!selected)return;
  const part=selectedPart();
  if(!part){report('This part has no reviewed mounting definition.','error');return;}
  const bar=run.merchandising.find(entry=>sameSlot(entry,selected));
  attempt(()=>{
   const sourceItem=bar.items[selected.index];
   const originalOffset=sourceItem?.offset??.5;
   const candidates=selected.index!=null&&!bar.mount
    ?[.15,.3,.5,.7,.85].sort((a,b)=>Math.abs(a-originalOffset)-Math.abs(b-originalOffset)).map(offset=>({...selected,offset}))
    :numeric(frameLayout(run).slots).map(([,slot])=>({...selected,slot})).sort((a,b)=>Math.abs(a.slot-selected.slot)-Math.abs(b.slot-selected.slot));
   for(const position of candidates){
    try{
     const copy=mountPart(run,part,position);
     if(sourceItem){
      const copied=copy.run.merchandising.find(entry=>sameSlot(entry,copy.selection)).items[copy.selection.index];
      Object.assign(copied,{...sourceItem,offset:copied.offset});
    }
    commit(copy.run,copy.selection);return;
    }catch{}
   }
   throw Error('No compatible position is available for this duplicate.');
  });
 }
 function removeSelected(){
  if(!selected)return;
  attempt(()=>{
   const bar=run.merchandising.find(entry=>sameSlot(entry,selected));
   const items=selected.index==null?bar.items:[bar.items[selected.index]];
   if(items.some(item=>item.product||item.visual)&&!confirm('Removing this component also removes its product display. Continue?'))return;
   commit(removeMount(run,selected));report('Component removed.');
  });
 }
 function inventoryCards(){
  inventory.replaceChildren();
  const query=search.value.trim().toLowerCase();
  for(const part of parts){
   if(query&&!(part.name+' '+part.code).toLowerCase().includes(query)||options.value&&category(part)!==options.value||compatibleOnly.checked&&!accepts(run,part))continue;
   const card=button('',()=>choose(part));card.className='builder-part';
   card.draggable=true;card.dataset.code=part.code;card.setAttribute('aria-pressed',String(pending===part));
   const thumb=document.createElement('span');thumb.className='builder-thumb';thumb.dataset.kind=part.kind;
   const fallback=thumbnail(part);
   if(fallback){const image=new Image();image.alt='';image.src=fallback;thumb.append(image);}
   if(/^\d+$/.test(part.code)){
    const img=new Image();img.alt='';img.loading='lazy';img.onload=()=>thumb.replaceChildren(img);
    img.src=part.code==='5428535'?'./reference/catalogue/2-49.png':'./reference/'+part.code+'.png';
   }
   const label=document.createElement('span');label.textContent=part.name;
   const code=document.createElement('small');code.textContent=part.code;
   label.append(code);card.append(thumb,label);inventory.append(card);
   card.ondragstart=event=>{pending=part;selected=null;offset=.5;event.dataTransfer.setData('text/plain',part.code);renderScene();};
   card.ondragend=()=>{hideGhost();refresh();};
  }
 }
 options.add(new Option('All categories',''));
 for(const name of [...new Set(parts.map(category))].sort())options.add(new Option(name,name));
 search.oninput=options.onchange=compatibleOnly.onchange=inventoryCards;
 function put(group,material,x,y,z,w,h,d,data={}){
  const mesh=new T.Mesh(box,material);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.userData=data;group.add(mesh);return mesh;
 }
 function renderScene(){
  assembly.traverse(object=>{if(object.isInstancedMesh)object.dispose();});
  assembly.clear();slots.clear();pick.clear();assemblyPick.clear();
  const position=current();
  for(const row of rows){
   const model=worldRun(row);
   const rendered=drawRun(model,assemblySelected&&row.id===active,colors,draw);
   rendered.traverse(object=>{if(object.layers.isEnabled(5))object.layers.enable(0);});
   assembly.add(rendered);
   if(!initial){
    const {height,spine}=frameLayout(model);
    put(assemblyPick,pickMaterial,row.x,height/2,row.z+spine,model.width,height,.12,{id:row.id});
    put(assemblyPick,pickMaterial,row.x,.07,row.z,model.width,.14,model.depth,{id:row.id});
   }
  }
  if(!position){draw();return;}
  pick.position.set(position.x,0,position.z);slots.position.copy(pick.position);
  scene.updateMatrixWorld(true);
  const span=run.width/run.bays,frame=frameLayout(run);
  if(showSlots||pending){
   for(let b=1;b<=run.bays;b++)for(let s=1;s<=frame.slots;s++){
    const key={bay:b,face,slot:s},bar=run.merchandising.find(entry=>sameSlot(entry,key));
    const directMount=pending&&(pending.kind==='bar'||pending.code==='5104408');
    const usable=!pending||accepts(run,pending)&&(directMount?!bar:Boolean(bar&&!bar.mount));
    if(!usable&&!(b===bay&&s===slot))continue;
    const position=localAttachments(run,{...key,items:[]});
    put(slots,!usable?invalidMarker:pending&&(pending===highBar||pending.kind!=='bar')?reviewMarker:markerMaterial,position.x,position.y,position.z+position.face*.04,
     span*(b===bay&&s===slot?.55:.12),.012,.01,key).renderOrder=2;
   }
  }
  run.merchandising.forEach(bar=>{
   const position=localAttachments(run,bar);
   if(!bar.mount){
    put(pick,pickMaterial,position.x,position.y,position.z,position.span-.035,.025,.028,{...bar,index:undefined});
    if(selected&&sameSlot(bar,selected)&&selected.index==null)
     put(slots,selectedMaterial,position.x,position.y,position.z,position.span-.025,.035,.038);
   }
  });
  for(const shape of attachmentObstacles([run])){
   const [,bar,index]=shape.id.slice(run.id.length).split(':');
   const entry=run.merchandising[Number(bar)],height=shape.height-shape.bottom,y=(shape.bottom+shape.height)/2;
   put(pick,pickMaterial,shape.x,y,shape.z,shape.width,height,shape.depth,{...entry,index:Number(index)});
   if(selected&&sameSlot(entry,selected)&&selected.index===Number(index))
    put(slots,selectedMaterial,shape.x,y,shape.z,shape.width+.01,height+.01,shape.depth+.01);
  }
  draw();
 }
 function cast(event){
  const bounds=canvas.getBoundingClientRect();
  ray.setFromCamera(new T.Vector2((event.clientX-bounds.left)/bounds.width*2-1,1-(event.clientY-bounds.top)/bounds.height*2),camera);
 }
 function target(event){
  cast(event);
  const row=current();
  if(!row)return null;
  const frame=frameLayout(run),side=face===2?-1:1;
  const point=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,0,1),-(row.z+frame.spine+side*.064)),new T.Vector3());
  if(point)point.x-=row.x;
  if(!point||Math.abs(point.x)>run.width/2||point.y<.1||point.y>frame.height+.02)return null;
  const span=run.width/run.bays;
  const b=Math.min(run.bays,1+Math.floor((point.x+run.width/2)/span));
  let s=T.MathUtils.clamp(Math.round((point.y-.12)*frame.slots/(frame.height-.18)),1,frame.slots);
  const currentPart=pending??(activeDrag?.selection&&selectedPart());
  if(currentPart&&currentPart.kind!=='bar'&&currentPart.code!=='5104408'){
   const nearby=run.merchandising.filter(bar=>bar.bay===b&&bar.face===face&&!bar.mount&&Math.abs(bar.slot-s)<=2)
    .sort((a,b)=>Math.abs(a.slot-s)-Math.abs(b.slot-s));
   if(nearby.length)s=nearby[0].slot;
  }
  const x=span*(b-.5)-run.width/2;
  return {bay:b,slot:s,face,offset:T.MathUtils.clamp(.5+(point.x-x)/(span-.06),0,1)};
 }
 function hideGhost(){
  ghost.clear();draw();
 }
 function preview(position,part,source){
  ghost.clear();
  if(!position||!part){draw();return;}
  const row=current();
  ghost.position.set(row.x,0,row.z);
  const {x,y,z,span}=localAttachments(run,{...position,items:[]});
  try{
   const result=mountPart(run,part,position,source);
   ghostMaterial.color.setHex(part.code==='5104406'||part.code==='5428596'?validColor:unknownColor);
   const selection=result.selection,index=result.run.merchandising.findIndex(bar=>sameSlot(bar,selection));
   const mount=localAttachments(result.run,result.run.merchandising[index]);
   if(selection.index==null)put(ghost,ghostMaterial,x,y,z,span-.035,.023,.024);
   const items=selection.index==null?mount.items:[mount.items[selection.index]];
   for(const item of items){
    const origin=(a,b,c)=>[item.x+mount.face*a,mount.y+b,mount.front+mount.face*c];
    drawAttachment(item.definition??part,0,0,0,item.reach,storeBeam,{
     box:(a,b,c,w,h,d)=>put(ghost,ghostMaterial,...origin(a,b,c),w,h,d),
     rod:(a,b,r)=>{
      const start=new T.Vector3(...origin(...a)),end=new T.Vector3(...origin(...b)),axis=end.clone().sub(start);
      const mesh=new T.Mesh(cylinder,ghostMaterial);mesh.position.copy(start.lerp(end,.5));
      mesh.scale.set(r,axis.length(),r);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());ghost.add(mesh);
     },gauge:attachmentGauge,rodScale:1,widthMm:item.widthMm
    });
   }
   report(evidence(part),part.kind==='bar'&&part!==highBar?'':'review');
  }catch(error){
   ghostMaterial.color.setHex(errorColor);put(ghost,ghostMaterial,x,y,z,span*.3,.028,.07);
   report(error.message,'error');
  }
  draw();
 }
 function placementShapes(row){
  const model=worldRun(row);
  return [...frameBaseFootprints(model),...attachmentObstacles([model]),...displayTargets([model])];
 }
 function canPlace(candidate){
  const others=rows.filter(row=>row.id!==candidate.id).flatMap(placementShapes);
  return !placementShapes(candidate).some(shape=>others.some(other=>overlaps(shape,other)));
 }
 function floorPosition(event){
  cast(event);
  const point=ray.ray.intersectPlane(floor,new T.Vector3());
  return point&&{x:Math.round(point.x*10)/10,z:Math.round(point.z*10)/10};
 }
 function placement(event,entry){
  const point=floorPosition(event);
  return point&&{...entry,...point};
 }
 function placementFeedback(message){
  if(placementMessage.textContent!==message)placementMessage.textContent=message;
 }
 function previewAssembly(candidate){
  ghost.clear();ghost.position.set(0,0,0);
  if(candidate){
   const valid=canPlace(candidate);
   ghostMaterial.color.setHex(valid?validColor:errorColor);
   if(pendingAssembly)placementFeedback(valid?'Release or click to place.':'This spot overlaps an assembly. Try an open spot.');

   for(const {x,z,width,depth} of frameBaseFootprints(worldRun(candidate)))
    put(ghost,ghostMaterial,x,.011,z,width,.02,depth);
  }else if(pendingAssembly)placementFeedback('Aim at the floor grid or choose Place beside.');
  draw();
 }
 function placeAssembly(candidate){
  if(!candidate){placementFeedback('Aim at the floor grid or choose Place beside.');return false;}
  if(!canPlace(candidate)){
   const message='This spot overlaps an assembly. Try an open spot.';
   if(pendingAssembly)placementFeedback(message);
   else report(message,'error');
   return false;
  }
  remember();
  rows=rows.some(row=>row.id===candidate.id)
   ?rows.map(row=>row.id===candidate.id?{...row,x:candidate.x,z:candidate.z}:row)
   :[...rows,candidate];
  loadRow(candidate.id);renderActions();refresh();report('Assembly placed.');return true;
 }
 function chooseAssembly(next,title=''){
  pending=null;selected=null;assemblySelected=false;
  const id='workspace-assembly-'+(++assemblySequence);
  pendingAssembly={id,run:{...next,id},original:null,name:title,savedName:'',template:null,x:0,z:0};
  refresh();
  placementFeedback((title||next.type)+' selected. Drop or click on the floor.');
 }
 $('[data-place-beside]').onclick=()=>{
  if(!pendingAssembly)return;
  const placed=rows.flatMap(placementShapes);
  const own=placementShapes(pendingAssembly);
  const right=placed.length?Math.max(...placed.map(shape=>shape.x+shape.width/2)):null;
  const left=Math.min(...own.map(shape=>shape.x-shape.width/2));
  const x=right==null?0:Math.ceil((right-left+.2)*10)/10;
  hideGhost();
  if(placeAssembly({...pendingAssembly,x,z:current()?.z??0})){
   cameraSelect.value='Perspective';cameraView('Perspective',true);
  }
 };
 $('[data-cancel-placement]').onclick=()=>{pendingAssembly=null;hideGhost();refresh();};
 function deleteAssembly(){
  if(!current()||initial)return;
  if(run.merchandising.some(bar=>bar.items.some(item=>item.product||item.visual))&&
   !confirm('Deleting this assembly also deletes its product displays. Continue?'))return;
  remember();rows=rows.filter(row=>row.id!==active);
  loadRow(null);renderActions();refresh();report('Assembly deleted.');
 }
 function assemblySource(label,getRun,getName){
  const source=button(label,()=>chooseAssembly(getRun(),getName?.()));
  source.draggable=true;
  source.ondragstart=event=>{chooseAssembly(getRun(),getName?.());event.dataTransfer.setData('application/x-fixture-assembly','assembly');};
  source.ondragend=hideGhost;
  return source;
 }
 canvas.ondragover=event=>{
  if(pendingAssembly){event.preventDefault();previewAssembly(placement(event,pendingAssembly));}
  else if(pending){event.preventDefault();preview(target(event),pending);}
 };
 canvas.ondragleave=hideGhost;
 canvas.ondrop=event=>{
  event.preventDefault();hideGhost();
  if(pendingAssembly){placeAssembly(placement(event,pendingAssembly));return;}
  const position=target(event);if(position&&pending)place(position);
 };
 canvas.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  const position=target(event);
  const hit=ray.intersectObjects(pick.children)[0];
  const rowHit=ray.intersectObjects(assemblyPick.children)[0]?.object.userData.id;
  if(!pendingAssembly&&!hit&&!rowHit&&!(pending&&position))return;
  event.stopImmediatePropagation();
  controls.enabled=false;canvas.setPointerCapture(event.pointerId);
  activeDrag={id:event.pointerId,x:event.clientX,y:event.clientY};
  if(pendingAssembly||pending)return;
  if(hit){activeDrag.selection=hit.object.userData;select(activeDrag.selection);return;}
  syncRow();loadRow(rowHit);activeDrag.assembly=current();
  renderActions();refresh();
 },true);
 canvas.onpointermove=event=>{
  if(activeDrag?.id!==event.pointerId&&!pending&&!pendingAssembly)return;
  if((activeDrag?.selection||activeDrag?.assembly)&&Math.hypot(event.clientX-activeDrag.x,event.clientY-activeDrag.y)<5)return;
  const entry=pendingAssembly??activeDrag?.assembly;
  if(entry){previewAssembly(placement(event,entry));return;}
  preview(target(event),pending??(selected&&selectedPart()),activeDrag?.selection);
 };
 canvas.onpointerleave=()=>{if(!activeDrag)hideGhost();};
 canvas.onpointerup=event=>{
  if(activeDrag?.id!==event.pointerId)return;
  const drag=activeDrag;activeDrag=null;controls.enabled=true;hideGhost();
  if((drag.selection||drag.assembly)&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<5)return;
  const entry=pendingAssembly??drag.assembly;
  if(entry){placeAssembly(placement(event,entry));return;}
  const position=target(event);if(position)place(position,pending??(selected&&selectedPart()),drag.selection);
 };
 canvas.onpointercancel=()=>{activeDrag=null;controls.enabled=true;hideGhost();};
 const cameraSelect=field(tools,'Camera','Perspective',['Perspective','Front','Rear','Side'].map(name=>[name,name]),value=>{cameraView(value);queueMicrotask(()=>{cameraSelect.value=value;});});
 const undoButton=button('Undo',()=>step(undo,redo)),redoButton=button('Redo',()=>step(redo,undo));
 setHistoryIcon(undoButton,'Undo');setHistoryIcon(redoButton,'Redo');
 tools.append(undoButton,redoButton,button('Reset camera',()=>{cameraSelect.value='Perspective';cameraView();}),
  button('Mounting slots',event=>{showSlots=!showSlots;event.currentTarget.setAttribute('aria-pressed',String(showSlots));renderScene();}),
  button('Clear assembly',()=>{if(run.merchandising.length&&confirm('Clear all mounted components and their product displays?'))commit({...run,merchandising:[]});}));
 host.addEventListener('keydown',keyboard);
 function keyboard(event){
  if(event.key==='Escape'&&(pending||pendingAssembly||activeDrag)){event.preventDefault();event.stopPropagation();pending=pendingAssembly=null;activeDrag=null;controls.enabled=true;hideGhost();refresh();return;}
  if(event.target.closest('input,textarea,select,[contenteditable]'))return;
  const key=event.key.toLowerCase(),command=event.ctrlKey||event.metaKey;
  if(command&&key==='z'){event.preventDefault();event.shiftKey?step(redo,undo):step(undo,redo);}
  if(command&&key==='d'){event.preventDefault();duplicate();}
  if(key==='delete'||key==='backspace'){event.preventDefault();if(assemblySelected)deleteAssembly();else removeSelected();}
 }
 const actions=$('[data-actions]');
 const name=document.createElement('input');name.placeholder='Fixture name';name.maxLength=64;name.setAttribute('aria-label','Fixture name');
 function save(asNew){
  const item=library.save(makeTemplate(name.value,run,asNew?null:template));
  if(!initial){template=item;original=run;savedName=name.value=item.name;}
  syncRow();renderActions();renderLibrary();report('Saved '+item.name+'.');
 }
 function renderActions(){
  actions.replaceChildren();
  if(!current())return;
  actions.append(name);
  if(initial){
   const applyButton=button('Apply to Store Plan',()=>attempt(()=>{apply({...run,x:initial.x,z:initial.z,rotation:initial.rotation});close();}));
   applyButton.className='primary-action';
   actions.append(applyButton,button('Save as Template',()=>attempt(()=>save(true))),button('Cancel',()=>{if(discard())close();}));
  }else{
   const saveButton=button(template?'Save Template':'Save to My Fixtures',()=>attempt(()=>save(false)));
   saveButton.className='primary-action';
   actions.append(saveButton);
   if(template)actions.append(button('Save as New Template',()=>attempt(()=>save(true))));
  }
 }
 const libraryTools=$('[data-library-tools]'),libraryResults=$('[data-library]');
 const librarySearch=document.createElement('input');librarySearch.type='search';librarySearch.placeholder='Search fixtures';librarySearch.setAttribute('aria-label','Search fixtures');
 const importInput=document.createElement('input');importInput.type='file';importInput.accept='.json,application/json';importInput.hidden=true;
 importInput.onchange=async()=>{
  const file=importInput.files[0];importInput.value='';if(!file)return;
  try{
   const imported=validateTemplate(JSON.parse(await file.text()));
   library.save({...imported,id:crypto.randomUUID()});renderLibrary();report('Fixture imported.');
  }catch(error){report(error.message,'error');}
 };
 const typeFilter=document.createElement('select');typeFilter.setAttribute('aria-label','Filter fixtures by grid');
 typeFilter.append(new Option('All grids',''),...types.map(type=>new Option(type,type)));typeFilter.onchange=renderLibrary;
 librarySearch.oninput=renderLibrary;
 const assemblyInventory=$('[data-assembly-inventory]');
 if(!initial){
  const heading=document.createElement('h2');heading.textContent='Assemblies';
  const hint=document.createElement('p');hint.className='muted';hint.textContent='Drag a grid onto the floor, or select one to place it.';
  assemblyInventory.append(heading,hint);
  for(const type of types){
   const source=assemblySource(type,()=>newGrid(type));source.className='builder-assembly-source';
   source.prepend(fixtureThumbnail(newGrid(type)));assemblyInventory.append(source);
  }
 }
 libraryTools.append(librarySearch,typeFilter,button('Import JSON',()=>importInput.click()),importInput);
 function renderLibrary(){
  libraryResults.replaceChildren();
  attempt(()=>{
   const entries=library.list().filter(item=>item.name.toLowerCase().includes(librarySearch.value.trim().toLowerCase())&&(!typeFilter.value||item.assembly.type===typeFilter.value));
   if(!entries.length){libraryResults.textContent='No matching saved fixtures.';return;}
   for(const item of entries){
    const row=document.createElement('article');row.className='builder-library-row';
    const text=document.createElement('span');text.textContent=item.name+' · '+item.assembly.type+' · '+item.assembly.width.toFixed(2)+' × '+item.assembly.depth.toFixed(2)+' m';
    row.append(fixtureThumbnail(item.assembly),text);
    if(!initial)row.append(assemblySource('Place copy',()=>instantiate(item),()=>item.name),button('Edit template',()=>{
     syncRow();
     const loaded=rows.find(entry=>entry.template?.id===item.id);
     if(loaded){loadRow(loaded.id);renderActions();refresh();cameraView();return;}
     const next=instantiate(item);
     const entry={id:next.id,run:next,original:next,x:0,z:0,name:item.name,savedName:item.name,template:item};
     while(!canPlace(entry))entry.x+=Math.max(1,next.width);
     remember();rows=[...rows,entry];loadRow(entry.id);renderActions();refresh();cameraView();
    }));
    row.append(button('Rename',()=>attempt(()=>{
     const value=prompt('Fixture name',item.name);if(value==null)return;
     const saved=library.save(makeTemplate(value,instantiate(item),item));
     if(template?.id===item.id){template=saved;if(name.value===savedName)name.value=saved.name;savedName=saved.name;}
     rows=rows.map(entry=>entry.template?.id===item.id?{...entry,template:saved,
      name:entry.name===entry.savedName?saved.name:entry.name,savedName:saved.name}:entry);
     renderLibrary();
    })),button('Duplicate',()=>attempt(()=>{
     library.save(makeTemplate(item.name.slice(0,59)+' copy',instantiate(item)));renderLibrary();
    })),button('Export JSON',()=>download(item)),button('Delete',()=>attempt(()=>{
     if(!confirm('Delete '+item.name+' from My Fixtures?'))return;
     library.remove(item.id);
     if(template?.id===item.id){template=null;renderActions();}
     rows=rows.map(entry=>entry.template?.id===item.id?{...entry,template:null}:entry);
     renderLibrary();
    })));
    libraryResults.append(row);
   }
  });
 }
 function refresh(){
  bay=Math.min(bay,run.bays);face=Math.min(face,run.faces);slot=Math.min(slot,frameLayout(run).slots);
  undoButton.disabled=!undo.length;redoButton.disabled=!redo.length;
  renderProperties();
  placementTools.hidden=!pendingAssembly;
  viewport.classList.toggle('placing-assembly',Boolean(pendingAssembly));
  selectionActions.hidden=!selected&&!assemblySelected;
  selectionActions.replaceChildren();
  if(selected){
   const part=selectedPart();
   const label=document.createElement('strong');label.textContent=part?.name??'Selected component';
   const edit=button('Edit component',()=>settings.querySelector('[aria-label="Mounting slot"]').focus());
   edit.disabled=!part;
   selectionActions.append(label,edit,button('Delete component',removeSelected));
  }
  if(assemblySelected&&current()){
   const label=document.createElement('strong');label.textContent=name.value.trim()||run.type;
   selectionActions.append(label,button('Edit assembly',()=>grid.querySelector('[aria-pressed="true"]').focus()),
    button('Delete assembly',deleteAssembly));
  }
  inventoryCards();renderScene();
 }
 function beforeUnload(event){
  if(dirty()){event.preventDefault();event.returnValue='';}
 }
 window.addEventListener('beforeunload',beforeUnload);
 function close(){
  observer.disconnect();controls.dispose();
  assembly.traverse(object=>{if(object.isInstancedMesh)object.dispose();});
  for(const material of [markerMaterial,invalidMarker,reviewMarker,selectedMaterial,pickMaterial,ghostMaterial])material.dispose();
  renderer.dispose();
  host.removeEventListener('keydown',keyboard);window.removeEventListener('beforeunload',beforeUnload);
  host.replaceChildren();onClose?.();
 }
 renderActions();renderLibrary();refresh();cameraView();
 return {cancel(){if(discard())close();}};
}
