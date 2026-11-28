import test from 'node:test';
import assert from 'node:assert/strict';
import {openhaus,membershipReferences,membershipPrice} from '../world/openhaus-membership.mjs';
test('dated official membership references are nontransactional',()=>{
 assert.equal(membershipReferences.length,5);assert.equal(new Set(membershipReferences.map(p=>p.id)).size,5);
 for(const row of membershipReferences){assert.equal(new URL(row.source).origin,new URL(openhaus.website).origin);assert.equal(row.reviewedDate,'2026-11-28');assert.equal(row.availability,'confirm-with-operator');}
 assert.equal(openhaus.radioPermission,false);assert.equal(openhaus.arPermission,false);assert.equal(openhaus.transactionsEnabled,false);
});
test('sliding scale and access details stay distinct',()=>{
 const sliding=membershipReferences.find(p=>p.id==='hot-desk-sliding');
 assert.equal(membershipPrice(sliding),'$45–$234/month');
 assert.equal(sliding.access24h,true);
 assert.equal(membershipReferences.find(p=>p.id==='correspondence').access24h,false);
 assert.equal(membershipPrice(membershipReferences.find(p=>p.id==='drop-in')),'$15–$25/day');
});
