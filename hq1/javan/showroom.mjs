import * as T from '../../space/shared/three.module.js';
import {subscribeInput} from '../../space/shared/gamepad.mjs';
import {emptyInput} from '../../space/shared/gamepad-model.mjs';
import {javan,featuredInventory,inventorySearch,dealerURL} from '../../world/discovery/javan.mjs';
const $=id=>document.getElementById(id),keys=new Set();
const inventory=$('inventory-dialog'),detail=$('detail'),services=$('service-dialog');
function text(tag,value,parent){const e=document.createElement(tag);e.textContent=value;parent.append(e);return e;}
function link(label,url,parent){const safe=dealerURL(url);if(!safe)return;const a=text('a',label,parent);a.href=safe;a.target='_blank';a.rel='noopener noreferrer';}
let input=emptyInput(),nearest=null;
function clear(){keys.clear();input=emptyInput();}
function open(d){clear();for(const other of [inventory,detail,services])if(other!==d&&other.open)other.close();if(!d.open)d.showModal();}
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n);
function inspect(row){$('detail-title').textContent=row.name;const body=$('detail-body');body.replaceChildren();text('p',row.trim,body);text('p','Illustrative 3D category model · not an exact representation of this vehicle.',body);const dl=text('dl','',body);for(const [k,v] of [['Stock number',row.id],['Reference price',money(row.priceUSD)],['Mileage',row.miles.toLocaleString('en-US')+' mi'],['Transmission',row.transmission],['Drive',row.drive],['Engine',row.engine],['Seats',String(row.seats)],['Listed color',row.color]]){text('dt',k,dl);text('dd',v,dl);}text('p','Checked '+row.checkedAt+'. Confirm current price and availability directly with Javan.',body);link('View actual vehicle photos and listing',row.url,body);open(detail);}
function renderList(){const results=$('results');results.replaceChildren();for(const row of inventorySearch($('filter').value,$('category').value)){const a=text('article','',results);text('h3',row.name,a);text('p',row.trim+' · '+money(row.priceUSD)+' reference price',a);const b=text('button','Inspect '+row.name,a);b.onclick=()=>inspect(row);link('Official photos',row.url,a);}if(!results.childElementCount)text('p','No matching featured vehicles.',results);}
$('inventory').onclick=()=>{renderList();open(inventory);};$('filter').oninput=renderList;$('category').onchange=renderList;
$('services').onclick=()=>{const b=$('service-body');b.replaceChildren();text('p',javan.address,b);text('p',javan.hours+' · '+javan.phone+' · '+javan.email,b);text('p','Independent preview. No authorization, dealership transaction or reservation is offered through 1AGE.',b);for(const [label,url] of [['Contact / appointment',javan.contact],['Request catalog',javan.catalog],['Find me a vehicle',javan.sourcing],['Build and upgrades',javan.service],['Official website',javan.website]])link(label,url,b);open(services);};
for(const [id,d] of [['close-inventory',inventory],['close-detail',detail],['close-services',services]]){$(id).onclick=()=>d.close();d.addEventListener('close',clear);}
$('near').onclick=()=>{if(nearest)inspect(nearest.row);};
try{
 const scene=new T.Scene();scene.background=new T.Color('#a8bfc4');
 const camera=new T.PerspectiveCamera(68,1,.08,90),renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;$('district').append(renderer.domElement);
 const unit=new T.BoxGeometry(),mats=new Map(),displays=[];
 function mat(c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.68}));return mats.get(c);}
 function box(x,y,z,w,h,d,c,parent=scene){const o=new T.Mesh(unit,mat(c));o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o;}
 function sign(label,x,y,z,width){const c=Object.assign(document.createElement('canvas'),{width:1024,height:180}),ctx=c.getContext('2d');ctx.fillStyle='#132c33';ctx.fillRect(0,0,1024,180);ctx.fillStyle='#bfe7da';ctx.font='600 66px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,512,90,950);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(width,width*180/1024),new T.MeshBasicMaterial({map:tex}));o.position.set(x,y,z);scene.add(o);}
 scene.add(new T.HemisphereLight('#edf7ff','#6e766d',2.5));const sun=new T.DirectionalLight('#fff0d9',2.8);sun.position.set(-8,14,8);scene.add(sun);
 box(0,-.10,0,24,.2,30,'#727c79');box(0,5.2,0,24,.2,30,'#2f4047');box(0,2.6,-14.9,24,5.2,.2,'#bec3b8');for(const x of [-11.9,11.9])box(x,2.6,0,.2,5.2,30,'#c7ccc3');
 for(const x of [-8,0,8])box(x,5.04,0,3.6,.07,25,'#e8ecdf');
 for(let z=-12;z<=12;z+=4)box(0,.016,z,.12,.022,2.5,'#d9cda8');
 sign('JAVAN IMPORTS  /  INDEPENDENT CONCEPT',0,3.75,-14.73,13);
 sign('JAPANESE IMPORTS',0,2.95,-14.71,7);
 // Original illustrative category silhouettes, not replicas or exact stock geometry.
 const tire=new T.CylinderGeometry(.38,.38,.23,20),rim=new T.CylinderGeometry(.23,.23,.24,16);
 const positions=[[-5.8,-5.8],[5.8,-5.8],[-5.8,5.0],[5.8,5.0]];
 for(let i=0;i<featuredInventory.length;i++){
  const row=featuredInventory[i],[x,z]=positions[i],g=new T.Group();g.position.set(x,.16,z);scene.add(g);
  box(x,.075,z,5,.15,6.4,'#4b605c');
  const h=row.model==='highroof'?1.98:row.model==='van'?1.76:row.model==='wagon'?1.43:1.55;
  const truck=row.model==='truck',wagon=row.model==='wagon';
  box(0,.70,0,1.83,.63,4.22,row.displayColor,g);
  if(truck){box(0,1.35,-1.15,1.78,.95,1.72,row.displayColor,g);box(0,1.48,-2.02,1.52,.48,.035,'#415c67',g);box(0,1.01,.98,1.84,.16,2.10,'#8f9995',g);for(const s of [-1,1])box(s*.86,1.18,.98,.09,.25,2.1,'#c4c9c5',g);}
  else{box(0,h-.45,wagon?.36:.08,1.72,.75,wagon?2.60:3.72,row.displayColor,g);box(0,h-.37,wagon?-1.0:-1.79,1.47,.46,.04,'#415c67',g);for(const s of [-1,1])for(const dz of [-.65,.46,1.25])box(s*.874,h-.37,dz,.025,.46,.63,'#415c67',g);box(0,h-.03,wagon?.40:.08,1.77,.12,wagon?2.68:3.8,row.displayColor,g);if(row.model==='highroof')box(0,h+.09,.3,1.38,.15,2.7,'#d8dbd0',g);}
  for(const s of [-1,1])for(const dz of [-1.35,1.35]){const w=new T.Mesh(tire,mat('#232a2a'));w.rotation.z=Math.PI/2;w.position.set(s*.83,.36,dz);g.add(w);const hub=new T.Mesh(rim,mat('#a2aaa7'));hub.rotation.z=Math.PI/2;hub.position.set(s*.835,.36,dz);g.add(hub);}
  for(const s of [-1,1]){box(s*.63,.88,-2.12,.34,.15,.05,'#e4e2bf',g);box(s*.64,.81,2.12,.29,.14,.05,'#a44246',g);}
  sign(row.name,x,2.6,z-3.3,4.7);displays.push({x,z,row,group:g});
 }
 // Welcome / service counter, separate from browsing aisle.
 box(0,.58,-12,5.2,1.16,1.35,'#3c5557');sign('VISIT · CATALOG · SOURCING',0,1.8,-12.7,5.4);
 camera.position.set(0,1.68,12.4);let yaw=0,pitch=0,last=0,drag=null;
 const modal=()=>!!document.querySelector('dialog[open]');
 function walkable(x,z){return Math.abs(x)<11.4&&Math.abs(z)<14.3&&!displays.some(p=>Math.abs(x-p.x)<1.28&&Math.abs(z-p.z)<2.5)&&!(Math.abs(x)<2.9&&Math.abs(z+12)<1.05);}
 function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}resize();addEventListener('resize',resize);
 subscribeInput(v=>input=v);
 addEventListener('keydown',e=>{if(modal()||e.target?.matches('input,select,button,a'))return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys.add(e.code);}if(e.code==='KeyE'&&!e.repeat&&nearest)inspect(nearest.row);});
 addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 const canvas=renderer.domElement;canvas.tabIndex=0;
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;canvas.focus({preventScroll:true});drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId||modal())return;yaw-=(e.clientX-drag.x)*.004;pitch=T.MathUtils.clamp(pitch-(e.clientY-drag.y)*.004,-.9,.9);drag.x=e.clientX;drag.y=e.clientY;});
 const ray=new T.Raycaster();
 canvas.addEventListener('pointerup',e=>{if(drag?.id!==e.pointerId)return;const tap=Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<7;drag=null;if(!tap)return;const rect=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);const hits=displays.map(p=>({p,h:ray.intersectObject(p.group,true)[0]})).filter(v=>v.h&&v.h.distance<8).sort((a,b)=>a.h.distance-b.h.distance);if(hits.length)inspect(hits[0].p.row);});canvas.addEventListener('lostpointercapture',()=>drag=null);
 renderer.setAnimationLoop(now=>{const dt=Math.min(.05,(now-(last||now))/1000);last=now;if(!modal()&&!document.hidden){
 const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+input.move.x,z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+input.move.y,d=dt*4/Math.max(1,Math.hypot(x,z));
 const nx=camera.position.x+d*(Math.cos(yaw)*x+Math.sin(yaw)*z),nz=camera.position.z+d*(Math.cos(yaw)*z-Math.sin(yaw)*x);if(walkable(nx,camera.position.z))camera.position.x=nx;if(walkable(camera.position.x,nz))camera.position.z=nz;
 yaw-=input.look.x*dt*1.8;pitch=T.MathUtils.clamp(pitch-input.look.y*dt*1.3,-.9,.9);}
 camera.rotation.set(pitch,yaw,0,'YXZ');nearest=displays.map(p=>({p,d:Math.hypot(camera.position.x-p.x,camera.position.z-p.z)})).filter(p=>p.d<3.8).sort((a,b)=>a.d-b.d)[0]?.p||null;$('near').hidden=!nearest;$('near').textContent=nearest?'Inspect '+nearest.row.name:'Inspect vehicle';renderer.render(scene,camera);});
 $('status').hidden=true;
}catch{$('status').textContent='3D unavailable · inventory and services still accessible.';}
