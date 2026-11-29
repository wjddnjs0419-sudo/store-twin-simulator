import { Box3, Group, LoadingManager, Vector3 } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { visuals } from './visual-merch.js';

const models=new Map();
export const customerAsset='Customer avatar';

export async function loadDisplayModel(kind,file){
 if(kind!==customerAsset&&!Object.hasOwn(visuals,kind))throw Error('Select a valid display asset.');
 return registerModel(kind,file);
}

async function registerModel(kind,file){
 if(file.size>25_000_000)throw Error('Model exceeds 25 MB.');
 if(!/\.(glb|gltf)$/i.test(file.name))throw Error('Choose a GLB or glTF file.');
 const manager=new LoadingManager();
 manager.setURLModifier(url=>{
  if(!/^(blob:|data:)/i.test(url))throw Error('External resources are disabled. Use a self-contained model.');
  return url;
 });
 const { GLTFLoader }=await import('three/addons/loaders/GLTFLoader.js');
 const source=/\.glb$/i.test(file.name)?await file.arrayBuffer():await file.text();
 // Reject external URIs before starting asynchronous texture loading.
 const metadata=typeof source==='string'?JSON.parse(source):readGlbMetadata(source);
 const resources=[...(metadata.buffers??[]),...(metadata.images??[])];
 if(resources.some(resource=>resource.uri&&!/^data:/i.test(resource.uri)))throw Error('External resources are disabled. Embed buffers and textures.');
 const {scene,animations}=await new GLTFLoader(manager).parseAsync(source,'');
 const box=new Box3().setFromObject(scene);
 const center=box.getCenter(new Vector3()),size=box.getSize(new Vector3()).toArray();
 if(box.isEmpty()||size.some(n=>!Number.isFinite(n))||Math.max(...size)<=0)throw Error('Model contains no renderable geometry.');
 const wrapper=new Group(), holder=new Group();
 wrapper.add(holder);holder.add(scene);holder.position.sub(center);
 if(kind===customerAsset){
  if(size[1]<=0){disposeModel(wrapper);throw Error('The customer model needs nonzero height.');}
  holder.position.y-=box.min.y-center.y;
 }
 const factor=kind===customerAsset?1.72/size[1]:visuals[kind]?fit(visuals[kind].size,size):1;
 const old=models.get(kind);
 models.set(kind,{scene:wrapper,factor,animations,size});
 return old?.scene;
}

function readGlbMetadata(source){
 const view=new DataView(source);
 if(source.byteLength<20||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2)throw Error('Unsupported GLB file.');
 const length=view.getUint32(12,true);
 if(view.getUint32(16,true)!==0x4e4f534a||length>source.byteLength-20)throw Error('Invalid GLB metadata.');
 return JSON.parse(new TextDecoder().decode(new Uint8Array(source,20,length)));
}

const fit=(envelope,size)=>Math.min(...envelope.map((limit,i)=>size[i]>0?limit/size[i]:Infinity));
const productKey=name=>'product:'+name.trim();

export function loadProductModel(name,file){
 name=name.trim();
 if(!name||name.length>160)throw Error('Enter the exact product name or shoe code (up to 160 characters).');
 return registerModel(productKey(name),file);
}
export function productModelFor(name,envelope){
 const model=models.get(productKey(name));
 return model?{node:clone(model.scene),scale:fit(envelope,model.size)}:null;
}

export function modelFor(kind){
 const model=models.get(kind);
 if(!model)return null;
 return {node:clone(model.scene),scale:model.factor,animations:model.animations};
}

export function removeModel(target,name){
 const key=target==='product'?productKey(name):name;
 const scene=models.get(key)?.scene;models.delete(key);
 return scene;
}

export function disposeModel(scene){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 scene?.traverse(object=>{
  if(object.geometry)geometries.add(object.geometry);
  for(const material of [].concat(object.material??[]))materials.add(material);
 });
 for(const material of materials){
  for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
  material.dispose();
 }
 for(const value of [...geometries,...textures])value.dispose();
}
