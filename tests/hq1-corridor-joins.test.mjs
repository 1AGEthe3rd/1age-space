import test from 'node:test';import assert from 'node:assert/strict';
import {corridorJoins,joinRing,roadBends} from '../hq1/portland/corridor-joins.mjs';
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

import {continuityAudit,excludedGradeAudit} from '../hq1/portland/corridor-continuity-audit.mjs';
test('audit locates disconnected endpoint candidates without connecting them',()=>{
 const roads=[road(1,[1,2],[[0,0],[0,10]]),road(2,[3,4],[[0,12],[0,20]]),road(3,[2,3],[[0,10],[0,12]],{ground:false})];
 const network=corridorJoins(roads),audit=continuityAudit(roads,network,{candidateRadius:3});
 assert.equal(audit.components.length,2);assert.equal(audit.candidates.length,1);
 assert.equal(audit.candidates[0].meters,2);assert.equal(audit.candidates[0].reason,'different source node IDs');
 assert.equal(audit.candidates[0].status,'review only; do not join');
 assert.deepEqual(audit.excluded.map(r=>r.roadId),[3]);assert.equal(network.joins.length,0);
});
test('audit separates discordant and missing source node evidence, and ignores distant endpoints',()=>{
 const roads=[road(1,[1,2],[[0,0],[0,10]]),road(2,[2,3],[[0,12],[0,20]]),road(3,[null,4],[[0,21],[0,30]]),road(4,[5,6],[[100,0],[100,10]])];
 const audit=continuityAudit(roads,corridorJoins(roads),{candidateRadius:3});
 assert.equal(audit.candidates.length,2);
 assert.deepEqual(audit.candidates.map(c=>c.reason),['missing source node','same node, unresolved geometry or record']);
 assert.equal(audit.discordantNodes[0].node,2);assert.deepEqual(audit.missingRoadIds,[3]);
});
test('connected side street groups are not reported as disconnected; joined endpoints are recorded',()=>{
 const roads=[road(1,[1,2],[[0,0],[0,10]]),road(2,[3,4],[[2,10],[2,20]]),road(3,[2,3],[[0,10],[2,10]],{mlk:false})];
 const audit=continuityAudit(roads,corridorJoins(roads));
 assert.equal(audit.components.length,1);assert.equal(audit.candidates.length,0);assert.equal(audit.endpoints.filter(e=>e.matched).length,2);
 assert.throws(()=>continuityAudit(roads,corridorJoins(roads),{candidateRadius:0}));
});

test('excluded grade records trace matching source contacts without joining ground groups',()=>{
 const a=road(1,[1,2],[[0,0],[0,10]]),b=road(2,[3,4],[[0,20],[0,30]]),bridge={...road(3,[2,3],[[0,10],[0,20]],{ground:false}),levels:[1,2],structure:'bridge'};
 const network=corridorJoins([a,b,bridge]),audit=excludedGradeAudit([a,b,bridge],network);
 assert.equal(network.networkMlkComponents.length,2);assert.deepEqual(audit.possibleMultiGroupRecords,[3]);assert.deepEqual(audit.excluded[0].levels,[1,2]);
 assert.equal(audit.excluded[0].contacts.length,2);
 const shifted={...bridge,paths:[[[0,11],[0,20]]]};
 assert.equal(excludedGradeAudit([a,b,shifted],network).possibleMultiGroupRecords.length,0);
});
test('bend patches follow only interior source vertices and exclude non-ground roads',()=>{
 const r=road(1,[1,2],[[0,0],[0,5],[5,5],[10,5]]);
 assert.deepEqual(roadBends(r,6),[{point:[0,5],radius:3}]);
 assert.deepEqual(roadBends({...r,ground:false},6),[]);
 assert.deepEqual(roadBends({...r,paths:[[[0,0],[0,5]],[[0,5],[5,5]]]},6),[]);
});
