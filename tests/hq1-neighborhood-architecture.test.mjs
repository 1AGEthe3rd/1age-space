import test from 'node:test';
import assert from 'node:assert/strict';
import {architectureAttributes,applyArchitecture,fetchArchitectureParts} from '../hq1/portland/neighborhood-architecture.mjs';
import {projectFootprint} from '../hq1/portland/residential-geography.mjs';
const ring=[[-122.662,45.559],[-122.6619,45.559],[-122.6619,45.5591],[-122.662,45.5591],[-122.662,45.559]];
const geometry={type:'Polygon',coordinates:[ring]};
const data={type:'HQ1NeighborhoodReview',version:2,reviewOnly:true,drivable:false,projection:'EPSG:32610',buildings:[{id:'fixture',heightMeters:null,polygons:projectFootprint(geometry)}],summary:{},limitations:[]};
const row=(id,p={})=>({type:'Feature',properties:{OBJECTID:id,BLDG_ID:'fixture',BLDG_STAT:'Existing',AVG_HEIGHT:20,HEIGHT_SRC:'Lidar-Derived',ROOF_TYPE:'Pitched',...p},geometry});
test('height source is qualified and roof type not fabricated',()=>{
 const a=architectureAttributes(row(1).properties);assert.ok(Math.abs(a.heightMeters-20*1200/3937)<1e-9);assert.equal(a.roofType,'pitched');
 assert.equal(architectureAttributes({AVG_HEIGHT:20,HEIGHT_SRC:'Other'}).heightMeters,null);
 assert.equal(architectureAttributes({AVG_HEIGHT:20,HEIGHT_SRC:'Lidar-Derived',REVIEW:'T'}).heightMeters,null);
 assert.equal(architectureAttributes({ROOF_TYPE:'unknown',NUM_STORY:2}).roofType,null);
 assert.equal(architectureAttributes({NUM_STORY:2}).stories,null);
});
test('multiple source parts preserved and unmatched/removed parts excluded',()=>{
 const result=applyArchitecture(data,[row(1),row(2,{AVG_HEIGHT:30}),row(3,{BLDG_ID:'outside'}),row(4,{BLDG_STAT:'Demolished'})]);
 assert.equal(result.version,3);assert.equal(result.architecture.parts.length,2);assert.equal(result.summary.architectureNewHeightBuildings,1);assert.equal(result.architecture.unresolved.length,2);assert.equal(result.buildings[0].heightMeters,null);
 assert.throws(()=>applyArchitecture(data,[row(1),row(1)]));assert.throws(()=>applyArchitecture(data,[row(2,{BLDG_ID:'missing'})]));
});
test('complete pagination and privacy-limited field selection',async()=>{
 const rows=await fetchArchitectureParts({fetchImpl:async url=>({ok:true,json:async()=>{if(url.searchParams.has('returnCountOnly'))return {count:2};assert.ok(!url.searchParams.get('outFields').includes('BLDG_ADDR'));return {type:'FeatureCollection',features:[row(Number(url.searchParams.get('resultOffset'))+1)]};}})});
 assert.equal(rows.length,2);await assert.rejects(fetchArchitectureParts({fetchImpl:async url=>({ok:true,json:async()=>url.searchParams.has('returnCountOnly')?{count:2}:{type:'FeatureCollection',features:[row(1)]}})}));
});
