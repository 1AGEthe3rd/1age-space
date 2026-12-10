import test from 'node:test';
import assert from 'node:assert/strict';
import {residentialTypes,residentialClear,walkResidential,searchResidentialTypes} from '../hq1/portland/residential-block.mjs';
test('four distinct residential types, searchable and collision-blocking',()=>{
 assert.equal(residentialTypes.length,4);
 assert.equal(searchResidentialTypes('apartment')[0].id,'apartments');
 assert.equal(searchResidentialTypes('housing').length,4);
 assert.equal(searchResidentialTypes('restaurant').length,0);
 assert.ok(residentialTypes.every(p=>!residentialClear(p.x,p.z)));
 assert.equal(residentialClear(-6,21),true);
});
test('walk remains outside buildings and bounds',()=>{
 for(const p of residentialTypes){
  const start={x:0,z:p.z},next=walkResidential(start,p.x,0);
  assert.ok(residentialClear(next.x,next.z));assert.notEqual(next.x,p.x);
 }
 const edge=walkResidential({x:0,z:0},0,100);assert.ok(edge.z<26);
 assert.throws(()=>walkResidential({x:0,z:0},NaN,0));
});
