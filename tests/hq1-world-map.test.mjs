import test from 'node:test';import assert from 'node:assert/strict';
import {mapProject,mapUnproject,zoomMap,panMap,mapHeading,makeMapLayer} from '../world/gameplay/world-map.mjs';
import {sceneRoad,sceneFootprint,portlandMapLayer,portlandPlayerPose} from '../hq1/portland/world-map-adapter.mjs';
const view={x:10,z:20,scale:1,width:300,height:200};
test('shared map projection, anchored zoom, pan and north-up heading',()=>{
 const p=[240,60],world=mapUnproject(p,view);assert.deepEqual(mapProject(world,zoomMap(view,2,p)),p);
 assert.deepEqual(panMap(view,10,20),{...view,x:0,z:0});assert.equal(zoomMap(view,100).scale,5);
 assert.ok(Math.abs(mapHeading(0))<1e-8);assert.ok(Math.abs(mapHeading(Math.PI/2)+Math.PI/2)<1e-8);
});
test('Portland road rectangles preserve original disconnected segments without inferred links',()=>{
 const roads=[sceneRoad(0,-24,12,100),sceneRoad(0,-148,12,64)];
 assert.deepEqual(roads[0].points,[[0,-74],[0,26]]);assert.deepEqual(roads[1].points,[[0,-180],[0,-116]]);
 assert.equal(sceneRoad(NaN,0,1,1),null);
 const fp={x:-20,z:-40,w:10,d:15};
 const layer=makeMapLayer(portlandMapLayer(roads,[fp]));assert.equal(layer.roads.length,2);assert.ok(layer.roads.every(r=>r.preview));
 assert.deepEqual(layer.polygons[0],sceneFootprint(fp));assert.ok(layer.markers.some(m=>m.label==='No Name Besuto'&&m.point[0]===-12&&m.point[1]===-31));
 assert.ok(layer.markers.some(m=>m.label==='Javan Imports'));assert.ok(layer.markers.some(m=>m.label.startsWith('NorthLeftChef')));
 assert.equal(layer.markers.some(m=>m.label.includes('Airport')),false);
});
test('authoritative vehicle pose independent of cinematic camera; walking uses actual x/z',()=>{
 const car={x:2,z:84,heading:1.2},walk={x:-10,z:20};const expected={...car,forward:'negative-z'};
 assert.deepEqual(portlandPlayerPose(car,walk,0),expected);
 assert.deepEqual(portlandPlayerPose(car,{x:99,z:99},-1),expected);
 assert.deepEqual(portlandPlayerPose(null,walk,0),{...walk,heading:0,forward:'negative-z'});
 assert.equal(portlandPlayerPose(null,{x:NaN,z:0},0),null);
});
