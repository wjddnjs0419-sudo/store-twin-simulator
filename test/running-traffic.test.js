import assert from 'node:assert/strict';
import test from 'node:test';
import { simulateCustomers } from '../src/customer-simulation.js';
import { makeNavigation } from '../src/navigation.js';
import { baseline,xScale,zScale } from '../src/layout.js';
import { l65Architecture } from '../src/l65-architecture.js';

test('L65 aisle visits rank men’s running above women’s running above running shoes',()=>{
 const nav=makeNavigation(l65Architecture,baseline);
 function visits(seed,runningAisleShare){
  const {frames}=simulateCustomers(nav,l65Architecture.entrances,baseline,{
   ...l65Architecture,seed,returnToEntranceShare:.75,runningAisleShare
  });
  const aisles=[[65,105],[125,175],[195,245]];
  return aisles.map(([min,max])=>{
   const visitors=new Set();
   for(const frame of frames)for(const point of frame){
    if(point.x>min*xScale&&point.x<max*xScale&&point.z>301*zScale&&point.z<418*zScale)visitors.add(point.id);
   }
   return visitors.size;
  });
 }
 for(const seed of [65,66,67,68,69]){
  const [women,shoes,men]=visits(seed,.8);
  assert.ok(men>women&&women>shoes,JSON.stringify({seed,men,women,shoes}));
 }
 assert.deepEqual(visits(65,.8),visits(65,.8));
 assert.notDeepEqual(visits(65,.8),visits(65,0));
});
