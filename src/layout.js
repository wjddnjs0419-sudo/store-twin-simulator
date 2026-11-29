import { plannedFamilies } from './l65-families.js';
import { validMerch } from './merch.js';
// Trace coordinates use the embedded plan's native pixels. Scenario data uses metres.
export const xScale=13/260, zScale=19/363;
export const zones=['Running','Hiking','Seasonal','Fitness & HSA'];
export const types=['High L-Grid','High T-Grid','Low Grid','TG 2.0'];
export const shell=[[45,60],[325,60],[325,160],[466,160],[466,292],[476,292],[476,463],[45,463]];
/** @type {import('./domain-types.js').Run[]} */
export const baseline=[];
let nextId=1;
/** @param {import('./domain-types.js').Sport|'TG'} sport */
function run(x,z,w,d,bays,sport,low=false){
 const tg=sport==='TG', horizontal=w>=d;
 const type=tg?'TG 2.0':low?'Low Grid':Math.min(w,d)>=18?'High T-Grid':'High L-Grid';
 const zone=tg?(x<150&&z<200?'Fitness & HSA':x<200?'Running':z===222?'Seasonal':'Hiking'):sport;
 baseline.push({id:'r'+nextId++,zone,type,bays,x:(x+w/2)*xScale,z:(z+d/2)*zScale,
  width:horizontal?w*xScale:d*zScale,depth:horizontal?d*zScale:w*xScale,rotation:horizontal?0:90,
  faces:type==='High T-Grid'||low?2:1,moduleLM:low?.5:1,family:'',merchandising:[],source:'L65 p.2 · traced footprint'});
}
run(65,69,140,9,7,'Fitness & HSA');run(55,79,10,53,3,'Fitness & HSA');Object.assign(baseline.at(-1),{rotation:270});run(125,79,20,71,4,'Fitness & HSA');
for(const x of [65,120,175])run(x,204,20,38,2,'Fitness & HSA',true);
for(const x of [105,175]){run(x,301,20,117,6,'Running');run(x,291,20,10,1,'TG');}
run(45,311,20,133,7,'Running');
Object.assign(baseline.at(-1),{type:'High L-Grid',faces:1});
run(245,311,20,133,7,'Running');
Object.assign(baseline.at(-1),{faceZones:['Running','Hiking']});
run(65,453,180,9,9,'Running');run(265,453,160,9,8,'Hiking');Object.assign(baseline.at(-1),{rotation:180});
run(325,168,120,10,6,'Seasonal');run(445,177,10,114,6,'Seasonal');run(345,222,100,20,5,'Seasonal');
run(345,291,100,20,5,'Seasonal');
Object.assign(baseline.at(-1),{faceZones:['Hiking','Seasonal']});
nextId++;
run(345,351,80,20,4,'Hiking');for(const x of [315,375])run(x,399,40,19,2,'Hiking',true);
for(const z of [222,291,351])run(335,z,10,20,1,'TG');
run(125,150,20,10,1,'TG');

for(const row of baseline){
 if(plannedFamilies[row.id])row.familyRanges=plannedFamilies[row.id];
 if(row.type==='TG 2.0'){
  if(row.zone==='Running')row.rotation=(row.rotation+180)%360;
  const top=row.zone+' display jacket';
  row.merchandising=[
   {bay:1,face:1,slot:22,items:[{code:'5428599',offset:.5,product:top,visual:'Jacket torso'}]},
   {bay:1,face:1,slot:38,items:[
    {code:'5104409',offset:.15,product:'Soft flask',visual:'Soft flask'},
    {code:'5104409',offset:.36,product:'Packaged accessory',visual:'Packaged accessory'}
   ]},
   {bay:1,face:1,slot:31,items:[
    {code:'5312889',offset:.15,product:'Soft flask',visual:'Soft flask'},
    {code:'5312889',offset:.36,product:'Packaged accessory',visual:'Packaged accessory'}
   ]},
   {bay:1,face:1,slot:14,items:[.15,.36].map((offset,index)=>({
    code:'5428601',offset,product:row.zone+' trousers '+(index+1),visual:index?'Hanging tapered trousers':'Hanging trousers'
   }))},
   {bay:1,face:1,slot:16,items:[.15,.36].map(offset=>({code:'UNVERIFIED-TG-FLAT-PEG',offset,product:''}))},
   {bay:1,face:1,slot:18,items:[{code:'5428602',offset:.75,widthMm:500,product:top,visual:'Hanging top'}]}
  ];
 }
}

baseline.push({
 id:'running-brick-long',variant:'brick',type:'TG 2.0',zone:'Running',
 x:261.7*xScale,z:227.5*zScale,width:1,depth:9*xScale,rotation:90,bays:1,faces:1,
 family:'',merchandising:[],source:'Team-confirmed running display; position estimated'
});

baseline.push({
 id:'fitting-basket-stack',variant:'fitting-baskets',type:'High L-Grid',zone:'Running',
 x:315*xScale+.25,z:172.5*zScale,width:.50,depth:.24,rotation:0,bays:1,faces:1,
 family:'',source:'Team-confirmed fitting-room basket stack; position estimated',
 merchandising:[3,9,15,21,27].flatMap(slot=>[
  {bay:1,face:1,slot:slot-2,items:[]},
  {bay:1,face:1,slot,items:[{code:'5422948',offset:.5,product:''}]}
 ])
});

/** @param {import('./domain-types.js').Run} run */
export function footprint(run){
 const swap=Math.abs(run.rotation%180)===90;
 return {x:run.x,z:run.z,width:swap?run.depth:run.width,depth:swap?run.width:run.depth};
}
export function gap(a,b){
 return Math.hypot(Math.max(0,Math.abs(a.x-b.x)-(a.width+b.width)/2),Math.max(0,Math.abs(a.z-b.z)-(a.depth+b.depth)/2));
}
export function overlaps(a,b){
 return Math.abs(a.x-b.x)<(a.width+b.width)/2-.002 && Math.abs(a.z-b.z)<(a.depth+b.depth)/2-.002;
}
function validFixedFixture(run){
 const fixture=run.fixedFixture;
 return fixture&&typeof fixture.template==='string'&&fixture.template.length>0&&fixture.template.length<=100&&
  typeof fixture.name==='string'&&fixture.name.trim().length>0&&fixture.name.length<=100&&
  Number.isFinite(fixture.height)&&fixture.height>0&&fixture.height<=20&&typeof fixture.color==='string'&&/^#[0-9a-f]{6}$/i.test(fixture.color)&&
  run.bays===1&&run.faces===1&&run.merchandising?.length===0&&!run.familyRanges?.length;
}
export function validRuns(list){
 return Array.isArray(list)&&list.length<=500&&new Set(list.map(r=>r?.id)).size===list.length&&list.every(r=>
  r && typeof r.id==='string' && (r.groupId===undefined||typeof r.groupId==='string'&&r.groupId.length>0&&r.groupId.length<=64) && (types.includes(r.type)&&r.fixedFixture===undefined||r.type==='Fixed fixture'&&validFixedFixture(r))&&zones.includes(r.zone)&&(r.variant===undefined||r.bays===1&&(r.variant==='brick'&&r.type==='TG 2.0'||r.variant==='fitting-baskets'&&r.type==='High L-Grid'))&&
  Number.isFinite(r.x)&&Number.isFinite(r.z)&&Number.isInteger(r.rotation/90)&&Number.isInteger(r.bays)&&r.bays>=1&&r.bays<=40&&
  Number.isFinite(r.width)&&r.width>0&&r.width<=60&&Number.isFinite(r.depth)&&r.depth>0&&r.depth<=(r.fixedFixture?60:5)&&[1,2].includes(r.faces)&&
  [undefined,.5,1].includes(r.moduleLM)&&
  (r.covered===undefined||typeof r.covered==='boolean'&&(r.type!=='TG 2.0'||!r.covered))&&
  (r.coverThicknessMm===undefined||Number.isFinite(r.coverThicknessMm)&&r.coverThicknessMm>=2&&r.coverThicknessMm<=24)&&
  (r.coverEdgeGapMm===undefined||Number.isFinite(r.coverEdgeGapMm)&&r.coverEdgeGapMm>=10&&r.coverEdgeGapMm<=45)&&
  (r.coverColor===undefined||typeof r.coverColor==='string'&&/^#[0-9a-f]{6}$/i.test(r.coverColor))&&
  (r.faceZones===undefined||(Array.isArray(r.faceZones)&&r.faceZones.length===r.faces&&r.faceZones.every(zone=>zones.includes(zone))))&&
  (r.familyRanges===undefined||(Array.isArray(r.familyRanges)&&r.familyRanges.every(range=>range&&
  Number.isInteger(range.face)&&range.face>=1&&range.face<=r.faces&&Number.isFinite(range.from)&&
  Number.isFinite(range.to)&&range.from>=0&&range.from<range.to&&range.to<=r.bays*(r.moduleLM??1)&&
  typeof range.name==='string'&&typeof range.source==='string')))&&
  typeof r.family==='string'&&Array.isArray(r.merchandising)&&validMerch(r));
}
/** @param {import('./domain-types.js').Run[]} initial */
export function createScenario(initial=baseline){
 let runs=structuredClone(initial);
 const undo=[],redo=[];
 return {
  get runs(){return runs;},get canUndo(){return !!undo.length;},get canRedo(){return !!redo.length;},
  replace(next){if(!validRuns(next))throw new Error('Invalid layout');undo.push(runs);if(undo.length>60)undo.shift();redo.length=0;runs=structuredClone(next);},
  undo(){if(undo.length){redo.push(runs);runs=undo.pop();}},redo(){if(redo.length){undo.push(runs);runs=redo.pop();}}
 };
}

export function commercialLM(runs,zone){
 return runs.filter(r=>!r.fixedFixture&&r.type!=='TG 2.0'&&r.variant!=='fitting-baskets').reduce((sum,r)=>{
  const matching=r.faceZones?r.faceZones.filter(face=>face===zone).length:r.zone===zone?r.faces:0;
  return sum+r.bays*(r.moduleLM??1)*matching;
 },0);
}

export function sellingFaceTarget(run,preferredZone){
 const zones=run.faceZones??[run.zone];
 const index=Math.max(0,zones.indexOf(preferredZone));
 const face=index===1?-1:1, radians=(run.rotation??0)*Math.PI/180;
 const distance=((run.depth??0)/2+.4)*face;
 return {...run,zone:zones[index],x:run.x-Math.sin(radians)*distance,z:run.z+Math.cos(radians)*distance};
}

export function withFaceZone(run,index,zone){
 if(!Number.isInteger(index)||index<0||index>=run.faces||!zones.includes(zone))throw Error('Invalid selling face assignment.');
 const faceZones=run.faceZones?.slice()??Array(run.faces).fill(run.zone);
 faceZones[index]=zone;
 return {...run,zone:faceZones[0],faceZones};
}
