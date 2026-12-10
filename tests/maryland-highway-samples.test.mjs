import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {mappedCarriageway} from '../world/gameplay/mapped-lane-drive.mjs';
for(const [name,ids,lengths] of [['laurel',[699146606,874045376],[1336.55,1056.53]],['baltimore',[952023910,24665480],[597.52,1132.47]]])test(name+' archive sample preserves directed geometry and four mapped lanes',()=>{
 const d=JSON.parse(readFileSync(new URL('../hq2/region-review/'+name+'.json',import.meta.url)));
 assert.equal(d.artifact,16437785446);assert.equal(d.roads.length,10);assert.equal(d.junctions.length,3);
 for(const [i,id] of ids.entries()){const r=mappedCarriageway(d.roads,id);assert.ok(r);assert.equal(r.lanes,4);assert.ok(Math.abs(r.length-lengths[i])<.1);assert.ok(r.points.every(p=>p.every(v=>Math.abs(v)<=640)));}
 const north=mappedCarriageway(d.roads,ids[0]),south=mappedCarriageway(d.roads,ids[1]);assert.ok(north.points.at(-1)[1]<north.points[0][1]);assert.ok(south.points.at(-1)[1]>south.points[0][1]);
});