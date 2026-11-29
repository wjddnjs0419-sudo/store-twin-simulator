import { customerAsset, disposeModel, loadDisplayModel, loadProductModel, removeModel } from './local-models.js';

function openDatabase(){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('store-twin-3d-models',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('models',{keyPath:['storeId','target','name']});
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(Error('Local model storage is blocked by another tab.'));
 });
}
function transaction(db,mode,operation){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('models',mode);
  const request=operation(tx.objectStore('models'));
  tx.oncomplete=()=>resolve(request.result);
  tx.onerror=()=>reject(tx.error);
  tx.onabort=()=>reject(tx.error??Error('Local model storage operation was interrupted.'));
 });
}

export function localModelLibrary(storeId){
 const database=Promise.resolve().then(openDatabase).catch(()=>null);
 const load=(target,name,file)=>target==='product'?loadProductModel(name,file):loadDisplayModel(name,file);
 const ready=(async()=>{
  const db=await database;
  if(!db)return {restored:0,failed:0};
  try{
   const entries=await transaction(db,'readonly',table=>table.getAll(IDBKeyRange.bound([storeId],[storeId,[]])));
   let restored=0,failed=0;
   for(const entry of entries){
    try{disposeModel(await load(entry.target,entry.name,entry.file));restored++;}
    catch{failed++;}
   }
   return {restored,failed};
  }catch{return {restored:0,failed:1};}
 })();
 return {
  ready,
  async save(target,name,file,refresh){
   await ready;
   const old=await load(target,name,file);
   refresh();disposeModel(old);
   const db=await database;
   if(!db)return false;
   try{await transaction(db,'readwrite',table=>table.put({storeId,target,name,file}));return true;}
   catch{return false;}
  },
  async remove(target,name,refresh){
   await ready;
   const db=await database;
   if(db)await transaction(db,'readwrite',table=>table.delete([storeId,target,name]));
   const old=removeModel(target,name);refresh();disposeModel(old);
  }
 };
}

export { customerAsset };
