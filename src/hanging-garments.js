import * as T from 'three';
import { visuals } from './visual-merch.js';

const profiles={
 'Hanging top':[[-.18,.44],[-.34,.38],[-.50,.04],[-.36,-.05],[-.29,.08],[-.29,-.50],[.29,-.50],[.29,.08],[.36,-.05],[.50,.04],[.34,.38],[.18,.44],[.12,.50],[-.12,.50]],
 'Hanging trousers':[[-.44,.5],[.44,.5],[.44,-.5],[.06,-.5],[0,.03],[-.06,-.5],[-.44,-.5]],
 'Hanging tapered trousers':[[-.45,.5],[.45,.5],[.31,-.5],[.08,-.5],[0,.04],[-.08,-.5],[-.31,-.5]]
};
const garments=new Map();
const seamMaterial=new T.MeshStandardMaterial({color:'#e5eced',roughness:.95});
const zipper=new T.BoxGeometry(.003,.27,.0015);
for(const [name,outline] of Object.entries(profiles)){
 const {size:[width,height],color}=visuals[name];
 const shape=new T.Shape();
 outline.forEach(([x,y],i)=>shape[i?'lineTo':'moveTo'](x*width,y*height));
 shape.closePath();
 const geometry=new T.ExtrudeGeometry(shape,{depth:.006,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:2});
 geometry.translate(0,0,-.003);
 garments.set(name,{geometry,material:new T.MeshStandardMaterial({color,roughness:1})});
}

const steel=new T.MeshStandardMaterial({color:'#adb1b3',metalness:.58,roughness:.28});
const black=new T.MeshStandardMaterial({color:'#262727',roughness:.66});
const block=new T.BoxGeometry();
const templates=new Map();
export function hangingGarment(name,transverse=false,color){
 const model=garments.get(name);
 if(!model)return null;
 const key=name+transverse+(color??'');
 if(templates.has(key))return templates.get(key).clone();
 const group=new T.Group(),[width,height]=visuals[name].size;
 const top=height/2,neck=top-.059;
 function wire(points,radius,material){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'centripetal');
  const node=new T.Mesh(new T.TubeGeometry(curve,32,radius,6,false),material);
  group.add(node);return node;
 }
 const hook=wire([[0,neck,0],[0,top-.022,0],[-.013,top-.003,0],[-.009,top+.018,0],[.008,top+.020,0],[.016,top+.009,0]],.002,steel);
 if(transverse)hook.rotation.y=Math.PI/2;
 const body=new T.Mesh(model.geometry,color?new T.MeshStandardMaterial({color,roughness:1}):model.material);
 body.scale.y=1-.076/height;body.position.y=-.038;group.add(body);
 if(name==='Hanging top'){
  const tip=width*.32;
  wire([[0,neck,0],[-tip*.66,neck-.026,0],[-tip,neck-.052,0],[-tip*.98,neck-.065,0],[0,neck-.068,0],[tip*.98,neck-.065,0],[tip,neck-.052,0],[tip*.66,neck-.026,0],[0,neck,0]],.004,black);
  const trim=new T.Mesh(zipper,seamMaterial);trim.position.set(0,.02,.006);body.add(trim);
 }else{
  function piece(x,y,w,h,d,material){
   const part=new T.Mesh(block,material);part.scale.set(w,h,d);part.position.set(x,y,0);group.add(part);
  }
  piece(0,neck,width*.82,.005,.005,steel);piece(0,neck,width*.58,.016,.014,black);
  for(const side of [-1,1])piece(side*width*.38,neck-.014,.021,.048,.022,black);
 }
 templates.set(key,group);return group.clone();
}
