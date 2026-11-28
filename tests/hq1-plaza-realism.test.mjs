import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {plazaSurvey,plazaReviewViews} from '../hq1/portland/plaza-survey.mjs';
import {buildPlazaDetails} from '../hq1/portland/plaza-details.mjs';
test('real address is not treated as an AR anchor',()=>{
  const control=JSON.parse(readFileSync(new URL('../hq1/portland/references/mlk-control.json',import.meta.url)));
  const row=control.addresses.find(r=>r.addressId===plazaSurvey.reference.addressId);
  assert.equal(row.latitude,plazaSurvey.reference.latitude);
  assert.equal(row.longitude,plazaSurvey.reference.longitude);
  assert.equal(plazaSurvey.ar.enabled,false);
  assert.equal(plazaSurvey.ar.surveyAnchor,null);
  assert.equal(plazaSurvey.ar.memorialExcluded,true);
  assert.ok(Object.values(plazaSurvey.measurements).every(v=>v===null));
  assert.ok(plazaSurvey.foodCartLocations.every(v=>v===null));
});
test('detail pass uses bounded geometry and review cameras are finite',()=>{
  const calls=[];
  buildPlazaDetails({box:(...a)=>calls.push(a)}, {x:22.5,face:3.25,width:19.5});
  assert.ok(calls.length>100&&calls.length<300);
  for(const [x,y,z,w,h,d] of calls){
    assert.ok([x,y,z,w,h,d].every(Number.isFinite));
    assert.ok(w>0&&h>0&&d>0);
    assert.ok(x-w/2>=12.65&&x+w/2<=32.35);
    assert.ok(z-d/2>=2.6&&z+d/2<=7.6);
  }
  for(const v of Object.values(plazaReviewViews))assert.ok([...v.position,...v.target].every(Number.isFinite));
});
