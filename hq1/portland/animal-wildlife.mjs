import * as THREE from '../../space/shared/three.module.js';
// Original stylized wildlife; ambient only, not accounts, traffic or interactive pets.
export function createAnimalWildlife(scene,{ground=false,origin={x:0,z:0}}={}){
 const root=new THREE.Group();scene.add(root);const agents=[];
 const geometry=new THREE.SphereGeometry(1,9,6);
 const mats=new Map();
 function part(parent,color,x,y,z,sx,sy,sz){
  if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,roughness:.9}));
  const mesh=new THREE.Mesh(geometry,mats.get(color));mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh;
 }
 function bird(i){
  const g=new THREE.Group();root.add(g);
  part(g,0x343b46,0,0,0,.12,.10,.22);part(g,0x343b46,0,.035,.19,.09,.09,.10);
  const wings=[-1,1].map(s=>{const pivot=new THREE.Group();pivot.position.x=s*.07;g.add(pivot);part(pivot,0x596573,s*.18,0,-.015,.23,.035,.11);return pivot;});
  agents.push({g,wings,i,kind:'bird'});
 }
 function walker(kind,i){
  const g=new THREE.Group();root.add(g);const cat=kind==='cat',color=cat?0xb67d50:0x776251;
  part(g,color,0,.22,0,.13,.14,.28);part(g,color,0,.34,.23,.13,.13,.14);
  for(const s of [-1,1]){const ear=part(g,color,s*.075,.47,.23,.042,.08,.035);ear.rotation.z=s*-.25;part(g,0x24242a,s*.06,.36,.34,.022,.022,.015);}
  const legs=[];for(const x of [-.085,.085])for(const z of [-.17,.17])legs.push(part(g,color,x,.095,z,.04,.10,.04));
  const tail=part(g,color,0,.28,-.31,cat?.045:.10,cat?.24:.25,cat?.05:.11);tail.rotation.x=-.6;
  agents.push({g,legs,tail,i,kind});
 }
 for(let i=0;i<4;i++)bird(i);
 if(ground){walker('cat',0);walker('squirrel',1);}
 return {tick(seconds,camera){
  for(const a of agents){
   if(a.kind==='bird'){
    const t=seconds*.30+a.i*1.57,r=ground?10+a.i:18+a.i*2;
    // Exterior birds orbit above the current view, clear of low buildings; not a surveyed flight path.
    const x=ground?origin.x:camera?.position.x??origin.x,z=ground?origin.z:camera?.position.z??origin.z;
    a.g.position.set(x+Math.cos(t)*r,(ground?9:24)+a.i*.7+Math.sin(t*2)*.45,z+Math.sin(t)*r);
    a.g.rotation.y=-t;const flap=Math.sin(seconds*12+a.i)*.65;
    a.wings[0].rotation.z=-flap;a.wings[1].rotation.z=flap;
   }else{
    // Dedicated preview courtyard only; no ground animals on existing road or venue collision geometry.
    const t=seconds*(a.kind==='cat'?.20:.40)+a.i*2,r=a.kind==='cat'?2:3;
    a.g.position.set(origin.x+Math.cos(t)*r,0,origin.z+Math.sin(t)*r);a.g.rotation.y=-t;
    a.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(seconds*6+i*Math.PI/2)*.24);
    a.tail.rotation.z=Math.sin(seconds*3)*.22;
   }
  }
 },dispose(){root.removeFromParent();geometry.dispose();for(const m of mats.values())m.dispose();}};
}
