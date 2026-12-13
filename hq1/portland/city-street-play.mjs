import * as T from '../../space/shared/three.module.js';
import {streetTiles} from '../../world/geography/street-network.mjs';
import {streetSurface} from '../../world/geography/street-surface.mjs';
import {buildNorthLeftChefSite,nlcSite} from '../northleftchef-site.mjs';
import {buildFacade} from '../streetscape.mjs';
import {neighborhood} from '../venues.mjs';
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
buildFacade({box,sign,scene,material:(_type,color)=>mat(color)},{
 ...originalGym,position:{x:(Math.min(...gx)+Math.max(...gx))/2,z:(Math.min(...gz)+Math.max(...gz))/2},
 appearance:{...originalGym.appearance,width:Math.max(...gz)-Math.min(...gz),depth:Math.max(...gx)-Math.min(...gx)}
});
// Keep the original facade meshes in their own scene group.
const venueBounds=[[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)],[Math.min(...gx),Math.max(...gx),Math.min(...gz),Math.max(...gz)]];
function blocked(px,pz,radius){return venueBounds.some(([l,r,t,b])=>px>l-radius&&px<r+radius&&pz>t-radius&&pz<b+radius);}
const picker=document.createElement('select');picker.setAttribute('aria-label','Geographic review location');
for(const [id,label] of [['','Street start'],['nlc','NLC address review'],['nnb','NNB address review']]){const option=document.createElement('option');option.value=id;option.textContent=label;picker.append(option);}
document.querySelector('header').append(picker);
picker.onchange=()=>{const a=anchors.venues.find(v=>v.id===picker.value);if(!a)return;const v=footprintData.venues.find(v=>v.id===a.id);const points=v.footprints.flatMap(f=>f.polygons.flatMap(p=>p[0]));const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);x=a.id==='nlc'?(Math.min(...xs)+Math.max(...xs))/2:Math.max(...xs)+3;z=a.id==='nlc'?Math.min(...zs)-3:(Math.min(...zs)+Math.max(...zs))/2;drive=false;yaw=a.id==='nlc'?Math.PI:Math.PI/2;keys.clear();document.querySelector('#mode').textContent='Walking';stream();};
const requested=new URLSearchParams(location.search).get('venue');if(anchors.venues.some(v=>v.id===requested)){picker.value=requested;picker.onchange();}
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
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
let last=performance.now();function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;yaw+=((keys.has('ArrowLeft')?1:0)-(keys.has('ArrowRight')?1:0)-axes.look[0])*dt*1.8;const speed=((keys.has('ArrowUp')?1:0)-(keys.has('ArrowDown')?1:0)-axes.move[1])*(drive?12:2.5);const lateral=drive?0:axes.move[0]*2.5;const nx=x+(-Math.sin(yaw)*speed+Math.cos(yaw)*lateral)*dt,nz=z+(-Math.cos(yaw)*speed-Math.sin(yaw)*lateral)*dt;if(!blocked(nx,nz,drive?1:.35)&&(!drive||nearest(nx,nz).d<=3.1)){x=nx;z=nz;}stream();camera.position.set(x,drive?3:1.7,z);camera.rotation.set(0,yaw,0);const n=nearest(x,z);status.textContent=(n.best?.name||'Unnamed street')+' | '+data.count+' source features | Flat review — not verified routing';renderer.render(scene,camera);requestAnimationFrame(frame);}requestAnimationFrame(frame);
}catch(e){status.textContent=e.message;throw e;}
