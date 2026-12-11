import test from 'node:test';import assert from 'node:assert/strict';
import {isMlk,project,distanceToPaths,sourceCollection} from '../hq1/portland/mlk-corridor-data.mjs';
import {pointInPolygon,corridorRuntime,corridorMapLayer,walkEyeHeight,sidewalkPreview,crossingPreviewSegments,junctionWayfinding,simulatedSignalPhase,signalPreviewSites,rampInventoryPreviews,streetlightPreviewSites,nearbyLightSites,corridorLighting,ambientRoutes,localActivityRoutes,ambientPose,ambientSignalAssociations,advanceAmbientActors,sidewalkLinkCovered,businessWalkRoutes,businessWalkPose} from '../hq1/portland/mlk-corridor-runtime.mjs';
const ring=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d],[a,b]];
const bundle={type:'HQ1MLKGeographicCorridor',version:1,projection:'EPSG:32610',bounds:{minX:-50,maxX:50,minZ:-100,maxZ:100},roads:[{id:1,ground:true,mlk:true,paths:[[[0,-100],[0,100]]]},{id:2,ground:false,mlk:true,paths:[[[0,0],[30,0]]]}],buildings:[{id:3,polygons:[[ring(10,-10,20,10)]]}],sidewalks:[{id:4,polygons:[[ring(6,-100,9,100)]]}],markers:[{id:'javan-imports',point:[15,0],label:'Javan Imports'}]};
test('source name, projection and measured metric distance',()=>{assert.equal(isMlk({PREFIX:'NE',STREETNAME:'MARTIN LUTHER KING JR',FTYPE:'BLVD'}),true);assert.equal(isMlk({PREFIX:'SE',STREETNAME:'MARTIN LUTHER KING JR',FTYPE:'BLVD'}),false);assert.deepEqual(project([-122.66,45.55]),[0,0]);assert.equal(distanceToPaths([3,5],[[[0,0],[0,10]]]),3);});
test('walk collision, source sidewalk arrival and no invented elevated road',()=>{const w=corridorRuntime(bundle);assert.equal(w.roads.length,1);assert.equal(w.clear(15,0),false);assert.equal(w.surface(7,0),'source sidewalk');assert.equal(w.surface(35,0),'unverified ground');assert.ok(w.spawn(bundle.markers[0]));assert.ok(w.step({x:9,z:0},1,0).x<10);assert.ok(w.step({x:7,z:0},0,-.5).z<0);assert.equal(corridorMapLayer(bundle).roads.length,1);assert.equal(pointInPolygon([5,5],[ring(0,0,10,10),ring(4,4,6,6)]),false);});
test('source extraction rejects incomplete and duplicate pages',async()=>{const res=d=>({ok:true,json:async()=>d});const f={properties:{OBJECTID:1},geometry:{type:'LineString',coordinates:[[-122.66,45.55],[-122.66,45.56]]}};let i=0;await assert.rejects(sourceCollection('roads',[-122.69,45.51,-122.63,45.61],'OBJECTID',{fetchImpl:async()=>res(i++===0?{count:2}:{type:'FeatureCollection',features:[f]})}),/duplicate/);});

test('source crossing paths appear on map without changing walking or road topology',()=>{
 const b={...bundle,crosswalks:[{id:99,style:'CWC',paths:[[[0,5],[9,5]]]}]};
 const w=corridorRuntime(b),map=corridorMapLayer(b);
 assert.equal(w.roads.length,1);assert.equal(map.roads.filter(r=>r.kind==='crosswalk').length,1);
 assert.deepEqual(map.roads.find(r=>r.kind==='crosswalk').points,[[0,5],[9,5]]);
 assert.equal(w.surface(5,5),'approximate street surface');
});
test('preview sidewalk eye height eases rather than snapping and resets for spawn',()=>{
 const high=walkEyeHeight(NaN,'source sidewalk',0),low=walkEyeHeight(NaN,'approximate street surface',0);
 assert.equal(high,1.75+sidewalkPreview.top);assert.ok(low<high);
 const next=walkEyeHeight(low,'source sidewalk',.05);assert.ok(next>low&&next<high);
 assert.equal(walkEyeHeight(next,'source sidewalk',0),next);
});

test('crossing previews clip to modeled streets without extending source lines or creating stripes',()=>{
 const r={id:99,paths:[[[-2,0],[2,0]]]};
 const surface=x=>x>=-1&&x<=1?'approximate street surface':'source sidewalk';
 assert.deepEqual(crossingPreviewSegments(r,surface),[[[-1,0],[1,0]]]);
 assert.deepEqual(crossingPreviewSegments(r,()=> 'unverified ground'),[]);
 assert.deepEqual(crossingPreviewSegments({paths:[[[0,0],[0,0]],[[NaN,0],[3,0]]]},surface),[]);
});
test('source crossing previews index only the modeled road portion and do not affect walking',()=>{
 const b={...bundle,crosswalks:[{id:99,style:'CWC',paths:[[[0,5],[9,5]]]},{id:100,style:'CWP',paths:[[[30,5],[35,5]]]}]};
 const w=corridorRuntime(b);assert.deepEqual(w.crossingPreviews.map(r=>r.id),[99]);
 assert.ok(w.crossingPreviews[0].segments.every(([a,b])=>a[0]>=0&&b[0]<6));
 assert.equal(w.crossingIndex.near(2,5).length,1);assert.equal(w.surface(7,5),'source sidewalk');
});

test('wayfinding uses connected source street names and only clear sidewalk positions',()=>{
 const roads=[{id:1,mlk:true,name:'NE MLK BLVD'},{id:2,mlk:false,name:'NE SKIDMORE ST'}];
 const network={joins:[{id:'node-1',mlk:true,roadIds:[1,2],point:[0,0]}]};
 const result=junctionWayfinding(roads,network,()=> 'source sidewalk',()=>true);
 assert.equal(result.length,1);assert.deepEqual(result[0].names,['NE MLK BLVD','NE SKIDMORE ST']);
 assert.deepEqual(result[0].point,[4,0]);
 assert.deepEqual(junctionWayfinding(roads,network,()=> 'unverified ground',()=>true),[]);
 assert.deepEqual(junctionWayfinding(roads,network,()=> 'source sidewalk',()=>false),[]);
});
test('signal and ramp inventory points retain map classification without changing roads',()=>{
 const b={...bundle,signals:[{id:10,point:[1,2],type:'intersection'}],ramps:[{id:11,point:[3,4]}]};
 const markers=corridorMapLayer(b).markers;
 assert.deepEqual(markers.filter(m=>m.kind).map(m=>[m.kind,m.point]),[['signal',[1,2]],['ramp',[3,4]]]);
 assert.equal(corridorRuntime(b).roads.length,1);
});

test('simulated traffic and pedestrian displays never show walk with vehicle green or amber',()=>{
 assert.deepEqual(simulatedSignalPhase(0),{vehicle:'green',pedestrian:'wait'});
 assert.deepEqual(simulatedSignalPhase(12),{vehicle:'amber',pedestrian:'wait'});
 assert.deepEqual(simulatedSignalPhase(15),{vehicle:'red',pedestrian:'wait'});
 assert.deepEqual(simulatedSignalPhase(17),{vehicle:'red',pedestrian:'walk'});
 assert.deepEqual(simulatedSignalPhase(25),{vehicle:'red',pedestrian:'wait'});
 assert.deepEqual(simulatedSignalPhase(30),simulatedSignalPhase(0));
 for(let t=-30;t<=60;t+=.25){const p=simulatedSignalPhase(t);if(p.pedestrian==='walk')assert.equal(p.vehicle,'red');}
});
test('signal display previews remain within bounded clear sidewalk positions and retain original asset point',()=>{
 const records=[{id:1,point:[0,0],type:'intersection'},{id:2,point:[0,0],type:'pedestrian'},{id:3,point:[30,30],type:'intersection'},{id:4,point:[NaN,0],type:'intersection'}];
 const surface=(x,z)=>x>=2&&x<=5&&Math.abs(z)<=4?'source sidewalk':'unverified ground';
 const result=signalPreviewSites(records,surface,()=>true);
 assert.equal(result.length,2);assert.deepEqual(result[0].sourcePoint,[0,0]);assert.ok(Math.hypot(result[0].point[0]-result[1].point[0],result[0].point[1]-result[1].point[1])>=1);
 assert.deepEqual(signalPreviewSites(records,surface,()=>false),[]);
});
test('ramp markers require exact inventory point on clear source sidewalk',()=>{
 const records=[{id:1,point:[7,0]},{id:2,point:[0,0]},{id:3,point:[15,0]}];
 const w=corridorRuntime({...bundle,ramps:records,signals:[{id:4,point:[0,0],type:'intersection'}]});
 assert.deepEqual(w.rampPreviews.map(r=>r.id),[1]);assert.deepEqual(w.rampPreviews[0].point,[7,0]);
 assert.equal(w.signalSites.length,1);assert.equal(w.surface(7,0),'source sidewalk');
 assert.deepEqual(rampInventoryPreviews(records,()=> 'source sidewalk',()=>false),[]);
});

test('streetlight previews preserve exact clear sidewalk inventory points',()=>{
 const records=[{id:1,point:[7,0]},{id:2,point:[0,0]},{id:3,point:[15,0]},{id:4,point:[NaN,0]}];
 const w=corridorRuntime({...bundle,streetlights:records});
 assert.deepEqual(w.streetlightSites.map(r=>r.id),[1]);assert.deepEqual(w.streetlightSites[0].point,[7,0]);assert.equal(w.streetlightIndex.near(7,0).length,1);
 assert.deepEqual(streetlightPreviewSites(records,()=> 'source sidewalk',()=>false),[]);
});
test('night lighting pool is bounded by distance and capacity',()=>{
 const sites=Array.from({length:8},(_,i)=>({id:i,point:[i*10,0]}));
 assert.deepEqual(nearbyLightSites(sites,{x:0,z:0}).map(r=>r.id),[0,1,2,3]);
 assert.deepEqual(nearbyLightSites(sites,{x:0,z:0},{radius:15}).map(r=>r.id),[0,1]);
 assert.deepEqual(nearbyLightSites(sites,{x:NaN,z:0}),[]);
 assert.equal(corridorLighting('day').local,0);assert.equal(corridorLighting('night').mode,'night');
 assert.ok(corridorLighting('night').local>0&&corridorLighting('night').sun<corridorLighting('day').sun);
 assert.equal(corridorLighting('invalid').mode,'day');
});

test('ambient paths stay on modeled surfaces and skip excluded road geometry',()=>{
 const w=corridorRuntime(bundle);assert.equal(w.activity.pedestrian.length,1);assert.equal(w.activity.vehicle.length,1);
 for(const r of [...w.activity.pedestrian,...w.activity.vehicle])for(let t=0;t<=1;t+=.05){const x=r.a[0]+(r.b[0]-r.a[0])*t,z=r.a[1]+(r.b[1]-r.a[1])*t;assert.ok(w.clear(x,z));assert.equal(w.surface(x,z),r.kind==='pedestrian'?'source sidewalk':'approximate street surface');}
 assert.deepEqual(ambientRoutes(bundle.roads,bundle.sidewalks,()=> 'unverified ground',()=>true),{pedestrian:[],vehicle:[]});
 assert.deepEqual(ambientRoutes(bundle.roads,bundle.sidewalks,()=> 'source sidewalk',()=>false),{pedestrian:[],vehicle:[]});
});
test('ambient motion stays in segment, pedestrians turn and vehicles hide during reset',()=>{
 const p={id:'p',kind:'pedestrian',a:[0,0],b:[0,10],length:10},v={...p,id:'v',kind:'vehicle'};
 assert.ok(ambientPose(p,4).z>ambientPose(p,1).z);assert.ok(ambientPose(p,12).z<10);
 assert.equal(ambientPose(v,1).visible,true);assert.equal(ambientPose(v,3).visible,false);
 for(let t=0;t<60;t+=.25)for(const r of [p,v]){const pose=ambientPose(r,t);assert.ok(pose.z>=0&&pose.z<=10);}
 const routes=Array.from({length:9},(_,i)=>({...p,id:String(i),a:[i*10,0],b:[i*10,10]}));
 assert.equal(localActivityRoutes(routes,{x:0,z:0},{limit:4,radius:100}).length,4);
 assert.deepEqual(localActivityRoutes(routes,{x:0,z:0},{radius:6}).map(r=>r.id),['0']);
});

test('ambient signal association uses nearby intersection inventory rather than all signals',()=>{
 const r={id:'v',kind:'vehicle',a:[0,0],b:[0,20],length:20};
 const sites=[{id:1,type:'pedestrian',sourcePoint:[0,10]},{id:2,type:'intersection',sourcePoint:[3,10]},{id:3,type:'intersection',sourcePoint:[80,80]}];
 assert.equal(ambientSignalAssociations([r],sites)[0].signalId,2);
 assert.equal(ambientSignalAssociations([r],[sites[2]])[0].signalId,undefined);
});
test('simulated signal holds preserve local clocks and resume without a jump',()=>{
 const route={id:'v',kind:'vehicle',a:[0,0],b:[0,20],length:20,signalId:2},key='v0';
 const initial={routeId:route.id,time:1,pose:ambientPose(route,1)};
 const [held]=advanceAmbientActors([{key,route,state:initial}],.1,{vehicle:'red'});
 assert.equal(held.reason,'simulated signal');assert.equal(held.state.time,1);assert.deepEqual(held.pose,initial.pose);
 const [go]=advanceAmbientActors([{key,route,state:held.state}],.1,{vehicle:'green'});
 assert.ok(go.pose.z>held.pose.z&&go.pose.z-held.pose.z<.41);assert.equal(go.state.time,1.1);
 const [hidden]=advanceAmbientActors([{key,route,state:{routeId:route.id,time:.15,pose:ambientPose(route,.15)}}],.1,{vehicle:'amber'});
 assert.equal(hidden.pose.visible,false);assert.equal(hidden.state.time,.15);
});
test('ambient actors yield to player and do not materialize into occupied space',()=>{
 const route={id:'p',kind:'pedestrian',a:[0,0],b:[0,20],length:20};
 const [first,second]=advanceAmbientActors([{key:'p0',route},{key:'p1',route}],.05,{vehicle:'green'});
 assert.equal(first.pose.visible,true);assert.equal(second.pose.visible,false);
 assert.equal(second.reason,'spacing');
 const [near]=advanceAmbientActors([{key:'p0',route}],.05,{vehicle:'green'},{x:0,z:0});
 assert.equal(near.pose.visible,false);assert.equal(near.state.time,0);
});

test('sidewalk links reject even narrow gaps and holes, but allow covered adjoining polygons',()=>{
 const a=[1,2],b=[9,2],clear=()=>true;
 assert.equal(sidewalkLinkCovered(a,b,[[ring(0,0,5,4)],[ring(5,0,10,4)]],clear),true);
 assert.equal(sidewalkLinkCovered(a,b,[[ring(0,0,4.99,4)],[ring(5.01,0,10,4)]],clear),false);
 assert.equal(sidewalkLinkCovered(a,b,[[ring(0,0,10,4),ring(4.99,1,5.01,3)]],clear),false);
 assert.equal(sidewalkLinkCovered(a,b,[[ring(0,0,10,4)]],(x)=>x<4||x>6),false);
});
test('business routines require public source, nearby sidewalk and covered link',()=>{
 const routes=[{id:'p-1',kind:'pedestrian',a:[1,2],b:[7,2],length:6}];
 const marker={id:'shop',label:'Example shop',point:[10,2],source:'https://example.com',status:'public location source; entrance unverified'};
 const polys=[[ring(0,0,12,4)]],spawn=()=>({x:10,z:2});
 const result=businessWalkRoutes([marker,{...marker,id:'candidate',status:'address-point candidate; entrance unverified'}],routes,()=>polys,()=>true,spawn);
 assert.equal(result.length,1);assert.equal(result[0].destination,'Example shop');assert.deepEqual(result[0].path,[[1,2],[7,2],[10,2]]);
 assert.equal(businessWalkRoutes([marker],routes,()=>[[ring(0,0,7.5,4)],[ring(8,0,12,4)]],()=>true,spawn).length,0);
 const r=result[0],travel=r.length/1.1,wait=businessWalkPose(r,travel+1);
 assert.equal(wait.waiting,true);assert.equal(wait.x,10);assert.equal(wait.z,2);
 const back=businessWalkPose(r,travel+4);assert.equal(back.waiting,false);assert.ok(back.x<10&&back.x>7);
 assert.deepEqual(ambientPose(r,travel+1),wait);
});
