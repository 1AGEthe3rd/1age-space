import * as T from '../../space/shared/three.module.js';
import {buildPropertyMesh} from './buildings.mjs';
import {buildReviewRoads} from '../region-review/road-mesh.mjs';
import {buildLocalStreets} from './local-streets.mjs';
import {collegeParkSignals} from './college-park-signals.mjs';
const $=id=>document.getElementById(id);
try{
 const requested=new URLSearchParams(location.search).get('area'),area=['woodbridge','college-park'].includes(requested)?requested:'woodbridge';$('area').value=area;$('area').onchange=()=>{location.search=new URLSearchParams({area:$('area').value}).toString();};
 const response=await fetch('./'+area+'.json');if(!response.ok)throw Error('Review data unavailable');const data=await response.json();
 $('title').textContent=data.title+' · Geographic review';
 const scene=new T.Scene();scene.background=new T.Color('#b8cbd9');const camera=new T.PerspectiveCamera(48,innerWidth/innerHeight,1,7000),renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);$('view').appendChild(renderer.domElement);
 const group=new T.Group(),labels=new T.Group();scene.add(group,labels,new T.HemisphereLight('#f5f6fd','#66735d',2.2));
 const sun=new T.DirectionalLight('#fff3d8',2);sun.position.set(250,800,450);scene.add(sun);
 for(const b of data.buildings){const mesh=buildPropertyMesh(T,b);if(!mesh)continue;group.add(mesh);if(b.use!=='commercial'||!b.name)continue;
 const bounds=new T.Box3().setFromObject(mesh),center=bounds.getCenter(new T.Vector3()),c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle='#172a35';ctx.fillRect(0,0,512,96);ctx.font='bold 27px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(b.name,256,58,490);const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}));sp.position.set(center.x,bounds.max.y+10,center.z);sp.scale.set(82,15,1);labels.add(sp);}
 const roadGroup=buildReviewRoads(T,{roads:Array.isArray(data.roads)?data.roads:[]});scene.add(roadGroup);const localGroup=buildLocalStreets(T,data);scene.add(localGroup);
 const signalGroup=new T.Group();if(area==='college-park'){const geometry=new T.CylinderGeometry(2.2,2.2,12,10),material=new T.MeshBasicMaterial({color:'#d99c39'});for(const [id,x,z] of collegeParkSignals){const m=new T.Mesh(geometry,material);m.position.set(x-data.origin[0],6,z-data.origin[1]);m.userData={osmId:id,phaseStatus:'unknown'};signalGroup.add(m);}}scene.add(signalGroup);
 const bounds=new T.Box3().setFromObject(group);if(roadGroup.children.length)bounds.union(new T.Box3().setFromObject(roadGroup));if(localGroup.children.length)bounds.union(new T.Box3().setFromObject(localGroup));if(signalGroup.children.length)bounds.union(new T.Box3().setFromObject(signalGroup));const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());const ground=new T.Mesh(new T.PlaneGeometry(size.x+100,size.z+100),new T.MeshStandardMaterial({color:'#78876e'}));ground.rotation.x=-Math.PI/2;ground.position.set(center.x,-.05,center.z);scene.add(ground);
 const initial=Math.min(2600,Math.max(500,Math.max(size.x,size.z)*1.25));$('zoom').value=initial;
 const summary=data.buildings.length+' rendered records / '+data.acquired+' acquired · '+(data.roads?.length||0)+ ' mapped highway pieces · '+(data.localRoads?.length||0)+' local road pieces · '+(data.parking?.length||0)+ ' parking surfaces · '+signalGroup.children.length+' mapped signal nodes · source artifact '+data.artifact;$('info').textContent=summary;
 function draw(){const a=+$('heading').value*Math.PI/180,d=+$('zoom').value;labels.visible=$('labels').checked;roadGroup.visible=$('roads').checked;localGroup.visible=$('local').checked;signalGroup.visible=$('signals').checked;camera.position.set(center.x+Math.sin(a)*d*.62,d*.78,center.z+Math.cos(a)*d*.62);camera.lookAt(center.x,0,center.z);renderer.render(scene,camera);renderer.domElement.dataset.rendered='true';}
 for(const id of ['heading','zoom','labels','roads','local','signals'])$(id).oninput=draw;
 renderer.domElement.addEventListener('pointerup',e=>{const r=renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);const hit=ray.intersectObjects(group.children,false)[0];if(!hit){$('info').textContent=summary;return;}const m=hit.object.userData;$('info').textContent=(m.name||m.use)+' · OSM way '+m.osmId+' · '+m.height.meters.toFixed(1)+' m ('+m.height.basis+')';});
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);draw();});draw();
}catch(e){$('info').textContent=e.message;}
