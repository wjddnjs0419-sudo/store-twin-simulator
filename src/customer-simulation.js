import { actionMannequins } from './action-mannequin-layout.js';
import { fittingRoomAccess } from './fitting-room.js';
import { plannedTargets } from './planned-displays.js';
import { separateCustomers } from './local-separation.js';
import { zones,sellingFaceTarget,footprint } from './layout.js';
import { displayTargets } from './display-placement.js';
export function checkoutQueueSlots(nav,checkout,anchor,spacing,turn){
 if(!checkout)return [];
 const end=anchor??{x:checkout.x,z:checkout.z+7};
 const first=nav.route(checkout,turn??end);
 const second=turn?nav.route(turn,end):[];
 const spine=turn?(first.length&&second.length?[...first,...second.slice(1)]:[]):first;
 const slots=[];
 let distance=0;
 for(const [index,point] of spine.entries()){
  if(index)distance+=Math.hypot(point.x-spine[index-1].x,point.z-spine[index-1].z);
  if(distance+1e-9>=spacing*slots.length)slots.push(point);
 }
 return slots;
}

export function simulateCustomers(nav,entrances,runs,{obstacles=nav.scenarioObstacles??[],fittingChance=.45,fittingSeconds=35,returnSeconds=4,seed=65,count=24,arrival=2,speed=1.25,dwell=8,dt=.25,sightRange=5,eyeHeight=1.6,viewAngle=180,personalSpace=.65,tgAttraction=.75,checkout=null,checkoutIntent=.35,serviceSeconds=12,queueAnchor=null,queueTurn=null,cashTills=[],checkoutExit=null,queueSpacing=.65,shoppingBudget=95,discoveryChance=.65,passThroughShare=.25,runningAisleShare=0,goalWeight=1,browseWeight=1,promotionWeight=1,entryOneShare=.5,returnToEntranceShare=0}={}){
 let state=seed>>>0;
 const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 const viewCosine=viewAngle>=180?0:Math.cos(viewAngle*Math.PI/360);
 const profiles=['Goal-oriented','Browsing','Promotion'];
 const weights=[goalWeight,browseWeight,promotionWeight];
 const totalWeight=weights.reduce((sum,value)=>sum+value,0);
 if(!weights.every(value=>Number.isFinite(value)&&value>=0)||totalWeight<=0)throw Error('Set at least one positive shopper profile weight.');
 const credits=weights.map(()=>0);
 function nextShopper(){
  let best=0;
  for(let index=0;index<weights.length;index++){
   credits[index]+=weights[index];
   if(credits[index]>credits[best])best=index;
  }
  credits[best]-=totalWeight;
  return profiles[best];
 }
 const planned=plannedTargets(runs),mountedDisplays=displayTargets(runs);
 const products=[...mountedDisplays.filter(target=>target.product),...planned.filter(target=>target.kind==='product')];
 const families=planned.filter(target=>target.kind==='family');
 const agents=[];
 const torsoDisplays=mountedDisplays.filter(target=>/torso/i.test(target.visual??''));
 const primary=runs.filter(run=>!run.fixedFixture&&run.variant!=='fitting-baskets').map(run=>({
  ...run,kind:run.variant==='brick'?'brick':run.type==='TG 2.0'?'tg':'fixture',fixtureId:run.id
 }));
 // Operator-confirmed order. The demand weights are assumptions, not measured counts.
 const runningAisles=[
  {rows:['r9','r12'],weight:6}, // Men's Running
  {rows:['r11','r7'],weight:3}, // Women's Running
  {rows:['r7','r9'],weight:1}   // Running Shoes
 ].map(aisle=>({...aisle,rows:aisle.rows.map(id=>primary.find(run=>run.id===id)),credit:0}));
 const runningWeight=runningAisles.reduce((sum,aisle)=>sum+aisle.weight,0);
 function runningAisleStop(along,side){
  let selected=runningAisles[0];
  for(const aisle of runningAisles){
   aisle.credit+=aisle.weight;
   if(aisle.credit>selected.credit)selected=aisle;
  }
  selected.credit-=runningWeight;
  const [a,b]=selected.rows;
  if(!a||!b||a.kind!=='fixture'||b.kind!=='fixture')return null;
  if((a.rotation-b.rotation)%180!==0)return null;
  const horizontal=a.rotation%180===0;
  const axis=horizontal?'x':'z',cross=horizontal?'z':'x';
  const [left,right]=[a,b].sort((first,second)=>first[cross]-second[cross]);
  const low=left[cross]+left.depth/2,high=right[cross]-right.depth/2;
  const start=Math.max(a[axis]-a.width/2,b[axis]-b.width/2);
  const end=Math.min(a[axis]+a.width/2,b[axis]+b.width/2);
  if(high-low<.75||high-low>4||end-start<1)return null;
  const row=left.faces===1?right:right.faces===1?left:side<.5?left:right;
  const at={[axis]:start+(.25+.65*along)*(end-start),[cross]:(low+high)/2};
  const angle=row.rotation*Math.PI/180;
  const face=-Math.sin(angle)*(at.x-row.x)+Math.cos(angle)*(at.z-row.z)<0?1:0;
  if((row.faceZones?.[face]??row.zone)!=='Running')return null;
  const stopAt=fraction=>{
   const point={...at,[axis]:start+fraction*(end-start)};
   return {...row,zone:'Running',...point,maxSnapDistance:.24,lookAt:{...point,[cross]:row[cross]}};
  };
  // Browse along the facing assortment, sharing the normal dwell allowance between stops.
  const near=.12+.18*along,far=.72+.16*along;
  return {...stopAt(side<.5?near:far),aisleEnd:stopAt(side<.5?far:near)};
 }
 const special=obstacles.flatMap(feature=>{
  const kind=feature.id==='brick'?'brick':feature.id?.startsWith('dump-')?'dump-bin':
   feature.id?.startsWith('fitting-')?'fitting-room':feature.id==='clothing-return-bin'?'clothing-return':null;
  if(!kind)return [];
  return [{...feature,kind,zone:kind==='brick'?'Running':undefined}];
 });
 const mannequinTargets=special.filter(target=>target.id==='brick').flatMap(target=>
  actionMannequins(target,entrances[0]).map(mannequin=>({...mannequin,kind:'action-mannequin',zone:'Running'})));
 const browseTargets=[...mannequinTargets,...primary,...torsoDisplays.map(torso=>({
  ...torso,kind:'torso',fixtureId:torso.hostId,zone:runs.find(run=>run.id===torso.hostId)?.zone
 })),...special.filter(target=>target.kind==='brick'||target.kind==='dump-bin')];
 const dumpProducts=special.filter(target=>target.kind==='dump-bin').map(target=>({
  id:target.id+':assumed-item',hostId:target.id,product:'Dump-bin item',x:target.x,z:target.z,
  height:(target.height??.90)+.04,faceX:0,faceZ:0,assumed:true
 }));
 products.push(...dumpProducts,...mannequinTargets);
 const displays=[...products,...families];
 // Infer zone boundaries from the active layout so fixture moves affect entry counts.
 const zoneFixtures=runs.filter(run=>run.variant!=='fitting-baskets'&&zones.includes(run.zone)).map(run=>({
  ...footprint(run),zone:run.zone,faceZones:run.faceZones,
  angle:(run.rotation??0)*Math.PI/180
 }));
 const zoneCache=new Map();
 function zoneAt(x,z){
  const column=Math.floor(x/.5),row=Math.floor(z/.5),key=column+','+row;
  if(zoneCache.has(key))return zoneCache.get(key);
  x=(column+.5)*.5;z=(row+.5)*.5;
  let nearest=null,best=2;
  for(const fixture of zoneFixtures){
   const dx=x-fixture.x,dz=z-fixture.z;
   const distance=Math.hypot(Math.max(0,Math.abs(dx)-(fixture.width??0)/2),
    Math.max(0,Math.abs(dz)-(fixture.depth??0)/2));
   if(distance>=best)continue;
   const side=-Math.sin(fixture.angle)*dx+Math.cos(fixture.angle)*dz;
   nearest=fixture.faceZones?.[side<0?1:0]??fixture.zone;
   best=distance;
  }
  zoneCache.set(key,nearest);
  return nearest;
 }
 const fittingRooms=special.filter(target=>target.kind==='fitting-room');
 const returnBin=special.find(target=>target.kind==='clothing-return');
 const roomState=new Map(fittingRooms.map(room=>{
  const {approach}=fittingRoomAccess(room);
  const lane=Array.from({length:7},(_,index)=>({x:approach.x,z:approach.z+index*queueSpacing}));
  const slots=lane.filter((point,index)=>lane.slice(0,index+1).every((next,i)=>
   !nav.canShift||nav.canShift(lane[Math.max(0,i-1)],next)));
  return [room.id,{queue:[],owner:null,slots}];
 }));
 const pathCache=new Map();
 function route(from,to){
  const key=[from.x,from.z,from.maxSnapDistance,from.approachFace?.id,to.x,to.z,to.maxSnapDistance,to.approachFace?.id].join(',');
  if(!pathCache.has(key))pathCache.set(key,nav.route(from,to));
  return pathCache.get(key);
 }
 const length=path=>path.slice(1).reduce((total,p,i)=>total+Math.hypot(p.x-path[i].x,p.z-path[i].z),0);
 const hasSign=run=>run.merchandising?.some(bar=>bar.items.some(item=>item.visual==='Communication'));
 const stations=cashTills.map(point=>({point,customer:null}));
 function checkoutRoute(from,end){
  const toTill=route(from.point??from,checkoutExit??end);
  if(!checkoutExit)return toTill;
  const leave=route(checkoutExit,end);
  return toTill.length&&leave.length?[...toTill,...leave.slice(1)]:[];
 }
 const discoveries=browseTargets.filter(target=>target.kind!=='fixture'||hasSign(target));
 const promoGroups=['tg','brick','torso','action-mannequin','dump-bin'].map(kind=>
  browseTargets.filter(target=>target.kind===kind)).filter(group=>group.length);
 function approachTarget(target){
  if(target.kind==='fitting-room')return fittingRoomAccess(target).approach;
  if(target.kind==='clothing-return'){
   return {...target,z:target.z+target.depth/2+.35,maxSnapDistance:.75};
  }
  if(target.kind==='torso'||target.kind==='action-mannequin'){
   return {...target,x:target.x+target.faceX*.65,z:target.z+target.faceZ*.65,
    approachFace:target,maxSnapDistance:1};
  }
  return target;
 }
 const isApparel=item=>item.category==='apparel'||/torso|hanging (top|.*trousers)/i.test(item.visual??'');
 function itemsAt(stop,at){
  return displays.filter(item=>item.hostId===(stop.fixtureId??stop.id)&&
   ((item.faceX===0&&item.faceZ===0)||(item.x-at.x)*item.faceX+(item.z-at.z)*item.faceZ<0));
 }
 function modeledItem(stop,item){
  const apparel=item?isApparel(item):stop.kind==='brick'||stop.kind==='torso';
  return {name:item?.product??(stop.kind==='dump-bin'?'Dump-bin item':apparel?'Display apparel':'Display item'),
   assumed:!item||item.kind==='family'||Boolean(item.assumed),apparel,sourceKind:stop.kind,sourceId:stop.id};
 }
 function selectItem(stop,roll,candidates){
  const item=stop.product?stop:candidates[Math.floor(roll*candidates.length)];
  return modeledItem(stop,item);
 }
 function itinerary(start,end,stop,{profile,wantsCheckout,fitRoll,itemRoll,roomRoll}){
  const limit=profile==='Browsing'&&itemRoll<.5?3:2;
  const first=route(start,stop?approachTarget(stop):end);
  const path=[...first],stops=[];
  let item=null,returnItem=null,checkoutIndex=-1,shoppingSeconds=0,serviceStopCount=0;
  if(first.length&&stop){
   const addShoppingStop=target=>stops.push({
    index:path.length-1,kind:target.kind,targetId:target.id,lookAt:target.lookAt??{x:target.x,z:target.z},
    zone:target.zone,fixtureId:target.fixtureId,shopping:true,duration:dwell,elapsed:0
   });
   addShoppingStop(stop);
   const candidates=itemsAt(stop,path.at(-1));
   item=selectItem(stop,itemRoll,candidates);
   const visitedZones=new Set([stop.zone]);
   const originFixture=stop.fixtureId??stop.hostId??stop.id;
   let spent=length(first)/speed+dwell;
   if(stop.aisleEnd){
    const browse=route(path.at(-1),stop.aisleEnd),leave=route(stop.aisleEnd,end);
    if(browse.length>1&&leave.length&&spent+(length(browse)+length(leave))/speed<=shoppingBudget){
     path.push(...browse.slice(1));spent+=length(browse)/speed;
     stops[0].duration=dwell/2;
     addShoppingStop(stop.aisleEnd);stops.at(-1).duration=dwell/2;
    }
   }
   while(stops.length<limit){
    const from=path.at(-1);
    const related=profile==='Promotion'&&stops.length===1&&stop.zone;
    const choices=primary.flatMap(run=>{
     if(run.id===originFixture)return [];
     return [...new Set(run.faceZones??[run.zone])].flatMap(zone=>{
      if(visitedZones.has(zone)&&zone!==related)return [];
      const target=run.faceZones?sellingFaceTarget(run,zone):run;
      const proximity=Math.hypot(target.x-from.x,target.z-from.z);
      return [{target,priority:related&&zone===related?0:1,proximity}];
     });
    }).sort((a,b)=>a.priority-b.priority||a.proximity-b.proximity);
    const next=choices.find(({target})=>{
     const leg=route(from,approachTarget(target)),leave=route(approachTarget(target),end);
     return leg.length>1&&leave.length&&spent+(length(leg)+length(leave))/speed+dwell<=shoppingBudget;
    });
    if(!next)break;
    const leg=route(from,approachTarget(next.target));
    path.push(...leg.slice(1));
    spent+=length(leg)/speed+dwell;
    addShoppingStop(next.target);
    visitedZones.add(next.target.zone);
   }
   const lastShoppingIndex=path.length-1,shoppingStops=stops.length;
   shoppingSeconds=spent+length(route(path.at(-1),end))/speed;
   const append=(leg,target,duration)=>{
    path.push(...leg.slice(1));
    stops.push({index:path.length-1,kind:target.kind,targetId:target.id,lookAt:target.kind==='clothing-return'?{x:target.x,z:target.z}:null,duration,elapsed:0});
   };
   if(item.apparel&&fitRoll<fittingChance){
    const extra=wantsCheckout&&itemRoll<.5?candidates.find(candidate=>
     isApparel(candidate)&&candidate.product!==item.name):null;
    const rooms=fittingRooms.map(room=>({room,leg:route(path.at(-1),approachTarget(room))}))
     .filter(({leg})=>leg.length>0);
    // Spread demand over both service lanes independently of the layout route length.
    if(roomRoll>=.5)rooms.reverse();
    for(const {room,leg} of rooms){
     const destination=leg.at(-1);
     const back=(!wantsCheckout||extra)&&returnBin?route(destination,approachTarget(returnBin)):[];
     const exitFrom=back.at(-1)??(wantsCheckout?destination:null);
     if(!exitFrom||!route(exitFrom,end).length)continue;
     const access=fittingRoomAccess(room);
     const threshold={x:room.x,z:access.front+.04};
     if(Math.abs(destination.x-room.x)>(access.doorWidth-.44)/2)continue;
     append(leg,{...room,kind:'fitting-entry'},1);
     append([destination,threshold,access.inside],room,fittingSeconds);
     append([access.inside],{...room,kind:'fitting-exit'},1);
     append([access.inside,threshold,destination],{...room,kind:'fitting-clear'},0);
     if(back.length){
      append(back,returnBin,returnSeconds);
      returnItem=extra?modeledItem(stop,extra):item;
     }
     break;
    }
   }
   serviceStopCount=stops.length-shoppingStops;
   const entry=stations.length?queueAnchor??checkout:checkout;
   const toEntry=wantsCheckout&&checkout?route(path.at(-1),entry):[];
   const queueLegs=toEntry.length&&stations.length
    ?(queueTurn?[route(entry,queueTurn),route(queueTurn,checkout)]:[route(entry,checkout)]):[];
   const fromCheckout=toEntry.length&&!stations.length?route(checkout,end):[];
   const visit=toEntry.length>0&&queueLegs.every(leg=>leg.length)&&(stations.length
    ?stations.some(station=>route(checkout,station.point).length&&checkoutRoute(station,end).length)
    :fromCheckout.length>1);
   if(visit){
    path.push(...toEntry.slice(1),...queueLegs.flatMap(leg=>leg.slice(1)));
    checkoutIndex=path.length-1;
    path.push(...fromCheckout.slice(1));
   }else{
    const leave=route(path.at(-1),end);
    // Keep the original display visit if the checkout segment is inaccessible.
    if(wantsCheckout&&serviceStopCount>0){
     stops.splice(shoppingStops);returnItem=null;serviceStopCount=0;
     path.splice(lastShoppingIndex+1);
     path.push(...route(path.at(-1),end).slice(1));
    }else path.push(...leave.slice(1));
   }
  }
  return {path,zone:stop?.zone,targetId:stop?.id,fixtureId:stop?.fixtureId,
   stops,nextStop:0,item,returnItem,checkoutIndex,shoppingSeconds,serviceStopCount};
 }
 function approach(index){
  const entry=entrances[index];
  const points=nav.entranceApproaches?.[index];
  const fraction=entry.span?random():0;
  if(points===undefined)return entry;
  return points.length?points[Math.floor(fraction*points.length)]:{...entry,blockedEntrance:true};
 }
 for(let i=0;i<count;i++){
  const passedBefore=Math.ceil(i*passThroughShare);
  const profile=Math.ceil((i+1)*passThroughShare)>passedBefore?'Pass-through':nextShopper();
  const entry=random()<entryOneShare?0:1;
  const start=approach(entry);
  let exit=profile!=='Pass-through'&&returnToEntranceShare>0&&random()<returnToEntranceShare?entry:1-entry;
  const alternate=approach(1-entry);
  let end=exit===entry?approach(entry):alternate;
  const promotionRoll=random(), targetRoll=random(), sportRoll=random();
  const interest=zones[Math.floor(sportRoll*zones.length)];
  const preferred=browseTargets.filter(r=>r.zone===interest||r.faceZones?.includes(interest));
  const promotion=profile==='Promotion'&&promoGroups.length>0&&promotionRoll<tgAttraction;
  const choices=promotion?promoGroups[Math.floor(promotionRoll/tgAttraction*promoGroups.length)]:
   profile==='Goal-oriented'&&preferred.length?preferred:browseTargets;
  const journeyRoll=salt=>{
   let value=seed+i+salt;
   value=Math.imul(value^(value>>>16),0x45d9f3b);
   value=Math.imul(value^(value>>>16),0x45d9f3b);
   return ((value^(value>>>16))>>>0)/4294967296;
  };
  let stop=null;
  if(profile!=='Pass-through'){
   const scored=choices.map(run=>{
    const distance=Math.hypot(run.x-start.x,run.z-start.z);
    const visible=distance<=sightRange&&nav.canSee(start,run,{eyeHeight});
    const weight=(visible?2:1)*(hasSign(run)?1.5:1)/(1+distance/6);
    return {run,weight};
   });
   let roll=targetRoll*scored.reduce((sum,item)=>sum+item.weight,0);
   const picked=scored.find(({weight})=>(roll-=weight)<0)?.run;
   const regularTarget=picked?.faceZones?sellingFaceTarget(picked,interest):picked;
   const aisleTarget=journeyRoll(0x26d1)<runningAisleShare?runningAisleStop(targetRoll,promotionRoll):null;
   for(const target of [aisleTarget,regularTarget]){
    if(!target)continue;
    const approach=route(start,approachTarget(target)), leave=route(approachTarget(target),end);
    if(approach.length&&leave.length&&(length(approach)+length(leave))/speed+dwell<=shoppingBudget){
     stop=target;break;
    }
   }
  }
  const wantsCheckout=random()<checkoutIntent, discover=random()<discoveryChance;
  const fitRoll=journeyRoll(0x47af),itemRoll=journeyRoll(0x9f77),roomRoll=journeyRoll(0x1321);
  if(!stop&&exit===entry){exit=1-entry;end=alternate;}
  agents.push({profile,entry,exit,end,wantsCheckout,discover:discover&&!promotion&&!stop?.lookAt,fitRoll,itemRoll,roomRoll,replanned:false,...itinerary(start,end,stop,{profile,wantsCheckout,fitRoll,itemRoll,roomRoll}),
   events:[],enteredZones:new Set(),dwelledZones:new Set(),visitedFixtures:new Set(),carriedItem:null,otherItem:null,purchase:null,fittingRoom:null,doorOpen:0,fittingWait:0,
   queued:false,served:false,station:null,tillIndex:-1,serviceElapsed:0,queueWait:0,arrival:Math.round(i*arrival/dt),index:0,travel:0,dwell:0,distance:0,delay:0,seen:new Set(),productsSeen:new Set()});
 }
 const frames=[], heat=new Map(),heatByEntry=entrances.map(()=>new Map()),queue=[];
 const queueSlots=checkoutQueueSlots(nav,checkout,queueAnchor,queueSpacing,queueTurn),overflowSlots=[];
 if(nav.canShift&&queueSlots.length){
  const tail=queueSlots.at(-1);
  // Stage excess customers in reachable space near the end of the marked queue.
  for(let ring=1;ring<=4&&overflowSlots.length<count;ring++){
   for(let step=0;step<8*ring;step++){
    const angle=step*Math.PI/(4*ring);
    const point={x:tail.x+ring*queueSpacing*Math.cos(angle),z:tail.z+ring*queueSpacing*Math.sin(angle)};
    if(!nav.canShift(tail,point)||[...queueSlots,...overflowSlots].some(slot=>
     Math.hypot(slot.x-point.x,slot.z-point.z)<queueSpacing*.95))continue;
    overflowSlots.push(point);
   }
  }
 }
 const agentById=new Map(agents.map(agent=>[agent.arrival,agent]));
 let serviceTicks=0, maxQueue=0, overflowSeconds=0;
 const fittingAllowance=fittingRooms.length?count*(fittingSeconds+9):0;
 const walkingAllowance=Math.max(shoppingBudget/.4,...agents.map(a=>length(a.path)/speed/.4));
 const duration=Math.ceil((count*arrival+walkingAllowance+dwell*3+returnSeconds+
  fittingAllowance+(checkout?count*serviceSeconds:0))/dt);
 const finished=a=>a.index>=a.path.length-1&&a.nextStop>=a.stops.length&&
  (a.checkoutIndex<0&&a.tillIndex<0||a.served);
 for(let tick=0;tick<duration;tick++){
  if(tick&&agents.every(a=>tick>=a.arrival&&finished(a)))break;
  const positions=[];
  if(queue.length&&!stations.length){
   for(const waiting of queue.slice(1))waiting.queueWait+=dt;
   serviceTicks++;
   if(serviceTicks*dt>=serviceSeconds){
    const served=queue.shift();
    served.served=true;
    served.purchase=served.carriedItem;
    served.carriedItem=null;
    serviceTicks=0;
   }
  }
  if(stations.length){
   for(const waiting of queue)waiting.queueWait+=dt;
   for(const station of stations){
    if(station.customer?.served)station.customer=null;
    if(station.customer||!queue.length)continue;
    const a=queue[0],toTill=route(checkout,station.point),leave=checkoutRoute(station,a.end);
    if(!toTill.length||!leave.length)continue;
    queue.shift();
    station.customer=a;
    a.station=stations.indexOf(station);
    a.tillIndex=a.index+toTill.length-1;
    a.path.push(...toTill.slice(1),...leave.slice(1));
    a.queued=false;a.checkoutIndex=-1;
   }
  }
  for(const a of agents){
   if(tick<a.arrival)continue;
   let activeStop=a.stops[a.nextStop];
   if(stations.length&&a.index===a.checkoutIndex&&!a.served&&activeStop?.index!==a.index){
    if(!a.queued){a.queued=true;queue.push(a);}
    const index=queue.indexOf(a),place=queueSlots[index]??overflowSlots[index-queueSlots.length]??queueSlots.at(-1)??a.path[a.index];
    positions.push({...place,profile:a.profile,entry:a.entry,id:a.arrival,heading:0,queued:true,activity:'checkout-queue',carriedItem:a.carriedItem});
    continue;
   }
   if(!a.path.length||finished(a))continue;
   let current=a.path[a.index],next=a.path[a.index+1]??current;
   let vx=next.x-current.x,vz=next.z-current.z,len=Math.hypot(vx,vz);
   let gazeX=vx,gazeZ=vz;
   const inView=(dx,dz)=>{
    const distance=Math.hypot(dx,dz);
    return distance<=sightRange&&dx*gazeX+dz*gazeZ>=distance*Math.hypot(gazeX,gazeZ)*viewCosine;
   };
   let origin={x:current.x+vx*a.travel/(len||1),z:current.z+vz*a.travel/(len||1)};
   if(a.discover&&!a.replanned&&a.travel===0&&a.nextStop===0&&!a.queued&&
    ['Browsing','Promotion'].includes(a.profile)&&tick>a.arrival&&a.index!==activeStop?.index){
    const candidate=discoveries.find(run=>{
     const dx=run.x-origin.x,dz=run.z-origin.z;
     return run.id!==a.targetId&&dx*vx+dz*vz>0&&inView(dx,dz)&&nav.canSee(origin,run,{eyeHeight,displayHeight:run.height??1.4});
    });
    if(candidate){
     const stop=candidate.faceZones?sellingFaceTarget(candidate,candidate.zone):candidate;
     const trip=itinerary(current,a.end,stop,a);
     if(trip.path.length>1&&(tick-a.arrival)*dt+trip.shoppingSeconds<=shoppingBudget){
      Object.assign(a,trip,{index:0,replanned:true});
      activeStop=a.stops[a.nextStop];
      [current,next]=a.path;
      vx=next.x-current.x;vz=next.z-current.z;len=Math.hypot(vx,vz);origin=current;gazeX=vx;gazeZ=vz;
     }
    }
   }
   if(activeStop?.index===a.index&&activeStop.lookAt){
    gazeX=activeStop.lookAt.x-origin.x;gazeZ=activeStop.lookAt.z-origin.z;
   }
   const previous=frames.at(-1)??[];
   const congested=previous.some(p=>{
    if(p.id===a.arrival)return false;
    const dx=p.x-origin.x,dz=p.z-origin.z,dist=Math.hypot(dx,dz);
    return dist<personalSpace&&dx*vx+dz*vz>1e-6;
   });
   for(const run of runs){
    const dx=run.x-origin.x,dz=run.z-origin.z;
    if(!inView(dx,dz)||a.seen.has(run.id))continue;
    if(nav.canSee(origin,run,{eyeHeight}))a.seen.add(run.id);
   }
   for(const product of displays){
    if(a.productsSeen.has(product.id))continue;
    const dx=product.x-origin.x,dz=product.z-origin.z;
    if(!inView(dx,dz)||((product.faceX||product.faceZ)&&dx*product.faceX+dz*product.faceZ>=0))continue;
    if(nav.canSee(origin,product,{eyeHeight,displayHeight:product.height}))a.productsSeen.add(product.id);
   }
   let activity=a.fittingRoom&&a.doorOpen>0?'fitting-door':'walking';
   if(activeStop?.kind==='fitting-entry'&&a.index===activeStop.index){
    const room=roomState.get(activeStop.targetId);
    if(room.owner!==a){
     if(!room.queue.includes(a))room.queue.push(a);
     if(!room.owner&&room.queue[0]===a){
      room.owner=room.queue.shift();a.fittingRoom=activeStop.targetId;
     }else{
      const index=room.queue.indexOf(a)+(room.owner?1:0);
      a.fittingWait+=dt;
      // Keep overflow in FIFO order until a physical lane position is available.
      const place=room.slots[index];
      if(!place)continue;
      positions.push({...place,profile:a.profile,entry:a.entry,id:a.arrival,heading:-Math.PI/2,
       queued:true,activity:'fitting-queue',carriedItem:a.carriedItem,otherItem:a.otherItem,fittingRoom:activeStop.targetId,doorOpen:0});
      continue;
     }
    }
   }
   if(a.index===a.tillIndex&&!a.served){
    activity='checkout';
    a.serviceElapsed=(a.serviceElapsed??0)+dt;
    if(a.serviceElapsed>=serviceSeconds)a.served=true;
   }
   else if(activeStop&&a.index===activeStop.index){
    activity=activeStop.kind;
    activeStop.elapsed+=dt;
    if(activity==='fitting-entry'||activity==='fitting-exit')a.doorOpen=Math.min(1,activeStop.elapsed);
    if(activity==='fitting-room')a.doorOpen=0;
    if(activity==='fitting-clear'){
     roomState.get(activeStop.targetId).owner=null;
     a.fittingRoom=null;a.doorOpen=0;
    }
    if(activeStop.shopping&&activeStop.duration>0)a.dwell+=dt;
    if(activeStop.elapsed>=activeStop.duration){
     if(activeStop.shopping&&activeStop.duration>0){
      if(activeStop.zone)a.dwelledZones.add(activeStop.zone);
      if(activeStop.fixtureId)a.visitedFixtures.add(activeStop.fixtureId);
     }
     if(!['fitting-entry','fitting-exit','fitting-clear'].includes(activity)){
      a.events.push({kind:activity,targetId:activeStop.targetId,zone:activeStop.zone??null,seconds:activeStop.duration?activeStop.elapsed:0,item:activity==='clothing-return'?a.returnItem:null});
     }
     if(a.nextStop===0&&(a.checkoutIndex>=0||a.serviceStopCount>0)){
      a.carriedItem=a.item;
      a.otherItem=a.returnItem===a.item?null:a.returnItem;
     }
     if(activeStop.kind==='clothing-return'){
      if(a.otherItem)a.otherItem=null;
      else a.carriedItem=null;
     }
     a.nextStop++;
    }
   }
   else if(a.index===a.checkoutIndex&&!a.served){
    if(!a.queued){a.queued=true;queue.push(a);}
   }
   else{
    const speedFactor=congested?.4:1;
    if(congested)a.delay+=dt*(1-speedFactor);
    let remaining=speed*dt*speedFactor;
    while(remaining>1e-9&&a.index<a.path.length-1){
     const p=a.path[a.index],q=a.path[a.index+1],length=Math.hypot(q.x-p.x,q.z-p.z);
     const moved=Math.min(remaining,length-a.travel);
     a.travel+=moved;a.distance+=moved;remaining-=moved;
     if(a.travel<length-1e-9)break;
     a.index++;a.travel=0;
     if(a.index===activeStop?.index||a.index===a.checkoutIndex||a.index===a.tillIndex)break;
    }
   }
   if(a.served&&a.carriedItem){
    a.purchase=a.carriedItem;
    a.carriedItem=null;
   }
   const p=a.path[a.index],q=a.path[a.index+1]??p,dist=Math.hypot(q.x-p.x,q.z-p.z),t=dist?a.travel/dist:0;
   const queueIndex=a.queued&&!a.served?queue.indexOf(a):-1;
   const place=queueIndex<0?null:queueSlots[queueIndex]??overflowSlots[queueIndex-queueSlots.length]??overflowSlots.at(-1)??queueSlots.at(-1);
   const x=place?.x??p.x+(q.x-p.x)*t,z=place?.z??p.z+(q.z-p.z)*t;
   positions.push({x,z,profile:a.profile,entry:a.entry,id:a.arrival,heading:Math.atan2(gazeZ,gazeX),queued:a.queued&&!a.served,activity:a.queued&&!a.served?'checkout-queue':activity,carriedItem:a.carriedItem,otherItem:a.otherItem,fittingRoom:a.fittingRoom,doorOpen:a.doorOpen});
  }
  const separated=separateCustomers(positions,frames.at(-1)??[],nav.canShift,personalSpace);
  for(const position of separated){
   const {x,z,entry,id}=position;
   const zone=zoneAt(x,z);
   if(zone)agentById.get(id).enteredZones.add(zone);
   position.zone=zone;
   const cell=[Math.floor(x/.5),Math.floor(z/.5)],key=cell.join(',');
   for(const cells of [heat,heatByEntry[entry]])cells.set(key,(cells.get(key)??0)+dt);
  }
  // An over-capacity queue stays logical until a marked position frees up.
  maxQueue=Math.max(maxQueue,queue.length);
  if(queue.length>queueSlots.length)overflowSeconds+=dt;
  frames.push(separated);
 }
 function reach(targets){
  const namesById=new Map(targets.map(p=>[p.id,p.product]));
  const counts=new Map(targets.map(p=>[p.product,0]));
  for(const agent of agents){
   const names=new Set([...agent.productsSeen].filter(id=>namesById.has(id)).map(id=>namesById.get(id)));
   for(const name of names)counts.set(name,counts.get(name)+1);
  }
  return [...counts].map(([name,customers])=>({name,customers}));
 }
 const productIds=new Set(products.map(p=>p.id));
 const heatCells=cells=>[...cells].map(([key,seconds])=>{
  const [x,z]=key.split(',').map(Number);
  return {x:(x+.5)*.5,z:(z+.5)*.5,seconds};
 });
 return {dt,frames,productReach:reach(products),familyReach:reach(families),maxQueue,overflowSeconds,queueCapacity:queueSlots.length,heat:heatCells(heat),heatByEntry:heatByEntry.map(heatCells),
  agents:agents.map(a=>({id:a.arrival,profile:a.profile,entry:a.entry,exit:a.exit,routed:a.path.length>0,zone:a.zone??null,visitedFixture:a.dwell>0?a.fixtureId??null:null,events:a.events,enteredZones:[...a.enteredZones],dwelledZones:[...a.dwelledZones],visitedFixtures:[...a.visitedFixtures],purchase:a.purchase,fittingWait:a.fittingWait,dwell:a.dwell,distance:a.distance,delay:a.delay,exposures:a.seen.size,productExposures:[...a.productsSeen].filter(id=>productIds.has(id)).length,changedDestination:a.replanned,checkoutServed:a.served,checkoutStation:a.station??null,queueWait:a.queueWait,completed:a.path.length>0&&finished(a)}))};
}
