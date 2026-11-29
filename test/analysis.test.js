import test from 'node:test';
import assert from 'node:assert/strict';
import { compareLayouts } from '../src/analysis.js';
test('identical layouts have identical paired trials and heatmaps',()=>{
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],obstacles:[],entrances:[{x:1,z:3},{x:7,z:3}]};
 const result=compareLayouts(architecture,[],[],{seed:61,count:8},2);
 const omitLayout=({layout,...record})=>record;
 assert.deepEqual(result.trials.slice(0,2).map(omitLayout),result.trials.slice(2).map(omitLayout));
 assert.deepEqual(result.heat.Baseline,result.heat.Proposal);
 assert.ok(result.heat.Baseline.length>0);
});

test('pass-through counts completed arrivals and utilization counts unique visited rows',()=>{
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],obstacles:[],entrances:[{x:1,z:3},{x:7,z:3}]};
 const run={id:'r1',type:'Low Grid',zone:'Running',x:4,z:2,width:1,depth:.5,rotation:0,bays:1,faces:1};
 const [baseline,,proposal]=compareLayouts(architecture,[],[run],{seed:61,count:8},2).trials;
 assert.equal(baseline['Pass-through rate'],.25);
 assert.equal(baseline['Fixture utilization rate'],null);
 assert.equal(proposal['Fixture utilization rate'],1);
});

test('both scenarios receive the configured pass-through mix and entrance assignment',()=>{
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],obstacles:[],entrances:[{x:1,z:3},{x:7,z:3}]};
 const result=compareLayouts(architecture,[],[],{seed:65,count:10,passThroughShare:.6,entryOneShare:1},2);
 assert.ok(result.trials.every(r=>r['Pass-through rate']===.6&&r.entry1Arrivals===10&&r.entry2Arrivals===0));
 assert.deepEqual(result.heatByEntry[0],result.heat);
 assert.deepEqual(result.heatByEntry[1],{Baseline:[],Proposal:[],Delta:[]});
});

test('paired deltas preserve sign and show zero occupancy change for equal layouts',()=>{
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],obstacles:[],entrances:[{x:1,z:3},{x:7,z:3}]};
 const config={seed:65,count:8};
 const same=compareLayouts(architecture,[],[],config,2);
 assert.deepEqual(same.heat.Delta,[]);
 assert.ok(same.deltas.every(r=>r.meanDistance===0&&r['Fixture utilization rate']===null));
 const low={id:'new',type:'Low Grid',zone:'Running',x:4,z:2,width:1,depth:.5,rotation:0,bays:1,faces:1};
 const changed=compareLayouts(architecture,[],[low],config,2);
 assert.ok(changed.deltas.every(r=>r['Running commercial LM']===1));
 assert.ok(changed.heat.Delta.length>0);
});

test('product exposure returns per-seed records only for layouts with the product assigned',()=>{
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],obstacles:[],entrances:[{x:1,z:3},{x:7,z:3}]};
 const run={id:'r1',type:'Low Grid',zone:'Running',x:4,z:2,width:1,depth:.5,rotation:0,bays:1,faces:1,
  merchandising:[{bay:1,face:1,slot:15,items:[{code:'5281882',offset:.5,product:'Sample shirt'}]}]};
 const result=compareLayouts(architecture,[],[run],{seed:65,count:8},2);
 assert.equal(result.productTrials.length,2);
 assert.ok(result.productTrials.every(r=>r.name==='Sample shirt'&&r.layout==='Proposal'&&r.customers<=8&&r.rate===r.customers/8));
});

test('planned family displays enter exposure analysis without being counted as authored products',()=>{
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],obstacles:[],entrances:[{x:1,z:3},{x:7,z:3}]};
 const run={id:'r1',type:'Low Grid',zone:'Running',x:4,z:2,width:1,depth:.5,rotation:0,bays:1,faces:1,
  merchandising:[],familyRanges:[{face:1,from:0,to:1,name:'Running shoes',source:'PDF'}]};
 const result=compareLayouts(architecture,[run],[],{seed:65,count:8},2);
 assert.ok(result.productTrials.some(row=>row.kind==='family'&&row.layout==='Baseline'&&row.customers>0));
 assert.ok(result.trials.every(row=>row.meanProductExposures===0));
});

test('photo-referenced shoe codes appear in product exposure for the modeled display',()=>{
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],obstacles:[],entrances:[{x:1,z:3},{x:7,z:3}]};
 const run={id:'r1',type:'Low Grid',zone:'Running',x:4,z:2,width:1,depth:.5,rotation:0,bays:1,faces:1,
  merchandising:[],familyRanges:[{face:1,from:0,to:1,name:'Men’s shoes',source:'PDF'}]};
 const result=compareLayouts(architecture,[run],[],{seed:65,count:8},2);
 const products=result.productTrials.filter(row=>row.kind==='product');
 assert.deepEqual([...new Set(products.map(row=>row.name))].sort(),['8960535','8960547']);
 assert.ok(products.every(row=>row.layout==='Baseline'));
 assert.ok(products.some(row=>row.customers>0));
});

test('shoppers can exit at their arrival door while pass-through traffic crosses the store',()=>{
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],obstacles:[],entrances:[{x:1,z:3},{x:7,z:3}]};
 const run={id:'r1',type:'Low Grid',zone:'Running',x:4,z:2,width:1,depth:.5,rotation:0,bays:1,faces:1};
 const result=compareLayouts(architecture,[run],[run],{seed:65,count:8,entryOneShare:1,returnToEntranceShare:1},2);
 assert.ok(result.trials.every(r=>r.entry1Arrivals===8&&r.entry1Exits===6&&r.entry2Exits===2&&r.entry1Exit1===6&&r.entry1Exit2===2&&r.entry2Exit1===0&&r.entry2Exit2===0));
});

test('an obstructed entrance reports assigned arrivals without a route',()=>{
 const entrances=[{x:.1,z:3,span:[{x:.1,z:2},{x:.1,z:4}]},{x:7.9,z:3}];
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],obstacles:[{x:.5,z:3,width:1,depth:3}],entrances};
 const {trials}=compareLayouts(architecture,[],[],{seed:65,count:8,entryOneShare:1},2);
 assert.ok(trials.every(r=>r.entry1Arrivals===8&&r.entry1Unrouted===8&&r.completed===0));
});

test('shopper profile weights assign the same population to paired layouts',()=>{
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],obstacles:[],entrances:[{x:1,z:3},{x:7,z:3}]};
 const {trials}=compareLayouts(architecture,[],[],{seed:65,count:8,goalWeight:0,browseWeight:0,promotionWeight:1},2);
 assert.ok(trials.every(r=>r['Pass-through assigned']===2&&r['Promotion assigned']===6&&r['Browsing assigned']===0&&r['Goal-oriented assigned']===0));
});

test('added fixed fixtures affect walking routes without adding commercial frontage',()=>{
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],obstacles:[],entrances:[{x:1,z:3},{x:7,z:3}]};
 const fixture={id:'dump-copy',type:'Fixed fixture',zone:'Running',x:4,z:3,width:1,depth:2,rotation:0,bays:1,faces:1,
  family:'',merchandising:[],fixedFixture:{template:'dump-1',name:'Dump bin',height:.9,color:'#303336'}};
 const config={seed:65,count:8,passThroughShare:1};
 const changed=compareLayouts(architecture,[],[fixture],config,2);
 assert.ok(changed.deltas.every(trial=>trial.meanDistance>0&&trial['Running commercial LM']===0&&trial['Fixture utilization rate']===null));
 const identical=compareLayouts(architecture,[fixture],[fixture],config,2);
 assert.deepEqual(identical.heat.Delta,[]);
 assert.ok(identical.deltas.every(trial=>trial.meanDistance===0));
});
