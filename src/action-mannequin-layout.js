export function actionMannequins(podium,entrance){
 const x=podium.x-.15;
 const facing=Math.atan2(entrance.x-podium.x,entrance.z-podium.z);
 return [false,true].map(female=>({
  id:podium.id+(female?':female':':male'),hostId:podium.id,female,x,
  z:podium.z+(female?.25:-.25),facing,faceX:Math.sin(facing),faceZ:Math.cos(facing),
  height:podium.height+1.2,product:female?"Women's running display apparel":"Men's running display apparel",
  visual:'Action mannequin',category:'apparel',assumed:true
 }));
}
