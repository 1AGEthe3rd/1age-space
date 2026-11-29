import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../space/shared/three.module.js';
import {applyHQ1VisualQuality} from '../hq1/visual-quality.mjs';

function harness(){
  const renderer={
    shadowMap:{enabled:false,type:null},
    setPixelRatio(value){this.pixelRatio=value;}
  };
  const scene=new THREE.Scene();
  const solid=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial());
  const glass=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({transparent:true,opacity:.25}));
  scene.add(solid,glass);
  const sun=new THREE.DirectionalLight('#ffffff',2);
  scene.add(sun);
  return {renderer,scene,sun,solid,glass};
}

test('balanced HQ1 renderer preserves the lightweight baseline',()=>{
  const h=harness();
  const result=applyHQ1VisualQuality({...h,profile:'balanced',devicePixelRatio:3});
  assert.equal(result.profile,'balanced');
  assert.equal(h.renderer.pixelRatio,1.5);
  assert.equal(h.renderer.shadowMap.enabled,false);
  assert.equal(h.sun.castShadow,false);
});

test('cinematic preview enables soft shadows and a capped high-resolution render',()=>{
  const h=harness();
  const result=applyHQ1VisualQuality({...h,profile:'cinematic',devicePixelRatio:3});
  assert.equal(result.profile,'cinematic');
  assert.equal(h.renderer.pixelRatio,2);
  assert.equal(h.renderer.shadowMap.enabled,true);
  assert.equal(h.sun.castShadow,true);
  assert.equal(h.solid.castShadow,true);
  assert.equal(h.solid.receiveShadow,true);
  assert.equal(h.glass.castShadow,false);
  assert.equal(h.glass.receiveShadow,true);
  assert.equal(h.sun.shadow.mapSize.width,1024);
  assert.equal(h.renderer.toneMapping,THREE.ACESFilmicToneMapping);
});

test('unknown profiles safely fall back to balanced',()=>{
  const h=harness();
  const result=applyHQ1VisualQuality({...h,profile:'ultra'});
  assert.equal(result.profile,'balanced');
  assert.equal(h.renderer.shadowMap.enabled,false);
});
