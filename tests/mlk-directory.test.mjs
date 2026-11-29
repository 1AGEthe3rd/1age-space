import assert from 'node:assert/strict';
import test from 'node:test';
import {mlkBusinesses,mlkLeaseOpportunities,mlkDirectoryStats} from '../hq1/portland/mlk-directory.mjs';
import {mlkGisVerificationSummary,mlkGisVerification,mlkGisUnresolved} from '../hq1/portland/mlk-gis-verification.mjs';
import {mlkFieldNotes} from '../hq1/portland/mlk-field-notes.mjs';
import {mlkGisCorners,mlkGisCornerSummary} from '../hq1/portland/mlk-gis-corners.mjs';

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

test('GIS snapshot covers address-bearing field notes and intersection-side addresses',()=>{
 assert.equal(mlkGisVerificationSummary.fieldNoteAddressesMatched,43);
 assert.equal(mlkGisVerificationSummary.fieldNoteAddressesTotal,45);
 assert.equal(mlkGisVerificationSummary.fieldNoteSideStreetOnlyMatches,1);
 const intersection=mlkGisVerification['field-078'];
 assert.equal(intersection.frontageSide,'east');
 assert.equal(intersection.frontageConfidence,'gis-verified-side-of-mlk-only');
 assert.match(intersection.frontageRelation,/MLK frontage not proven/);
 const unresolved=mlkFieldNotes.find(x=>x.id==='field-045');
 assert.equal(mlkGisUnresolved['field-045'].frontageSide,'unknown');
});

test('directory records carry verified intersection corner candidates without changing side-of-MLK data',()=>{
 assert.equal(mlkBusinesses.find(x=>x.id==='yaad-style').addressQuadrant,undefined);
 assert.equal(mlkGisCorners['yaad-style'],undefined);
 assert.equal(mlkBusinesses.find(x=>x.id==='yaad-style').frontageSide,'east');
 assert.equal(mlkGisCorners['field-078'].addressQuadrant,'SE');
 assert.equal(mlkGisCorners['field-078'].buildingQuadrant,'SE');
 assert.equal(mlkGisCornerSummary.radiusMeters,50);
});
