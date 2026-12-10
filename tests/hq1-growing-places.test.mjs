import test from 'node:test';
import assert from 'node:assert/strict';
import {growingPlaces,conceptFor,firstConcepts,merchantConceptId} from '../hq1/portland/growing-places.mjs';
import {merchantPlaces} from '../world/merchant-places.mjs';
import {mlkBusinesses,mlkLeaseOpportunities} from '../hq1/portland/mlk-directory.mjs';
import {createAnimalWildlife} from '../hq1/portland/animal-wildlife.mjs';
import * as THREE from '../space/shared/three.module.js';
test('existing merchant destinations are not duplicated; directory records remain searchable',()=>{
 const all=growingPlaces();assert.equal(all.length,mlkBusinesses.length-4+mlkLeaseOpportunities.length);
 for(const p of merchantPlaces)assert.ok(!all.some(x=>x.id===p.id));
 assert.equal(growingPlaces('natural grocers')[0].id,'natural-grocers');
 assert.ok(growingPlaces('1211').some(p=>p.kind==='commercial-space'));
 assert.equal(growingPlaces('nonexistent-xyz').length,0);
});
test('only selected venues have unplaced concept shells',()=>{
 assert.equal(Object.keys(firstConcepts).length,12);
 for(const id of Object.keys(firstConcepts)){assert.equal(conceptFor(id).record.id,id);if(['sdba','mlk-auto-sales'].includes(id))assert.ok(merchantPlaces.some(p=>merchantConceptId(p.id)===id));else assert.equal(growingPlaces().find(p=>p.id===id).stage,'concept-shell');}
 assert.equal(conceptFor('park-the-carts'),null);assert.equal(conceptFor('__proto__'),null);
});
test('wildlife is bounded, animated and disposable; outdoor default has no ground NPCs',()=>{
 const scene=new THREE.Scene();const birds=createAnimalWildlife(scene);birds.tick(2);assert.equal(scene.children[0].children.length,4);
 assert.ok(scene.children[0].children.every(g=>g.position.y>20));birds.dispose();assert.equal(scene.children.length,0);
 const animals=createAnimalWildlife(scene,{ground:true,origin:{x:3,z:5}});animals.tick(1);
 const groups=scene.children[0].children;assert.equal(groups.length,6);
 assert.ok(groups.slice(4).every(g=>Math.hypot(g.position.x-3,g.position.z-5)<=3.001&&g.position.y===0));
 const old=groups[4].position.clone();animals.tick(3);assert.notDeepEqual(groups[4].position.toArray(),old.toArray());animals.dispose();
});

test('regional wildlife is habitat-filtered, identified, and never falls back to Portland for unknown regions',()=>{
 const scene=new THREE.Scene();
 const birds=createAnimalWildlife(scene,{region:'us-or-portland'});birds.tick(1);
 assert.ok(scene.children[0].children.every(g=>g.userData.speciesId==='american-crow'));birds.dispose();
 const local=createAnimalWildlife(scene,{region:'us-or-portland',ground:true});local.tick(1);
 assert.deepEqual(scene.children[0].children.map(g=>g.userData.speciesId),['american-crow','american-robin','black-capped-chickadee','dark-eyed-junco','eastern-fox-squirrel','eastern-gray-squirrel']);local.dispose();
 const unknown=createAnimalWildlife(scene,{region:'unresearched-city',ground:true});unknown.tick(1);
 assert.equal(scene.children[0].children.length,0);unknown.dispose();
});

import {footprintTargets,fetchGrowingFootprints,localFootprint} from '../hq1/portland/growing-footprints.mjs';
test('source footprint targets use existing correlated IDs, excluding food-cart and remote footprint',()=>{
 const targets=footprintTargets();assert.equal(targets.length,9);
 assert.ok(targets.every(t=>t.buildingId&&t.coordinates.length===2));
 assert.ok(!targets.some(t=>['kees-loaded','missipi-chefs','sdba'].includes(t.venueId)));
});
test('exact-ID extraction keeps missing and duplicate geometries unresolved',async()=>{
 const targets=footprintTargets(),t=targets[0],[x,y]=t.coordinates;
 const feature={type:'Feature',properties:{BLDG_ID:t.buildingId,OBJECTID:123},geometry:{type:'Polygon',coordinates:[[[x,y],[x+.0001,y],[x+.0001,y+.0001],[x,y+.0001],[x,y]]]}};
 const result=await fetchGrowingFootprints({fetchImpl:async url=>{assert.ok(url.searchParams.get('where').includes(t.buildingId));return {ok:true,json:async()=>({type:'FeatureCollection',features:[feature]})}}});
 assert.equal(result.entries[0].status,'source-footprint');assert.equal(result.entries[1].status,'unresolved');
 assert.ok(localFootprint(result.entries[0])[0][0][1][0]>7);
 const dup=await fetchGrowingFootprints({fetchImpl:async()=>({ok:true,json:async()=>({type:'FeatureCollection',features:[feature,feature]})})});
 assert.equal(dup.entries[0].status,'unresolved');
 await assert.rejects(fetchGrowingFootprints({fetchImpl:async()=>({ok:true,json:async()=>({type:'FeatureCollection',features:[],exceededTransferLimit:true})})}));
});

test('new merchant concepts remain on original cards',()=>{
 assert.equal(merchantConceptId('hq1-soul-district-business-association'),'sdba');
 assert.equal(merchantConceptId('hq1-mlk-auto-sales'),'mlk-auto-sales');
 assert.equal(merchantConceptId('hq1-javan-imports'),null);
 assert.equal(merchantConceptId('unknown'),null);
 assert.ok(!growingPlaces().some(p=>['sdba','mlk-auto-sales'].includes(p.id)));
});
