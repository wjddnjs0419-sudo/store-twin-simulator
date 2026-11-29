import { makeNavigation } from './navigation.js';
import { simulateCustomers } from './customer-simulation.js';
import { zones, commercialLM } from './layout.js';

/** @param {import('./domain-types.js').Architecture} architecture
 * @param {import('./domain-types.js').Run[]} baseline
 * @param {import('./domain-types.js').Run[]} proposal
 * @param {{seed:number}&Record<string,number>} config
 * @param {number} repeats
 * @param {(complete:number,total:number)=>void} [reportProgress] */
export function compareLayouts(architecture, baseline, proposal, config, repeats,reportProgress=()=>{}){
 const trials=[], productTrials=[], heatByLayout={},heatByEntry=architecture.entrances.map(()=>({}));
 for(const [name,runs] of Object.entries({Baseline:baseline,Proposal:proposal})){
  const sellingFixtureCount=runs.filter(run=>!run.fixedFixture).length;
  const nav=makeNavigation(architecture,runs),heat=[new Map(),...heatByEntry.map(()=>new Map())];
  for(let i=0;i<repeats;i++){
   const seed=config.seed+i;
   const {agents,heat:cells,heatByEntry:entryCells,maxQueue,overflowSeconds,queueCapacity,productReach,familyReach}=simulateCustomers(nav,architecture.entrances,runs,{...config,seed,checkout:architecture.checkout,queueAnchor:architecture.queueAnchor,queueTurn:architecture.queueTurn,cashTills:architecture.cashTills,checkoutExit:architecture.checkoutExit});
   for(const [kind,items] of Object.entries({product:productReach,family:familyReach}))for(const item of items)productTrials.push({layout:name,seed,kind,...item,rate:item.customers/agents.length});
   [cells,...entryCells].forEach((cells,index)=>{
    const totals=heat[index];
    for(const cell of cells){
     const key=cell.x+','+cell.z;
     totals.set(key,{...cell,seconds:(totals.get(key)?.seconds??0)+cell.seconds/repeats});
    }
   });
   const mean=key=>agents.reduce((sum,a)=>sum+a[key],0)/agents.length;
   const completed=agents.filter(a=>a.completed);
   const passedThrough=completed.filter(a=>a.profile==='Pass-through').length;
   const utilized=new Set(agents.flatMap(a=>a.visitedFixtures)).size;
   const visits=kind=>agents.filter(agent=>agent.events.some(event=>event.kind===kind&&event.seconds>0)).length;
   trials.push({layout:name,seed,completed:completed.length,blockedEntrances:nav.blockedEntrances.length,entry1Arrivals:agents.filter(a=>a.entry===0).length,entry2Arrivals:agents.filter(a=>a.entry===1).length,entry1Exits:completed.filter(a=>a.exit===0).length,entry2Exits:completed.filter(a=>a.exit===1).length,'Pass-through rate':passedThrough/agents.length,'Fixture utilization rate':sellingFixtureCount?utilized/sellingFixtureCount:null,meanDistance:mean('distance'),meanDwell:mean('dwell'),meanCongestionDelay:mean('delay'),meanFixtureExposures:mean('exposures'),meanProductExposures:mean('productExposures'),modeledCheckoutVisits:agents.filter(a=>a.checkoutServed).length,redirectedShoppers:agents.filter(a=>a.changedDestination).length,meanQueueWait:mean('queueWait'),maxQueue,queueOverflowSeconds:overflowSeconds,queueCapacity,
    'TG visits':visits('tg'),'Brick visits':visits('brick'),'Torso visits':visits('torso'),
    'Action mannequin visits':visits('action-mannequin'),'Dump-bin visits':visits('dump-bin'),'Fitting-room uses':visits('fitting-room'),
    'Mean fitting wait (s)':mean('fittingWait'),'Clothing returns':visits('clothing-return'),'Modeled purchases':agents.filter(a=>a.purchase).length,
    'Dump-bin purchases':agents.filter(a=>a.purchase?.sourceKind==='dump-bin').length,
    ...Object.fromEntries(['Pass-through','Goal-oriented','Browsing','Promotion'].map(profile=>[
     profile+' assigned',agents.filter(agent=>agent.profile===profile).length
    ])),
    ...Object.fromEntries(architecture.entrances.map((_,index)=>[
     'entry'+(index+1)+'Unrouted',agents.filter(a=>a.entry===index&&!a.routed).length
    ])),
    ...Object.fromEntries(nav.entranceApproaches.map((points,index)=>[
     'Entry '+(index+1)+' walkable approach rate',points.length/nav.entranceSampleCounts[index]
    ])),
    ...Object.fromEntries(architecture.entrances.flatMap((_,entry)=>architecture.entrances.map((_,exit)=>[
     'entry'+(entry+1)+'Exit'+(exit+1),completed.filter(a=>a.entry===entry&&a.exit===exit).length
    ]))),
    'Mean dwell zones per customer':agents.reduce((sum,a)=>sum+a.dwelledZones.length,0)/agents.length,
    ...Object.fromEntries(zones.flatMap(zone=>[
     [zone+' entry rate',agents.filter(a=>a.enteredZones.includes(zone)).length/agents.length],
     [zone+' dwell rate',agents.filter(a=>a.dwelledZones.includes(zone)).length/agents.length],
     [zone+' commercial LM',commercialLM(runs,zone)]
    ]))});
   reportProgress(trials.length,2*repeats);
  }
  heatByLayout[name]=[...heat[0].values()];
  heatByEntry.forEach((layout,index)=>{layout[name]=[...heat[index+1].values()];});
 }
 const referenceBySeed=new Map(trials.filter(r=>r.layout==='Baseline').map(r=>[r.seed,r]));
 const deltas=trials.filter(r=>r.layout==='Proposal').map(({layout,seed,...metrics})=>{
  const reference=referenceBySeed.get(seed);
  return {layout:'Paired delta',seed,...Object.fromEntries(Object.entries(metrics).map(([key,value])=>
   [key,typeof value==='number'&&Number.isFinite(value)&&Number.isFinite(reference[key])?value-reference[key]:null]))};
 });
 for(const heat of [heatByLayout,...heatByEntry]){
  const change=new Map();
  for(const layout of ['Baseline','Proposal'])for(const cell of heat[layout]){
   const sign=layout==='Baseline'?-1:1;
   const key=cell.x+','+cell.z;
   change.set(key,{...cell,seconds:(change.get(key)?.seconds??0)+sign*cell.seconds});
  }
  heat.Delta=[...change.values()].filter(cell=>Math.abs(cell.seconds)>1e-8);
 }
 return {trials,deltas,productTrials,heat:heatByLayout,heatByEntry};
}
