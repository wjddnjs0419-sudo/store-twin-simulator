import { hangingGarment } from './hanging-garments.js';
import { shoeShape } from './shoe-shapes.js';
import { productModelFor } from './local-models.js';
import { shoeReferenceAt } from './running-shoe-references.js';
import * as T from 'three';
import { plannedDisplays } from './planned-displays.js';

const ball=new T.SphereGeometry(1,10,8);
const band=new T.TorusGeometry(1,.12,8,24);
const matCore=new T.TorusGeometry(1,.10,7,20).rotateX(-Math.PI/2);
const roll=new T.CylinderGeometry(1,1,1,12);
const block=new T.BoxGeometry();
const cap=new T.SphereGeometry(1,12,8,0,Math.PI*2,0,Math.PI/2);
const materials=new Map();
const picturePlate=new T.PlaneGeometry(1,1);
const photoCache=new Map();
function shoePhoto(ref,draw){
 if(photoCache.has(ref.code))return photoCache.get(ref.code);
 const surface=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
 photoCache.set(ref.code,surface);
 new T.TextureLoader().load(ref.file,texture=>{
  texture.colorSpace=T.SRGBColorSpace;
  surface.map=texture;surface.opacity=1;surface.depthWrite=true;surface.needsUpdate=true;draw?.();
 },undefined,()=>{ /* Local image may be absent in a fresh checkout. */ });
 return surface;
}

const palettes={
 apparel:['#657d89','#313a52','#a89b8a','#75575d'],
 shoes:['#343940','#876963','#556974','#e0d6bf'],
 socks:['#f2eee2','#6a7882','#41434d','#b2937b'],
 fitness:['#61788a','#835d64','#515980','#79a594'],
 packs:['#375b60','#a57446','#576079','#44464d'],
 headwear:['#667487','#783e49','#4d6856','#b79366'],
 accessories:['#292f37','#465c69','#8d645a','#90817b']
};

export function addPlannedProducts(group,run,draw){
 if(!run.familyRanges?.length)return;
 const bins=new Map();
 const light='#cdccc3';
 const bayWidth=run.width/run.bays;
 function add(geometry,color,x,y,z,sx,sy,sz,angle=0){
  const key=geometry.id+':'+color;
  if(!bins.has(key))bins.set(key,{geometry,color,matrices:[]});
  const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle);
  bins.get(key).matrices.push(new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(sx,sy,sz)));
 }
 for(const {name,displayName,category,face,z,projection,bay,x,levels} of plannedDisplays(run)){
   const angle=face===1?0:Math.PI,palette=palettes[category],base=palette[(bay-1)%palette.length];
   if(category==='apparel'){
    for(const y of levels){
     const mount=y+.19;
     add(block,'#555960',x,mount,z-face*.03,.012,.018,projection+.06);
     const top=hangingGarment('Hanging top',false,base);
     top.rotation.y=angle;top.position.set(x,y,z);group.add(top);
    }
   }else{
    for(const y of levels){
     add(block,'#697887',x,y,z,Math.min(.91,bayWidth*.93),.025,projection*1.35);
     for(const side of [-1,1]){
      const px=x+side*bayWidth*.21,color=palette[(bay+(side===1?1:0))%palette.length];
      if(category==='shoes'){
       const reference=shoeReferenceAt(displayName,bay,side);
       const custom=reference?productModelFor(reference.code,[.24,.115,.12]):null;
       const photoShape=reference&&!custom?shoeShape(reference.code,draw):null;
       if(custom){
        const holder=new T.Group();holder.position.set(px,y+.071,z);
        holder.rotation.y=angle;holder.scale.setScalar(custom.scale);
        custom.node.traverse(node=>{node.userData.runId=run.id;});
        holder.add(custom.node);group.add(holder);
       }else if(photoShape){
        const shoe=new T.Mesh(photoShape.geometry,photoShape.material);
        shoe.position.set(px,y+.016,z);shoe.rotation.y=angle;shoe.userData.runId=run.id;group.add(shoe);
       }else{
        add(ball,color,px,y+.075,z,.119,.052,.059,face*Math.PI/8);
        add(ball,color,px-.055,y+.106,z,.06,.053,.055);
        add(block,light,px,y+.029,z,.225,.023,.104);
       }
       if(reference){
        const plate=new T.Mesh(picturePlate,shoePhoto(reference,draw));
        plate.position.set(px,y-.043,z+face*(projection*.69+.007));
        plate.rotation.y=angle;plate.scale.set(.175,.068,1);plate.userData.runId=run.id;group.add(plate);
       }
      }else if(category==='socks'){
       add(block,color,px,y+.093,z,.109,.139,.052);
       add(block,light,px,y+.156,z+face*.028,.11,.035,.01);
      }else if(category==='packs'){
       const scale=name.includes('30 l')?1:.76;
       add(ball,color,px,y+.16*scale,z,.106*scale,.148*scale,.082*scale);
       add(ball,color,px,y+.11*scale,z+face*.059,.081*scale,.076*scale,.043*scale);
       add(band,'#363e45',px,y+.30*scale,z,.032,.027,.027);
       add(block,light,px,y+.14*scale,z+face*.090,.036,.022,.009);
      }else if(category==='headwear'){
       add(cap,color,px,y+.042,z,.091,.086,.091);
       add(ball,color,px,y+.039,z+face*(name.includes('hat')?.04:0),.095,.017,name.includes('hat')?.12:.092);
      }else if(category==='accessories'){
       add(block,light,px,y+.113,z,.095,.179,.021);
       add(ball,color,px,y+.085,z+face*.019,.035,.062,.026);
       add(ball,color,px+.032,y+.074,z+face*.024,.019,.035,.020);
      }else if(name.includes('yoga')){
       add(roll,color,px,y+.133,z,.065,.24,.065);
       add(matCore,'#343a42',px,y+.253,z,.024,.024,.024);
       add(roll,light,px,y+.132,z,.067,.044,.067);
      }else if(name.includes('fitness rings')){
       if(side===-1){
        add(band,color,px,y+.137,z,.095,.105,.045,angle);
        for(const grip of [-1,1])add(block,'#31363d',px+grip*.09,y+.137,z,.026,.068,.037,angle);
       }else if(bay%2===0){
        add(band,color,px,y+.079,z,.064,.044,.080,angle);
        add(block,light,px,y+.075,z+face*.010,.050,.105,.029,angle);
       }else{
        add(ball,color,px,y+.080,z,.068,.068,.068);
        add(band,'#343a42',px,y+.080,z,.068,.068,.014,angle);
       }
      }else{
       add(side===1?band:ball,color,px,y+.126,z,.095,.095,.08);
      }
     }
    }
   }
 }
 for(const {geometry,color,matrices} of bins.values()){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.86}));
  const mesh=new T.InstancedMesh(geometry,materials.get(color),matrices.length);
  matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.userData.runId=run.id;group.add(mesh);
 }
}

