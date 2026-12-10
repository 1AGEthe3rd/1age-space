import test from 'node:test';
import assert from 'node:assert/strict';
import {airportWeatherRegion,airportParticleAllowed,weatherRegions} from '../world/gameplay/weather-regions.mjs';
test('departure and arrival use their own regional observations in either direction',()=>{
 for(const [origin,destination,first,last] of [['pdx','dca',weatherRegions.portland,weatherRegions.dc],['dca','pdx',weatherRegions.dc,weatherRegions.portland]]){
  for(const phase of ['Taxi','Takeoff','Cruise'])assert.equal(airportWeatherRegion(origin,destination,phase),first);
  for(const phase of ['Descent','Arrival','Arrived'])assert.equal(airportWeatherRegion(origin,destination,phase),last);
 }
});
test('terminal and passenger cabin footprints suppress precipitation',()=>{
 for(const origin of ['pdx','dca']){
  assert.equal(airportParticleAllowed(origin,false,0,2,0),false);
  assert.equal(airportParticleAllowed(origin,false,0,2,origin==='dca'?33:21),false);
  assert.equal(airportParticleAllowed(origin,false,18,2,0),true);
  assert.equal(airportParticleAllowed(origin,true,1.38,1.45,2),false);
  assert.equal(airportParticleAllowed(origin,true,5,2,0),true);
 }
});
