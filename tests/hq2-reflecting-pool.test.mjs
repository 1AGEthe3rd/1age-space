import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../space/shared/three.module.js';
import {readFileSync} from 'node:fs';
import {pool,poolContains,poolBlocks,outsidePool} from '../hq2/reflecting-pool.mjs';
import {mallTiles,mallTile,inMall} from '../hq2/national-mall.mjs';
import {makeTile} from '../hq2/streets.mjs';
import {poolWildlife,mallWildlife} from '../hq2/mall-wildlife.mjs';
import {createWildlife,wildlifePose} from '../world/gameplay/wildlife.mjs';
test('pool water spans tiles without gaps and paths never cover it',()=>{
 const water=mallTiles.flatMap(k=>mallTile(k).dc.surfaces.filter(([kind])=>kind==='water'));
 assert.ok(water.length>=2);
 let area=0;
 for(const [kind,[ring]] of water){const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);area+=(Math.max(...xs)-Math.min(...xs))*(Math.max(...zs)-Math.min(...zs));}
 assert.equal(area,618*51);
 for(const key of mallTiles){
  const data=mallTile(key);
  for(const [kind,[ring]] of data.dc.surfaces.filter(([k])=>k==='walkway')){
   const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
   assert.ok(!poolContains((Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2));
  }
  const tile=makeTile(data,{},true);
  if(data.dc.surfaces.some(([k])=>k==='water'))assert.ok(tile.water.length);
 }
 assert.ok(inMall(...pool.arrival)&&!poolBlocks(...pool.arrival));assert.ok(poolBlocks(-4862,-2443));
 const row=JSON.parse(readFileSync(new URL('../space/data/dmv.json',import.meta.url))).destinations.find(r=>r.id==='reflecting-pool');
 assert.deepEqual(row.arrival,pool.arrival);assert.equal(row.protectionZoneId,'dc-federal-landmarks');
});
test('waterfowl swim within pool bounds and use separate habitat checks',()=>{
 assert.equal(poolWildlife.length,12);assert.equal(mallWildlife.length,18);
 for(const a of poolWildlife)for(let t=0;t<100;t++){const p=wildlifePose(a,t,{x:-5141,z:-2474},true);assert.ok(p.swimming&&!p.flight&&poolContains(p.x,p.z,.5));}
 const w=createWildlife(T,poolWildlife),player={x:-5141,z:-2474};
 w.update(.05,player,{water:()=>false});assert.ok(w.group.children.every(c=>!c.visible));
 w.update(.05,player,{water:(x,z)=>poolContains(x,z,.5),clear:()=>false});assert.equal(w.group.children.filter(c=>c.visible).length,4);
 w.update(.05,player,{active:false,water:()=>true});assert.ok(w.group.children.every(c=>!c.visible));
});
