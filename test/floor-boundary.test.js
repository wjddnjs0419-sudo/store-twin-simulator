import test from 'node:test';
import assert from 'node:assert/strict';
import { withinFloor } from '../src/floor-boundary.js';
test('floor check catches a missing interior strip even with all four corners inside',()=>{
 const floor=[[0,0],[4,0],[4,2],[6,2],[6,0],[10,0],[10,6],[0,6]];
 assert.equal(withinFloor({x:5,z:1,width:8,depth:1},floor),false);
 assert.equal(withinFloor({x:5,z:4,width:8,depth:1},floor),true);
});
