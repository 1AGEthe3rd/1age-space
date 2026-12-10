import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSnapshot,boardDisplay,localTrafficReading,tripCheckSource} from '../world/gameplay/oregon-traffic.mjs';
import {createTrafficCache,createTripCheckLoader} from '../server/tripcheck-traffic.mjs';
import {normalizeSignInventory} from '../hq1/portland/highway-sign-review.mjs';
const now=Date.parse('2026-12-10T20:00:00Z'),at=n=>new Date(n).toISOString();
const binding={status:'verified',kind:'dms',deviceId:'fixture-1',worldId:'review-sign'};
const message={deviceId:'fixture-1',status:'active',observedAt:at(now-1000),pages:[['TEST FIXTURE'],['SECOND PAGE']]};
const snapshot=(kind,rows)=>({version:1,source:tripCheckSource,kind,rows});
test('fresh exact device only; duplicate, future, stale, unverified and invalid source rejected',()=>{
 const rows=normalizeSnapshot(snapshot('dms',[message]),'dms',now);
 assert.equal(boardDisplay(rows,binding,now,1).lines[0],'SECOND PAGE');
 assert.equal(boardDisplay(rows,binding,now).observedAt,message.observedAt);
 assert.equal(boardDisplay(rows,{...binding,status:'candidate'},now).status,'unavailable');
 assert.equal(boardDisplay(rows,binding,now+180000).status,'unavailable');
 assert.equal(normalizeSnapshot(snapshot('dms',[message,message]),'dms',now).length,0);
 assert.equal(normalizeSnapshot(snapshot('dms',[{...message,observedAt:at(now+1)}]),'dms',now).length,0);
 assert.equal(normalizeSnapshot({...snapshot('dms',[message]),source:'unknown'},'dms',now).length,0);
});
test('detector unit conversion; measured volume and occupancy do not imply local density',()=>{
 const rows=normalizeSnapshot(snapshot('detector',[{deviceId:'d',status:'active',observedAt:at(now),speed:50,speedUnit:'mph',volume:30,intervalSeconds:120,occupancyPercent:15}]),'detector',now);
 const r=localTrafficReading(rows,{status:'verified',kind:'detector',deviceId:'d',worldId:'segment'},now);
 assert.equal(r.speedKph,80.4672);assert.deepEqual(r.volume,{vehicles:30,intervalSeconds:120});assert.equal(r.densityStatus,'not-estimated');
});
test('cache deduplicates concurrent reads and expires source data without resetting timestamps',async()=>{
 let t=now,n=0,fail=false;
 const cache=createTrafficCache({enabled:true,bindings:[binding],clock:()=>t,load:async()=>{n++;if(fail)throw Error('fixture failure');return snapshot('dms',[message,{...message,deviceId:'other'}]);}});
 const [a,b]=await Promise.all([cache.snapshot('dms'),cache.snapshot('dms')]);assert.equal(n,1);assert.equal(a.rows.length,1);assert.deepEqual(a,b);
 t+=59000;await cache.snapshot('dms');assert.equal(n,1);t+=1000;fail=true;assert.equal((await cache.snapshot('dms')).status,'unavailable');assert.equal(n,2);
 assert.equal((await createTrafficCache({bindings:[binding]}).snapshot('dms')).rows.length,0);
});
test('credential loader refuses off-origin, query credentials and redirects',async()=>{
 assert.throws(()=>createTripCheckLoader({key:'fixture',resources:{dms:'https://example.invalid/tripcheck/a'},decode(){}}));
 assert.throws(()=>createTripCheckLoader({key:'fixture',resources:{dms:'https://api.odot.state.or.us/tripcheck/a?key=fixture'},decode(){}}));
 const load=createTripCheckLoader({key:'fixture',resources:{dms:'https://api.odot.state.or.us/tripcheck/fixture'},decode:(kind,body)=>({kind,body}),fetchImpl:async(url,opts)=>{assert.equal(opts.headers['Ocp-Apim-Subscription-Key'],'fixture');assert.equal(opts.redirect,'error');assert.ok(!url.includes('?'));return new Response('fixture payload');}});
 assert.deepEqual(await load('dms'),{kind:'dms',body:'fixture payload'});
});
test('out-of-extent sign points retained in diagnostics instead of relocated',()=>{
 const make=(id,x,y)=>({type:'Feature',properties:{OBJECTID:id,EXIT_NMBR:'24',EXIT_DESC:'fixture'},geometry:{type:'Point',coordinates:[x,y]}});
 const unresolved=[];const rows=normalizeSignInventory('exits',{metadata:{complete:true},features:[make(1,-122.68,45.56),make(2,-123,45.56)]},{unresolved});
 assert.equal(rows.length,1);assert.equal(unresolved[0].id,2);assert.equal(unresolved[0].reason,'outside-review-extent');
});
