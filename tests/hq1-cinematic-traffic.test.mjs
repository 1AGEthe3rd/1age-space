import test from 'node:test';
import assert from 'node:assert/strict';
import {intersectionPhase,followingStep,controlledStopClearance} from '../world/gameplay/intersection-control.mjs';
import {createWalkCinema,cinematicDriveTarget} from '../world/gameplay/cinematic-camera.mjs';
import {normalizeSignalInventory} from '../hq1/portland/signal-inventory.mjs';
import {planStreetFleet,stepStreetFleet} from '../world/gameplay/street-traffic.mjs';
import {legacyTrafficLanes} from '../hq1/portland/street-traffic.mjs';
test('coordinated through phases never simultaneously release conflicting axes',()=>{
 for(let t=-60;t<120;t+=.1){const p=intersectionPhase(t);assert.ok(p.ns==='red'||p.ew==='red');assert.equal(p.pedestrian,'dont-walk');assert.equal(p.source,'simulation');}
 assert.equal(intersectionPhase(28).ns,'red');assert.equal(intersectionPhase(30).ew,'green');assert.equal(intersectionPhase(NaN).ns,'red');
});
test('red/yellow stops before line and green releases; following bound cannot be exceeded',()=>{
 let offset=10,speed=7;
 for(let i=0;i<600;i++){const stop=controlledStopClearance(offset,5,30,'red');const m=followingStep({speed,targetSpeed:7,stopClearance:stop,dt:.05});offset+=m.distance;speed=m.speed;}
 assert.ok(offset+2.5<=30-.149);assert.ok(speed<.001);
 const m=followingStep({speed,targetSpeed:7,stopClearance:controlledStopClearance(offset,5,30,'green'),dt:.1});assert.ok(m.distance>0);
 assert.ok(followingStep({speed:10,targetSpeed:10,frontClearance:.02,dt:.1}).distance<=.02);
});
test('bounded preview vehicles retain bumper spacing after long runs',()=>{
 const fleet=planStreetFleet(legacyTrafficLanes,{maxCount:8});
 for(let i=0;i<2000;i++){stepStreetFleet(fleet,.1,'preview',1);for(const a of fleet)for(const b of fleet){if(a===b||a.lane.id!==b.lane.id)continue;const gap=(b.offset-a.offset+a.lane.length)%a.lane.length-(a.model.length+b.model.length)/2;assert.ok(gap>=1.999999);}}
 assert.equal(stepStreetFleet(fleet,.1,'live').active,0);
});
test('camera assistance respects manual look, reduced motion and missing floor geometry',()=>{
 const c=createWalkCinema();let r;
 for(let i=0;i<20;i++)r=c.tick(.05,{moving:true,currentFloor:0,aheadFloor:1,distance:1.2});assert.ok(r.pitchOffset>0);
 assert.equal(c.tick(.05,{moving:true,currentFloor:0,aheadFloor:1,manualLook:true}).pitchOffset,0);
 assert.equal(createWalkCinema({reducedMotion:true}).tick(.05,{moving:true,currentFloor:0,aheadFloor:1}).pitchOffset,0);
 assert.equal(createWalkCinema().tick(.05,{moving:true}).pitchOffset,0);
 const p={x:1,z:2,heading:0};assert.notEqual(cinematicDriveTarget(p,0,1).x,cinematicDriveTarget(p,8,0).x);assert.deepEqual(p,{x:1,z:2,heading:0});
});
test('signal source retains geographic locations, not inferred equipment or controller release',()=>{
 const d=normalizeSignalInventory({metadata:{complete:true},features:[{properties:{OBJECTID:1,AssetID:'fixture',SignalType:1},geometry:{type:'Point',coordinates:[-122.67,45.56]}}]});
 assert.equal(d.summary.signals,1);assert.equal(d.summary.controlledIntersections,0);assert.equal(d.records[0].controlEnabled,false);assert.equal(d.records[0].fixtureStatus,'unverified');
});
