import test from 'node:test';import assert from 'node:assert/strict';
import {buildPlazaFinishes} from '../hq1/portland/plaza-finishes.mjs';
import {buildPlazaDetails} from '../hq1/portland/plaza-details.mjs';
import {plazaSurvey} from '../hq1/portland/plaza-survey.mjs';
const spec={x:22.5,face:3.25,width:19.5};
test('plaza finishing meshes stay within established surfaces and never enlarge obstacles',()=>{
 const calls=[];buildPlazaFinishes({box:(...a)=>calls.push(a)},spec);assert.ok(calls.length>400&&calls.length<1200);
 for(const [x,y,z,w,h,d] of calls){assert.ok([x,y,z,w,h,d].every(Number.isFinite));assert.ok(w>0&&h>0&&d>0);assert.ok(x-w/2>=12.75&&x+w/2<=32.25);assert.ok(z-d/2>=3.25&&z+d/2<=7.55);
 if(y<.15)assert.ok(h<=.006); // brick insets, not raised obstacles
 if(y>.15&&y<.3){assert.ok(x>=13.825&&x<=18.375);assert.ok(z>=4.72&&z<=6.02);}
 }
 assert.equal(plazaSurvey.ar.enabled,false);assert.equal(plazaSurvey.ar.memorialExcluded,true);assert.ok(plazaSurvey.foodCartLocations.every(v=>v===null));
});
test('animated entry never retains a fixed central glass mullion or duplicate handle',()=>{
 const calls=[],staticCalls=[];buildPlazaDetails({box:(...a)=>calls.push(a)},{...spec,animatedDoor:true});buildPlazaDetails({box:(...a)=>staticCalls.push(a)},spec);
 assert.equal(staticCalls.length-calls.length,5);assert.ok(!calls.some(([x,y,z,w,h])=>Math.abs(x-15.05)<.01&&Math.abs(z-2.68)<.01&&h>2));
});
