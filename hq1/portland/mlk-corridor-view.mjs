import {geographicArrival,geographicVenues} from './venue-geography.mjs';
import {trainingRoleForPlace} from './employment-preview.mjs';
import {mountTraining} from './employment-ui.mjs';
import {nearbyWork,driveStep} from './living-economy.mjs';
import {continuityAudit,excludedGradeAudit} from './corridor-continuity-audit.mjs';
import {joinRing,roadBends} from './corridor-joins.mjs';
import {corridorReference,corridorReturn,corridorTopology} from './corridor-connection.mjs';
import {residentialProfile,roofPlan,facadeFaces,neighborhoodStops} from './mlk-residential-detail.mjs';
import {commercialProfile,cartPods} from './mlk-commercial.mjs';
import * as T from '../../space/shared/three.module.js';
import {subscribeInput} from '../../space/shared/gamepad.mjs';
import {emptyInput} from '../../space/shared/gamepad-model.mjs';
import {createWorldMap} from '../../world/gameplay/world-map.mjs';
import {corridorRuntime,corridorMapLayer,groundRoadWidth,sidewalkPreview,walkEyeHeight,simulatedSignalPhase,nearbyLightSites,corridorLighting,localActivityRoutes,advanceAmbientActors} from './mlk-corridor-runtime.mjs';
import {distanceToSegment} from './mlk-corridor-data.mjs';
const $=id=>document.getElementById(id),status=$('corridor-status'),select=$('corridor-places');
const neutral=()=>emptyInput();
try{
 const response=await fetch('./data/mlk-corridor.json');if(!response.ok)throw Error('Source bundle unavailable');
 const data=await response.json(),world=corridorRuntime(data),topology=corridorTopology(data.roads),params=new URLSearchParams(location.search);
 document.querySelector('header a').href=corridorReturn(location.search);
 const coverage=document.createElement('button');coverage.id='corridor-coverage';coverage.textContent='Coverage';coverage.style.pointerEvents='auto';document.querySelector('header').append(coverage);
 const report=document.createElement('dialog');report.id='corridor-coverage-report';report.style.cssText='max-width:min(86vw,400px);max-height:70dvh;overflow:auto;background:#102a28;color:#e7f3e8;border:1px solid #71958a;padding:18px;border-radius:10px';const heading=document.createElement('h2');heading.textContent='NE MLK source coverage';report.append(heading);
 const note=document.createElement('p');note.textContent=topology.components.length+' separate ground-level centerline components. These are not verified pedestrian routes. Grade-separated or unresolved connections are not joined.';report.append(note);for(const [i,c] of topology.components.entries()){const row=document.createElement('p');row.textContent='Component '+(i+1)+' · '+c.roadIds.length+' road records · '+(c.meters/1000).toFixed(2)+' km of centerline';report.append(row);}const close=document.createElement('button');close.textContent='Close coverage';close.onclick=()=>report.close();report.append(close);document.body.append(report);coverage.onclick=()=>{reset();report.showModal();};report.addEventListener('close',()=>reset());
 const detail=document.createElement('p');detail.textContent=world.network.joins.length+' coincident same-node junctions · '+world.network.networkMlkComponents.length+' MLK groups across adjacent ground-level roads · '+world.network.unresolved.length+' discordant node clusters · '+world.network.missing.length+' roads with incomplete endpoint evidence. Not a pedestrian route certification.';report.insertBefore(detail,close);
 const audit=continuityAudit(data.roads,world.network),auditSummary=document.createElement('p');auditSummary.id='corridor-gap-summary';
 auditSummary.textContent=audit.candidates.length+' nearby cross-component endpoint candidates within '+audit.candidateRadius+' m. Review only; no speculative connections. Distant or mid-segment gaps need separate review.';report.insertBefore(auditSummary,close);
 const grade=excludedGradeAudit(data.roads,world.network),gradeSummary=document.createElement('p');gradeSummary.id='corridor-grade-summary';gradeSummary.textContent=grade.excluded.length+' excluded MLK grade records · '+grade.possibleMultiGroupRecords.length+' records contact multiple ground groups. Elevation and access unverified.';report.insertBefore(gradeSummary,close);
 const walkSummary=document.createElement('p');walkSummary.id='corridor-walk-summary';walkSummary.textContent=data.sidewalks.length+' source sidewalk records · '+(data.crosswalks?.length??0)+' source crosswalk line records on map. Sidewalk thickness illustrative; paint layout, curb ramps and accessibility unverified.';report.insertBefore(walkSummary,close);
 const infra=document.createElement('p');infra.id='corridor-infrastructure-summary';infra.textContent=(data.signals?.length??0)+' source signal locations · '+(data.ramps?.length??0)+' source curb ramp locations · '+world.wayfinding.length+' illustrative street-name sign positions. Zoom map for blue signals and green ramps. No verified signal timing or ramp grade.';report.insertBefore(infra,close);
 const demo=document.createElement('p');demo.id='corridor-signal-demo-summary';demo.textContent=world.signalSites.length+' animated signal displays · '+world.rampPreviews.length+' sidewalk ramp inventory markers. Simulated phases only, not live traffic control or verified ramp geometry.';report.insertBefore(demo,close);
 const lightSummary=document.createElement('p');lightSummary.id='corridor-streetlight-summary';lightSummary.textContent=(data.streetlights?.length??0)+' source streetlight records · '+world.streetlightSites.length+' fixture previews at clear sidewalk points. Day/night preview; fixture heights and light output illustrative.';report.insertBefore(lightSummary,close);
 const activitySummary=document.createElement('p');activitySummary.id='corridor-activity-summary';activitySummary.textContent=world.activity.pedestrian.length+' local sidewalk movement segments · '+world.activity.vehicle.length+' local street movement segments. Ambient simulation: nearby signal-associated vehicles pause during non-green phases; actor spacing only. No real traffic, business schedules or linked route network.';report.insertBefore(activitySummary,close);
 const businessSummary=document.createElement('p');businessSummary.id='corridor-business-summary';businessSummary.textContent=world.businessRoutes.length+' source-supported sidewalk destination routines · '+(world.businessRoutes.map(r=>r.destination).join(', ')||'none with a covered local link')+'. Simulated three-second visits at public sidewalk points; no verified entrances, opening hours or real customer activity.';report.insertBefore(businessSummary,close);

 const markingSummary=document.createElement('p');markingSummary.id='corridor-marking-summary';markingSummary.textContent=world.crossingPreviews.length+' source records with modeled street marking previews. Line position from municipal inventory; width illustrative; grade, paint pattern and access unverified.';report.insertBefore(markingSummary,close);


 if(audit.candidates.length){const list=document.createElement('ol');list.id='corridor-gap-candidates';for(const c of audit.candidates.slice(0,5)){const li=document.createElement('li');li.textContent=c.meters.toFixed(2)+' m · road '+c.a.roadId+' / '+c.b.roadId+' · '+c.reason;list.append(li);}report.insertBefore(list,close);}

 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));$('district').append(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color('#becdd4');scene.fog=new T.Fog('#becdd4',75,230);
 const camera=new T.PerspectiveCamera(64,1,.1,300);
 const hemisphere=new T.HemisphereLight('#fff5df','#8a9290',2.15);scene.add(hemisphere);const sun=new T.DirectionalLight('#fff3d7',2.4);sun.position.set(25,35,10);scene.add(sun);
 const localLights=Array.from({length:4},()=>{const light=new T.PointLight('#ffe1ac',0,28,2);scene.add(light);return light;});
 const bulbMaterial=new T.MeshStandardMaterial({color:'#f4e6be',emissive:'#ffe4a8',emissiveIntensity:0});
 const lightingButton=document.createElement('button');lightingButton.id='corridor-lighting';lightingButton.style.pointerEvents='auto';document.querySelector('header').append(lightingButton);
 let lighting=corridorLighting(params.get('lighting'));
 function applyLighting(mode){lighting=corridorLighting(mode);scene.background.set(lighting.sky);scene.fog.color.set(lighting.sky);hemisphere.intensity=lighting.hemisphere;sun.intensity=lighting.sun;bulbMaterial.emissiveIntensity=lighting.emissive;lightingButton.textContent=lighting.mode==='night'?'Day':'Night';lightingButton.setAttribute('aria-label',lighting.mode==='night'?'Switch to daytime':'Switch to nighttime');renderer.domElement.dataset.lighting=lighting.mode;}
 applyLighting(lighting.mode);lightingButton.onclick=()=>{reset();applyLighting(lighting.mode==='night'?'day':'night');};

 const mats=new Map(),mat=(c)=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.86}));return mats.get(c);};
 const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(600,600),ground=new T.Mesh(plane,mat('#777d6d'));ground.rotation.x=-Math.PI/2;ground.position.y=-.065;scene.add(ground);
 const visible=new Map(),maxRadius=180;let tileKey='',yaw=0,pitch=0,position=null,eyeHeight=NaN,input=neutral(),pointer=null;
 const keys=new Set(),reset=()=>{keys.clear();input=neutral();pointer=null;};
 function box(parent,x,y,z,w,h,d,color,angle=0){const m=new T.Mesh(cube,mat(color));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.y=angle;parent.add(m);return m;}
 function shapeOf(poly,anchor){const make=(ring,C)=>{const path=new C();ring.forEach(([x,z],i)=>i?path.lineTo(x-anchor[0],-(z-anchor[1])):path.moveTo(x-anchor[0],-(z-anchor[1])));return path;};const shape=make(poly[0],T.Shape);shape.holes=poly.slice(1).map(r=>make(r,T.Path));return shape;}
 function shapeMesh(parent,poly,height,color,y){const a=poly[0][0],s=shapeOf(poly,a),g=height?new T.ExtrudeGeometry(s,{depth:height,bevelEnabled:false}):new T.ShapeGeometry(s);g.rotateX(-Math.PI/2);const mesh=new T.Mesh(g,mat(color));mesh.position.set(a[0],y,a[1]);parent.add(mesh);}
 function roadGroup(r){const g=new T.Group(),width=groundRoadWidth(r);
 for(const path of r.paths)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.05)continue;const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,h=Math.atan2(dx,dz);box(g,x,.012,z,width,.036,len+.03,'#4a4e50',h);
 if(r.mlk){for(const off of [-.13,.13])box(g,x+Math.cos(h)*off,.035,z-Math.sin(h)*off,.08,.008,len,'#c7a259',h);}}
 for(const bend of roadBends(r,width))shapeMesh(g,[joinRing(bend)],0,'#4a4e50',.031);
 return g;}
 function junctionGroup(j){const g=new T.Group();shapeMesh(g,[joinRing(j)],0,'#4a4e50',.033);return g;}
 // Batched marking meshes keep the original GIS line geometry, not an invented zebra pattern.
 function crossingGroup(r){const g=new T.Group(),batch=new T.InstancedMesh(cube,mat('#eee8d6'),r.segments.length),dummy=new T.Object3D();
 r.segments.forEach(([a,b],i)=>{const dx=b[0]-a[0],dz=b[1]-a[1];dummy.position.set((a[0]+b[0])/2,.047,(a[1]+b[1])/2);dummy.rotation.set(0,Math.atan2(dx,dz),0);dummy.scale.set(.15,.006,Math.hypot(dx,dz));dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);});batch.instanceMatrix.needsUpdate=true;g.add(batch);g.userData.crossing=true;return g;}
 function sidewalkGroup(r){const g=new T.Group();for(const p of r.polygons)shapeMesh(g,p,sidewalkPreview.top-sidewalkPreview.base,'#b9b6ac',sidewalkPreview.base);return g;}
 function sign(g,label,x,y,z,angle,width=5){const c=document.createElement('canvas');c.width=1024;c.height=160;const ctx=c.getContext('2d');ctx.fillStyle='#192e2b';ctx.fillRect(0,0,1024,160);ctx.strokeStyle='#d5bf8b';ctx.lineWidth=8;ctx.strokeRect(6,6,1012,148);ctx.fillStyle='#f7f1dc';ctx.font='bold 64px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,512,80,980);const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(width,width*.156),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=angle;g.add(m);}
 function streetSignGroup(r){const g=new T.Group(),[x,z]=r.point;box(g,x,1.55,z,.075,3.1,.075,'#8a9694');r.names.forEach((name,i)=>sign(g,name,x,2.7+i*.34,z,i*Math.PI/2,2.6));g.userData.wayfinding=true;return g;}
 function signalGroup(r){const g=new T.Group(),[x,z]=r.point;
 box(g,x,1.6,z,.11,3.2,.11,'#7c8584');box(g,x,3.15,z,.40,.88,.25,'#222a29');
 const lamps={};for(const [key,y,color] of [['red',3.43,'#ff3939'],['amber',3.15,'#ffbd31'],['green',2.87,'#38ef72']]){lamps[key]=box(g,x,y,z+.14,.23,.20,.035,color);lamps[key].visible=false;}
 const walk=new T.Group(),wait=new T.Group();sign(walk,'WALK',x,2.40,z+.16,0,.72);sign(wait,'WAIT',x,2.40,z+.16,0,.72);g.add(walk,wait);sign(g,'SIMULATION',x,2.06,z+.14,0,1.15);
 g.userData.signal={lamps,walk,wait};g.userData.signalPreview=true;return g;}
 function rampGroup(r){const g=new T.Group(),[x,z]=r.point;box(g,x,sidewalkPreview.top+.018,z,.25,.025,.25,'#d9a549');g.userData.rampPreview=true;return g;}
 function streetlightGroup(r){const g=new T.Group(),[x,z]=r.point;box(g,x,3.5,z,.10,7,.10,'#78827e');const bulb=box(g,x,7.02,z,.48,.15,.48,'#f4e6be');bulb.material=bulbMaterial;g.userData.streetlight=true;return g;}
 // Small pooled background actors, not real people or live vehicles.
 function pedestrianActor(i){const g=new T.Group();box(g,0,1.25,0,.38,.56,.22,['#496d80','#725a45','#547969'][i%3]);box(g,0,1.68,0,.24,.25,.23,'#b88c69');const legs=[box(g,-.11,.5,0,.15,.70,.16,'#343d46'),box(g,.11,.5,0,.15,.70,.16,'#343d46')];g.userData.legs=legs;scene.add(g);g.visible=false;return g;}
 function vehicleActor(i){const g=new T.Group(),color=['#5b748a','#d2d3cc','#49514e'][i%3];box(g,0,.57,0,1.72,.62,3.6,color);box(g,0,1.05,-.1,1.48,.48,1.95,'#344b5a');for(const x of [-.88,.88])for(const z of [-1.16,1.16])box(g,x,.31,z,.24,.49,.58,'#252a2b');for(const x of [-.61,.61]){box(g,x,.58,1.81,.32,.12,.04,'#fff2cd');box(g,x,.58,-1.81,.32,.12,.04,'#af3636');}scene.add(g);g.visible=false;return g;}
 const pedestrianPool=Array.from({length:6},(_,i)=>pedestrianActor(i)),vehiclePool=Array.from({length:4},(_,i)=>vehicleActor(i));
 let activityTile='',localPedestrians=[],localVehicles=[];
 const actorStates=new Map();
 function updateActivity(now,dt,phase){
 const tile=Math.floor(position.x/30)+':'+Math.floor(position.z/30);
 if(tile!==activityTile){activityTile=tile;const errands=localActivityRoutes(world.businessIndex.near(position.x,position.z,45),position,{limit:2,radius:45}),reserved=new Set(errands.map(r=>r.baseRouteId));localPedestrians=[...errands,...localActivityRoutes(world.pedestrianIndex.near(position.x,position.z,75).filter(r=>!reserved.has(r.id)),position,{limit:6-errands.length})];localVehicles=localActivityRoutes(world.vehicleIndex.near(position.x,position.z,75),position,{limit:4});}
 const night=lighting.mode==='night',entries=[],actors=new Map();let pCount=0,vCount=0,first='',held=0,errands=0,waiting=0;
 for(const [pool,routes,limit,prefix] of [[pedestrianPool,localPedestrians,night?2:6,'p'],[vehiclePool,localVehicles,night?2:4,'v']])pool.forEach((g,i)=>{
 const r=routes[i],key=prefix+i;if(!r||i>=limit){g.visible=false;actorStates.delete(key);return;}
 const previous=actorStates.get(key);entries.push({key,route:r,offset:i*.17,state:previous?.routeId===r.id?previous:null});actors.set(key,g);
 });
 for(const result of advanceAmbientActors(entries,dt,phase,position)){const {key,state,pose:p}=result,g=actors.get(key),r=entries.find(e=>e.key===key).route;actorStates.set(key,state);g.visible=p.visible;
 g.position.set(p.x,r.kind==='pedestrian'?sidewalkPreview.top:.03,p.z);g.rotation.y=p.yaw;
 if(result.held&&p.visible)held++;if(p.visible&&r.destination){errands++;if(p.waiting)waiting++;}
 if(g.userData.legs){g.userData.legs.forEach((leg,j)=>{leg.rotation.x=result.held||p.waiting?0:Math.sin(now*.008+j*Math.PI)*.35;});if(g.visible){pCount++;if(!first)first=p.x.toFixed(3)+','+p.z.toFixed(3);}}else if(g.visible)vCount++;
 }
 canvas.dataset.ambientPedestrians=String(pCount);canvas.dataset.ambientVehicles=String(vCount);canvas.dataset.ambientPedestrianPose=first;canvas.dataset.ambientVehicleRoutes=String(localVehicles.length);canvas.dataset.ambientHeld=String(held);canvas.dataset.businessWalkers=String(errands);canvas.dataset.businessWaiting=String(waiting);canvas.dataset.businessRoutes=String(world.businessRoutes.length);canvas.dataset.ambientSignalRoutes=String(localVehicles.filter(r=>r.signalId!=null).length);
 }
 function pitchedRoof(g,roof,profile){
 const [a,b,c,d]=roof.corners,[r,s]=roof.ridge,base=roof.wallHeight+.055,top=roof.ridgeHeight+.055;
 const v=(p,y)=>[p[0],y,p[1]],A=v(a,base),B=v(b,base),C=v(c,base),D=v(d,base),R=v(r,top),S=v(s,top);
 // Double-sided geometry avoids orientation-dependent missing faces; all vertices stay on the footprint.
 function mesh(triangles,color){const geometry=new T.BufferGeometry();const anchor=triangles[0];const positions=triangles.flatMap(p=>[p[0]-anchor[0],p[1]-anchor[1],p[2]-anchor[2]]);geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();const m=new T.Mesh(geometry,mat(color));m.material.side=T.DoubleSide;m.position.set(...anchor);g.add(m);}
 mesh([A,B,S,A,S,R,D,R,S,D,S,C],profile.roof);mesh([A,R,D,B,C,S],profile.color);
 }
 function homeFacade(g,poly,h,profile){
 const detail=new T.Group();const faces=facadeFaces(poly,world.roadIndex),front=faces[0];
 for(const f of faces){
 const trim=(a,y,depth,w,height,d,color)=>box(detail,f.x+Math.cos(f.angle)*a+f.nx*depth,y,f.z-Math.sin(f.angle)*a+f.nz*depth,w,height,d,color,f.angle);
 const count=Math.min(5,Math.max(1,Math.floor(f.len/2.4))),levels=Math.min(profile.stories,Math.max(1,Math.floor(h/2.35)));
 const frontDoor=f===front&&Number.isFinite(f.dist)&&f.len>=3&&h>=2.65;
 trim(0,.24,.035,f.len-.10,.38,.075,'#858782');
 trim(0,h-.12,.035,f.len-.10,.14,.09,profile.trim);
 for(let floor=0;floor<levels;floor++){const y=1.52+floor*2.6;if(y+.64>=h)continue;
 for(let i=0;i<count;i++){const a=(i+.5-count/2)*f.len/count,w=Math.min(1.10,f.len/count*.57);if(frontDoor&&floor===0&&Math.abs(a)<1.22)continue;
 trim(a,y,.045,w+.12,1.20,.08,profile.trim);trim(a,y,.095,w,1.07,.06,'#536c76');trim(a,y,.132,.038,1.07,.025,profile.trim);trim(a,y-.65,.09,w+.20,.085,.13,profile.trim);
 }}
 if(frontDoor){
 // Exterior-only depiction, not a verified door location or a publicly accessible home.
 trim(0,1.10,.045,1.04,2.12,.09,profile.trim);trim(0,1.10,.10,.90,1.99,.065,profile.door);
 trim(.30,1.06,.145,.06,.10,.065,'#b7b39b');trim(0,.105,.11,1.15,.15,.17,'#a2a09a');
 if(h>3.1){trim(0,2.55,.08,1.40,.11,.18,profile.trim);trim(.77,2.08,.10,.14,.23,.12,'#c2b789');}
 }
 // Fine horizontal siding bands on the front wall only, avoiding window and doorway overlays.
 if(profile.style==='siding'&&f===front){for(let y=.55;y<h-.18;y+=.42){if(y>1&&y<2.3)continue;trim(0,y,.02,f.len-.16,.026,.035,'#8e9389');}}
 }
 // Batch repeating exterior trim by shared material to limit mobile draw calls.
 const batches=new Map();for(const mesh of detail.children){if(!batches.has(mesh.material))batches.set(mesh.material,[]);batches.get(mesh.material).push(mesh);}
 for(const [material,meshes] of batches){const batch=new T.InstancedMesh(cube,material,meshes.length);meshes.forEach((mesh,i)=>{mesh.updateMatrix();batch.setMatrixAt(i,mesh.matrix);});batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();g.add(batch);}
 }
 function buildingGroup(b){const g=new T.Group(),commercial=b.businesses.length>0||/commercial|retail|office/i.test(b.use??''),h=b.height??Math.min(14,Math.max(3.6,(b.stories??(commercial?1:2))*3.1));
 const home=residentialProfile(b);g.userData.residential=!!home;const colors=commercial?['#9a7962','#b4a795','#9b9186','#9f6857']:['#a5aaa0','#b6a394','#9aacae','#9d9a84'];const profile=commercialProfile(b.businesses[0]?.category??b.use),color=commercial&&b.businesses.length?profile.base:colors[Math.abs(b.id)%colors.length];
 for(const p of b.polygons){if(home){const roof=roofPlan(p,h,home),wall=roof?.wallHeight??h;shapeMesh(g,p,wall,home.color,.055);if(roof)pitchedRoof(g,roof,home);else shapeMesh(g,p,0,home.roof,h+.06);homeFacade(g,p,wall,home);continue;}shapeMesh(g,p,h,color,.055);shapeMesh(g,p,0,'#626a68',h+.06);
 const ring=p[0],center=ring.slice(0,-1).reduce((a,v)=>[a[0]+v[0]/(ring.length-1),a[1]+v[1]/(ring.length-1)],[0,0]);
 let face=null;
 for(let i=1;i<ring.length;i++){const a=ring[i-1],d=ring[i],dx=d[0]-a[0],dz=d[1]-a[1],len=Math.hypot(dx,dz);if(len<3)continue;
 const x=(a[0]+d[0])/2,z=(a[1]+d[1])/2;let nx=-dz/len,nz=dx/len;if(nx*(x-center[0])+nz*(z-center[1])<0){nx=-nx;nz=-nz;}const angle=Math.atan2(nx,nz);const shift=.08;
 // Inferred generic windows/trim on source walls; not photographic reconstruction.
 const levels=Math.min(4,Math.max(1,Math.floor(h/3.1)));for(let floor=0;floor<levels;floor++){const y=1.7+floor*3.1;if(y+1>=h)continue;const count=Math.min(8,Math.max(1,Math.floor(len/3.1)));for(let j=0;j<count;j++){const t=(j+.5)/count-.5;box(g,x+dx*t+nx*shift,y,z+dz*t+nz*shift,Math.min(1.8,len/count*.65),commercial&&floor===0?1.85:1.15,.085,commercial?profile.glazing:'#526a75',angle);}}
 const nearby=world.roadIndex.near(x,z,45).filter(r=>r.mlk);let dist=Infinity;for(const r of nearby)for(const path of r.paths)for(let j=1;j<path.length;j++)dist=Math.min(dist,distanceToSegment([x,z],path[j-1],path[j]));
 if(!face||dist<face.dist||dist===face.dist&&len>face.len)face={x,z,nx,nz,angle,len,dist};
 }
 if(commercial&&face&&face.len>=3){const f=face;box(g,f.x+f.nx*.13,1.12,f.z+f.nz*.13,1.2,2.2,.14,'#354c50',f.angle);box(g,f.x+f.nx*.16,2.55,f.z+f.nz*.16,Math.min(4.6,f.len*.7),.16,.4,profile.trim,f.angle);
 const trim=(a,y,depth,w,h,d,c)=>box(g,f.x+Math.cos(f.angle)*a+f.nx*depth,y,f.z-Math.sin(f.angle)*a+f.nz*depth,w,h,d,c,f.angle);
 for(const side of [-1,1])trim(side*.64,1.18,.18,.085,2.36,.13,profile.trim);
 trim(0,2.28,.18,1.36,.11,.13,profile.trim);trim(.39,1.12,.24,.045,.24,.09,'#b6bdb6');
 if(b.businesses.length&&h>=3.3){
  const span=Math.min(f.len-.3,profile.kind==='grocery'?10:6);
  for(const side of [-1,1])if(span>=4){
    trim(side*span*.32,.47,.12,span*.27,.82,.13,profile.trim);
    trim(side*span*.32,1.66,.13,span*.27,1.46,.12,profile.glazing);
    for(const v of [-1,1])trim(side*span*.32+v*span*.13,1.66,.21,.06,1.52,.09,profile.trim);
  }
  if(profile.awning)trim(0,2.69,.35,span,.16,.65,profile.trim);
 }
 // Door and sign placement are explicitly provisional. Never enter private source footprint.
 if(b.businesses.length)sign(g,b.businesses.map(p=>p.name).join(' / ')+' · virtual frontage',f.x+f.nx*.21,Math.min(h-.4,3.1),f.z+f.nz*.21,f.angle,Math.min(8,f.len*.9));
 }
 }
 return g;}
 function updateScene(){const key=Math.floor(position.x/30)+':'+Math.floor(position.z/30);if(key===tileKey)return;tileKey=key;const desired=new Map();for(const [prefix,index,build] of [['r',world.roadIndex,roadGroup],['j',world.junctionIndex,junctionGroup],['c',world.crossingIndex,crossingGroup],['s',world.walkIndex,sidewalkGroup],['w',world.wayfindingIndex,streetSignGroup],['t',world.signalIndex,signalGroup],['p',world.rampIndex,rampGroup],['l',world.streetlightIndex,streetlightGroup],['b',world.buildingIndex,buildingGroup]])for(const r of index.near(position.x,position.z,maxRadius))desired.set(prefix+r.id,{r,build});
 for(const [id,g] of visible)if(!desired.has(id)){scene.remove(g);g.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.isMesh&&m.geometry!==cube)m.geometry.dispose();if(m.material?.map){m.material.map.dispose();m.material.dispose();}});visible.delete(id);}
 for(const [id,{r,build}] of desired)if(!visible.has(id)){const g=build(r);visible.set(id,g);scene.add(g);}
 ground.position.x=position.x;ground.position.z=position.z;renderer.domElement.dataset.junctionCount=String(world.network.joins.length);renderer.domElement.dataset.streetlightCount=String(world.streetlightSites.length);renderer.domElement.dataset.streetlightVisible=String([...visible.values()].filter(g=>g.userData.streetlight).length);renderer.domElement.dataset.signalPreviewCount=String(world.signalSites.length);renderer.domElement.dataset.rampPreviewCount=String(world.rampPreviews.length);renderer.domElement.dataset.signalVisible=String([...visible.values()].filter(g=>g.userData.signalPreview).length);renderer.domElement.dataset.wayfindingCount=String(world.wayfinding.length);renderer.domElement.dataset.wayfindingVisible=String([...visible.values()].filter(g=>g.userData.wayfinding).length);renderer.domElement.dataset.crossingVisible=String([...visible.values()].filter(g=>g.userData.crossing).length);renderer.domElement.dataset.crossingPreviewCount=String(world.crossingPreviews.length);renderer.domElement.dataset.residentialVisible=String([...visible.values()].filter(g=>g.userData.residential).length);
 }
 const markerGroup=new T.Group();scene.add(markerGroup);
 const destinations=data.markers.map(m=>({...m,spawn:world.spawn(m)})).filter(m=>m.spawn);
 destinations.push(...neighborhoodStops(world,destinations));
 // Public sidewalk review arrival, facing an inventory marking rather than standing in traffic.
 for(const r of world.crossingPreviews){const [a,b]=r.segments[0],point=[(a[0]+b[0])/2,(a[1]+b[1])/2],spawn=world.spawn({point});
 if(!spawn||Math.hypot(point[0]-spawn.x,point[1]-spawn.z)>15)continue;
 destinations.push({id:'crossing-review-1',label:'Crosswalk marking review',point,spawn,yaw:Math.atan2(spawn.x-point[0],spawn.z-point[1]),status:'public sidewalk view of source line preview; crossing access unverified'});break;
 }

 for(const r of world.signalSites){const [x,z]=r.point;let spawn=null;
 for(let d=2;d<=8&&!spawn;d++)for(let i=0;i<16;i++){const angle=i*Math.PI/8,p=[x+Math.cos(angle)*d,z+Math.sin(angle)*d];if(world.clear(...p)&&world.surface(...p)==='source sidewalk'){spawn={x:p[0],z:p[1]};break;}}
 if(!spawn)continue;destinations.push({id:'signal-review-1',label:'Simulated signal review',point:r.point,spawn,yaw:Math.atan2(spawn.x-x,spawn.z-z),status:'illustrative signal display; not live timing or crossing guidance'});break;}
 for(const r of world.streetlightSites){const [x,z]=r.point;let spawn=null;for(let d=3;d<=10&&!spawn;d++)for(let i=0;i<16;i++){const a=i*Math.PI/8,p=[x+Math.cos(a)*d,z+Math.sin(a)*d];if(world.clear(...p)&&world.surface(...p)==='source sidewalk'){spawn={x:p[0],z:p[1]};break;}}if(!spawn)continue;destinations.push({id:'streetlight-review-1',label:'Streetlight review',point:r.point,spawn,yaw:Math.atan2(spawn.x-x,spawn.z-z),status:'source asset location; fixture and light output illustrative'});break;}
 for(const r of world.activity.pedestrian){const point=[(r.a[0]+r.b[0])/2,(r.a[1]+r.b[1])/2],spawn=world.spawn({point});if(!spawn)continue;
 const nearby=localActivityRoutes(world.vehicleIndex.near(spawn.x,spawn.z,75),spawn,{limit:4});if(!nearby.length)continue;
 const target=nearby[0],x=(target.a[0]+target.b[0])/2,z=(target.a[1]+target.b[1])/2;
 destinations.push({id:'activity-review-1',label:'Neighborhood activity review',point,spawn,yaw:Math.atan2(spawn.x-x,spawn.z-z),status:'local simulated pedestrians and vehicles; not real traffic'});break;}
 for(const r of world.businessRoutes){const [x,z]=r.b;let spawn=null;for(let d=3;d<=9&&!spawn;d++)for(let i=0;i<16;i++){const a=i*Math.PI/8,p=[x+Math.cos(a)*d,z+Math.sin(a)*d];if(world.clear(...p)&&world.surface(...p)==='source sidewalk'){spawn={x:p[0],z:p[1]};break;}}if(!spawn)continue;destinations.push({id:'business-walk-review-1',label:'Business walking routine review',point:r.b,spawn,yaw:Math.atan2(spawn.x-x,spawn.z-z),status:'simulated sidewalk visit near '+r.destination+'; entrance and operating hours unverified'});break;}
 if(!destinations.length)throw Error('No source sidewalk arrival');
 for(const m of destinations){if(cartPods[m.id])sign(markerGroup,m.label+' · pod address',m.spawn.x,2.6,m.spawn.z,0,5);const opt=document.createElement('option');opt.value=m.id;opt.textContent=m.label;select.append(opt);}
 const work=document.createElement('a');work.hidden=true;work.id='nearby-work';work.style.cssText='position:fixed;top:35%;left:50%;transform:translateX(-50%);z-index:4;background:#102c26ed;color:#9fffd1;border:1px solid #65dfad;padding:12px;border-radius:10px;text-decoration:none';document.body.append(work);
// No active jobs until a trusted Work listing feed is connected.
let workListings=[];
 // Same-origin published listing snapshot; absent feed means no advertised jobs.
 fetch('./data/work-listings.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>{if(v?.version===1&&Array.isArray(v.listings))workListings=v.listings.filter(j=>j&&typeof j==='object');}).catch(()=>{});
 let vehicle=null;let chase=false;const car=new T.Group();scene.add(car);car.visible=false;box(car,0,.65,0,1.8,.7,4,'#344e59');box(car,0,1.15,.15,1.55,.65,2,'#243b45');for(const x of [-.92,.92])for(const z of [-1.25,1.25])box(car,x,.32,z,.25,.64,.65,'#17191b');const cameraButton=document.createElement('button');cameraButton.textContent='Camera';cameraButton.hidden=true;cameraButton.style.cssText='position:fixed;right:16px;top:39%;z-index:5';cameraButton.onclick=()=>{chase=!chase;};document.body.append(cameraButton);const driveButton=document.createElement('button');driveButton.textContent='Drive';driveButton.style.cssText='position:fixed;right:16px;top:32%;z-index:5';document.body.append(driveButton);
 function toggleDrive(){if(vehicle){if(Math.abs(vehicle.speed)>.2){driveButton.title='Release accelerator and stop before exiting';return;}const p=world.spawn({point:[position.x,position.z]});if(!p||Math.hypot(p.x-position.x,p.z-position.z)>12)return;position=p;vehicle=null;driveButton.textContent='Drive';reset();return;}for(let d=0;d<=12;d+=.5)for(let i=0;i<16;i++){const a=i*Math.PI/8,x=position.x+d*Math.cos(a),z=position.z+d*Math.sin(a);const candidate={x,z,yaw,speed:0};const checked=driveStep(world,candidate,1,0,.05);if(checked.speed>0){vehicle=candidate;position={x,z};driveButton.textContent='Exit vehicle';reset();return;}}}driveButton.onclick=toggleDrive;
const workMarker=new T.Group();scene.add(workMarker);workMarker.visible=false;let markerJob=null;
function updateWork(){const job=nearbyWork(destinations,workListings,position,{driving:!!vehicle});work.hidden=!job;workMarker.visible=!!job;if(job){const m=destinations.find(m=>m.id===job.placeId);if(m){workMarker.position.set(m.spawn.x,3.4,m.spawn.z);workMarker.rotation.y=yaw;}if(markerJob!==job.id){for(const child of [...workMarker.children]){workMarker.remove(child);child.traverse(o=>{o.geometry?.dispose();if(o.material?.map){o.material.map.dispose();o.material.dispose();}});}sign(workMarker,'WORK · '+job.title,0,0,0,0,4);markerJob=job.id;}work.textContent='1AGE Work · '+job.title+' · '+job.place;work.href=job.url;}else work.removeAttribute('href');}
 const placeLink=document.createElement('a');placeLink.id='corridor-place-detail';placeLink.hidden=true;placeLink.textContent='Place details';document.querySelector('header').append(placeLink);
 const sourceLink=document.createElement('a');sourceLink.id='corridor-place-source';sourceLink.target='_blank';sourceLink.rel='noopener noreferrer';sourceLink.hidden=true;sourceLink.textContent='Public source';document.querySelector('header').append(sourceLink);
 const button=document.createElement('button');button.id='corridor-map';button.className='world-map-toggle';button.textContent='Map';document.body.append(button);
 const map=createWorldMap({button,title:'NE MLK · source geography',credit:'City of Portland GIS · road widths and building detail illustrative',getStatus:()=> 'Zoom in: blue = source signals · green = source curb ramps · no verified pedestrian routing',onInput:reset,initialScale:.35});
 map.setLayer('corridor',corridorMapLayer(data));
 function go(m){if(!m?.spawn)return;vehicle=null;driveButton.textContent='Drive';position={...m.spawn};eyeHeight=walkEyeHeight(NaN,world.surface(position.x,position.z),0);yaw=m.yaw??0;pitch=0;reset();tileKey='';updateScene();map.updatePose({...position,heading:yaw});select.value=m.id;status.textContent=m.label+' · '+m.status;}
 function nearbyPlace(){let best=null,distance=6;for(const m of destinations){const d=Math.hypot(m.spawn.x-position.x,m.spawn.z-position.z);if(d<distance){best=m;distance=d;}}return best;}
 function updatePlace(){const m=nearbyPlace();placeLink.hidden=!m||!cartPods[m.id];sourceLink.hidden=!m||!/^https:\/\//.test(m.source??'');if(m){if(sourceLink.hidden)sourceLink.removeAttribute('href');else sourceLink.href=m.source;if(cartPods[m.id]){placeLink.href='./mlk-cart-pod.html?pod='+encodeURIComponent(m.id);placeLink.textContent='Explore '+m.label+' (virtual layout)';}}}
 const training=mountTraining({nearVenue:()=>{if(vehicle||params.get('trainingPreview')==='0')return null;return trainingRoleForPlace(nearbyPlace());},onOpen:reset,onClose:reset});
 select.disabled=false;select.onchange=()=>go(destinations.find(m=>m.id===select.value));
 const requested=destinations.find(m=>m.id===params.get('place'));if(params.get('from')==='nnb-neighborhood'&&!destinations.some(m=>m.id===corridorReference.id))throw Error('NNB reference sidewalk unavailable; return to existing neighborhood');
 const returnId=params.get('return');
 if(Object.hasOwn(geographicVenues,returnId)){
 const pose=geographicArrival(data,returnId,params.get('door'),world);
 if(!pose){
 const legacy=new URL('../',location.href);legacy.searchParams.set('return',returnId);if(params.get('door'))legacy.searchParams.set('door',params.get('door'));
 location.replace(legacy.href);throw Error('Geographic entrance not verified; returning to existing HQ1');
 }
 const marker=destinations.find(m=>m.id===geographicVenues[returnId].anchor);
 go({...marker,id:geographicVenues[returnId].anchor,label:marker?.label??returnId,status:'Reviewed geographic arrival',spawn:{x:pose.x,z:pose.z},yaw:pose.heading});
 }else{go(requested??destinations.find(m=>m.id==='javan-imports')??destinations[0]);}if(params.get('from')==='nnb-neighborhood')status.textContent+=' · transferred from NNB; not continuous geography';
 subscribeInput(v=>input=v);
 const canvas=renderer.domElement;canvas.tabIndex=0;
 addEventListener('keydown',e=>{if(report.open||e.target?.matches('select,input,textarea'))return;if(e.code==='KeyG'&&!e.repeat){map.setOpen(!map.open);return;}if(e.code==='Escape'&&map.open){map.setOpen(false);return;}if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();keys.add(e.code);}});
 addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
 canvas.onpointerdown=e=>{if(e.button!==0)return;canvas.setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX,y:e.clientY};};
 canvas.onpointermove=e=>{if(pointer?.id!==e.pointerId)return;yaw-=(e.clientX-pointer.x)*.004;pitch-=(e.clientY-pointer.y)*.004;pointer.x=e.clientX;pointer.y=e.clientY;};canvas.onlostpointercapture=()=>pointer=null;
 function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}resize();addEventListener('resize',resize);
 let last=0;renderer.setAnimationLoop(now=>{const dt=Math.min(.05,Math.max(0,(now-(last||now))/1000));last=now;
 yaw-=input.look.x*dt*1.6;pitch=T.MathUtils.clamp(pitch-input.look.y*dt*1.4,-.8,.8);
 const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+input.move.x,z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+input.move.y,s=5.8*dt/Math.max(1,Math.hypot(x,z));
 if(report.open||map.open||training.open){if(vehicle)vehicle={...vehicle,speed:0};}else {if(vehicle){vehicle=driveStep(world,vehicle,-z,x,dt);position={x:vehicle.x,z:vehicle.z};yaw=vehicle.yaw;}else position=world.step(position,s*(Math.cos(yaw)*x+Math.sin(yaw)*z),s*(-Math.sin(yaw)*x+Math.cos(yaw)*z));}updateScene();const activeLights=lighting.mode==='night'?nearbyLightSites(world.streetlightIndex.near(position.x,position.z,45),position):[];localLights.forEach((light,i)=>{const r=activeLights[i];light.intensity=r?lighting.local:0;if(r)light.position.set(r.point[0],6.85,r.point[1]);});canvas.dataset.activeStreetlights=String(activeLights.length);const phase=simulatedSignalPhase(now/1000);updateActivity(now,dt,phase);for(const g of visible.values()){const s=g.userData.signal;if(!s)continue;for(const [key,mesh] of Object.entries(s.lamps))mesh.visible=key===phase.vehicle;s.walk.visible=phase.pedestrian==='walk';s.wait.visible=!s.walk.visible;}canvas.dataset.simVehicle=phase.vehicle;canvas.dataset.simPedestrian=phase.pedestrian;const surface=world.surface(position.x,position.z);eyeHeight=walkEyeHeight(eyeHeight,surface,dt);cameraButton.hidden=!vehicle;car.visible=!!vehicle&&chase;if(vehicle){car.position.set(position.x,0,position.z);car.rotation.y=vehicle.yaw;}let cameraDistance=0;if(vehicle&&chase){for(let d=.25;d<=6;d+=.25){if(!world.clear(position.x+Math.sin(yaw)*d,position.z+Math.cos(yaw)*d))break;cameraDistance=d;}}camera.position.set(position.x+Math.sin(yaw)*cameraDistance,vehicle?(chase?3.4:1.65):eyeHeight,position.z+Math.cos(yaw)*cameraDistance);canvas.dataset.driving=String(!!vehicle);canvas.dataset.vehicleSpeed=String(vehicle?.speed??0);camera.rotation.set(vehicle&&chase?-.24:pitch,yaw,0,'YXZ');let nearest=null,dist=Infinity;
 for(const road of world.roadIndex.near(position.x,position.z,30))for(const path of road.paths)for(let i=1;i<path.length;i++){const d=distanceToSegment([position.x,position.z],path[i-1],path[i]);if(d<dist){dist=d;nearest=road;}}
 const name=nearest&&dist<30?nearest.name:'Neighborhood';$('guidance').textContent=name+' · '+surface+' · illustrative façades; private homes exterior only';
 updatePlace();updateWork();training.update();canvas.dataset.x=String(position.x);canvas.dataset.z=String(position.z);canvas.dataset.surface=surface;canvas.dataset.eyeHeight=String(eyeHeight);map.updatePose({...position,heading:yaw},now);renderer.render(scene,camera);
 });
}catch(e){status.textContent='Geographic corridor unavailable — '+e.message+' · existing HQ1 remains available.';console.error(e);}
