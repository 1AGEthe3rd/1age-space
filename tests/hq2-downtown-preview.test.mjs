import test from 'node:test';
import assert from 'node:assert/strict';
import {downtownTiles,downtownTile,downtownArrivals,inDowntown,streetNames} from '../hq2/downtown-preview.mjs';
test('preview tiles stay separate from original geographic records',()=>{
 assert.equal(downtownTile('0_0'),null);
 assert.equal(downtownTiles.length,2);assert.equal(streetNames.length,7);
 for(const key of downtownTiles){
  const tile=downtownTile(key);
  assert.ok(tile.previewGround.right>tile.previewGround.left);
  assert.ok(tile.dc.surfaces.length>0);
  assert.ok(tile.osm.roads.length>0);
  for(const [id] of tile.dc.buildings)assert.ok(Number.isFinite(parseInt(id.slice(0,6),16))&&id.includes('-preview-'));
 }
});
test('station and arena entrance have a clear schematic pedestrian corridor',()=>{
 const rects=downtownTiles.flatMap(k=>downtownTile(k).dc.buildings.map(([id,[ring]])=>({x0:Math.min(...ring.map(p=>p[0])),x1:Math.max(...ring.map(p=>p[0])),z0:Math.min(...ring.map(p=>p[1])),z1:Math.max(...ring.map(p=>p[1]))})));
 for(const [a,b] of [[downtownArrivals.station,[-2861,-3359]],[[-2861,-3359],downtownArrivals.arena]]){
  for(let i=0;i<=100;i++){
   const x=a[0]+(b[0]-a[0])*i/100,z=a[1]+(b[1]-a[1])*i/100;
   assert.ok(inDowntown(x,z));
   assert.ok(!rects.some(r=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1));
  }
 }
});
