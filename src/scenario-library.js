import { validRuns } from './layout.js';

export function scenarioLibrary(storage,storeId='l65'){
 const key=storeId+'-scenarios-v1';
 const listeners=new Set();
 function list(){
  const entries=JSON.parse(storage.getItem(key)??'[]');
  if(!Array.isArray(entries))throw Error('Saved scenario library is invalid.');
  return entries.filter(entry=>entry&&typeof entry.name==='string'&&validRuns(entry.runs));
 }
 function validateName(name,entries){
  const trimmed=name.trim();
  if(!trimmed||trimmed.length>64)throw Error('Enter a name of 1–64 characters.');
  if(entries.some(entry=>entry.name===trimmed))throw Error('That name is already saved. Choose a new name.');
  return trimmed;
 }
 function write(entries,change){
  storage.setItem(key,JSON.stringify(entries));
  for(const listener of listeners)listener(change);
 }
 return {
  list,
  save(name,runs){
   const entries=list();
   name=validateName(name,entries);
   if(!validRuns(runs))throw Error('Select a valid proposal.');
   write([...entries,{name,runs}]);
  },
  rename(previous,name){
   const entries=list();
   const item=entries.find(entry=>entry.name===previous);
   if(!item)throw Error('Choose a saved layout to rename.');
   name=validateName(name,entries);
   write(entries.map(entry=>entry===item?{...item,name}:entry),{previous,name});
  },
  duplicate(previous,name){
   const entries=list();
   const item=entries.find(entry=>entry.name===previous);
   if(!item)throw Error('Choose a saved layout to duplicate.');
   name=validateName(name,entries);
   write([...entries,{...item,name}]);
  },
  subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);}
 };
}

export function encodeScenario(name,runs,storeId='l65'){
 const text=JSON.stringify({schema:'l65-layout',version:1,storeId,name:name.trim()||'Store proposal',runs},null,2);
 decodeScenario(text,storeId);
 return text;
}

/** @returns {import('./domain-types.js').ScenarioSnapshot} */
export function decodeScenario(text,storeId='l65'){
 let value;
 try{value=JSON.parse(text);}catch{throw Error('The layout file is not valid JSON.');}
 if(value?.schema!=='l65-layout'||value.version!==1||(value.storeId??'l65')!==storeId||typeof value.name!=='string'||
    !value.name.trim()||value.name.length>64||!validRuns(value.runs)){
  throw Error('Unsupported or invalid L65 layout file.');
 }
 return {name:value.name,runs:value.runs};
}
