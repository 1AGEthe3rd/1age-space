import test from 'node:test';
import assert from 'node:assert/strict';
import {createDoubleVenueDoor} from '../world/gameplay/double-venue-door.mjs';
import {neighborhood,arrivalFor} from '../hq1/venues.mjs';
import {besutoFromHQ1,besutoTravelState} from '../hq1/besuto-travel.mjs';
const gym=neighborhood.venues.find(v=>v.id==='hq1-nnb-gym'),arrival=arrivalFor('?return=hq1-nnb-gym');
const create=()=>createDoubleVenueDoor({x:gym.position.x,z:gym.position.z,orientation:gym.orientation,front:gym.appearance.depth/2-.73});
test('paired leaves open inward and only grant one navigation after both finish',()=>{
 const d=create();assert.ok(d.near(arrival));assert.equal(d.activate({x:100,z:100}),false);assert.ok(d.activate(arrival));
 let count=0;for(let i=0;i<30;i++){const r=d.tick(.05,arrival);if(r.enter)count++;assert.ok(r.left>=0&&r.right<=0);}
 assert.equal(count,1);assert.equal(d.state,'open');assert.equal(d.pending,false);
});
test('abandoned or obstructed doorway cannot navigate; reduced motion respects collision',()=>{
 const d=create();d.activate(arrival);d.tick(.05,arrival);const away={x:0,z:0};assert.equal(d.tick(.05,away).enter,false);assert.equal(d.pending,false);
 for(let i=0;i<30;i++)assert.equal(d.tick(.05,arrival).enter,false);
 const blocked={x:gym.position.x+4.27,z:gym.position.z};assert.ok(d.activate(blocked));assert.equal(d.tick(.05,blocked,true).enter,false);
 d.cancel();const fresh=create();fresh.activate(arrival);assert.equal(fresh.tick(.01,arrival,true).enter,true);
});
test('actual Besuto destination keeps outfit, look sensitivity and venue identity',()=>{
 const base={hostname:'1age.space',origin:'https://1age.space',search:'?headwear=rainwear&lookSensitivity=1.2'};
 const u=new URL(besutoFromHQ1(base,besutoTravelState(base.search)));assert.equal(u.origin,'https://nonamebesuto.com');assert.equal(u.pathname,'/suite-2021-space.html');assert.equal(u.searchParams.get('headwear'),'rainwear');assert.equal(u.searchParams.get('lookSensitivity'),'1.2');assert.equal(u.searchParams.get('venue'),'hq1-nnb-gym');
});
