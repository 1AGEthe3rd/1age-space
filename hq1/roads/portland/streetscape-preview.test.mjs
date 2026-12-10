import test from 'node:test';
import assert from 'node:assert/strict';
import {segmentStrip,buildStreetscapePreview} from './streetscape-preview.mjs';

const origin=[-122.66,45.55], end=[-122.6599,45.55];
const line={type:'LineString',coordinates:[origin,end]};
const f=(id,geometry)=>({type:'Feature',properties:{OBJECTID:id},geometry});
const layer=(id,features)=>({type:'FeatureCollection',features,metadata:{complete:true,outputCrs:'EPSG:4326',layerId:id}});
const profile={streetSurfaceAssetId:1,centerlineObjectId:80,measuredCurbToCurbMeters:8,roadWidthMetersInferred:8.2,crossSectionStatus:'feet-inferred-and-individually-calibrated'};
const make=()=>({originLonLat:origin,assets:{
  streetSurface:layer(140,[f(1,line),f(2,line)]),curbsShoulders:layer(136,[f(3,line)]),
  lineMarkings:layer(127,[f(4,line)]),sidewalks:layer(145,[f(5,{type:'Polygon',coordinates:[[origin,end,[-122.6599,45.5501],origin]]})]),
  curbRamps:layer(130,[f(6,{type:'Point',coordinates:origin})])},
  roadProfiles:{type:'HQ1RoadProfiles',calibrationSupportedFeet:true,profiles:[profile]}});
test('strip is metre-wide, upward-facing and rejects duplicate points',()=>{
  const s=segmentStrip([0,0],[10,0],8);
  assert.deepEqual(s.positions,[0,0,4,0,0,-4,10,0,4,10,0,-4]);
  assert.deepEqual(s.indices,[0,2,1,1,2,3]);
  assert.equal(segmentStrip([0,0],[0,0],8),null);
  assert.throws(()=>segmentStrip([0,0],[1,0],0));
});
test('preview preserves source references and never assigns unknown road widths',()=>{
  const r=buildStreetscapePreview(make());
  assert.equal(r.reviewOnly,true);assert.equal(r.drivable,false);
  assert.equal(r.roads.length,1);assert.equal(r.roads[0].centerlineObjectId,80);
  assert.equal(r.roads[0].widthMeters,8);
  assert.equal(r.unresolved[0].sourceId,'2');
  assert.equal(r.referenceLines.length,4);
  assert.equal(r.sidewalkRings.length,1);assert.equal(r.ramps.length,1);
  assert.ok(r.ramps[0].point.every(x=>Math.abs(x)<1e-6));
  const p=r.referenceLines[0].paths[0][1];
  assert.ok(p[0]>7&&p[0]<9);
});
test('ambiguous, unmeasured, mismatched and globally unsupported widths stay unresolved',()=>{
  for(const change of [
    x=>x.roadProfiles.profiles.push({...profile}),
    x=>x.roadProfiles.profiles=[{...profile,measuredCurbToCurbMeters:null}],
    x=>x.roadProfiles.profiles=[{...profile,roadWidthMetersInferred:12}],
    x=>x.roadProfiles.profiles=[{...profile,crossSectionStatus:'manual-width-review'}],
    x=>x.roadProfiles.calibrationSupportedFeet=false
  ]) {const x=make();change(x);const r=buildStreetscapePreview(x);assert.equal(r.roads.length,0);assert.equal(r.unresolved.length,2);}
});
test('incomplete and mislabeled layers and missing origin fail closed',()=>{
  for(const change of [
    x=>x.assets.streetSurface.metadata.complete=false,
    x=>x.assets.curbRamps.metadata.layerId=140,
    x=>x.assets.sidewalks.metadata.outputCrs='EPSG:3857',
    x=>delete x.originLonLat
  ]) {const x=make();change(x);assert.throws(()=>buildStreetscapePreview(x));}
});
test('multipart sources remain separate and duplicate positions create no strip',()=>{
  const x=make();x.assets.streetSurface.features[0].geometry={type:'MultiLineString',coordinates:[[origin,origin,end],[end,[-122.6598,45.55]]]};
  const r=buildStreetscapePreview(x);assert.equal(r.roads[0].strips.length,2);assert.equal(r.referenceLines[0].paths.length,2);
});
