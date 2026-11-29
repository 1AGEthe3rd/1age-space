import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../space/shared/three.module.js';
import {createSedanVisual,sedanDimensions,lowerSide} from '../world/gameplay/sedan-visual.mjs';
test('original sedan geometry has finite vertices and fits conservative vehicle footprint',()=>{
 const scene=new T.Scene();const m=createSedanVisual(scene);let meshes=0;
 m.root.traverse(o=>{if(o.isMesh){meshes++;const p=o.geometry.attributes.position;assert.ok(p.count>0);assert.ok(Array.from(p.array).every(Number.isFinite));}});
 assert.ok(meshes>35);assert.equal(m.wheels.length,4);assert.ok(sedanDimensions.width<=1.84);assert.ok(sedanDimensions.length<=4.1);
 assert.ok(lowerSide(1.3)>.70);assert.ok(lowerSide(0)<.3);
});
test('sedan poses steering, suspension, spinning wheels and cockpit without exceptions',()=>{
 const scene=new T.Scene(),m=createSedanVisual(scene,{driverSide:1});m.pose({x:2,y:.1,z:-3,heading:.4,pitch:.03,roll:-.04,steer:.2,wheelSpin:1.4,suspension:[.02,0,0,-.02]},{lights:true,wet:true,braking:true});
 assert.equal(m.root.position.z,-3);assert.equal(m.wheels[0].pivot.rotation.y,.2);assert.equal(m.wheels[2].pivot.rotation.y,0);assert.equal(m.wheels[0].spin.rotation.x,-1.4);assert.equal(m.body.rotation.z,-.04);
 m.cockpit(true);m.cockpit(false);
});
