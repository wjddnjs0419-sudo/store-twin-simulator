export function fittingRoomAccess(room){
 const front=room.z+room.depth/2;
 return {
  front,
  approach:{x:room.x,z:front+.45,maxSnapDistance:.55,approachFace:{id:room.id,x:room.x,z:front,faceX:0,faceZ:1}},
  inside:{x:room.x,z:front-Math.min(.65,room.depth/2)},
  doorWidth:Math.min(.90,room.width*.90)
 };
}
