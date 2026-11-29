import test from 'node:test';import assert from 'node:assert/strict';
import {point,local,canWalk,walkStep,nearSeat,walkSpawn,boarding,paddockObstacles,spectatorSeats} from '../hq1/portland/pir/paddock.mjs';
import {pirCircuit as track} from '../hq1/portland/pir/track.mjs';
test('paddock, entry and seats are outside racing surface',()=>{
 for(const p of [walkSpawn,boarding,...spectatorSeats]){assert.ok(canWalk(p.u,p.v));const w=point(p.u,p.v),l=local(w.x,w.z);assert.ok(Math.abs(l.u-p.u)<1e-8&&Math.abs(l.v-p.v)<1e-8);assert.ok(track.nearest(w.x,w.z).distance>track.halfWidth+2);}
 for(const p of paddockObstacles)assert.equal(canWalk(p.u,p.v),false);
 assert.equal(canWalk(0,0),false);
});
test('walking cannot cross track barrier or pit wall',()=>{
 let p=walkStep({u:0,v:14},0,-8);assert.ok(canWalk(p.u,p.v));assert.ok(p.v>=12.35);
 p=walkStep({u:-15,v:25},0,12);assert.ok(canWalk(p.u,p.v));assert.ok(p.v<31);
 assert.equal(nearSeat(spectatorSeats[0]).id,spectatorSeats[0].id);assert.equal(nearSeat(walkSpawn),null);
});
