import test from 'node:test';import assert from 'node:assert/strict';import {buildRoadNetwork} from '../world/gameplay/connected-road-network.mjs';
const n=(id,x,z=0)=>({id,x,z});
test('joins directed bridge and ramp only at shared source nodes',()=>{const a=n('a',0),b=n('b',100),c=n('c',200),d=n('d',300);const g=buildRoadNetwork([{id:1,nodes:[a,b],oneway:'yes'},{id:2,nodes:[b,c],oneway:'yes',bridge:true},{id:3,nodes:[c,d],oneway:'no'}]);assert.equal(g.route('a','d').length,300);assert.equal(g.route('a','d').edges[1].bridge,true);assert.equal(g.route('d','a'),null);});
test('coincident but unrelated source nodes never connect',()=>{const g=buildRoadNetwork([{id:1,nodes:[n('a',0),n('b',100)],oneway:'no'},{id:2,nodes:[n('c',100),n('d',200)],oneway:'no'}]);assert.equal(g.route('a','d'),null);});
test('reverse one-way direction',()=>{const g=buildRoadNetwork([{id:1,nodes:[n('a',0),n('b',100)],oneway:'-1'}]);assert.equal(g.route('a','b'),null);assert.equal(g.route('b','a').length,100);});

test('unknown endpoints cannot report a zero-length route',()=>{const g=buildRoadNetwork([{id:1,nodes:[n('a',0),n('b',100)],oneway:'no'}]);assert.equal(g.route('missing','missing'),null);assert.equal(g.route('a','a').length,0);});
test('inconsistent coordinates for the same source node are rejected',()=>{assert.throws(()=>buildRoadNetwork([{id:1,nodes:[n('a',0),n('b',100)],oneway:'no'},{id:2,nodes:[n('b',101),n('c',200)],oneway:'no'}]),/Inconsistent/);});

test('large directed corridor preserves exact shortest path',()=>{const nodes=Array.from({length:5000},(_,i)=>n('p'+i,i));const g=buildRoadNetwork([{id:1,nodes,oneway:'yes'}]);assert.equal(g.route('p0','p4999').length,4999);assert.equal(g.route('p4999','p0'),null);});
test('heap ignores superseded longer paths',()=>{const a=n('a',0),b=n('b',10),c=n('c',5,100),d=n('d',20);const g=buildRoadNetwork([{id:1,nodes:[a,c,d],oneway:'yes'},{id:2,nodes:[a,b,d],oneway:'yes'}]);assert.equal(g.route('a','d').length,20);});
