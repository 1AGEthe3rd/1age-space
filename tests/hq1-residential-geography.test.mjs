import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyUse,sourceHeight,projectFootprint,fetchResidentialGeography,origin} from '../hq1/portland/residential-geography.mjs';
const ring=[[-122.662,45.559],[-122.6619,45.559],[-122.6619,45.5591],[-122.662,45.5591],[-122.662,45.559]];
const geom={type:'Polygon',coordinates:[ring]};
function row(id,overrides={}){return {type:'Feature',properties:{OBJECTID:id,BLDG_ID:'B'+id,BLDG_USE:'Single Family Residential',BLDG_STAT:'Existing',NUM_STORY:2,AVG_HEIGHT:20,HEIGHT_SRC:'Lidar-Derived',...overrides},geometry:geom};}
const mock=rows=>async url=>{assert.ok(!url.searchParams.get('outFields')?.includes('BLDG_ADDR'));return {ok:true,json:async()=>url.searchParams.has('returnCountOnly')?{count:rows.length}:{type:'FeatureCollection',features:rows}};};
test('documented predominant use and height conversion are conservative',()=>{
 assert.equal(classifyUse('Multi Family Residential'),'multi-family-category');assert.equal(classifyUse('Single Family Residential'),'single-family-category');assert.equal(classifyUse(null),'unclassified');assert.equal(classifyUse('Commercial Retail'),'other-predominant-use');
 assert.ok(Math.abs(sourceHeight(20,'Lidar-Derived')-20*1200/3937)<1e-9);assert.equal(sourceHeight(20,null),null);assert.equal(sourceHeight(null,'Lidar-Derived'),null);
});
test('projection uses shared metric origin, preserves polygon holes and rejects invalid rings',()=>{
 const result=projectFootprint(geom);assert.ok(result[0][0][1][0]-result[0][0][0][0]>7);assert.ok(result[0][0][2][1]<result[0][0][1][1]);
 assert.equal(projectFootprint({type:'Polygon',coordinates:[ring,ring]})[0].length,2);
 assert.throws(()=>projectFootprint({type:'Polygon',coordinates:[ring.slice(0,4)]}));
});
test('export retains unknown use and heights, excludes non-existing records and omits identity and addresses',async()=>{
 const data=await fetchResidentialGeography({fetchImpl:mock([row(1,{BLDG_ADDR:'not exported'}),row(2,{BLDG_USE:null,AVG_HEIGHT:null,BLDG_STAT:null}),row(3,{BLDG_STAT:'Proposed'})])});
 assert.equal(data.sourceCount,3);assert.equal(data.buildings.length,2);assert.equal(data.unresolved.length,1);assert.equal(data.buildings[1].category,'unclassified');assert.equal(data.buildings[1].status,'status-unverified');assert.equal(data.buildings[1].heightMeters,null);
 assert.ok(!JSON.stringify(data).includes('not exported'));assert.deepEqual(data.origin,origin);assert.equal(data.reviewOnly,true);
});
test('duplicate data and missing pages fail closed',async()=>{
 await assert.rejects(fetchResidentialGeography({fetchImpl:mock([row(1),row(1)])}));
 await assert.rejects(fetchResidentialGeography({fetchImpl:async url=>({ok:true,json:async()=>url.searchParams.has('returnCountOnly')?{count:2}:{type:'FeatureCollection',features:[]}})}));
});

test('empty usable geometry fails rather than reporting a successful empty build',async()=>{await assert.rejects(fetchResidentialGeography({fetchImpl:mock([row(1,{BLDG_STAT:'Demolished'})])}),/No usable/);});
