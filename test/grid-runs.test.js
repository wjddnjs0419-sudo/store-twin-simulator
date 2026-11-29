import test from 'node:test';
import assert from 'node:assert/strict';
import {splitRun,joinRuns,replaceGridType} from '../src/grid-runs.js';
import {baseline,validRuns} from '../src/layout.js';

test('split and join preserve layout geometry, frame assignments, and mounted items',()=>{
 const run=structuredClone(baseline.find(r=>r.id==='r7'));
 run.merchandising=[{face:2,bay:5,slot:20,items:[{code:'5104409',offset:.5,product:'Running shoes'}]}];
 const [first,second]=splitRun(run,4,'other');
 assert.equal(second.merchandising[0].bay,1);
 assert.equal(first.bays,4);
 assert.equal(validRuns([first,second]),true);
 const roundtrip=joinRuns(second,first);
 assert.equal(roundtrip.bays,run.bays);
 assert.deepEqual(roundtrip.merchandising,run.merchandising);
 assert.ok(Math.abs(roundtrip.z-run.z)<1e-9);
 assert.equal(validRuns([roundtrip]),true);
 assert.throws(()=>joinRuns(first,{...second,x:second.x+.3}),/Align/);
});


test('High to Low conversion keeps products and maps confirmed peg counterparts to distinct slots',()=>{
 const run=structuredClone(baseline.find(r=>r.id==='r7'));
 run.merchandising=[43,44].map(slot=>({face:1,bay:1,slot,items:[{code:'5104409',offset:.5,product:'Sample'}]}));
 const low=replaceGridType(run,'Low Grid');
 assert.ok(validRuns([low]));
 assert.deepEqual(low.familyRanges,run.familyRanges);
 assert.deepEqual(low.merchandising.map(bar=>bar.slot),[23,24]);
 assert.ok(low.merchandising.every(bar=>bar.items[0].product==='Sample'&&bar.items[0].code==='5281871'));
 assert.equal(replaceGridType(low,'High T-Grid').merchandising[0].items[0].code,'5104409');
});
