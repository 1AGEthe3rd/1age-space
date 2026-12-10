import test from 'node:test';
import assert from 'node:assert/strict';
import {createVenueTransition,localVenueDestination} from '../world/gameplay/venue-transition.mjs';
import {arrivalFor,venueUrl,neighborhood,javanVenue,openhausRadioVenue,returnToVenue} from '../hq1/venues.mjs';
test('covered navigation happens once; outgoing page stays covered until departure or timeout',()=>{
 let now=0,opacity=0,resets=0;const calls=[];
 const t=createVenueTransition({clock:()=>now,navigate:url=>{assert.equal(opacity,1);calls.push(url)},cover:a=>opacity=a,reset:()=>resets++,timeout:1000});
 assert.ok(t.begin('?inside=venue'));assert.equal(t.begin('?duplicate'),false);
 for(let i=0;i<10;i++)t.tick(.05);
 assert.deepEqual(calls,['?inside=venue']);assert.equal(opacity,1);assert.equal(t.active,true);
 now=1001;t.tick(.05);assert.equal(t.active,false);assert.equal(opacity,0);assert.ok(resets>=2);
});
test('arrival reveal and cancellation release cover; reduced motion and ordinary navigation immediate',()=>{
 let opacity=0,count=0,reduced=false;
 const t=createVenueTransition({navigate:()=>count++,cover:a=>opacity=a,reducedMotion:()=>reduced});
 assert.ok(t.reveal());assert.equal(opacity,1);for(let i=0;i<10;i++)t.tick(.05);assert.equal(opacity,0);assert.equal(t.active,false);
 t.begin('?inside=test');t.cancel();t.tick(.05);assert.equal(count,0);
 reduced=true;t.begin('?return=test');assert.equal(count,1);assert.equal(t.active,false);
 const normal=createVenueTransition({navigate:()=>count++,cover:()=>{},enabled:()=>false});normal.begin('?inside=test');assert.equal(count,2);
});
test('local preferences and exact return destinations preserved; no changes to external venue URLs',()=>{
 const base='https://1age.space/hq1/?cinema=1&traffic=preview',prefs={cinematic:true,traffic:'preview',animals:true};
 for(const venue of [neighborhood.venues[1],javanVenue,openhausRadioVenue]){
  const local=localVenueDestination(returnToVenue(venue),base,prefs),p=new URL(local,base);
  assert.equal(p.searchParams.get('cinema'),'1');assert.equal(p.searchParams.get('traffic'),'preview');assert.deepEqual(arrivalFor(p.search),venue.arrival);
 }
 const nnb=venueUrl(neighborhood.venues[0]);assert.equal(localVenueDestination(nnb,base,prefs),nnb);assert.equal(new URL(nnb).searchParams.get('venue'),'hq1-nnb-gym');
 const nlc=neighborhood.venues[2];for(const door of nlc.entrances){const url=venueUrl(nlc,door.id);assert.equal(localVenueDestination(url,base,prefs),url);assert.deepEqual(arrivalFor('?return='+nlc.id+'&door='+door.id),door.arrival);}
});
