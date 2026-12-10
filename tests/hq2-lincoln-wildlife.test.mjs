import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../space/shared/three.module.js';
import {lincoln,lincolnBlocks,createLincolnMemorial} from '../hq2/lincoln-memorial.mjs';
import {mallTiles,inMall,mallTreeBlocks} from '../hq2/national-mall.mjs';
import {mallWildlife} from '../hq2/mall-wildlife.mjs';
import {createWildlife,wildlifeSpecies,wildlifePose} from '../world/gameplay/wildlife.mjs';
test('memorial has documented approximate dimensions and safe arrival',()=>{
 const g=createLincolnMemorial(T),b=new T.Box3().setFromObject(g);
 assert.ok(Math.abs(b.max.y-lincoln.height)<.001);assert.ok(Math.abs(b.max.z-b.min.z-lincoln.width)<.001);
 assert.equal(g.children.filter(c=>c.geometry.type==='CylinderGeometry').length,38);
 assert.ok(mallTiles.includes(lincoln.tile)&&inMall(...lincoln.arrival));assert.ok(lincolnBlocks(lincoln.x,lincoln.z));assert.ok(!lincolnBlocks(...lincoln.arrival)&&!mallTreeBlocks(...lincoln.arrival));
});
test('wildlife is local-only, bounded, sheltered at night and culled away from habitat',()=>{
 assert.equal(mallWildlife.length,18);assert.ok(mallWildlife.every(a=>wildlifeSpecies.includes(a.species)&&inMall(a.x,a.z)));
 const w=createWildlife(T,mallWildlife),player={x:-3000,z:-2441};
 w.update(.05,player);assert.equal(w.group.children.filter(c=>c.visible).length,6);
 w.update(.05,player,{daylight:.12});assert.ok(w.group.children.every(c=>!c.visible));
 w.update(.05,player,{active:false});assert.ok(w.group.children.every(c=>!c.visible));
 w.update(.05,{x:0,z:0});assert.ok(w.group.children.every(c=>!c.visible));
 w.update(.05,player,{clear:()=>false});assert.ok(w.group.children.every(c=>!c.visible));
 for(const a of mallWildlife){const p=wildlifePose(a,10,player,true);assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z));assert.equal(p.flight,false);}
});
