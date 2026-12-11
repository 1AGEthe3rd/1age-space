// Transition between independent coordinate systems. NNB has no surveyed Portland
// building address. openHAUS is an existing public source-address reference, NOT NNB.
export const corridorReference=Object.freeze({id:'openhaus',label:'openHAUS area',legacyVenue:'hq1-nnb-gym'});
export function corridorFromNNB(search=''){
 const p=new URLSearchParams(search),out=new URLSearchParams({place:corridorReference.id,from:'nnb-neighborhood'});
 for(const key of ['cinema','avatar','headwear','lookSensitivity'])if(p.has(key))out.set(key,p.get(key));
 return 'portland/mlk-corridor.html?'+out;
}
export function corridorReturn(search=''){
 const p=new URLSearchParams(search),out=new URLSearchParams({return:corridorReference.legacyVenue});
 for(const key of ['cinema','avatar','headwear','lookSensitivity'])if(p.has(key))out.set(key,p.get(key));
 return '../?'+out;
}
export function corridorTopology(roads){
 const groups=new Map(),parents=new Map(),unknown=[];
 const valid=n=>(typeof n==='number'&&Number.isFinite(n))||(typeof n==='string'&&n.trim().length>0);
 function root(n){if(!parents.has(n))parents.set(n,n);let r=n;while(parents.get(r)!==r)r=parents.get(r);while(parents.get(n)!==n){const next=parents.get(n);parents.set(n,r);n=next;}return r;}
 const ground=roads.filter(r=>r.mlk&&r.ground);
 for(const r of ground){const [a,b]=r.nodes??[];if(!valid(a)||!valid(b)){unknown.push(r.id);continue;}parents.set(root(a),root(b));}
 for(const r of ground){const [a,b]=r.nodes??[];if(!valid(a)||!valid(b))continue;const key=root(a);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
 const length=r=>r.paths.reduce((total,p)=>total+p.slice(1).reduce((n,v,i)=>n+Math.hypot(v[0]-p[i][0],v[1]-p[i][1]),0),0);
 const components=[...groups.values()].map(rows=>{
  const pts=rows.flatMap(r=>r.paths.flat()),ends=new Map();
  for(const r of rows){for(const n of r.nodes)ends.set(n,(ends.get(n)??0)+1);}
  return {roadIds:rows.map(r=>r.id).sort((a,b)=>a-b),meters:Math.round(rows.reduce((n,r)=>n+length(r),0)),north:Math.min(...pts.map(p=>p[1])),south:Math.max(...pts.map(p=>p[1])),terminalNodes:[...ends].filter(([,n])=>n===1).map(([id])=>id)};
 }).sort((a,b)=>a.south-b.south||a.roadIds[0]-b.roadIds[0]);
 return {components,unknownNodeRoadIds:unknown,nonGroundRoadIds:roads.filter(r=>r.mlk&&!r.ground).map(r=>r.id),status:'road centerline topology only; no pedestrian crossing or elevation continuity established'};
}
