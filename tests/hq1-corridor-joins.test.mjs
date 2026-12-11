import test from 'node:test';import assert from 'node:assert/strict';
import {corridorJoins,joinRing} from '../hq1/portland/corridor-joins.mjs';
const road=(id,nodes,points,{mlk=true,ground=true}={})=>({id,nodes,paths:[points],mlk,ground});
test('side streets reconnect MLK components only at coincident source nodes',()=>{
 const a=road(1,[1,2],[[0,0],[0,10]]),b=road(2,[3,4],[[10,10],[10,20]]),side=road(3,[2,3],[[0,10],[10,10]],{mlk:false});
 const result=corridorJoins([a,b,side]);assert.equal(result.networkMlkComponents.length,1);assert.equal(result.joins.length,2);
 for(const j of result.joins){assert.equal(j.radius,3);const ring=joinRing(j);assert.deepEqual(ring[0],ring.at(-1));}
 assert.equal(corridorJoins([a,b,{...side,ground:false}]).networkMlkComponents.length,2);
});
test('nearby endpoints without same ID, discordant node, and multipart records cannot invent joins',()=>{
 const a=road(1,[1,2],[[0,0],[0,10]]),b=road(2,[2,3],[[0,12],[0,20]]),c=road(3,[4,5],[[0,10],[0,30]]);
 const result=corridorJoins([a,b,c,{...road(4,[3,6],[[0,20],[0,25]]),paths:[[[0,20],[0,21]],[[0,22],[0,25]]]}]);
 assert.equal(result.joins.length,0);assert.equal(result.unresolved.length,1);assert.equal(result.unresolved[0].maxGap,2);assert.deepEqual(result.missing,[4]);assert.equal(result.networkMlkComponents.length,4);
});
