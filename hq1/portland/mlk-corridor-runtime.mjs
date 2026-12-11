import {corridorJoins,joinRing} from './corridor-joins.mjs';
// Flat source-coordinate walking engine. No unverified bridge/rail joins or surveyed entrance claims.
import {distanceToSegment} from './mlk-corridor-data.mjs';
export function pointInRing([x,z],ring){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
export function pointInPolygon(p,poly){return pointInRing(p,poly[0])&&!poly.slice(1).some(r=>pointInRing(p,r));}
export function makeSpatialIndex(records,points,{size=80}={}){
 const cells=new Map(),key=(x,z)=>Math.floor(x/size)+':'+Math.floor(z/size);
 for(const record of records){const ps=points(record);if(!ps.length)continue;const xs=ps.map(p=>p[0]),zs=ps.map(p=>p[1]);
  const l=Math.floor(Math.min(...xs)/size),r=Math.floor(Math.max(...xs)/size),t=Math.floor(Math.min(...zs)/size),b=Math.floor(Math.max(...zs)/size);
  if((r-l+1)*(b-t+1)>5000)throw Error('Oversized spatial feature');
  for(let x=l;x<=r;x++)for(let z=t;z<=b;z++){const k=x+':'+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(record);}
 }
 return {near(x,z,radius=0){const found=new Set();for(let i=Math.floor((x-radius)/size);i<=Math.floor((x+radius)/size);i++)for(let j=Math.floor((z-radius)/size);j<=Math.floor((z+radius)/size);j++)for(const v of cells.get(i+':'+j)??[])found.add(v);return [...found];},cellSize:size};
}
// Visual preview thickness, not a surveyed curb or ADA grade.
export const sidewalkPreview={base:.025,top:.125};
export function walkEyeHeight(previous,surface,dt){
 const target=1.75+(surface==='source sidewalk'?sidewalkPreview.top:surface==='approximate street surface'?.03:0);
 if(!Number.isFinite(previous))return target;
 return previous+(target-previous)*(1-Math.exp(-12*Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0))));
}
export const groundRoadWidth=r=>r.mlk?12:6; // explicitly illustrative, not surveyed lane width.

// Source line previews only: never infer stripes, width, crossing permissions or grade.
// Subdivide to exclude uncovered ground and sidewalks; retain runs along the exact source line.
export function crossingPreviewSegments(record,surface){
 const result=[];
 for(const path of record.paths??[])for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i];
  if(!Array.isArray(a)||!Array.isArray(b)||a.length!==2||b.length!==2||![...a,...b].every(Number.isFinite))continue;
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.05||len>1000)continue;
  const n=Math.ceil(len/.25),at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];let start=null;
  for(let k=0;k<n;k++){
   const p=at(k/n),q=at((k+1)/n),mid=at((k+.5)/n);
   const ok=[p,mid,q].every(v=>surface(...v)==='approximate street surface');
   if(ok&&start===null)start=k;
   if(start!==null&&(!ok||k===n-1)){const end=ok?k+1:k;result.push([at(start/n),at(end/n)]);start=null;}
  }
 }
 return result;
}

// Wayfinding sign previews use actual intersecting street names, not a surveyed pole location.
export function junctionWayfinding(roads,network,surface,clear){
 const byId=new Map(roads.map(r=>[r.id,r])),out=[];
 for(const j of network.joins.filter(j=>j.mlk)){
  const connected=j.roadIds.map(id=>byId.get(id)).filter(Boolean),main=connected.find(r=>r.mlk&&r.name?.trim()),cross=connected.find(r=>!r.mlk&&r.name?.trim()&&r.name!==main?.name);
  if(!main||!cross)continue;
  let point=null;
  for(let d=4;d<=14&&!point;d+=2)for(let i=0;i<16;i++){const a=i*Math.PI/8,p=[j.point[0]+Math.cos(a)*d,j.point[1]+Math.sin(a)*d];if(clear(...p)&&surface(...p)==='source sidewalk'){point=p;break;}}
  if(point)out.push({id:j.id,point,names:[main.name,cross.name],junction:j.point,status:'illustrative wayfinding sign; actual pole location unknown'});
 }
 return out;
}
// Independent demonstration cycle only: not a live or surveyed Portland signal plan.
// No movement permissions or traffic routing are derived from these phases.
export function simulatedSignalPhase(seconds){
 const t=Number.isFinite(seconds)?((seconds%30)+30)%30:0;
 if(t<12)return {vehicle:'green',pedestrian:'wait'};
 if(t<15)return {vehicle:'amber',pedestrian:'wait'};
 if(t<17)return {vehicle:'red',pedestrian:'wait'};
 if(t<25)return {vehicle:'red',pedestrian:'walk'};
 return {vehicle:'red',pedestrian:'wait'};
}
// Inventory points are not verified pole positions. Find a bounded clear sidewalk
// preview location near each point; skip assets for which none is available.
export function signalPreviewSites(records,surface,clear){
 const out=[];
 for(const r of records??[]){
  if(!Array.isArray(r.point)||r.point.length!==2||!r.point.every(Number.isFinite)||!['intersection','pedestrian'].includes(r.type))continue;
  let point=null;
  for(let d=2;d<=14&&!point;d+=1)for(let i=0;i<16;i++){
   const angle=i*Math.PI/8,p=[r.point[0]+Math.cos(angle)*d,r.point[1]+Math.sin(angle)*d];
   if(clear(...p)&&surface(...p)==='source sidewalk'&&out.every(v=>Math.hypot(p[0]-v.point[0],p[1]-v.point[1])>=1)){point=p;break;}
  }
  if(point)out.push({id:r.id,type:r.type,point,sourcePoint:r.point,status:'simulated signal display; pole location and real timing unverified'});
 }
 return out;
}
export function rampInventoryPreviews(records,surface,clear){
 return (records??[]).filter(r=>Array.isArray(r.point)&&r.point.length===2&&r.point.every(Number.isFinite)&&clear(...r.point)&&surface(...r.point)==='source sidewalk').map(r=>({id:r.id,point:r.point,status:'inventory marker only; ramp slope and accessibility unverified'}));
}


// Use exact inventory positions only. Unknown mounting hardware is preview scenery;
// no source asset is relocated onto a road or into a building.
export function streetlightPreviewSites(records,surface,clear){
 return (records??[]).filter(r=>Array.isArray(r.point)&&r.point.length===2&&r.point.every(Number.isFinite)&&clear(...r.point)&&surface(...r.point)==='source sidewalk').map(r=>({id:r.id,point:r.point,status:'illustrative fixture at inventory point'}));
}
export function nearbyLightSites(sites,position,{limit=4,radius=45}={}){
 if(!Number.isFinite(position?.x)||!Number.isFinite(position?.z))return [];
 return sites.map(r=>({r,d:Math.hypot(r.point[0]-position.x,r.point[1]-position.z)})).filter(v=>v.d<=radius).sort((a,b)=>a.d-b.d||String(a.r.id).localeCompare(String(b.r.id))).slice(0,limit).map(v=>v.r);
}
export function corridorLighting(mode){
 return mode==='night'?{mode:'night',sky:'#101d30',hemisphere:.42,sun:.08,local:60,emissive:2.8}:{mode:'day',sky:'#becdd4',hemisphere:2.15,sun:2.4,local:0,emissive:0};
}

export function corridorRuntime(bundle){
 if(bundle?.type!=='HQ1MLKGeographicCorridor'||bundle.version!==1||bundle.projection!=='EPSG:32610'||!bundle.roads?.length||!bundle.buildings?.length||!bundle.sidewalks?.length)throw Error('Complete source corridor bundle required');
 const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
 if(![bundle.bounds?.minX,bundle.bounds?.maxX,bundle.bounds?.minZ,bundle.bounds?.maxZ].every(Number.isFinite))throw Error('Invalid world bounds');
 const roads=bundle.roads.filter(r=>r.ground===true),buildings=bundle.buildings,sidewalks=bundle.sidewalks;
 if(!roads.length||roads.some(r=>!r.paths.every(p=>p.length>=2&&p.every(valid)))||[...buildings,...sidewalks].some(r=>!r.polygons.every(p=>p.length&&p.every(r=>r.length>=4&&r.every(valid)))))throw Error('Invalid source geometry');
 const buildingIndex=makeSpatialIndex(buildings,b=>b.polygons.flat(2)),walkIndex=makeSpatialIndex(sidewalks,b=>b.polygons.flat(2)),roadIndex=makeSpatialIndex(roads,r=>r.paths.flat());
 const bounds=bundle.bounds,network=corridorJoins(bundle.roads),junctionIndex=makeSpatialIndex(network.joins,j=>[[j.point[0]-j.radius,j.point[1]-j.radius],[j.point[0]+j.radius,j.point[1]+j.radius]]);
 function blocked(x,z){return buildingIndex.near(x,z,1).some(b=>b.polygons.some(p=>pointInPolygon([x,z],p)||p.some(r=>r.slice(1).some((v,i)=>distanceToSegment([x,z],r[i],v)<.32))));}
 function surface(x,z){if(walkIndex.near(x,z,1).some(b=>b.polygons.some(p=>pointInPolygon([x,z],p))))return 'source sidewalk';if(roadIndex.near(x,z,10).some(r=>r.paths.some(p=>p.slice(1).some((v,i)=>distanceToSegment([x,z],p[i],v)<=groundRoadWidth(r)/2))))return 'approximate street surface';if(junctionIndex.near(x,z,6).some(j=>Math.hypot(x-j.point[0],z-j.point[1])<=j.radius))return 'approximate street surface';return 'unverified ground';}
 function clear(x,z){return x>=bounds.minX&&x<=bounds.maxX&&z>=bounds.minZ&&z<=bounds.maxZ&&!blocked(x,z);}
 function step(p,dx,dz){if(![p.x,p.z,dx,dz].every(Number.isFinite)||Math.hypot(dx,dz)>1)return p;let {x,z}=p;const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.1));for(let i=0;i<count;i++){const nx=x+dx/count,nz=z+dz/count;if(clear(nx,z))x=nx;if(clear(x,nz))z=nz;}return {x,z};}
 function spawn(marker){const p=marker?.point;if(!valid(p))return null;for(let d=0;d<=80;d+=.75){for(let i=0;i<24;i++){const a=i*Math.PI/12,x=p[0]+d*Math.cos(a),z=p[1]+d*Math.sin(a);if(clear(x,z)&&surface(x,z)==='source sidewalk')return {x,z};}}return null;}
 const crossingPreviews=(bundle.crosswalks??[]).map(r=>({...r,segments:crossingPreviewSegments(r,surface)})).filter(r=>r.segments.length);
 const crossingIndex=makeSpatialIndex(crossingPreviews,r=>r.segments.flat());
 const wayfinding=junctionWayfinding(roads,network,surface,clear),wayfindingIndex=makeSpatialIndex(wayfinding,r=>[r.point]);
 const signalSites=signalPreviewSites(bundle.signals,surface,clear),signalIndex=makeSpatialIndex(signalSites,r=>[r.point]);
 const rampPreviews=rampInventoryPreviews(bundle.ramps,surface,clear),rampIndex=makeSpatialIndex(rampPreviews,r=>[r.point]);
 const streetlightSites=streetlightPreviewSites(bundle.streetlights,surface,clear),streetlightIndex=makeSpatialIndex(streetlightSites,r=>[r.point]);
 return {roads,buildings,sidewalks,bounds,buildingIndex,walkIndex,roadIndex,junctionIndex,network,crossingPreviews,crossingIndex,wayfinding,wayfindingIndex,signalSites,signalIndex,rampPreviews,rampIndex,streetlightSites,streetlightIndex,clear,step,surface,spawn};
}
export function corridorMapLayer(bundle){return {roads:[...bundle.roads.filter(r=>r.ground).flatMap(r=>r.paths.map(points=>({kind:r.mlk?'primary':'residential',points,width:groundRoadWidth(r),preview:true}))),...(bundle.crosswalks??[]).flatMap(r=>r.paths.map(points=>({kind:'crosswalk',points,width:1.5,preview:true})))],polygons:[...bundle.buildings.flatMap(b=>b.polygons.map(rings=>({kind:'building',rings}))),...bundle.sidewalks.flatMap(b=>b.polygons.map(rings=>({kind:'sidewalk',rings}))),...corridorJoins(bundle.roads).joins.map(j=>({kind:'junction',rings:[joinRing(j)]}))],markers:[...bundle.markers.map(m=>({point:m.point,label:m.label})),...(bundle.signals??[]).map(r=>({point:r.point,label:r.type==='pedestrian'?'Pedestrian signal inventory':'Traffic signal inventory',kind:'signal'})),...(bundle.ramps??[]).map(r=>({point:r.point,label:'Curb ramp inventory',kind:'ramp'}))]};}
