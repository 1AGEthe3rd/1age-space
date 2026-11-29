import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityVehicleMotion,overlapsVehicle} from '../world/gameplay/city-vehicle-motion.mjs';
import {fitsRoad} from '../hq1/portland/crossings.mjs';
import {fitsCityRoad} from '../hq2/world-driving.mjs';
import {constrainChase} from '../world/gameplay/driving-session.mjs';
const forward={gas:1,brake:0,steer:0},reverse={gas:0,brake:1,steer:0},stop={gas:1,brake:1,steer:0};
function run(m,seconds,input,parked=[],hz=60){for(let i=0;i<seconds*hz;i++)m.update(1/hz,input,parked);}
test('Portland runtime uses fixed step, responsive throttle, safe brake and reverse',()=>{
 const m=createCityVehicleMotion({x:0,z:45,heading:0,driverSide:1,fitsRoad});
 run(m,2,forward);assert.ok(m.car.z<40&&m.car.speed>4);assert.equal(m.car.driverSide,1);
 run(m,3,stop);assert.equal(m.car.speed,0);const z=m.car.z;
 run(m,2,reverse);assert.ok(m.car.z>z&&m.car.speed<0&&m.car.reverse);
 m.stop();assert.equal(m.car.speed,0);assert.equal(m.pose.z,m.car.z);
});
test('same city motion at 30 and 60 fps; collision stops before parked vehicle',()=>{
 const spawn={x:0,z:45,heading:0,driverSide:1,fitsRoad},a=createCityVehicleMotion(spawn),b=createCityVehicleMotion(spawn);
 run(a,3,forward,[],30);run(b,3,forward,[],60);assert.ok(Math.abs(a.car.z-b.car.z)<1e-8);
 const parked={x:0,z:30,heading:0};const c=createCityVehicleMotion(spawn);
 run(c,8,forward,[parked]);assert.equal(c.car.speed,0);assert.ok(c.car.z>34.1);assert.equal(overlapsVehicle(c.car,parked),false);
});
test('Washington uses same adapter with mapped road predicate, respects edges',()=>{
 const segments=[{a:[0,-50],b:[0,50],width:7}];
 const fits=(x,z,h)=>fitsCityRoad(x,z,h,segments,()=>true);
 const m=createCityVehicleMotion({x:0,z:15,heading:0,driverSide:-1,fitsRoad:fits});
 run(m,2,forward);assert.ok(m.car.z<11);assert.equal(m.car.driverSide,-1);
 run(m,5,{...forward,steer:1});assert.ok(fits(m.car.x,m.car.z,m.car.heading));assert.equal(m.car.speed,0);
});
test('camera probe retracts before horizontal building blocker',()=>{
 const p=constrainChase({x:0,z:0},{x:0,y:3.5,z:7},(x,z)=>z<3);
 assert.ok(p.z<3&&p.z>1);assert.equal(p.y,3.5);
});
