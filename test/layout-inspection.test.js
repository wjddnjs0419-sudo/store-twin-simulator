import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectLayout } from '../src/layout-inspection.js';

test('layout review reports both rows in a collision and finds off-floor placement',()=>{
 const architecture={boundary:[[0,0],[9,0],[9,7],[0,7]],obstacles:[]};
 const row={type:'Low Grid',rotation:0,width:1,depth:1,z:2};
 const runs=[{...row,id:'a',x:2},{...row,id:'b',x:2.7},{...row,id:'c',x:8.8}];
 const issues=inspectLayout(runs,architecture);
 assert.ok(issues.some(f=>f.kind==='overlap'&&f.ids.join() ==='a,b'));
 assert.ok(issues.some(f=>f.kind==='outside'&&f.ids[0]==='c'));
});

test('a gap identifies the closest edges for its plan measurement',()=>{
 const architecture={boundary:[[0,0],[9,0],[9,7],[0,7]],obstacles:[]};
 const geometry={type:'Low Grid',rotation:0,width:1,depth:1,z:2};
 const [gap]=inspectLayout([{...geometry,id:'a',x:2},{...geometry,id:'b',x:3.75}],architecture);
 assert.equal(gap.metres,.75);
 assert.deepEqual(gap.segment,[{x:2.5,z:2},{x:3.25,z:2}]);
});

test('layout review measures clearances to fixed obstacles with the configured threshold',()=>{
 const architecture={boundary:[[0,0],[9,0],[9,7],[0,7]],obstacles:[{name:'Column',x:3.75,z:2,width:1,depth:1}]};
 const run={id:'a',type:'Low Grid',rotation:0,width:1,depth:1,x:2,z:2};
 const [result]=inspectLayout([run],architecture,1);
 assert.equal(result.feature,'Column');
 assert.equal(result.metres,.75);
 assert.deepEqual(result.segment,[{x:2.5,z:2},{x:3.25,z:2}]);
 assert.deepEqual(inspectLayout([run],architecture,.7),[]);
});
