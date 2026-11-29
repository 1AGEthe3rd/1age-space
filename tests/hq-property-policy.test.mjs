import assert from 'node:assert/strict';
import test from 'node:test';
import {hqPropertyPolicy,hqReservedProperties} from '../hq1/hq-property-policy.mjs';

test('all 1AGE headquarters are reserved for authorized in-house ventures',()=>{
 assert.deepEqual(hqPropertyPolicy.headquarters,['HQ1','HQ2','HQ3','future-HQ']);
 assert.equal(hqPropertyPolicy.control,'reserved-for-1age');
 assert.equal(hqPropertyPolicy.outsideBusinessLeasing,false);
 assert.equal(hqPropertyPolicy.outsideBusinessPurchase,false);
 assert.equal(hqPropertyPolicy.outsideBusinessClaims,false);
 assert.equal(hqPropertyPolicy.outsideBusinessTakeover,false);
 assert.equal(hqPropertyPolicy.neighborhoodBusinessesRemainIndependent,true);
});
test('NorthLeftChef target is an HQ1 reserved asset, not a public lease listing',()=>{
 const target=hqReservedProperties.find(x=>x.id==='hq1-northleftchef-5601');
 assert.ok(target);
 assert.equal(target.headquarters,'HQ1');
 assert.equal(target.venture,'NorthLeftChef');
 assert.equal(target.outsideCommercialListing,false);
 assert.equal(target.realWorldStatus,'acquisition-pending');
 assert.equal(target.virtualStatus,'planned-destination');
});
