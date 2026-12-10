import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../space/shared/three.module.js';
import {planStreetFleet,stepStreetFleet,createStreetTraffic} from '../world/gameplay/street-traffic.mjs';
import {legacyTrafficLanes} from '../hq1/portland/street-traffic.mjs';
import {vehicleModels} from '../world/gameplay/vehicle-models.mjs';
import {fetchTerrain} from '../hq1/portland/terrain-review.mjs';
test('actual model identity, bidirectional lane assignment and bounded fleet',()=>{
 const fleet=planStreetFleet(legacyTrafficLanes,{maxCount:8});assert.equal(fleet.length,6);
 assert.equal(new Set(fleet.map(a=>a.model.id)).size,4);assert.ok(fleet.every(a=>vehicleModels.includes(a.model)));
 assert.ok(fleet.some(a=>a.lane.from[0]<0&&a.lane.to[1]>a.lane.from[1]));
 assert.ok(fleet.some(a=>a.lane.from[0]>0&&a.lane.to[1]<a.lane.from[1]));
 const before=fleet.map(a=>a.offset);stepStreetFleet(fleet,.1,'preview',1);
 assert.ok(fleet.every((a,i)=>a.offset>before[i]));assert.ok(fleet.every(a=>a.point[0]===a.lane.from[0]));
 assert.ok(stepStreetFleet(fleet,1,'preview',.5).active<=3);
 assert.equal(stepStreetFleet(fleet,1,'live').active,0);assert.equal(stepStreetFleet(fleet,1,'off').active,0);
 assert.throws(()=>planStreetFleet([{id:'bad',from:[0,0],to:[0,1]}]));
});
test('shared vehicle factory renders scene objects only in preview mode',()=>{
 const scene=new T.Scene(),traffic=createStreetTraffic(T,scene,{lanes:legacyTrafficLanes,maxCount:8});
 assert.equal(traffic.tick(.1).active,0);traffic.setMode('preview');assert.ok(traffic.tick(.1).active>0);
 assert.ok(traffic.group.children.every(m=>m.userData.vehicleModelId));
 traffic.setMode('live');assert.equal(traffic.tick(.1).kind,'unavailable');assert.ok(traffic.group.children.every(m=>!m.visible));traffic.dispose();assert.equal(scene.children.length,0);
});
test('terrain gateway fallback preserves matched coordinates and rejects missing values',async()=>{
 const area={id:'fixture',bounds:[-122.67,45.55,-122.66,45.56],columns:2,rows:2};let requests=0;
 const grid=await fetchTerrain(area,{fetchImpl:async (url,opts)=>{requests++;if(opts.method==='POST')return {ok:false,status:502};
 const points=JSON.parse(new URL(url).searchParams.get('geometry')).points;
 return {ok:true,json:async()=>({samples:points.map(([x,y])=>({location:{x,y},value:'15.2'}))})};
 }});assert.equal(requests,2);assert.ok(grid.samples.every(s=>s.elevationMeters===15.2));
 await assert.rejects(fetchTerrain(area,{fetchImpl:async()=>({ok:false,status:502})}),/502/);
});
