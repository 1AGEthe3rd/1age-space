import * as T from '../../space/shared/three.module.js';
import {subscribeInput} from '../../space/shared/gamepad.mjs';
import {emptyInput} from '../../space/shared/gamepad-model.mjs';
import {createArenaSession,nearEntrance,nearExit,nearbySeat} from '../../world/media/arena-model.mjs';
import {buildArenaScenes} from '../../world/media/arena-scene.mjs';
import {getArenaConfig,supportsSport} from '../../world/media/arena-config.mjs';
import {sportingVenues} from '../../world/media/sports-venues.mjs';
import {safeSource} from '../../world/media/playback.mjs';
import {attachWorldSky} from '../../world/gameplay/city-sky.mjs';
import {weatherRegions,weatherPreview,withWeatherPreview} from '../../world/gameplay/weather-regions.mjs';

const config=getArenaConfig(document.body.dataset.venue||'portland-moda-center');
if(!config)throw Error('Unknown arena');
const session=createArenaSession(),scenes=buildArenaScenes(T,config),keys=new Set();
const region=config.city==='Washington, D.C.'?weatherRegions.dc:weatherRegions.portland;
scenes.plaza.fog=new T.Fog(scenes.plaza.background,12,180);
const weatherStatus=document.createElement('span');weatherStatus.setAttribute('aria-live','polite');
const notice=document.querySelector('#notice');if(notice){notice.append(' · ',weatherStatus);}
const weather=attachWorldSky({scene:scenes.plaza,...scenes.plazaLights,...region,status:weatherStatus,preview:weatherPreview(location.search)});
const back=document.querySelector('header a');if(back)back.setAttribute('href',withWeatherPreview(back.getAttribute('href'),location.search));
const directoryVenue=sportingVenues.find(v=>v.id==='dc-capital-one-arena');
const officialSources=(directoryVenue?.sources||[]).filter(source=>safeSource(source.url));
let sport='basketball';
const sportButton=document.querySelector('#sport');
if(sportButton){sportButton.hidden=config.sports.length<2;sportButton.onclick=()=>{const next=sport==='basketball'?'ice-hockey':'basketball';if(!modal&&supportsSport(config,next)&&scenes.setSport(next)){sport=next;sportButton.textContent=sport==='basketball'?'Hockey configuration':'Basketball configuration';}};}
let input=emptyInput(),pitch=0,last=0,modal=false,pointer=null,neutralRequired=false;
const renderer=new T.WebGLRenderer({antialias:!matchMedia('(pointer:coarse)').matches});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=T.ACESFilmicToneMapping;
const camera=new T.PerspectiveCamera(68,1,.08,160),canvas=renderer.domElement;
canvas.tabIndex=0;document.querySelector('#arena').append(canvas);
const action=document.querySelector('#interact'),watch=document.querySelector('#media'),title=document.querySelector('#title');
function reset(){keys.clear();input=emptyInput();pointer=null;neutralRequired=true;}
const mediaDialog=document.createElement('dialog');
mediaDialog.setAttribute('aria-labelledby','hq2-media-title');
const mediaHeading=document.createElement('h2');mediaHeading.id='hq2-media-title';mediaHeading.textContent='Official Capital One Arena media sources';
const mediaNote=document.createElement('p');mediaNote.textContent='No live footage or approved embedded clips are currently enabled. These links open official team media pages outside 1AGE.';
const mediaList=document.createElement('ul');
for(const source of officialSources){const item=document.createElement('li'),anchor=document.createElement('a');anchor.href=source.url;anchor.target='_blank';anchor.rel='noopener noreferrer';anchor.textContent=source.label;item.append(anchor);mediaList.append(item);}
if(!officialSources.length){const item=document.createElement('li');item.textContent='No reviewed official sources are available.';mediaList.append(item);}
const closeMedia=document.createElement('button');closeMedia.type='button';closeMedia.textContent='Close';closeMedia.onclick=()=>mediaDialog.close();
mediaDialog.append(mediaHeading,mediaNote,mediaList,closeMedia);document.body.append(mediaDialog);
mediaDialog.addEventListener('close',()=>{modal=false;reset();canvas.focus({preventScroll:true});});
subscribeInput(v=>{if(modal)return;if(neutralRequired){if(Math.hypot(v.move.x,v.move.y,v.look.x,v.look.y)>.05)return;neutralRequired=false;}input=v;});
function available(){const p=session.pose;return session.seat?'Stand':session.zone==='plaza'?(nearEntrance(p.x,p.z)?'Enter arena':''):nearExit(p.x,p.z)?'Leave arena':nearbySeat(p.x,p.z)?'Sit':'';}
function interact(){if(modal)return;switch(available()){case 'Enter arena':session.enter();break;case 'Leave arena':session.leave();break;case 'Sit':session.sit();break;case 'Stand':session.stand();break;default:return;}pitch=0;reset();canvas.focus({preventScroll:true});}
action.onclick=interact;
watch.textContent='Official media sources';
watch.onclick=()=>{if(session.seat&&!modal){modal=true;reset();mediaDialog.showModal();}};
const motionKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight']);
addEventListener('keydown',e=>{if(modal||e.target?.closest?.('button,a'))return;if(motionKeys.has(e.code)){e.preventDefault();keys.add(e.code);}if(!e.repeat&&e.code==='KeyE')interact();if(!e.repeat&&e.code==='KeyF'&&session.seat)watch.click();});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',reset);
canvas.onpointerdown=e=>{if(modal||e.button!==0||pointer)return;canvas.focus();pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);};
canvas.onpointermove=e=>{if(modal||pointer?.id!==e.pointerId)return;session.look(session.pose.yaw-(e.clientX-pointer.x)*.004);pitch=T.MathUtils.clamp(pitch-(e.clientY-pointer.y)*.004,-.8,.8);pointer.x=e.clientX;pointer.y=e.clientY;};
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>pointer=null);
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}resize();addEventListener('resize',resize);
renderer.setAnimationLoop(now=>{
 const dt=Math.min(.05,Math.max(0,(now-(last||now))/1000));last=now;
 if(!modal){
  let p=session.pose;session.look(p.yaw-input.look.x*dt*1.7);pitch=T.MathUtils.clamp(pitch-input.look.y*dt*1.3,-.8,.8);
  p=session.pose;const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+input.move.x;
  const z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+input.move.y;
  const speed=dt*3.5/Math.max(1,Math.hypot(x,z)),c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  session.move(p.x+(x*c+z*s)*speed,p.z);p=session.pose;session.move(p.x,p.z+(z*c-x*s)*speed);
 }
 const p=session.pose;camera.position.set(p.x,session.seat?session.seat.y:1.68,p.z);camera.rotation.set(pitch,p.yaw,0,'YXZ');
 const label=available();action.hidden=!label;if(action.textContent!==label)action.textContent=label;watch.hidden=!session.seat;
 if(sportButton)sportButton.hidden=session.zone!=='hall'||config.sports.length<2;
 title.textContent=config.name+' · '+(session.zone==='plaza'?'Public plaza':sport==='basketball'?'Basketball':'Hockey');
 weather(dt,camera,session.zone!=='plaza');
 renderer.render(scenes[session.zone],camera);
});
