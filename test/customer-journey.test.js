import test from 'node:test';
import assert from 'node:assert/strict';
import {makeNavigation} from '../src/navigation.js';
import {simulateCustomers} from '../src/customer-simulation.js';
import {baseline} from '../src/layout.js';
import {l65Architecture as architecture} from '../src/l65-architecture.js';

test('L65 journeys include display dwell, fitting, returns and item checkout with identical seeds',()=>{
 const nav=makeNavigation(architecture,baseline);
 const run=()=>simulateCustomers(nav,architecture.entrances,baseline,{
  ...architecture,seed:65,count:160,arrival:3,checkoutIntent:.65
 });
 const result=run();
 assert.deepEqual(result,run());
 const {agents}=result;
 const events=agents.flatMap(a=>a.events);
 for(const kind of ['tg','brick','torso','action-mannequin','dump-bin','fitting-room','clothing-return']){
  assert.ok(events.some(event=>event.kind===kind&&event.seconds>0),kind);
 }
 const tgIds=baseline.filter(run=>run.type==='TG 2.0'&&run.variant!=='brick').map(run=>run.id);
 assert.equal(tgIds.length,6);
 for(const id of [...tgIds,'brick:female','brick:male']){
  assert.ok(events.some(event=>event.targetId===id&&event.seconds>0),id);
 }
 assert.ok(events.some(event=>event.kind==='brick'&&event.targetId==='brick'));
 assert.ok(events.some(event=>event.kind==='brick'&&event.targetId==='running-brick-long'));
 assert.ok(result.productReach.some(product=>product.name==='Dump-bin item'&&product.customers>0));
 assert.ok(agents.some(a=>a.purchase?.sourceKind==='dump-bin'&&a.checkoutServed&&a.completed));
 assert.ok(agents.some(a=>a.events.some(e=>e.kind==='fitting-room')&&a.purchase&&a.completed));
 const returned=agents.filter(a=>a.events.some(e=>e.kind==='clothing-return'));
 assert.ok(returned.some(a=>!a.purchase&&!a.checkoutServed));
 assert.ok(returned.some(a=>a.purchase&&a.checkoutServed));
 assert.ok(returned.every(a=>a.events.some(e=>e.kind==='fitting-room')&&
  a.events.find(e=>e.kind==='clothing-return').item.name!==a.purchase?.name));
 assert.ok(agents.filter(a=>a.profile==='Pass-through').every(a=>!a.events.length&&!a.purchase));
 assert.ok(result.frames.some(frame=>frame.some(p=>p.queued&&p.carriedItem?.sourceKind==='dump-bin')));
});

test('both fitting rooms queue independently and admit one customer through an opening door',()=>{
 const nav=makeNavigation(architecture,baseline);
 const {frames,agents}=simulateCustomers(nav,architecture.entrances,baseline,{
  ...architecture,seed:65,count:70,arrival:.25,fittingSeconds:16,fittingChance:1,checkoutIntent:0
 });
 const rooms=architecture.obstacles.filter(item=>item.id.startsWith('fitting-'));
 assert.ok(agents.some(a=>a.fittingWait>0&&a.completed));
 assert.ok(frames.some(frame=>rooms.every(room=>frame.some(p=>p.fittingRoom===room.id&&p.activity==='fitting-queue'))));
 for(const room of rooms){
  const front=room.z+room.depth/2;
  const waiting=frames.flatMap(frame=>frame.filter(p=>p.fittingRoom===room.id&&p.activity==='fitting-queue'));
  assert.ok(waiting.length>0&&waiting.every(p=>Math.abs(p.x-room.x)<.25&&p.z>front));
  for(const frame of frames){
   const users=frame.filter(p=>p.fittingRoom===room.id&&!p.queued);
   assert.ok(users.length<=1);
   for(const p of users.filter(p=>p.activity==='fitting-room')){
    assert.ok(p.z<front&&Math.abs(p.x-room.x)<room.width/2&&p.doorOpen===0&&p.carriedItem);
   }
  }
  const visitor=agents.find(a=>a.events.some(e=>e.kind==='fitting-room'&&e.targetId===room.id));
  assert.ok(visitor?.completed);
  const trip=frames.flatMap(frame=>frame.filter(p=>p.id===visitor.id&&p.fittingRoom===room.id));
  const entered=trip.findIndex(p=>p.activity==='fitting-door'&&p.z<front&&p.doorOpen===1);
  const trying=trip.findIndex(p=>p.activity==='fitting-room');
  const exited=trip.findIndex((p,index)=>index>trying&&p.activity==='fitting-door'&&p.z>front&&p.doorOpen===1);
  assert.ok(entered>=0&&entered<trying&&trying<exited);
 }
});

test('shoppers can dwell in multiple zones while pass-through customers only enter zones',()=>{
 const nav=makeNavigation(architecture,baseline);
 const config={...architecture,count:48,seed:65,returnToEntranceShare:.75};
 const {agents}=simulateCustomers(nav,architecture.entrances,baseline,config);
 const browsing=agents.filter(a=>a.profile==='Browsing');
 assert.ok(browsing.some(a=>a.dwelledZones?.length>=2));
 assert.ok(browsing.some(a=>a.dwelledZones?.length===3));
 assert.ok(agents.filter(a=>a.profile==='Goal-oriented').every(a=>a.dwelledZones.length<=2));
 const passing=agents.filter(a=>a.profile==='Pass-through');
 assert.ok(passing.some(a=>a.enteredZones.length>0));
 assert.ok(passing.every(a=>a.dwelledZones.length===0&&a.events.length===0));
 const constrained=simulateCustomers(nav,architecture.entrances,baseline,{...config,shoppingBudget:5});
 assert.ok(constrained.agents.every(a=>a.dwelledZones.length<2));
});
