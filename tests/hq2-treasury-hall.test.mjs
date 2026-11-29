import test from 'node:test';
import assert from 'node:assert/strict';
import {exhibits,spawn,treasuryClear,exhibitApproach} from '../hq2/treasury-model.mjs';
test('central hall and entrance remain clear, walls reject movement',()=>{
 assert.ok(treasuryClear(0,spawn));
 assert.equal(treasuryClear(11,0),false);
 assert.equal(treasuryClear(0,15),false);
 assert.equal(treasuryClear(NaN,0),false);
 for(let i=0;i<=100;i++)assert.ok(treasuryClear(0,13.2-26*i/100));
});
test('all four exhibits have clear access without walking through fixtures',()=>{
 assert.equal(exhibits.length,4);
 for(const e of exhibits){
  assert.equal(treasuryClear(e.x,e.z),false);
  const p=exhibitApproach(e);
  for(let i=0;i<=20;i++)assert.ok(treasuryClear(p.x*i/20,p.z));
 }
});
