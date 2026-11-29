import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeScenario,encodeScenario } from '../src/scenario-library.js';
import { baseline } from '../src/layout.js';

test('portable layouts retain slot positions and product assignments and reject malformed files',()=>{
 const runs=structuredClone(baseline);
 runs[0].merchandising=[{bay:1,slot:8,face:1,items:[{code:'5104409',offset:.25,product:'Running sample',visual:'Male torso'}]}];
 assert.deepEqual(decodeScenario(encodeScenario('Autumn',runs)),{name:'Autumn',runs});
 assert.throws(()=>decodeScenario('{"schema":"l65-layout","version":2}'),/Unsupported/);
 assert.throws(()=>decodeScenario('{"schema":"l65-layout","version":1,"name":"Invalid","runs":[null]}'),/invalid/);
});
