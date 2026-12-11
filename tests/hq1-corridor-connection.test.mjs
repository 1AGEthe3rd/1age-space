import test from 'node:test';import assert from 'node:assert/strict';import {corridorFromNNB,corridorReturn,corridorTopology} from '../hq1/portland/corridor-connection.mjs';
test('NNB transfer uses explicit geographic reference and preserves only allowed preferences',()=>{
 const url=new URL(corridorFromNNB('?avatar=besuto&cinema=1&headwear=rainwear&lookSensitivity=1.2&return=wrong&outside=https://example.org'),'https://1age.space/hq1/');
 assert.equal(url.pathname,'/hq1/portland/mlk-corridor.html');assert.equal(url.searchParams.get('place'),'openhaus');assert.equal(url.searchParams.get('from'),'nnb-neighborhood');assert.equal(url.searchParams.get('avatar'),'besuto');assert.equal(url.searchParams.get('outside'),null);
 const ret=new URL(corridorReturn(url.search),url);assert.equal(ret.pathname,'/hq1/');assert.equal(ret.searchParams.get('return'),'hq1-nnb-gym');assert.equal(ret.searchParams.get('headwear'),'rainwear');
});
test('source components do not invent connections across near endpoints, elevation or unknown node IDs',()=>{
 const r=(id,nodes,paths,ground=true,mlk=true)=>({id,nodes,paths:[paths],ground,mlk});
 const audit=corridorTopology([r(1,[1,2],[[0,0],[0,10]]),r(2,[2,3],[[0,10],[0,20]]),r(3,[4,5],[[0,20],[0,30]]),r(4,[3,4],[[0,20],[0,20]],false),r(5,[null,6],[[0,30],[0,40]]),r(6,[3,4],[[0,20],[0,21]],true,false)]);
 assert.equal(audit.components.length,2);assert.deepEqual(audit.components[0].roadIds,[1,2]);assert.equal(audit.components[0].meters,20);assert.deepEqual(audit.unknownNodeRoadIds,[5]);assert.deepEqual(audit.nonGroundRoadIds,[4]);
});
