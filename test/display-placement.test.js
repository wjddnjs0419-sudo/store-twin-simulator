import test from 'node:test';
import assert from 'node:assert/strict';
import { displayTargets } from '../src/display-placement.js';

test('product targets stay on the assigned selling face when rotated',()=>{
 const run={id:'r1',type:'High T-Grid',x:5,z:10,rotation:90,width:1,depth:1,bays:1,
  merchandising:[1,2].map(face=>({bay:1,face,slot:20,items:[{code:'5104409',offset:.5,product:'Trail shoes'}]}))};
 const [front,rear]=displayTargets([run]);
 assert.ok(front.x<run.x && rear.x>run.x);
 assert.ok(front.faceX<0 && rear.faceX>0);
 assert.equal(front.hostId,run.id);
});

test('unlabelled peg footprint extends from the rotated selling face',async()=>{
 const {attachmentObstacles}=await import('../src/display-placement.js');
 const run={id:'r1',type:'High T-Grid',x:5,z:10,rotation:90,width:1,depth:1,bays:1,
  merchandising:[{bay:1,face:1,slot:20,items:[{code:'5104409',offset:.5,product:''}]}]};
 const [peg]=attachmentObstacles([run]);
 assert.equal(displayTargets([run]).length,0);
 assert.ok(peg.x<run.x);
 assert.ok(peg.width>=.48&&peg.width<.60);
 assert.ok(peg.bottom<peg.height);
});
