// Paired hinged leaves for an authored external venue threshold.
// Reflect the right leaf in door-local X, keeping both swings inward.
import {createHingedDoor} from './animated-door.mjs';
export function createDoubleVenueDoor({x,z,orientation=0,front=0,width=2.59,seconds=.65,reach=3.65}={}){
 if(![x,z,orientation,front,width,seconds,reach].every(Number.isFinite)||width<=0||seconds<=0||reach<=0)throw Error('Invalid paired venue door');
 const half=width/2,c=Math.cos(orientation),s=Math.sin(orientation);
 const left=createHingedDoor({width:half,hingeX:-half,hingeZ:0,seconds}),right=createHingedDoor({width:half,hingeX:-half,hingeZ:0,seconds});
 const local=p=>({x:c*(p.x-x)-s*(p.z-z),z:s*(p.x-x)+c*(p.z-z)-front,radius:p.radius??.34});
 const near=p=>{const a=local(p);return Math.hypot(a.x,a.z)<=reach;};
 let pending=false;
 function cancel(){pending=false;left.close();right.close();}
 function tick(dt,player,reduced=false){
  const p=local(player),r={...p,x:-p.x};
  if(!near(player))cancel();
  let a=left.tick(dt,[p]),b=right.tick(dt,[r]);
  if(reduced)for(let i=0;i<Math.ceil(seconds/.05)+1;i++){
   const l=left.progress,h=right.progress;a=left.tick(.05,[p]);b=right.tick(.05,[r]);if(l===left.progress&&h===right.progress)break;
  }
  const enter=pending&&left.state==='open'&&right.state==='open'&&near(player);
  if(enter)pending=false;
  return {left:a,right:-b,enter};
 }
 return {left,right,near,cancel,tick,activate(player){if(!near(player))return false;if(!pending){pending=true;left.open();right.open();}return true;},
 get state(){return left.state==='open'&&right.state==='open'?'open':left.state==='closed'&&right.state==='closed'?'closed':left.target?'opening':'closing';},get pending(){return pending;}};
}
export function buildDoubleVenueDoor(T,{box,group,front,accent,glass},venue){
 const gate=createDoubleVenueDoor({x:venue.position.x,z:venue.position.z,orientation:venue.orientation,front:front-.73});
 const width=2.59,half=width/2,pivots=[];
 for(const direction of [-1,1]){
  const pivot=new T.Group();pivot.position.set(direction*half,0,front-.73);group.add(pivot);pivots.push(pivot);
  const center=-direction*half/2,add=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,{parent:pivot,unbatched:true});
  add(center,1.47,0,half,2.73,.055,glass);
  for(const x of [0,-direction*half])add(x,1.47,0,.06,2.73,.10,accent);
  for(const y of [.14,.44,2.80])add(center,y,0,half,.065,.09,accent);
  add(-direction*(half-.16),1.15,.075,.04,.23,.08,'#c7ad86');
 }
 // The hosted gym is a different scene. Keep the original solid footprint and a dark threshold backing.
 box(0,1.47,front-1.65,width,2.73,.1,'#282e2b',{parent:group});
 const target=box(0,1.45,front-.68,width,2.8,.15,new T.MeshBasicMaterial({visible:false}),{parent:group,unbatched:true});
 return {target,gate,tick(dt,player,reduced){const result=gate.tick(dt,player,reduced);pivots[0].rotation.y=result.left;pivots[1].rotation.y=result.right;return result.enter;}};
}
