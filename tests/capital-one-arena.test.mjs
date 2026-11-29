import test from 'node:test';
import assert from 'node:assert/strict';
import {getArenaConfig,supportsSport} from '../world/media/arena-config.mjs';
import {buildArenaScenes} from '../world/media/arena-scene.mjs';
class Node {constructor(){this.children=[];this.visible=true;this.position={set(){}};this.scale={set(){}};this.rotation={};}add(...children){this.children.push(...children);}}
const T={Scene:Node,Group:Node,BoxGeometry:Node,MeshStandardMaterial:Node,MeshBasicMaterial:Node,Mesh:Node,CylinderGeometry:Node,RingGeometry:Node,TorusGeometry:Node,Color:Node,HemisphereLight:Node,DirectionalLight:Node};
test('Washington and Portland remain distinct destinations',()=>{
 const dc=getArenaConfig('washington-capital-one-arena'),pdx=getArenaConfig('portland-moda-center');
 assert.equal(dc.station,'Gallery Place');assert.equal(dc.address,'601 F Street NW');assert.equal(pdx.city,'Portland');
 assert.ok(supportsSport(dc,'ice-hockey'));assert.ok(!supportsSport(pdx,'ice-hockey'));assert.equal(getArenaConfig('unknown'),null);
});
test('shared scene switches Washington surface but Portland stays basketball',()=>{
 const dc=buildArenaScenes(T,getArenaConfig('washington-capital-one-arena'));
 const [court,rink]=dc.hall.children.filter(n=>n.children.length>0);
 assert.ok(court.visible&&!rink.visible);assert.ok(dc.setSport('ice-hockey'));assert.ok(!court.visible&&rink.visible);
 assert.ok(dc.setSport('basketball'));assert.ok(court.visible&&!rink.visible);
 const pdx=buildArenaScenes(T,getArenaConfig('portland-moda-center'));assert.equal(pdx.setSport('ice-hockey'),false);
 assert.equal(dc.setSport('unknown'),false);
});
