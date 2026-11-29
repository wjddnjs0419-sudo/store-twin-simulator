import {setHistoryIcon} from './history-button.js';
import {fixtureThumbnail,openFixtureBuilder} from './fixture-builder.js';
import {editable,fixtureLibrary,fitsStore,instantiate,makeTemplate,newGrid} from './fixture-assembly.js';
import {drawPlanningRun} from './store-grid.js';
import { highGridHasPartition } from './frame-layout.js';
import { familyCommercialLM } from './l65-families.js';
import { quantities,partStatuses } from './merch.js';
import { makeNavigation } from './navigation.js';
import { splitRun,joinRuns,replaceGridType } from './grid-runs.js';
import { visuals } from './visual-merch.js';
import { withinFloor } from './floor-boundary.js';
import { encodeScenario,decodeScenario } from './scenario-library.js';
import { inspectLayout,layoutEnvelopes } from './layout-inspection.js';
import { mountMerch } from './merch-panel.js';
import * as T from 'three';
import { commercialLM, footprint, gap, overlaps, types, zones, withFaceZone } from './layout.js';

export function mountEditor({scenario,library,storeId='l65',models,architecture,baseline,fixtures,accessOverlay,renderer,scene,getCamera,controls,restoreControls,updateScene,draw,canSelect=()=>true,canDrag=()=>true}){
 const panel=document.createElement('section');
 panel.className='card';
 panel.innerHTML=`<h2>Edit layout</h2>
 <p class="muted" id="editor-hint">Select a fixture on the plan to move it or edit its display.</p>
 <div class="editor-switch" aria-label="Fixture editing">
 <button type="button" data-mode="implementation" data-editor-mode>Fixture layout</button>
 <button type="button" data-mode="merchandising" data-editor-mode>Edit display</button></div>
 <label for="layout-view">Layout</label>
 <select id="layout-view"><option>Proposal</option><option>Baseline</option></select>
 <details id="fixture-picker"><summary>Find a fixture</summary><label>Filter by sport or family<input id="run-filter" type="search"></label>
 <label for="run-select">Fixture rows</label><select id="run-select" multiple size="5" aria-describedby="editor-hint"></select></details>
 <div id="implementation-controls"><div class="fixture-placement"><label for="new-grid-type">Fixture to add</label><select id="new-grid-type"></select><label>Placement sport<select id="placement-zone"></select></label><label>Placement rotation<select id="placement-rotation"></select></label>
 <div class="slot-actions"><button id="place-fixture" type="button" class="primary-action" aria-pressed="false">Place fixture</button></div>
 <p class="muted" id="placement-status" role="status"></p></div><form id="run-fields"></form><div class="slot-actions" id="layout-actions"></div><details id="fixture-tools"><summary>Fixture tools</summary><div class="slot-actions"></div></details>
 <details id="scenario-files"><summary>Saved layouts and files</summary><label>Snapshot name<input id="snapshot-name" maxlength="64"></label>
 <label>Saved snapshots<select id="snapshot-list"></select></label>
 <div class="slot-actions"><button id="save-snapshot" type="button">Save snapshot</button><button id="load-snapshot" type="button">Load snapshot</button><button id="duplicate-snapshot" type="button">Duplicate snapshot</button><button id="rename-snapshot" type="button">Rename snapshot</button></div>
 <div class="slot-actions"><button id="export-layout" type="button">Export layout JSON</button><button id="import-layout" type="button">Import layout JSON</button></div>
 <input id="layout-file" type="file" accept=".json,application/json" hidden></details>
 <details id="commercial-lm"><summary>Commercial LM comparison</summary><div class="analysis-table"></div></details>
 <details id="layout-review"><summary>Layout review</summary>
 <p class="muted">Check projected fixture and display envelopes against the traced floor and fixed obstacles.</p>
 <label>Minimum planning clearance (m)<input id="clearance-threshold" type="number" min="0" max="5" step=".05" value="1.2" required></label>
 <button type="button">Check entire layout</button><ul class="review-results"></ul>
 </details><details id="inventory-difference"><summary>Fixture inventory difference</summary>
 <p class="muted">Modeled quantities for the immutable store baseline and current proposal.</p>
 <div class="analysis-table"></div><button type="button">Export inventory difference CSV</button>
 </details><p class="muted" role="status"></p></div>`;
 document.querySelector('.workspace aside').prepend(panel);
 const merch=document.createElement('section');merch.className='card';panel.after(merch);
 const assets=document.createElement('details');assets.className='card';
 assets.innerHTML=`<summary>Local 3D asset</summary><p class="muted">Save a self-contained GLB or glTF for this store in this browser.</p>
 <label>Display asset type<select></select></label><label>Exact product name or shoe code (optional)<input type="text" maxlength="160"></label><label>Model file<input type="file" accept=".glb,.gltf"></label><button type="button">Remove model for this target</button><p class="muted" role="status"></p>`;
 merch.after(assets);
 const assetType=assets.querySelector('select'),modelFile=assets.querySelector('input[type=file]'),productName=assets.querySelector('input[type=text]'),assetStatus=assets.querySelector('[role=status]');
 for(const name of Object.keys(visuals))assetType.add(new Option(name,name));
 const removeAsset=assets.querySelector('button');
 const refreshAssets=()=>updateScene(runs(),selected);
 modelFile.onchange=async()=>{
  const file=modelFile.files[0],kind=assetType.value,product=productName.value.trim();
  modelFile.value='';if(!file)return;
  modelFile.disabled=removeAsset.disabled=true;
  try{
   const saved=await models.save(product?'product':'visual',product||kind,file,refreshAssets);
   assetStatus.textContent='Loaded '+(product||kind)+(saved?' and saved in this browser.':' for this session. Browser storage is unavailable.');
  }catch(e){assetStatus.textContent=e.message;}
  finally{modelFile.disabled=removeAsset.disabled=false;}
 };
 removeAsset.onclick=async()=>{
  const product=productName.value.trim();
  modelFile.disabled=removeAsset.disabled=true;
  try{
   await models.remove(product?'product':'visual',product||assetType.value,refreshAssets);
   assetStatus.textContent='Default display restored for this target.';
  }catch(e){assetStatus.textContent=e.message;}
  finally{modelFile.disabled=removeAsset.disabled=false;}
 };
 const renderMerch=mountMerch(merch,()=>scenario.runs,(id,changes)=>apply(scenario.runs.map(r=>r.id===id?{...r,...changes}:r)));
 const [view,list]=panel.querySelectorAll('select'),fields=panel.querySelector('#run-fields');
 const status=panel.querySelector('#implementation-controls > [role=status]');
 let selected=new Set(),focusedId=null,drag=null,layoutEditing=false;
 const buttons={};
 const readOnly=()=>view.value==='Baseline';
 const runs=()=>readOnly()?baseline:scenario.runs;
 const apply=next=>{scenario.replace(next);refresh();};
 const patch=(fn)=>apply(scenario.runs.map(r=>selected.has(r.id)?fn(r):r));
 function button(name,fn){
  const b=document.createElement('button');b.type='button';b.textContent=name;panel.querySelector(['Rotate','Undo','Redo','Save','Edit in Fixture Builder','Delete fixture'].includes(name)?'#layout-actions':'#fixture-tools .slot-actions').append(b);
  if(name==='Rotate'){
   b.textContent='Rotate 90°';
   b.id='rotate-selection';
   b.title='Rotate selected fixtures (R)';
   b.setAttribute('aria-keyshortcuts','R');
   document.querySelector('#viewport').append(b);
  }
  if(name==='Undo'||name==='Redo')setHistoryIcon(b,name);
  buttons[name]=b;b.onclick=()=>{try{fn();}catch(e){status.textContent=e.message;}};
 }
 const newType=panel.querySelector('#new-grid-type'),zoneSelect=panel.querySelector('#placement-zone'),rotationSelect=panel.querySelector('#placement-rotation');
 for(const zone of zones)zoneSelect.add(new Option(zone,zone));
 for(const rotation of [0,90,180,270])rotationSelect.add(new Option(rotation+'°',rotation));
 const customLibrary=fixtureLibrary(localStorage),customOptions=document.createElement('optgroup');
 customOptions.label='My Fixtures';
 const custom=new Map(),customCards=document.createElement('div');
 customCards.className='placement-templates';
 newType.after(customCards);
 function refreshTemplates(){
  const value=newType.value;
  custom.clear();customOptions.replaceChildren();customCards.replaceChildren();
  try{
   for(const item of customLibrary.list()){
    const id='custom:'+item.id;
    custom.set(id,item);
    const label=item.name+' · '+item.assembly.type+' · '+item.assembly.width.toFixed(2)+' × '+item.assembly.depth.toFixed(2)+' m';
    customOptions.append(new Option(label,id));
    const card=document.createElement('button');card.type='button';card.draggable=true;card.append(fixtureThumbnail(item.assembly),label);
    card.onclick=()=>{if(readOnly())return;newType.value=id;setPlacement(true,'Click an empty area to place '+item.name+'.');};
    card.ondragstart=event=>{
     if(readOnly()||!canSelect()){event.preventDefault();return;}
     newType.value=id;setPlacement(true,'Drag onto the floor to place '+item.name+'.');
     event.dataTransfer.setData('application/x-store-fixture',id);
    };
    card.ondragend=()=>clearPlacementPreview();
    customCards.append(card);
   }
  }catch(error){status.textContent=error.message;}
  if([...newType.options].some(option=>option.value===value))newType.value=value;
 }
 window.addEventListener('focus',refreshTemplates);
 const placeButton=panel.querySelector('#place-fixture'),placementStatus=panel.querySelector('#placement-status');
 const templates=new Map();
 const fixedOptions=document.createElement('optgroup');fixedOptions.label='Standard fixed fixtures';
 const signatures=new Set(),labels=new Set();
 for(const feature of architecture.obstacles){
  const name=(feature.name??feature.id??'Fixed fixture').replace(/ \d+$/,'');
  const signature=JSON.stringify([name,feature.width,feature.depth,feature.height,feature.color]);
  if(signatures.has(signature))continue;
  signatures.add(signature);
  const key='fixed:'+templates.size;
  templates.set(key,{...feature,name,template:feature.id??key});
  const label=labels.has(name)?name+' · '+feature.width.toFixed(2)+' × '+feature.depth.toFixed(2)+' m':name;
  labels.add(name);
  fixedOptions.append(new Option(label,key));
 }
 const gridOptions=document.createElement('optgroup');
 gridOptions.label='Standard Fixtures';
 for(const type of types)gridOptions.append(new Option(type,type));
 newType.append(fixedOptions,gridOptions,customOptions);
 refreshTemplates();
 let placing=false,moving=false,placementPointer=null,preview=null;
 function clearPlacementPreview(){
  if(!preview)return;
  scene.remove(preview);preview.traverse(object=>{if(object.isMesh)object.material.dispose();});preview=null;draw();
 }
 function candidate(point){
  const fixed=templates.get(newType.value),saved=custom.get(newType.value);
  const position={id:crypto.randomUUID(),x:point.x,z:point.z,rotation:Number(rotationSelect.value),zone:zoneSelect.value};
  if(saved)return instantiate(saved,position);
  if(fixed)return {...newGrid('High L-Grid'),...position,type:'Fixed fixture',width:fixed.width,depth:fixed.depth,
   fixedFixture:{template:fixed.template,name:fixed.name,height:fixed.height??2.7,color:fixed.color??'#677683'}};
  return {...newGrid(newType.value),...position};
 }
 function setPlacement(enabled,message='',move=false){
  placing=enabled;moving=move;placementPointer=null;clearPlacementPreview();
  placeButton.setAttribute('aria-pressed',String(enabled));
  placeButton.textContent=enabled?(moving?'Cancel move':'Cancel placement'):'Place fixture';
  placementStatus.textContent=message;
  renderer.domElement.classList.toggle('placing-fixture',enabled);
 }
 placeButton.onclick=()=>setPlacement(!placing,placing?'':'Click an empty area of the floor to place this fixture.');
 newType.onchange=()=>{if(placing)setPlacement(true,'Click an empty area of the floor to place this fixture.');};
 function moveTo(point){
  const rows=scenario.runs.filter(row=>selected.has(row.id));
  const anchor=rows.find(row=>row.id===focusedId)??rows[0];
  if(!anchor)return [];
  const dx=point.x-anchor.x,dz=point.z-anchor.z;
  return rows.map(row=>({...row,x:row.x+dx,z:row.z+dz}));
 }
 function addAt(point){
  if(moving){
   const next=moveTo(point);
   const others=scenario.runs.filter(row=>!selected.has(row.id));
   if(!next.length||next.some(row=>!fitsStore(row,others,architecture))){
    placementStatus.textContent='Choose an empty spot where the whole selection fits.';
    return;
   }
   const replacements=new Map(next.map(row=>[row.id,row]));
   apply(scenario.runs.map(row=>replacements.get(row.id)??row));
   setPlacement(false,'Fixture selection moved.');
   return;
  }
  const entry=candidate(point);
  if(!fitsStore(entry,runs(),architecture)){
   placementStatus.textContent='Choose an empty spot where the whole fixture fits.';
   return;
  }
  if(runs().length>=500){setPlacement(false,'This layout has reached its 500-fixture limit.');return;}
  const previousSelection=selected;
  selected=new Set([entry.id]);
  try{
   apply([...scenario.runs,entry]);
   setPlacement(false,(custom.get(newType.value)?.name??entry.fixedFixture?.name??entry.type)+' added.');
  }catch(error){
   selected=previousSelection;
   placementStatus.textContent=error.message;
  }
 }
 const singleGrid=()=>{
  const rows=scenario.runs.filter(row=>selected.has(row.id));
  const target=rows.length===1?rows[0]:rows.find(row=>row.id===focusedId&&row.groupId&&rows.every(member=>member.groupId===row.groupId));
  return editable(target)?target:null;
 };
 button('Edit in Fixture Builder',()=>{
  const original=singleGrid();
  if(!original||readOnly())return;
  const dialog=document.createElement('dialog');dialog.className='fixture-builder-dialog';
  document.body.append(dialog);
  let builder;
  try{
   dialog.showModal();
   builder=openFixtureBuilder(dialog,{run:original,apply:updated=>{
    if(scenario.runs.find(row=>row.id===original.id)!==original)throw Error('This fixture changed while the Builder was open.');
    if(!fitsStore(updated,scenario.runs,architecture,original))
     throw Error('The updated footprint crosses the floor boundary or overlaps another fixture or structure.');
    if(JSON.stringify(updated)!==JSON.stringify(original))apply(scenario.runs.map(row=>row.id===original.id?updated:row));
   },onClose:()=>{dialog.remove();refreshTemplates();buttons['Edit in Fixture Builder'].focus();}});
  }catch(error){dialog.remove();throw error;}
  dialog.oncancel=event=>{event.preventDefault();builder.cancel();};
 });
 button('Save as Template',()=>{
  const run=singleGrid();
  if(!run||readOnly())return;
  const name=prompt('Fixture template name');
  if(name==null)return;
  customLibrary.save(makeTemplate(name,run));refreshTemplates();
  status.textContent='Fixture saved to My Fixtures.';
 });
 button('Move',()=>setPlacement(true,'Click an empty spot to move the selected fixture or group.',true));
 button('Duplicate',()=>{
  const copiesByGroup=new Map();
  const copies=scenario.runs.filter(r=>selected.has(r.id)).map(r=>{
   if(r.groupId&&!copiesByGroup.has(r.groupId))copiesByGroup.set(r.groupId,crypto.randomUUID());
   return {...r,id:crypto.randomUUID(),groupId:copiesByGroup.get(r.groupId),x:r.x+1,z:r.z+1};
  });
  selected=new Set(copies.map(r=>r.id));apply([...scenario.runs,...copies]);
 });
 button('Group',()=>{
  const groupId=crypto.randomUUID();
  patch(run=>({...run,groupId}));
 });
 button('Ungroup',()=>patch(run=>({...run,groupId:undefined})));
 button('Rotate',()=>{
  const centres=new Map();
  for(const run of scenario.runs){
   if(!run.groupId||!selected.has(run.id))continue;
   const centre=centres.get(run.groupId)??{x:0,z:0,count:0};
   centre.x+=run.x;centre.z+=run.z;centre.count++;
   centres.set(run.groupId,centre);
  }
  patch(run=>{
   const centre=centres.get(run.groupId),rotation=(run.rotation+90)%360;
   if(!centre)return {...run,rotation};
   const x=centre.x/centre.count,z=centre.z/centre.count;
   return {...run,x:x-(run.z-z),z:z+(run.x-x),rotation};
  });
  if(scenario.runs.some(run=>selected.has(run.id)&&!fitsStore(run,scenario.runs,architecture)))
   status.textContent='A rotated fixture overlaps another object or crosses the floor boundary. Check the layout before saving.';
 });
 button('Join rows',()=>{
  const [a,b]=scenario.runs.filter(r=>selected.has(r.id));
  if(!a||!b||a.fixedFixture||b.fixedFixture||selected.size!==2)throw Error('Select two rows to join.');
  const joined=joinRuns(a,b);
  selected=new Set([joined.id]);
  apply(scenario.runs.flatMap(r=>r.id===joined.id?[joined]:r.id===a.id||r.id===b.id?[]:[r]));
 });
 button('Delete fixture',()=>{const next=scenario.runs.filter(r=>!selected.has(r.id));selected.clear();apply(next);});
 button('Undo',()=>{scenario.undo();refresh();});
 button('Redo',()=>{scenario.redo();refresh();});
 button('Save',()=>{localStorage.setItem(storeId+'-move-v1',JSON.stringify(scenario.runs));status.textContent='Proposal saved in this browser.';});
 button('Load',()=>{const saved=localStorage.getItem(storeId+'-move-v1');if(!saved)throw Error('No saved proposal.');apply(JSON.parse(saved));});
 const snapshots=panel.querySelector('#snapshot-list');
 function populateSnapshots(){
  const previous=snapshots.value;
  snapshots.replaceChildren(new Option('Choose a saved layout',''));
  try{
   for(const {name} of library.list())snapshots.add(new Option(name,name));
   if([...snapshots.options].some(o=>o.value===previous))snapshots.value=previous;
  }catch(e){status.textContent=e.message;}
 }
 library.subscribe(populateSnapshots);
 populateSnapshots();
 panel.querySelector('#save-snapshot').onclick=()=>{
  try{
   const input=panel.querySelector('#snapshot-name');
   library.save(input.value,scenario.runs);snapshots.value=input.value.trim();
   status.textContent='Saved proposal snapshot.';
  }catch(e){status.textContent=e.message;}
 };
 panel.querySelector('#load-snapshot').onclick=()=>{
  try{
   const item=library.list().find(entry=>entry.name===snapshots.value);
   if(!item)throw Error('Choose a saved layout.');
   view.value='Proposal';selected.clear();apply(item.runs);
  }catch(e){status.textContent=e.message;}
 };
 const snapshotName=panel.querySelector('#snapshot-name');
 for(const action of ['duplicate','rename']){
  panel.querySelector('#'+action+'-snapshot').onclick=()=>{
   try{
    const name=snapshotName.value.trim();
    library[action](snapshots.value,name);
    snapshots.value=name;
    status.textContent=action==='rename'?'Renamed saved proposal.':'Duplicated saved proposal.';
   }catch(error){status.textContent=error.message;}
  };
 }
 const layoutFile=panel.querySelector('#layout-file');
 panel.querySelector('#export-layout').onclick=()=>{
  try{
   const json=encodeScenario(readOnly()?'Store baseline':snapshotName.value,runs(),storeId);
   const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));
   const link=document.createElement('a');link.href=url;link.download=storeId+'-layout.json';link.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
   status.textContent='Exported layout JSON.';
  }catch(e){status.textContent=e.message;}
 };
 panel.querySelector('#import-layout').onclick=()=>layoutFile.click();
 layoutFile.onchange=async()=>{
  const file=layoutFile.files[0];layoutFile.value='';
  if(!file)return;
  try{
   if(file.size>10_000_000)throw Error('Layout file exceeds 10 MB.');
   const item=decodeScenario(await file.text(),storeId);
   view.value='Proposal';selected.clear();apply(item.runs);
   snapshotName.value=item.name;
   status.textContent='Imported as the editable proposal. Save a snapshot to keep it in this browser.';
  }catch(e){status.textContent=e.message;}
 };
 const runFilter=panel.querySelector('#run-filter');
 function populateRows(){
  const query=runFilter.value.trim().toLowerCase();
  list.replaceChildren(...runs().flatMap(r=>{
   const names=[...new Set([r.family,...(r.familyRanges??[]).map(range=>range.name)].filter(Boolean))];
   const label=r.fixedFixture?.name??[r.zone,r.variant==='brick'?'Brick':r.variant==='fitting-baskets'?'Fitting-room baskets':r.type,r.bays+' bays',...(r.groupId?['Grouped']:[]),...names].join(' · ');
   const searchable=[label,...(r.faceZones??[])].join(' ').toLowerCase();
   return searchable.includes(query)||selected.has(r.id)?[new Option(label,r.id,false,selected.has(r.id))]:[];
  }));
 }
 runFilter.oninput=populateRows;
 const review=panel.querySelector('#layout-review'),results=review.querySelector('ul');
 const clearance=review.querySelector('#clearance-threshold');
 const threshold=()=>clearance.validity.valid?clearance.valueAsNumber:1.2;
 let inspected=null,measurement;
 function clearAccessOverlay(){
  for(const mesh of [...accessOverlay.children]){
   mesh.geometry.dispose();mesh.material.dispose();mesh.dispose?.();accessOverlay.remove(mesh);
  }
  measurement=undefined;
 }
 review.ontoggle=()=>{accessOverlay.visible=review.open&&canDrag();draw();};
 clearance.onchange=()=>{inspected=null;refresh();};
 review.querySelector('button').onclick=()=>{
  inspected=runs();
  const issues=inspectLayout(inspected,architecture,threshold());
  results.replaceChildren();
  const navigation=makeNavigation(architecture,inspected);
  const inaccessible=navigation.inaccessibleFloor();
  clearAccessOverlay();
  if(inaccessible.cells.length){
   const tile=new T.PlaneGeometry(inaccessible.step,inaccessible.step).rotateX(-Math.PI/2);
   const matte=new T.MeshBasicMaterial({color:'#d94545',opacity:.62,transparent:true,depthWrite:false});
   const mesh=new T.InstancedMesh(tile,matte,inaccessible.cells.length);
   const matrix=new T.Matrix4();
   inaccessible.cells.forEach(({x,z},index)=>mesh.setMatrixAt(index,matrix.makeTranslation(x,.075,z)));
   accessOverlay.add(mesh);
  }
  const unreachable=document.createElement('li');
  unreachable.textContent='Unreachable walkable floor · '+(inaccessible.cells.length*inaccessible.step**2).toFixed(2)+' m²';
  results.append(unreachable);
  accessOverlay.visible=review.open&&canDrag();
  draw();
  const blocked=architecture.entrances.length-navigation.entranceApproaches.filter((points,index)=>
   points.length===navigation.entranceSampleCounts[index]).length;
  review.querySelector('summary').textContent='Layout review · '+(issues.length+blocked)+' findings';
  architecture.entrances.forEach((entrance,index)=>{
   const row=document.createElement('li');
   const open=navigation.entranceApproaches[index].length;
   const total=navigation.entranceSampleCounts[index];
   const state=open===total?'open':open===0?'blocked':'partially blocked';
   row.textContent=(entrance.name??'Entry '+(index+1))+' · '+state+' · '+open+'/'+total+' walkable approaches';
   results.append(row);
  });
  for(const issue of issues){
   const row=document.createElement('li'),pick=document.createElement('button');
   pick.type='button';
   const name=issue.ids.join(' / ');
   pick.textContent=name+' · '+(issue.kind==='outside'?'Outside floor':issue.kind==='structure'?
    'Overlaps '+issue.feature:issue.kind==='overlap'?'Rows overlap':'Gap '+issue.metres.toFixed(2)+' m'+(issue.feature?' to '+issue.feature:''));
   pick.onclick=()=>{
    if(measurement){
     measurement.geometry.dispose();measurement.material.dispose();accessOverlay.remove(measurement);
     measurement=undefined;
    }
    if(issue.segment){
     const points=issue.segment.map(({x,z})=>new T.Vector3(x,.21,z));
     const material=new T.LineBasicMaterial({color:'#b3431d',depthTest:false});
     measurement=new T.Line(new T.BufferGeometry().setFromPoints(points),material);
     measurement.renderOrder=5;accessOverlay.add(measurement);
    }
    selected=new Set(issue.ids);refresh();
   };
   row.append(pick);results.append(row);
  }
 };
 function showClearance(candidateRuns){
  const current=candidateRuns.filter(run=>selected.has(run.id));
  const limit=threshold();
  const envelopes=layoutEnvelopes;
  const distances=current.flatMap(r=>{
   const others=candidateRuns.filter(other=>other.id!==r.id).flatMap(envelopes).concat(architecture.obstacles);
   return envelopes(r).flatMap(shape=>others.map(other=>({overlap:overlaps(shape,other),gap:gap(shape,other)})));
  });
  const min=Math.min(...distances.filter(r=>r.gap>.002).map(r=>r.gap));
  const outside=current.some(r=>envelopes(r).some(shape=>!withinFloor(shape,architecture.boundary)));
  status.textContent=outside?'A fixture or display crosses the floor boundary.':distances.some(r=>r.overlap)?'Overlap detected.':Number.isFinite(min)
   ?'Nearest clearance '+min.toFixed(2)+' m'+(min<limit?' · below '+limit.toFixed(2)+' m planning threshold.':'.')
   :current.length?current.length+' rows selected.':'';
 }
 const inventory=panel.querySelector('#inventory-difference');
 const inventoryTable=inventory.querySelector('.analysis-table');
 function inventoryRows(){
  const oldCounts=new Map(quantities(baseline)),newCounts=new Map(quantities(scenario.runs));
  const status=partStatuses([...baseline,...scenario.runs]);
  return [...new Set([...oldCounts.keys(),...newCounts.keys()])].sort().map(code=>{
   const before=oldCounts.get(code)??0,after=newCounts.get(code)??0;
   return [code,before,after,after-before,status(code)];
  });
 }
 const inventoryColumns=['Item code','Baseline','Proposal','Change','Status'];
 function showInventory(){
  if(!inventory.open)return;
  const table=document.createElement('table');
  const heading=table.insertRow();
  for(const name of inventoryColumns){
   const cell=document.createElement('th');cell.scope='col';cell.textContent=name;heading.append(cell);
  }
  for(const row of inventoryRows()){
   const tr=table.insertRow();
   for(const value of row)tr.insertCell().textContent=value;
  }
  inventoryTable.replaceChildren(table);
 }
 inventory.ontoggle=showInventory;
 inventory.querySelector('button').onclick=()=>{
  const rows=inventoryRows().map(([code,...rest])=>[
   '"'+(/^[=+@\-]/.test(code)?"'":"")+code.replaceAll('"','""')+'"',...rest
  ].join(','));
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([[inventoryColumns.join(','),...rows].join('\n')],{type:'text/csv'}));
  link.download='l65-fixture-inventory-difference.csv';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
 };
 const lmPanel=panel.querySelector('#commercial-lm');
 function showCommercialLM(){
  if(!lmPanel.open)return;
  const table=document.createElement('table');
  const heading=table.insertRow();
  for(const title of ['Sport / family','Baseline LM','Proposal LM','Change']){
   const cell=document.createElement('th');cell.scope='col';cell.textContent=title;heading.append(cell);
  }
  const before=familyCommercialLM(baseline),after=familyCommercialLM(scenario.runs);
  function addRow(label,a,b,total=false){
   const row=table.insertRow();
   const name=document.createElement(total?'th':'td');name.textContent=label;row.append(name);
   for(const value of [a,b,b-a])row.insertCell().textContent=value.toFixed(2);
  }
  const keys=[...new Set([...before.keys(),...after.keys()])].sort();
  for(const sport of zones){
   addRow(sport,commercialLM(baseline,sport),commercialLM(scenario.runs,sport),true);
   for(const key of keys){
    const [zone,family]=JSON.parse(key);
    if(zone===sport)addRow(family,before.get(key)??0,after.get(key)??0);
   }
  }
  lmPanel.querySelector('.analysis-table').replaceChildren(table);
 }
 lmPanel.ontoggle=showCommercialLM;
 function refresh(){
  showInventory();
  showCommercialLM();
  if(inspected!==runs()){clearAccessOverlay();results.replaceChildren();review.querySelector('summary').textContent='Layout review';}
  panel.querySelector('#save-snapshot').disabled=readOnly();
  placeButton.disabled=newType.disabled=zoneSelect.disabled=rotationSelect.disabled=readOnly();
  customCards.hidden=readOnly();
  populateRows();
  const current=runs().filter(r=>selected.has(r.id));
  fields.replaceChildren();
  if(current.length===1&&!readOnly()){
   const r=current[0];
   if(r.fixedFixture){const name=document.createElement('p');name.textContent=r.fixedFixture.name+' · '+r.rotation+'°';fields.append(name);}
   for(const [key,label,options] of (r.fixedFixture?[['x','X (m)'],['z','Z (m)']]:[['x','X (m)'],['z','Z (m)'],['width','Physical row width (m)'],['depth','Physical depth (m)'],['bays','Bays'],['zone','Sport',zones],['type','Grid type',types],['family','Product family'],...(r.type==='Low Grid'?[['moduleLM','LM per bay']]:[])])){
    const wrapper=document.createElement('label');wrapper.textContent=label;
    const input=document.createElement(options?'select':'input');
    if(options){input.setAttribute('aria-label',label);for(const value of options)input.add(new Option(value,value));}
    else if(key!=='family'){input.type='number';input.step=key==='bays'?'1':key==='moduleLM'?'.5':'any';if(key==='moduleLM'){input.min=.5;input.max=1;}if(key==='bays'){input.min=1;input.max=40;}if(key==='width'||key==='depth'){input.min=.05;input.max=key==='width'?60:5;}}
    input.value=r[key]??1;input.disabled=Boolean(r.variant)&&['bays','type'].includes(key);wrapper.append(input);fields.append(wrapper);
    input.onchange=()=>{
     if(!input.checkValidity())return;
     const value=input.type==='number'?input.valueAsNumber:input.value;
     if(input.type==='number'&&!Number.isFinite(value))return;
     if(key==='type'){
      try{
       const replacement=replaceGridType(r,value);
       if(replacement!==r)patch(()=>replacement);
      }catch(error){input.value=r.type;status.textContent=error.message;}
      return;
     }
     if((key==='moduleLM'&&value!==1&&r.merchandising.some(b=>b.mount==='upright'))||(key==='bays'&&r.merchandising.some(b=>b.bay>value))){
      status.textContent='Remove affected bars before changing the frame.';input.value=r[key]??1;return;
     }
     patch(row=>({...row,[key]:value,...(key==='bays'?{width:row.width*value/row.bays}:{}),...(key==='moduleLM'?{familyRanges:row.familyRanges?.map(r=>({...r,from:r.from*value/(row.moduleLM??1),to:r.to*value/(row.moduleLM??1)}))}:{}),...(key==='zone'?{faceZones:undefined,familyRanges:undefined}:{}),...(key==='bays'&&row.familyRanges?{familyRanges:row.familyRanges.filter(r=>r.from<value*(row.moduleLM??1)).map(r=>({...r,to:Math.min(r.to,value*(row.moduleLM??1))}))}:{})}));
    };
   }
  }
  if(current.length===1&&!readOnly()&&current[0].faces>1){
   for(let index=0;index<current[0].faces;index++){
    const label=document.createElement('label'), select=document.createElement('select');
    label.textContent='Face '+(index+1)+' sport';
    for(const zone of zones)select.add(new Option(zone,zone));
    select.value=current[0].faceZones?.[index]??current[0].zone;
    select.onchange=()=>patch(run=>withFaceZone(run,index,select.value));
    label.append(select);fields.append(label);
   }
  }
  if(current.length===1&&!readOnly()&&!current[0].fixedFixture&&current[0].type!=='TG 2.0'){
   const label=document.createElement('label'),cover=document.createElement('select');
   label.textContent='Grid cover';
   cover.add(new Option(highGridHasPartition({...current[0],covered:undefined})?'TG partition (default)':'Trace default',''));
   cover.add(new Option('Exposed wire','wire'));
   cover.add(new Option('Cover panel','covered'));
   cover.value=current[0].covered===undefined?'':current[0].covered?'covered':'wire';
   cover.onchange=()=>patch(run=>({...run,covered:cover.value===''?undefined:cover.value==='covered'}));
   label.append(cover);fields.append(label);
   const run=current[0];
   if(run.covered||highGridHasPartition(run)){
    for(const [key,caption,defaultValue,min,max] of [
     ['coverThicknessMm','Cover thickness (mm)',highGridHasPartition(run)?16:11,2,24],
     ['coverEdgeGapMm','Cover mounting-edge gap (mm)',20,10,45],
     ['coverColor','Cover finish',highGridHasPartition(run)?'#73808a':'#69747f']
    ]){
     const wrapper=document.createElement('label'),input=document.createElement('input');
     wrapper.textContent=caption;
     input.type=min?'number':'color';input.value=run[key]??defaultValue;
     if(min){input.min=min;input.max=max;input.step='any';input.required=true;}
     input.onchange=()=>{if(input.checkValidity())patch(row=>({...row,[key]:min?input.valueAsNumber:input.value}));};
     wrapper.append(input);fields.append(wrapper);
    }
   }
  }
  if(!readOnly()&&current.length===1&&current[0].type!=='TG 2.0'&&current[0].bays>1){
   const row=current[0],label=document.createElement('label'),splitAfter=document.createElement('select');
   label.textContent='Split after bay';
   for(let bay=1;bay<row.bays;bay++)splitAfter.add(new Option(String(bay),String(bay)));
   label.append(splitAfter);fields.append(label);
   const split=document.createElement('button');split.type='button';split.textContent='Split row';
   split.onclick=()=>{
    const parts=splitRun(row,Number(splitAfter.value),crypto.randomUUID());
    selected=new Set(parts.map(r=>r.id));apply(scenario.runs.flatMap(r=>r.id===row.id?parts:[r]));
   };
   fields.append(split);
  }
  fields.onsubmit=e=>e.preventDefault();
  for(const name of Object.keys(buttons))buttons[name].disabled=readOnly()||(['Delete fixture','Rotate','Duplicate','Move'].includes(name)&&!current.length)||(['Edit in Fixture Builder','Save as Template'].includes(name)&&!singleGrid())||(name==='Group'&&current.length<2)||(name==='Ungroup'&&!current.some(run=>run.groupId))||(name==='Join rows'&&(current.length!==2||current.some(run=>run.fixedFixture)))||(name==='Undo'&&!scenario.canUndo)||(name==='Redo'&&!scenario.canRedo);
  buttons['Delete fixture'].hidden=readOnly()||!current.length;
  buttons.Rotate.hidden=!layoutEditing||buttons.Rotate.disabled||!canSelect();
  showClearance(runs());
  renderMerch(!readOnly()&&current.length===1&&!current[0].fixedFixture?current[0]:null);
  updateScene(runs(),selected);
 }
 view.onchange=()=>{setPlacement(false);selected.clear();refresh();};
 function selectionGroup(id){
  const groupId=canDrag()?runs().find(run=>run.id===id)?.groupId:undefined;
  return groupId?runs().filter(run=>run.groupId===groupId).map(run=>run.id):[id];
 }
 list.onchange=()=>{focusedId=list.selectedOptions.length===1?list.value:null;selected=new Set([...list.selectedOptions].flatMap(o=>selectionGroup(o.value)));refresh();};
 const canvas=renderer.domElement, ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0);
 function cast(e){
  const b=canvas.getBoundingClientRect();
  const camera=getCamera();
  ray.layers.set(0);ray.layers.enable(5);
  if(camera.isPerspectiveCamera)ray.layers.enable(3);
  ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);
 }
 canvas.addEventListener('keydown',e=>{
  if(e.code==='KeyR'&&placing&&!moving&&!e.repeat){e.preventDefault();rotationSelect.value=(Number(rotationSelect.value)+90)%360;clearPlacementPreview();return;}
  if(e.code==='KeyR'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&canSelect()&&canDrag()&&!placing&&!drag&&!buttons.Rotate.disabled){
   e.preventDefault();buttons.Rotate.click();
  }
 });
 canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||!canSelect())return;
  if(placing){
   e.preventDefault();
   canvas.focus({preventScroll:true});
   placementPointer={id:e.pointerId,x:e.clientX,y:e.clientY};
   canvas.setPointerCapture(e.pointerId);
   return;
  }
  if(!fixtures.visible)return;
  cast(e);
  const hit=ray.intersectObjects(fixtures.children,true)[0];
  if(!hit)return;
  let root=hit.object;
  while(root.parent!==fixtures)root=root.parent;
  const id=root.userData.runId;focusedId=id;
  canvas.focus({preventScroll:true});
  const camera=getCamera();
  if(camera.isPerspectiveCamera){
   e.preventDefault();
  }
  const related=selectionGroup(id);
  if(e.shiftKey){
   const alreadySelected=selected.has(id);
   for(const row of related)if(alreadySelected)selected.delete(row);else selected.add(row);
  }else if(!selected.has(id))selected=new Set(related);
  refresh();
  if(readOnly()||!canDrag()||!selected.has(id))return;
  const start=camera.isPerspectiveCamera?hit.point:ray.ray.intersectPlane(ground,new T.Vector3());
  const forward=camera.getWorldDirection(new T.Vector3());forward.y=0;forward.normalize();
  const perspective=camera.isPerspectiveCamera?{
   x:e.clientX,y:e.clientY,forward,right:new T.Vector3(-forward.z,0,forward.x),
   metresPerPixel:2*Math.max(.5,hit.point.clone().applyMatrix4(camera.matrixWorldInverse).z*-1)*Math.tan(T.MathUtils.degToRad(camera.fov/2))/canvas.clientHeight
  }:null;
  if(start){drag={start,perspective,pointerId:e.pointerId,objects:fixtures.children.filter(obj=>selected.has(obj.userData.runId)).map(obj=>[obj,obj.position.x,obj.position.z])};controls.enabled=false;canvas.setPointerCapture(e.pointerId);}
 },true);
 function dragDelta(e){
  if(drag.perspective){
   const {x,y,forward,right,metresPerPixel}=drag.perspective;
   const across=(e.clientX-x)*metresPerPixel,along=(y-e.clientY)*metresPerPixel;
   return {dx:Math.round((right.x*across+forward.x*along)*10)/10,dz:Math.round((right.z*across+forward.z*along)*10)/10};
  }
  cast(e);
  const end=ray.ray.intersectPlane(ground,new T.Vector3());
  if(!end)return null;
  return {dx:Math.round(end.x-drag.start.x),dz:Math.round(end.z-drag.start.z)};
 }
 function offsetPreview(dx,dz){
  for(const [object,x,z] of drag.objects){object.position.x=x+dx;object.position.z=z+dz;}
  draw();
 }
 function placementPoint(event){
  cast(event);
  const point=ray.ray.intersectPlane(ground,new T.Vector3());
  if(!point)return null;
  const scale=getCamera().isPerspectiveCamera?10:1;
  return {x:Math.round(point.x*scale)/scale,z:Math.round(point.z*scale)/scale};
 }
 function showPlacementPreview(event){
  const point=placementPoint(event);
  clearPlacementPreview();
  if(!point)return;
  const candidates=moving?moveTo(point):[candidate(point)];
  const others=moving?scenario.runs.filter(row=>!selected.has(row.id)):runs();
  const valid=candidates.length&&candidates.every(row=>fitsStore(row,others,architecture)),color=valid?'#317c58':'#ba373e';
  preview=new T.Group();preview.position.y=.07;
  for(const entry of candidates)preview.add(drawPlanningRun(entry,false,{[entry.zone]:color,TG:color}));
  preview.traverse(object=>{
   if(!object.isMesh)return;
   object.material=new T.MeshBasicMaterial({color,transparent:true,opacity:.44,depthWrite:false});
  });
  scene.add(preview);draw();
 }
 canvas.addEventListener('pointerleave',clearPlacementPreview);
 canvas.addEventListener('dragover',event=>{
  if(!placing||moving||!canSelect()||!event.dataTransfer.types.includes('application/x-store-fixture'))return;
  event.preventDefault();showPlacementPreview(event);
 });
 canvas.addEventListener('dragleave',clearPlacementPreview);
 canvas.addEventListener('drop',event=>{
  if(!placing||moving||!canSelect()||!custom.has(event.dataTransfer.getData('application/x-store-fixture')))return;
  event.preventDefault();
  const point=placementPoint(event);
  if(point)addAt(point);
 });
 canvas.addEventListener('pointermove',e=>{
  if(placing&&canSelect()){showPlacementPreview(e);return;}
  if(!drag||e.pointerId!==drag.pointerId)return;
  const delta=dragDelta(e);
  if(!delta||drag.dx===delta.dx&&drag.dz===delta.dz)return;
  Object.assign(drag,delta);
  offsetPreview(delta.dx,delta.dz);
  showClearance(runs().map(run=>selected.has(run.id)?{...run,x:run.x+delta.dx,z:run.z+delta.dz}:run));
 });
 canvas.addEventListener('pointerup',e=>{
  if(placementPointer?.id===e.pointerId){
   const {x,y}=placementPointer;
   placementPointer=null;
   if(Math.hypot(e.clientX-x,e.clientY-y)>6)return;
   const point=placementPoint(e);
   if(point)addAt(point);
   else placementStatus.textContent='Aim at the floor to place the fixture.';
   return;
  }
  if(!drag||e.pointerId!==drag.pointerId)return;
  const delta=dragDelta(e);
  offsetPreview(0,0);drag=null;restoreControls();
  if(delta&&(delta.dx||delta.dz))patch(r=>({...r,x:r.x+delta.dx,z:r.z+delta.dz}));
  else showClearance(runs());
 });
 function cancelDrag(){
  if(!drag)return;
  offsetPreview(0,0);drag=null;restoreControls();showClearance(runs());
 }
 for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{placementPointer=null;cancelDrag();});
 canvas.addEventListener('keydown',event=>{if(event.key==='Escape'&&placing)setPlacement(false);});
 refresh();
 return {cancelDrag,cancelPlacement:()=>setPlacement(false),setMode(mode){
  const implementation=mode==='implementation',merchandising=mode==='merchandising';
  layoutEditing=implementation;
  buttons.Rotate.hidden=!implementation||buttons.Rotate.disabled||!canSelect();
  if(!implementation)setPlacement(false);
  panel.hidden=!implementation&&!merchandising;
  accessOverlay.visible=implementation&&review.open;
  draw();
  panel.querySelector('#editor-hint').textContent=merchandising?'Select one fixture in the proposal to edit its display.':'Select a fixture on the plan to move it or edit its display.';
  panel.querySelector('#implementation-controls').hidden=!implementation;
  merch.hidden=!merchandising;assets.hidden=!merchandising;
 }};
}
