// Visual signal simulation at mapped traffic-signal nodes, not surveyed pole placement,
// an actual controller schedule, or a safe intersection-control model.
const cycle=64;
export function simulatedSignalPhase(seconds,offset=0){
 const t=((seconds+offset)%cycle+cycle)%cycle;
 return t<30?'green':t<34?'yellow':'red';
}
export function signalOffset(x,z){return Math.abs(Math.round(x*13+z*7))%cycle;}
export function nearestRoadHeading(roads,x,z,maxDistance=25){
 let best=null,distance=maxDistance;
 for(const [kind,width,bridge,points] of roads||[]){
  if(bridge||!['primary','secondary','tertiary','residential','unclassified','living_street','service','trunk'].includes(kind))continue;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;if(l<.001)continue;
   const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l)),d=Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
   if(d<distance){distance=d;best=Math.atan2(dx,dz);}
  }
 }
 return best;
}
const cache=new WeakMap();
function materials(T){
 if(cache.has(T))return cache.get(T);
 const dark=new T.MeshStandardMaterial({color:'#25292c',roughness:.8}),pole=new T.MeshStandardMaterial({color:'#777b77',metalness:.35,roughness:.65});
 const colors={red:0xff2922,yellow:0xffbd29,green:0x25df74},lit={},unlit={};
 for(const [k,v] of Object.entries(colors)){lit[k]=new T.MeshStandardMaterial({color:v,emissive:v,emissiveIntensity:1.4,roughness:.38});unlit[k]=new T.MeshStandardMaterial({color:v,roughness:.8});unlit[k].color.multiplyScalar(.12);}
 const m={dark,pole,lit,unlit};cache.set(T,m);return m;
}
export function createSignalFixtures(T,records,roads){
 const group=new T.Group(),m=materials(T),heads=[];
 // Geometry is owned by this tile; material resources are shared.
 const column=new T.CylinderGeometry(.075,.11,4.35,8),housing=new T.BoxGeometry(.34,.96,.28),lens=new T.SphereGeometry(.115,10,8),hood=new T.CylinderGeometry(.143,.143,.18,12,1,true);
 for(const rec of records){
  if(rec[0]!=='traffic_signals'||!Number.isFinite(rec[1])||!Number.isFinite(rec[2]))continue;
  const [,x,z]=rec,heading=nearestRoadHeading(roads,x,z);
  const node=new T.Group();node.position.set(x,0,z);node.rotation.y=heading??0;
  node.userData={source:'mapped signal node',phaseStatus:'simulated',orientationStatus:'estimated',controlStatus:'visual-only'};
  const pole=new T.Mesh(column,m.pole);pole.position.y=2.175;node.add(pole);
  const head=new T.Mesh(housing,m.dark);head.position.y=4.16;node.add(head);
  const lenses={};for(const [i,k] of ['red','yellow','green'].entries()){
   const y=4.46-i*.30,a=new T.Mesh(lens,m.unlit[k]);a.scale.z=.45;a.position.set(0,y,.15);node.add(a);lenses[k]=a;
   const visor=new T.Mesh(hood,m.dark);visor.rotation.x=Math.PI/2;visor.position.set(0,y,.23);node.add(visor);
  }
  group.add(node);heads.push({x,z,offset:signalOffset(x,z),lenses,phase:null});
 }
 function setPhase(phase){if(!['red','yellow','green'].includes(phase))return;for(const h of heads)paint(h,phase);}
 function paint(h,phase){if(phase===h.phase)return;for(const k of ['red','yellow','green'])h.lenses[k].material=k===phase?m.lit[k]:m.unlit[k];h.phase=phase;}
 function update(seconds){for(const h of heads)paint(h,simulatedSignalPhase(seconds,h.offset));}
 update(0);return {group,heads,update,setPhase};
}
