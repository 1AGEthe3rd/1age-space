import * as T from '../../space/shared/three.module.js';
import {createResortInterior} from '../../hq2/resort-interior.mjs';
import {openResortGame} from '../../hq2/resort-game-ui.mjs';
import {regionalVenues,regionalVenue} from '../regional-casino-directory.mjs';
import {subscribeInput} from '../../space/shared/gamepad.mjs';
const $=id=>document.getElementById(id),select=$('venue'),dialog=$('game'),status=$('status'),keys=new Set();
for(const v of regionalVenues){const o=document.createElement('option');o.value=v.id;o.textContent=v.name;select.append(o);}
const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.append(renderer.domElement);
const camera=new T.PerspectiveCamera(65,1,.1,120);let world,pitch=0,position={x:0,z:25},yaw=0,returnPose=null,input=null,last=performance.now();
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();
function enter(){if(dialog.open)dialog.close();const v=regionalVenue(select.value);world=createResortInterior(v);position={x:0,z:world.spawn};yaw=0;pitch=0;returnPose=null;keys.clear();status.textContent=v.address+' · separate scene; no verified exterior or continuous road';renderer.domElement.dataset.venue=v.id;}
$('enter').onclick=enter;$('exit').onclick=()=>location.href='../';$('close').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{if(returnPose){position=returnPose.position;yaw=returnPose.yaw;pitch=returnPose.pitch;returnPose=null;}keys.clear();});
function interact(){if(dialog.open||!world)return;const nearby=world.stations.filter(s=>s.userData.resortGame).map(s=>({s,d:Math.hypot(s.position.x-position.x,s.position.z-position.z)})).sort((a,b)=>a.d-b.d)[0];if(!nearby||nearby.d>2.6)return;const s=nearby.s,seat=s.userData.resortSeat;returnPose={position:{...position},yaw,pitch};if(seat&&Number.isFinite(seat.x)&&Number.isFinite(seat.z)){position={x:seat.x,z:seat.z};yaw=seat.yaw??yaw;pitch=-.22;}openResortGame({kind:s.userData.resortGame,host:$('host'),title:$('title'),station:s,dialog});}
$('interact').onclick=interact;addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f'){interact();return;}keys.add(e.key.toLowerCase());});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);};b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.key);}
subscribeInput(v=>input=v);
enter();renderer.setAnimationLoop(now=>{const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(!dialog.open){yaw+=dt*1.8*((keys.has('q')?1:0)-(keys.has('e')?1:0)-(input?.look.x||0));pitch=Math.max(-.85,Math.min(.85,pitch-dt*(input?.look.y||0)));const x=Math.max(-1,Math.min(1,(keys.has('d')?1:0)-(keys.has('a')?1:0)+(input?.move.x||0))),z=Math.max(-1,Math.min(1,(keys.has('s')?1:0)-(keys.has('w')?1:0)+(input?.move.y||0)));const dx=(x*Math.cos(yaw)+z*Math.sin(yaw))*dt*3,dz=(-x*Math.sin(yaw)+z*Math.cos(yaw))*dt*3;if(world.clear(position.x+dx,position.z))position.x+=dx;if(world.clear(position.x,position.z+dz))position.z+=dz;}camera.position.set(position.x,returnPose?1.2:1.75,position.z);camera.rotation.set(pitch,yaw,0,'YXZ');world.tickResort(dt);renderer.render(world.scene,camera);renderer.domElement.dataset.position=position.x.toFixed(3)+','+position.z.toFixed(3);});
