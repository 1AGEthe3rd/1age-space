import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import * as T from '../space/shared/three.module.js';
import {installations,installationReference,museumStudy,museumClear,createArmyMuseumStudy,communityModules} from '../hq2/military-community.mjs';
const rows=JSON.parse(readFileSync(new URL('../space/data/dmv.json',import.meta.url))).destinations;
test('installation directory is public-only and no restricted arrivals or claims are created',()=>{
 assert.equal(installations.length,14);assert.equal(installationReference('fort-belvoir').priority,'first');
 for(const b of installations){const row=rows.find(r=>r.id===b.id);assert.ok(row);assert.equal(b.representation,'public-directory-only');assert.equal(row.claimEligible,false);assert.equal(row.arrival,undefined);assert.ok(!('point' in b));}
 assert.ok(communityModules.includes('family-housing'));
});
test('museum exterior scene remains standalone with blocked building interior',()=>{
 const s=createArmyMuseumStudy(T);assert.ok(s.clear(0,s.spawn));assert.ok(!museumClear(0,-10));assert.ok(!museumClear(40,0));assert.equal(s.weatherExterior.scene,s.scene);assert.ok(s.scene.children.length>50);assert.equal(museumStudy.representation,'original-provisional-public-exterior');
});
