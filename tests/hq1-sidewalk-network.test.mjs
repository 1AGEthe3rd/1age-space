import test from 'node:test';
import assert from 'node:assert/strict';
import {createSidewalkNetwork,polygonContains} from '../hq1/portland/sidewalk-network.mjs';
const rect=(x,z,w,h)=>[[x,z],[x+w,z],[x+w,z+h],[x,z+h],[x,z]];
const row=(id,...rings)=>({id,polygons:[rings]});
const bundle=(s,b)=>({type:'HQ1MLKMAXPedestrianReview',version:2,reviewOnly:true,walkable:false,projection:'EPSG:32610',layers:{sidewalks:{records:s},buildings:{records:b}}});
test('continuous shared-edge sidewalks allow travel, but narrow unmapped gaps block the whole segment',()=>{
 const n=createSidewalkNetwork(bundle([row(1,rect(0,0,4,2)),row(2,rect(4,0,2,2)),row(3,rect(6.05,0,2,2))],[row(4,rect(20,0,1,1))]));
 assert.equal(n.segmentAllowed([3.9,1],[4.2,1]),true);assert.equal(n.segmentAllowed([5.95,1],[6.1,1]),false);
 assert.deepEqual(n.step([5.95,1],.15,0),{point:[5.95,1],moved:false});
});
test('building footprint and sidewalk hole cannot be crossed even when endpoints are clear',()=>{
 const n=createSidewalkNetwork(bundle([row(1,rect(0,0,10,3),rect(4,1,.05,1))],[row(2,rect(2,1,.05,1))]));
 assert.equal(n.segmentAllowed([1.9,1.5],[2.2,1.5]),false);
 assert.equal(n.segmentAllowed([3.9,1.5],[4.2,1.5]),false);
 assert.equal(n.segmentAllowed([1,0.5],[3,0.5]),true);
 assert.equal(polygonContains([4.025,1.5],[rect(0,0,10,3),rect(4,1,.05,1)]),false);
});
test('seeds are source-surface candidates only; movement and input fail closed',()=>{
 const n=createSidewalkNetwork(bundle([row(1,rect(-2,-2,4,4))],[row(2,rect(0,0,1,1))]));
 assert.equal(n.contains([0,0]),false);assert.equal(n.seedNear([50,50],10),null);
 const seed=n.seedNear([0,0],3);assert.ok(n.contains(seed.point));assert.equal(seed.status,'review-only-seed');
 assert.equal(n.step(seed.point,10,0).moved,false);assert.equal(n.step(seed.point,NaN,0).moved,false);
 assert.equal(n.summary.verifiedCrossings,0);
 assert.throws(()=>createSidewalkNetwork({...bundle([row(1,rect(0,0,1,1))],[row(2,rect(2,2,1,1))]),walkable:true}));
});
