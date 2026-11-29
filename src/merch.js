import catalogue from './lab-catalog.json' with { type:'json' };
import { visuals } from './visual-merch.js';
const attachmentsByCode=new Map(catalogue.map(part=>[part.code,part]));
export const barCodes={'Low Grid':'5104406','TG 2.0':'5428596'};
export function compatible(item,type){
 if(item.previewOnly)return false;
 if(type==='TG 2.0'&&['5104409','5312889'].includes(item.code))return true;
 if(item.kind==='basket')return type!=='TG 2.0';
 return item.grids?.includes(type) ?? (type==='TG 2.0'&&item.sheet==='TG'&&item.kind!=='bar');
}
export function isBasket(code){
 return attachmentsByCode.get(code)?.kind==='basket';
}
function supportAt(mount,support){
 return support.bay===mount.bay&&support.face===mount.face&&support.slot===mount.slot-2&&support.mount!=='upright';
}
export function attachToBar(run,bar,item){
 let bars=run.merchandising.map(candidate=>candidate===bar?{...candidate,items:[...candidate.items,item]}:candidate);
 if(!isBasket(item.code))return bars;
 if(bar.slot<=2)throw Error('A basket needs two slots below its Hanging Bar.');
 if(bars.some(candidate=>supportAt(bar,candidate)))return bars;
 if(bars.some(candidate=>candidate.bay===bar.bay&&candidate.face===bar.face&&candidate.slot===bar.slot-2)){
  throw Error('The support slot is occupied. Free it before mounting the basket.');
 }
 return [...bars,{bay:bar.bay,face:bar.face,slot:bar.slot-2,items:[]}];
}
export function supportsMountedBasket(run,support){
 return run.merchandising.some(bar=>supportAt(bar,support)&&bar.items.some(item=>isBasket(item.code)));
}

/** @param {import('./domain-types.js').Run} run */
export function validMerch(run){
 const slots=run.type==='Low Grid'?24:44;
 const keys=new Set(run.merchandising.map(b=>b&&[b.bay,b.face,b.slot].join('/')));
 if(keys.size!==run.merchandising.length)return false;
 return run.merchandising.every(b=>b&&Number.isInteger(b.bay)&&b.bay>=1&&b.bay<=run.bays&&Number.isInteger(b.face)&&b.face>=1&&b.face<=run.faces&&Number.isInteger(b.slot)&&b.slot>=1&&b.slot<=slots&&Array.isArray(b.items)&&
  (b.mount===undefined||b.mount==='upright'&&supportsUprightShelf(run)&&b.items.length===1&&b.items[0]?.code==='5104408'&&b.items[0].offset===.5)&&b.items.every(i=>i&&typeof i.code==='string'&&(/^\d+$/.test(i.code)||i.code==='UNVERIFIED-TG-FLAT-PEG')&&(i.widthMm===undefined||i.code==='5428602'&&i.widthMm===500)&&Number.isFinite(i.offset)&&i.offset>=0&&i.offset<=1&&typeof i.product==='string'&&(i.visual===undefined||Object.hasOwn(visuals,i.visual))));
}
export function quantities(runs){
 const result=new Map();
 const add=(code,count=1)=>{if(count>0)result.set(code,(result.get(code)??0)+count);};
 for(const run of runs){
  if(run.fixedFixture){
   add('UNVERIFIED-FIXTURE-'+run.fixedFixture.name);
  }else if(run.variant==='brick'){
   add('UNVERIFIED-BRICK-ASSEMBLY');
  }else if(run.variant==='fitting-baskets'){
   add('UNVERIFIED-FITTING-BASKET-FRAME');
  }else if(run.type==='TG 2.0'){
   for(const code of ['5428593','5428594','5428595'])add(code,run.bays);
  }else if(run.type==='Low Grid'&&(run.moduleLM??1)===1){
   add('5104396');add('5220421',run.bays-1);
  }else{
   const code=run.type==='Low Grid'?'UNVERIFIED-LOW-HALF-FRAME':run.type==='High L-Grid'?'UNVERIFIED-HIGH-L-FRAME':'UNVERIFIED-HIGH-T-FRAME';
   add(code,run.bays);
  }
  for(const bar of run.merchandising){
   if(bar.mount==='upright')add('5104407',2);
   else add(barCodes[run.type]??'UNVERIFIED-HIGH-BAR');
   for(const item of bar.items)add(item.code);
  }
 }
 return [...result].sort(([a],[b])=>a.localeCompare(b));
}

export function supportsUprightShelf(run){
 return run.type==='Low Grid'&&(run.moduleLM??1)===1;
}
export function partStatus(code){
 return code.startsWith('UNVERIFIED-')?'Code unverified':code==='5104407'?'Bracket quantity assumed':'Catalogue code';
}


export function attachmentIssue(run,bar,item){
 const definition=attachmentsByCode.get(item.code);
 if(!definition)return 'Item code has no reviewed mounting definition.';
 if(bar.mount==='upright'&&supportsUprightShelf(run)&&item.code==='5104408')return null;
 if(definition.kind==='basket'&&!run.merchandising.some(candidate=>supportAt(bar,candidate))){
  return 'Basket needs a support Hanging Bar two slots below.';
 }
 if(!compatible(definition,run.type))return 'Mounting compatibility is unverified or out of scope for this grid.';
 return null;
}

export function partStatuses(runs){
 const review=new Set();
 for(const run of runs)for(const bar of run.merchandising)for(const item of bar.items){
  if(attachmentIssue(run,bar,item))review.add(item.code);
 }
 return code=>review.has(code)?'Review mount compatibility':partStatus(code);
}
