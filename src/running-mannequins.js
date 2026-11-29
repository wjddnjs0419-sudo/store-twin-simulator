import * as T from 'three';

const sphere=new T.SphereGeometry(1,16,12);
const bone=new T.CylinderGeometry(1,1,1,12);
const mannequin=new T.MeshStandardMaterial({color:'#d7dadd',roughness:.48});
const shorts=new T.MeshStandardMaterial({color:'#303c4c',roughness:.82});
const tops=['#374f72','#ad4e59'].map(color=>new T.MeshStandardMaterial({color,roughness:.82}));
const shoes=new T.MeshStandardMaterial({color:'#eeeae1',roughness:.72});
const up=new T.Vector3(0,1,0);

export function runningMannequin(female=false){
 const group=new T.Group();
 function oval(position,size,material,lean=0){
  const mesh=new T.Mesh(sphere,material);
  mesh.position.set(...position);mesh.scale.set(...size);mesh.rotation.x=lean;
  group.add(mesh);
 }
 function segment(a,b,radius,material){
  const from=new T.Vector3(...a),to=new T.Vector3(...b),axis=to.clone().sub(from);
  const mesh=new T.Mesh(bone,material);
  mesh.position.copy(from).lerp(to,.5);mesh.scale.set(radius,axis.length(),radius);
  mesh.quaternion.setFromUnitVectors(up,axis.normalize());
  group.add(mesh);
 }
 const top=tops[Number(female)],stride=female?-1:1;
 const shoulder=female?.17:.21,hip=female?.106:.10;
 oval([0,1.19,.11],[shoulder,.275,.118],top,.25);
 oval([0,.94,.04],[hip+.065,.13,.115],shorts);
 oval([0,1.46,.17],[.057,.088,.057],mannequin);
 oval([0,1.59,.19],[.093,.13,.099],mannequin);
 for(const side of [-1,1]){
  const forward=side===stride;
  const pelvis=[side*hip,.93,.04];
  const knee=[side*(hip+.022),forward?.53:.53,forward?.32:-.085];
  const ankle=[side*(hip+.035),forward?.064:.19,forward?.36:-.22];
  segment(pelvis,knee,.082,shorts);segment(knee,ankle,.054,mannequin);
  oval(knee,[.066,.066,.066],mannequin);
  oval([ankle[0],ankle[1]-.012,ankle[2]+.046],[.067,.052,.127],shoes,forward?0:.18);
  const start=[side*shoulder,1.35,.115];
  const elbow=[side*(shoulder+.055),1.08,forward?-.125:.27];
  const hand=[side*(shoulder+.036),1.23,forward?.07:.49];
  segment(start,elbow,.053,top);segment(elbow,hand,.039,mannequin);
  oval(hand,[.046,.058,.042],mannequin);
 }
 if(female)group.scale.setScalar(.94);
 return group;
}

const plateMaterial=new T.MeshStandardMaterial({color:'#b5907c',roughness:.74});
const pinMaterial=new T.MeshStandardMaterial({color:'#66747b',metalness:.65,roughness:.38});
const pinGeometry=new T.CylinderGeometry(.010,.010,.047,12);
const shape=new T.Shape();
shape.moveTo(-.25,-.25);shape.lineTo(.25,-.25);shape.lineTo(.25,.25);shape.lineTo(-.25,.25);shape.closePath();
for(const x of [-.15,0,.15])for(const y of [-.15,0,.15]){
 const hole=new T.Path();hole.absarc(x,y,.015,0,Math.PI*2,true);shape.holes.push(hole);
}
const plateGeometry=new T.ExtrudeGeometry(shape,{depth:.024,bevelEnabled:false,curveSegments:10}).rotateX(-Math.PI/2);

export function mannequinMount(x,height,z,pinX=x){
 const group=new T.Group();
 const plate=new T.Mesh(plateGeometry,plateMaterial);
 plate.position.set(x,height-.024,z);group.add(plate);
 const pin=new T.Mesh(pinGeometry,pinMaterial);
 pin.position.set(pinX,height+.005,z);group.add(pin);
 return group;
}

export function placeRunningMannequin(figure,female,x,height,z,facing){
 const scale=figure.scale.x;
 const foot=new T.Vector3((female?-.141:.135)*scale,0,.386*scale);
 foot.applyAxisAngle(up,facing);
 figure.rotation.y=facing;
 figure.position.set(x-foot.x,height,z-foot.z);
}

export function jacketTorso(){
 const group=new T.Group();
 const white=new T.MeshStandardMaterial({color:'#f5f5f1',roughness:.48});
 const jacket=new T.MeshStandardMaterial({color:'#c0d3da',roughness:.82});
 function shape(x,y,z,w,h,d,material,angle=0){
  const part=new T.Mesh(sphere,material);part.position.set(x,y,z);part.scale.set(w,h,d);
  part.rotation.z=angle;group.add(part);
 }
 shape(0,.26,0,.17,.25,.112,jacket);
 shape(0,.47,0,.073,.067,.078,jacket);
 shape(0,.54,0,.047,.066,.047,white);
 shape(0,.636,0,.077,.084,.074,white);
 for(const side of [-1,1]){
  shape(side*.162,.27,0,.050,.18,.067,jacket,side*.13);
  shape(side*.177,.11,.025,.034,.051,.035,white);
 }
 const zip=new T.Mesh(new T.BoxGeometry(.006,.34,.004),white);
 zip.position.set(0,.28,.113);group.add(zip);
 return group;
}

export function cylindricalShoeDisplay(radius,height){
 const group=new T.Group();
 const shell=new T.MeshStandardMaterial({color:'#c5cbd0',roughness:.56,metalness:.34});
 const wood=new T.MeshStandardMaterial({color:'#d3b27c',roughness:.74});
 const shoe=new T.MeshStandardMaterial({color:'#e7deca',roughness:.76});
 const holes=new T.MeshBasicMaterial({color:'#515b63'});
 const body=new T.Mesh(new T.CylinderGeometry(radius,radius,height-.025,40),shell);
 body.position.y=(height-.025)/2;group.add(body);
 const cap=new T.Mesh(new T.CylinderGeometry(radius+.008,radius+.008,.025,40),wood);
 cap.position.y=height-.0125;group.add(cap);
 const pin=new T.CircleGeometry(.008,6),texture=new T.InstancedMesh(pin,holes,40*12);
 const stamp=new T.Object3D();
 for(let row=0;row<12;row++)for(let column=0;column<40;column++){
  const angle=(column+.5*(row%2))*Math.PI/20;
  stamp.position.set((radius+.001)*Math.sin(angle),height*(.11+row*.068),(radius+.001)*Math.cos(angle));
  stamp.rotation.y=angle;stamp.updateMatrix();texture.setMatrixAt(row*40+column,stamp.matrix);
 }
 group.add(texture);
 for(const side of [-1,1]){
  const display=new T.Group();display.position.set(side*radius*.40,height+.025,side*.035);
  display.rotation.y=side*.32;
  const sole=new T.Mesh(sphere,shoe);sole.scale.set(.057,.027,.125);display.add(sole);
  const upper=new T.Mesh(sphere,shoe);upper.position.set(0,.032,-.027);upper.scale.set(.052,.049,.081);display.add(upper);
  group.add(display);
 }
 return group;
}
