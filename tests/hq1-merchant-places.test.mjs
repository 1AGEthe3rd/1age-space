import test from 'node:test';
import assert from 'node:assert/strict';
import {merchantPlaces,searchMerchantPlaces} from '../world/merchant-places.mjs';
import {approachAt,arrivalFor,interiorFor,returnToVenue} from '../hq1/venues.mjs';
test('merchant directory keeps planned places unlinked and commerce disabled',()=>{
  assert.equal(new Set(merchantPlaces.map(p=>p.id)).size,4);
  assert.equal(searchMerchantPlaces('custom apparel')[0].id,'hq1-urban-kingdom');
  assert.equal(searchMerchantPlaces('6607')[0].id,'hq1-soul-district-business-association');
  assert.equal(searchMerchantPlaces('','Washington').length,0);
  for(const p of merchantPlaces){assert.equal(p.transactionsEnabled,false);assert.equal(p.merchantAuthorization,'not_obtained');if(p.access==='planned'){assert.equal(p.arrival,null);assert.equal(p.interior,null);}}
});
test('Javan entrance and return keep existing exterior scene',()=>{
  const v=interiorFor('?inside=hq1-javan-imports');assert.ok(v);
  assert.equal(approachAt(v.entrance.x,v.entrance.z).venue.id,v.id);
  assert.deepEqual(arrivalFor(returnToVenue(v)),v.arrival);
});
