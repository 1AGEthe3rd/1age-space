import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,walkable,walkStep,zoneAt,obstacles} from '../homes/layout.mjs';
test('original demo has an accessible courtyard-to-living-to-bedroom path',()=>{
 let p={x:spawn.x,z:spawn.z};
 assert.equal(zoneAt(p.x,p.z),'Courtyard');
 for(let i=0;i<23;i++)p=walkStep(p,0,-.25);
 assert.equal(zoneAt(p.x,p.z),'Living space');
 for(let i=0;i<21;i++)p=walkStep(p,0,-.25);
 assert.equal(zoneAt(p.x,p.z),'Bedroom');
 for(let i=0;i<48;i++)p=walkStep(p,0,.25);
 assert.equal(zoneAt(p.x,p.z),'Courtyard');
});
test('walls, furniture, world boundaries and oversized steps cannot be crossed',()=>{
 for(const o of obstacles)assert.equal(walkable(o.x,o.z),false);
 assert.equal(walkable(10,0),false);assert.equal(walkable(NaN,0),false);
 let p={x:0,z:-5.5};for(let i=0;i<10;i++)p=walkStep(p,0,-50);
 assert.ok(p.z>-5.7);
 const next=walkStep({x:0,z:8},100,0);assert.ok(next.x<=.300001);
});
