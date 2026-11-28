// Bounded geographic scene compilation. WGS84 lon/lat -> local metres, north = -z.
// The source footprint IDs remain intact; all heights in this prototype are illustrative.
const R=6378137, RAD=Math.PI/180, MAX_FEATURES=200, MAX_POINTS=30000;
export const illustrativeHeight=3;
export function projectAround(lon,lat){
 if(!Number.isFinite(lon)||!Number.isFinite(lat)||Math.abs(lon)>180||Math.abs(lat)>=85)throw Error('Invalid origin');
 const scale=R*RAD, east=scale*Math.cos(lat*RAD);
 return p=>{
  if(!Array.isArray(p)||p.length<2||!Number.isFinite(p[0])||!Number.isFinite(p[1])||Math.abs(p[0])>180||Math.abs(p[1])>90)throw Error('Invalid coordinate');
  return [(p[0]-lon)*east,(lat-p[1])*scale];
 };
}
function bbox(points){return {minX:Math.min(...points.map(p=>p[0])),maxX:Math.max(...points.map(p=>p[0])),minZ:Math.min(...points.map(p=>p[1])),maxZ:Math.max(...points.map(p=>p[1]))};}
function intersects(a,b){return a.minX<=b.maxX&&a.maxX>=b.minX&&a.minZ<=b.maxZ&&a.maxZ>=b.minZ;}
function validBox(b){return b&&[b.minX,b.maxX,b.minZ,b.maxZ].every(Number.isFinite)&&b.minX<b.maxX&&b.minZ<b.maxZ;}
function ringArea(r){let area=0;for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];area+=a[0]*b[1]-b[0]*a[1];}return area/2;}
export function compileFootprintTile(tile,{protectedAreas=[]}={}){
 if(tile?.type!=='FeatureCollection'||!Array.isArray(tile.features)||tile.features.length>MAX_FEATURES)throw Error('Invalid or oversized tile');
 const b=tile.bbox;
 if(!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite)||b[0]>=b[2]||b[1]>=b[3]||b[2]-b[0]>.025||b[3]-b[1]>.025||b[0]<-180||b[2]>180||b[1]<=-85||b[3]>=85)throw Error('Invalid local tile extent');
 if(!Array.isArray(protectedAreas)||protectedAreas.some(a=>!validBox(a)))throw Error('Invalid protected areas');
 const origin=[(b[0]+b[2])/2,(b[1]+b[3])/2],project=projectAround(...origin);
 const regionBounds=bbox([project([b[0],b[1]]),project([b[2],b[3]])]);
 const ids=new Set(),buildings=[];let points=0,suppressed=0;
 for(const f of tile.features){
  if(f?.type!=='Feature'||typeof f.id!=='string'||!f.id||f.id.length>128||ids.has(f.id))throw Error('Invalid or duplicate building ID');
  ids.add(f.id);
  const g=f.geometry,raw=g?.type==='Polygon'?[g.coordinates]:g?.type==='MultiPolygon'?g.coordinates:null;
  if(!Array.isArray(raw)||!raw.length)throw Error('Unsupported geometry');
  const polygons=raw.map(poly=>{
   if(!Array.isArray(poly)||!poly.length)throw Error('Missing polygon');
   return poly.map(ring=>{
    if(!Array.isArray(ring)||ring.length<4||ring.length>5000)throw Error('Invalid ring');
    points+=ring.length;if(points>MAX_POINTS)throw Error('Tile vertex budget exceeded');
    const first=ring[0],last=ring[ring.length-1];
    if(!Array.isArray(first)||!Array.isArray(last)||first[0]!==last[0]||first[1]!==last[1])throw Error('Unclosed ring');
    const local=ring.slice(0,-1).map(project);
    if(Math.abs(ringArea(local))<.01)throw Error('Degenerate footprint');
    return local;
   });
  });
  const bounds=bbox(polygons.flat(2));
  // RTree float precision can include footprints just outside the exact bbox.
  const tolerance=2,queryBounds={minX:regionBounds.minX-tolerance,maxX:regionBounds.maxX+tolerance,minZ:regionBounds.minZ-tolerance,maxZ:regionBounds.maxZ+tolerance};
  if(!intersects(bounds,queryBounds)||bounds.minX<regionBounds.minX-250||bounds.maxX>regionBounds.maxX+250||bounds.minZ<regionBounds.minZ-250||bounds.maxZ>regionBounds.maxZ+250)throw Error('Footprint outside supported extent');
  // Suppress the entire footprint when it overlaps a protected handcrafted zone.
  if(protectedAreas.some(a=>intersects(a,bounds))){suppressed++;continue;}
  buildings.push({id:f.id,polygons,bounds,height:illustrativeHeight,representation:'illustrative-exterior'});
 }
 const bounds=bbox([[regionBounds.minX,regionBounds.minZ],[regionBounds.maxX,regionBounds.maxZ],...buildings.flatMap(v=>[[v.bounds.minX,v.bounds.minZ],[v.bounds.maxX,v.bounds.maxZ]])]);
 return {origin,bounds,buildings,suppressed,sourceCount:tile.features.length,completeCoverage:false};
}
function containsRing(r,x,z){
 let inside=false;for(let i=0,j=r.length-1;i<r.length;j=i++){
  const a=r[i],b=r[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 }return inside;
}
function edgeDistance(p,q,x,z){const dx=q[0]-p[0],dz=q[1]-p[1],l=dx*dx+dz*dz;const t=l?Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/l)):0;return Math.hypot(x-p[0]-t*dx,z-p[1]-t*dz);}
export function canWalk(scene,x,z,radius=.35){
 const b=scene.bounds;if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(radius)||radius<0||x-radius<b.minX||x+radius>b.maxX||z-radius<b.minZ||z+radius>b.maxZ)return false;
 for(const f of scene.buildings){
  const b=f.bounds;if(x<b.minX-radius||x>b.maxX+radius||z<b.minZ-radius||z>b.maxZ+radius)continue;
  for(const poly of f.polygons){
   if(containsRing(poly[0],x,z)&&!poly.slice(1).some(r=>containsRing(r,x,z)))return false;
   if(poly.some(r=>r.some((p,i)=>edgeDistance(p,r[(i+1)%r.length],x,z)<=radius)))return false;
  }
 }return true;
}
export function findSpawn(scene){
 const b=scene.bounds,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;
 for(let d=0;d<=Math.max(b.maxX-b.minX,b.maxZ-b.minZ);d+=5){
  for(const [dx,dz] of [[0,0],[d,0],[-d,0],[0,d],[0,-d],[d,d],[-d,-d],[d,-d],[-d,d]]){
   if(canWalk(scene,cx+dx,cz+dz,1))return {x:cx+dx,z:cz+dz};
  }
 }
 throw Error('No safe spawn in bounded tile');
}
export function stepWalk(scene,pos,dx,dz){
 if(!canWalk(scene,pos.x,pos.z)||!Number.isFinite(dx)||!Number.isFinite(dz))return {...pos};
 const len=Math.hypot(dx,dz),s=len>.2?.2/len:1;
 const x=pos.x+dx*s,z=pos.z+dz*s,nx=canWalk(scene,x,pos.z)?x:pos.x;
 return {x:nx,z:canWalk(scene,nx,z)?z:pos.z};
}
