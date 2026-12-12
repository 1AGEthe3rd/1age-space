import * as T from '../../space/shared/three.module.js';
import {streetSurface} from '../../world/geography/street-surface.mjs';
import {onPavement,pavedSegments} from '../../world/geography/paved-roads.mjs';

// Review layout derived from the existing eight-space NLC model.
// Only the facade bounds and public street assets are sourced geometry.
export function parkingLayout([west,east,north]){
 const aisle=north-9;
 return {
  lot:[west,east,north-12,north-2],
  connection:[east,east+12,aisle-2.5,aisle+2.5],
  walkway:[west,east+3,north-2,north],
  stripes:Array.from({length:9},(_,i)=>west+1+i*2.51),
 };
}
export function inside([l,r,t,b],x,z){return x>=l&&x<=r&&z>=t&&z<=b;}

export function buildApproaches(scene,data,walls,asphalt){
 const segments=pavedSegments(data.roads);
 const layout=parkingLayout(walls[0]);
 const concrete=new T.MeshBasicMaterial({color:0xbab7af,side:T.DoubleSide});
 const paint=new T.MeshBasicMaterial({color:0xf1ce75});
 const steel=new T.MeshStandardMaterial({color:0x555c61,roughness:.65});
 function triangles(vertices,mat,y){
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  const mesh=new T.Mesh(geometry,mat);
  mesh.position.y=y;scene.add(mesh);
 }
 const paving=[];
 for(const s of segments)paving.push(...streetSurface([s],{width:s.width}).positions);
 triangles(paving,asphalt,.012);
 const walks=[];
 for(const {rings} of data.sidewalks){
  const [shell,...holes]=rings.map(r=>r.slice(0,-1).map(([x,z])=>new T.Vector2(x,z)));
  const points=[shell,...holes].flat();
  for(const face of T.ShapeUtils.triangulateShape(shell,holes)){
   for(const i of face)walks.push(points[i].x,0,points[i].y);
  }
 }
 triangles(walks,concrete,.065);
 function rectangle([l,r,t,b],mat,y){
  triangles([l,0,t,r,0,t,r,0,b,l,0,t,r,0,b,l,0,b],mat,y);
 }
 rectangle(layout.lot,asphalt,.025);
 rectangle(layout.connection,asphalt,.035);
 rectangle(layout.walkway,concrete,.055);
 const [,gymEast,top,bottom]=walls[1];
 // A virtual pedestrian approach connects the model to the mapped west sidewalk.
 const walk=data.sidewalks.find(s=>s.id===33596);
 if(walk){
  const edge=Math.min(...walk.rings[0].map(p=>p[0]));
  const mid=(top+bottom)/2;
  rectangle([gymEast,edge+.5,mid-1.6,mid+1.6],concrete,.05);
  rectangle([gymEast,gymEast+2,top,bottom],concrete,.055);
 }
 function instances(mat,poses){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),mat,poses.length);
  poses.forEach(([x,y,z,w,h,d],i)=>mesh.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)));
  scene.add(mesh);
 }
 instances(paint,layout.stripes.map(x=>[x,.04,layout.lot[3]-2.25,.085,.012,4.5]));
 const poles=[],lamps=[];
 for(const {point:[x,z]} of data.lights){
  const side=x<(z<0?-119:-122)?1:-1;
  poles.push([x,3.6,z,.14,7.2,.14],[x+side*.8,7.12,z,1.6,.12,.12]);
  lamps.push([x+side*1.6,7.05,z,.72,.18,.36]);
 }
 instances(steel,poles);
 instances(new T.MeshBasicMaterial({color:0xffefd2}),lamps);
 return {
  inLot:(x,z)=>inside(layout.lot,x,z)||inside(layout.connection,x,z),
  canDrive:(x,z)=>onPavement(segments,x,z,1)||inside(layout.lot,x,z)||inside(layout.connection,x,z),
  poleAt:(x,z,radius)=>data.lights.some(({point:[a,b]})=>(x-a)**2+(z-b)**2<radius**2)
 };
}
