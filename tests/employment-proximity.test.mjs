import test from 'node:test';import assert from 'node:assert/strict';import {nearbyEmployment} from '../world/gameplay/employment-proximity.mjs';
const now=Date.parse('2026-12-11T12:00:00Z'),position={x:0,z:0},businesses=[{id:'a',x:5,z:0},{id:'b',x:30,z:0}];
const job={id:'j',businessId:'a',title:'Test role',status:'open',verified:true,sourceUrl:'https://example.org/jobs/j',verifiedAt:'2026-12-11T11:00:00Z',expiresAt:'2026-12-12T12:00:00Z'};
const run=openings=>nearbyEmployment({position,businesses,openings,now});
test('only nearby verified active jobs appear',()=>{assert.equal(run([job,{...job,id:'k',businessId:'b'}]).length,1);assert.equal(run([job,job])[0].openings.length,1);});
test('expired, stale, unverified and unsafe links are hidden',()=>{for(const change of [{expiresAt:'2026-12-10'},{verifiedAt:'2026-12-09'},{verified:false},{sourceUrl:'javascript:alert(1)'},{status:'closed'},{businessId:'unknown'}])assert.deepEqual(run([{...job,...change}]),[]);});

test('malformed records and duplicate entrances do not break discovery',()=>{assert.equal(nearbyEmployment({position,businesses:[null,businesses[0],businesses[0]],openings:[null,job],now}).length,1);});
