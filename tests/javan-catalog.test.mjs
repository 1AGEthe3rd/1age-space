import test from 'node:test';
import assert from 'node:assert/strict';
import {javanDealer,javanReferences,filterJavanReferences} from '../world/javan-catalog.mjs';
test('reference listings are distinct, dated, official links and not transactional',()=>{
  assert.equal(javanReferences.length,4);
  assert.equal(new Set(javanReferences.map(r=>r.stockId)).size,4);
  for(const row of javanReferences){
    assert.equal(new URL(row.source).origin,new URL(javanDealer.website).origin);
    assert.equal(row.availability,'unverified-current');
    assert.equal(row.transactionsEnabled,false);
    assert.equal(row.reviewedDate,'2026-11-28');
  }
});
test('filters preserve category and drivetrain differences',()=>{
  assert.equal(filterJavanReferences('Vans').length,2);
  assert.equal(filterJavanReferences('Trucks','manual')[0].stockId,'162');
  assert.equal(filterJavanReferences('Wagons','4wd')[0].stockId,'323');
  assert.equal(filterJavanReferences('Vans','delica')[0].drive,'2WD');
  assert.equal(filterJavanReferences('All','unknown').length,0);
});
