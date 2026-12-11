// Local-coordinate doorway interaction, independent of camera and 3D engine.
// Existing authored geometry is not a real-world doorway survey.
import {createHingedDoor} from './animated-door.mjs';
export function createBuildingDoor({x,z,orientation=0,front=0,width=1.78,height=2.73,depth=.055,seconds=.65,reach=2.6,access=()=>true}={}){
 if(![x,z,orientation,front,width,height,depth,seconds,reach].every(Number.isFinite)||height<=0||reach<=0||typeof access!=='function')throw Error('Invalid building door');
 const c=Math.cos(orientation),s=Math.sin(orientation);
 const local=(px,pz)=>[c*(px-x)-s*(pz-z),s*(px-x)+c*(pz-z)];
 const world=(a,b)=>[x+c*a+s*b,z-s*a+c*b];
 const hingeX=-width/2;
 const door=createHingedDoor({width,depth,hingeX,hingeZ:0,seconds});
 const withinReach=(px,pz)=>{const [a,b]=local(px,pz);return Math.hypot(a,b-front)<=reach;};
 function blocks(px,pz,radius=.28){const [a,b]=local(px,pz);return door.blocks(a,b-front,radius);}
 return {local,world,door,front,width,height,hingeX,withinReach,blocks,
  interact(px,pz,actor){if(!withinReach(px,pz)||!access(actor))return false;door.toggle();return true;},
  tick(dt,occupants=[],reducedMotion=false){const localOccupants=occupants.map(p=>{const [a,b]=local(p.x,p.z);return {x:a,z:b-front,radius:p.radius??.28};});
   // Reduced motion uses a bounded series of collision-checked steps, not an unsafe snap.
   let angle=door.tick(dt,localOccupants);if(reducedMotion)for(let i=0;i<Math.ceil(seconds/.05)+1&&door.progress!==door.target;i++){const before=door.progress;angle=door.tick(.05,localOccupants);if(before===door.progress)break;}return angle;
  }
 };
}
