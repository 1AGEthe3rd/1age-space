import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeStreetName,fetchRoadIndex,validateFeature} from '../hq2/geography/ddot-road-index.mjs';
const feature=id=>({type:'Feature',properties:{OBJECTID:id,ROUTENAME:'4th Street SE'},geometry:{type:'LineString',coordinates:[[-77,38.8],[-77.001,38.801]]}});
test('quadrants remain distinct and common street suffixes normalize',()=>{
 assert.equal(normalizeStreetName('Martin Luther King Jr. Avenue Southeast'),'MARTIN LUTHER KING JR AVE SE');
 assert.notEqual(normalizeStreetName('4th Street NW'),normalizeStreetName('4th Street SE'));
});
test('snapshot import requests bounded batches and sorts stable IDs',async()=>{
 let requests=0;
 const result=await fetchRoadIndex(async url=>{
  requests++;const q=new URL(url).searchParams;
  return {ok:true,json:async()=>q.has('returnIdsOnly')?{objectIds:[3,1,2]}:{features:q.get('objectIds').split(',').map(Number).map(feature)}};
 },{batchSize:2});
 assert.equal(requests,3);assert.deepEqual(result.features.map(f=>f.id),[1,2,3]);
});
test('missing segments and malformed coordinates fail closed',async()=>{
 await assert.rejects(fetchRoadIndex(async url=>({ok:true,json:async()=>url.includes('returnIdsOnly=true')?{objectIds:[1,2]}:{features:[feature(1)]}})));
 assert.throws(()=>validateFeature({...feature(1),geometry:{type:'LineString',coordinates:[[999,38],[-77,38]]}}));
});
