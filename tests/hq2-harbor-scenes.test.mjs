import test from 'node:test';
import assert from 'node:assert/strict';
import {layout,harborSuites,harborZone,harborClear} from '../hq2/harbor-model.mjs';
test('three distinct zones and reversible preview connections',()=>{
 assert.deepEqual(Object.keys(layout),['waterfront','arrival','alexandriaStation','alexandria','resort']);
 for(const [zone,plan] of Object.entries(layout)){
  assert.equal(harborZone(harborSuites[zone]),zone);
  for(const station of plan.stations)if(station.target){
   assert.ok(layout[station.target].stations.some(s=>s.target===zone));
  }
 }
 assert.equal(harborZone({type:'harbor-resort'}),null);
});
test('spawn, walking corridor and interaction approaches remain clear',()=>{
 for(const [zone,plan] of Object.entries(layout)){
  assert.ok(harborClear(zone,0,plan.spawn));
  assert.equal(harborClear(zone,100,0),false);
  assert.equal(harborClear(zone,NaN,0),false);
  for(const station of plan.stations){
   for(let i=0;i<=20;i++)assert.ok(harborClear(zone,station.x*i/20,station.z));
  }
  for(const [a,b,c,d] of plan.blocks)assert.equal(harborClear(zone,(a+b)/2,(c+d)/2),false);
 }
});
test('only independent practice table marker exists, no money action',()=>{
 const stations=Object.values(layout).flatMap(x=>x.stations);
 assert.equal(stations.filter(s=>s.practice).length,1);
 assert.equal(stations.find(s=>s.practice).id,'practice');
});
