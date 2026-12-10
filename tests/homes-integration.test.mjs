import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {listCities,cityById,publicCityConnection,reviewGeographicCandidate} from '../world/geography/city-registry.mjs';
import {initialAirports} from '../world/gameplay/travel-catalog.mjs';
import {createHomePreview,homeThemes,deliveryStages,homeServices} from '../homes/my-home.mjs';
const c=JSON.parse(await readFile(new URL('../homes/data/catalog.json',import.meta.url),'utf8'));
test('Homes and airports share stable city identifiers and city-only entry links',()=>{
 assert.equal(listCities().length,2);
 for(const a of initialAirports)assert.equal(cityById(a.cityId).airport,a.code);
 for(const p of c.properties){
  const link=publicCityConnection(p);assert.equal(link.propertyId,p.id);assert.equal(link.entryKind,'city');
  assert.equal(link.propertyArrival,null);assert.equal(link.coordinates,null);assert.equal(link.buildingId,null);
  assert.match(link.entry,/^https:\/\/1age\.space\/hq[12]\/$/);
 }
 assert.equal(publicCityConnection({...c.properties[0],cityId:'unknown'}),null);
 assert.equal(publicCityConnection({...c.properties[0],cityId:'us-dc-washington'}),null);
});
test('geographic import candidates stay unapproved and non-routable',()=>{
 const sample={propertyId:'place-test-fixture',cityId:'us-or-portland',coordinates:[-122.6,45.5],sourceId:'fixture',sourceFeatureId:'fixture-1',featureKind:'public-building'};
 const result=reviewGeographicCandidate(sample);assert.equal(result.status,'requires-human-review');assert.equal(result.propertyArrival,null);
 assert.equal(reviewGeographicCandidate({...sample,coordinates:[181,45]}),null);
 assert.equal(reviewGeographicCandidate({...sample,featureKind:'private-household'}),null);
 assert.equal(reviewGeographicCandidate({...sample,sourceId:''}),null);
});
test('household demo is ephemeral and never represents real orders or rental rights',()=>{
 const a=createHomePreview(),b=createHomePreview();
 assert.equal(a.chooseTheme('coastal'),true);assert.equal(a.theme().id,'coastal');
 assert.equal(a.chooseTheme('unknown'),false);assert.equal(b.theme().id,'original');
 for(let i=0;i<12;i++)a.advanceDelivery();
 assert.equal(a.snapshot().deliveryStage,deliveryStages.length-1);assert.equal(a.snapshot().finished,true);
 assert.equal(a.snapshot().realHomeLinked,false);assert.equal(a.snapshot().mode,'simulation');
 assert.equal(b.snapshot().deliveryStage,0);
 a.reset();assert.equal(a.theme(),homeThemes[0]);assert.equal(a.snapshot().deliveryStage,0);
 assert.ok(homeServices.every(s=>s.status==='Not connected'||s.status==='Not enabled'));
});
