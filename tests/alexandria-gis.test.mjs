import test from 'node:test';
import assert from 'node:assert/strict';
import {alexandriaGisSources,fetchAlexandriaLayer,fetchAlexandriaCorridor,projectAlexandriaGeometry} from '../hq2/alexandria-gis.mjs';
const polygon=id=>({type:'Feature',id,properties:{OBJECTID:id},geometry:{type:'Polygon',coordinates:[[[0,0],[10,0],[10,10],[0,10],[0,0]]]}});
function mockFetcher(){
 const calls=[];
 const fetcher=async url=>{
  calls.push(url);const u=new URL(url);
  if(u.searchParams.get('returnIdsOnly')==='true')return {ok:true,json:async()=>({objectIds:[1,2,3]})};
  const ids=u.searchParams.get('objectIds').split(',').map(Number);
  return {ok:true,json:async()=>({type:'FeatureCollection',features:ids.map(polygon)})};
 };
 return {fetcher,calls};
}
test('official source catalog identifies city roads and building footprints',()=>{
 assert.match(alexandriaGisSources.roads.url,/alxBasemapSimpleForCacheWm/);
 assert.match(alexandriaGisSources.buildings.url,/geoportal\.alexandriava\.gov/);
 assert.equal(alexandriaGisSources.roads.geometryType,'esriGeometryPolygon');
 assert.ok(alexandriaGisSources.buildings.fields.includes('BNAME'));
});
test('layer importer fetches bounded ID batches and validates complete output',async()=>{
 const {fetcher,calls}=mockFetcher();
 const result=await fetchAlexandriaLayer(alexandriaGisSources.roads,fetcher,{bounds:[-8587000,4691000,-8586000,4692000],batchSize:2});
 assert.equal(result.features.length,3);assert.equal(calls.length,3);
 assert.deepEqual(result.features.map(f=>f.id),[1,2,3]);
 assert.equal(result.metadata.spatialReference,3857);
 assert.ok(result.features.every(f=>f.properties._source===alexandriaGisSources.roads.id));
});
test('combined corridor importer returns separate road and building collections',async()=>{
 const {fetcher}=mockFetcher();
 const result=await fetchAlexandriaCorridor({fetcher,bounds:[-8587000,4691000,-8586000,4692000]});
 assert.equal(result.roads.features.length,3);assert.equal(result.buildings.features.length,3);
 assert.equal(result.metadata.downloadedAt,null);
});
test('invalid bounds, duplicate IDs and invalid geometries are rejected',async()=>{
 const {fetcher}=mockFetcher();
 await assert.rejects(()=>fetchAlexandriaLayer(alexandriaGisSources.roads,fetcher,{bounds:[1,2,0,3]}));
 const dup=async url=>({ok:true,json:async()=>({objectIds:[1,1]})});
 await assert.rejects(()=>fetchAlexandriaLayer(alexandriaGisSources.roads,dup,{bounds:[0,0,1,1]}));
 const bad=async url=>{const u=new URL(url);return {ok:true,json:async()=>u.searchParams.get('returnIdsOnly')==='true'?{objectIds:[1]}:{type:'FeatureCollection',features:[{type:'Feature',id:1,properties:{OBJECTID:1},geometry:null}]}}};
 await assert.rejects(()=>fetchAlexandriaLayer(alexandriaGisSources.roads,bad,{bounds:[0,0,1,1]}));
});
test('Web Mercator geometry projects into local east/north coordinates',()=>{
 const result=projectAlexandriaGeometry({type:'LineString',coordinates:[[100,200],[110,180]]},{x:100,y:200});
 assert.deepEqual(result.coordinates,[[0,0],[10,20]]);
 assert.equal(projectAlexandriaGeometry(null,{x:0,y:0}),null);
});
