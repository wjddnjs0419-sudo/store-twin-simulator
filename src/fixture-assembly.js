import catalogue from './lab-catalog.json' with { type:'json' };
import { types,zones,validRuns,overlaps } from './layout.js';
import { barCodes,compatible,supportsUprightShelf,attachToBar,supportsMountedBasket } from './merch.js';
import { attachmentObstacles,localAttachments } from './display-placement.js';
import { frameLayout } from './frame-layout.js';
import { layoutEnvelopes } from './layout-inspection.js';
import { withinFloor } from './floor-boundary.js';

export const highBar={code:'UNVERIFIED-HIGH-BAR',name:'High Grid loading bar',kind:'bar'};
export const parts=[highBar,...catalogue];
export const sameSlot=(a,b)=>a.bay===b.bay&&a.face===b.face&&a.slot===b.slot;
export const editable=run=>Boolean(run&&!run.variant&&!run.fixedFixture&&types.includes(run.type));
export function newGrid(type){
 return {id:'builder',type,x:0,z:0,rotation:0,zone:zones[0],family:'',width:type==='TG 2.0'?1.2:1,
  depth:1,...(type.startsWith('High')?{covered:false}:{}),bays:1,faces:type==='High T-Grid'||type==='Low Grid'?2:1,merchandising:[],source:'Proposal'};
}
export function accepts(run,part){
 if(part.code==='5104406'&&run.moduleLM===.5)return false;
 if(part.kind==='bar')return part.code===(barCodes[run.type]??highBar.code);
 if(part.code==='5104408')return supportsUprightShelf(run);
 return compatible(part,run.type);
}
export function resizeAssembly(run,type,bays){
 if(type==='TG 2.0'&&bays!==1)throw Error('TG 2.0 uses a single bay.');
 const base=newGrid(type),changed=type!==run.type;
 const faces=changed?base.faces:run.faces;
 const width=changed?base.width*bays:run.width/run.bays*bays;
 const moduleLM=changed?1:run.moduleLM;
 const candidate={...run,type,bays,faces,width,moduleLM,
  depth:changed?base.depth:run.depth,covered:type==='TG 2.0'?false:run.covered,
  faceZones:run.faceZones&&Array.from({length:faces},(_,i)=>run.faceZones[i]??run.zone)};
 const issues=[];
 for(const bar of run.merchandising){
  if(bar.bay>bays||bar.face>faces||bar.slot>frameLayout(candidate).slots)
   issues.push('Mounted slot '+bar.bay+'/'+bar.face+'/'+bar.slot);
  if(changed&&!bar.mount&&barCodes[type]!==barCodes[run.type])issues.push('Loading bar at '+bar.bay+'/'+bar.face+'/'+bar.slot);
  for(const item of bar.items){
   if(changed&&!parts.some(part=>part.code===item.code&&accepts(candidate,part)))issues.push(item.code);
  }
 }
 if(run.familyRanges?.some(range=>range.face>faces||range.to>bays*(moduleLM??1)))issues.push('Product-family ranges');
 if(issues.length)throw Error('Move or remove these assignments before changing the grid. '+[...new Set(issues)].join(', '));
 if(!validRuns([candidate]))throw Error('This grid configuration is out of range.');
 return candidate;
}

export function removeMount(run,selection){
 const bar=run.merchandising.find(entry=>sameSlot(entry,selection));
 if(!bar||selection.index!=null&&!bar.items[selection.index])return run;
 if(selection.index==null&&supportsMountedBasket(run,bar))throw Error('Remove the dependent basket before removing this support bar.');
 const items=bar.items.filter((_,index)=>index!==selection.index);
 return {...run,merchandising:run.merchandising.flatMap(entry=>entry!==bar?[entry]:
  selection.index==null||bar.mount?[]:[{...bar,items}])};
}
export function mountPart(run,part,position,original){
 if(!accepts(run,part))throw Error('This part has no approved mounting rule for the selected grid.');
 const {bay,face,slot}=position;
 const key={bay,face,slot};
 const frame=frameLayout(run);
 if(![bay,face,slot].every(Number.isInteger)||bay<1||bay>run.bays||face<1||face>run.faces||slot<1||slot>frame.slots)
  throw Error('Choose a mounting slot on this bay and selling face.');
 const source=original&&run.merchandising.find(bar=>sameSlot(bar,original));
 const sourceItem=source?.items[original.index];
 if(source&&sameSlot(source,key)&&(original.index==null||source.mount))return {run,selection:original};
 let next=source?removeMount(run,original):run;
 let bar=next.merchandising.find(entry=>sameSlot(entry,key));
 const offset=position.offset??.5;
 const item={...(sourceItem??{code:part.code,product:''}),offset};
 const additions=[];
 let selection=key;
 if(part.kind==='bar'){
  if(bar)throw Error('This slot is occupied.');
  additions.push({...key,items:source?.items??[]});
 }else if(part.code==='5104408'){
  if(bar)throw Error('This upright slot is occupied.');
  additions.push({...key,mount:'upright',items:[{...item,offset:.5}]});
  selection={...key,index:0};
 }else{
  if(!bar||bar.mount)throw Error('Place a loading bar at this slot first.');
  selection={...key,index:bar.items.length};
  next={...next,merchandising:attachToBar(next,bar,item)};
 }
 next={...next,merchandising:[...next.merchandising,...additions]};
 if(!validRuns([next]))throw Error('This mounting position is invalid.');
 const moved=next.merchandising.findIndex(entry=>sameSlot(entry,key));
 const shapes=attachmentObstacles([{...next,x:0,z:0,rotation:0}]);
 const shapePrefix=next.id+':'+moved+':';
 const relevant=shape=>selection.index==null?shape.id.startsWith(shapePrefix):shape.id===shapePrefix+selection.index+':mount';
 for(const shape of shapes.filter(relevant)){
  const {x,span}=localAttachments(next,next.merchandising[moved]);
  if(Math.abs(shape.x-x)+shape.width/2>span/2+.005)
   throw Error('The modeled attachment extends beyond the bay.');
  if(shapes.some(other=>other!==shape&&overlaps(shape,other)&&Math.min(shape.height,other.height)-Math.max(shape.bottom,other.bottom)>.003))
   throw Error('The modeled components overlap at this position.');
 }
 if(part.kind==='bar'&&source?.items.some(item=>parts.find(part=>part.code===item.code)?.kind==='basket')&&
  !next.merchandising.some(entry=>entry.bay===bay&&entry.face===face&&entry.slot===slot-2&&!entry.mount))
   throw Error('Place a support loading bar two slots below before moving this assembly.');
 return {run:next,selection};
}

export function fitsStore(run,runs,architecture,previous){
 const others=[...architecture.obstacles,...runs.filter(entry=>entry.id!==run.id).flatMap(layoutEnvelopes)];
 const signature=shape=>JSON.stringify([shape.x,shape.z,shape.width,shape.depth]);
 const existing=new Set(previous?layoutEnvelopes(previous).map(signature):[]);
 return layoutEnvelopes(run).every(shape=>existing.has(signature(shape))||
  withinFloor(shape,architecture.boundary)&&!others.some(other=>overlaps(shape,other)));
}

const key='store-twin.fixture-templates.v1';
function fixtureAssembly(run){
 const {type,width,depth,bays,faces,moduleLM,covered,coverThicknessMm,coverEdgeGapMm,coverColor,merchandising}=run;
 return structuredClone({type,width,depth,bays,faces,moduleLM,covered,coverThicknessMm,coverEdgeGapMm,coverColor,merchandising});
}
export function validateTemplate(template){
 const {assembly,version,id,name,created,modified}=template??{};
 if(version!==1||typeof id!=='string'||!id||id.length>100||typeof name!=='string'||!name.trim()||name.length>64||
  typeof created!=='string'||typeof modified!=='string'||!Number.isFinite(Date.parse(created))||!Number.isFinite(Date.parse(modified))||!editable(assembly))
  throw Error('Invalid fixture template.');
 const clean=fixtureAssembly(assembly);
 if(!validRuns([{...newGrid(clean.type),...clean}])||clean.type==='TG 2.0'&&clean.bays!==1)
  throw Error('Invalid fixture assembly.');
 return {version,id,name:name.trim(),created,modified,assembly:clean};
}
export function makeTemplate(name,run,previous){
 if(!editable(run))throw Error('Only standard grids can be saved as templates.');
 const now=new Date().toISOString();
 return validateTemplate({version:1,id:previous?.id??crypto.randomUUID(),name,created:previous?.created??now,modified:now,assembly:fixtureAssembly(run)});
}
export function instantiate(template,position={}){
 const {assembly}=validateTemplate(template);
 return {...newGrid(assembly.type),...assembly,id:crypto.randomUUID(),...position};
}
export function fixtureLibrary(storage){
 const list=()=>{
  const entries=JSON.parse(storage.getItem(key)??'[]');
  if(!Array.isArray(entries))throw Error('Invalid fixture library.');
  return entries.map(validateTemplate);
 };
 function write(entries){
  storage.setItem(key,JSON.stringify(entries));
 }
 return {list,save(template){
  const item=validateTemplate(template);
  write([...list().filter(entry=>entry.id!==item.id),item]);
  return item;
 },remove(id){write(list().filter(item=>item.id!==id));}};
}
