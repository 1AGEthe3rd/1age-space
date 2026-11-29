import test from 'node:test';
import assert from 'node:assert/strict';
import {createArenaSession,walkable,seats,nearbySeat} from '../world/media/arena-model.mjs';
test('entry and exit restore original plaza pose',()=>{
 const s=createArenaSession();assert.equal(s.enter(),false);
 assert.ok(s.move(0,25));s.look(.4);const before=s.pose;
 assert.ok(s.enter());assert.equal(s.zone,'hall');assert.ok(s.leave());assert.deepEqual(s.pose,before);
});
test('seat footprints are blocked, adjacent access is available',()=>{
 for(const seat of seats){
  assert.equal(walkable('hall',seat.x,seat.z),false);
  const x=seat.x+Math.sign(seat.x)*1.1;
  assert.ok(walkable('hall',x,seat.z));assert.equal(nearbySeat(x,seat.z).id,seat.id);
 }
 assert.equal(walkable('hall',0,0),false);assert.equal(walkable('hall',14,0),false);
});
test('seated player cannot walk and standing restores approach pose',()=>{
 const s=createArenaSession();s.move(0,25);s.enter();s.move(18.2,16);s.move(18.2,0);
 const before=s.pose;assert.ok(s.sit());assert.equal(s.seat.id,'R3');
 assert.equal(s.move(18.2,5),false);assert.equal(s.leave(),false);
 assert.ok(s.stand());assert.deepEqual(s.pose,before);
});
