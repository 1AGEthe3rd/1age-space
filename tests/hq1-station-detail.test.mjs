import test from 'node:test';import assert from 'node:assert/strict';
import {stationProfile,stationDetailPlan} from '../hq1/portland/station-detail.mjs';
import {airportYellowStops,redStops,platformConnection} from '../hq1/portland/rail-network.mjs';
import {kentonWalkable} from '../hq1/portland/kenton.mjs';
test('all existing stations have distinct named profiles and bounded illustrative geometry',()=>{
 const names=[...airportYellowStops,...redStops];assert.equal(names.length,22);assert.equal(new Set(names).size,22);
 for(const name of names){const plan=stationDetailPlan(name);assert.ok(plan.profile.source.startsWith('https://trimet.org/'));assert.match(plan.profile.status,/unverified/);assert.ok(plan.items.length>=20);
 for(const i of plan.items){assert.ok([i.x,i.y,i.z,i.w,i.h,i.d].every(Number.isFinite));assert.ok(i.w>0&&i.h>0&&i.d>0);assert.ok(Math.abs(i.z)+i.d/2<=15);if(i.y+i.h/2>.05&&i.y-i.h/2<2.2)assert.ok(i.x+i.w/2<=-6);}
 }
 assert.notEqual(stationProfile('N Prescott St').frame,stationProfile('N Killingsworth St').frame);assert.equal(stationProfile('not a station'),null);
});
test('existing Kenton walking connection is not occupied by new low fixtures',()=>{
 const p=stationDetailPlan('Kenton/N Denver Ave');for(const i of p.items){if(i.y+i.h/2>.05&&i.y-i.h/2<2.2)assert.equal(kentonWalkable(i.x,i.z),false);}
 for(let x=-5;x>=-36;x-=.5)assert.ok(kentonWalkable(x,1.8));assert.ok(kentonWalkable(-36,9.5));assert.ok(kentonWalkable(-36,12));assert.equal(kentonWalkable(-33,9.5),false);
 assert.equal(platformConnection('red','Portland International Airport')[0],'?airport=pdx');
});
