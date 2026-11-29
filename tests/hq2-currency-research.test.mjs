import test from 'node:test';
import assert from 'node:assert/strict';
import {launchState,launchGates,readiness,responsibilities} from '../hq2/treasury-research/research-model.mjs';
test('review checklist never activates financial activity',()=>{
 assert.equal(readiness().remaining.length,7);
 assert.equal(readiness(launchGates).reviewComplete,true);
 assert.equal(readiness(launchGates).liveEnabled,false);
 assert.equal(readiness(['unknown']).reviewComplete,false);
 assert.equal(readiness(null).remaining.length,7);
 for(const [key,value] of Object.entries(launchState))if(key!=='mode')assert.equal(value,false);
});
test('proposed Treasury, Mint, Cash, Exchange and token roles are distinct',()=>{
 assert.equal(new Set(responsibilities.map(r=>r.id)).size,5);
});
