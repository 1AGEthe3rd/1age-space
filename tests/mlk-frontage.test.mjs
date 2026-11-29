import assert from 'node:assert/strict';
import test from 'node:test';
import {deriveMlkFrontage,formatMlkFrontage} from '../hq1/portland/mlk-frontage.mjs';
import {mlkGisVerification} from '../hq1/portland/mlk-gis-verification.mjs';
import {mlkBusinesses,mlkLeaseOpportunities} from '../hq1/portland/mlk-directory.mjs';

test('Portland MLK address parity identifies the boulevard side without claiming GIS certainty',()=>{
 assert.equal(deriveMlkFrontage('3532 NE Martin Luther King Jr Blvd, Portland, OR').frontageSide,'east');
 assert.equal(deriveMlkFrontage('3513 NE Martin Luther King Jr Blvd, Portland, OR').frontageSide,'west');
 assert.equal(deriveMlkFrontage('2766 NE Martin Luther King Jr Blvd, Portland, OR').frontageFacing,'west');
 assert.equal(deriveMlkFrontage('2766 NE Martin Luther King Jr Blvd, Portland, OR').frontageConfidence,'address-inferred-not-gis-verified');
});
test('address ranges with mixed parity and corner locations remain unresolved',()=>{
 assert.equal(deriveMlkFrontage('2805–2817 NE Martin Luther King Jr Blvd').frontageSide,'unknown');
 assert.equal(deriveMlkFrontage('2805–2817 NE Martin Luther King Jr Blvd').cornerPlacement,'requires-parcel-and-entrance-match');
 assert.equal(deriveMlkFrontage('420 NE Mason St, Portland, OR').frontageSide,'unknown');
});
test('MLK directory records carry explicit side metadata',()=>{
 assert.ok(mlkBusinesses.every(x=>['east','west','unknown'].includes(x.frontageSide)));
 assert.ok(mlkLeaseOpportunities.every(x=>['east','west','unknown'].includes(x.frontageSide)));
 assert.ok(mlkBusinesses.find(x=>x.id==='yaad-style').frontageSide==='east');
 assert.ok(mlkBusinesses.find(x=>x.id==='zaap').frontageSide==='west');
});

test('verified frontage display distinguishes GIS evidence from parity inference',()=>{
 const yaad=mlkBusinesses.find(x=>x.id==='yaad-style');
 assert.match(formatMlkFrontage(yaad),/verified from City address point and MLK centerline/);
 assert.match(formatMlkFrontage(mlkBusinesses.find(x=>x.id==='sdba')),/side unresolved/);
 assert.match(formatMlkFrontage(mlkBusinesses.find(x=>x.id==='openhaus')),/suite not verified/);
});

test('side-street intersection frontage text does not overclaim MLK frontage',()=>{
 const item=mlkGisVerification['field-078'];
 assert.match(formatMlkFrontage(item),/side-street address point; MLK frontage not proven/);
});
