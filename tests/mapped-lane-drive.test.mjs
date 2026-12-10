import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {mappedCarriageway,lanePose,createLaneSession} from '../world/gameplay/mapped-lane-drive.mjs';
const data=JSON.parse(readFileSync(new URL('../hq2/region-review/woodbridge.json',import.meta.url))),route=mappedCarriageway(data.roads,870344425);
test('joins only exact same-way endpoints in their source direction',()=>{assert.ok(route.length>600);assert.equal(route.lanes,3);assert.deepEqual(route.points[0],[106.6,640]);assert.deepEqual(route.points.at(-1),[385.2,0]);assert.equal(mappedCarriageway(data.roads.filter(r=>!(r[0]===870344425&&r[8][0][0]===245.7)),870344425),null);const p=lanePose(route,10,1);assert.ok(Object.values(p).every(Number.isFinite));});
test('accelerates, brakes, stays inside the lane bounds, stops at acquired boundary',()=>{const s=createLaneSession(route);for(let i=0;i<200;i++)s.tick(.05,{gas:1});assert.ok(s.player.distance>8);assert.ok(s.player.speed<=25);s.changeLane(-1);for(let i=0;i<100;i++)s.tick(.05,{gas:1});assert.ok(s.player.lane>=0&&s.player.lane<route.lanes);for(let i=0;i<15000;i++)s.tick(.05,{gas:1});assert.ok(s.finished);assert.equal(s.player.speed,0);assert.ok(s.player.distance<route.length);});
test('no lane changes into a nearby simulated vehicle',()=>{const s=createLaneSession(route);s.traffic[0].distance=s.player.distance+4;s.traffic[0].lane=0;assert.equal(s.changeLane(-1),false);});

import {drivingRoutes,drivingRoute} from '../hq2/drive-review/routes.mjs';
test('ten configured routes preserve source direction, valid lane geometry and bounded ends',()=>{
 assert.equal(drivingRoutes.length,10);assert.equal(drivingRoute('invalid').id,'woodbridge-a');
 for(const config of drivingRoutes){
  const data=JSON.parse(readFileSync(new URL('../hq2/region-review/'+config.area+'.json',import.meta.url)));
  const route=mappedCarriageway(data.roads,config.wayId);assert.ok(route&&route.length>150,config.id);
  assert.ok(route.lanes>=3&&route.lanes<=5,config.id);
  for(let lane=0;lane<route.lanes;lane++)for(const d of [8,route.length/2,route.length-8])assert.ok(Object.values(lanePose(route,d,lane)).every(Number.isFinite));
  const s=createLaneSession(route);for(let i=0;i<15000&&!s.finished;i++)s.tick(.05,{gas:1});
  assert.ok(s.finished,config.id);assert.equal(s.player.speed,0);assert.ok(s.player.distance<route.length);
 }
});
