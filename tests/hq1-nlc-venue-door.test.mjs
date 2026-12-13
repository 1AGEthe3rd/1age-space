import test from 'node:test';import assert from 'node:assert/strict';
import {createVenueDoor} from '../world/gameplay/venue-door.mjs';
import {nlcDoors,nlcSite} from '../hq1/northleftchef-site.mjs';
import {neighborhood,venueUrl,arrivalFor} from '../hq1/venues.mjs';
test('each NLC door has independent physical animation and preserves the exact return contract',()=>{
 const doors=nlcDoors.map(d=>createVenueDoor({x:d.x,z:nlcSite.position.z-nlcSite.frontage,width:1.42,orientation:Math.PI,reach:2.65}));
 const player={x:nlcDoors[0].x,z:nlcDoors[0].z-1,radius:.34};
 assert.equal(doors[0].activate(player.x,player.z),'opening');assert.equal(doors[1].activate(player.x,player.z),'unavailable');
 assert.equal(doors[0].activate(player.x,player.z),'opening');
 for(let i=0;i<20;i++)doors.forEach(d=>d.tick(.05,player));assert.equal(doors[0].state,'open');assert.equal(doors[1].state,'closed');
 assert.equal(doors[0].activate(player.x,player.z),'enter');
 for(let i=0;i<20;i++)doors[0].tick(.05,{x:100,z:100});assert.equal(doors[0].state,'closed');
 const venue=neighborhood.venues.find(v=>v.id==='hq1-northleftchef');
 for(const d of nlcDoors){const u=new URL(venueUrl(venue,d.id));assert.equal(u.origin,'https://northleftchef.com');assert.equal(u.searchParams.get('door'),d.id);assert.deepEqual(arrivalFor('?return='+venue.id+'&door='+d.id),d.arrival);}
});
test('reduced motion opens safely and never bypasses the proximity gate',()=>{
 const d=createVenueDoor({x:0,z:0,width:1.42});assert.equal(d.activate(4,4),'unavailable');assert.equal(d.activate(0,1.5),'opening');d.tick(.01,{x:0,z:1.5},true);assert.equal(d.state,'open');assert.equal(d.activate(0,1.5),'enter');
});
