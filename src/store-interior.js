import * as T from 'three';
import { inside } from './floor-boundary.js';

function surface(width,height,paint){
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 paint(canvas.getContext('2d'),width,height);
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 return texture;
}

function floorFinish(){
 const grain=surface(512,512,(ctx,w,h)=>{
  const pixels=ctx.createImageData(w,h);
  let seed=65;
  for(let i=0;i<pixels.data.length;i+=4){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const noise=(seed/4294967296-.5)*12;
   pixels.data.set([199+noise,192+noise,177+noise,255],i);
  }
  ctx.putImageData(pixels,0,0);
  ctx.fillStyle='rgba(76,65,55,.24)';ctx.fillRect(0,0,w,2);ctx.fillRect(0,0,2,h);
  ctx.fillStyle='rgba(255,252,241,.30)';ctx.fillRect(2,2,w,1);ctx.fillRect(2,2,1,h);
 });
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(.83,.83);
 grain.anisotropy=4;
 return new T.MeshStandardMaterial({map:grain,roughness:.49,metalness:.04});
}

let contactMaterial;
export function contactShadow(width,depth){
 contactMaterial??=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:surface(64,64,(ctx,w,h)=>{
  const fade=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  fade.addColorStop(0,'rgba(52,43,37,.40)');fade.addColorStop(.57,'rgba(52,43,37,.18)');
  fade.addColorStop(1,'rgba(52,43,37,0)');ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
 })});
 const shadow=new T.Mesh(contactPlane,contactMaterial);
 shadow.rotation.x=-Math.PI/2;shadow.scale.set(width,depth,1);shadow.position.y=.004;
 return shadow;
}
const contactPlane=new T.PlaneGeometry(1,1);

// Presentation geometry sits outside the opening or overhead. Dimensions are visual estimates.
export function createStoreInterior(architecture,onTexture){
 const {boundary,entrances}=architecture,[main,mall]=entrances;
 const group=new T.Group(),cube=new T.BoxGeometry(),batches=new Map();
 const wallX=Math.min(...boundary.map(([x])=>x)),farX=Math.max(...boundary.map(([x])=>x));
 const minZ=Math.min(...boundary.map(([,z])=>z)),maxZ=Math.max(...boundary.map(([,z])=>z));
 const [left,right]=main.span.map(p=>p.z).sort((a,b)=>a-b);
 const linear=new T.MeshBasicMaterial({color:'#fff9e9'});
 const cool=new T.MeshBasicMaterial({color:'#f5fbff'});
 const paint=new T.MeshStandardMaterial({color:'#b9b9b2',roughness:.88});
 const charcoal=new T.MeshStandardMaterial({color:'#201f1c',roughness:.98});
 const alloy=new T.MeshStandardMaterial({color:'#646760',roughness:.57,metalness:.30});
 const blue=new T.MeshStandardMaterial({color:'#124198',roughness:.62});
 const ceilingPaint=new T.MeshStandardMaterial({color:'#dad6c8',emissive:'#6e6a60',emissiveIntensity:.44,roughness:1});
 function box(material,x,y,z,w,h,d){
  if(!batches.has(material))batches.set(material,[]);
  batches.get(material).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
 }
 const floorMaterial=floorFinish();
 const apron=new T.Mesh(new T.PlaneGeometry(16,maxZ-minZ+16),floorMaterial);
 apron.rotation.x=-Math.PI/2;apron.position.set(wallX-8,-.008,(minZ+maxZ)/2);
 // Plane UVs span 0..1. Match their metre scale to the interior ShapeGeometry UVs.
 const uv=apron.geometry.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*16+wallX-16,uv.getY(i)*(maxZ-minZ+16)-maxZ-8);
 group.add(apron);
 const lid=new T.Mesh(new T.ShapeGeometry(new T.Shape(boundary.map(([x,z])=>new T.Vector2(x,z)))),ceilingPaint);
 lid.rotation.x=Math.PI/2;lid.position.y=3.58;group.add(lid);
 box(charcoal,wallX-7,3.98,(minZ+maxZ)/2,14,.14,maxZ-minZ+14);
 // Parallel baffles and service beams over the mall concourse.
 for(let z=minZ-6;z<=maxZ+6;z+=.25)box(charcoal,wallX-7,3.91,z,14,.075,.115);
 for(let x=wallX-.65;x>wallX-14;x-=2.4)box(alloy,x,3.68,(minZ+maxZ)/2,.14,.19,maxZ-minZ+14);
 for(let z=main.z-12;z<=main.z+12;z+=2.28){
  for(let x=wallX-1.25;x>wallX-13;x-=2.4){
   box(alloy,x,3.69,z,1.64,.08,.13);box(linear,x,3.64,z,1.52,.025,.076);
  }
 }
 // Clip every interior light run to the traced sales floor.
 for(let z=minZ+.8;z<maxZ;z+=1.8){
  for(let x=wallX+1;x<farX;x+=2){
   if(!inside(x-.90,z,boundary)||!inside(x+.90,z,boundary))continue;
   box(alloy,x,3.46,z,1.89,.07,.074);box(cool,x,3.412,z,1.84,.025,.048);
   if(Math.round((x-wallX-1)/2)%3===1){
    box(alloy,x-.30,3.36,z+.11,.04,.22,.04);
    box(charcoal,x-.27,3.22,z+.11,.16,.14,.115);
    box(cool,x-.234,3.145,z+.11,.068,.012,.068);
   }
  }
 }
 // Boundary walls are on the outside face. Both customer access spans stay open.
 for(let i=0;i<boundary.length;i++){
  const [x,z]=boundary[i],[nx,nz]=boundary[(i+1)%boundary.length];
  if(z===nz){
   box(paint,(x+nx)/2,1.77,z+(nx>x?-.05:.05),Math.abs(nx-x),3.54,.10);
   continue;
  }
  const low=Math.min(z,nz),high=Math.max(z,nz);
  const door=x===wallX?main:x===farX?mall:null;
  const cut=door?.span?.map(p=>p.z).sort((a,b)=>a-b);
  const ranges=cut?[[low,Math.min(cut[0],high)],[Math.max(cut[1],low),high]]:[[low,high]];
  for(const [a,b] of ranges)if(b>a)box(paint,x+(nz>z?.05:-.05),1.77,(a+b)/2,.10,3.54,b-a);
 }
 const panelWidth=Math.min(3.3,(right-left)*.46),panelHeight=3.04;
 function face(map,x,y,z,w,h){
  const material=new T.MeshBasicMaterial({map,transparent:true});
  const face=new T.Mesh(new T.PlaneGeometry(w,h),material);
  face.rotation.y=-Math.PI/2;face.position.set(x,y,z);group.add(face);
  return material;
 }
 function wordmark(text,ink,paper){
  return surface(768,256,(ctx,w,h)=>{
   if(paper){ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);}
   ctx.fillStyle=ink;ctx.font='italic 900 90px Arial, sans-serif';
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,w/2,h/2,w*.87);
  });
 }
 for(const [side,edge] of [[-1,left],[1,right]]){
  const z=edge+side*panelWidth/2;
  box(alloy,wallX-.085,panelHeight/2,z,.16,panelHeight+.06,panelWidth+.1);
  box(side===1?blue:paint,wallX-.182,panelHeight/2,z,.047,panelHeight,panelWidth);
  box(linear,wallX-.213,panelHeight+.025,z,.025,.032,panelWidth);
  if(side===1){
   const sign=surface(512,512,(ctx,w,h)=>{
    const wash=ctx.createLinearGradient(0,0,w,h);
    wash.addColorStop(0,'#405baf');wash.addColorStop(.48,'#162e83');wash.addColorStop(1,'#152665');
    ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#fff';ctx.textAlign='center';
    ctx.font='italic 900 34px Arial, sans-serif';ctx.fillText('DECATHLON',w/2,h*.47);
    ctx.font='600 16px Arial, sans-serif';ctx.fillText('CHEONGNYANGNI',w/2,h*.54);
   });
   face(sign,wallX-.211,panelHeight/2,z,panelWidth,panelHeight);
  }else{
   const ad=face(wordmark('SPORT','#eff9ff','#38789a'),wallX-.21,panelHeight/2,z,panelWidth,panelHeight);
   const photo=import.meta.glob('/public/reference/l65-entrance-lightbox.jpg',{eager:true,query:'?url',import:'default'});
   const url=Object.values(photo)[0];
   if(url)new T.TextureLoader().load(url,texture=>{
    texture.colorSpace=T.SRGBColorSpace;ad.map.dispose();ad.map=texture;onTexture();
   });
   for(const offset of [-1/6,1/6])box(alloy,wallX-.223,panelHeight/2,z+offset*panelWidth,.018,panelHeight,.022);
  }
 }
 box(charcoal,wallX-.10,3.40,main.z,.42,.59,right-left+2*panelWidth+.12);
 face(wordmark('Entrance','#f6f8f4',null),wallX-.312,3.27,main.z,1.22,.32);
 for(const [material,matrices] of batches){
  const mesh=new T.InstancedMesh(cube,material,matrices.length);
  matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));group.add(mesh);
 }
 for(const [x,z,intensity,color] of [[wallX-2,main.z,12,'#ffe7c5'],[wallX+2,main.z,28,'#f3f8ff'],[(wallX+farX)/2,main.z,50,'#fff3de']]){
  const lamp=new T.SpotLight(color,intensity,16,Math.PI*.43,.90,2);
  lamp.position.set(x,3.26,z);lamp.target.position.set(x+.5,0,z);
  group.add(lamp,lamp.target);
 }
 return {group,floorMaterial,wallX};
}
