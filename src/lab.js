import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { hangingBarPanels, seatedBarBottom } from './fixtures.js';
import { drawAttachment } from './attachment-geometry.js';
import items from './lab-catalog.json';
import './style.css';

const $ = id => document.getElementById(id);
const structures = ['High L-Grid','High T-Grid','Low Grid','TG 2.0'];
const low = () => $('structure').value === 'Low Grid';
const tg = () => $('structure').value === 'TG 2.0';
const count = () => low() ? 24 : 44;
const options = (id, list) => list.forEach(value => $(id).add(new Option(value,value)));
options('structure',structures);
options('view',['Perspective','Front','Rear','Side','Top']);
function field(group,id,label,type,value,min,max,step=1) {
  const wrapper = document.createElement('label');
  wrapper.textContent = label;
  const input = document.createElement('input');
  Object.assign(input,{id,type,min,max,step,value,required:type==='number'});
  wrapper.append(input); $(group).append(wrapper);
}
field('settings','bays','Bays','number',1,1,3);
field('settings','slot','Mounting slot','number',20,1,44);
field('settings','offset','Attachment position (%)','range',50,0,100);
for (const [id,label] of [['cover','Korean cover panel'],['explode','Exploded view'],['overlay','Dimension overlay']]) field('settings',id,label,'checkbox',1);
$('overlay').checked=true;
field('settings','basket-divider','50 cm basket divider','checkbox',1);
for (const [id,label,value,min,max] of [
  ['pitch','Slot pitch',45,20,65],['first','First slot height',130,80,250],['wire','Wire diameter',4,2,10],
  ['post','Upright width',34,22,55],['foot','Support reach',440,200,750],['thick','Panel thickness',8,2,24],
  ['opening','Opening width',14,6,20],['openingH','Opening height',14,6,18],['projection','Fixture projection',360,60,750],
  ['rod','Accessory rod diameter',10,3,22],['plate','Bracket gauge',5,2,10],['section','Bar depth',30,15,60],['barH','Bar height',35,15,55]
]) field('params',id,label,'number',value,min,max);
field('params','paint','Panel finish','color','#414954');
const number = id => $(id).valueAsNumber;
const mm = id => number(id)/1000;
const catalogItem = () => items.find(item=>item.code===$('item').value);
const nominal = {5104409:480,5139976:480,5281882:360,5281902:360,5312888:480,5139979:500,5433314:330,5104408:120};
const storeNames = { flat: '볼펙', tube: '티팩', wire: '와이어팩', u: '유팩', blister: '블리스터' };
function chooseItems(){
  const previous = catalogItem();
  $('item').replaceChildren(new Option('Frame and loading bar',''));
  // Low-gondola exclusivity for 5104406 excludes its use on High frames.
  const candidates = tg()?items.filter(i=>i.sheet==='TG'):items.filter(i=>i.sheet==='LINEAR' && (low() || i.kind==='basket' || i.grids?.includes($('structure').value)));
  if(!tg()) candidates.push(items.find(i=>i.kind==='arch'));
  for(const i of candidates){
    if(i.grids && !i.grids.includes($('structure').value))continue;
    const storeName = storeNames[i.kind];
    $('item').add(new Option(storeName ? `${storeName} · ${i.name}` : i.name,i.code));
  }
  const counterpart = candidates.find(i=>i.kind===previous?.kind && (!i.grids || i.grids.includes($('structure').value)));
  if(counterpart) $('item').value=counterpart.code;
  $('slot').max=count(); $('slot').value=Math.min(count(),number('slot')||20);
  $('bays').disabled=tg(); if(tg()) $('bays').value=1;
  $('cover').disabled=tg(); if(tg()) $('cover').checked=false;
}
const scene=new T.Scene();scene.background=new T.Color('#ecf0f2');
const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
$('viewport').append(renderer.domElement);
const camera=new T.PerspectiveCamera(32,1,.01,80);
const orbit=new OrbitControls(camera,renderer.domElement);orbit.enablePan=true;
scene.add(new T.HemisphereLight(0xffffff,0xb9c2cd,2.1));
const key=new T.DirectionalLight(0xfffcf7,3);key.position.set(-3,5,4);key.castShadow=true;
Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4});key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.002;scene.add(key);
const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshStandardMaterial({color:0xe5e9ec}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const group=new T.Group();scene.add(group);
function metal(color,metalness=.55){return new T.MeshStandardMaterial({color,metalness,roughness:.42});}
const steel=metal('#48515a'),meshSteel=metal('#69747b'),black=metal('#262b30'),panel=metal('#414954',.2),wood=metal('#b98a55',.05);
const cube=new T.BoxGeometry(), cylinder=new T.CylinderGeometry(1,1,1,12);
const batches=new Map();
function part(geo,mat,pos,scale,quat=new T.Quaternion()){
  const key=geo.uuid+mat.uuid;
  if(!batches.has(key))batches.set(key,{geo,mat,matrices:[]});
  batches.get(key).matrices.push(new T.Matrix4().compose(new T.Vector3(...pos),quat,new T.Vector3(...scale)));
}
function box(x,y,z,w,h,d,m=steel){part(cube,m,[x,y,z],[w,h,d]);}
function rod(a,b,r=.004,m=meshSteel){
  const delta=new T.Vector3(...b).sub(new T.Vector3(...a));
  const mid=a.map((v,i)=>(v+b[i])/2);
  const len=delta.length();if(!len)return;
  part(cylinder,m,mid,[r,len,r],new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));
}
let bounds, lastPhoto='';
function render(reframe=false){
 const invalid=document.querySelector('#settings input[type="number"]:invalid, #params input[type="number"]:invalid');
 $('parameter-status').textContent=invalid?'Enter a value from '+invalid.min+' to '+invalid.max+' for '+invalid.labels[0].firstChild.textContent.trim()+'. The last valid model is still shown.':'';
 if(invalid)return;
 for(const child of [...group.children]){group.remove(child);child.dispose();}
 batches.clear();
 const n=number('bays'),w=tg()?1.2:1,W=w*n,p=mm('post'),pitch=mm('pitch'),base=mm('first'),N=count(),H=base+(N-1)*pitch+.09;
 const exp=$('explode').checked?.22:0, cover=$('cover').checked,slotY=base+(number('slot')-1)*pitch;
 const f=mm('foot'),r=mm('wire')/2,ow=mm('opening'),oh=mm('openingH'),th=mm('thick');
 panel.color.set($('paint').value);
 for(let j=0;j<=n;j++){
   const x=j*w-W/2;
   // Slotted channels have a rear web and a perforated front face.
   box(x,H/2,-.018,p,H,.016);
   for(const sign of [-1,1])box(x+sign*(p+ow)/4,H/2,.002,(p-ow)/2,H,.032);
   let lower=0;
   for(let s=0;s<=N;s++){const upper=s===N?H:base+s*pitch-oh/2;box(x,(lower+upper)/2,.016,ow,upper-lower,.005);lower=upper+oh;}
   const double=$('structure').value!=='High L-Grid';
   box(x,.039,double?0:f/2,p+.012,.045,double?2*f:f);
   for(const zz of double?[-f+.03,f-.03]:[.01,f-.03])box(x,.012,zz,.042,.024,.046,black);
 }
 for(let b=0;b<n;b++){
   const x=(b+.5)*w-W/2,z=-.03-exp;
   for(const y of [.09,H-.025])box(x,y,z,w-p,.038,.033);
   for(let i=1;i<9;i++)rod([x-w/2+i*w/9,.09,z],[x-w/2+i*w/9,H-.025,z],r);
   for(let s=0;s<N;s++)rod([x-w/2+p/2,base+s*pitch,z+r],[x+w/2-p/2,base+s*pitch,z+r],r);
   if(tg()){
     // Perforated steel backbone behind the TG display face.
     for(let k=0;k<20;k++)box(x-w/2+(k+.5)*w/20,H/2,z-.016,w/20-.009,H-.08,.006,steel);
     for(let k=0;k<N;k++)box(x,base+k*pitch,z-.016,w,pitch-.009,.006,steel);
   }
   if(low()||tg())box(x,.065,0,w-p,.036,2*f,low()?black:steel);
   if(cover){
     // Edge notches keep the mounting openings free.
     const cz=.0185-th/2+exp;
     box(x,H/2,cz,w-p,H-.04,th,panel);
     for(const side of [-1,1])for(let s=0;s<N-1;s++)box(x+side*((w-p)/2+(p-ow)/4),base+(s+.5)*pitch,cz,(p-ow)/2,pitch-oh,th,panel);
   }
 }
 if(tg()||low()){
   for(const sign of [-1,1]){
    const x=sign*(W/2+exp);
    for(const zz of [-f,f])box(x,H/2,zz,p,H,p);
    box(x,H-.02,0,p,.04,2*f);
    if(low()){
      // Diagonal end mesh visible in the first-meter catalogue photograph.
      const h=H-.13, width=2*f;
      for(let intercept=-width;intercept<h;intercept+=.055){
        const a=Math.max(0,-intercept),b=Math.min(width,h-intercept);
        if(b<=a)continue;
        for(const direction of [-1,1])rod([x,.09+intercept+a,direction*(a-f)],[x,.09+intercept+b,direction*(b-f)],r*.60);
      }
    }
   }
 }
 const barD=mm('section'),barH=mm('barH');
 const barZ=.0185+exp*2;
 const barBottom=seatedBarBottom(slotY,oh,barH);
 const hookWidth=Math.min(.006,ow*.48);
 const barPanels=hangingBarPanels(w,barD,barH,hookWidth);
 const beam=barPanels[0];
 const stage=$('bar-stage').value;
 const tilt=stage==='tilt'||stage==='insert';
 const hookPivot=new T.Vector3(0,barH*.92,-barD/2);
 const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),tilt?-.55:0);
 const lift=stage==='seated'?0:oh*.65;
 const approach=stage==='tilt'?.045:0;
 for(const {size,position} of barPanels){
   const posed=new T.Vector3(...position).sub(hookPivot).applyQuaternion(rotation).add(hookPivot);
   part(cube,black,[w/2-W/2+posed.x,barBottom+lift+posed.y,barZ+approach+posed.z],size,rotation);
 }
 const item=catalogItem(),d=mm('projection');
 if(item?.kind==='basket'&&number('slot')>2){
  for(const {size,position} of barPanels){
   box(w/2-W/2+position[0],barBottom-2*pitch+position[1],barZ+position[2],...size,black);
  }
 }
 if(item?.kind==='arch'){
   const mid=w/2-W/2, yy=H+.18+exp;
   box(mid,yy,0,1,.035,.035,black);
   for(const sign of [-1,1])box(mid+sign*.49,yy-.027,0,.018,.045,.026,steel);
 }
 if(item&&stage==='seated'){const span={basket:item.code==='5428535'?.25:.5,u:.3,shoe:.17,shelf:w}[item.kind]??.08;
 drawAttachment(item,(w/2-W/2)+(number('offset')/100-.5)*(w-span),barBottom+beam.position[1],barZ+beam.position[2]+beam.size[2]/2+exp,d,beam,{box,rod,black,wood,gauge:mm('plate'),rodScale:mm('rod')/.01,basketDivider:$('basket-divider').checked,basketSupportDrop:2*pitch});}
 for(const {geo,mat,matrices} of batches.values()){
  const m=new T.InstancedMesh(geo,mat,matrices.length);matrices.forEach((matrix,i)=>m.setMatrixAt(i,matrix));m.castShadow=m.receiveShadow=true;group.add(m);
 }
 bounds=new T.Box3().setFromObject(group);
 showReferences(item);
 $('evidence').textContent=tg()?'TG-specific components. End frames and backbone follow catalogue drawings; connection dimensions are estimated.':low()?'1250 Low Gondola. Catalogue dimensions apply where stated; attachment fit requires review.':'High Grid · 44 slots. Frame and bar are review proxies based on L65 pp. 6–15; exact foot and joint details are unverified.';
 $('dimensions').hidden=!$('overlay').checked;
 $('dimensions').textContent=`${Math.round(W*1000)} mm model span · ≈ ${Math.round(H*1000)} mm frame height · Slot ${number('slot')}/${N} at ≈ ${Math.round(slotY*1000)} mm`;
 if(item&&!$('projection').disabled){
  const length=fixtureLength(item);
  const basis=length===undefined?'unverified':number('projection')!==length?'custom':item.grids?'L65 standard':'catalogue nominal';
  $('dimensions').textContent+=` · ${number('projection')} mm projection (${basis})`;
 }
 $('evidence').textContent += ' Hanging Bar (Loading Bar): tilt the upper end hooks into the slots, push up, then lower to seat. Hook profile and intermediate installation poses are approximate.';
 if(stage!=='seated')$('evidence').textContent+=' Accessories are hidden during bar installation.';
 if(item?.grids) $('evidence').textContent += ' L65 operating standard: '+item.projectionMm+' mm projection.';
 if(item?.code==='5281882'||item?.code==='5281902') $('evidence').textContent += ' Shared folded rear mount based on LINEAR rows 10–11. Plate dimensions and locking action are unverified.';
 if(item?.code==='5428602'||item?.code==='5428604') $('evidence').textContent += ' Mount arrangement follows the TG drawing. Clip dimensions and exact engagement are estimated.';
 if(item?.code==='5281871') $('evidence').textContent += ' Short wire peg image; catalogue says 36M. SKU length requires verification.';
 if(item?.kind==='basket')$('evidence').textContent+=' Basket installation requires a second Hanging Bar two slots below on the same face.';
 if(item?.previewOnly) $('evidence').textContent='Catalogue-shape preview. Dimensions and compatible mounting positions are unverified.';
 if(item?.kind==='arch') $('evidence').textContent='ARCH row 4 identifies a 1 m overhead cross member. Displayed separately above the frame; grid interface unverified.';
 if(reframe)frame();
}
function showReferences(item){
 const references=tg()?[
  ['5428595','TG backbone','TG row 4'],
  ['5428593','TG base','TG row 2'],
  ['5428594','TG side boards','TG row 3']
 ]:low()?[
  ['5104396','Low Grid first metre','TOTAL row 106'],
  ['5220421','Low Grid following metre','TOTAL row 107']
 ]:[
  ['5428556','High Grid mounting detail','LINEAR row 56']
 ];
 if(item&&!references.some(([code])=>code===item.code)){
  references.unshift([item.code,'Selected fixture',item.sheet+' row '+item.row]);
 }
 if(item?.code==='5422948')references.splice(1,0,['5433341','Basket divider','LINEAR row 21']);
 const selector=$('reference-image');
 const signature=references.map(([code])=>code).join(',');
 if(selector.dataset.signature!==signature){
  selector.replaceChildren(...references.map(([code,label,source])=>{
   const option=new Option(label+' · '+code,code);
   option.dataset.source=source;
   return option;
  }));
  selector.dataset.signature=signature;
 }
 const code=selector.value;
 if(lastPhoto!==code){$('photo').src=code==='5428535'?'./reference/catalogue/2-49.png':'./reference/'+code+'.png';lastPhoto=code;}
 $('source').textContent=code+' · '+selector.selectedOptions[0].dataset.source;
}
$('reference-image').onchange=()=>showReferences(catalogItem());
function frame(){
 if(!bounds)return;
 const c=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
 const directions={Front:[0,0,1],Rear:[0,0,-1],Side:[1,0,0],Top:[0,1,.0001],Perspective:[1,.52,1.75]};
 const distance=size.length()*.64/Math.tan(camera.fov*Math.PI/360)/Math.min(1,camera.aspect);
 orbit.target.copy(c);camera.position.copy(c).add(new T.Vector3(...directions[$('view').value]).normalize().multiplyScalar(distance));orbit.update();
}
const fixtureLength=item=>item?.projectionMm??nominal[item?.code];
function selectFixture(){
 const i=catalogItem();const length=fixtureLength(i);
 $('basket-divider').disabled=i?.code!=='5422948';
 $('basket-divider').parentElement.hidden=$('basket-divider').disabled;$('projection').value=length??(i?.kind==='basket'?.35*1000:360);
 $('projection').disabled=!i||['bar','arch','adaptor'].includes(i.kind);$('offset').disabled=!i||['shelf','bar','arch'].includes(i.kind);
 const label=$('projection').parentElement.firstChild;label.textContent=i?.grids?'Projection (L65 '+length+' mm)':length?'Projection (nominal '+length+')':'Fixture projection';
 render(true);
}
$('structure').onchange=()=>{chooseItems();selectFixture();};
$('item').onchange=selectFixture;$('view').onchange=frame;
for(const id of ['settings','params'])$(id).oninput=e=>render(['bays','explode','pitch','first'].includes(e.target.id));
new ResizeObserver(()=>{const v=$('viewport');renderer.setSize(v.clientWidth,v.clientHeight);camera.aspect=v.clientWidth/v.clientHeight;camera.updateProjectionMatrix();frame();}).observe($('viewport'));
$('structure').value='Low Grid';chooseItems();$('item').value='5281871';selectFixture();
renderer.setAnimationLoop(()=>renderer.render(scene,camera));

const catalogueSource = document.createElement('details');
catalogueSource.className = 'card';
catalogueSource.innerHTML = '<summary>Workbook source catalogue</summary>';
document.querySelector('.workspace aside').append(catalogueSource);
catalogueSource.addEventListener('toggle', async () => {
  if (!catalogueSource.open || catalogueSource.dataset.loaded) return;
  catalogueSource.dataset.loaded = 'true';
  const { openCatalogue } = await import('./catalogue-panel.js');
  await openCatalogue(catalogueSource);
});
