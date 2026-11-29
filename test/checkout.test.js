import test from 'node:test';
import assert from 'node:assert/strict';
import {makeNavigation} from '../src/navigation.js';
import {simulateCustomers,checkoutQueueSlots} from '../src/customer-simulation.js';

test('checkout serves modeled shoppers in order with waiting under simultaneous arrivals',()=>{
 const architecture={boundary:[[0,0],[8,0],[8,6],[0,6]],obstacles:[]};
 const entrances=[{x:1,z:3},{x:7,z:3}];
 const results=simulateCustomers(makeNavigation(architecture,[]),entrances,[{id:'r1',x:4,z:2,zone:'Running'}],{
  count:8,arrival:.25,dwell:0,checkout:{x:4,z:4},checkoutIntent:1,serviceSeconds:5
 });
 const shoppers=results.agents.filter(a=>a.profile!=='Pass-through');
 assert.ok(shoppers.every(a=>a.checkoutServed&&a.completed));
 assert.ok(shoppers.some(a=>a.queueWait>0));
 assert.ok(results.maxQueue>1 && results.queueCapacity>1);
 assert.ok(results.overflowSeconds>0);
 const overflow=results.frames.find(frame=>frame.filter(point=>point.queued).length>results.queueCapacity);
 assert.ok(overflow);
 const standing=overflow.filter(point=>point.queued);
 assert.equal(new Set(standing.map(point=>[point.x,point.z].join(','))).size,standing.length);
 assert.ok(results.agents.filter(a=>a.profile==='Pass-through').every(a=>!a.checkoutServed));
});


test('the L65 bent queue can feed both staffed tills before checkout exit',async()=>{
 const {l65Architecture:architecture}=await import('../src/l65-architecture.js');
 const {baseline}=await import('../src/layout.js');
 const nav=makeNavigation(architecture,baseline);
 const slots=checkoutQueueSlots(nav,architecture.checkout,architecture.queueAnchor,.65,architecture.queueTurn);
 assert.ok(slots.some(point=>point.x<architecture.queueTurn.x+.4&&point.z>architecture.queueTurn.z+1));
 assert.equal(architecture.cashTills.length,2);
 assert.equal(architecture.obstacles.filter(item=>item.id.startsWith('dump-')).length,2);
 assert.ok(architecture.cashTills.every(till=>nav.route(till,architecture.checkoutExit).length>1));
 const {agents}=simulateCustomers(nav,architecture.entrances,baseline,{...architecture,count:24,arrival:.5,checkoutIntent:1});
 const served=agents.filter(agent=>agent.checkoutServed&&agent.completed);
 assert.deepEqual([...new Set(served.map(agent=>agent.checkoutStation))].sort(),[0,1]);
});
