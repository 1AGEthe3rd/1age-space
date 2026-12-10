// Shared, render-only camera assistance. Never alter authoritative player coordinates.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function smoothValue(value,target,dt,rate=7){return value+(target-value)*(1-Math.exp(-Math.max(0,Math.min(.1,dt))*rate));}
export function slopeLook(current,ahead,distance){
 if(!Number.isFinite(current)||!Number.isFinite(ahead)||!Number.isFinite(distance)||distance<=.1)return 0;
 return clamp(Math.atan2(ahead-current,distance)*.78,-.32,.38);
}
export function createWalkCinema({reducedMotion=false}={}){
 let tilt=0,manual=0,entry=0;
 return {
  manualLook(){manual=1.3;},
  reset(){tilt=manual=entry=0;},
  enter(){tilt=0;entry=reducedMotion?0:.55;},
  tick(dt,{moving=false,currentFloor=null,aheadFloor=null,distance=1.2,manualLook=false}={}){
   dt=clamp(Number(dt)||0,0,.1);if(manualLook)manual=1.3;else manual=Math.max(0,manual-dt);
   entry=Math.max(0,entry-dt);
   const goal=!reducedMotion&&moving&&!manual?slopeLook(currentFloor,aheadFloor,distance):0;
   tilt=reducedMotion||manualLook?0:smoothValue(tilt,goal,dt,8);
   return {pitchOffset:tilt,entryOpacity:reducedMotion?0:Math.min(.85,entry/.55*.85)};
  }
 };
}
// Optional cinematic chase: eased angle on low speed, returns behind vehicle on acceleration.
export function cinematicDriveTarget(p,speed,stoppedBlend=0){
 const dx=Math.sin(p.heading),dz=Math.cos(p.heading),b=clamp(stoppedBlend,0,1),back=9-2*b,side=4*b;
 return {x:p.x-dx*back+dz*side,y:4.2-.8*b,z:p.z-dz*back-dx*side,lookX:p.x+dx*(12-7*b),lookY:1,lookZ:p.z+dz*(12-7*b)};
}
