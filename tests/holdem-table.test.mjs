import test from 'node:test';
import assert from 'node:assert/strict';
import {createHoldemTable} from '../world/gameplay/holdem-table.mjs';
import {bestPokerHand,comparePoker} from '../world/gameplay/poker-demo.mjs';
test('four seats, hidden opponents, standard board, correct winners and no duplicate cards',()=>{
 for(const rng of [()=>0,()=>.5,()=>.999]){
 const g=createHoldemTable(rng);assert.equal(g.advance(),false);assert.ok(g.deal());assert.equal(g.deal(),false);
 let s=g.snapshot();assert.equal(s.seats.length,4);assert.equal(s.dealer,0);assert.equal(s.seats[0].cards.length,2);assert.ok(s.seats.slice(1).every(v=>v.cards.length===2&&v.cards.every(c=>c===null)));
 for(const [phase,n] of [['flop',3],['turn',4],['river',5],['showdown',5]]){
 assert.ok(g.advance());s=g.snapshot();assert.equal(s.phase,phase);assert.equal(s.board.length,n);
 if(phase!=='showdown')assert.ok(s.seats.slice(1).every(v=>v.cards.every(c=>c===null)));
 }
 const cards=[...s.board,...s.seats.flatMap(v=>v.cards)];assert.equal(new Set(cards.map(c=>c.rank+c.suit)).size,13);
 const ranks=s.seats.map(v=>bestPokerHand('holdem',v.cards,s.board));
 const expected=ranks.map((v,i)=>i).filter(i=>ranks.every(v=>comparePoker(ranks[i],v)>=0));
 assert.deepEqual(s.winners,expected);assert.ok(s.result);assert.equal(g.advance(),false);
 assert.ok(g.deal());assert.equal(g.snapshot().dealer,1);
 }
});
test('fold terminates practice without leaking cards; restart rotates dealer and resets state',()=>{
 const g=createHoldemTable(()=>.5);assert.equal(g.fold(),false);g.deal();g.advance();assert.ok(g.fold());let s=g.snapshot();assert.equal(s.phase,'folded');assert.deepEqual(s.winners,[]);assert.ok(s.seats.slice(1).every(v=>v.cards.every(c=>c===null)));assert.equal(g.advance(),false);assert.ok(g.deal());s=g.snapshot();assert.equal(s.phase,'preflop');assert.deepEqual(s.board,[]);assert.equal(s.dealer,1);
 s.seats[0].cards[0].rank='INVALID';assert.notEqual(g.snapshot().seats[0].cards[0].rank,'INVALID');
});
