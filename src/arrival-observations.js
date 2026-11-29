export function arrivalCalibration({minutes,entry1,entry2,assumedEntry1Share=.5}){
 if(!Number.isFinite(minutes)||minutes<=0)throw Error('Enter a positive observation duration.');
 const both=entry1!==null&&entry2!==null;
 const counts=[entry1,entry2].filter(count=>count!==null);
 if(!counts.length||!counts.every(count=>Number.isSafeInteger(count)&&count>=0))throw Error('Enter at least one non-negative whole entry count.');
 const measured=counts.reduce((a,b)=>a+b,0);
 if(!measured)throw Error('A positive observed count is needed to estimate the arrival interval.');
 let total=measured,share=entry1/measured;
 if(!both){
  if(!(assumedEntry1Share>0&&assumedEntry1Share<1))throw Error('A one-door observation needs an assumed Entry 1 share between 0 and 1.');
  share=assumedEntry1Share;
  total=entry1===null?measured/(1-share):measured/share;
 }
 return {arrival:minutes*60/total,entryOneShare:share,observedEntries:measured,totalEntries:total,both};
}
