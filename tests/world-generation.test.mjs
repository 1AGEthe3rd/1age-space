import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {compileFootprintTile,findSpawn,canWalk,stepWalk,projectAround} from '../world/generation/footprints.mjs';
async function sample(name){return JSON.parse(await readFile(new URL('../space/data/buildings/'+name+'.json',import.meta.url),'utf8'));}
test('compile existing licensed footprint samples without inventing attributes',async()=>{
 for(const [name,count] of [['portland-area',23],['vancouver-wa-area',95]]){
  const tile=await sample(name),s=compileFootprintTile(tile);assert.equal(s.buildings.length,count);assert.equal(s.sourceCount,count);assert.equal(s.completeCoverage,false);
  assert.deepEqual(s.buildings.map(b=>b.id),tile.features.map(f=>f.id));assert.ok(s.buildings.every(b=>b.height===3&&b.representation==='illustrative-exterior'&&Number.isFinite(b.bounds.minX)));
  assert.ok(canWalk(s,findSpawn(s).x,findSpawn(s).z));
  const b=s.buildings[0];const protectedArea={minX:b.bounds.minX-1,maxX:b.bounds.maxX+1,minZ:b.bounds.minZ-1,maxZ:b.bounds.maxZ+1};
  const filtered=compileFootprintTile(tile,{protectedAreas:[protectedArea]});assert.ok(filtered.suppressed>=1);assert.ok(!filtered.buildings.some(f=>f.id===b.id));assert.equal(filtered.buildings.length+filtered.suppressed,count);
 }
});
test('local projection uses metres and north is negative z',()=>{const p=projectAround(-122,45);assert.deepEqual(p([-122,45]),[0,0]);assert.ok(p([-122,45.001])[1]<-110);assert.ok(p([-121.999,45])[0]>78);assert.throws(()=>p([Infinity,45]));});
const tile={type:'FeatureCollection',bbox:[-.001,-.001,.001,.001],features:[{type:'Feature',id:'fixture-1',geometry:{type:'Polygon',coordinates:[[[-.0001,-.0001],[.0001,-.0001],[.0001,.0001],[-.0001,.0001],[-.0001,-.0001]],[[-.00004,-.00004],[-.00004,.00004],[.00004,.00004],[.00004,-.00004],[-.00004,-.00004]]]}}]};
test('polygon collisions respect holes, wall edges and movement bounds',()=>{const s=compileFootprintTile(tile);assert.equal(canWalk(s,0,0),true);assert.equal(canWalk(s,8,0),false);assert.equal(canWalk(s,4.45,0),false);assert.equal(canWalk(s,120,0),false);let p={x:15,z:0};for(let i=0;i<100;i++)p=stepWalk(s,p,-100,0);assert.ok(p.x>11);assert.ok(canWalk(s,p.x,p.z));});
test('fail closed for unclosed ring, duplicate IDs, bad extent or oversized payload',()=>{
 for(const mutate of [c=>c.features[0].geometry.coordinates[0].pop(),c=>c.features.push(c.features[0]),c=>c.bbox=[-1,-1,1,1],c=>c.features=Array(201).fill(c.features[0])]){const c=structuredClone(tile);mutate(c);assert.throws(()=>compileFootprintTile(c));}
});
