import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createScenario,overlaps} from '../src/layout.js';
import {encodeScenario,decodeScenario} from '../src/scenario-library.js';
import {compareLayouts} from '../src/analysis.js';
import {makeNavigation} from '../src/navigation.js';
import {quantities} from '../src/merch.js';
import {frameBaseFootprints,highGridFeet,highGridReturn} from '../src/frame-layout.js';
import {layoutEnvelopes} from '../src/layout-inspection.js';
import {fixtureLibrary,fitsStore,instantiate,makeTemplate,mountPart,newGrid,parts,removeMount,resizeAssembly,validateTemplate} from '../src/fixture-assembly.js';

const part=code=>parts.find(part=>part.code===code);
const rear={bay:2,face:2,slot:18,offset:.5};
const mount=(run,code,key)=>mountPart(run,part(code),key).run;

test('templates validate, persist and produce independent instance assemblies',()=>{
 const run=mount(resizeAssembly(newGrid('High T-Grid'),'High T-Grid',2),'UNVERIFIED-HIGH-BAR',rear);
 const data=new Map();
 const storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
 const template=fixtureLibrary(storage).save(makeTemplate('Double bay',run));
 const [saved]=fixtureLibrary(storage).list();
 assert.deepEqual(saved,template);
 assert.throws(()=>validateTemplate({...template,version:2}),/Invalid/);
 assert.throws(()=>validateTemplate({...template,assembly:{...saved.assembly,faces:0}}),/Invalid/);
 const a=instantiate(saved),b=instantiate(saved);
 assert.notEqual(a.id,b.id);
 a.merchandising[0].items.push({code:'5139976',offset:.5,product:''});
 assert.equal(b.merchandising[0].items.length,0);
 assert.equal(saved.assembly.merchandising[0].items.length,0);
});

test('mounts multiple catalogue parts and enforces face, compatibility, collisions and basket supports',()=>{
 let run=resizeAssembly(newGrid('High T-Grid'),'High T-Grid',2);
 assert.throws(()=>mount(run,'5281882',rear),/approved/);
 assert.throws(()=>mount(run,'5139976',rear),/loading bar/);
 const front={...rear,bay:1,face:1};
 run=mount(mount(run,'UNVERIFIED-HIGH-BAR',rear),'UNVERIFIED-HIGH-BAR',front);
 run=mount(mount(run,'5139976',{...rear,offset:.23}),'5104409',{...rear,offset:.77});
 assert.throws(()=>mount(run,'5139976',{...rear,offset:.23}),/overlap/);
 run=mount(run,'5428535',front);
 const support={...front,slot:16};
 assert.throws(()=>removeMount(run,support),/dependent basket/);
 assert.throws(()=>resizeAssembly(run,'High L-Grid',2),/Move or remove/);
 run=removeMount(removeMount(run,{...front,index:0}),support);
 assert.equal(run.merchandising.length,2);
 assert.equal(run.merchandising.find(bar=>bar.bay===2).items.length,2);
});

test('scenario round-trip preserves unrelated row metadata, deletion updates envelopes and stock, and edits undo atomically',()=>{
 const row={...resizeAssembly(newGrid('High T-Grid'),'High T-Grid',2),groupId:'group',covered:true,x:4,z:4,rotation:90,family:'Trail'};
 const before=mount(row,'UNVERIFIED-HIGH-BAR',rear);
 const updated=mount(before,'5139976',rear);
 const scenario=createScenario([before]);
 scenario.replace([updated]);
 assert.deepEqual(decodeScenario(encodeScenario('Test',scenario.runs)).runs,JSON.parse(JSON.stringify([updated])));
 assert.equal(new Map(quantities(scenario.runs)).get('5139976'),1);
 assert.ok(layoutEnvelopes(updated).length>layoutEnvelopes(before).length);
 const architecture={boundary:[[0,0],[10,0],[10,10],[0,10]],obstacles:[]};
 const replacement={...before,id:'other'};
 assert.equal(fitsStore(replacement,scenario.runs,architecture),false);
 const from={x:2,z:3.7},centre={x:4,z:3.7};
 assert.equal(makeNavigation(architecture,scenario.runs).canShift(from,centre),false);
 assert.equal(makeNavigation(architecture,scenario.runs).canSee(from,{x:6,z:3.7}),false);
 scenario.replace([]);
 assert.equal(makeNavigation(architecture,scenario.runs).canShift(from,centre),true);
 assert.equal(makeNavigation(architecture,scenario.runs).canSee(from,{x:6,z:3.7}),true);
 assert.deepEqual(quantities(scenario.runs),[]);
 assert.equal(fitsStore(replacement,scenario.runs,architecture),true);
 scenario.undo();assert.deepEqual(scenario.runs,[updated]);
 scenario.undo();assert.deepEqual(scenario.runs,[before]);
 scenario.redo();scenario.redo();assert.deepEqual(scenario.runs,[]);
});

test('paired trials rebuild visibility, routes and commercial frontage after proposal deletion',()=>{
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],obstacles:[],entrances:[{x:1,z:3},{x:7,z:3}]};
 const row={...newGrid('Low Grid'),x:4,z:2,faces:2};
 const key={bay:1,face:1,slot:15,offset:.5};
 const built=mount(mount(row,'5104406',key),'5281882',key);
 built.merchandising[0].items[0].product='Fixture test shirt';
 const scenario=createScenario([built]);
 const config={seed:65,count:8};
 const unchanged=compareLayouts(architecture,[built],scenario.runs,config,2);
 assert.deepEqual(unchanged.heat.Baseline,unchanged.heat.Proposal);
 scenario.replace([]);
 const compared=compareLayouts(architecture,[built],scenario.runs,config,2);
 assert.ok(compared.deltas.every(trial=>trial['Running commercial LM']===-2));
 assert.ok(compared.heat.Delta.length>0);
 assert.equal(compared.productTrials.filter(trial=>trial.name==='Fixture test shirt'&&trial.layout==='Baseline').length,2);
 assert.equal(compared.productTrials.some(trial=>trial.name==='Fixture test shirt'&&trial.layout==='Proposal'),false);
});

test('high-frame feet distinguish L and T across shared bay uprights',()=>{
 const l=resizeAssembly(newGrid('High L-Grid'),'High L-Grid',2);
 const t=resizeAssembly(newGrid('High T-Grid'),'High T-Grid',2);
 assert.equal(highGridFeet(l).length,3);
 assert.ok(highGridFeet(l).every(foot=>foot.spine<0&&foot.reach>0));
 assert.equal(highGridFeet(t).length,6);
 assert.equal(highGridFeet(t).filter(foot=>foot.reach<0).length,3);
 assert.equal(highGridFeet(t).filter(foot=>foot.reach>0).length,3);
 assert.equal(highGridReturn(l),null);
 assert.equal(highGridReturn({...t,covered:true}),null);
 assert.ok(highGridReturn({...t,covered:undefined}));
});

test('floor projections follow the rendered feet and decks, including rotation',()=>{
 const l=newGrid('High L-Grid'),t=newGrid('High T-Grid');
 const gap={x:0,z:.25,width:.1,depth:.1};
 assert.equal(frameBaseFootprints(l).some(shape=>overlaps(shape,gap)),false);
 assert.equal(frameBaseFootprints(t).some(shape=>overlaps(shape,gap)),false);
 const rearFoot={x:.5,z:-.24,width:.05,depth:.05};
 assert.equal(frameBaseFootprints(l).some(shape=>overlaps(shape,rearFoot)),true);
 assert.equal(frameBaseFootprints(t).some(shape=>overlaps(shape,rearFoot)),true);
 const opposite={x:.5,z:.3,width:.05,depth:.05};
 assert.equal(frameBaseFootprints(l).some(shape=>overlaps(shape,opposite)),false);
 assert.equal(frameBaseFootprints(t).some(shape=>overlaps(shape,opposite)),true);
 assert.deepEqual(frameBaseFootprints(newGrid('Low Grid')),[{x:0,z:0,width:1,depth:1}]);
 const [tg]=frameBaseFootprints({...newGrid('TG 2.0'),x:3,z:4,rotation:90});
 assert.equal(tg.x,3);assert.equal(tg.z,4);
 assert.ok(Math.abs(tg.width-1)<1e-9&&Math.abs(tg.depth-1.2)<1e-9);
});
