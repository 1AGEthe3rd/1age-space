import test from 'node:test';
import assert from 'node:assert/strict';
import {policy,makeDeck,handValue,createPractice} from '../hq2/harbor-practice/practice-model.mjs';
test('fictional chips are isolated and all financial capabilities are disabled',()=>{
 for(const name of ['purchases','redemption','transfer','prizes','realMoney'])assert.equal(policy[name],false);
 assert.equal(policy.minimumAge,21);assert.equal(policy.mode,'practice-only');
 assert.equal(makeDeck().length,52);
 assert.equal(handValue([{rank:1},{rank:1},{rank:9}]),21);
 assert.equal(handValue([{rank:1},{rank:13},{rank:5}]),16);
});
test('rounds settle once, hidden dealer card stays hidden during play',()=>{
 const game=createPractice({randomIndex:n=>n-1});assert.equal(game.snapshot().chips,100);
 assert.equal(game.hit(),false);assert.ok(game.deal());assert.equal(game.snapshot().chips,95);
 assert.equal(game.snapshot().dealer.length,1);assert.equal(game.deal(),false);
 assert.ok(game.stand());assert.equal(game.snapshot().phase,'finished');assert.equal(game.stand(),false);
 assert.ok([95,100,105].includes(game.snapshot().chips));
});
test('deterministic simulated rounds conserve practice chip accounting',()=>{
 let seed=701;const randomIndex=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
 for(let i=0;i<200;i++){
  const g=createPractice({randomIndex});assert.ok(g.deal());let s=g.snapshot();
  while(s.phase==='playing'&&handValue(s.player)<15){assert.ok(g.hit());s=g.snapshot();}
  if(s.phase==='playing')assert.ok(g.stand());
  s=g.snapshot();assert.equal(s.phase,'finished');
  assert.equal(s.chips,({Win:105,Loss:95,Push:100})[s.result]);assert.equal(g.hit(),false);
 }
});
