// Original virtual sliding-door threshold; not a survey of the dealer's real entrance.
export function createSlidingVenueDoor({x,z,orientation=0,width=2.6,seconds=.7,reach=2.7}={}){
 if(![x,z,orientation,width,seconds,reach].every(Number.isFinite)||width<=0||seconds<=0||reach<=0)throw Error('Invalid sliding door');
 const c=Math.cos(orientation),s=Math.sin(orientation),half=width/2;
 let progress=0,target=0,pending=false;
 const local=p=>({x:c*(p.x-x)-s*(p.z-z),z:s*(p.x-x)+c*(p.z-z),radius:p.radius??.34});
 const near=p=>{const a=local(p);return Math.hypot(a.x,a.z)<=reach;};
 const offset=p=>half*(p*p*(3-2*p));
 const blocked=(p,a,b)=>{const lo=offset(Math.min(a,b)),hi=offset(Math.max(a,b));return Math.abs(p.z)<=p.radius+.055&&[-1,1].some(side=>{const u=side*p.x;return u>=lo-p.radius&&u<=half+hi+p.radius;});};
 function advance(dt,p){const next=Math.max(0,Math.min(1,progress+Math.sign(target-progress)*Math.min(Math.abs(target-progress),Math.max(0,Math.min(.05,dt))/seconds)));if(next!==progress&&!blocked(p,progress,next))progress=next;}
 function cancel(){pending=false;target=0;}
 return {near,cancel,activate(player){if(!near(player))return false;pending=true;target=1;return true;},
 tick(dt,player,reduced=false){const p=local(player);if(!near(player))cancel();advance(dt,p);if(reduced)for(let i=0;i<Math.ceil(seconds/.05)+1&&progress!==target;i++){const before=progress;advance(.05,p);if(before===progress)break;}
 const enter=pending&&progress===1&&near(player);if(enter)pending=false;return {offset:offset(progress),enter};},
 blocks(player){return blocked(local(player),progress,progress);},
 get state(){return progress===target?(target?'open':'closed'):(target?'opening':'closing');},get pending(){return pending;}
 };
}
export function buildSlidingVenueDoor(T,{box,scene,x,z,orientation=Math.PI/2,width=2.6,height=2.62}){
 const gate=createSlidingVenueDoor({x,z,orientation,width}),group=new T.Group();group.position.set(x,0,z);group.rotation.y=orientation;scene.add(group);
 const half=width/2,glass=new T.MeshStandardMaterial({color:'#9fbfc4',roughness:.22,metalness:.09,transparent:true,opacity:.34,depthWrite:false}),frame='#475552',panels=[];
 const fixed=(a,y,b,w,h,d,c)=>box(a,y,b,w,h,d,c,{parent:group,unbatched:true});
 fixed(0,height+.17,0,width*2+.12,.22,.24,frame);fixed(0,.035,0,width*2,.07,.19,'#939a93');
 for(const side of [-1,1]){
  const panel=new T.Group();panel.position.x=side*half/2;group.add(panel);panels.push({panel,side});
  const add=(a,y,b,w,h,d,c)=>box(a,y,b,w,h,d,c,{parent:panel,unbatched:true});
  add(0,height/2+.08,0,half-.035,height,.065,glass);
  for(const a of [-half/2+.035,half/2-.035])add(a,height/2+.08,0,.07,height,.11,frame);
  for(const y of [.10,height+.04])add(0,y,0,half,.075,.11,frame);
  add(-side*(half/2-.12),1.1,.08,.045,.28,.12,'#b9bdb0');
 }
 // This is a separate showroom scene; the dark backing does not claim to represent the actual interior.
 fixed(0,height/2+.08,-.58,width,height,.10,'#35413e');
 const hit=fixed(0,height/2+.08,.10,width,height,.16,new T.MeshBasicMaterial({visible:false}));
 return {target:hit,gate,tick(dt,player,reduced){const result=gate.tick(dt,player,reduced);for(const {panel,side} of panels)panel.position.x=side*(half/2+result.offset);return result.enter;}};
}
