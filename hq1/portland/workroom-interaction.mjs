import {createBuildingDoor} from '../../world/gameplay/building-door.mjs';
export const workroomId='hq1-alberta-workroom';
// Original virtual furnished shell. All dimensions match the authored facade, not a real property.
export function createWorkroomInteraction(venue){
 const {position,orientation,appearance}=venue,{width:w,depth:d}=appearance,front=d/2,doorFront=front-.73;
 const entry=createBuildingDoor({x:position.x,z:position.z,orientation,front:doorFront,width:2.14-.36,height:2.73});
 const furniture=[{x:-3.7,z:-2.6,w:2.4,d:1.15},{x:3.7,z:-2.65,w:2.4,d:1.2},{x:-4.5,z:.4,w:1.1,d:2},{x:4.4,z:.5,w:1.1,d:2.1}];
 function blocked(x,z){const [a,b]=entry.local(x,z),r=.34;
  if(Math.abs(a)>w/2+r||b<-front-r||b>front+r)return false;
  if(Math.abs(a)>=w/2-.12-r||b<=-front+.12+r)return true;
  // Existing frontage glass and masonry are solid except the recessed central doorway.
  if(b>=doorFront-.18-r&&Math.abs(a)>=entry.width/2-r)return true;
  if(entry.blocks(x,z,r))return true;
  return furniture.some(f=>Math.abs(a-f.x)<f.w/2+r&&Math.abs(b-f.z)<f.d/2+r);
 }
 function inside(x,z){const [a,b]=entry.local(x,z);return Math.abs(a)<w/2-.45&&b>-front+.45&&b<doorFront-.4;}
 return {entry,blocked,inside,furniture};
}
export function buildWorkroomDoor(T,{box,group,front,accent,glass},interaction){
 const {entry}=interaction,pivot=new T.Group();pivot.position.set(entry.hingeX,0,entry.front);group.add(pivot);
 const add=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,{parent:pivot,unbatched:true});
 const leaf=add(entry.width/2,1.47,0,entry.width,entry.height,.055,glass);
 for(const x of [.04,entry.width-.04])add(x,1.47,0,.075,entry.height,.10,accent);
 for(const y of [.14,2.80])add(entry.width/2,y,0,entry.width,.075,.10,accent);
 add(entry.width-.18,1.12,.06,.055,.26,.11,'#c7ad86');
 add(entry.width-.18,1.12,-.06,.055,.26,.11,'#c7ad86');
 const put=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,{parent:group});
 // Furnish the existing shell in its own coordinates. No separate scene, no teleport.
 put(0,.18,0,10.7,.04,8.35,'#b2a58a');
 put(0,3.36,0,10.9,.12,8.2,'#c6beb0');
 for(const f of interaction.furniture){put(f.x,.44,f.z,f.w,.88,f.d,'#435b59');put(f.x,.92,f.z,f.w+.08,.10,f.d+.08,'#b6a382');}
 for(const x of [-3.7,3.7]){put(x,1.10,-2.8,.64,.28,.45,'#303d42');put(x,1.36,-2.98,.62,.38,.08,'#394b50');}
 for(const x of [-3.2,3.2])put(x,3.25,-1.0,2.4,.05,.22,'#fff1c9');
 return {target:leaf,tick(dt,occupants,reduced){pivot.rotation.y=entry.tick(dt,occupants,reduced);}};
}
