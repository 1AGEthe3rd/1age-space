import * as T from '../../../space/shared/three.module.js';
import {subscribeInput} from '../../../space/shared/gamepad.mjs';
import {PadReader} from '../../../space/shared/gamepad-model.mjs';
import {createWorldVehicle} from '../../../world/gameplay/vehicle.mjs';
import {createDrivePad} from '../../../world/gameplay/drive-pad.mjs';
import {drivingInput,driveToggle,driveCamera,controllerDriveCodes} from '../../../world/gameplay/driving-session.mjs';
import {lapTracker} from '../../../world/gameplay/circuit.mjs';
import {pirCircuit as track} from './track.mjs';
const host=document.querySelector('#track'),status=document.querySelector('#status');
try{
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));host.append(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.1,1700);
 const ambient=new T.HemisphereLight('#aac8ef','#4d5949',1),sun=new T.DirectionalLight('#e9f1ff',1);sun.position.set(-100,180,80);scene.add(ambient,sun);
 const ground=new T.Mesh(new T.PlaneGeometry(2200,1800),new T.MeshStandardMaterial({color:'#465343',roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.04;scene.add(ground);
 const count=Math.ceil(track.length/3);
 function ribbon(inner,outer,y,color){
  const verts=[],indices=[];
  for(let i=0;i<=count;i++){const p=track.at(track.length*i/count);for(const d of [inner,outer])verts.push(p.x+p.nx*d,y,p.z+p.nz*d);if(i<count){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
  scene.add(new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.9,side:T.DoubleSide})));
 }
 ribbon(-track.halfWidth,track.halfWidth,.01,'#343a3e');for(const side of [-1,1]){const a=side*(track.halfWidth-.30),b=side*(track.halfWidth-.18);ribbon(Math.min(a,b),Math.max(a,b),.021,'#d8d7cd');}
 const lights=new T.Group();scene.add(lights);
 const colors=['#04f5c0','#f557df','#57a8ff','#ffc96a'];const spacing=12,n=Math.ceil(track.length/spacing);
 const dummy=new T.Object3D();
 for(let side of [-1,1]){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(.22,.72,.22),new T.MeshBasicMaterial({color:'#ffffff'}),n);
  for(let i=0;i<n;i++){const p=track.at(track.length*i/n),off=side*(track.halfWidth+1.1);dummy.position.set(p.x+p.nx*off,.43,p.z+p.nz*off);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(colors[Math.floor(i/7)%colors.length]));}
  lights.add(mesh);
  // Continuous paired luminous strips, offset outside the collision envelope.
  const pts=[];for(let i=0;i<=count;i++){const p=track.at(track.length*i/count),off=side*(track.halfWidth+.8);pts.push(new T.Vector3(p.x+p.nx*off,.18,p.z+p.nz*off));}
  lights.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:side===1?'#0af7d5':'#ee58f5'})));
 }
 const start=track.at(20),spawn={x:start.x,z:start.z,heading:start.heading};
 const mark=new T.Mesh(new T.PlaneGeometry(track.halfWidth*2,.55),new T.MeshBasicMaterial({color:'#eeeeee',side:T.DoubleSide}));mark.rotation.x=-Math.PI/2;mark.rotation.z=-start.heading;mark.position.set(start.x,.025,start.z);scene.add(mark);
 // Original placeholder pit / spectator blocks offset safely from front straight.
 for(const [offset,w,h,d,paint] of [[-25,10,4,35,'#6d7370'],[-43,15,5,44,'#89938b']]){
  const p=track.at(70),m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:paint}));m.position.set(p.x+p.nx*offset,h/2,p.z+p.nz*offset);m.rotation.y=p.heading;scene.add(m);
 }
 const vehicle=createWorldVehicle(scene,spawn.x,spawn.z,spawn.heading,'#aa424d',{id:'pir-demo',style:'touring',reference:'Circuit demo vehicle',rightHandDrive:false},track.fits);
 const car=vehicle.car,keys=new Set(),reader=new PadReader(),look={yaw:0,pitch:0};let controls={move:{x:0,y:0},look:{x:0,y:0}},driving=false,view=0,night=true,last=0;
 const laps=lapTracker(track.length,track.nearest(car.x,car.z).along);
 subscribeInput(input=>{controls=input;});
 function toggle(code){if(!driving)return;if(code==='KeyV'){view=(view+1)%3;look.yaw=look.pitch=0;vehicle.setCockpit(view===2);}else if(code!=='KeyM')driveToggle(car,code);}
 function activate(){if(driving&&Math.abs(car.speed)>.15)return;driving=!driving;view=0;look.yaw=look.pitch=0;vehicle.setCockpit(false);ui.reset();}
 const ui=createDrivePad(activate,toggle);
 function clear(){keys.clear();reader.reset();ui.reset();controls={move:{x:0,y:0},look:{x:0,y:0}};car.speed=0;}
 for(const event of ['blur','pagehide','gamepaddisconnected','orientationchange'])addEventListener(event,clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 addEventListener('keydown',e=>{if(e.target?.matches('button,a,input,select'))return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(!e.repeat){if(e.code==='KeyE')activate();else toggle(e.code);}keys.add(e.code);});
 addEventListener('keyup',e=>keys.delete(e.code));
 function lighting(){lights.visible=night;scene.background=new T.Color(night?'#06101e':'#b6cedc');scene.fog=new T.Fog(night?'#06101e':'#b6cedc',night?95:350,night?440:1300);ambient.intensity=night?.75:2.1;sun.intensity=night?.4:2;car.lights=night;document.querySelector('#lighting').textContent=night?'Neon':'Day';document.querySelector('#lighting').setAttribute('aria-pressed',String(night));}
 document.querySelector('#lighting').onclick=()=>{night=!night;lighting();};lighting();
 document.querySelector('#reset').onclick=()=>{clear();Object.assign(car,spawn,{speed:0,steer:0,reverse:false});laps.reset(track.nearest(car.x,car.z).along);vehicle.update(0,{gas:0,brake:0,steer:0},0,[]);};
 function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();
 renderer.setAnimationLoop(now=>{const dt=Math.min(.04,Math.max(0,(now-last)/1000||0));last=now;let pads=[];try{pads=navigator.getGamepads?.()||[];}catch{}const pad=reader.sample(pads,!document.hidden&&document.hasFocus());if(pad.edges.includes(0)&&!document.activeElement?.matches('button,a'))activate();for(const code of controllerDriveCodes(pad.edges))toggle(code);
 const input=driving&&!document.hidden&&document.hasFocus()?drivingInput(keys,controls,ui.pedals,pad):{steer:0,gas:0,brake:1};vehicle.update(dt,input,now/1000,[]);const lap=laps.update(track.nearest(car.x,car.z).along);
 ui.render(driving,driving?'':'van',car,['chase','bonnet','cockpit'][view],false,'Circuit demo');
 if(driving)driveCamera(camera,car,view,look,controls,dt);else{camera.position.set(car.x+12,8,car.z+13);camera.lookAt(car.x,1,car.z);}
 document.querySelector('#speed').textContent=Math.round(Math.abs(car.speed)*3.6)+' km/h · '+lap+' laps';renderer.render(scene,camera);});
 status.textContent='Independent circuit prototype · E to enter, WASD / pedals to drive.';
}catch(error){status.textContent='Circuit unavailable on this device. Return to HQ1.';console.error(error);}
