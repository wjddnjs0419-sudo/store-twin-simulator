import { shell,xScale,zScale } from './layout.js';

const point=([x,z])=>[x*xScale,z*zScale];
const location=(name,x,z)=>({name,x:x*xScale,z:z*zScale});
const opening=(name,x,from,to)=>({
 ...location(name,x,(from+to)/2),
 span:[location(name,x,from),location(name,x,to)]
});
function rect(id,name,kind,x,z,w,d,height,color){
 return {
  id,kind,color,height,bottom:0,
  ...location(name,x+w/2,z+d/2),width:w*xScale,depth:d*zScale,
  source:'L65 layout PDF, page 2',positionStatus:'traced',heightStatus:'assumed'
 };
}
const walls=[[165,60,160,9],[316,69,9,91],[316,160,150,8],[456,168,10,124]]
 .map(([x,z,w,d],i)=>rect('wall-'+i,'Wall','structure',x,z,w,d,2.7,'#71808a'));
const columns=[[45,291,20,20],[45,444,20,18],[245,291,20,20],[245,444,20,18],[455,444,20,18],[45,132,20,19]]
 .map(([x,z,w,d],i)=>rect('column-'+i,'Column','structure',x,z,w,d,2.7,'#4c5b63'));
const service=[
 rect('cash-1','Cash Till 1','service',239-40/3,131,40/3,18,1.05,'#1559b8'),
 rect('cash-2','Cash Till 2','service',239-40/3,110,40/3,18,1.05,'#1559b8'),
 rect('dump-1','Dump bin 1','service',179-.39/(2*xScale),129-.95/zScale,.39/xScale,.95/zScale,.90,'#303336'),
 rect('dump-2','Dump bin 2','service',179-.39/(2*xScale),129,.39/xScale,.95/zScale,.90,'#303336'),
 rect('staff','Staff room','restricted',255,79,50,70,2.7,'#afb7bc'),
 rect('clothing-return-bin','Clothing and hanger return','service',239,164,16,13,.96,'#21242a'),
 rect('fitting-1','Fitting room 1','service',255,149,29,28,2.15,'#dac78f'),
 rect('fitting-2','Fitting room 2','service',284,149,31,28,2.15,'#dac78f'),
 rect('hiking-mannequin','Hiking mannequin','display',425-(.020-.008)/xScale,361+.015/zScale,10,.5/zScale,1.8,'#687d62'),
 rect('running-shoe-podium','Running shoe display','display',241.5,237.5,9,9,.76,'#c5cbd0'),
 rect('hiking-shoe-podium','Hiking shoe display','display',425+(0.238/xScale)-4.5,361-.445/zScale,9,.45/zScale,.76,'#c5cbd0'),
 rect('brick','Running mannequin podium','structure',251-.5/xScale,227.5-.5/zScale,.5/xScale,1/zScale,.34,'#ba9785')
];
export const l65Architecture={
 boundary:shell.map(point),
 // User-confirmed access roles. Coordinates are approximate points on the traced openings.
 entrances:[opening('Main entrance',46,151,291),opening('Mall exterior access',474,311,444)],
 entryOneShare:.75,
 checkout:location('Queue head',198,100),
 queueAnchor:location('Queue entrance',156,161),
 queueTurn:location('Queue turn',156,100),
 cashTills:[location('Cash Till 1',218,140),location('Cash Till 2',218,119)],
 checkoutExit:location('Checkout exit',211,165),
 obstacles:[...walls,...columns,...service],
 externalAreas:[rect('staff-2','Staff 2nd space','restricted',425,463,51,37,.03,'#bccbd2')]
};
