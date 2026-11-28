import test from 'node:test';
import assert from 'node:assert/strict';
import {accessPoint,pedestrianApproach,pedestrianExit,shouldPrepareVehicle} from '../hq2/vehicle-access.mjs';
test('both sides remain accessible at different headings without crossing car',()=>{
 for(const heading of [0,Math.PI/2,Math.PI,-1.2]){
  const car={x:10,z:20,heading,driverSide:-1};
  const left=accessPoint(car,-1,2.3),right=accessPoint(car,1,2.3);
  assert.equal(pedestrianApproach(car,left,()=>true)?.side,-1);
  assert.equal(pedestrianApproach(car,right,()=>true)?.side,1);
  assert.equal(pedestrianApproach(car,car,()=>true),null);
  assert.equal(pedestrianApproach(car,left,()=>false),null);
 }
});
test('exit prefers driver side and falls back only to a clear opposite side',()=>{
 for(const heading of [0,Math.PI/2,Math.PI,-1.2]){
  const car={x:10,z:20,heading,driverSide:-1};
  const expected=accessPoint(car,-1,1.75,0);
  assert.deepEqual(pedestrianExit(car,()=>true),expected);
  const right=(x,z)=>(x-car.x)*Math.cos(heading)-(z-car.z)*Math.sin(heading)>0;
  const fallback=pedestrianExit(car,right);
  assert.ok(fallback&&right(fallback.x,fallback.z));
  assert.equal(pedestrianExit(car,()=>false),null);
 }
});
test('vehicle preparation can follow pedestrian arrival on streamed city tiles',()=>{
 assert.ok(shouldPrepareVehicle({x:0,z:0},{x:40,z:0}));
 assert.equal(shouldPrepareVehicle({x:0,z:0},{x:50,z:0}),false);
});
