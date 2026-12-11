import test from 'node:test';import assert from 'node:assert/strict';
import {createSlidingVenueDoor} from '../world/gameplay/sliding-venue-door.mjs';
import {arrivalFor,javanVenue,approachAt,interiorFor,venueUrl} from '../hq1/venues.mjs';
const arrival=arrivalFor('?return=hq1-javan-imports');
const create=()=>createSlidingVenueDoor({x:-11.79,z:84,orientation:Math.PI/2,width:2.6});
test('both sliding leaves open before one entry event and maintain original venue coordinates',()=>{
 const d=create();assert.ok(d.near(arrival));assert.equal(approachAt(arrival.x,arrival.z).venue,javanVenue);
 assert.equal(d.activate({x:0,z:0}),false);assert.ok(d.activate(arrival));let entries=0,last=0;
 for(let i=0;i<30;i++){const p=d.tick(.05,arrival);assert.ok(p.offset>=last);last=p.offset;if(p.enter)entries++;}
 assert.equal(entries,1);assert.equal(d.state,'open');assert.ok(Math.abs(last-1.3)<1e-8);
 assert.equal(interiorFor(new URL(venueUrl(javanVenue)).search),javanVenue);
});
test('obstructed sliding leaves do not move through an occupant or enter',()=>{
 const d=create(),occupant={x:-11.79,z:84,radius:.34};assert.ok(d.blocks(occupant));assert.ok(d.activate(occupant));assert.equal(d.tick(.05,occupant,true).enter,false);assert.equal(d.state,'opening');
 assert.equal(d.tick(.01,arrival,true).enter,true);assert.equal(d.blocks(occupant),false);
 d.cancel();d.tick(.05,occupant,true);assert.notEqual(d.state,'closed');assert.equal(d.tick(.05,arrival,true).enter,false);assert.equal(d.state,'closed');
});
test('abandoning proximity cancels pending entry even with reduced motion',()=>{const d=create();d.activate(arrival);d.tick(.05,arrival);assert.equal(d.tick(.05,{x:0,z:0},true).enter,false);assert.equal(d.pending,false);assert.equal(d.state,'closed');assert.equal(d.tick(.05,arrival,true).enter,false);});
