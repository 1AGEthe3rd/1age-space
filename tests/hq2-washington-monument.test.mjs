import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../space/shared/three.module.js';
import {readFileSync} from 'node:fs';
import {monument as m,monumentBlocks,createWashingtonMonument} from '../hq2/washington-monument.mjs';
import {inMall,mallTiles,mallTreeBlocks} from '../hq2/national-mall.mjs';
const region=JSON.parse(readFileSync(new URL('../space/data/dmv.json',import.meta.url)));
test('public landmark matches documented approximate dimensions and existing Mall tile',()=>{
 const g=createWashingtonMonument(T),b=new T.Box3().setFromObject(g);
 assert.ok(Math.abs(b.max.y-m.height)<.001);assert.equal(g.children.length,4);
 const shaft=new T.Box3().setFromObject(g.children[0]);assert.ok(Math.abs(shaft.max.x-shaft.min.x-m.baseWidth)<.001);
 assert.equal(m.tile,Math.floor(m.x/320)+'_'+Math.floor(m.z/320));assert.ok(mallTiles.includes(m.tile));
});
test('monument collision, safe public arrival and protected ownership',()=>{
 assert.ok(monumentBlocks(m.x,m.z));assert.ok(!monumentBlocks(m.x+20,m.z));
 assert.ok(inMall(...m.arrival));assert.ok(!monumentBlocks(...m.arrival)&&!mallTreeBlocks(...m.arrival));
 const row=region.destinations.find(r=>r.id==='washington-monument');
 assert.deepEqual(row.arrival,m.arrival);assert.deepEqual(row.lookAt,m.lookAt);
 assert.equal(region.protectedZones.find(z=>z.id===row.protectionZoneId).claimEligible,false);
});
