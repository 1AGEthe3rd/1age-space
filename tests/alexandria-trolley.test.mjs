import test from 'node:test';
import assert from 'node:assert/strict';
import {trolleyService,trolleyStops,trolleyStop,createTrolleyTrip,sampleTrolleyTrip,nearestTrolleyStop} from '../hq2/alexandria-trolley.mjs';

test('published route has ordered accessible stops and documented endpoints',()=>{
  assert.equal(trolleyStops.length,7);
  assert.equal(trolleyStops[0].id,'king-street-metro');
  assert.equal(trolleyStops.at(-1).id,'old-town-waterfront');
  assert.ok(trolleyStops.every((stop,i)=>stop.sequence===i&&stop.accessible));
  assert.equal(trolleyService.fare,'free');
  assert.equal(trolleyService.publishedFrequencyMinutes,15);
  assert.equal(trolleyService.liveDepartures,false);
});
test('forward and reverse trips use adjacent stops only',()=>{
  const a=createTrolleyTrip('king-street-metro','old-town-waterfront');
  const b=createTrolleyTrip('old-town-waterfront','king-street-metro');
  assert.equal(a.segments,6);assert.equal(b.segments,6);
  assert.equal(a.stops[0],'king-street-metro');assert.equal(a.stops.at(-1),'old-town-waterfront');
  assert.deepEqual(b.stops,[...a.stops].reverse());
  for(const trip of [a,b])for(let i=1;i<trip.stops.length;i++)
    assert.equal(Math.abs(trolleyStop(trip.stops[i]).sequence-trolleyStop(trip.stops[i-1]).sequence),1);
});
test('trip sampler clamps time and reaches exact endpoints',()=>{
  const trip=createTrolleyTrip('king-street-metro','city-hall-market-square');
  const start=sampleTrolleyTrip(trip,-10),middle=sampleTrolleyTrip(trip,12),end=sampleTrolleyTrip(trip,999);
  assert.equal(start.from.id,'king-street-metro');assert.equal(start.progress,0);
  assert.ok(middle.overallProgress>0&&middle.overallProgress<1);
  assert.equal(end.to.id,'city-hall-market-square');assert.equal(end.complete,true);assert.equal(end.progress,1);
});
test('invalid, identical and non-finite trip requests are rejected',()=>{
  assert.equal(createTrolleyTrip('missing','old-town-waterfront'),null);
  assert.equal(createTrolleyTrip('king-street-metro','king-street-metro'),null);
  assert.equal(sampleTrolleyTrip(null,1),null);
  assert.equal(sampleTrolleyTrip(createTrolleyTrip('king-street-metro','old-town-waterfront'),NaN),null);
  assert.equal(nearestTrolleyStop(NaN,0),null);
});
test('nearest stop lookup is deterministic',()=>{
  assert.equal(nearestTrolleyStop(0,18.8).stop.id,'king-street-metro');
  assert.equal(nearestTrolleyStop(0,-18.8).stop.id,'old-town-waterfront');
});
