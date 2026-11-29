import assert from 'node:assert/strict';
import test from 'node:test';
import {matchMlkBuildingFootprint,fetchMlkPropertyGeometry,mlkPropertyGeometrySources} from '../hq1/portland/mlk-property-geometry.mjs';

const centerline={type:'Feature',properties:{OBJECTID:77,PREFIX:'NE',STREETNAME:'MARTIN LUTHER KING JR',FTYPE:'BLVD'},geometry:{type:'LineString',coordinates:[[-122.66,45.56],[-122.66,45.57]]}};
const ring=[[-122.6598,45.5649],[-122.6598,45.5651],[-122.6597,45.5651],[-122.6597,45.5649],[-122.6598,45.5649]];
const footprint={type:'Feature',properties:{OBJECTID:10,BLDG_ID:'BLDG-1',STATE_ID:'TAXLOT-1',BLDG_NAME:'Corner Store',BLDG_ADDR:'420 NE Mason St',BLDG_USE:'Commercial',NUM_STORY:2,YEAR_BUILT:1920},geometry:{type:'Polygon',coordinates:[ring]}};
const taxlot={type:'Feature',properties:{OBJECTID:20,STATE_ID:'TAXLOT-1',PROPERTYID:'1234567'},geometry:{type:'Polygon',coordinates:[ring]}};
const sideMatch={matchStatus:'gis-address-point-near-mlk-centerline',taxlotId:'TAXLOT-1',frontageSide:'east'};
test('correlates one address taxlot to one building footprint and detects a parallel MLK edge',()=>{
 const result=matchMlkBuildingFootprint({address:'420 NE Mason St'},sideMatch,{buildingFootprints:[footprint],taxlots:[taxlot],centerlines:[centerline]});
 assert.equal(result.matchStatus,'building-footprint-correlated');
 assert.equal(result.buildingId,'BLDG-1');
 assert.equal(result.buildingSideOfMlk,'east');
 assert.equal(result.sideConsistent,true);
 assert.equal(result.frontageCandidate,true);
 assert.equal(result.taxlotMatched,true);
 assert.equal(result.frontageEvidence,'building-footprint-edge-parallel-to-mlk-centerline');
});
test('does not call a footprint a frontage candidate when its side conflicts with the address point',()=>{
 const result=matchMlkBuildingFootprint({address:'420 NE Mason St'}, {...sideMatch,frontageSide:'west'},{buildingFootprints:[footprint],taxlots:[taxlot],centerlines:[centerline]});
 assert.equal(result.sideConsistent,false);
 assert.equal(result.frontageCandidate,false);
});
test('ambiguous multiple buildings on a taxlot remain unresolved',()=>{
 const second={...footprint,properties:{...footprint.properties,OBJECTID:11,BLDG_ID:'BLDG-2'}};
 const result=matchMlkBuildingFootprint({address:'420 NE Mason St'},sideMatch,{buildingFootprints:[footprint,second],taxlots:[taxlot],centerlines:[centerline]});
 assert.equal(result.matchStatus,'ambiguous-building-footprint');
 assert.equal(result.frontageCandidate,false);
});
test('requires an upstream GIS address point side match',()=>{
 const result=matchMlkBuildingFootprint({address:'420 NE Mason St'},null,{buildingFootprints:[footprint],taxlots:[taxlot],centerlines:[centerline]});
 assert.equal(result.matchStatus,'address-point-side-match-required');
});
test('property geometry fetch requests both official footprint and taxlot layers in the corridor envelope',async()=>{
 const urls=[];
 const mockFetch=async url=>{urls.push(new URL(String(url)));return {ok:true,json:async()=>({features:[],exceededTransferLimit:false})};};
 const result=await fetchMlkPropertyGeometry(mockFetch);
 assert.equal(result.buildingFootprints.length,0);
 assert.equal(result.taxlots.length,0);
 assert.ok(urls.some(url=>url.href.startsWith(mlkPropertyGeometrySources.buildingFootprints+'/query')));
 assert.ok(urls.some(url=>url.href.startsWith(mlkPropertyGeometrySources.taxlots+'/query')));
 for(const url of urls)assert.equal(url.searchParams.get('geometry'),'-122.666,45.52,-122.655,45.585');
});

test('falls back to exact building address when taxlot state IDs do not join',()=>{
 const addressOnly={...footprint,properties:{...footprint.properties,STATE_ID:'OTHER-PARCEL'}};
 const result=matchMlkBuildingFootprint({address:'420 NE Mason St'},sideMatch,{buildingFootprints:[addressOnly],taxlots:[],centerlines:[centerline]});
 assert.equal(result.matchStatus,'building-footprint-correlated');
 assert.equal(result.addressFallbackUsed,true);
 assert.equal(result.frontageCandidate,true);
});

test('normalizes assessor taxlot IDs when one source omits leading zeros',()=>{
 const addressMatch={...sideMatch,taxlotId:'1N1E15AA  -01500',coordinates:[-122.6598,45.565]};
 const building={...footprint,properties:{...footprint.properties,STATE_ID:'1N1E15AA  1500'}};
 const parcel={...taxlot,properties:{...taxlot.properties,STATE_ID:'1N1E15AA 1500'}};
 const result=matchMlkBuildingFootprint({address:'420 NE Mason St'},addressMatch,{buildingFootprints:[building],taxlots:[parcel],centerlines:[centerline]});
 assert.equal(result.taxlotMatched,true);
 assert.equal(result.matchStatus,'building-footprint-correlated');
});
test('selects the uniquely nearest footprint when a taxlot has multiple buildings',()=>{
 const farRing=ring.map(([lon,lat])=>[lon+0.0004,lat]);
 const farFootprint={...footprint,properties:{...footprint.properties,OBJECTID:11,BLDG_ID:'BLDG-2'},geometry:{type:'Polygon',coordinates:[farRing]}};
 const addressMatch={...sideMatch,coordinates:[-122.6598,45.565]};
 const result=matchMlkBuildingFootprint({address:'420 NE Mason St'},addressMatch,{buildingFootprints:[footprint,farFootprint],taxlots:[taxlot],centerlines:[centerline]});
 assert.equal(result.matchStatus,'building-footprint-correlated');
 assert.equal(result.buildingId,'BLDG-1');
 assert.equal(result.buildingSelectionBasis,'nearest-building-centroid-to-official-address-point');
});

test('uses the taxlot prefix embedded in the official building ID when state IDs differ',()=>{
 const addressMatch={...sideMatch,taxlotId:'1N1E23BB  -22600',coordinates:[-122.6598,45.565]};
 const building={...footprint,properties:{...footprint.properties,BLDG_ID:'1N1E23BB-22600-B1',STATE_ID:'1N1E23BB  22000'}};
 const parcel={...taxlot,properties:{...taxlot.properties,STATE_ID:'1N1E23BB  22600'}};
 const result=matchMlkBuildingFootprint({address:'420 NE Mason St'},addressMatch,{buildingFootprints:[building],taxlots:[parcel],centerlines:[centerline]});
 assert.equal(result.matchStatus,'building-footprint-correlated');
 assert.equal(result.buildingId,'1N1E23BB-22600-B1');
 assert.equal(result.taxlotMatched,true);
});
