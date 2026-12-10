import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeTile} from '../hq2/streets.mjs';
import {downtownTiles} from '../hq2/downtown-preview.mjs';
import {mallBounds,mallTiles,mallArrival,mallLookAt,mallPaths,mallTrees,mallTile,inMall,mallTreeBlocks} from '../hq2/national-mall.mjs';
const geo=JSON.parse(readFileSync(new URL('../hq2/geography/index.json',import.meta.url)));
const region=JSON.parse(readFileSync(new URL('../space/data/dmv.json',import.meta.url)));
test('five adjacent Mall tiles extend the existing world without replacing official data',()=>{
 assert.equal(mallTiles.length,5);
 assert.ok(mallTiles.every(k=>!geo.tiles.includes(k)&&!downtownTiles.includes(k)));
 const tiles=mallTiles.map(mallTile);
 assert.equal(tiles[0].previewGround.left,mallBounds[0]);assert.equal(tiles.at(-1).previewGround.right,mallBounds[2]);
 for(let i=1;i<tiles.length;i++)assert.equal(tiles[i-1].previewGround.right,tiles[i].previewGround.left);
 for(const t of tiles){assert.equal(t.osm.parks.length,1);assert.ok(t.dc.surfaces.length>0);assert.equal(t.osm.roads.length,0);assert.equal(t.dc.buildings.length,0);assert.ok(makeTile(t,{},true).group.children.length>0);}
 assert.equal(tiles.flatMap(t=>t.osm.props).length,mallTrees.length);
});
test('public Mall arrival and paths stay walkable, with monument records not prematurely activated',()=>{
 const row=region.destinations.find(r=>r.id==='national-mall');
 assert.deepEqual(row.arrival,mallArrival);assert.deepEqual(row.lookAt,mallLookAt);assert.ok(inMall(...mallArrival));assert.ok(!mallTreeBlocks(...mallArrival));
 assert.equal(region.protectedZones.find(z=>z.id===row.protectionZoneId).claimEligible,false);
 for(const [l,t,r,b] of mallPaths){for(let i=0;i<=20;i++){const x=l+(r-l)*i/20,z=t+(b-t)*i/20;assert.ok(inMall(x,z));assert.ok(!mallTreeBlocks(x,z));}}
 for(const p of mallTrees)assert.ok(mallTreeBlocks(...p));
 for(const id of ['washington-monument','lincoln-memorial','jefferson-memorial'])assert.equal(region.destinations.find(r=>r.id===id).arrival,undefined);
});
