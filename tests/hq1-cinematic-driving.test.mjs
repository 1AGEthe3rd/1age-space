import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../space/shared/three.module.js';
import {driveCamera,dragDriveLook,constrainChase} from '../world/gameplay/driving-session.mjs';
import {createSceneTransition} from '../world/gameplay/cinematic-camera.mjs';
const car={x:0,z:0,heading:0,speed:0,driverSide:1},neutral={look:{x:0,y:0}};
const fresh=()=>({yaw:0,pitch:0,manual:0,chase:null,stopBlend:0});
function frames(camera,look,view,options={},controls=neutral,n=100){for(let i=0;i<n;i++)driveCamera(camera,car,view,look,controls,.05,options);}
test('normal chase stays centered; cinematic stationary side shot returns toward chase on steering, throttle or braking intent',()=>{
 const camera=new T.PerspectiveCamera(),look=fresh();frames(camera,look,0);assert.ok(Math.abs(camera.position.x)<1e-8);
 frames(camera,look,3);assert.ok(camera.position.x>3);assert.ok(look.stopBlend>.99);
 frames(camera,look,3,{accelerating:true},neutral,30);assert.ok(Math.abs(camera.position.x)<.02);assert.ok(look.stopBlend<.001);
 assert.equal(car.x,0);assert.equal(car.z,0);
});
test('manual look and reduced motion suppress automatic side shot; cockpit preserves driver side',()=>{
 const camera=new T.PerspectiveCamera(),look=fresh();frames(camera,look,3);dragDriveLook(look,30,0);
 driveCamera(camera,car,3,look,neutral,.05);assert.equal(look.stopBlend,0);assert.ok(look.manual>0);
 const reduced=fresh();frames(camera,reduced,3,{reducedMotion:true});assert.equal(reduced.stopBlend,0);assert.ok(Math.abs(camera.position.x)<1e-8);
 driveCamera(camera,car,2,fresh(),neutral,.05);assert.ok(camera.position.x>0);
 driveCamera(camera,{...car,driverSide:-1},2,fresh(),neutral,.05);assert.ok(camera.position.x<0);
});
test('horizontal blocker probe limits exterior camera and does not mutate car',()=>{
 const camera=new T.PerspectiveCamera();frames(camera,fresh(),3,{clear:(x,z)=>z<3});assert.ok(camera.position.z<3);
 assert.ok(constrainChase(car,{x:0,y:3,z:7},(x,z)=>z<3).z<3);
 assert.deepEqual(car,{x:0,z:0,heading:0,speed:0,driverSide:1});
});
test('vehicle swap happens once under full cover; canceled fade does not execute callback',()=>{
 const t=createSceneTransition();let swaps=0;assert.ok(t.start(()=>{assert.equal(t.opacity,1);swaps++;}));assert.equal(t.start(()=>{}),false);
 for(let i=0;i<12;i++)t.tick(.05);assert.equal(swaps,1);assert.equal(t.active,false);
 assert.ok(t.start(()=>swaps++));t.cancel();t.tick(.1);assert.equal(swaps,1);
});
