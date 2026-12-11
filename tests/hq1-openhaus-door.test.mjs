import test from 'node:test';import assert from 'node:assert/strict';
import {createVenueDoor} from '../world/gameplay/venue-door.mjs';
import {openhausRadioVenue,arrivalFor,venueUrl,interiorFor,approachAt} from '../hq1/venues.mjs';
import {neighboringBuildings,buildingFootprint} from '../hq1/streetscape.mjs';
test('openHAUS authored recessed entrance preserves arrival, solid exterior and independent virtual radio demo',()=>{
 const b=neighboringBuildings.find(b=>b.appearance.style==='openhaus'),x=b.position.x-7.45,z=b.position.z+b.appearance.depth/2-.67,arrival=arrivalFor('?return=hq1-openhaus-radio');
 const door=createVenueDoor({x,z,width:2.05,height:2.78,reach:2.65});
 assert.equal(approachAt(arrival.x,arrival.z).venue,openhausRadioVenue);
 const fp=buildingFootprint(b);assert.ok(arrival.z>fp.z+fp.d+.34);
 assert.equal(door.activate(arrival.x,arrival.z),'opening');
 for(let i=0;i<20;i++)door.tick(.05,arrival);
 assert.equal(door.state,'open');assert.equal(door.activate(arrival.x,arrival.z),'enter');
 const url=new URL(venueUrl(openhausRadioVenue));assert.equal(interiorFor(url.search),openhausRadioVenue);
 assert.equal(door.activate(100,100),'unavailable');
 for(let i=0;i<20;i++)door.tick(.05,{x:100,z:100});assert.equal(door.state,'closed');
});
