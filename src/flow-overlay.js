import * as T from 'three';

const routeColors=['#d94932','#e5a51a','#306bce','#8b51bf'];
export const routeColor=entry=>routeColors[entry%routeColors.length];

export function createRouteOverlay(frames,entry,maxStep){
 const vertices=[],colors=[];
 let previous=new Map();
 for(const frame of frames){
  const current=new Map();
  for(const point of frame){
   if(entry!==null&&point.entry!==entry)continue;
   current.set(point.id,point);
   const from=previous.get(point.id);
   if(!from)continue;
   const dx=point.x-from.x,dz=point.z-from.z,length=Math.hypot(dx,dz);
   if(length<.001||length>maxStep)continue;
   const x=-dz/length*.055,z=dx/length*.055;
   // A narrow ribbon keeps the modeled route legible in perspective.
   const a=[from.x+x,.064,from.z+z], b=[from.x-x,.064,from.z-z];
   const c=[point.x+x,.064,point.z+z], d=[point.x-x,.064,point.z-z];
   vertices.push(...a,...b,...c,...c,...b,...d);
   const color=new T.Color(routeColor(point.entry));
   for(let i=0;i<6;i++)colors.push(color.r,color.g,color.b);
  }
  previous=current;
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 return new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
}

export function createHeatOverlay(frames,dt,entry,grid,footfall=false){
 const {minX,minZ,cols,rows,step,walkable}=grid;
 const occupancy=new Float32Array(rows*cols);
 const visitors=new Map();
 for(const frame of frames)for(const point of frame){
  if(entry!==null&&point.entry!==entry)continue;
  const x=Math.floor((point.x-minX)/step),z=Math.floor((point.z-minZ)/step);
  if(x<0||x>=cols||z<0||z>=rows)continue;
  const cell=z*cols+x;
  if(footfall){
   if(!visitors.has(point.id))visitors.set(point.id,new Set());
   const visited=visitors.get(point.id);
   if(visited.has(cell))continue;
   visited.add(cell);
  }
  occupancy[cell]+=footfall?1:dt;
 }
 const density=new Float32Array(rows*cols);
 let peak=0;
 for(let z=0;z<rows;z++)for(let x=0;x<cols;x++){
  const index=z*cols+x;
  if(!walkable[index])continue;
  let sum=0;
  for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
   const nx=x+dx,nz=z+dz;
   if(nx>=0&&nx<cols&&nz>=0&&nz<rows)sum+=occupancy[nz*cols+nx]*Math.exp(-(dx*dx+dz*dz)/2);
  }
  density[index]=sum;peak=Math.max(peak,sum);
 }
 const pixels=new Uint8Array(rows*cols*4),color=new T.Color();
 for(let i=0;i<density.length;i++){
  if(!density[i])continue;
  const level=Math.log1p(density[i])/Math.log1p(peak);
  color.setHSL(.62*(1-level),.95,.5,T.SRGBColorSpace).convertLinearToSRGB();
  pixels.set([255*color.r,255*color.g,255*color.b,210*Math.sqrt(level)],4*i);
 }
 const map=new T.DataTexture(pixels,cols,rows);
 map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
 const mesh=new T.Mesh(new T.PlaneGeometry(cols*step,rows*step),
  new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
 // Texture row zero corresponds to the minimum world z.
 mesh.geometry.rotateX(Math.PI/2);mesh.material.side=T.DoubleSide;
 mesh.position.set(minX+cols*step/2,.057,minZ+rows*step/2);
 mesh.renderOrder=1;
 return mesh;
}
