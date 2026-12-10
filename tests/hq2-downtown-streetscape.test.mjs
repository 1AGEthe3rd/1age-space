import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../space/shared/three.module.js';
import {downtownTile,downtownTiles,downtownArrivals,inDowntown} from '../hq2/downtown-preview.mjs';
import {downtownCrosswalks,downtownJunctions,downtownLamps,downtownDesigns,downtownStreetName,createDowntownLighting} from '../hq2/downtown-streetscape.mjs';
import {friendshipArchBlocks} from '../hq2/friendship-archway.mjs';
import {arenaExteriorBlocks} from '../hq2/arena-exterior.mjs';
test('crosswalks render in existing preview tiles and do not extend into building footprints',()=>{
 const tiles=downtownTiles.map(downtownTile);
 const walks=tiles.flatMap(t=>t.dc.surfaces.filter(([k])=>k==='crosswalk'));
 assert.ok(walks.length>=downtownCrosswalks.length);assert.equal(downtownCrosswalks.length,16);
 const bounds=tiles.flatMap(t=>t.dc.buildings.map(([id,[ring]])=>[Math.min(...ring.map(p=>p[0])),Math.min(...ring.map(p=>p[1])),Math.max(...ring.map(p=>p[0])),Math.max(...ring.map(p=>p[1]))]));
 for(const [x,z,r,b] of downtownCrosswalks){assert.ok(inDowntown(x,z)&&inDowntown(r,b));assert.ok(!bounds.some(([l,t,u,v])=>x<u&&r>l&&z<v&&b>t));}
});
test('street signs and lamps avoid buildings, landmarks and existing arrivals',()=>{
 const bounds=downtownTiles.flatMap(k=>downtownTile(k).dc.buildings.map(([id,[ring]])=>[Math.min(...ring.map(p=>p[0])),Math.min(...ring.map(p=>p[1])),Math.max(...ring.map(p=>p[0])),Math.max(...ring.map(p=>p[1]))]));
 for(const [x,z] of [...downtownLamps,...downtownJunctions.map(j=>j.post)]){
  assert.ok(inDowntown(x,z));assert.ok(!arenaExteriorBlocks(x,z)&&!friendshipArchBlocks(x,z));
  assert.ok(!bounds.some(([l,t,r,b])=>x>=l&&x<=r&&z>=t&&z<=b));
  for(const p of Object.values(downtownArrivals))assert.ok(Math.hypot(x-p[0],z-p[1])>1);
 }
 assert.equal(downtownStreetName(-2879,-3604),'7th St NW / H St NW');
 assert.equal(downtownStreetName(-2890,-3412),'7th St NW');
 assert.equal(Object.keys(downtownDesigns).length,6);
});
test('street lamp meshes share a day/night emissive material',()=>{
 const light=createDowntownLighting(THREE);
 assert.equal(light.group.children.length,downtownLamps.length*3);
 const head=light.group.children[2];light.update(.12);assert.equal(head.material.emissiveIntensity,1.8);
 light.update(1.2);assert.equal(head.material.emissiveIntensity,0);
});
