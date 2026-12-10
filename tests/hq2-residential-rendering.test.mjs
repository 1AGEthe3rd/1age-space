import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../space/shared/three.module.js';
import {buildingDesignFromMetadata,residentialDesigns,gableRoof} from '../hq2/residential-rendering.mjs';
import {makeTile} from '../hq2/streets.mjs';
const id='abcdef0123456789',rings=[[[0,0],[12,0],[12,8],[0,8],[0,0]]];
test('only known residential use becomes a home; measured height and roof remain independent',()=>{
 const a=buildingDesignFromMetadata({source:'alx-buildings',use:'residential',buildingType:'Townhouse',stories:3});
 assert.equal(a.category,'rowhouse');assert.equal(a.stories,3);assert.equal(a.residential,true);
 const b=buildingDesignFromMetadata({source:'pg-buildings',use:'unknown',heightMeters:8,roofType:'Gable'});
 assert.equal(b.category,'unknown');assert.equal(b.residential,false);assert.equal(b.roofShape,'gable');assert.equal(b.heightMeters,8);
 assert.equal(buildingDesignFromMetadata({stories:-1,heightMeters:Infinity}).heightMeters,undefined);
});
test('gable geometry stays within footprint and measured height; irregular roofs fall back safely',()=>{
 const roof=gableRoof(rings,8);assert.ok(roof.eave<8);assert.equal(roof.faces.length,4);
 for(const face of roof.faces)for(const [x,y,z] of face){assert.ok(x>=0&&x<=12&&z>=0&&z<=8&&y<=8);}
 assert.equal(gableRoof([rings[0],rings[0]],8),null);
 const designs=residentialDesigns({[id]:{use:'unknown',heightMeters:8,roofType:'Gable'}});
 const tile=makeTile({dc:{buildings:[[id,rings]],surfaces:[]},osm:{roads:[],parks:[],props:[]}},designs,true);
 const bounds=new T.Box3().setFromObject(tile.group);assert.ok(bounds.max.y>=7.99&&bounds.max.y<=8.01);assert.ok(tile.blockers.some(b=>b(5,4)));
});
