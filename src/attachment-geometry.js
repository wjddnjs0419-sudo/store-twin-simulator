import { foldedPegMount } from './fixtures.js';

export function drawAttachment(item,x,y,z,d,beam,{box,rod,black,wood,gauge,rodScale,basketDivider=false,basketSupportDrop=.088,widthMm}){
 const line=(a,b,r=.005)=>rod([x+a[0],y+a[1],z+a[2]],[x+b[0],y+b[1],z+b[2]],r*rodScale,black);
 const path=(p,r)=>p.slice(1).forEach((v,i)=>line(p[i],v,r));
 const kind=item.kind;
 if(kind==='bar'||kind==='arch')return;
 if(kind==='separator'){
   const h=.19;
   path([[0,0,0],[0,0,d],[0,h,d],[0,h,0],[0,0,0]],.004);
   for(let i=1;i<14;i++){const at=d*i/14;line([0,0,at],[0,h,at],.003);}
   return;
 }
 if(kind==='adaptor'){
   const bottom=-beam.size[1]/2-.014,top=beam.size[1]/2;
   box(x,y+(bottom+top)/2,z+.002,.075,top-bottom,gauge,black);
   box(x,y+top+gauge/2,z-beam.size[2]/2,.075,gauge,beam.size[2]+gauge,black);
   for(const side of [-1,1])box(x+side*.034,y+top-.005,z-beam.size[2]/2,.008,.023,beam.size[2],black);
   return;
 }
 if(kind==='ball'){
   const tg=item.sheet==='TG',width=tg?.17:.20;
   if(tg)for(const {size,position} of foldedPegMount(beam.size[2],beam.size[1],gauge)){
    box(x+position[0],y+position[1],z+position[2],...size,black);
   }
   for(const side of [-1,1]){
    const x0=side*width/2;
    path([[x0,tg?.018:.11,0],[x0,-.035,.035],[x0,-.035,d-.015],[x0,.01,d]],.006);
   }
   line([-width/2,.01,d],[width/2,.01,d]);
   return;
 }
 if(kind==='shelf'){
   const w=item.sheet==='TG'?1.2:1;
   box(x,y,z+d/2,w,.015,d,item.sheet==='TG'?wood:black);
   for(const sign of [-1,1])box(x+sign*(w/2-.024),y-.022,z+d/2,.008,.04,d);
   return;
 }
 if(item.code==='5428602'||item.code==='5428604'){
   const isUPeg=item.code==='5428602';
   const width=isUPeg?(widthMm??300)/1000:.17;
   const mounts=isUPeg?[-width/2,width/2]:[-.052];
   const top=beam.size[1]/2, depth=beam.size[2];
   for(const dx of mounts){
     const clipWidth=isUPeg?.021:.049;
     box(x+dx,y,z+gauge/2,clipWidth,beam.size[1],gauge,black);
     box(x+dx,y+top+gauge/2,z-depth/2,clipWidth,gauge,depth+2*gauge,black);
     box(x+dx,y+top-.006,z-depth-gauge/2,clipWidth,.012,gauge,black);
   }
   if(isUPeg){
     path([[-width/2,0,0],[-width/2,0,d],[width/2,0,d],[width/2,0,0]]);
   }else{
     for(const dx of [-width*.26,width*.26]){
       box(x+dx,y,z+d/2,.051,.005,d,black);
       box(x+dx,y+.006,z+d-.003,.051,.012,.006,black);
     }
     box(x,y,z+.014,width,.009,.028,black);
   }
   return;
 }
 if(['5281882','5281902','5104409','5281871','5281918','5428603','5422953'].includes(item.code)){
   for(const {size,position} of foldedPegMount(beam.size[2],beam.size[1],gauge)){
     box(x+position[0],y+position[1],z+position[2],...size,black);
   }
 }else{
 box(x,y,z,.055,.057,gauge,black);box(x,y+.026,z-.014,.055,gauge,.03,black);
 box(x,y+.014,z-.03,.055,.026,.005,black);
 }
 if(kind==='flat'){
   box(x,y,z+d/2,.009,.022,d,black);
   box(x,y+.013,z+d,.01,.035,.01,black);
   if(item.code==='5139976')box(x,y+.018,z+d,.073,.008,.008,black);
 }
 if(kind==='tube'){path([[0,0,0],[0,0,d],[0,.025,d]],.011);}
 if(kind==='blister'){
   // Two wire legs joined by a narrow, upturned nose.
   const halfGap=.009, radius=.003;
   path([[-halfGap,0,0],[-halfGap,0,d-.018],[-halfGap,.012,d-radius],
     [0,.014,d-radius],[halfGap,.012,d-radius],[halfGap,0,d-.018],[halfGap,0,0]],radius);
 }
 if(kind==='wire'){
   // The load wire ends behind the label arm so products can clear the holder.
   path([[0,-.017,0],[0,0,.021],[0,0,d-.071],[0,.006,d-.051],[0,.017,d-.036]],.004);
   path([[0,.002,0],[0,.048,.055],[0,.048,d-.016],[0,.041,d-.009],
     [0,.012,d-.009],[0,.004,d-.014],[0,.004,d-.023],[0,.012,d-.029],
     [0,.026,d-.029]],.003);
   line([-.025,.038,d-.008],[.025,.038,d-.008],.003);
 }
 if(item.code==='5422953'){
   const halfWidth=.083, rise=.023, rear=d*.18, toe=d-.007;
   // The catalogue rack has a raised perimeter and a separate inset wire cradle.
   path([[0,-.011,0],[0,-.011,rear],[-halfWidth,-.011,rear],
     [-halfWidth,rise,rear],[-halfWidth,rise,toe],[halfWidth,rise,toe],
     [halfWidth,rise,rear],[halfWidth,-.011,rear],[0,-.011,rear]],.0035);
   const inset=halfWidth*.57;
   path([[-inset,rise,rear],[-inset,0,rear],[-inset,0,d*.82],
     [-inset*.42,0,d*.82],[-inset*.42,0,toe],[inset*.42,0,toe],
     [inset*.42,0,d*.82],[inset,0,d*.82],[inset,0,rear],[inset,rise,rear]],.003);
 }
 if(kind==='u'){
   const halfWidth=.15;
   for(const side of [-1,1])box(x+side*halfWidth,y,z,.039,.046,.03,black);
   if(item.code==='5433314'){
     for(const side of [-1,1])box(x+side*halfWidth,y,z+d/2,.012,.027,d,black);
     box(x,y,z+d,2*halfWidth+.012,.027,.012,black);
   }else{
     path([[-halfWidth,0,0],[-halfWidth,0,d],[halfWidth,0,d],[halfWidth,0,0]]);
   }
 }
 if(kind==='basket'){
   const wirePath=(points,radius)=>path(points.map(([x,y,z])=>[x,y-basketSupportDrop,z]),radius);
   const wire=(a,b,radius)=>wirePath([a,b],radius);
   const w=item.code==='5428535'?.25:.5,h=.18,lowerFront=d*.82;
   if(item.code==='5422948'&&basketDivider){
    wirePath([[0,0,0],[0,h,0],[0,h,d],[0,0,lowerFront],[0,0,0]],.004);
    for(let i=1;i<12;i++)wire([0,0,lowerFront*i/12],[0,h,d*i/12],.003);
   }
   for(let i=0;i<=16;i++){
     const xx=w*(i/16-.5);
     wirePath([[xx,h,0],[xx,0,0],[xx,0,lowerFront],[xx,h,d]],.003);
   }
   for(let i=0;i<=9;i++){
     const zz=lowerFront*i/9;
     wirePath([[-w/2,h,d*i/9],[-w/2,0,zz],[w/2,0,zz],[w/2,h,d*i/9]],.003);
   }
   for(let i=0;i<=4;i++){
     const fraction=i/4, yy=fraction*h, front=lowerFront+fraction*(d-lowerFront);
     wirePath([[-w/2,yy,0],[w/2,yy,0],[w/2,yy,front],[-w/2,yy,front],[-w/2,yy,0]],.004);
   }
 }
 if(kind==='torso'){
   const h=.43, nose=d-.028;
   // The reinforced peg rises from a short mounting foot with a diagonal brace.
   path([[0,0,0],[0,0,nose],[0,h,nose]],.006);
   line([0,.012,nose*.32],[0,h*.84,nose],.004);
   const loop=Array.from({length:13},(_,i)=>{
     const angle=i*Math.PI/6;
     return [0,h+.022+.022*Math.cos(angle),nose+.024*Math.sin(angle)];
   });
   path(loop,.004);
 }
}
