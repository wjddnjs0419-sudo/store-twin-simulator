import test from 'node:test';
import assert from 'node:assert/strict';
import { baseline,commercialLM,validRuns } from '../src/layout.js';

test('half-metre bays and split selling faces contribute their own commercial LM',()=>{
 const low={type:'Low Grid',zone:'Running',bays:2,faces:2,moduleLM:.5};
 const mixed={type:'High T-Grid',zone:'Running',bays:5,faces:2,faceZones:['Running','Hiking']};
 const tg={type:'TG 2.0',zone:'Running',bays:1,faces:1};
 assert.equal(commercialLM([low,mixed,tg],'Running'),7);
 assert.equal(commercialLM([low,mixed,tg],'Hiking'),5);
 assert.equal(validRuns(baseline),true);
});

test('face assignment affects commercial LM and the correct side of a rotated row',async()=>{
 const {withFaceZone,sellingFaceTarget}=await import('../src/layout.js');
 const run={type:'High T-Grid',zone:'Running',x:4,z:2,width:5,depth:1,rotation:90,bays:5,faces:2};
 const changed=withFaceZone(run,1,'Hiking');
 assert.equal(commercialLM([changed],'Hiking'),5);
 assert.equal(commercialLM([run],'Hiking'),0);
 assert.ok(sellingFaceTarget(changed,'Running').x<4);
 assert.ok(sellingFaceTarget(changed,'Hiking').x>4);
});

test('the running plan resolves distinct product families by selling face and bay',async()=>{
 const {bayFamilies}=await import('../src/l65-families.js');
 const west=baseline.find(r=>r.id==='r7');
 assert.equal(bayFamilies(west,1,6)[0].name,'Women mild-cold apparel');
 assert.equal(bayFamilies(west,2,4)[0].name,'Women’s shoes');
 assert.equal(bayFamilies(west,2,5)[0].name,'Socks');
});

test('a bay family edit splits the source range without modifying neighbouring bays or faces',async()=>{
 const {assignBayFamily,bayFamilies}=await import('../src/l65-families.js');
 const source=baseline.find(r=>r.id==='r7');
 const proposal={...source,familyRanges:assignBayFamily(source,2,2,'Test family')};
 assert.equal(bayFamilies(proposal,2,2)[0].source,'Proposal assignment');
 assert.equal(bayFamilies(proposal,2,3)[0].name,'Women’s shoes');
 assert.equal(bayFamilies(proposal,1,2)[0].name,'Women mild-cold apparel');
 assert.equal(bayFamilies(source,2,2)[0].name,'Women’s shoes');
});

test('winter plan assigns the two faces of a mixed Seasonal and Hiking row',async()=>{
 const {bayFamilies}=await import('../src/l65-families.js');
 const run=baseline.find(r=>r.id==='r18');
 assert.equal(bayFamilies(run,2,3)[0].name,'Men mid-layer apparel');
 assert.equal(bayFamilies(run,1,5)[0].name,'Men’s winter shoes');
});

test('commercial family frontage reconciles with each sport total',async()=>{
 const {familyCommercialLM}=await import('../src/l65-families.js');
 const {baseline,commercialLM,zones}=await import('../src/layout.js');
 const families=familyCommercialLM(baseline);
 assert.equal(families.get(JSON.stringify(['Running','Men’s shoes'])),6);
 for(const sport of zones){
  const sum=[...families].filter(([key])=>JSON.parse(key)[0]===sport).reduce((value,[,lm])=>value+lm,0);
  assert.equal(sum,commercialLM(baseline,sport));
 }
});
