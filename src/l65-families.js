// Half-open LM ranges, oriented along each run's local +X direction.
/** @type {Record<string,[number,number,number,string][]>} */
const ranges={
 r7:[[1,0,6,'Women mild-cold apparel'],[2,0,4,'Women’s shoes'],[2,4,6,'Socks']],
 r9:[[1,0,6,'Men’s shoes'],[2,0,3,'Men cold textile / windbreakers'],[2,3,5,'Men short-sleeve textile'],[2,5,6,'Men’s underwear']],
 r12:[[1,0,7,'Men mild-cold apparel']]
};
export const plannedFamilies=Object.fromEntries(Object.entries(ranges).map(([id,list])=>[
 id,list.map(([face,from,to,name])=>({face,from,to,name,source:'L65 PDF p.5'}))
]));

Object.assign(plannedFamilies,{
 r1:[{face:1,from:0,to:3,name:'Fitness',source:'L65 PDF p.50'}],
 r2:[{face:1,from:0,to:3,name:'Yoga mats',source:'L65 PDF p.50'}],
 r3:[{face:1,from:0,to:4,name:'Fitness rings, hip bands and power balls',source:'L65 PDF p.50'}]
});

/** @type {Record<string,[number,number,number,string][]>} */
const winterRanges={
 r12:[[2,0,2,'Women base-layer apparel'],[2,2,7,'Women mid-layer apparel']],
 r14:[[1,0,1.5,'Women’s winter shoes'],[1,1.5,4.5,'Women softshell apparel'],[1,4.5,8,'Women outer-layer apparel']],
 r15:[[1,0,3,'Gloves'],[1,3,6,'Beanies']],
 r16:[[1,0,2,'Ski accessories'],[1,2,6,'Men mid-layer apparel']],
 r17:[[2,0,3,'Men base-layer apparel'],[1,0,3,'Men outer-layer apparel']],
 r18:[[2,0,5,'Men mid-layer apparel'],[1,0,3.5,'Men softshell apparel'],[1,3.5,5,'Men’s winter shoes']],
 r20:[[1,0,3,'30 L backpacks'],[2,0,3,'10 L backpacks, poles and lamps']],
 r21:[[2,0,1,'Hats'],[1,0,1,'Backpack accessories']],
 r22:[[1,0,1,'Socks'],[2,0,1,'Socks']]
};
for(const [id,entries] of Object.entries(winterRanges)){
 plannedFamilies[id]=[...(plannedFamilies[id]??[]),...entries.map(([face,from,to,name])=>({face,from,to,name,source:'L65 PDF p.33'}))];
}

export function bayFamilies(run,face,bay){
 const width=run.moduleLM??1;
 const start=(bay-1)*width,end=bay*width;
 return (run.familyRanges??[]).filter(r=>r.face===face&&r.from<end&&r.to>start);
}

export function assignBayFamily(run,face,bay,name){
 if(!Number.isInteger(face)||face<1||face>run.faces||!Number.isInteger(bay)||bay<1||bay>run.bays){
  throw Error('Select an available bay and selling face.');
 }
 const width=run.moduleLM??1,start=(bay-1)*width,end=bay*width;
 const next=(run.familyRanges??[]).flatMap(range=>{
  if(range.face!==face||range.to<=start||range.from>=end)return [range];
  return [...(range.from<start?[{...range,to:start}]:[]),...(range.to>end?[{...range,from:end}]:[])];
 });
 name=name.trim();
 if(name)next.push({face,from:start,to:end,name,source:'Proposal assignment'});
 return next.sort((a,b)=>a.face-b.face||a.from-b.from);
}

export function familyCommercialLM(runs){
 const totals=new Map();
 for(const run of runs){
  if(run.type==='TG 2.0'||run.variant==='fitting-baskets')continue;
  const width=run.bays*(run.moduleLM??1);
  for(let face=1;face<=run.faces;face++){
   const ranges=(run.familyRanges??[]).filter(range=>range.face===face);
   const boundaries=[...new Set([0,width,...ranges.flatMap(({from,to})=>[
    Math.min(width,Math.max(0,from)),Math.min(width,Math.max(0,to))
   ])])].sort((a,b)=>a-b);
   for(let i=1;i<boundaries.length;i++){
    const start=boundaries[i-1],end=boundaries[i],midpoint=(start+end)/2;
    const names=[...new Set(ranges.filter(({from,to})=>midpoint>=from&&midpoint<to).map(range=>range.name))].sort();
    const family=names.length?names.join(' / '):run.family||'Unassigned';
    const sport=run.faceZones?.[face-1]??run.zone;
    const key=JSON.stringify([sport,family]);
    totals.set(key,(totals.get(key)??0)+end-start);
   }
  }
 }
 return totals;
}
