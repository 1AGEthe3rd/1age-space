import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {featuredInventory,inventorySearch,javan,dealerURL} from '../world/discovery/javan.mjs';
import {portlandResults,portlandPlaces} from '../world/discovery/portland-places.mjs';
import {matchesQuery,worldAccess} from '../world/discovery/search.mjs';
import {withJavanProperty} from '../world/discovery/javan-property.mjs';
import {approachAt} from '../hq1/venues.mjs';
import {stops} from '../hq1/portland/showrooms.mjs';
test('public inventory is dated, source-linked, not live availability or authorization',()=>{
 assert.equal(featuredInventory.length,4);assert.equal(inventorySearch('hiace')[0].id,'328');assert.equal(inventorySearch('','Trucks')[0].id,'286');
 assert.ok(featuredInventory.every(v=>v.checkedAt===javan.checkedAt&&v.availability==='confirm-with-dealer'&&v.photoRights==='not-granted'&&dealerURL(v.url)));
 assert.equal(dealerURL('https://www.javan-imports.com.evil.test/'),null);assert.equal(dealerURL('javascript:alert(1)'),null);
});
test('shared Places filters distinguish actual virtual routes from catalog and planned',()=>{
 const p=portlandResults([],{q:'imports javan',access:'interior'});assert.equal(p.length,1);assert.equal(p[0].href,'./javan/');
 assert.ok(portlandPlaces.filter(p=>p.access==='planned').every(p=>!p.href));
 for(const p of portlandPlaces.filter(p=>p.href?.startsWith('?stop=')))assert.ok(Object.hasOwn(stops,p.href.slice(6))||p.href==='?stop=jarrett');
 assert.equal(approachAt(-10.5,84)?.venue.id,'hq1-javan-showroom');
 assert.ok(matchesQuery('MLK portland','Portland','NE MLK'));assert.equal(worldAccess({arrival:[0,0]}),'exterior');assert.equal(worldAccess({railStop:'Anacostia'}),'transit');assert.equal(worldAccess({address:'test'}),'catalog');
});
test('merchant property overlay does not grant space or lease rights',async()=>{
 const base=JSON.parse(await readFile(new URL('../space/data/catalog.json',import.meta.url),'utf8'));
 const overlay=withJavanProperty(base);assert.equal(overlay.properties.length,base.properties.length+1);
 const p=overlay.properties.find(x=>x.id===javan.placeId);assert.equal(p.physical.status,'unknown');assert.equal(p.virtual.status,'not_offered');assert.equal(p.worldDestination,null);
 assert.equal(withJavanProperty(overlay),overlay);assert.ok(!base.properties.some(x=>x.id===javan.placeId));assert.equal(portlandResults(overlay.properties,{q:'Javan',access:'interior'}).length,1);
});
