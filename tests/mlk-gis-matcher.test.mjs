import assert from 'node:assert/strict';
import test from 'node:test';
import {matchMlkAddressToGis,fetchMlkGisCollections,mlkGisSources} from '../hq1/portland/mlk-gis-matcher.mjs';

const line={type:'Feature',properties:{OBJECTID:77,PREFIX:'NE',STREETNAME:'MARTIN LUTHER KING JR',FTYPE:'BLVD'},geometry:{type:'LineString',coordinates:[[-122.66,45.56],[-122.66,45.57]]}};
const masonLine={type:'Feature',properties:{OBJECTID:88,PREFIX:'NE',STREETNAME:'MASON',FTYPE:'ST'},geometry:{type:'LineString',coordinates:[[-122.661,45.565],[-122.659,45.565]]}};
function address(number,lon,unit=''){
 return {type:'Feature',properties:{OBJECTID:number,ADD_NUM:number,STR_PREDIR:'NE',STR_NAME:'MARTIN LUTHER KING JR',STR_TYPE_C:'BLVD',UNIT_VALUE:unit,TLID:'TAXLOT-1'},geometry:{type:'Point',coordinates:[lon,45.5652]}};
}
test('GIS address point east of northbound MLK centerline resolves east frontage',()=>{
 const result=matchMlkAddressToGis({address:'3532 NE Martin Luther King Jr Blvd, Portland, OR'},{addressPoints:[address(3532,-122.6599)],centerlines:[line]});
 assert.equal(result.matchStatus,'gis-mlk-address-and-centerline-verified');
 assert.equal(result.frontageSide,'east');
 assert.equal(result.frontageFacing,'west');
 assert.equal(result.taxlotId,'TAXLOT-1');
 assert.equal(result.centerlineId,77);
});
test('GIS address point west of MLK centerline resolves west frontage',()=>{
 const result=matchMlkAddressToGis({address:'3513 NE Martin Luther King Jr Blvd, Portland, OR'},{addressPoints:[address(3513,-122.6601)],centerlines:[line]});
 assert.equal(result.frontageSide,'west');
 assert.equal(result.frontageFacing,'east');
});
test('non-MLK address, missing, and ambiguous address points stay unresolved',()=>{
 const collections={addressPoints:[address(3532,-122.6599),address(3532,-122.6598)],centerlines:[line]};
 assert.equal(matchMlkAddressToGis({address:'420 NE Mason St, Portland, OR'},collections).matchStatus,'address-point-not-found');
 assert.equal(matchMlkAddressToGis({address:'3532 NE Martin Luther King Jr Blvd'},collections).matchStatus,'ambiguous-address-point');
 assert.equal(matchMlkAddressToGis({address:'3532 NE Martin Luther King Jr Blvd'},{}).frontageSide,'unknown');
});
test('suite-specific matching requires the same unit value',()=>{
 const feature=address(5020,-122.6599,'4B');
 assert.equal(matchMlkAddressToGis({address:'5020 NE Martin Luther King Jr Blvd #4B'},{addressPoints:[feature],centerlines:[line]}).frontageSide,'east');
 assert.equal(matchMlkAddressToGis({address:'5020 NE Martin Luther King Jr Blvd #5A'},{addressPoints:[feature],centerlines:[line]}).frontageSide,'unknown');
});
test('a distant MLK centerline is not accepted as a side match',()=>{
 const far={...line,geometry:{type:'LineString',coordinates:[[-122.66,45.57],[-122.66,45.58]]}};
 assert.equal(matchMlkAddressToGis({address:'3532 NE Martin Luther King Jr Blvd'},{addressPoints:[address(3532,-122.6599)],centerlines:[far]}).frontageSide,'unknown');
});

test('east-west geometry is not mistaken for the north-south MLK frontage line',()=>{
 const crossStreet={type:'Feature',properties:{OBJECTID:88,PREFIX:'NE',STREETNAME:'MARTIN LUTHER KING JR'},geometry:{type:'LineString',coordinates:[[-122.67,45.565],[-122.65,45.565]]}};
 const result=matchMlkAddressToGis({address:'3532 NE Martin Luther King Jr Blvd'},{addressPoints:[address(3532,-122.6599)],centerlines:[crossStreet]});
 assert.equal(result.frontageSide,'unknown');
 assert.equal(result.matchStatus,'centerline-not-found-near-address-point');
});

test('centerline address ranges must include the requested property number',()=>{
 const ranged={...line,properties:{...line.properties,FTYPE:'BLVD',LEFTADD1:'3500',LEFTADD2:'3598',RGTADD1:'3501',RGTADD2:'3599'}};
 const inRange=matchMlkAddressToGis({address:'3532 NE Martin Luther King Jr Blvd'},{addressPoints:[address(3532,-122.6599)],centerlines:[ranged]});
 assert.equal(inRange.frontageSide,'east');
 const outOfRange=matchMlkAddressToGis({address:'3700 NE Martin Luther King Jr Blvd'},{addressPoints:[address(3700,-122.6599)],centerlines:[ranged]});
 assert.equal(outOfRange.frontageSide,'unknown');
});
test('non-boulevard centerline features are not used for MLK frontage',()=>{
 const nonBoulevard={...line,properties:{...line.properties,FTYPE:'ST'}};
 const result=matchMlkAddressToGis({address:'3532 NE Martin Luther King Jr Blvd'},{addressPoints:[address(3532,-122.6599)],centerlines:[nonBoulevard]});
 assert.equal(result.frontageSide,'unknown');
});

function sideStreetAddress(number,lon,streetName='Mason',streetType='ST'){
 return {type:'Feature',properties:{OBJECTID:number,ADD_NUM:number,STR_PREDIR:'NE',STR_NAME:streetName,STR_TYPE_C:streetType,UNIT_VALUE:'',TLID:'CORNER-TAXLOT'},geometry:{type:'Point',coordinates:[lon,45.5652]}};
}
test('intersection business on a side street resolves its side of MLK without claiming MLK frontage',()=>{
 const east=matchMlkAddressToGis({address:'420 NE Mason St, Portland, OR 97211'},{addressPoints:[sideStreetAddress(420,-122.6598)],centerlines:[line,masonLine]});
 assert.equal(east.matchStatus,'gis-address-point-near-mlk-centerline');
 assert.equal(east.frontageSide,'east');
 assert.equal(east.frontageConfidence,'gis-verified-side-of-mlk-only');
 assert.match(east.frontageRelation,/MLK frontage not proven/);
 assert.match(east.cornerPlacement,/taxlot-building-footprint/);
 assert.equal(east.cornerQuadrant,'NE');
 assert.equal(east.intersection.crossStreetName,'MASON');
 const west=matchMlkAddressToGis({address:'421 NE Mason St, Portland, OR 97211'},{addressPoints:[sideStreetAddress(421,-122.6602)],centerlines:[line,masonLine]});
 assert.equal(west.frontageSide,'west');
});
test('live collection fetch scopes address points to the corridor envelope and requests centerlines',async()=>{
 const urls=[];
 const mockFetch=async url=>{
  urls.push(new URL(String(url)));
  return {ok:true,json:async()=>({features:[],exceededTransferLimit:false})};
 };
 const result=await fetchMlkGisCollections(mockFetch);
 assert.equal(result.addressPoints.length,0);
 assert.equal(result.centerlines.length,0);
 const addressUrl=urls.find(url=>url.href.startsWith(mlkGisSources.addressPoints+'/query'));
 const centerlineUrl=urls.find(url=>url.href.startsWith(mlkGisSources.centerlines+'/query'));
 assert.ok(addressUrl);
 assert.equal(addressUrl.searchParams.get('geometry'),mlkGisSources.addressEnvelope);
 assert.equal(addressUrl.searchParams.get('geometryType'),'esriGeometryEnvelope');
 assert.ok(centerlineUrl);
 assert.equal(centerlineUrl.searchParams.get('where'),'1=1');
 assert.equal(centerlineUrl.searchParams.get('geometry'),mlkGisSources.addressEnvelope);
});

test('official street-name record without Jr still matches the requested MLK Jr address',()=>{
 const noJr={...address(3532,-122.6599),properties:{...address(3532,-122.6599).properties,STR_NAME:'MARTIN LUTHER KING'}};
 const result=matchMlkAddressToGis({address:'3532 NE Martin Luther King Jr Blvd, Portland, OR'},{addressPoints:[noJr],centerlines:[line]});
 assert.equal(result.frontageSide,'east');
 assert.equal(result.matchStatus,'gis-mlk-address-and-centerline-verified');
});

test('uses a unique parent building address point when suite-level GIS address is absent',()=>{
 const parent=address(5020,-122.6599,'');
 const result=matchMlkAddressToGis({address:'5020 NE Martin Luther King Jr Blvd #4B, Portland, OR'},{addressPoints:[parent],centerlines:[line]});
 assert.equal(result.frontageSide,'east');
 assert.equal(result.unitResolution,'parent-address-only-suite-unverified');
});
