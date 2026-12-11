import test from 'node:test';import assert from 'node:assert/strict';
import {createBuildingDoor} from '../world/gameplay/building-door.mjs';
import {createWorkroomInteraction,workroomId} from '../hq1/portland/workroom-interaction.mjs';
import {neighborhood} from '../hq1/venues.mjs';
import {createSurfaceWalker} from '../world/gameplay/surface-walker.mjs';
import {stairHeight} from '../world/gameplay/stair-surface.mjs';
const room=()=>createWorkroomInteraction(neighborhood.venues.find(v=>v.id===workroomId));
test('rotated authored doorway blocks closed threshold, respects reach and access, opens without moving player',()=>{
 const d=createBuildingDoor({x:-17.3,z:-14.1,orientation:Math.PI/2,front:3.77});
 const p=d.world(0,3.77),outside=d.world(0,5.2);assert.ok(d.blocks(...p));assert.equal(d.interact(100,100),false);
 const protectedDoor=createBuildingDoor({x:0,z:0,access:a=>a==='owner'});assert.equal(protectedDoor.interact(0,1,'guest'),false);
 assert.ok(d.interact(...outside));for(let i=0;i<20;i++)d.tick(.05,[{x:outside[0],z:outside[1]}]);assert.equal(d.door.state,'open');assert.equal(d.blocks(...p),false);
});
test('continuous workroom opening, side walls, furniture and occupant-aware closing',()=>{
 const w=room(),d=w.entry,p=d.world(0,d.front),outside=d.world(0,d.front+1.4),inside=d.world(0,d.front-1.5);
 assert.equal(w.blocked(...p),true);assert.ok(d.interact(...outside));d.tick(.01,[],true);assert.equal(d.door.state,'open');
 assert.equal(w.blocked(...p),false);assert.equal(w.blocked(...inside),false);assert.equal(w.inside(...inside),true);
 assert.equal(w.blocked(...d.world(2,d.front)),true);assert.equal(w.blocked(...d.world(-3.7,-2.6)),true);assert.equal(w.blocked(...d.world(5.7,0)),true);
 d.interact(...p);for(let i=0;i<25;i++)d.tick(.05,[{x:p[0],z:p[1],radius:.34}]);assert.notEqual(d.door.state,'closed');
 d.tick(.01,[],true);assert.equal(d.door.state,'closed');assert.equal(w.blocked(...p),true);
});
test('shared staircase remains physically traversable in both directions and reduced motion camera follows actual floor',()=>{
 const walker=createSurfaceWalker({surfaceHeight:stairHeight,x:0,z:6});for(let i=0;i<120;i++)walker.step(0,-.1);
 assert.ok(Math.abs(walker.pose.floor-3.2)<1e-8);assert.equal(walker.cameraY(.05,{reducedMotion:true}),walker.pose.eyeY);
 for(let i=0;i<120;i++)walker.step(0,.1);assert.equal(walker.pose.floor,0);assert.equal(walker.cameraY(.05,{reducedMotion:true}),1.75);
});
