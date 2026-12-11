import {test} from 'node:test';import assert from 'node:assert/strict';import {regionalVenues} from '../hq1/regional-casino-directory.mjs';import {gameNames,createBlackjack,spinWheel,spinReels} from '../world/gameplay/resort-games.mjs';import {createHoldemTable} from '../world/gameplay/holdem-table.mjs';import {createPokerDemo} from '../world/gameplay/poker-demo.mjs';import {createClassicPoker} from '../world/gameplay/poker-classic.mjs';
test('three separate venue references and seven shared free-play formats',()=>{assert.equal(regionalVenues.length,3);assert.equal(new Set(regionalVenues.map(v=>v.id)).size,3);assert.equal(Object.keys(gameNames).length,7);for(const game of [createBlackjack(),createHoldemTable(),createPokerDemo('omaha'),createClassicPoker('draw'),createClassicPoker('stud')]){assert.equal(game.deal(),true);assert.ok(game.snapshot().phase);}assert.ok(spinWheel('red'));assert.equal(spinReels().symbols.length,3);});

import {regionalJourney,regionalSelection} from '../hq1/regional-journey.mjs';
test('regional travel remains separate-scene and rejects unknown destinations',()=>{for(const v of regionalVenues){const j=regionalJourney(v.id);assert.equal(j.continuous,false);assert.equal(j.mode,'separate-scene');assert.equal(j.stops[0],'Portland HQ1');assert.equal(regionalSelection('?venue='+v.id),v.id);}assert.equal(regionalJourney('unknown'),null);assert.equal(regionalSelection('?venue=unknown'),'ilani');});

import {parseI5Ways,highwayComponents} from '../hq1/regional-highway.mjs';
test('highway topology joins only shared source nodes',()=>{const way=(id,nodes)=>({type:'way',id,nodes,geometry:nodes.map(()=>({lat:45.6,lon:-122.6})),tags:{bridge:'yes'}});const ways=parseI5Ways({elements:[way(1,[1,2]),way(2,[2,3]),way(3,[4,5]),way(4,[6])]});assert.equal(ways.length,3);assert.equal(ways[0].bridge,'yes');assert.deepEqual(highwayComponents(ways),[[1,2],[3]]);});

import {highwayDirectedEdges} from '../hq1/regional-highway.mjs';
test('directed highway audit respects reverse and explicit bidirectional ways',()=>{assert.deepEqual(highwayDirectedEdges([{id:1,nodes:[1,2],highway:'motorway'},{id:2,nodes:[2,3],oneway:'-1'},{id:3,nodes:[3,4],oneway:'no'},{id:4,nodes:[4,5],highway:'motorway_link'}]),[{from:1,to:2,way:1},{from:3,to:2,way:2},{from:3,to:4,way:3},{from:4,to:3,way:3}]);});

import {projectHighwayPoint,highwayPreviewSegments} from '../hq1/regional-highway.mjs';
test('highway preview uses metric coordinates without inventing elevation',()=>{const origin=[-122.67,45.55];assert.deepEqual(projectHighwayPoint(origin,origin).map(Math.abs),[0,0]);const s=highwayPreviewSegments([{id:1,points:[origin,[-122.67,45.551]],bridge:'yes'}],origin);assert.equal(s.length,1);assert.ok(s[0].b[1]<-110&&s[0].b[1]>-112);assert.equal(s[0].elevation,null);assert.equal(s[0].bridge,true);});

import {highwaySurfacePreview} from '../hq1/regional-highway.mjs';
test('flat highway strips preserve source endpoints and estimated lane width',()=>{const origin=[-122.67,45.55];const ways=[{id:1,highway:'motorway',lanes:'3',points:[origin,[-122.67,45.551]]},{id:2,highway:'motorway_link',points:[origin,[-122.669,45.55]]}];const [a,b]=highwaySurfacePreview(ways,origin);assert.ok(Math.abs(a.width-10.8)<1e-9);assert.equal(a.widthStatus,'lane-count estimate');assert.equal(b.width,3.6);assert.equal(b.widthStatus,'illustrative default');assert.equal(a.elevation,null);assert.ok(Math.abs(Math.hypot(a.corners[0][0]-a.corners[1][0],a.corners[0][1]-a.corners[1][1])-a.width)<1e-8);});

import {highwayPreviewContains} from '../hq1/regional-highway.mjs';
test('flat containment rejects beyond endpoints and road edges',()=>{const s={a:[0,0],b:[0,100],width:7.2};assert.equal(highwayPreviewContains(s,0,50),true);assert.equal(highwayPreviewContains(s,3.7,50),false);assert.equal(highwayPreviewContains(s,0,101),false);assert.equal(highwayPreviewContains(s,NaN,50),false);});
