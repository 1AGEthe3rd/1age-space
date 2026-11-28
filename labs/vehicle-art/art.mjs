import * as T from '../../space/shared/three.module.js';
import {createSedanVisual} from '../../world/gameplay/sedan-visual.mjs';
const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.06,80);
const ambient=new T.HemisphereLight('#e6f4ff','#4c5b52',2.7);scene.add(ambient);
const sun=new T.DirectionalLight('#fff0d5',3.0);sun.position.set(-6,10,-5);scene.add(sun);
const rim=new T.DirectionalLight('#a2e4ef',1.1);rim.position.set(6,4,7);scene.add(rim);
const groundMaterial=new T.MeshStandardMaterial({color:'#788581',roughness:.87});
const ground=new T.Mesh(new T.PlaneGeometry(100,100),groundMaterial);ground.rotation.x=-Math.PI/2;scene.add(ground);
const model=createSedanVisual(scene,{color:'#376d72',driverSide:-1});
const car={x:0,y:0,z:0,heading:0,pitch:0,roll:0,steer:0,wheelSpin:0,suspension:[0,0,0,0]};
const shade=new T.Mesh(new T.CircleGeometry(1,64),new T.MeshBasicMaterial({color:'#182c32',transparent:true,opacity:.21,depthWrite:false}));shade.rotation.x=-Math.PI/2;shade.scale.set(1.23,2.25,1);shade.position.y=.008;scene.add(shade);
const profiles={day:{sky:'#b5cdd0',ambient:2.7,sun:3,rim:1.1,ground:'#788581',rough:.87,lights:false,wet:false},night:{sky:'#172a3a',ambient:.65,sun:.35,rim:2.1,ground:'#34444a',rough:.72,lights:true,wet:false},wet:{sky:'#849aab',ambient:1.9,sun:1.1,rim:1.35,ground:'#526669',rough:.25,lights:true,wet:true}};
let mode='day',view='front',renderer;
function update(){
 const p=profiles[mode];scene.background=new T.Color(p.sky);scene.fog=new T.Fog(p.sky,24,65);ambient.intensity=p.ambient;sun.intensity=p.sun;rim.intensity=p.rim;groundMaterial.color.set(p.ground);groundMaterial.roughness=p.rough;
 model.pose(car,{lights:p.lights,braking:view==='rear'&&p.lights,wet:p.wet});model.cockpit(view==='cockpit');
 if(view==='front'){camera.position.set(5.5,2.55,-6.7);camera.lookAt(0,.69,0);}
 else if(view==='rear'){camera.position.set(-5.5,2.45,6.7);camera.lookAt(0,.68,0);}
 else{camera.position.set(-.43,1.25,.05);camera.lookAt(-.16,1.04,-4);}
 camera.fov=view==='cockpit'?73:43;camera.updateProjectionMatrix();
 for(const el of document.querySelectorAll('[data-light]'))el.setAttribute('aria-pressed',String(el.dataset.light===mode));
 for(const el of document.querySelectorAll('[data-view]'))el.setAttribute('aria-pressed',String(el.dataset.view===view));
 renderer.render(scene,camera);
}
try{
 renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 document.querySelector('#district').append(renderer.domElement);
 function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;update();}addEventListener('resize',resize);
 document.querySelectorAll('[data-light]').forEach(b=>b.onclick=()=>{mode=b.dataset.light;update();});document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;update();});
 resize();document.querySelector('#status').hidden=true;
}catch(e){document.querySelector('#status').textContent='Visual review unavailable: '+String(e.message||e);}
