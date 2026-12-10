import test from 'node:test';
import assert from 'node:assert/strict';
import {friendshipArch as a,friendshipArchBlocks,createFriendshipArch} from '../hq2/friendship-archway.mjs';
import {downtownTile,downtownArrivals,inDowntown} from '../hq2/downtown-preview.mjs';
test('arch remains in downtown tile and road and arrivals stay clear',()=>{
 assert.equal(a.tile,Math.floor(a.x/320)+'_'+Math.floor(a.z/320));assert.ok(downtownTile(a.tile));assert.ok(inDowntown(a.x,a.z));
 for(let i=-6;i<=6;i+=.25)assert.equal(friendshipArchBlocks(a.x,a.z+i),false);
 for(const s of [-1,1])assert.equal(friendshipArchBlocks(a.x,a.z+s*a.postOffset),true);
 for(const p of [...Object.values(downtownArrivals),[-2861,-3491]])assert.equal(friendshipArchBlocks(...p),false);
});
test('procedural geometry is finite with mocked Three',()=>{
 class Node{constructor(){this.children=[];this.position={set:(...p)=>this.p=p};this.rotation={};}add(m){this.children.push(m);}}
 class Geo{constructor(...args){assert.ok(args.every(Number.isFinite));}setAttribute(k,v){assert.ok(v.a.every(Number.isFinite));}setIndex(i){assert.ok(i.every(Number.isInteger));}computeVertexNormals(){}}
 class Mesh extends Node{constructor(g,m){super();this.geometry=g;this.material=m;}}
 const THREE={Group:Node,Mesh,BoxGeometry:Geo,BufferGeometry:Geo,Float32BufferAttribute:class{constructor(a){this.a=a;}},MeshLambertMaterial:class{},DoubleSide:2};
 const g=createFriendshipArch(THREE);assert.deepEqual(g.p,[a.x,0,a.z]);assert.ok(g.children.length>30);
});
