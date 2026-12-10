import test from 'node:test';
import assert from 'node:assert/strict';
import {buildHighwayReview,routeLabels,laneEvidence,extractHighwayLayer} from '../hq1/roads/portland/highway-review.mjs';
const road=(id,type,from,to,fl,tl,coords,name='I-5')=>({type:'Feature',properties:{OBJECTID:id,STREETNAME:name,TYPE:type,FTYPE:'FWY',DIRECTION:2,PDX_F_NODE:from,PDX_T_NODE:to,F_ZLEV:fl,T_ZLEV:tl},geometry:{type:'LineString',coordinates:coords}});
const collection=features=>({type:'FeatureCollection',features,metadata:{complete:true,outputCrs:'EPSG:4326'}});
const a=[-122.68,45.56],b=[-122.68,45.57],c=[-122.67,45.57],d=[-122.69,45.57];
const attrs={HWYNUMB:'001',HWYNAME:'Pacific',RDWY_ID:'1',LRS_KEY:'fixture',LRM_KEY:'fixture',BEGMP:1,ENDMP:2};
const lrs=(id,extra)=>({type:'Feature',properties:{OBJECTID:id,...attrs,...extra},geometry:{type:'LineString',coordinates:[a,b]}});
test('regional source routes and ramp classes; separate endpoint levels never join',()=>{
 const r=buildHighwayReview({regional:collection([road(1,1110,10,11,0,0,[a,b]),road(2,1121,11,12,0,0,[b,c],'RAMP'),road(3,1110,11,13,1,1,[b,d],'I-205')]),approaches:collection([road(4,1200,15,16,0,0,[a,c],'AIRPORT WAY')]),laneCounts:collection([lrs(1,{NO_LANES:2})]),laneWidths:collection([lrs(2,{FT_LN_1:12,FT_LN_2:11})])});
 assert.equal(r.summary.rampSegments,1);assert.equal(r.summary.routeCounts['I-5'],1);assert.equal(r.summary.routeCounts['I-205'],1);assert.equal(r.junctionCandidates.length,1);assert.equal(r.junctionCandidates[0].level,0);assert.deepEqual(r.junctionCandidates[0].sourceIds,['1','2']);assert.equal(r.drivable,false);assert.equal(r.summary.completeLrsProfiles,1);
 assert.deepEqual(routeLabels({STREETNAME:'INTERSTATE 84'}),['I-84']);assert.deepEqual(routeLabels({STREETNAME:'US 26'}),['US-26']);assert.deepEqual(routeLabels({STREETNAME:'I-50'}),[]);
});
test('lane evidence uses only exact source keys and unique full interval coverage',()=>{
 const c={id:'c',lrsKey:'a',lrmKey:'b',highwayNumber:'001',roadway:'1',begin:1,end:2,lanes:2},w={...c,id:'w',widthFeet:[12,11,null]};
 assert.equal(laneEvidence([c],[w])[0].status,'source-lrs-profile-review');
 assert.equal(laneEvidence([c],[{...w,roadway:'2'}])[0].status,'unresolved');
 assert.equal(laneEvidence([c],[{...w,end:1.5}])[0].status,'unresolved');
 assert.equal(laneEvidence([c],[w,{...w,id:'w2'}])[0].status,'unresolved');
});
test('independent source count rejects silently incomplete extracts',async()=>{
 const f=road(1,1110,10,11,0,0,[a,b]);
 const fetchImpl=async url=>({ok:true,json:async()=>new URL(url).searchParams.has('returnCountOnly')?{count:2}:{type:'FeatureCollection',features:[f]}});
 await assert.rejects(extractHighwayLayer('regional',{fetchImpl}),/count mismatch/);
});
