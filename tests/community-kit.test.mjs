import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../space/shared/three.module.js';
import {communityDesign,communityClear,createCommunityScene} from '../world/gameplay/community-kit.mjs';
test('original community design has walkable public paths and blocked building volumes',()=>{
 assert.equal(communityDesign.buildings.filter(b=>b.type==='home').length,8);
 assert.ok(communityClear(0,communityDesign.spawn));assert.ok(communityClear(0,-37));assert.ok(!communityClear(55,0));assert.ok(!communityClear(NaN,0));
 for(const b of communityDesign.buildings)assert.ok(!communityClear(b.x,b.z));
});
test('shared kit creates an outdoor scene without geographic or ownership assertions',()=>{
 const s=createCommunityScene(T);assert.ok(s.clear(0,s.spawn));assert.equal(s.weatherExterior.scene,s.scene);assert.match(s.trafficLabel,/fictional/);
 assert.ok(s.scene.children.some(n=>n.isGroup&&n.children.length>100));
});
