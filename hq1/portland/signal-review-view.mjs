import * as T from '../../space/shared/three.module.js';
import {intersectionPhase,followingStep,controlledStopClearance} from '../../world/gameplay/intersection-control.mjs';
import {trafficModel,createVehicleFactory} from '../../world/gameplay/vehicle-models.mjs';
const $=id=>document.getElementById(id),stage=$('stage'),scene=new T.Scene();scene.background=new T.Color(0x23363d);scene.add(new T.HemisphereLight(0xe8f5ff,0x786e60,2.1));
const light=new T.DirectionalLight(0xffe8cf,2);light.position.set(10,40,20);scene.add(light);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));stage.append(renderer.domElement);
const camera=new T.PerspectiveCamera(48,1,.1,200000),root=new T.Group(),mapRoot=new T.Group();scene.add(root,mapRoot);
const factory=createVehicleFactory(T),target=new T.Vector3();let mode='demo',data=null,distance=140,last=0,seconds=0;
function box(x,y,z,w,h,d,color){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));m.position.set(x,y,z);root.add(m);return m;}
const approaches=[{axis:'ns',from:[3,95],to:[3,12],heading:Math.PI},{axis:'ew',from:[-95,3],to:[-12,3],heading:Math.PI/2}];
box(3,-.1,53.5,7,.2,83,0x414849);box(-53.5,-.1,3,83,.2,7,0x414849);
// The bounded approach ends before the conflict area; no intersection traversal.
box(3,.02,24,7,.04,.22,0xf3eee0);box(-24,.02,3,.22,.04,7,0xf3eee0);
const lamps={};
for(const [axis,x,z] of [['ns',8,24],['ew',-24,8]]){
 box(x,2.2,z,.2,4.4,.2,0x818b89);box(x,4.2,z,.5,1.2,.45,0x24282b);lamps[axis]={};
 for(const [i,k] of ['red','yellow','green'].entries()){const m=new T.Mesh(new T.SphereGeometry(.15,12,8),new T.MeshBasicMaterial({color:0x333333}));m.position.set(x,4.55-i*.35,z+.24);root.add(m);lamps[axis][k]=m;}
}
const agents=approaches.flatMap((lane,j)=>[0,1,2].map((_,i)=>{const model=trafficModel(j*3+i),mesh=factory(model,j*3+i);root.add(mesh);return {lane,model,mesh,offset:8+i*17,speed:0,waiting:false};}));
function position(a){const t=a.offset/83;a.mesh.position.set(a.lane.from[0]+(a.lane.to[0]-a.lane.from[0])*t,.02,a.lane.from[1]+(a.lane.to[1]-a.lane.from[1])*t);a.mesh.rotation.y=a.lane.heading;a.mesh.visible=!a.waiting&&a.offset>=a.model.length/2&&a.offset<=83-a.model.length/2;}
function tick(dt){seconds+=dt;const phase=intersectionPhase(seconds);const colors={red:0xff3322,yellow:0xffcb44,green:0x27dc66};for(const axis of ['ns','ew'])for(const k of Object.keys(colors))lamps[axis][k].material.color.set(phase[axis]===k?colors[k]:0x333333);
 for(const lane of approaches){
  const rows=agents.filter(a=>a.lane===lane).sort((a,b)=>b.offset-a.offset);
  for(const a of rows){
   if(a.waiting){if(!rows.some(q=>q!==a&&!q.waiting&&q.offset<14)){a.offset=3;a.speed=0;a.waiting=false;}position(a);continue;}
   const ahead=rows.filter(q=>q!==a&&!q.waiting&&q.offset>a.offset).map(q=>q.offset-a.offset-(q.model.length+a.model.length)/2-2);
   const stop=controlledStopClearance(a.offset,a.model.length,71,phase[lane.axis]);
   const m=followingStep({speed:a.speed,targetSpeed:7,frontClearance:Math.min(Infinity,...ahead),stopClearance:stop,dt});
   a.offset+=m.distance;a.speed=m.speed;if(a.offset>=83-a.model.length/2){a.waiting=true;a.speed=0;}position(a);
  }
 }
 $('status').textContent='SIMULATION ONLY · NS '+phase.ns+' / EW '+phase.ew+' · approaches terminate before intersection; no pedestrian release.';
}
function draw(){camera.position.set(target.x,distance,target.z+distance*(mode==='demo'?.65:.001));camera.lookAt(target);renderer.render(scene,camera);}
function fit(){target.set(0,0,0);if(mode==='map'){const b=new T.Box3().setFromObject(mapRoot);if(!b.isEmpty()){b.getCenter(target);const size=b.getSize(new T.Vector3());distance=Math.max(100,size.z,size.x/Math.max(.2,camera.aspect))*1.4;}}else{target.set(-35,0,35);distance=140;}draw();}
function setMode(v){mode=v;root.visible=v==='demo';mapRoot.visible=v==='map';if(v==='map')$('status').textContent=data.records.length+' source signal asset points · physical heads and phase control unverified.';fit();}
$('file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>20e6)throw Error('File too large');const d=JSON.parse(await f.text());if(d.type!=='HQ1SignalInventoryReview'||d.version!==1||d.reviewOnly!==true||d.projection!=='EPSG:32610'||!Array.isArray(d.records)||d.records.length>10000||d.records.some(r=>r.controlEnabled!==false||!Array.isArray(r.point)||r.point.length!==2||!r.point.every(Number.isFinite)))throw Error('Invalid signal inventory');for(const m of [...mapRoot.children]){m.geometry.dispose();m.material.dispose();mapRoot.remove(m);}mapRoot.add(new T.Points(new T.BufferGeometry().setFromPoints(d.records.map(r=>new T.Vector3(r.point[0],0,r.point[1]))),new T.PointsMaterial({color:0xf3cc70,size:6,sizeAttenuation:false})));data=d;$('map').disabled=false;setMode('map');}catch(err){$('status').textContent='Inventory unavailable: '+err.message;}};
$('map').onclick=()=>setMode('map');$('demo').onclick=()=>setMode('demo');$('fit').onclick=fit;
function resize(){const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();fit();}
new ResizeObserver(resize).observe(stage);resize();setMode('demo');renderer.setAnimationLoop(now=>{const dt=Math.min(.05,Math.max(0,(now-(last||now))/1000));last=now;if(mode==='demo')tick(dt);draw();});
