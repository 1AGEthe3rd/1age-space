import test from 'node:test';
import assert from 'node:assert/strict';
import {roulettePose,spinDuration,blackjackCardTargets,blackjackFlight} from '../world/gameplay/casino-motion.mjs';
import {wheelOrder,createBlackjack} from '../world/gameplay/resort-games.mjs';
test('all roulette outcomes land on their exact pocket, including zero and reduced motion',()=>{
 for(let i=0;i<wheelOrder.length;i++){
  const start=roulettePose(i,0),end=roulettePose(i,spinDuration),instant=roulettePose(i,0,true);
  assert.equal(start.done,false);assert.equal(end.done,true);assert.deepEqual(end,instant);
  assert.ok(Math.abs(end.angle-i*2*Math.PI/wheelOrder.length)<1e-10);assert.ok(end.radius<start.radius);
  const mid=roulettePose(i,spinDuration/2);assert.ok(mid.angle+mid.rotor<start.angle+start.rotor);assert.ok(mid.rotor>start.rotor);
 }
 assert.throws(()=>roulettePose(-1,0));assert.throws(()=>roulettePose(37,0));
});
test('blackjack visual snapshot preserves hidden dealer cards and unique targets',()=>{
 const g=createBlackjack(()=>.5);g.deal();const s=g.snapshot(),cards=blackjackCardTargets(s);
 assert.equal(cards.length,4);assert.equal(new Set(cards.map(v=>v.id)).size,4);
 assert.deepEqual(cards.find(v=>v.id==='dealer1').face,s.dealer[1]);
 if(s.phase==='playing'){assert.equal(cards.find(v=>v.id==='dealer1').face,null);g.stand();assert.ok(blackjackCardTargets(g.snapshot()).find(v=>v.id==='dealer1').face);}
 for(const v of cards){const p=blackjackFlight(v,1);assert.equal(p.done,true);assert.ok(Math.abs(p.x-v.x)<1e-10);assert.ok(Math.abs(p.z-v.z)<1e-10);}
 assert.equal(blackjackFlight(cards[0],0,.2).visible,false);assert.equal(blackjackFlight(cards[0],0,.2,true).done,true);
});
