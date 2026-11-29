import test from 'node:test';
import assert from 'node:assert/strict';
import {indexWorkbook} from '../src/catalogue-evidence.js';

test('catalogue evidence keeps exact cell addresses, ambiguous units, and same-code notes',()=>{
 const sheets=[
  {name:'LINEAR',rows:[
   {row:1,cells:{1:'ITEM CODE',7:'MATERIAL'}},
   {row:9,cells:{1:5281871,3:'WIRE PEG 36M L2.0',7:'METAL'}},
   {row:11,cells:{1:5281902,3:'TUBE PEG 36CM L2.0',7:'METAL'}}
  ]},
  {name:'Sheet6',rows:[{row:9,cells:{1:5281871,2:'WIRE PEG FOR 1250 GONDOLA'}}]}
 ];
 const [,wire,tube]=indexWorkbook(sheets);
 assert.equal(wire.evidence.source,'LINEAR!A9');
 assert.equal(wire.evidence.material.source,'LINEAR!G9');
 assert.deepEqual(wire.evidence.tokens,[{text:'36 M',source:'LINEAR!C9',mm:null}]);
 assert.equal(wire.evidence.notes[0].source,'Sheet6!B9');
 assert.equal(tube.evidence.tokens[0].mm,360);
});
