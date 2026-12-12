// Separate-scene venue doorway. The exterior is a physical shell; the actual
// venue lives in another environment. Never pretend there is a continuous interior.
import {createBuildingDoor} from './building-door.mjs';
export function createVenueDoor(spec){
 const entry=createBuildingDoor(spec);
 return {entry,
  activate(x,z){if(!entry.withinReach(x,z))return 'unavailable';
   if(entry.door.state==='open')return 'enter';
   if(entry.door.state==='closed'||entry.door.state==='closing'){entry.door.open();return 'opening';}
   return 'opening';
  },
  tick(dt,player,reducedMotion=false){if(!entry.withinReach(player.x,player.z)&&entry.door.target)entry.door.close();return entry.tick(dt,[player],reducedMotion);},
  get state(){return entry.door.state;}
 };
}
export function buildVenueDoorLeaf(T,{box,scene,x,z,width=1.42,height=2.76,orientation=0,glass,frame,band='#9b4639'}){
 const gate=createVenueDoor({x,z,width,height,orientation,reach:2.65}),pivot=new T.Group();pivot.position.set(x-Math.cos(orientation)*width/2,0,z+Math.sin(orientation)*width/2);scene.add(pivot);
 const add=(a,y,b,w,h,d,c)=>box(a,y,b,w,h,d,c,{parent:pivot,unbatched:true});
 const leaf=add(width/2,1.59,0,width,height,.04,glass);
 for(const a of [.027,width-.027])add(a,1.59,0,.055,2.81,.07,frame);
 for(const y of [.19,2.98])add(width/2,y,.04,width,.066,.073,frame);
 add(width/2,.88,.045,width,.104,.08,band);add(width/2,.24,.047,width,.12,.08,frame);
 add(width-.20,1.08,.08,.05,.25,.05,'#beb199');
 return {gate,leaf,tick(dt,player,reduced){pivot.rotation.y=orientation+gate.tick(dt,player,reduced);}};
}
