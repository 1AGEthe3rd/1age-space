import * as T from '../../space/shared/three.module.js';
import {subscribeInput} from '../../space/shared/gamepad.mjs';
import {emptyInput} from '../../space/shared/gamepad-model.mjs';
import {compileFootprintTile,findSpawn,stepWalk} from '../../world/generation/footprints.mjs';
const $=id=>document.getElementById(id),panel=$('panel'),keys=new Set();
const tiles=Object.freeze({
 portland:{name:'Portland · geographic sample',url:new URL('../../space/data/buildings/portland-area.json',import.meta.url)},
 vancouver:{name:'Vancouver, WA · geographic sample',url:new URL('../../space/data/buildings/vancouver-wa-area.json',import.meta.url)}
});
let input=emptyInput(),world=null,spawn=null,position=null,group=null,yaw=0,pitch=0,overview=true,last=0,loadId=0;
const scene=new T.Scene();scene.background=new T.Color('#afcbd7');scene.fog=new T.Fog('#afcbd7',350,1500);
const camera=new T.PerspectiveCamera(65,1,.1,2500);
const light=new T.DirectionalLight('#fff3dc',2.2);light.position.set(-150,220,80);scene.add(light,new T.HemisphereLight('#f4f7ff','#788978',2));
let renderer;
function trace(path,ring){path.moveTo(ring[0][0],-ring[0][1]);for(const p of ring.slice(1))path.lineTo(p[0],-p[1]);path.closePath();}
function createScene(compiled){
 const g=new T.Group(),b=compiled.bounds,w=b.maxX-b.minX,d=b.maxZ-b.minZ;
 const ground=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({color:'#9da99a',roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.set((b.minX+b.maxX)/2,-.03,(b.minZ+b.maxZ)/2);g.add(ground);
 const wall=new T.MeshStandardMaterial({color:'#d1c4b1',roughness:.92}),roof=new T.MeshStandardMaterial({color:'#7b8b8c',roughness:.96});
 for(const f of compiled.buildings)for(const poly of f.polygons){
  const shape=new T.Shape();trace(shape,poly[0]);
  for(const ring of poly.slice(1)){const hole=new T.Path();trace(hole,ring);shape.holes.push(hole);}
  const geometry=new T.ExtrudeGeometry(shape,{depth:f.height,bevelEnabled:false,curveSegments:1});
  // Extrude material zero is top/bottom; material one is the side faces.
  const mesh=new T.Mesh(geometry,[roof,wall]);mesh.rotation.x=-Math.PI/2;g.add(mesh);
 }
 return g;
}
function dispose(g){const mats=new Set();g.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)mats.add(m);});for(const m of mats)m.dispose();}
function clearInput(){keys.clear();input=emptyInput();}
function reset(){if(!spawn)return;position={...spawn};yaw=0;pitch=0;clearInput();}
function setOverview(value){overview=value;$('view').setAttribute('aria-pressed',String(overview));clearInput();}
async function load(id){
 if(!Object.hasOwn(tiles,id))return;
 const request=++loadId,tile=tiles[id];$('status').hidden=false;$('status').textContent='Loading geographic tile…';
 try{
  const res=await fetch(tile.url);if(!res.ok)throw Error('Tile unavailable');
  const raw=await res.json(),compiled=compileFootprintTile(raw),nextSpawn=findSpawn(compiled);
  if(request!==loadId)return;
  const next=createScene(compiled);
  if(group){scene.remove(group);dispose(group);}
  group=next;scene.add(group);world=compiled;spawn=nextSpawn;reset();setOverview(true);
  $('location').textContent=tile.name;$('coverage').textContent=compiled.buildings.length+' source footprints · incomplete sample';
  $('status').hidden=true;$('tile').value=id;
 }catch(e){if(request===loadId){$('status').hidden=false;$('status').textContent='Geographic tile unavailable. '+(world?'Previous scene retained.':'Try another sample.');}}
}
$('menu').onclick=()=>{clearInput();panel.showModal();};$('close').onclick=()=>panel.close();
panel.addEventListener('close',clearInput);
$('tile').onchange=()=>{void load($('tile').value);panel.close();};
$('reset').onclick=reset;$('view').onclick=()=>setOverview(!overview);
try{
 renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 const canvas=renderer.domElement;canvas.tabIndex=0;$('district').append(canvas);
 function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}resize();addEventListener('resize',resize);
 subscribeInput(v=>input=v);
 addEventListener('keydown',e=>{if(panel.open||e.target?.matches('input,select,button,a'))return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys.add(e.code);}});
 addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
 let pointer=null,px=0,py=0;
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0||overview)return;pointer=e.pointerId;px=e.clientX;py=e.clientY;canvas.focus();canvas.setPointerCapture(pointer);});
 canvas.addEventListener('pointermove',e=>{if(pointer!==e.pointerId||overview||panel.open)return;yaw-=(e.clientX-px)*.004;pitch=T.MathUtils.clamp(pitch-(e.clientY-py)*.004,-1,1);px=e.clientX;py=e.clientY;});
 canvas.addEventListener('lostpointercapture',()=>pointer=null);
 renderer.setAnimationLoop(now=>{
  const dt=Math.min(.05,Math.max(0,(now-(last||now))/1000));last=now;if(!world)return;
  if(overview){const b=world.bounds,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2,size=Math.max(b.maxX-b.minX,b.maxZ-b.minZ);camera.position.set(cx+size*.55,size*1.25,cz+size*.7);camera.lookAt(cx,0,cz);}
  else{
   if(!panel.open&&!document.hidden){
    yaw-=input.look.x*dt*1.8;pitch=T.MathUtils.clamp(pitch-input.look.y*dt*1.3,-1,1);
    const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+input.move.x,z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+input.move.y;
    const step=dt*3.5/Math.max(1,Math.hypot(x,z));position=stepWalk(world,position,step*(x*Math.cos(yaw)+z*Math.sin(yaw)),step*(z*Math.cos(yaw)-x*Math.sin(yaw)));
   }
   camera.position.set(position.x,1.68,position.z);camera.rotation.set(pitch,yaw,0,'YXZ');
  }
  renderer.render(scene,camera);
 });
 const initial=new URLSearchParams(location.search).get('tile');void load(Object.hasOwn(tiles,initial)?initial:'portland');
}catch(e){$('status').textContent='WebGL unavailable on this device.';}
