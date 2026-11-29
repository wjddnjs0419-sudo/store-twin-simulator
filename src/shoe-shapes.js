import * as T from 'three';

const profiles=new Map(),parts=new Map();
const length=.24,depth=.075;

export async function loadShoeProfiles(){
 try{
  const response=await fetch('./reference/running-shoes/profiles.json');
  if(!response.ok)return false;
  for(const [key,profile] of Object.entries(await response.json()))profiles.set(key,profile);
  return profiles.size>0;
 }catch{return false;}
}

export function shoeShape(code,draw){
 if(parts.has(code))return parts.get(code);
 const profile=profiles.get(code);
 if(!profile)return null;
 const height=Math.min(.12,length/profile.aspect);
 const shape=new T.Shape(profile.outline.map(([u,v])=>new T.Vector2((u-.5)*length,v*height)));
 const uv=(vertices,i)=>new T.Vector2(vertices[3*i]/length+.5,vertices[3*i+1]/height);
 const geometry=new T.ExtrudeGeometry(shape,{
  depth,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:1,
  UVGenerator:{
   generateTopUV:(_geometry,vertices,a,b,c)=>[a,b,c].map(i=>uv(vertices,i)),
   generateSideWallUV:(_geometry,_vertices)=>[new T.Vector2(0,0),new T.Vector2(1,0),new T.Vector2(1,1),new T.Vector2(0,1)]
  }
 }).translate(0,0,-depth/2);
 const face=new T.MeshStandardMaterial({color:'#d5d3cc',roughness:.85});
 const edge=new T.MeshStandardMaterial({color:'#7c8289',roughness:.9});
 new T.TextureLoader().load('./reference/running-shoes/'+code+'-profile.jpg',texture=>{
  texture.colorSpace=T.SRGBColorSpace;face.color.set(0xffffff);face.map=texture;face.needsUpdate=true;draw?.();
 },undefined,()=>{});
 const part={geometry,material:[face,edge]};
 parts.set(code,part);return part;
}
