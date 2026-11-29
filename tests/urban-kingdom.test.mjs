import test from 'node:test';
import assert from 'node:assert/strict';
import {urbanKingdom,apparelServices,conceptChoice} from '../world/urban-kingdom.mjs';
import {urbanKingdomVenue,approachAt,interiorFor,arrivalFor,returnToVenue,neighborhood} from '../hq1/venues.mjs';
import {merchantPlaces} from '../world/merchant-places.mjs';
test('concept choices never place orders or claim a barter agreement',()=>{
 assert.equal(conceptChoice('1age-shirt','black').orderEnabled,false);
 assert.equal(conceptChoice('invalid','black'),null);
 assert.equal(conceptChoice('1age-shirt','__proto__'),null);
 assert.equal(urbanKingdom.barterAgreement,false);assert.equal(urbanKingdom.transactionsEnabled,false);
 for(const row of apparelServices)assert.ok(['www.myurbankingdom.com','promotionalproducts.myurbankingdom.com'].includes(new URL(row.url).hostname));
});
test('directory-only showroom does not fabricate a physical exterior',()=>{
 const row=merchantPlaces.find(p=>p.id===urbanKingdom.id);
 assert.equal(row.arrival,null);assert.equal(row.access,'directory-demo');
 assert.equal(interiorFor(row.interior),urbanKingdomVenue);
 assert.equal(approachAt(neighborhood.arrival.x,neighborhood.arrival.z,[urbanKingdomVenue]),null);
 assert.deepEqual(arrivalFor(returnToVenue(urbanKingdomVenue)),neighborhood.arrival);
});
