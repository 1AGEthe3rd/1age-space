import test from 'node:test';import assert from 'node:assert/strict';
import {reelFrame,reelStopTimes} from '../world/gameplay/reel-motion.mjs';
import {reelSymbols,spinReels} from '../world/gameplay/resort-games.mjs';
test('three reels settle in order and match the free-play result exactly',()=>{
 for(const rng of [()=>0,()=>.5,()=>.99]){
 const r=spinReels(rng),initial=reelFrame(r.symbols,0);
 assert.ok(initial.every(v=>!v.done));
 assert.deepEqual(reelFrame(r.symbols,reelStopTimes[0]).map(v=>v.done),[true,false,false]);
 assert.deepEqual(reelFrame(r.symbols,reelStopTimes[1]).map(v=>v.done),[true,true,false]);
 const end=reelFrame(r.symbols,2);assert.deepEqual(end.map(v=>v.symbol),r.symbols);assert.ok(end.every(v=>v.done&&v.offset===0));
 assert.deepEqual(reelFrame(r.symbols,0,true),end);
 }
});
test('frame indices stay valid and invalid input is rejected',()=>{
 const target=reelSymbols.slice(0,3);
 for(let t=0;t<1.5;t+=.013)for(const f of reelFrame(target,t)){assert.ok(reelSymbols.includes(f.symbol));assert.ok(f.offset>=0&&f.offset<1);}
 assert.throws(()=>reelFrame(['a','b','c'],0));assert.throws(()=>reelFrame([],0));
});
