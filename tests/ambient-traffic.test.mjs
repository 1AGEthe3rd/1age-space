import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../space/shared/three.module.js';
import {trafficProfile,createTrafficFleet,advanceTraffic,createAmbientTraffic} from '../world/gameplay/ambient-traffic.mjs';
const lanes=[{x:5,direction:-1},{x:15,direction:1}];
test('no invented live conditions or density from a long-route ETA',()=>{
 assert.equal(trafficProfile('live',{minutes:20}).kind,'unavailable');
 assert.equal(trafficProfile('live',{speedKph:0,freeFlowKph:90}).speed,0);
 assert.equal(trafficProfile('live',{speedKph:30,freeFlowKph:90}).kind,'estimated');
 assert.equal(trafficProfile('off').count,0);assert.equal(trafficProfile('preview').kind,'preview');
});
test('bounded fleet follows lane positions and direction, including wraparound',()=>{
 const fleet=createTrafficFleet(1770,lanes);assert.equal(fleet.length,48);
 advanceTraffic(fleet,trafficProfile('preview'),1770,1);
 const before=fleet.map(c=>c.z);
 advanceTraffic(fleet,trafficProfile('preview'),1770,.05);
 for(let i=0;i<fleet.length;i++){const c=fleet[i];assert.equal(c.x,lanes[i%2].x);assert.ok(Math.abs(c.z)<=885);assert.ok((c.z-before[i])*c.direction>0);}
 assert.equal(fleet.filter(c=>c.visible).length,12);
 advanceTraffic(fleet,trafficProfile('off'),1770,.05);assert.ok(fleet.every(c=>!c.visible));
});
test('3D fleet is optional, local and supports both travel directions',()=>{
 const scene=new T.Scene(),cars=createAmbientTraffic(T,scene,{length:1770,lanes});
 assert.equal(cars.tick(.05),'preview');assert.equal(cars.group.children.filter(c=>c.visible).length,12);
 cars.setMode('live');assert.equal(cars.tick(.05),'unavailable');assert.equal(cars.group.children.filter(c=>c.visible).length,0);
 cars.setMode('off');assert.equal(cars.tick(.05),'off');
});
