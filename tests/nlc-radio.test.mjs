import test from 'node:test';
import assert from 'node:assert/strict';
import {station,radioSites,approvedStream,spatialGain} from '../world/nlc-radio.mjs';
import {approachAt,arrivalFor,interiorFor,returnToVenue,openhausRadioVenue} from '../hq1/venues.mjs';
import {neighboringBuildings,buildingFootprint} from '../hq1/streetscape.mjs';
import {buildOpenhaus} from '../hq1/portland/openhaus.mjs';
test('original-only station is off unless an approved HTTPS feed is configured',()=>{
  assert.equal(approvedStream(),null);
  const ready={...station,rightsVerified:true,broadcastEnabled:true,streamUrl:'https://example.com/original.mp3'};
  assert.equal(approvedStream(ready),ready.streamUrl);
  for(const bad of [{rightsVerified:false},{broadcastEnabled:false},{catalogPolicy:'mixed'},{streamUrl:'http://example.com/a'},{streamUrl:'https://user@example.com/a'}])assert.equal(approvedStream({...ready,...bad}),null);
});
test('radio attenuation and unassigned cart sites',()=>{
  assert.equal(spatialGain('hq1-openhaus-radio',0,-3.8),1);
  assert.ok(spatialGain('hq1-openhaus-radio',0,3)>0&&spatialGain('hq1-openhaus-radio',0,3)<1);
  assert.equal(spatialGain('hq1-openhaus-radio',0,20),0);
  assert.equal(spatialGain('hq1-portland-sol-road',0,-3.8),0);
  assert.equal(radioSites.filter(p=>p.status==='awaiting-location'&&p.position===null).length,2);
});
test('openHAUS demo entrance is on the existing plaza path and returns to it',()=>{
  const v=openhausRadioVenue;
  assert.equal(interiorFor('?inside='+v.id),v);
  assert.equal(approachAt(v.entrance.x,v.entrance.z).venue,v);
  assert.deepEqual(arrivalFor(returnToVenue(v)),v.arrival);
  const building=neighboringBuildings.find(b=>b.appearance.style==='openhaus');
  const blockers=[buildingFootprint(building)];
  buildOpenhaus({box:()=>({rotation:{set(){}}}),scene:{add(){}},material:()=>({}),sign(){}},building,blockers);
  const {x,z}=v.arrival;
  assert.ok(blockers.every(b=>x<=b.x-.34||x>=b.x+b.w+.34||z<=b.z-.34||z>=b.z+b.d+.34));
});
