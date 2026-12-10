import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../space/shared/three.module.js';
import {fetchNativeCollection} from '../hq1/roads/portland/native-arcgis.mjs';
import {extractHighwayLayer,highwayExtent} from '../hq1/roads/portland/highway-review.mjs';
import {normalizeSignInventory,exitReviewLines,boardReviewLines} from '../hq1/portland/highway-sign-review.mjs';
import {createSignRenderer} from '../world/gameplay/highway-sign-renderer.mjs';
const a=[-122.68,45.56],b=[-122.68,45.57];
function fake(features,kind='line',count=features.length){return async url=>{const q=new URL(url).searchParams;assert.equal(q.get('f'),'json');if(q.has('returnCountOnly'))return {ok:true,json:async()=>({count})};assert.equal(q.get('returnM'),'false');assert.equal(q.get('returnZ'),'false');assert.equal(q.get('outSR'),'4326');const i=Number(q.get('resultOffset')),n=Number(q.get('resultRecordCount'));return {ok:true,json:async()=>({spatialReference:{wkid:4326},geometryType:kind==='line'?'esriGeometryPolyline':'esriGeometryPoint',features:features.slice(i,i+n)})};};}
test('native ODOT lane extraction preserves XY paths and rejects missing records',async()=>{
 const f={attributes:{OBJECTID:1,NO_LANES:3},geometry:{paths:[[a,b]]}};
 const d=await extractHighwayLayer('laneCounts',{fetchImpl:fake([f])});assert.equal(d.features[0].properties.NO_LANES,3);assert.deepEqual(d.features[0].geometry.coordinates,[a,b]);assert.equal(d.metadata.complete,true);
 await assert.rejects(extractHighwayLayer('laneCounts',{fetchImpl:fake([f],'line',2)}),/Incomplete/);
 await assert.rejects(extractHighwayLayer('laneWidths',{fetchImpl:fake([{...f,geometry:{paths:[[[...a,3],b]]}}])}),/Invalid WGS84 point/);
});
test('point inventory preserves exact source location and text, no face placement or live data',async()=>{
 const f={attributes:{OBJECTID:7,EXIT_NMBR:'24',EXIT_DESC:'Airport Way'},geometry:{x:a[0],y:a[1]}};
 const c=await fetchNativeCollection({url:'https://example.invalid/query',fields:['OBJECTID'],envelope:highwayExtent,kind:'point',fetchImpl:fake([f],'point')});
 const [r]=normalizeSignInventory('exits',c);assert.deepEqual(r.coordinates,a);assert.equal(r.placement,'source-point-only');assert.deepEqual(exitReviewLines(r),['EXIT 24','Airport Way']);
 assert.ok(boardReviewLines().join(' ').includes('UNAVAILABLE'));assert.ok(!boardReviewLines().join(' ').includes('MIN'));
});
test('shared panel renderer creates supports and avoids unnecessary texture changes',()=>{
 const scene=new T.Scene(),ctx={fillRect(){},strokeRect(){},fillText(){}};const r=createSignRenderer(T,scene,{canvasFactory:()=>({getContext:()=>ctx})});
 r.gantry();const panel=r.panel({lines:['EXIT 24','Airport Way']});const version=panel.mesh.material.map.version;panel.paint(['EXIT 24','Airport Way']);assert.equal(panel.mesh.material.map.version,version);panel.paint(['EXIT 24','REVIEW']);assert.ok(panel.mesh.material.map.version>version);assert.equal(r.group.children.length,4);assert.throws(()=>panel.paint([]));r.dispose();assert.equal(scene.children.length,0);
});
