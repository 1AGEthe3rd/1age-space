import test from 'node:test';
import assert from 'node:assert/strict';
import {createIntersectionTraffic,createIntersectionController,approaches} from '../world/gameplay/intersection-controller.mjs';
import {stairHeight,stairSpec,createStairScene} from '../world/gameplay/stair-surface.mjs';
import {createSceneTransition,cityCinematicTarget} from '../world/gameplay/cinematic-camera.mjs';
import {driveCamera} from '../world/gameplay/driving-session.mjs';
import * as T from '../space/shared/three.module.js';
test('shared HQ2 controller supports twelve model slots and conflicting axes never release together',()=>{
 const sim=createIntersectionTraffic();assert.equal(approaches.length,4);assert.equal(sim.cars.length,12);
 for(let i=0;i<6000;i++){sim.tick(.05);assert.ok(sim.controller.phase('x')==='red'||sim.controller.phase('z')==='red');assert.ok(sim.cars.every(c=>Number.isFinite(c.s)&&Number.isFinite(c.speed)));}
 const controller=createIntersectionController();for(let i=0;i<600;i++)controller.tick(.05,true);assert.equal(controller.allRed,true);
});
test('staircase geometry and elevation follow twenty steps, landings and bounds',()=>{
 assert.equal(stairSpec.steps,20);assert.equal(stairHeight(0,6),0);assert.equal(stairHeight(0,-7),3.2);assert.equal(stairHeight(3,0),null);
 for(let i=0;i<20;i++)assert.ok(Math.abs(stairHeight(0,stairSpec.lowerZ-(i+.5)*stairSpec.run)-(i+1)*stairSpec.rise)<1e-9);
 const lab=createStairScene(T);assert.equal(lab.clear(3,0),false);assert.equal(lab.surfaceHeight(0,-7),3.2);
});
test('scene transition swaps under full cover once, and reduced motion bypasses fades',()=>{
 const t=createSceneTransition();let count=0;
 assert.ok(t.start(()=>{assert.equal(t.opacity,1);count++;}));assert.equal(t.start(()=>{}),false);
 for(let i=0;i<20;i++)t.tick(.05);assert.equal(count,1);assert.equal(t.active,false);assert.equal(t.opacity,0);
 const r=createSceneTransition({reducedMotion:true});assert.ok(r.start(()=>count++));assert.equal(r.active,false);assert.equal(count,2);
});
test('four shared driving camera modes remain finite and do not modify player pose',()=>{
 const car={x:0,z:0,heading:0,speed:0},camera=new T.PerspectiveCamera(),controls={look:{x:0,y:0}};
 for(let view=0;view<4;view++){const look={yaw:0,pitch:0};for(let i=0;i<60;i++)driveCamera(camera,car,view,look,controls,.05,{clear:()=>true});assert.ok(camera.position.toArray().every(Number.isFinite));}
 assert.notEqual(cityCinematicTarget(car,{yaw:0,pitch:0},1).x,cityCinematicTarget(car,{yaw:0,pitch:0},0).x);assert.deepEqual(car,{x:0,z:0,heading:0,speed:0});
});
