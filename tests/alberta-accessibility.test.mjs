import assert from 'node:assert/strict';
import test from 'node:test';
import {albertaCrossingApproaches,buildAlbertaCrossingAccess} from '../hq1/portland/alberta-accessibility.mjs';

test('Alberta has four modeled curb-ramp approaches at the existing crossings',()=>{
  assert.equal(albertaCrossingApproaches.length,4);
  assert.deepEqual(albertaCrossingApproaches.map(a=>a.id),['west-south','west-north','east-south','east-north']);
  assert.ok(albertaCrossingApproaches.every(a=>a.physicalPlacementVerified===false));
});
test('each approach builds a ramp, landing, detectable warning field and edge contrast',()=>{
  const meshes=[];
  const built=buildAlbertaCrossingAccess({box:(...args)=>{const mesh={args,rotation:{z:0}};meshes.push(mesh);return mesh;}});
  assert.equal(built.length,4);
  assert.equal(meshes.length,4*(1+1+30+2));
  for(const item of built){
    assert.ok(item.landing.args[1]>.0);
    assert.ok(Math.abs(item.ramp.rotation.z)>.05);
    assert.ok(item.approach.modelX!==0);
  }
});
