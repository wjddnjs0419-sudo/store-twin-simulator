import test from 'node:test';
import assert from 'node:assert/strict';
import { makeNavigation } from '../src/navigation.js';
import { simulateCustomers } from '../src/customer-simulation.js';

test('visible promotional displays can redirect browsing customers within their time budget',()=>{
 const architecture={boundary:[[0,0],[12,0],[12,8],[0,8]],obstacles:[]};
 const doors=[{x:1,z:4},{x:11,z:4}];
 const runs=[
  {id:'tg',type:'TG 2.0',x:5,z:5,width:1,depth:.8,rotation:0,zone:'Running'},
  {id:'s',type:'Low Grid',x:7,z:4,width:1,depth:.8,rotation:0,zone:'Hiking'}
 ];
 const nav=makeNavigation(architecture,runs);
 const redirected=config=>simulateCustomers(nav,doors,runs,{count:16,tgAttraction:0,sightRange:6,...config}).agents.filter(a=>a.changedDestination);
 assert.equal(redirected({discoveryChance:0}).length,0);
 assert.equal(redirected({discoveryChance:1,shoppingBudget:5}).length,0);
 const customers=redirected({discoveryChance:1});
 assert.ok(customers.length>0);
 assert.ok(customers.every(a=>a.visitedFixture==='tg'&&a.completed));
});
