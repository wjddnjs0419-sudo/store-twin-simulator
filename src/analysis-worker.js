import { compareLayouts } from './analysis.js';

self.onmessage=({data})=>{
 try{
  const {architecture,reference,proposal,config,repeats}=data;
  const result=compareLayouts(architecture,reference,proposal,config,repeats,
   (complete,total)=>self.postMessage({kind:'progress',complete,total}));
  self.postMessage({kind:'result',result});
 }catch(error){
  self.postMessage({kind:'error',message:error instanceof Error?error.message:'Comparison failed.'});
 }
};
