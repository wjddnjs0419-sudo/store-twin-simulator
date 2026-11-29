import { validRuns } from './layout.js';

export const profilePrefix='store-profile-v1:';
/** @returns {import('./domain-types.js').StoreProfile} */
export function decodeStoreProfile(text){
 const v=JSON.parse(text);
 const a=v?.architecture;
 const metres=n=>Number.isFinite(n)&&Math.abs(n)<=500;
 const point=v=>v&&metres(v.x)&&metres(v.z);
 const rect=v=>point(v)&&Number.isFinite(v.width)&&v.width>0&&v.width<=100&&
  Number.isFinite(v.depth)&&v.depth>0&&v.depth<=100&&Number.isFinite(v.height)&&v.height>=0&&v.height<=20&&(v.color===undefined||typeof v.color==='string'&&/^#[0-9a-f]{6}$/i.test(v.color));
 let valid=v?.schema==='store-profile'&&v.version===1&&typeof v.id==='string'&&/^[a-z0-9][a-z0-9-]{1,39}$/.test(v.id)&&v.id!=='l65'&&
  typeof v.name==='string'&&v.name.trim().length>0&&v.name.length<=80&&validRuns(v.baseline)&&a&&
  Array.isArray(a.boundary)&&a.boundary.length>=4&&a.boundary.length<=100&&a.boundary.every(p=>Array.isArray(p)&&p.length===2&&p.every(metres))&&
  Array.isArray(a.entrances)&&a.entrances.length===2&&a.entrances.every(e=>point(e)&&(e.span===undefined||
   Array.isArray(e.span)&&e.span.length===2&&e.span.every(point)))&&
  (a.entryOneShare===undefined||Number.isFinite(a.entryOneShare)&&a.entryOneShare>=0&&a.entryOneShare<=1)&&
  Array.isArray(a.obstacles)&&a.obstacles.length<=500&&a.obstacles.every(rect)&&
  (a.externalAreas===undefined||Array.isArray(a.externalAreas)&&a.externalAreas.length<=500&&a.externalAreas.every(rect))&&
  (!a.checkout||point(a.checkout))&&(!a.queueAnchor||point(a.queueAnchor))&&(!a.queueTurn||point(a.queueTurn))&&
  (!a.checkoutExit||point(a.checkoutExit))&&(a.cashTills===undefined||Array.isArray(a.cashTills)&&a.cashTills.length<=10&&a.cashTills.every(point));
 if(valid){
  const xs=a.boundary.map(p=>p[0]),zs=a.boundary.map(p=>p[1]);
  const width=Math.max(...xs)-Math.min(...xs),depth=Math.max(...zs)-Math.min(...zs);
  valid=width>=1&&depth>=1&&width<=125&&depth<=125&&a.boundary.every(([x,z],i)=>{
   const [nx,nz]=a.boundary[(i+1)%a.boundary.length];
   return (x===nx)!==(z===nz);
  });
 }
 if(!valid)throw Error('Invalid store profile. Use the store-profile v1 template and metre coordinates.');
 return v;
}
