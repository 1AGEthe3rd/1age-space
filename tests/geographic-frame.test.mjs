import test from 'node:test';import assert from 'node:assert/strict';import {createGeographicFrame} from '../world/gameplay/geographic-frame.mjs';
const f=createGeographicFrame({latitude:38.86735,longitude:-76.98865});
test('origin and cardinal directions',()=>{assert.deepEqual(Object.values(f.project(38.86735,-76.98865,0)).map(Math.abs),[0,0,0]);assert.ok(f.project(38.868,-76.98865,0).z<0);assert.ok(f.project(38.86735,-76.98765,0).x>0);assert.ok(Math.abs(f.project(38.86735,-76.98865,10).y-10)<1e-6);assert.deepEqual(f.tile(-1,320),[-1,1]);});
test('missing elevation is not silently replaced',()=>assert.throws(()=>f.project(38.8,-77)));
