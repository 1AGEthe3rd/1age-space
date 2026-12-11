import test from 'node:test';
import assert from 'node:assert/strict';
import {pdxSpawn,pdxGate,pdxPlanters,pdxWalkable,nearPdxGate} from './pdx-terminal.mjs';
test('PDX terminal spawn connects to gate by a clear central walkway',()=>{
  assert.ok(pdxWalkable(pdxSpawn.x,pdxSpawn.z));
  for(let z=pdxSpawn.z;z>=pdxGate.z;z-=.1)assert.ok(pdxWalkable(0,z));
  assert.ok(nearPdxGate(pdxGate.x,pdxGate.z));
  assert.equal(nearPdxGate(pdxSpawn.x,pdxSpawn.z),false);
});
test('PDX public hall bounds prevent walking through planters and counter zones',()=>{
  for(const p of pdxPlanters)assert.equal(pdxWalkable(p.x,p.z),false);
  for(const x of [-14,14])assert.equal(pdxWalkable(x,0),false);
  for(const z of [-26,26])assert.equal(pdxWalkable(0,z),false);
  assert.equal(pdxWalkable(10.7,13),false);
  assert.equal(pdxWalkable(-10.4,-14),false);
  assert.equal(nearPdxGate(5,-22),false);
});

import {pdxDisplayBays,pdxPublicDirectory} from './pdx-detail.mjs';
test('concession display collision preserves central and side aisles without assigned merchant positions',()=>{
 for(const b of pdxDisplayBays){assert.equal(pdxWalkable(b.x,b.z),false);assert.ok(pdxWalkable(Math.sign(b.x)*8,b.z));assert.equal(b.merchant,undefined);}
 for(let z=-24;z<24;z+=.1)assert.ok(pdxWalkable(0,z));
 assert.equal(pdxPublicDirectory.length,6);for(const b of pdxPublicDirectory){assert.ok(b.name);assert.equal(new URL(b.source).protocol,'https:');assert.equal(b.position,undefined);}
});
