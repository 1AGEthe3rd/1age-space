import test from 'node:test';
import assert from 'node:assert/strict';
import {associateVenues,sameSourceJoinPatches,endpointCandidates,enrichNeighborhood} from '../hq1/portland/neighborhood-enrichment.mjs';
const ring=[[0,0],[4,0],[4,4],[0,0]],building={id:'fixture-building',status:'source-existing-or-under-construction',polygons:[[ring]]};
const record={id:'fixture-venue',name:'Fixture',buildingId:building.id,coordinates:[-122.66,45.55],footprintStatus:'building-footprint-correlated'};
function strip(a,b,w=4){
 const len=Math.hypot(b[0]-a[0],b[1]-a[1]),ox=-(b[1]-a[1])/len*w/2,oz=(b[0]-a[0])/len*w/2;
 return {positions:[a[0]+ox,0,a[1]+oz,a[0]-ox,0,a[1]-oz,b[0]+ox,0,b[1]+oz,b[0]-ox,0,b[1]-oz],indices:[0,2,1,1,2,3]};
}
test('venue association requires one exact correlated building; no geographic arrival',()=>{
 const result=associateVenues([building],[record,{...record,id:'remote',footprintStatus:'building-footprint-not-near-mlk'},{...record,id:'missing',buildingId:'none'}]);
 assert.equal(result.venues.length,1);assert.equal(result.venues[0].arrival,null);
 assert.deepEqual(result.venues[0].focus,[2,2]);assert.equal(result.unresolved.length,2);
 assert.equal(associateVenues([building,building],[record]).unresolved[0].reason,'ambiguous-building-id');
});
test('bevels only bridge unique same-source, matching-width gentle bends',()=>{
 const a=strip([0,0],[10,0]),b=strip([10,0],[20,5]);
 const result=sameSourceJoinPatches([{sourceId:'a',strips:[a,b]}]);assert.equal(result.length,1);
 const {positions:p,indices:[i,j,k]}=result[0];
 const u=[p[j*3]-p[i*3],p[j*3+2]-p[i*3+2]],v=[p[k*3]-p[i*3],p[k*3+2]-p[i*3+2]];
 assert.ok(u[1]*v[0]-u[0]*v[1]>0);
 assert.equal(sameSourceJoinPatches([{sourceId:'a',strips:[a,strip([10,0],[20,5],6)]}]).length,0);
 assert.equal(sameSourceJoinPatches([{sourceId:'a',strips:[a]},{sourceId:'b',strips:[b]}]).length,0);
 assert.equal(sameSourceJoinPatches([{sourceId:'a',strips:[a,b,strip([10,0],[20,-5])]}]).length,0);
});
test('nearby endpoints remain grade-unverified; crossings are not inferred',()=>{
 const refs=[{sourceId:'a',layer:'streetSurface',paths:[[[0,0],[10,0]]]},{sourceId:'b',layer:'streetSurface',paths:[[[10.02,0],[20,5]]]},{sourceId:'c',layer:'streetSurface',paths:[[[5,-2],[5,2]]]}];
 const c=endpointCandidates(refs);assert.equal(c.length,1);assert.equal(c[0].status,'geometric-endpoint-candidate-grade-unverified');
});
test('incompatible or empty bundle is rejected',()=>{assert.throws(()=>enrichNeighborhood({}));});
