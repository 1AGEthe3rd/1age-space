import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {anchorPoint} from '../hq2/geographic-anchors.mjs';import {friendshipArch} from '../hq2/friendship-archway.mjs';import {arenaExterior} from '../hq2/arena-exterior.mjs';import {downtownTiles,downtownTile,downtownArrivals} from '../hq2/downtown-preview.mjs';
test('mapped centers and arrivals stay coherent across tile boundaries',()=>{
 assert.deepEqual([friendshipArch.x,friendshipArch.z],anchorPoint('friendship-archway'));
 assert.deepEqual([(arenaExterior.left+arenaExterior.right)/2,(arenaExterior.top+arenaExterior.bottom)/2],anchorPoint('capital-one-arena'));
 assert.ok(friendshipArch.z<arenaExterior.top);
 const rows=JSON.parse(readFileSync(new URL('../space/data/dmv.json',import.meta.url))).destinations;
 for(const [id,key] of [['gallery-place-street','station'],['capital-one-arena','arena'],['friendship-archway','arch']])assert.deepEqual(rows.find(r=>r.id===id).arrival,downtownArrivals[key]);
 assert.equal(downtownTiles.flatMap(k=>downtownTile(k).dc.buildings).length,7);
});
