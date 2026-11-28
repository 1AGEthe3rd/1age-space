import * as T from '../../space/shared/three.module.js';
import {subscribeInput} from '../../space/shared/gamepad.mjs';
import {emptyInput,PadReader} from '../../space/shared/gamepad-model.mjs';
import {createDrivePad} from '../../world/gameplay/drive-pad.mjs';
import {drivingInput,driveCamera,dragDriveLook,controllerDriveCodes} from '../../world/gameplay/driving-session.mjs';
import {createDriveAudio} from '../../world/gameplay/drive-audio.mjs';
import {createReferenceCar,stepReferenceCar,createFixedStep,interpolateReference,labHeight,labBounds,labObstacles,labFits,referenceSpec} from '../../world/gameplay/reference-drive.mjs';
import {occupiedVehicle} from '../../world/gameplay/road-geometry.mjs';
import {createFrameSampler} from '../../world/gameplay/performance-sample.mjs';
const $=id=>document.getElementById(id);
const scene=new T.Scene();scene.background=new T.Color('#a8c4d0');scene.fog=new T.Fog('#a8c4d0',110,230);
const camera=new T.PerspectiveCamera(66,1,.08,260),sun=new T.DirectionalLight('#fff1dd',2.1);
sun.position.set(-45,75,36);scene.add(sun,new T.HemisphereLight('#e8f5ff','#728475',2.1));
let car=createReferenceCar(),previous={...car},driving=false,wet=false,view=0,input=emptyInput(),raw={gas:0,brake:0,steer:0},yaw=0,pitch=0,last=0,telemetryAt=0,pointer=null;
const keys=new Set(),reader=new PadReader(),sampler=createFrameSampler(),audio=createDriveAudio(),look={yaw:0,pitch:0};
const views=['chase','bonnet','cockpit'];
let walk={x:-2.8,z:62};
const unit=new T.BoxGeometry(),materials=new Map();
function material(color){if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.76}));return materials.get(color);}
function box(parent,x,y,z,w,h,d,color){const m=new T.Mesh(unit,material(color));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
function ground(){const {minX,maxX,minZ,maxZ}=labBounds,w=maxX-minX,d=maxZ-minZ;
 const g=new T.PlaneGeometry(w,d,24,160);g.rotateX(-Math.PI/2);
 const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,labHeight(p.getX(i),p.getZ(i)));g.computeVertexNormals();scene.add(new T.Mesh(g,material('#515b5e')));
}
ground();
for(let z=-76;z<78;z+=7){box(scene,0,labHeight(0,z)+.018,z,.12,.035,2.5,'#e7d6a1');}
for(const x of [-23.6,23.6])for(let z=-77;z<80;z+=2)box(scene,x,labHeight(x,z)+.035,z,.17,.07,1.9,'#d8d6c6');
for(const o of labObstacles)box(scene,o.x,labHeight(o.x,o.z)+o.h/2,o.z,o.w,o.h,o.d,'#8c9b95');
for(const x of [-27,27])for(let z=-65;z<70;z+=22){box(scene,x,3,z,.18,6,.18,'#566765');box(scene,x,6,z,.8,.19,.4,'#d4d9ce');}
const vehicle=new T.Group(),chassis=new T.Group();vehicle.add(chassis);scene.add(vehicle);
const paint='#285c68',trim='#273638',glass='#344d57';
box(chassis,0,.76,0,1.80,.59,4.04,paint);
box(chassis,0,.99,-1.26,1.72,.24,1.45,paint);
const cabinShell=[box(chassis,0,1.34,.22,1.66,.72,2.21,glass),box(chassis,0,1.75,.25,1.73,.13,2.18,paint)];
for(const x of [-.86,.86]){box(chassis,x,1.06,.3,.06,.10,2.24,trim);box(chassis,x,1.18,-.76,.17,.12,.24,trim);}
for(const z of [-2.04,2.04])box(chassis,0,.52,z,1.8,.18,.12,trim);
for(const x of [-.64,.64]){box(chassis,x,.90,-2.05,.33,.15,.06,'#eee5c6');box(chassis,x,.91,2.05,.34,.17,.06,'#bc393d');}
const cockpit=new T.Group();chassis.add(cockpit);box(cockpit,0,1.15,-1.28,1.65,.19,.45,'#293b40');box(cockpit,-.47,1.35,-1.1,.38,.16,.08,'#19282d');
const steering=new T.Mesh(new T.TorusGeometry(.19,.025,8,24),material('#20272b'));steering.position.set(-.48,1.32,-.96);cockpit.add(steering);
for(const x of [-.46,.46]){box(cockpit,x,.92,.12,.58,.18,.55,'#5b7379');box(cockpit,x,1.26,.40,.58,.65,.12,'#5b7379');}
const wheels=[];
for(const z of [-referenceSpec.wheelbase/2,referenceSpec.wheelbase/2])for(const x of [-referenceSpec.track/2,referenceSpec.track/2]){
 const pivot=new T.Group(),spin=new T.Group();pivot.position.set(x,referenceSpec.wheelRadius,z);vehicle.add(pivot);pivot.add(spin);
 const tire=new T.Mesh(new T.CylinderGeometry(.34,.34,.24,20),material('#25292b'));tire.rotation.z=Math.PI/2;spin.add(tire);
 const hub=new T.Mesh(new T.CylinderGeometry(.18,.18,.25,12),material('#a0afaf'));hub.rotation.z=Math.PI/2;spin.add(hub);
 box(spin,x>0?.135:-.135,0,0,.025,.26,.035,'#41545b');box(spin,x>0?.135:-.135,0,0,.025,.035,.26,'#41545b');
 wheels.push({pivot,spin,front:z<0});
}
function renderVehicle(p){vehicle.position.set(p.x,p.y,p.z);vehicle.rotation.y=p.heading;chassis.rotation.set(p.pitch,0,p.roll,'XYZ');
 wheels.forEach((w,i)=>{w.pivot.position.y=referenceSpec.wheelRadius+(i<2?1:-1)*Math.tan(p.pitch)*referenceSpec.wheelbase/2+(i%2?1:-1)*Math.tan(p.roll)*referenceSpec.track/2+p.suspension[i];w.pivot.rotation.y=w.front?p.steer:0;w.spin.rotation.x=-p.wheelSpin;});
 steering.rotation.z=p.steer*2.8;const inside=driving&&view===2;cockpit.visible=inside;cabinShell.forEach(m=>m.visible=!inside);
}
function clearWalk(x,z){return x>labBounds.minX+.4&&x<labBounds.maxX-.4&&z>labBounds.minZ+.4&&z<labBounds.maxZ-.4&&!occupiedVehicle(car,x,z,.3)&&!labObstacles.some(o=>Math.abs(x-o.x)<o.w/2+.35&&Math.abs(z-o.z)<o.d/2+.35);}
function near(){return Math.hypot(walk.x-car.x,walk.z-car.z)<3.6;}
function clearInputs(){keys.clear();input=emptyInput();ui.reset();clock.reset();raw={gas:0,brake:0,steer:0,wet};pointer=null;reader.reset();}
function resetLook(){look.yaw=look.pitch=look.manual=0;look.chase=null;}
function activate(){if(driving){if(Math.abs(car.speed)>.15)return;
 for(const side of [-1,1]){const x=car.x+side*2.0*Math.cos(car.heading),z=car.z-side*2.0*Math.sin(car.heading);if(clearWalk(x,z)){walk={x,z};yaw=car.heading;pitch=0;driving=false;clearInputs();audio.silence();return;}}
 }else if(near()&&labFits(car.x,car.z,car.heading)){driving=true;view=0;resetLook();clearInputs();}
}
function toggle(code){if(!driving)return;if(code==='KeyV'){view=(view+1)%3;resetLook();}if(code==='KeyM'){audio.toggle();$('sound').setAttribute('aria-pressed',String(audio.enabled));}}
const ui=createDrivePad(activate,toggle);
const clock=createFixedStep(dt=>{previous={...car};stepReferenceCar(car,raw,dt);});
function recover(){car=createReferenceCar();previous={...car};walk={x:-2.8,z:62};driving=false;yaw=pitch=0;view=0;resetLook();clearInputs();audio.silence();}
$('reset').onclick=recover;
$('wet').onclick=()=>{wet=!wet;$('wet').setAttribute('aria-pressed',String(wet));$('surface-label').textContent=wet?'Wet grip test':'Dry course';scene.background.set(wet?'#879ba4':'#a8c4d0');scene.fog.color.copy(scene.background);};
$('sound').onclick=()=>{audio.toggle();$('sound').setAttribute('aria-pressed',String(audio.enabled));};
$('metrics').onclick=()=>{$('telemetry').hidden=!$('telemetry').hidden;$('metrics').setAttribute('aria-expanded',String(!$('telemetry').hidden));};
subscribeInput(v=>input=v);
function pause(){clearInputs();sampler.reset();last=0;car.speed=0;previous={...car};audio.silence();}
for(const event of ['blur','pagehide','orientationchange','gamepaddisconnected'])addEventListener(event,pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
addEventListener('keydown',e=>{if(e.target?.matches('input,select,textarea,[contenteditable=true]'))return;
 if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys.add(e.code);}
 if(!e.repeat){if(e.code==='KeyE')activate();else toggle(e.code);}
});addEventListener('keyup',e=>keys.delete(e.code));
try{
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 const canvas=renderer.domElement;canvas.tabIndex=0;$('district').append(canvas);
 function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}resize();addEventListener('resize',resize);
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;canvas.focus({preventScroll:true});pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(pointer?.id!==e.pointerId)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;if(driving)dragDriveLook(look,dx,dy);else{yaw-=dx*.004;pitch=T.MathUtils.clamp(pitch-dy*.004,-.9,.9);}pointer={id:e.pointerId,x:e.clientX,y:e.clientY};});
 canvas.addEventListener('lostpointercapture',()=>pointer=null);
 const elevated={position:{get x(){return camera.position.x;},get z(){return camera.position.z;},set(x,y,z){camera.position.set(x,y+vehicle.position.y,z);}},lookAt(x,y,z){camera.lookAt(x,y+vehicle.position.y,z);}};
 renderer.setAnimationLoop(now=>{
  const elapsed=last?(now-last)/1000:0,dt=Math.min(.05,elapsed);last=now;if(document.hidden)return;sampler.push(now);
  const active=document.hasFocus();let pads=[];try{pads=navigator.getGamepads?.()||[];}catch{}
  const sampled=reader.sample(pads,active),pad=reader.armed?Array.from(pads).find(p=>p?.index===reader.index&&p.mapping==='standard'):null;
  if(active&&sampled.edges.includes(3))activate();
  if(driving){
   for(const code of controllerDriveCodes(sampled.edges))toggle(code);
   raw=active?drivingInput(keys,input,ui.pedals,pad,wet):{gas:0,brake:0,steer:0,wet};
   const {alpha}=clock.advance(elapsed);const pose=interpolateReference(previous,car,alpha);renderVehicle(pose);driveCamera(elevated,pose,view,look,input,dt);
  }else{
   const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+input.move.x,z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+input.move.y;
   if(active){const d=3.7*dt/Math.max(1,Math.hypot(x,z)),nx=walk.x+d*(x*Math.cos(yaw)+z*Math.sin(yaw)),nz=walk.z+d*(z*Math.cos(yaw)-x*Math.sin(yaw));if(clearWalk(nx,walk.z))walk.x=nx;if(clearWalk(walk.x,nz))walk.z=nz;yaw-=input.look.x*dt*1.65;pitch=T.MathUtils.clamp(pitch-input.look.y*dt*1.3,-.9,.9);}
   renderVehicle(car);camera.position.set(walk.x,labHeight(walk.x,walk.z)+1.68,walk.z);camera.rotation.set(pitch,yaw,0,'YXZ');
  }
  ui.render(driving,near()?'van':'',car,views[view],audio.enabled,'Reference vehicle');audio.frame(driving&&active,car.speed,raw.gas,wet,view===2);renderer.render(scene,camera);
  if(now-telemetryAt>500){telemetryAt=now;const m=sampler.snapshot(renderer.info);if(m)$('telemetry').textContent='FPS '+m.averageFPS.toFixed(1)+' · p95 '+m.p95FrameMs.toFixed(1)+' ms\nDraws '+m.drawCalls+' · triangles '+m.triangles+'\nGeometry '+m.geometries+' · textures '+m.textures+'\nSpeed '+(car.speed*2.236936).toFixed(1)+' mph\nHeight '+car.y.toFixed(2)+' m · pitch '+(car.pitch*180/Math.PI).toFixed(1)+'°\n'+(car.collision?'Boundary contact':'Course clear');}
 });
 $('status').hidden=true;
}catch(e){$('status').textContent='WebGL unavailable.';}
