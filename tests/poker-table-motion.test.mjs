import test from 'node:test';
import assert from 'node:assert/strict';
import {holdemSeatLayout,cardTargets,cardFlight,visualCards} from '../world/gameplay/poker-table-motion.mjs';
import {createHoldemTable} from '../world/gameplay/holdem-table.mjs';
test('four seat positions and thirteen tabletop card targets',()=>{
 assert.equal(holdemSeatLayout.length,4);assert.equal(cardTargets.length,13);
 assert.equal(new Set(cardTargets.map(v=>v.x+','+v.z)).size,13);
 for(const v of cardTargets){assert.ok(Math.abs(v.x)<1.5);assert.ok(Math.abs(v.z)<.9);}
});
test('flight delays, arc, exact landing and reduced motion',()=>{
 const target=cardTargets[0];assert.equal(cardFlight(target,0,.1).visible,false);
 assert.ok(cardFlight(target,.31,.1).y>1.2);
 for(const r of [cardFlight(target,1,.2),cardFlight(target,0,.2,true)]){assert.equal(r.done,true);assert.ok(Math.abs(r.x-target.x)<1e-9);assert.ok(Math.abs(r.z-target.z)<1e-9);assert.ok(Math.abs(r.y-.983)<1e-9);}
});
test('physical view never exposes private cards before showdown',()=>{
 const g=createHoldemTable(()=>.5);assert.equal(visualCards(g.snapshot()).filter(v=>v.present).length,0);
 g.deal();let cards=visualCards(g.snapshot());assert.equal(cards.length,13);assert.equal(cards.filter(v=>v.present).length,8);assert.ok(cards.every(v=>v.face===null));
 g.advance();cards=visualCards(g.snapshot());assert.equal(cards.filter(v=>v.present).length,11);assert.equal(cards.filter(v=>v.face).length,3);
 g.advance();g.advance();g.advance();cards=visualCards(g.snapshot());assert.equal(cards.filter(v=>v.face).length,13);
 g.deal();g.fold();assert.equal(visualCards(g.snapshot()).filter(v=>v.face).length,0);
});
