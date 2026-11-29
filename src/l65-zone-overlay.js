import { xScale,zScale } from './layout.js';
import { inside } from './floor-boundary.js';

// Bounding rectangles of coloured vector fills on PDF page 2, in PDF points.
const pdfImage=[22.078739,34.635834,427.206665,395.155518];
export const zoneReferences=[
 ['Running',[48.60,175.99,235.61,363.24],'#acebdc'],
 ['Hiking',[230.21,245.75,406.80,367.00],'#83aada'],
 ['Seasonal',[292.23,149.52,416.35,211.54],'#efb1b1'],
 ['Seasonal',[248.00,211.54,416.37,245.76],'#efb1b1'],
 ['Seasonal',[248.00,154.02,292.21,211.54],'#efb1b1'],
 ['Seasonal',[199.17,153.90,247.99,235.65],'#efb1b1']
];
export function zoneCells(floor){
 const project=([x,z])=>[
  (x-pdfImage[0])/(pdfImage[2]-pdfImage[0])*501*xScale,
  (z-pdfImage[1])/(pdfImage[3]-pdfImage[1])*517*zScale
 ];
 return zoneReferences.flatMap(([zone,[a,b,c,d],color])=>{
  const [x0,z0]=project([a,b]),[x1,z1]=project([c,d]);
  const xs=[x0,...floor.map(([x])=>x).filter(x=>x>x0&&x<x1),x1].sort((a,b)=>a-b);
  const zs=[z0,...floor.map(([,z])=>z).filter(z=>z>z0&&z<z1),z1].sort((a,b)=>a-b);
  const cells=[];
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
   const width=xs[i]-xs[i-1],depth=zs[j]-zs[j-1],x=xs[i]-width/2,z=zs[j]-depth/2;
   if(width>0&&depth>0&&inside(x,z,floor))cells.push({zone,color,x,z,width,depth});
  }
  return cells;
 });
}
