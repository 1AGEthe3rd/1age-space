import test from 'node:test';
import assert from 'node:assert/strict';
import {geometry,fetchLayer,stationPoints} from '../hq1/portland/mlk-max-pedestrian.mjs';
import {peaks,mountainReferences,mountainVisibility} from '../world/geography/cascade-peaks.mjs';
test('source mountain directions vary with observer; no fabricated visibility',()=>{
 const a=mountainReferences({lat:45.55,lon:-122.66}),b=mountainReferences({lat:45.62,lon:-122.67});
 assert.ok(a[0].bearingDegrees>90&&a[0].bearingDegrees<120);
 assert.ok(a[1].bearingDegrees>0&&a[1].bearingDegrees<45);
 assert.notEqual(a[0].bearingDegrees,b[0].bearingDegrees);assert.equal(a[0].elevationDegrees,null);
 assert.ok(mountainReferences({lat:45.55,lon:-122.66,elevationMeters:50})[0].elevationDegrees>0);
 assert.equal(peaks.length,3);assert.equal(mountainVisibility({distanceMeters:10000}), 'unverified');
 assert.equal(mountainVisibility({distanceMeters:10000,weatherVisibilityMeters:5000}), 'weather-limited');
 assert.equal(mountainVisibility({distanceMeters:10000,terrainLineOfSight:false}), 'occluded');
});
const feed={source:'https://developer.trimet.org/schedule/gtfs.zip',stops:['11503','11512','11504','11511'].map((id,i)=>({id,name:i<2?'N Killingsworth St MAX Station':'N Prescott St MAX Station',lon:-122.68,lat:45.56+i*.0001}))};
test('all four directional stop IDs required, no inferred platform/arrival',()=>{
 const rows=stationPoints(feed);assert.equal(rows.length,4);assert.equal(rows[0].arrival,null);
 assert.throws(()=>stationPoints({...feed,stops:feed.stops.slice(1)}));
 assert.throws(()=>stationPoints({...feed,stops:[...feed.stops,feed.stops[0]]}));
});
test('valid projection, source attributes retained, duplicate pages rejected',async()=>{
 const row={type:'Feature',properties:{OBJECTID:1,StreetName:'Fixture',SidewalkCompleteness:'Unknown',CrossingGap:'Yes'},geometry:{type:'LineString',coordinates:[[-122.68,45.56],[-122.679,45.56]]}};
 const f=async url=>({ok:true,json:async()=>url.searchParams.has('returnCountOnly')?{count:1}:{type:'FeatureCollection',features:[row]}});
 const result=await fetchLayer('pedestrian',{fetchImpl:f});assert.equal(result.records[0].crossingGap,'Yes');assert.equal(result.records[0].paths.length,1);
 assert.throws(()=>geometry({type:'Polygon',coordinates:[[[0,0],[1,1]]]},'polygon'));
 await assert.rejects(fetchLayer('pedestrian',{fetchImpl:async url=>({ok:true,json:async()=>url.searchParams.has('returnCountOnly')?{count:2}:{type:'FeatureCollection',features:[row]}})}));
});
