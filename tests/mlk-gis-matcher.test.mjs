import assert from 'node:assert/strict';
import test from 'node:test';
import {matchMlkAddressToGis} from '../hq1/portland/mlk-gis-matcher.mjs';

const line={type:'Feature',properties:{OBJECTID:77,PREFIX:'NE',STREETNAME:'MARTIN LUTHER KING JR'},geometry:{type:'LineString',coordinates:[[-122.66,45.56],[-122.66,45.57]]}};
function address(number,lon,unit=''){
 return {type:'Feature',properties:{OBJECTID:number,ADD_NUM:number,STR_PREDIR:'NE',STR_NAME:'MARTIN LUTHER KING JR',STR_TYPE_C:'BLVD',UNIT_VALUE:unit,TLID:'TAXLOT-1'},geometry:{type:'Point',coordinates:[lon,45.565]}};
}
test('GIS address point east of northbound MLK centerline resolves east frontage',()=>{
 const result=matchMlkAddressToGis({address:'3532 NE Martin Luther King Jr Blvd, Portland, OR'},{addressPoints:[address(3532,-122.6599)],centerlines:[line]});
 assert.equal(result.matchStatus,'gis-address-point-and-centerline-verified');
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
