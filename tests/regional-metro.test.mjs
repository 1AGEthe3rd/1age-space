import test from 'node:test';
import assert from 'node:assert/strict';
import {patterns,stationIndex,stationNames,stationLines,findRegionalRoute} from '../hq2/regional-metro.mjs';
test('six lines, eight service patterns, 98 unique stations',()=>{
 assert.equal(Object.keys(patterns).length,8);
 assert.equal(new Set(stationIndex.flatMap(s=>s.lines)).size,6);
 assert.equal(stationNames.length,98);
 assert.equal(new Set(stationIndex.map(s=>s.id)).size,98);
 assert.deepEqual(stationLines("L'Enfant Plaza").sort(),['blue','green','orange','silver','yellow']);
 assert.deepEqual(stationIndex.filter(s=>s.airportCode).map(s=>s.airportCode).sort(),['DCA','IAD']);
});
test('Anacostia reaches every indexed station and all ride edges are adjacent',()=>{
 for(const destination of stationNames){
  const route=findRegionalRoute('Anacostia',destination);
  assert.equal(route.stations.at(-1),destination);
  for(const step of route.segments){
   if(step.type==='ride')assert.equal(Math.abs(patterns[step.pattern].indexOf(step.from)-patterns[step.pattern].indexOf(step.to)),1);
   else assert.ok(patterns[step.fromPattern].includes(step.station)&&patterns[step.toPattern].includes(step.station));
  }
 }
});
test('branch terminals and invalid stations remain distinct',()=>{
 assert.equal(patterns['yellow-mt-vernon'].at(-1),'Mt Vernon Sq');
 assert.equal(patterns['silver-new-carrollton'].at(-1),'New Carrollton');
 assert.equal(patterns['silver-largo'].at(-1),'Downtown Largo');
 assert.equal(findRegionalRoute('Anacostia','unknown'),null);
});
