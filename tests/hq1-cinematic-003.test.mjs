import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../space/shared/three.module.js';
import {createTrafficLab} from '../world/gameplay/intersection-lab.mjs';
import {addStopBarEvidence} from '../hq1/portland/stop-bar-evidence.mjs';
import {normalizeSignalInventory} from '../hq1/portland/signal-inventory.mjs';
const a=[-122.66,45.56];
test('shared lab uses twelve real-model vehicles and one coordinated controller',()=>{
 const lab=createTrafficLab(T);assert.equal(lab.vehicleMeshes.length,12);assert.equal(lab.signalFixtures.length,4);
 for(let i=0;i<4000;i++){lab.trafficTick(.05);const c=lab.simulation.controller;assert.ok(c.phase('x')==='red'||c.phase('z')==='red');}
 assert.ok(lab.vehicleMeshes.every(m=>m.userData.vehicleModelId&&m.position.toArray().every(Number.isFinite)));
 assert.ok(lab.signalFixtures.every((f,i)=>f.heads[0].phase===lab.simulation.controller.phase(lab.simulation.cars[i*3].approach.axis)));
});
test('nearby stop bars remain review only and ambiguous bars are excluded',()=>{
 const inv=normalizeSignalInventory({metadata:{complete:true},features:[{properties:{OBJECTID:1,SignalType:2510},geometry:{type:'Point',coordinates:a}}]});
 const site={id:1,nodePoint:inv.records[0].point,controlEnabled:false};
 const review={type:'HQ1SignalSiteReview',version:1,reviewOnly:true,drivable:false,sites:[site],summary:{},limitations:[]};
 const fixture={metadata:{complete:true},features:[{properties:{OBJECTID:5,LineType:3622,LineStyle:'SBS'},geometry:{type:'LineString',coordinates:[[a[0]-.00003,a[1]],[a[0]+.00003,a[1]]]} }]};
 const d=addStopBarEvidence(review,fixture);assert.equal(d.summary.nearbyStopBars,1);assert.equal(d.stopBarEvidence.bars[0].approachId,null);assert.equal(d.summary.controlledIntersections,0);
 const ambiguous=addStopBarEvidence({...review,sites:[site,{...site,id:2}]},fixture);assert.equal(ambiguous.summary.nearbyStopBars,0);assert.equal(ambiguous.summary.stopBarsUnresolved,1);
});
