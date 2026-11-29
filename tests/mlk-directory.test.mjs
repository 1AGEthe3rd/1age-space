import assert from 'node:assert/strict';
import test from 'node:test';
import {mlkBusinesses,mlkLeaseOpportunities,mlkDirectoryStats} from '../hq1/portland/mlk-directory.mjs';
import {mlkGisVerificationSummary} from '../hq1/portland/mlk-gis-verification.mjs';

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

test('live GIS snapshot is applied to verified businesses and advertised spaces',()=>{
 assert.equal(mlkGisVerificationSummary.addressPointsMatched,30);
 assert.equal(mlkGisVerificationSummary.businessAddressesMatched,21);
 assert.equal(mlkGisVerificationSummary.advertisedSpacesMatched,9);
 assert.equal(mlkGisVerificationSummary.buildingFootprintsCorrelated,27);
 assert.equal(mlkGisVerificationSummary.mlkFrontageCandidates,23);
 assert.equal(mlkBusinesses.find(x=>x.id==='yaad-style').frontageConfidence,'gis-verified-mlk-address-point');
 assert.equal(mlkBusinesses.find(x=>x.id==='yaad-style').frontageSide,'east');
 assert.equal(mlkBusinesses.find(x=>x.id==='zaap').frontageSide,'west');
 assert.equal(mlkBusinesses.find(x=>x.id==='openhaus').unitResolution,'parent-address-only-suite-unverified');
 assert.equal(mlkBusinesses.find(x=>x.id==='openhaus').buildingId,'1N1E23BB-22600-B1');
 assert.equal(mlkBusinesses.find(x=>x.id==='openhaus').footprintCandidate,true);
 assert.equal(mlkBusinesses.find(x=>x.id==='missipi-chefs').footprintStatus,'building-footprint-not-near-mlk');
 assert.equal(mlkBusinesses.find(x=>x.id==='missipi-chefs').footprintCandidate,false);
 assert.equal(mlkBusinesses.find(x=>x.id==='missipi-chefs').buildingId,'1N1E22AD-10000-B1');
 assert.equal(mlkBusinesses.find(x=>x.id==='missipi-chefs').footprintStatus,'building-footprint-not-near-mlk');
 assert.equal(mlkBusinesses.find(x=>x.id==='sdba').frontageSide,'unknown');
 assert.equal(mlkLeaseOpportunities.find(x=>x.id==='lease-2805').frontageSide,'unknown');
});
