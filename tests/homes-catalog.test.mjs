import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateHomesCatalog,discoverHomes,homesCapabilities} from '../homes/catalog.mjs';
const catalog=JSON.parse(await readFile(new URL('../homes/data/catalog.json',import.meta.url),'utf8'));
test('source-checked residential records are separate from physical listings and World access',()=>{
 assert.equal(validateHomesCatalog(catalog).properties.length,3);
 assert.equal(discoverHomes(catalog,{cityId:'us-or-portland'}).length,1);
 assert.equal(discoverHomes(catalog,{cityId:'us-dc-washington'}).length,2);
 assert.equal(discoverHomes(catalog,{query:'clara'})[0].id,'place-us-washington-clara-mlk');
 assert.ok(discoverHomes(catalog).every(p=>p.worldDestination===null&&p.status.startsWith('Availability unknown')));
});
test('rejects private identity, income, delivery address and unit data even when nested',()=>{
 for(const mutate of [p=>{p.tenant='fixture'},p=>{p.address.unit='fixture'},p=>{p.verification.income=100},p=>{p.deliveryAddress='fixture'}]){
  const c=structuredClone(catalog);mutate(c.properties[0]);assert.throws(()=>validateHomesCatalog(c));
 }
});
test('rejects unavailable provenance, unsafe links and invented occupancy or scene rights',()=>{
 for(const mutate of [c=>{c.sources[0].url='https://example.invalid/'},c=>{c.properties[0].verification.sourceIds=['unknown']},c=>{c.properties[0].physical.status='available'},c=>{c.properties[0].worldDestination='/hq1/'},c=>{c.properties[0].virtual.status='authorized'},c=>{c.properties[0].coordinates=[0,0]},c=>{c.properties.push(c.properties[0])}]){
  const c=structuredClone(catalog);mutate(c);assert.throws(()=>validateHomesCatalog(c));
 }
});
test('all transactional and identity-sensitive capabilities are disabled',()=>{
 assert.deepEqual(Object.entries(homesCapabilities).filter(([,enabled])=>enabled).map(([key])=>key),['residentialDiscovery']);
 assert.equal(discoverHomes(catalog,{cityId:'unknown'}).length,0);
});
