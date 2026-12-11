// Exterior-only residential massing, based on source footprints and predominant use.
// Roof form, facade and entrance positions remain illustrative unless source evidence says otherwise.
import {classifyUse} from './residential-geography.mjs';
import {distanceToSegment} from './mlk-corridor-data.mjs';
export function residentialKind(b){
 if(b.businesses?.length)return null;
 const k=classifyUse(b.use);
 return k==='single-family-category'?'house':k==='multi-family-category'?'multifamily':null;
}
const colors=['#d2c5ac','#a9b8a9','#bbb1a1','#b2bbc2','#bfa18c','#c0c1ac'];
export function residentialProfile(b){
 const kind=residentialKind(b);if(!kind)return null;
 const seed=Math.abs(Number(b.id)||0),stories=b.stories??(kind==='house'?1:2);
 return {kind,stories:Math.max(1,Math.min(8,stories)),color:colors[seed%colors.length],trim:['#e5dfd0','#4e625b','#75665b'][seed%3],roof:['#555b5c','#6b6259','#4e5655'][seed%3],door:['#544d40','#3c5659','#66544b'][seed%3],style:kind==='house'?'siding':'masonry',access:'exterior-only',evidence:'illustrative exterior; door and roof dimensions not surveyed'};
}
// Only fit a pitched form to a simple, near-rectangular single ring. No roof extends beyond footprint.
export function roofPlan(poly,height,profile){
 const r=poly?.[0];if(!profile||!r||poly.length!==1||r.length!==5||height<3.6)return null;
 if(profile.kind==='multifamily'&&profile.stories>2)return null;
 const p=r.slice(0,4),edges=p.map((a,i)=>{const b=p[(i+1)%4];return [b[0]-a[0],b[1]-a[1]];});
 const lengths=edges.map(e=>Math.hypot(...e));
 if(lengths.some(l=>l<3)||Math.abs(lengths[0]-lengths[2])>.2||Math.abs(lengths[1]-lengths[3])>.2)return null;
 for(let i=0;i<4;i++)if(Math.abs(edges[i][0]*edges[(i+1)%4][0]+edges[i][1]*edges[(i+1)%4][1])/(lengths[i]*lengths[(i+1)%4])>.035)return null;
 const long=lengths[0]>=lengths[1]?0:1,a=p[long],b=p[(long+1)%4],c=p[(long+2)%4],d=p[(long+3)%4];
 const mid=(v,w)=>[(v[0]+w[0])/2,(v[1]+w[1])/2],ridgeA=mid(a,d),ridgeB=mid(b,c),rise=Math.min(1.6,Math.min(...lengths)*.19,height-2.7);
 return {wallHeight:height-rise,ridgeHeight:height,corners:[a,b,c,d],ridge:[ridgeA,ridgeB],status:'illustrative-pitched-within-source-height-envelope'};
}
export function facadeFaces(poly,roadIndex){
 const ring=poly[0],faces=[];
 // Signed area provides outward normals even on concave rings.
 let area=0;for(let i=1;i<ring.length;i++)area+=ring[i-1][0]*ring[i][1]-ring[i][0]*ring[i-1][1];
 for(let i=1;i<ring.length;i++){const a=ring[i-1],b=ring[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<2.8)continue;
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,nx=Math.sign(area)*dz/len,nz=-Math.sign(area)*dx/len;let dist=Infinity;
  for(const road of roadIndex.near(x,z,60))for(const path of road.paths)for(let j=1;j<path.length;j++)dist=Math.min(dist,distanceToSegment([x,z],path[j-1],path[j]));
  faces.push({x,z,nx,nz,angle:Math.atan2(nx,nz),len,dist});
 }
 return faces.sort((a,b)=>a.dist-b.dist||b.len-a.len);
}
// Review arrival is a public sidewalk near a residential block, not a private address.
export function neighborhoodStops(world,markers){
 const results=[],used=[];
 for(const m of markers){
  if(!m.spawn)continue;
  const p=m.spawn,rows=world.buildingIndex.near(p.x,p.z,150).filter(b=>residentialKind(b));
  for(const b of rows){const faces=facadeFaces(b.polygons[0],world.roadIndex),f=faces[0];if(!f||!Number.isFinite(f.dist))continue;
   if(Math.hypot(f.x-p.x,f.z-p.z)>150||used.some(v=>Math.hypot(v.x-f.x,v.z-f.z)<200))continue;
   const spawn=world.spawn({point:[f.x+f.nx*3,f.z+f.nz*3]});if(!spawn||Math.hypot(spawn.x-f.x,spawn.z-f.z)>35)continue;
   const yaw=Math.atan2(spawn.x-f.x,spawn.z-f.z);used.push(f);results.push({id:'residential-review-'+(results.length+1),label:'Residential streets · review '+(results.length+1),spawn,yaw,status:'Public sidewalk; exterior architecture illustrative',review:true});
   if(results.length>=3)return results;
   break;
  }
 }
 return results;
}
