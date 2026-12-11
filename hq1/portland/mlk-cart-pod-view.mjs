import * as T from '../../space/shared/three.module.js';
import {subscribeInput} from '../../space/shared/gamepad.mjs';
import {emptyInput} from '../../space/shared/gamepad-model.mjs';
import {cartLayout} from './mlk-commercial.mjs';
const $=id=>document.getElementById(id),id=new URLSearchParams(location.search).get('pod'),layout=cartLayout(id);
if(!layout){$('pod-status').textContent='Unknown site. Return to NE MLK.';$('pod-source').disabled=true;}
else{
 const {pod,carts,seats,bounds}=layout;
 $('pod-name').textContent=pod.name;
 $('pod-status').textContent=pod.address+' · '+pod.count+' carts listed · original virtual layout, not surveyed';
 $('pod-return').href='./mlk-corridor.html?place='+encodeURIComponent(id);
 const section=$('pod-sources'),append=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;section.append(e);return e;};
 append('p','Public sources identify the pod and selected vendors. Exact cart positions, operating status, menus, and site geometry are not verified.');
 const link=(name,url)=>{const a=append('a',name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';append('p','');};
 link(pod.name+' · published site listing',pod.source);
 for(const vendor of pod.vendors)link(vendor.name+' · public reference',vendor.source);
 $('pod-source').onclick=()=>$('pod-info').showModal();$('pod-close').onclick=()=>$('pod-info').close();
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));$('district').append(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color('#b7c8ce');scene.fog=new T.Fog('#b7c8ce',35,95);scene.add(new T.HemisphereLight('#fff2dc','#777e79',2.5));const sun=new T.DirectionalLight('#fff2d9',2.25);sun.position.set(12,18,8);scene.add(sun);
 const camera=new T.PerspectiveCamera(65,1,.08,110),cube=new T.BoxGeometry(),mat=new Map(),obstacles=[];
 function box(x,y,z,w,h,d,color){if(!mat.has(color))mat.set(color,new T.MeshStandardMaterial({color,roughness:.74}));const m=new T.Mesh(cube,mat.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);scene.add(m);return m;}
 function solid(x,y,z,w,h,d,color){box(x,y,z,w,h,d,color);obstacles.push({x,z,w,d});}
 box(0,-.08,.5,20,.16,23,'#767c79');box(0,.015,.5,9,.03,22,'#b4aaa0');
 for(const [i,c] of carts.entries()){
  const {x,z,w,d,facing}=c,color=['#9badae','#b4a57c','#a9b2a6','#a58c7e'][i%4];
  solid(x,1.38,z,w,2.56,d,color);
  box(x,2.72,z,w+.13,.13,d+.12,'#485451');
  const face=x+facing*(w/2+.03);
  box(face,1.83,z,.06,1.03,2.4,'#35494b');box(face+facing*.12,1.23,z,.35,.12,2.58,'#b1b4ac');
  box(face+facing*.16,2.40,z,.38,.1,2.64,'#d9d7bd');box(face+facing*.1,1.82,z+1.08,.07,.92,.08,'#d2d7cc');
  box(face+facing*.035,.68,z,.055,.57,2.3,'#546661');
  for(const zz of [z-1.25,z+1.25])box(x-facing*(w/2-.1),.33,zz,.32,.60,.62,'#293131');
  // No invented vendor assignment: anonymous shells in the review layout only.
 }
 for(const s of seats){
  solid(s.x,.74,s.z,1.5,.12,.82,'#997e60');box(s.x,.37,s.z,.12,.74,.65,'#3c4e4a');
  for(const a of [-1,1])solid(s.x,.43,s.z+a*.83,1.5,.13,.35,'#997e60');
 }
 if(pod.coveredSeating===true){
  // Source confirms covered seating; structure form, extent and position are illustrative.
  for(const x of [-2.2,2.2])for(const z of [-6.7,6.7])solid(x,1.5,z,.12,3,.12,'#4c5753');
  box(0,3.05,0,4.65,.14,14.1,'#6c7771');
 }
 for(const x of [-9.4,9.4])for(const z of [-9.8,10.5]){box(x,2.1,z,.11,4.2,.11,'#46554e');box(x,4.16,z,.35,.14,.35,'#e7d6a4');}
 const keys=new Set(),canvas=renderer.domElement;canvas.tabIndex=0;let input=emptyInput(),x=0,z=10.4,yaw=0,pitch=0,last=0,drag=null;
 const reset=()=>{keys.clear();input=emptyInput();drag=null;};subscribeInput(v=>input=v);
 addEventListener('keydown',e=>{if($('pod-info').open||e.target.closest?.('a,button,input'))return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys.add(e.code);}});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',reset);$('pod-info').addEventListener('close',reset);
 canvas.onpointerdown=e=>{if(e.button!==0)return;canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};};
 canvas.onpointermove=e=>{if(drag?.id!==e.pointerId)return;yaw-=(e.clientX-drag.x)*.004;pitch-=(e.clientY-drag.y)*.004;drag.x=e.clientX;drag.y=e.clientY;};canvas.onlostpointercapture=()=>drag=null;
 function clear(a,b){return a>bounds.minX+.34&&a<bounds.maxX-.34&&b>bounds.minZ+.34&&b<bounds.maxZ-.34&&!obstacles.some(o=>Math.abs(a-o.x)<o.w/2+.34&&Math.abs(b-o.z)<o.d/2+.34);}
 function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}resize();addEventListener('resize',resize);
 renderer.setAnimationLoop(now=>{const dt=Math.min(.05,Math.max(0,(now-(last||now))/1000));last=now;
 if(!$('pod-info').open){const a=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+input.move.x,b=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+input.move.y;
 const speed=3.4*dt/Math.max(1,Math.hypot(a,b)),nx=x+(Math.cos(yaw)*a+Math.sin(yaw)*b)*speed,nz=z+(-Math.sin(yaw)*a+Math.cos(yaw)*b)*speed;if(clear(nx,z))x=nx;if(clear(x,nz))z=nz;
 yaw-=input.look.x*dt*1.65;pitch=T.MathUtils.clamp(pitch-input.look.y*dt*1.3,-.75,.75);}
 camera.position.set(x,1.75,z);camera.rotation.set(pitch,yaw,0,'YXZ');canvas.dataset.x=String(x);canvas.dataset.z=String(z);canvas.dataset.cartCount=String(carts.length);renderer.render(scene,camera);
 });
}
