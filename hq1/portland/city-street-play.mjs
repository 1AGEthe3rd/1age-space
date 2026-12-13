import * as T from '../../space/shared/three.module.js';
import {streetTiles} from '../../world/geography/street-network.mjs';
import {streetSurface} from '../../world/geography/street-surface.mjs';
import {buildNorthLeftChefSite,nlcSite} from '../northleftchef-site.mjs';
import {buildFacade} from '../streetscape.mjs';
import {neighborhood,venueUrl} from '../venues.mjs';
const status=document.querySelector('#status');
try{
const r=await fetch('./data/portland-streets.json');
let data;
if(r.ok){data=await r.json();}
else {
 const {acquireCityStreets}=await import('./city-street-foundation.mjs');
 const bounds={geometry:'-122.669,45.534,-122.653,45.567',geometryType:'esriGeometryEnvelope',inSR:'4326',spatialRel:'esriSpatialRelIntersects'};
 data=await acquireCityStreets((url)=>{const scoped=new URL(url);for(const [key,value] of Object.entries(bounds))scoped.searchParams.set(key,value);return fetch(scoped);});
}
if(!Array.isArray(data.roads)||!data.roads.length||data.count!==data.roads.length)throw Error('Incomplete inventory');
const tiles=streetTiles(data.roads),scene=new T.Scene();scene.background=new T.Color(0x9cb2c4);scene.fog=new T.Fog(0x9cb2c4,200,750);
const camera=new T.PerspectiveCamera(65,innerWidth/innerHeight,.1,900),renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.append(renderer.domElement);
const material=new T.MeshBasicMaterial({color:0x444950,side:T.DoubleSide}),ground=new T.Mesh(new T.PlaneGeometry(1800,1800),new T.MeshBasicMaterial({color:0x788775}));ground.rotation.x=-Math.PI/2;ground.position.y=-.05;scene.add(ground);
const active=new Map(),keys=new Set();let x=0,z=0,yaw=0,drive=false;
const seed=data.roads.find(r=>r.name?.includes('MARTIN LUTHER KING')&&r.paths[0]?.length>1);if(seed)[x,z]=seed.paths[0][0];
let lastTile;
function stream(){const tile=Math.floor(x/256)+','+Math.floor(z/256);if(tile===lastTile)return;lastTile=tile;const tx=Math.floor(x/256),tz=Math.floor(z/256),wanted=new Set();for(let a=tx-2;a<=tx+2;a++)for(let b=tz-2;b<=tz+2;b++){const k=a+','+b;wanted.add(k);if(active.has(k)||!tiles.has(k))continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(streetSurface(tiles.get(k)).positions,3));const m=new T.Mesh(g,material);scene.add(m);active.set(k,m);}for(const [k,m] of active)if(!wanted.has(k)){scene.remove(m);m.geometry.dispose();active.delete(k);}ground.position.x=x;ground.position.z=z;}
const anchors=await fetch('./verified-venue-addresses.json').then(r=>{if(!r.ok)throw Error('Venue anchors unavailable');return r.json();});
const footprintData=await fetch('./verified-venue-footprints.json').then(r=>{if(!r.ok)throw Error('Venue footprints unavailable');return r.json();});
for(const venue of footprintData.venues)for(const footprint of venue.footprints)for(const polygon of footprint.polygons){
 const points=polygon[0].slice(0,-1).map(([x,z])=>new T.Vector2(x,-z));
 const shape=new T.Shape(points);
 for(const ring of polygon.slice(1))shape.holes.push(new T.Path(ring.slice(0,-1).map(([x,z])=>new T.Vector2(x,-z))));
 const geometry=new T.ShapeGeometry(shape);
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0xcea15c,side:T.DoubleSide}));
 mesh.rotation.x=-Math.PI/2;mesh.position.y=.03;scene.add(mesh);
}
const nlc=footprintData.venues.find(v=>v.id==='nlc');
const ring=nlc.footprints[0].polygons[0][0],xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
const facade=new T.Group();
const mat=color=>color?.isMaterial?color:new T.MeshBasicMaterial({color});
const box=(x,y,z,w,h,d,color,opts={})=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat(color));mesh.position.set(x,y,z);(opts.parent??facade).add(mesh);return mesh;};
const sign=(label,parent,x,y,z,w,opts={})=>{const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle=opts.background||'#30302b';ctx.fillRect(0,0,1024,128);ctx.fillStyle=opts.color||'#ffffff';ctx.font='bold 64px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,512,64,980);const mesh=new T.Mesh(new T.PlaneGeometry(w,w/8),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),side:T.DoubleSide}));mesh.position.set(x,y,z);parent.add(mesh);return mesh;};
buildNorthLeftChefSite({box,sign,scene:facade,material:(_type,color)=>mat(color)},{buildingOnly:true});
const sx=(Math.max(...xs)-Math.min(...xs))/nlcSite.width,sz=(Math.max(...zs)-Math.min(...zs))/nlcSite.depth;
facade.scale.set(sx,1,sz);facade.position.set((Math.min(...xs)+Math.max(...xs))/2-nlcSite.position.x*sx,0,(Math.min(...zs)+Math.max(...zs))/2-nlcSite.position.z*sz);scene.add(facade);scene.add(new T.HemisphereLight(0xffffff,0x777777,2));
const gym=footprintData.venues.find(v=>v.id==='nnb');
const gymRing=gym.footprints[0].polygons[0][0],gx=gymRing.map(p=>p[0]),gz=gymRing.map(p=>p[1]);
const originalGym=neighborhood.venues.find(v=>v.id==='hq1-nnb-gym');
const gymBox=(...args)=>{args[7]={...args[7],parent:args[7]?.parent??scene};return box(...args);};
buildFacade({box:gymBox,sign,scene,material:(_type,color)=>mat(color)},{
 ...originalGym,position:{x:(Math.min(...gx)+Math.max(...gx))/2,z:(Math.min(...gz)+Math.max(...gz))/2},
 appearance:{...originalGym.appearance,width:Math.max(...gz)-Math.min(...gz),depth:Math.max(...gx)-Math.min(...gx)}
});
// Keep the original facade meshes in their own scene group.
const venueBounds=[[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)],[Math.min(...gx),Math.max(...gx),Math.min(...gz),Math.max(...gz)]];
// Optional recovered municipal layers: keep the base street preview usable if unavailable.
let blockCollision=()=>false,approaches=null;
async function layer(name){const response=await fetch('./data/'+name+'.json');if(!response.ok)throw Error(name+' unavailable');return response.json();}
const layerResults=await Promise.allSettled([
 (async()=>{const data=await layer('nearby-buildings');const {buildBlocks}=await import('./nearby-blocks.mjs');blockCollision=buildBlocks(scene,data.buildings,footprintData.venues);})(),
 (async()=>{const data=await layer('venue-streets');const {buildApproaches}=await import('./venue-approaches.mjs');approaches=buildApproaches(scene,data,venueBounds,material);})()
]);
const missingLayers=layerResults.filter(r=>r.status==='rejected').length;
for(const result of layerResults)if(result.status==='rejected')console.warn('HQ1 optional layer:',result.reason);
function blocked(px,pz,radius){return blockCollision(px,pz,radius)||Boolean(approaches?.poleAt(px,pz,radius))||venueBounds.some(([l,r,t,b])=>px>l-radius&&px<r+radius&&pz>t-radius&&pz<b+radius);}
// Virtual door offsets from the authored models, not surveyed doorways.
const chef=neighborhood.venues.find(v=>v.id==='hq1-northleftchef');
const doors=chef.entrances.map(d=>({venue:chef,id:d.id,x:facade.position.x+d.x*sx,z:Math.min(...zs),yaw:Math.PI,range:d.range}));
doors.push({venue:originalGym,id:'gym',x:Math.max(...gx),z:(Math.min(...gz)+Math.max(...gz))/2,yaw:originalGym.orientation,range:originalGym.entrance.range});
const start=[x,z],picker=document.createElement('select'),enter=document.createElement('button');
picker.setAttribute('aria-label','Geographic review location');
for(const [id,label] of [['','Street start'],['nlc','NLC · Café'],['studio','NLC · Studio'],['nnb','NNB · Gym']])picker.add(new Option(label,id));
document.querySelector('header').append(picker);
enter.hidden=true;Object.assign(enter.style,{position:'fixed',bottom:'max(24px, env(safe-area-inset-bottom))',left:'50%',transform:'translateX(-50%)',zIndex:11});document.body.append(enter);
function arrive(id,exit=false){
 const door=doors.find(d=>d.id===({nlc:'cafe',studio:'studio',nnb:'gym'})[id]);
 if(door){const distance=exit?3.4:Math.max(1.2,door.range*.7);x=door.x+distance*Math.sin(door.yaw);z=door.z+distance*Math.cos(door.yaw);yaw=door.yaw+(exit?Math.PI:0);}
 else{[x,z]=start;yaw=0;}
 drive=false;keys.clear();document.querySelector('#mode').textContent='Walking';picker.value=id;stream();
}
picker.onchange=()=>arrive(picker.value);
const query=new URLSearchParams(location.search),requested=query.get('venue');
arrive(requested==='nlc'&&query.get('exit')==='studio'?'studio':requested,query.has('exit'));
function nearby(){return !drive&&doors.find(d=>Math.hypot(x-d.x,z-d.z)<=d.range);}
enter.onclick=()=>{const d=nearby();if(!d)return;if(location.origin!=='https://1age.space'){enter.textContent='Return requires 1age.space';return;}try{sessionStorage.setItem('hq1.geographicTrip',JSON.stringify({venue:d.venue.id,search:location.search}));}catch{enter.textContent='Enable session storage';return;}location.assign(venueUrl(d.venue,d.id));};
function distance(px,pz,s){const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],t=Math.max(0,Math.min(1,((px-s.a[0])*dx+(pz-s.a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(px-s.a[0]-t*dx,pz-s.a[1]-t*dz);}
function nearest(px,pz){let best=null,d=Infinity;const tx=Math.floor(px/256),tz=Math.floor(pz/256);for(let a=tx-1;a<=tx+1;a++)for(let b=tz-1;b<=tz+1;b++)for(const s of tiles.get(a+','+b)??[]){const n=distance(px,pz,s);if(n<d){d=n;best=s;}}return {best,d};}
addEventListener('keydown',e=>keys.add(e.code));addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());document.querySelector('#mode').onclick=()=>{drive=!drive;document.querySelector('#mode').textContent=drive?'Driving':'Walking';};
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(b.dataset.key);}
// Independent touch movement and camera pads; keyboard remains supported.
const axes={move:[0,0],look:[0,0]};
document.querySelector('nav').style.display='none';
for(const [kind,side] of [['move','left'],['look','right']]){
 const pad=document.createElement('div'),knob=document.createElement('div');
 pad.setAttribute('aria-label',kind==='move'?'Movement joystick':'Camera joystick');
 Object.assign(pad.style,{position:'fixed',[side]:'max(16px, env(safe-area-inset-'+side+'))',bottom:'max(16px, env(safe-area-inset-bottom))',width:'104px',height:'104px',border:'1px solid #ffffff66',borderRadius:'50%',background:'#10182088',touchAction:'none',zIndex:10});
 Object.assign(knob.style,{position:'absolute',left:'34px',top:'34px',width:'36px',height:'36px',borderRadius:'50%',background:'#ffffff99',pointerEvents:'none'});
 pad.append(knob);document.body.append(pad);
 let pointer=null;
 function move(e){if(e.pointerId!==pointer)return;const b=pad.getBoundingClientRect();let a=(e.clientX-b.left-b.width/2)/34,d=(e.clientY-b.top-b.height/2)/34;const m=Math.max(1,Math.hypot(a,d));a/=m;d/=m;axes[kind]=[a,d];knob.style.transform='translate('+a*34+'px,'+d*34+'px)';}
 function reset(){pointer=null;axes[kind]=[0,0];knob.style.transform='';}
 pad.onpointerdown=e=>{if(pointer!==null)return;pointer=e.pointerId;pad.setPointerCapture(pointer);move(e);};
 pad.onpointermove=move;pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===pointer)reset();};addEventListener('blur',reset);
}
// Compact geographic preview menu; existing venue and mode controls remain authoritative.
const hub=document.createElement('button'),panel=document.createElement('div');
hub.textContent='1AGE';hub.setAttribute('aria-expanded','false');hub.setAttribute('aria-label','Open 1AGE menu');
Object.assign(hub.style,{position:'fixed',bottom:'max(76px, calc(env(safe-area-inset-bottom) + 76px))',left:'50%',transform:'translateX(-50%)',zIndex:12,border:'1px solid #75ffb0',borderRadius:'50%',width:'54px',height:'54px',background:'#081b19e8',color:'#aaffcc',boxShadow:'0 0 18px #35ff9966'});
Object.assign(panel.style,{position:'fixed',bottom:'max(140px, calc(env(safe-area-inset-bottom) + 140px))',left:'50%',transform:'translateX(-50%)',zIndex:12,background:'#081b19ed',border:'1px solid #75ffb0',borderRadius:'12px',padding:'10px',color:'#aaffcc',maxWidth:'90vw'});
panel.hidden=true;panel.setAttribute('aria-label','HQ1 navigation');
function closeHub(){panel.hidden=true;hub.setAttribute('aria-expanded','false');}
hub.onclick=()=>{panel.hidden=!panel.hidden;hub.setAttribute('aria-expanded',String(!panel.hidden));};
for(const [label,action] of [['Walk / Drive',()=>document.querySelector('#mode').click()],['Street start',()=>arrive('')],['NLC Café',()=>arrive('nlc')],['NLC Studio',()=>arrive('studio')],['NNB Gym',()=>arrive('nnb')]]){const b=document.createElement('button');b.textContent=label;Object.assign(b.style,{display:'block',width:'100%',margin:'4px 0',padding:'8px',color:'inherit',background:'#142d29',border:'1px solid #477b66',borderRadius:'6px'});b.onclick=()=>{action();closeHub();hub.focus();};panel.append(b);}
document.body.append(hub,panel);
addEventListener('keydown',e=>{if(e.code==='Escape')closeHub();});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
let pitch=0,velocity=0,modeBefore=drive,buttonBefore=false;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const dead=v=>Math.abs(v??0)<.15?0:clamp(v,-1,1);
function gamepad(){const p=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected&&p.mapping==='standard');return p?{x:dead(p.axes[0]),y:dead(p.axes[1]),lookX:dead(p.axes[2]),lookY:dead(p.axes[3]),gas:p.buttons[7]?.value??0,brake:p.buttons[6]?.value??0,toggle:!!p.buttons[3]?.pressed}:{x:0,y:0,lookX:0,lookY:0,gas:0,brake:0,toggle:false};}
addEventListener('blur',()=>{velocity=0;});
let last=performance.now();
function frame(now){
 const dt=clamp((now-last)/1000,0,.05);last=now;
 const p=gamepad();
 if(p.toggle&&!buttonBefore&&document.hasFocus())document.querySelector('#mode').click();
 buttonBefore=p.toggle;
 if(modeBefore!==drive){velocity=0;pitch=0;modeBefore=drive;}
 const focused=document.hasFocus();
 const forward=focused?clamp((keys.has('ArrowUp')||keys.has('KeyW')?1:0)-(keys.has('ArrowDown')||keys.has('KeyS')?1:0)-axes.move[1]-p.y+(drive?p.gas-p.brake:0),-1,1):0;
 const side=focused?clamp(axes.move[0]+p.x+(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),-1,1):0;
 const turn=focused?clamp((keys.has('ArrowLeft')?1:0)-(keys.has('ArrowRight')?1:0)-axes.look[0]-p.lookX-(drive?side:0),-1,1):0;
 yaw+=turn*dt*(drive?1.35:1.8);
 pitch=clamp(pitch-(focused?axes.look[1]+p.lookY:0)*dt*1.5,-1.1,1.1);
 if(drive){const target=forward* (forward<0?4:12);const rate=p.brake>.15||!forward||velocity*target<0?9:4;velocity+=clamp(target-velocity,-rate*dt,rate*dt);}else velocity=forward*2.5;
 if(!focused)velocity=0;
 const lateral=drive?0:side*2.5;
 const nx=x+(-Math.sin(yaw)*velocity+Math.cos(yaw)*lateral)*dt,nz=z+(-Math.cos(yaw)*velocity-Math.sin(yaw)*lateral)*dt;
 if(!blocked(nx,nz,drive?1:.35)&&(!drive||approaches?.canDrive(nx,nz)||nearest(nx,nz).d<=3.1)){x=nx;z=nz;}else velocity=0;
 stream();camera.position.set(x,drive?3:1.7,z);camera.rotation.set(pitch,yaw,0,'YXZ');
 const n=nearest(x,z);status.textContent=(n.best?.name||'Unnamed street')+' | '+data.count+' source features | Flat review — not verified routing'+(missingLayers?' | '+missingLayers+' local layers unavailable':'');
 const door=nearby();enter.hidden=!door;if(door)enter.textContent='Enter '+(door.id==='gym'?'NNB Gym':door.id==='studio'?'NLC Studio':'NLC Café');
 renderer.render(scene,camera);requestAnimationFrame(frame);
}requestAnimationFrame(frame);
}catch(e){status.textContent=e.message;throw e;}
