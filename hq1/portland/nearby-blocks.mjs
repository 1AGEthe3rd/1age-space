import * as T from '../../space/shared/three.module.js';
import {polygonContains} from './sidewalk-network.mjs';
import {distanceToSegment} from './mlk-corridor-data.mjs';
import {residentialProfile} from './mlk-residential-detail.mjs';

// Only for surrounding exteriors. Never replace an existing authored venue.
export function buildBlocks(scene,buildings,venues){
 const positions=[],colors=[],bounds=[];
 const protectedIds=new Set(venues.flatMap(v=>v.footprints.map(f=>f.id)));
 function face(color,...points){
  const c=new T.Color(color);
  for(const p of points){positions.push(...p);colors.push(c.r,c.g,c.b);}
 }
 for(const b of buildings){
  if(protectedIds.has(b.id))continue;
  const home=residentialProfile(b);
  const tint=home?.color??['#a3735a','#b4a899','#997264','#aca89c'][b.id%4];
  for(const poly of b.polygons){
   const xs=poly[0].map(p=>p[0]),zs=poly[0].map(p=>p[1]);
   bounds.push({poly,l:Math.min(...xs),r:Math.max(...xs),t:Math.min(...zs),b:Math.max(...zs)});
   const [outer,...holes]=poly.map(r=>r.slice(0,-1).map(p=>new T.Vector2(...p)));
   const flat=[outer,...holes].flat(),h=b.height;
   for(const triangle of T.ShapeUtils.triangulateShape(outer,holes)){
    face(home?.roof??'#63605c',...triangle.map(i=>[flat[i].x,h,flat[i].y]));
   }
   for(const ring of poly)for(let i=1;i<ring.length;i++){
    const [x,z]=ring[i-1],dx=ring[i][0]-x,dz=ring[i][1]-z;
    const length=Math.hypot(dx,dz);
    if(length<.01)continue;
    const side=polygonContains([x+dx/2-dz*.03/length,z+dz/2+dx*.03/length],poly)?-1:1;
    const point=(u,y,d)=>[x+(dx*u-dz*d*side)/length,y,z+(dz*u+dx*d*side)/length];
    function panel(color,left,right,base,top,offset){
     const a=point(left,base,offset),b=point(right,base,offset);
     const c=point(right,top,offset),d=point(left,top,offset);
     face(color,a,b,c,a,c,d);
    }
    panel(tint,0,length,-.06,h,0);
    panel(home?.trim??'#595953',0,length,h-.22,h,.035);
    // Window spacing and trim are illustrative, independent of occupancy.
    const count=Math.floor(length/3.3);
    for(let y=1;y+1.6<h;y+=3.2)for(let j=0;j<count;j++){
     const mid=(j+.5)*length/count;
     panel('#e0d9c8',mid-.8,mid+.8,y-.1,y+1.36,.045);
     panel('#415462',mid-.7,mid+.7,y,y+1.26,.06);
    }
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.computeVertexNormals();
 scene.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})));
 return (x,z,radius)=>bounds.some(b=>{
  if(x<b.l-radius||x>b.r+radius||z<b.t-radius||z>b.b+radius)return false;
  const p=[x,z];
  return polygonContains(p,b.poly)||b.poly.some(r=>r.some((v,i)=>i&&distanceToSegment(p,r[i-1],v)<radius));
 });
}
