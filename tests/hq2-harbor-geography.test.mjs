import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {harborIds,harborReference,harborConnections,harborLinks} from '../hq2/harbor-geography.mjs';
const rows=JSON.parse(readFileSync(new URL('../space/data/dmv.json',import.meta.url))).destinations;
test('regional anchors share original geographic frame and represent separate districts',()=>{
 assert.equal(new Set(harborIds).size,10);
 for(const id of harborIds){const r=harborReference(id);assert.ok(r.point.every(Number.isFinite));assert.ok(rows.some(x=>x.id===id));}
 const p=id=>harborReference(id).point;
 assert.ok(p('old-town-alexandria')[0]<p('harbor-capital-wheel')[0]);
 assert.ok(p('mgm-national-harbor')[1]<p('national-harbor')[1]);
 assert.ok(p('harbor-gaylord')[1]>p('harbor-capital-wheel')[1]);
 assert.ok(p('jones-point-park')[0]<p('woodrow-wilson-bridge')[0]);
});
test('connections are explicitly planned and hotel references do not activate unsurveyed arrivals',()=>{
 for(const c of harborConnections){assert.ok(harborIds.includes(c.from)&&harborIds.includes(c.to));assert.equal(c.status,'planned');assert.ok(c.source.startsWith('https://'));}
 assert.ok(harborLinks('harbor-marina').some(c=>c.mode==='water taxi'));
 for(const id of ['harbor-westin','harbor-ac-hotel','harbor-hyatt-place','harbor-hampton','harbor-residence-inn']){
 const r=rows.find(x=>x.id===id);assert.ok(r.address&&r.source);assert.equal(r.arrival,undefined);}
});
