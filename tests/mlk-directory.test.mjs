import assert from 'node:assert/strict';
import test from 'node:test';
import {mlkBusinesses,mlkLeaseOpportunities,mlkDirectoryStats} from '../hq1/portland/mlk-directory.mjs';

test('first-pass MLK business inventory has unique IDs and address-level records',()=>{
 assert.ok(mlkBusinesses.length>=20);
 assert.equal(new Set(mlkBusinesses.map(x=>x.id)).size,mlkBusinesses.length);
 assert.ok(mlkBusinesses.every(x=>x.address.includes('Portland, OR')&&x.recordStatus==='public-listing-candidate'));
 assert.ok(!mlkBusinesses.some(x=>x.address.startsWith('5601 ')),'HQ1 reserved property must not appear as an outside public business listing');
 assert.ok(mlkBusinesses.some(x=>x.name==='Popeyes Louisiana Kitchen'));
 assert.ok(mlkBusinesses.some(x=>x.name==='MLK Auto Sales LLC'));
});
test('advertised commercial spaces remain clearly unconfirmed',()=>{
 assert.ok(mlkLeaseOpportunities.length>=10);
 assert.ok(!mlkLeaseOpportunities.some(x=>x.address.startsWith('5601 ')),'HQ1 reserved property must not appear as an outside lease opportunity');
 assert.equal(new Set(mlkLeaseOpportunities.map(x=>x.id)).size,mlkLeaseOpportunities.length);
 assert.ok(mlkLeaseOpportunities.every(x=>x.recordStatus==='advertised-availability-unconfirmed'));
 assert.ok(mlkLeaseOpportunities.every(x=>x.source.startsWith('https://')));
 assert.equal(mlkDirectoryStats.businessCandidates,mlkBusinesses.length);
 assert.equal(mlkDirectoryStats.leaseCandidates,mlkLeaseOpportunities.length);
});
