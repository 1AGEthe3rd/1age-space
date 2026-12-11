import test from 'node:test';import assert from 'node:assert/strict';
import {residentialKind,residentialProfile,roofPlan,facadeFaces,neighborhoodStops} from '../hq1/portland/mlk-residential-detail.mjs';
const ring=[[0,0],[10,0],[10,6],[0,6],[0,0]],house={id:1,use:'Single Family Residential',stories:2,businesses:[],polygons:[[ring]]};
test('only explicit residential classes get exterior-only styles, not mixed commercial or unknown buildings',()=>{
 assert.equal(residentialKind(house),'house');assert.equal(residentialKind({...house,use:'Multi Family Residential'}),'multifamily');
 for(const b of [{...house,use:null},{...house,use:'Retail'},{...house,businesses:[{id:'business'}]}])assert.equal(residentialProfile(b),null);
 assert.equal(residentialProfile(house).access,'exterior-only');
});
test('illustrative rectangular roof stays inside footprint and total source height envelope',()=>{
 const profile=residentialProfile(house),r=roofPlan([ring],6,profile);assert.ok(r);assert.equal(r.ridgeHeight,6);assert.ok(r.wallHeight>=2.7&&r.wallHeight<6);
 for(const [x,z] of [...r.corners,...r.ridge])assert.ok(x>=0&&x<=10&&z>=0&&z<=6);
 assert.equal(roofPlan([ring,ring],6,profile),null);assert.equal(roofPlan([[[0,0],[10,0],[8,6],[0,6],[0,0]]],6,profile),null);
 assert.equal(roofPlan([ring],12,residentialProfile({...house,use:'Multi Family Residential',stories:4})),null);
});
test('facade direction follows outward normals and review arrivals use public sidewalk resolver, not private address',()=>{
 const roadIndex={near:()=>[{paths:[[[-20,-4],[30,-4]]]}]},f=facadeFaces([ring],roadIndex)[0];assert.deepEqual([f.nx||0,f.nz],[0,-1]);
 const reversed=facadeFaces([[...ring].reverse()],roadIndex)[0];assert.deepEqual([reversed.nx||0,reversed.nz],[0,-1]);
 const world={roadIndex,buildingIndex:{near:()=>[house]},spawn:()=>({x:5,z:-3})};
 const stops=neighborhoodStops(world,[{spawn:{x:5,z:-4}}]);assert.equal(stops.length,1);assert.equal(stops[0].id,'residential-review-1');assert.equal(stops[0].review,true);assert.equal(stops[0].address,undefined);assert.deepEqual(stops[0].spawn,{x:5,z:-3});
 assert.deepEqual(neighborhoodStops({...world,spawn:()=>null},[{spawn:{x:5,z:-4}}]),[]);
});
