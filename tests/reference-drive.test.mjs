import test from 'node:test';
import assert from 'node:assert/strict';
import {createReferenceCar,stepReferenceCar,createFixedStep,interpolateReference,labHeight,labFits,sampleGround,referenceSpec} from '../world/gameplay/reference-drive.mjs';
import {createFrameSampler} from '../world/gameplay/performance-sample.mjs';
const flat={height:()=>0,fits:()=>true};
const gas={gas:1,brake:0,steer:0},brake={gas:0,brake:1,steer:0};
const dt=1/60;
function run(c,n,input,course=flat){for(let i=0;i<n;i++)stepReferenceCar(c,input,dt,course);}
test('same simulation across 30, 60 and 120 Hz rendering',()=>{
 const samples=[];
 for(const hz of [30,60,120]){const c=createReferenceCar();const clock=createFixedStep(d=>stepReferenceCar(c,gas,d,flat));for(let i=0;i<3*hz;i++)clock.advance(1/hz);samples.push(c);}
 for(const c of samples.slice(1)){assert.ok(Math.abs(c.z-samples[0].z)<1e-8);assert.ok(Math.abs(c.speed-samples[0].speed)<1e-8);}
 assert.ok(samples[0].speed>6&&samples[0].speed<=referenceSpec.forwardLimit);
});
test('brake before reverse, bounded speed, forward recovery and wet braking',()=>{
 const dry=createReferenceCar(),wet=createReferenceCar();run(dry,240,gas);run(wet,240,gas);
 stepReferenceCar(dry,brake,dt,flat);stepReferenceCar(wet,{...brake,wet:true},dt,flat);assert.ok(dry.speed<wet.speed);
 assert.equal(dry.reverse,false);
 run(dry,300,brake);assert.equal(dry.reverse,true);assert.ok(dry.speed<0&&dry.speed>=-referenceSpec.reverseLimit);
 run(dry,240,gas);assert.equal(dry.reverse,false);assert.ok(dry.speed>0);
});
test('course climbs, suspension remains bounded and obstacle stops vehicle',()=>{
 const c=createReferenceCar();c.z=10;c.y=sampleGround(c).y;const initial=c.y;run(c,180,gas,{height:labHeight,fits:labFits});
 assert.ok(c.y>initial+.2);assert.ok(c.suspension.every(v=>Math.abs(v)<=.18));assert.ok(c.wheelSpin>0);
 const obstacle=createReferenceCar();obstacle.x=10;obstacle.z=0;obstacle.y=sampleGround(obstacle).y;
 run(obstacle,600,gas,{height:labHeight,fits:labFits});assert.equal(obstacle.speed,0);assert.equal(obstacle.collision,true);assert.ok(obstacle.z>-14);assert.ok(labFits(obstacle.x,obstacle.z,obstacle.heading));
});
test('fixed step bounds catchup and interpolates without changing authoritative car',()=>{
 let count=0;const clock=createFixedStep(()=>count++);assert.equal(clock.advance(20).steps,6);assert.equal(count,6);
 clock.reset();assert.equal(clock.advance(0).steps,0);
 const a=createReferenceCar(),b={...a,z:a.z-2};assert.equal(interpolateReference(a,b,.5).z,a.z-1);assert.equal(b.z,a.z-2);
 assert.throws(()=>stepReferenceCar(a,gas,.1,flat));
});
test('performance summary measures frame intervals and renderer counters',()=>{
 const s=createFrameSampler();for(let i=0;i<=60;i++)s.push(i*20);
 const m=s.snapshot({render:{calls:20,triangles:900},memory:{geometries:6,textures:1}});
 assert.equal(m.averageFPS,50);assert.equal(m.p95FrameMs,20);assert.equal(m.drawCalls,20);assert.equal(m.triangles,900);s.reset();assert.equal(s.snapshot(),null);
});
