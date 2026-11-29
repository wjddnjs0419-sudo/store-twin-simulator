import test from 'node:test';
import assert from 'node:assert/strict';
import {quantities} from '../src/merch.js';

test('parts count physical modules once and preserve unknown frame codes',()=>{
 const runs=[
  {type:'Low Grid',moduleLM:1,bays:3,faces:2,merchandising:[{items:[{code:'5281882'},{code:'5281882'}]}]},
  {type:'Low Grid',moduleLM:.5,bays:2,faces:2,merchandising:[]},
  {type:'TG 2.0',bays:1,faces:1,merchandising:[]}
 ];
 assert.deepEqual(Object.fromEntries(quantities(runs)),{
  '5104396':1,'5104406':1,'5220421':2,'5281882':2,'5428593':1,'5428594':1,'5428595':1,
  'UNVERIFIED-LOW-HALF-FRAME':2
 });
});

test('an upright shelf contributes its own shelf and bracket codes without a hanging bar',()=>{
 const run={type:'Low Grid',moduleLM:1,bays:1,faces:1,merchandising:[{mount:'upright',items:[{code:'5104408'}]}]};
 const parts=Object.fromEntries(quantities([run]));
 assert.equal(parts['5104408'],1);
 assert.equal(parts['5104407'],2);
 assert.equal(parts['5104406'],undefined);
});

test('legacy scenario items with unverified fit are retained and flagged in takeoff',async()=>{
 const {partStatuses,attachmentIssue}=await import('../src/merch.js');
 const item={code:'5104409'},bar={items:[item]};
 const run={type:'Low Grid',bays:1,merchandising:[bar]};
 assert.ok(attachmentIssue(run,bar,item));
 assert.equal(partStatuses([run])('5104409'),'Review mount compatibility');
 assert.equal(Object.fromEntries(quantities([run]))['5104409'],1);
 assert.equal(attachmentIssue({...run,type:'High L-Grid'},bar,item),null);
});


test('basket mounting reuses or adds the Hanging Bar two slots below',async()=>{
 const {attachToBar,supportsMountedBasket}=await import('../src/merch.js');
 const top={bay:1,face:1,slot:12,items:[]};
 const item={code:'5422948',offset:.5,product:''};
 const mounted=attachToBar({merchandising:[top]},top,item);
 assert.equal(mounted[1].slot,10);
 assert.equal(supportsMountedBasket({merchandising:mounted},mounted[1]),true);
 const reused=attachToBar({merchandising:[top,mounted[1]]},top,item);
 assert.equal(reused.length,2);
 const blocked={...mounted[1],mount:'upright'};
 assert.throws(()=>attachToBar({merchandising:[top,blocked]},top,item),/occupied/);
});
