import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../space/shared/three.module.js';
import {arenaExterior as a,arenaExteriorBlocks,arenaExteriorTile,createArenaExterior} from '../hq2/arena-exterior.mjs';
import {downtownTile,downtownArrivals} from '../hq2/downtown-preview.mjs';
import {friendshipArchBlocks} from '../hq2/friendship-archway.mjs';
test('arena replaces only its generic shell without editing original tile data',()=>{
 const tile=downtownTile(a.tile),next=arenaExteriorTile(tile);
 assert.ok(tile.dc.buildings.some(([id])=>id===a.id));
 assert.equal(next.dc.buildings.length,tile.dc.buildings.length-1);
 assert.ok(!next.dc.buildings.some(([id])=>id===a.id));
 assert.equal(next.osm,tile.osm);assert.equal(next.dc.surfaces,tile.dc.surfaces);
 const other=downtownTile('-10_-11');assert.equal(arenaExteriorTile(other),other);
});
test('actual Three geometry stays within the established footprint',()=>{
 const g=createArenaExterior(THREE),bounds=new THREE.Box3().setFromObject(g);
 assert.ok(g.children.length>100);
 for(const n of [...bounds.min.toArray(),...bounds.max.toArray()])assert.ok(Number.isFinite(n));
 assert.ok(bounds.min.x>=a.left&&bounds.max.x<=a.right);
 assert.ok(bounds.min.z>=a.top&&bounds.max.z<=a.bottom);
 assert.ok(bounds.min.y>=0&&bounds.max.y<=a.height);
});
test('arena retains existing collision and pedestrian approaches',()=>{
 assert.ok(arenaExteriorBlocks((a.left+a.right)/2,(a.top+a.bottom)/2));
 for(const p of [...Object.values(downtownArrivals),[-2861,-3491]])assert.ok(!arenaExteriorBlocks(...p)&&!friendshipArchBlocks(...p));
 for(let z=-3487;z<=-3359;z++)assert.ok(!arenaExteriorBlocks(-2861,z)&&!friendshipArchBlocks(-2861,z));
 for(let x=-2861;x<=-2841;x++)assert.ok(!arenaExteriorBlocks(x,-3359));
});
