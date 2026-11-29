import { customerAsset, modelFor } from './local-models.js';
import {contactShadow} from './store-interior.js';
import * as T from 'three';

const sphere=new T.SphereGeometry(1,16,12);
const capsule=new T.CapsuleGeometry(.5,1,6,12);
const poleTube=new T.CylinderGeometry(1,1,1,10);
const materials=new Map();
function material(color){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.8}));
 return materials.get(color);
}
// Layered cross-sections give clothing a waist, shoulders and a hem.
function tailoredShape(profile, depth){
 const geometry=new T.LatheGeometry(profile.map(([radius,y])=>new T.Vector2(radius,y)),24);
 geometry.scale(1,1,depth);
 return geometry;
}
const pullover=tailoredShape([[0,-.025],[.17,-.025],[.173,.014],[.15,.17],[.196,.32],[.189,.365],[.08,.418],[0,.418]],.70);
const thighShape=tailoredShape([[0,-.44],[.059,-.424],[.066,-.36],[.087,-.15],[.087,-.048],[.069,.004],[0,.009]],1.08);
const calfShape=tailoredShape([[0,-.404],[.051,-.40],[.051,-.354],[.069,-.17],[.068,-.09],[.059,.005],[0,.015]],1.05);
const smooth=t=>t*t*(3-2*t);
const tau=2*Math.PI;
const browsingActivities=new Set(['fixture','tg','brick','torso','action-mannequin','dump-bin','product']);
export function createCustomer(index=0,{staff=false,hiking=false}={}){
 const custom=staff||hiking?null:modelFor(customerAsset);
 if(custom)return createImportedCustomer(custom,index);
 const group=new T.Group();
 const skin=hiking?'#d7dadd':['#bd865d','#e4b794','#80533d','#d49670'][index%4];
 const shirt=staff?'#1767b0':hiking?'#657943':['#42667e','#9b694c','#496b54','#75698b','#ac8054','#5a6678'][index%6];
 const jacket=!staff&&!hiking&&index%3===1;
 const pants=hiking?'#566050':index%3===0?'#465b70':'#343d48';
 function mesh(parent,geo,x,y,z,w,h,d,color){
  const node=new T.Mesh(geo,material(color));
  node.position.set(x,y,z);node.scale.set(w,h,d);node.layers.set(1);parent.add(node);
  return node;
 }
 const body=new T.Group(),chest=new T.Group(),head=new T.Group();
 group.add(body);body.add(chest);chest.position.y=.905;chest.scale.y=1.10;
 const shadow=contactShadow(.58,.64);shadow.layers.set(1);group.add(shadow);
 mesh(chest,pullover,0,0,0,1,1,1,shirt);
 if(jacket){
  mesh(chest,sphere,0,.342,-.074,.122,.071,.094,shirt);
  mesh(chest,poleTube,0,.19,.115,.003,.375,.003,'#5b5853');
 }
 if(!staff&&!hiking&&index%4===2){
  mesh(chest,sphere,-.035,.19,-.142,.136,.162,.079,'#625449');
  for(const side of [-1,1]){
   const strap=mesh(chest,sphere,side*.10,.25,.088,.018,.132,.012,'#695b50');
   strap.rotation.z=side*.13;
  }
 }
 mesh(body,sphere,0,.90,0,.161,.095,.109,pants);
 mesh(chest,sphere,0,.425,0,.057,.073,.059,skin);
 head.position.set(0,.539,.005);chest.add(head);
 mesh(head,sphere,0,.025,.006,.093,.127,.091,skin);
 const hair=['#403129','#25231f','#47392d','#332520'][index%4];
 mesh(head,sphere,0,.091,-.011,.096,.074,.095,hair);
 mesh(head,sphere,0,.043,-.062,.084,.079,.046,hair);
 if(index%3===1)mesh(head,sphere,0,.07,-.102,.058,.059,.052,hair);
 if(index%4===3){
  mesh(head,sphere,0,.012,-.072,.088,.148,.052,hair);
  mesh(head,sphere,-.077,.003,-.018,.023,.114,.048,hair);
 }
 mesh(head,sphere,0,.021,.094,.018,.024,.018,skin);
 for(const side of [-1,1]){
  mesh(head,sphere,side*.089,.021,0,.014,.024,.016,skin);
  mesh(head,sphere,side*.035,.044,.089,.009,.004,.004,hair);
 }
 if(hiking){
  mesh(chest,sphere,0,.22,-.15,.16,.23,.10,'#3c505c');
  mesh(head,sphere,0,.121,-.005,.106,.056,.101,'#596b4b');
  mesh(head,sphere,0,.106,.087,.094,.012,.082,'#596b4b');
 }
 const limbs=[];
 function joint(parent,x,y,z){
  const node=new T.Group();node.position.set(x,y,z);parent.add(node);return node;
 }
 for(const side of [-1,1]){
  const hip=joint(body,side*.083,.87,0),knee=joint(hip,0,-.412,0),ankle=joint(knee,0,-.397,0);
  mesh(hip,thighShape,0,0,0,.95,1,1,pants);
  mesh(knee,calfShape,0,0,0,.96,1,1,pants);
  mesh(ankle,sphere,0,-.023,.047,.064,.045,.125,hiking?'#514339':'#595b5a');
  mesh(ankle,sphere,0,-.051,.056,.066,.022,.128,'#e0ddd3');
  const shoulder=joint(chest,side*.173,.344,0),elbow=joint(shoulder,0,-.258,0);
  mesh(shoulder,capsule,0,-.12,0,.112,.143,.12,shirt);
  mesh(elbow,capsule,0,-.097,0,.083,.118,.086,hiking||jacket?shirt:skin);
  const hand=joint(elbow,0,-.234,0);
  mesh(hand,sphere,0,-.015,0,.039,.061,.035,skin);
  if(hiking){
   mesh(hand,poleTube,0,-.405,0,.009,.91,.009,'#41464b');
   mesh(hand,poleTube,0,-.005,0,.017,.13,.017,'#292d2e');
  }
  limbs.push({side,hip,knee,ankle,shoulder,elbow,hand});
 }
 group.scale.setScalar(.98+(index%5)*.023);
 const itemAnchor=limbs[1].hand;
 return {group,itemAnchor,pose(x,z,heading,seconds,walking,{distance=seconds*1.25,activity='',carrying=false}={}){
  const weight=Number(walking);
  const scale=group.scale.y,cycle=distance/(1.32*scale)+index*.37;
  const wave=Math.sin(tau*cycle), idle=seconds*(.96+index%3*.10)+index*1.7;
  const waiting=activity.endsWith('queue'),browse=browsingActivities.has(activity);
  const handling=activity==='checkout'||activity==='clothing-return'||activity==='fitting-entry'||activity==='fitting-exit';
  const rest=1-weight;
  const gesture=(browse||handling)?(.5-.5*Math.cos(idle*1.17))*rest:0;
  group.position.set(x,0,z);group.rotation.y=Math.PI/2-heading;
  body.position.y=-weight*(.007+.053*Math.cos(tau*cycle)**2);
  body.position.x=.012*wave*weight+.009*Math.sin(idle*.7)*rest;
  chest.rotation.set(.035*weight+gesture*.095,.088*wave*weight,-.017*wave*weight);
  head.rotation.set(.055*gesture+.014*Math.sin(idle),rest*Math.sin(idle*.72)*(browse?.36:waiting?.18:.085)-chest.rotation.y*.7,0);
  for(const {side,hip,knee,ankle,shoulder,elbow} of limbs){
   const t=(cycle+(side===1?.5:0))%1;
   // The planted foot travels backwards at ground speed for half a stride.
   const swing=t>=.5,u=swing?(t-.5)*2:t*2;
   const reach=(swing?smooth(u)-.5:.5-u)*.66*weight;
   const lift=swing?.112*Math.sin(Math.PI*u)**2*weight:0;
   const vertical=.87+body.position.y-.073-lift;
   const extension=Math.min(.8089,Math.hypot(vertical,reach));
   const upper=.412,lower=.397;
   hip.rotation.x=-Math.atan2(reach,vertical)-Math.acos(T.MathUtils.clamp((upper**2+extension**2-lower**2)/(2*upper*extension),-1,1));
   knee.rotation.x=Math.PI-Math.acos(T.MathUtils.clamp((upper**2+lower**2-extension**2)/(2*upper*lower),-1,1));
   ankle.rotation.x=-hip.rotation.x-knee.rotation.x+(swing?.20*Math.sin(tau*u)*weight:0);
   const interact=side===1?gesture:0,hold=side===1&&carrying;
   shoulder.rotation.set(hold?-.16:reach*.98-interact*.46,0,side*(.115+interact*.07));
   elbow.rotation.x=hold?-.98:-.17-interact*.80-(.14+.13*Math.sin(tau*t))*weight
    -(waiting?.16*(1+Math.sin(idle*.8)):0);
  }
 }};
}

function createImportedCustomer(custom,index){
 const group=new T.Group();
 const shadow=contactShadow(.58,.64);shadow.layers.set(1);group.add(shadow);
 group.add(custom.node);custom.node.scale.setScalar(custom.scale);
 custom.node.traverse(node=>{if(node.isMesh)node.layers.set(1);});
 const mixer=new T.AnimationMixer(custom.node);
 const walkingClip=custom.animations.find(clip=>/walk|locomotion/i.test(clip.name));
 const idleClip=custom.animations.find(clip=>/idle|stand/i.test(clip.name));
 const browseClip=custom.animations.find(clip=>/browse|inspect|reach/i.test(clip.name));
 const waitClip=custom.animations.find(clip=>/wait|queue/i.test(clip.name));
 let active=null;
 return {group,pose(x,z,heading,seconds,walking,{activity='',distance=seconds*1.25}={}){
  group.position.set(x,0,z);group.rotation.y=Math.PI/2-heading;
  const moving=Number(walking)>.12;
  const next=moving?walkingClip:browsingActivities.has(activity)?browseClip??idleClip:activity.endsWith('queue')?waitClip??idleClip:idleClip;
  if(next!==active){
   mixer.stopAllAction();active=next;
   if(active)mixer.clipAction(active).play();
  }
  if(active&&active.duration>0)mixer.setTime(((moving?distance/1.32*active.duration:seconds)+index*.09)%active.duration);
 }};
}
