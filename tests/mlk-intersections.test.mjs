import assert from 'node:assert/strict';
import test from 'node:test';
import {classifyIntersectionCorner,findNearestMlkIntersection,classifyMlkIntersectionCorner} from '../hq1/portland/mlk-intersections.mjs';

const mlk={type:'Feature',properties:{OBJECTID:77,PREFIX:'NE',STREETNAME:'MARTIN LUTHER KING JR',FTYPE:'BLVD'},geometry:{type:'LineString',coordinates:[[-122.66,45.56],[-122.66,45.57]]}};
const mason={type:'Feature',properties:{OBJECTID:88,PREFIX:'NE',STREETNAME:'MASON',FTYPE:'ST'},geometry:{type:'LineString',coordinates:[[-122.661,45.565],[-122.659,45.565]]}};
const parsed={prefix:'NE',streetName:'MASON',streetType:'ST',isMlk:false};
const point=(lon,lat)=>({lon,lat});

test('classifies all four quadrants from a verified intersection coordinate',()=>{
 const center=point(-122.66,45.565);
 assert.equal(classifyIntersectionCorner(point(-122.6598,45.5652),center).quadrant,'NE');
 assert.equal(classifyIntersectionCorner(point(-122.6602,45.5652),center).quadrant,'NW');
 assert.equal(classifyIntersectionCorner(point(-122.6598,45.5648),center).quadrant,'SE');
 assert.equal(classifyIntersectionCorner(point(-122.6602,45.5648),center).quadrant,'SW');
});
test('does not force a quadrant when a point is on an intersection axis or too far away',()=>{
 const center=point(-122.66,45.565);
 assert.equal(classifyIntersectionCorner(point(-122.66,45.5652),center).quadrant,'unknown');
 assert.equal(classifyIntersectionCorner(point(-122.659,45.566),center).quadrant,'unknown');
 assert.equal(classifyIntersectionCorner(point(-122.659,45.5652),center,{maxDistanceMeters:20}).confidence,'outside-intersection-corner-radius');
});
test('finds the actual crossing of MLK and the address street centerline',()=>{
 const result=findNearestMlkIntersection(point(-122.6598,45.5652),[mlk,mason],parsed);
 assert.ok(result);
 assert.ok(Math.abs(result.coordinates[0]-(-122.66))<1e-7);
 assert.ok(Math.abs(result.coordinates[1]-45.565)<1e-7);
 assert.equal(result.crossStreetName,'MASON');
});
test('side-street address is assigned a corner quadrant only relative to a matching cross street',()=>{
 const result=classifyMlkIntersectionCorner(point(-122.6598,45.5652),[mlk,mason],parsed);
 assert.equal(result.cornerQuadrant,'NE');
 assert.equal(result.cornerConfidence,'address-point-quadrant-relative-to-city-centerline-intersection');
 assert.equal(result.intersection.crossStreetCenterlineId,88);
});
test('an MLK address chooses its nearest intersecting cross street',()=>{
 const result=classifyMlkIntersectionCorner(point(-122.6598,45.5652),[mlk,mason],{isMlk:true});
 assert.equal(result.cornerQuadrant,'NE');
});
test('does not invent a crossing when street centerlines do not intersect',()=>{
 const far={...mason,geometry:{type:'LineString',coordinates:[[-122.661,45.57],[-122.659,45.57]]}};
 assert.equal(findNearestMlkIntersection(point(-122.6598,45.5652),[mlk,far],parsed),null);
});
