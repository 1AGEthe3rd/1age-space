import test from 'node:test';
import assert from 'node:assert/strict';
import {vehicleModels,trafficModel,createVehicleFactory} from '../world/gameplay/vehicle-models.mjs';
import {trafficProfile,createTrafficFleet,advanceTraffic} from '../world/gameplay/ambient-traffic.mjs';
import {vehicleOffer} from '../world/gameplay/autos-catalog.mjs';
import {routeReading,trafficMaxAge} from '../world/gameplay/live-traffic.mjs';
import {weatherRegions} from '../world/gameplay/weather-regions.mjs';
import {portlandTransport,portlandTrafficProfile,portlandBoardLines,discoverVehicle} from '../hq1/portland/transportation.mjs';
import {sampleGrid,fetchTerrain,terrainMesh,terrainAreas} from '../hq1/portland/terrain-review.mjs';
import * as T from '../space/shared/three.module.js';
test('shared real vehicle catalog, manufacturer references and renderable distinct models',()=>{
 assert.equal(vehicleModels.length,4);assert.equal(new Set(vehicleModels.map(m=>m.id)).size,4);
 const create=createVehicleFactory(T);for(const m of vehicleModels){assert.ok(m.length>m.wheelbase&&m.width>1&&m.height>1);assert.match(m.source,/^https:/);const g=create(m,0);assert.equal(g.userData.vehicleModelId,m.id);assert.ok(g.children.length>10);const b=new T.Box3().setFromObject(g);assert.ok(!b.isEmpty());assert.ok(b.getSize(new T.Vector3()).toArray().every(Number.isFinite));assert.equal(discoverVehicle(m.id).offers.length,0);}
 assert.equal(trafficModel(4).id,vehicleModels[0].id);assert.equal(discoverVehicle('fake'),null);
});
test('Oregon weather and live traffic remain correctly isolated',()=>{
 assert.equal(portlandTransport.weather,weatherRegions.portland);assert.equal(portlandTransport.weather.station,'KPDX');
 assert.equal(portlandTransport.initialMode,'off');assert.equal(portlandTrafficProfile('live').kind,'unavailable');assert.equal(portlandTrafficProfile('preview').count,12);assert.equal(portlandTrafficProfile('off').count,0);
 assert.ok(portlandBoardLines().join(' ').includes('UNAVAILABLE'));assert.ok(!portlandBoardLines().join(' ').includes('I-95'));
 assert.equal(trafficProfile('live',null).count,0);
});
test('HQ2 reader rejects stale observations; inventory offers require explicit verified window',()=>{
 const now=Date.now();assert.equal(routeReading({statsState:'DATA_OK',travelTimeSecs:60,updateTime:new Date(now-trafficMaxAge-1).toISOString()},now),null);
 assert.equal(vehicleOffer({modelId:vehicleModels[0].id,status:'available',kind:'sale'},vehicleModels[0].id,now),null);
 const fleet=createTrafficFleet(200,[{x:-2,direction:1},{x:2,direction:-1}]);advanceTraffic(fleet,trafficProfile('preview'),200,.1);assert.equal(fleet.filter(c=>c.visible).length,12);
});
const area={id:'fixture',bounds:[-122.67,45.55,-122.66,45.56],columns:2,rows:2};
function fake(missing=false){return async (url,opts)=>{const p=JSON.parse(opts.body.get('geometry')).points;return {ok:true,json:async()=>({samples:p.slice(missing?1:0).reverse().map(([x,y])=>({location:{x,y},value:'21.5',attributes:{VerticalDatum:'fixture'}}))})};};}
test('terrain uses actual returned sample locations, metres and correctly indexed mesh',async()=>{
 assert.equal(terrainAreas.length,5);assert.equal(sampleGrid(area).length,4);
 const g=await fetchTerrain(area,{fetchImpl:fake()});assert.equal(g.samples.length,4);assert.equal(g.samples[0].elevationMeters,21.5);
 const mesh=terrainMesh(g);assert.equal(mesh.positions.length,12);assert.equal(mesh.indices.length,6);
 assert.ok(mesh.positions[3]>mesh.positions[0]);assert.ok(mesh.positions[8]>mesh.positions[2]);
 await assert.rejects(fetchTerrain(area,{fetchImpl:fake(true)}),/Incomplete/);
});
