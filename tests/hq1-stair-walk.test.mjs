import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../space/shared/three.module.js';
import {createStairScene,stairHeight,stairSpec} from '../world/gameplay/stair-surface.mjs';
import {createSurfaceWalker} from '../world/gameplay/surface-walker.mjs';
import {createWalkCinema} from '../world/gameplay/cinematic-camera.mjs';
test('every tread and landing has an actual matching rendered collision-surface elevation',()=>{
 const lab=createStairScene(T);lab.scene.updateMatrixWorld(true);
 const ray=new T.Raycaster();const positions=[6,-7,...Array.from({length:20},(_,i)=>stairSpec.lowerZ-(i+.5)*stairSpec.run)];
 for(const z of positions){ray.set(new T.Vector3(0,9,z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(lab.scene.children,true)[0];assert.ok(hit);assert.ok(Math.abs(hit.point.y-stairHeight(0,z))<1e-6,'tread '+z);}
});
test('walk ascending and descending all twenty physical risers; smooth camera stays close to actual height',()=>{
 const walker=createSurfaceWalker({surfaceHeight:stairHeight,x:0,z:6});
 const up=new Set(),down=new Set();for(let i=0;i<200;i++){const p=walker.step(0,-.065);up.add(p.floor);const y=walker.cameraY(.025);assert.ok(Math.abs(y-p.eyeY)<=.120001);}
 assert.equal(up.size,21);assert.equal(walker.pose.floor,3.2);
 for(let i=0;i<200;i++){const p=walker.step(0,.065);down.add(p.floor);assert.equal(walker.cameraY(.025,{reducedMotion:true}),p.eyeY);}
 assert.equal(down.size,21);assert.equal(walker.pose.floor,0);assert.ok(Math.abs(walker.pose.z-6)<1e-7);
});
test('surface walker stops at walls, rejects missing floors, large steps and invalid displacements',()=>{
 const walker=createSurfaceWalker({surfaceHeight:stairHeight,x:0,z:0});for(let i=0;i<30;i++)walker.step(.1,0);assert.ok(walker.pose.x<=1.7);
 assert.throws(()=>walker.step(NaN,0));assert.throws(()=>walker.step(1,0));
 const cliff=createSurfaceWalker({surfaceHeight:(x,z)=>z>=0?0:z>-.1?null:3.2,x:0,z:.05});cliff.step(0,-.5);assert.ok(cliff.pose.z>=0);assert.equal(cliff.pose.floor,0);
 const rise=createSurfaceWalker({surfaceHeight:(x,z)=>z>=0?0:.4,x:0,z:.05});rise.step(0,-.2);assert.equal(rise.pose.floor,0);
});
test('look ahead follows physical surface and manual override never moves authoritative pose',()=>{
 const walker=createSurfaceWalker({surfaceHeight:stairHeight,x:0,z:1});const cinema=createWalkCinema();
 const before=walker.pose,ahead=walker.lookAhead(0,-1);assert.ok(ahead>before.floor);
 let r;for(let i=0;i<30;i++)r=cinema.tick(.05,{moving:true,currentFloor:before.floor,aheadFloor:ahead});assert.ok(r.pitchOffset>0);
 r=cinema.tick(.05,{moving:true,currentFloor:before.floor,aheadFloor:walker.lookAhead(0,1),manualLook:true});assert.equal(r.pitchOffset,0);assert.deepEqual(walker.pose,before);
 const top=createSurfaceWalker({surfaceHeight:stairHeight,x:0,z:-4});const down=createWalkCinema();for(let i=0;i<30;i++)r=down.tick(.05,{moving:true,currentFloor:top.pose.floor,aheadFloor:top.lookAhead(0,1)});assert.ok(r.pitchOffset<0);
 for(let i=0;i<40;i++)r=down.tick(.05,{moving:false});assert.ok(Math.abs(r.pitchOffset)<.001);
});
