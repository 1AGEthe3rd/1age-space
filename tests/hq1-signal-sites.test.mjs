import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../space/shared/three.module.js';
import {createSignalAssembly} from '../world/gameplay/traffic-signals.mjs';
import {normalizeSignalInventory} from '../hq1/portland/signal-inventory.mjs';
import {buildSignalSites} from '../hq1/portland/signal-sites.mjs';
const a=[-122.66,45.56],b=[-122.66,45.561],c=[-122.659,45.56],d=[-122.661,45.56];
const road=(id,name,to,level=1,type=1500)=>({type:'Feature',properties:{OBJECTID:id,FULL_NAME:name,TYPE:type,PDX_F_NODE:10,PDX_T_NODE:10+id,F_ZLEV:level,T_ZLEV:level},geometry:{type:'LineString',coordinates:[a,to]}});
const inventory=(rows)=>normalizeSignalInventory({metadata:{complete:true},features:rows.map(([id,type,point])=>({properties:{OBJECTID:id,SignalType:type},geometry:{type:'Point',coordinates:point}}))});
const roads={metadata:{complete:true},features:[road(1,'NE MARTIN LUTHER KING JR BLVD',b),road(2,'NE ALBERTA ST',c),road(3,'NE ALBERTA ST',d),road(4,'RAIL',[-122.66,45.559],1,2100),road(5,'BRIDGE',[-122.66,45.559],2),road(6,'UNKNOWN GRADE',[-122.66,45.559],0)]};
test('only official intersection type matches a unique at-grade named node',()=>{
 const out=buildSignalSites(inventory([[1,2510,a],[2,2520,a],[3,2530,a],[4,9999,a]]),roads);
 assert.equal(out.sites.length,1);assert.equal(out.sites[0].nodeId,10);assert.equal(out.sites[0].controlEnabled,false);assert.equal(out.sites[0].fixtureStatus,'illustrative-unmeasured');
 assert.deepEqual(out.sites[0].priorities,['MLK','ALBERTA']);assert.equal(out.sites[0].approaches.length,3);assert.equal(out.unresolved.length,3);assert.equal(out.summary.controlledIntersections,0);
});
test('multiple assets and absent nodes remain unresolved',()=>{
 assert.equal(buildSignalSites(inventory([[1,2510,a],[2,2510,a]]),roads).sites.length,0);
 assert.equal(buildSignalSites(inventory([[1,2510,[-122.67,45.56]]]),roads).sites.length,0);
});
test('equipment assembly animates only the visual lenses and supports both layouts',()=>{
 for(const layout of ['vertical','horizontal']){
  const fixture=createSignalAssembly(T,{layout,pedestrian:true,turnArrow:true,lighting:true});
  assert.equal(fixture.heads.length,3);assert.equal(fixture.group.userData.controlStatus,'visual-only');
  const green=fixture.heads.find(h=>h.k==='green').lens,old=green.material;
  fixture.update(35);assert.notEqual(green.material,old);
  assert.ok(fixture.group.children.length>15);fixture.dispose();
 }
});
