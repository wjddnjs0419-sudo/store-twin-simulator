import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeStoreProfile } from '../src/store-profile.js';
import { createScenario } from '../src/layout.js';
const profile={schema:'store-profile',version:1,id:'example',name:'Example',architecture:{boundary:[[0,0],[8,0],[8,6],[0,6]],entrances:[{x:1,z:3},{x:7,z:3}],obstacles:[]},baseline:[]};
test('a separate store initializes from its own baseline',()=>{
 assert.deepEqual(createScenario(decodeStoreProfile(JSON.stringify(profile)).baseline).runs,[]);
 assert.throws(()=>decodeStoreProfile(JSON.stringify({...profile,id:'l65'})),/Invalid/);
});

test('L65 field spans scale the two axes without changing fixture heights or commercial bays',async()=>{
 const {calibratedL65,traceSpan}=await import('../src/plan-calibration.js');
 const {baseline}=await import('../src/layout.js');
 const result=calibratedL65('l65-cal-test',traceSpan.x*1.2,traceSpan.z*.9);
 const firstVertical=baseline.find(r=>r.rotation===90);
 const corrected=result.baseline.find(r=>r.id===firstVertical.id);
 assert.ok(Math.abs(corrected.width-firstVertical.width*.9)<1e-8);
 assert.ok(Math.abs(corrected.depth-firstVertical.depth*1.2)<1e-8);
 assert.equal(corrected.bays,firstVertical.bays);
 assert.equal(result.architecture.obstacles[0].height,2.7);
});
