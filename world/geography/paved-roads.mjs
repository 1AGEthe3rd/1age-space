// Build once. The same measured widths drive road meshes and lateral clearance.
export function pavedSegments(roads){
 return roads.flatMap(({path,width,id})=>{
  if(!Number.isFinite(width)||width<=0||path.length<2)throw Error('Invalid pavement '+id);
  return path.slice(1).flatMap((b,i)=>{
   const a=path[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
   if(!Number.isFinite(length))throw Error('Invalid pavement coordinate');
   return length?[{a,b,width,ux:dx/length,uz:dz/length,length}]:[];
  });
 });
}
export function onPavement(segments,x,z,margin=0){
 return segments.some(({a,width,ux,uz,length})=>{
  const dx=x-a[0],dz=z-a[1],along=dx*ux+dz*uz;
  return along>=0&&along<=length&&Math.abs(dx*uz-dz*ux)<=width/2-margin;
 });
}
