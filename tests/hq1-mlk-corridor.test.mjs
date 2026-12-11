import test from 'node:test';import assert from 'node:assert/strict';
import {isMlk,project,distanceToPaths,sourceCollection} from '../hq1/portland/mlk-corridor-data.mjs';
import {pointInPolygon,corridorRuntime,corridorMapLayer,walkEyeHeight,sidewalkPreview,crossingPreviewSegments} from '../hq1/portland/mlk-corridor-runtime.mjs';
const ring=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d],[a,b]];
const bundle={type:'HQ1MLKGeographicCorridor',version:1,projection:'EPSG:32610',bounds:{minX:-50,maxX:50,minZ:-100,maxZ:100},roads:[{id:1,ground:true,mlk:true,paths:[[[0,-100],[0,100]]]},{id:2,ground:false,mlk:true,paths:[[[0,0],[30,0]]]}],buildings:[{id:3,polygons:[[ring(10,-10,20,10)]]}],sidewalks:[{id:4,polygons:[[ring(6,-100,9,100)]]}],markers:[{id:'javan-imports',point:[15,0],label:'Javan Imports'}]};
test('source name, projection and measured metric distance',()=>{assert.equal(isMlk({PREFIX:'NE',STREETNAME:'MARTIN LUTHER KING JR',FTYPE:'BLVD'}),true);assert.equal(isMlk({PREFIX:'SE',STREETNAME:'MARTIN LUTHER KING JR',FTYPE:'BLVD'}),false);assert.deepEqual(project([-122.66,45.55]),[0,0]);assert.equal(distanceToPaths([3,5],[[[0,0],[0,10]]]),3);});
test('walk collision, source sidewalk arrival and no invented elevated road',()=>{const w=corridorRuntime(bundle);assert.equal(w.roads.length,1);assert.equal(w.clear(15,0),false);assert.equal(w.surface(7,0),'source sidewalk');assert.equal(w.surface(35,0),'unverified ground');assert.ok(w.spawn(bundle.markers[0]));assert.ok(w.step({x:9,z:0},1,0).x<10);assert.ok(w.step({x:7,z:0},0,-.5).z<0);assert.equal(corridorMapLayer(bundle).roads.length,1);assert.equal(pointInPolygon([5,5],[ring(0,0,10,10),ring(4,4,6,6)]),false);});
test('source extraction rejects incomplete and duplicate pages',async()=>{const res=d=>({ok:true,json:async()=>d});const f={properties:{OBJECTID:1},geometry:{type:'LineString',coordinates:[[-122.66,45.55],[-122.66,45.56]]}};let i=0;await assert.rejects(sourceCollection('roads',[-122.69,45.51,-122.63,45.61],'OBJECTID',{fetchImpl:async()=>res(i++===0?{count:2}:{type:'FeatureCollection',features:[f]})}),/duplicate/);});

test('source crossing paths appear on map without changing walking or road topology',()=>{
 const b={...bundle,crosswalks:[{id:99,style:'CWC',paths:[[[0,5],[9,5]]]}]};
 const w=corridorRuntime(b),map=corridorMapLayer(b);
 assert.equal(w.roads.length,1);assert.equal(map.roads.filter(r=>r.kind==='crosswalk').length,1);
 assert.deepEqual(map.roads.find(r=>r.kind==='crosswalk').points,[[0,5],[9,5]]);
 assert.equal(w.surface(5,5),'approximate street surface');
});
test('preview sidewalk eye height eases rather than snapping and resets for spawn',()=>{
 const high=walkEyeHeight(NaN,'source sidewalk',0),low=walkEyeHeight(NaN,'approximate street surface',0);
 assert.equal(high,1.75+sidewalkPreview.top);assert.ok(low<high);
 const next=walkEyeHeight(low,'source sidewalk',.05);assert.ok(next>low&&next<high);
 assert.equal(walkEyeHeight(next,'source sidewalk',0),next);
});

test('crossing previews clip to modeled streets without extending source lines or creating stripes',()=>{
 const r={id:99,paths:[[[-2,0],[2,0]]]};
 const surface=x=>x>=-1&&x<=1?'approximate street surface':'source sidewalk';
 assert.deepEqual(crossingPreviewSegments(r,surface),[[[-1,0],[1,0]]]);
 assert.deepEqual(crossingPreviewSegments(r,()=> 'unverified ground'),[]);
 assert.deepEqual(crossingPreviewSegments({paths:[[[0,0],[0,0]],[[NaN,0],[3,0]]]},surface),[]);
});
test('source crossing previews index only the modeled road portion and do not affect walking',()=>{
 const b={...bundle,crosswalks:[{id:99,style:'CWC',paths:[[[0,5],[9,5]]]},{id:100,style:'CWP',paths:[[[30,5],[35,5]]]}]};
 const w=corridorRuntime(b);assert.deepEqual(w.crossingPreviews.map(r=>r.id),[99]);
 assert.ok(w.crossingPreviews[0].segments.every(([a,b])=>a[0]>=0&&b[0]<6));
 assert.equal(w.crossingIndex.near(2,5).length,1);assert.equal(w.surface(7,5),'source sidewalk');
});
