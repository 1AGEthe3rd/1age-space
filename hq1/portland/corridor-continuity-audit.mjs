// Review evidence only. Never use proximity candidates to create geometry or certify pedestrian routes.
export function continuityAudit(roads,network,{candidateRadius=30}={}){
 if(!Number.isFinite(candidateRadius)||candidateRadius<=0||candidateRadius>100)throw new Error('Invalid review radius');
 const components=network.networkMlkComponents.map(ids=>[...ids].sort((a,b)=>a-b)).sort((a,b)=>a[0]-b[0]);
 const group=new Map(components.flatMap((ids,i)=>ids.map(id=>[id,i+1])));
 const matched=new Set(network.joins.flatMap(j=>j.roadIds.map(id=>JSON.stringify([id,j.id.slice(5)]))));
 const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
 const endpoints=[],excluded=[];
 for(const r of roads.filter(r=>r.mlk)){
  if(!r.ground){excluded.push({roadId:r.id,reason:'not source-classified ground level'});continue;}
  const path=r.paths?.length===1?r.paths[0]:null;
  if(!path||path.length<2||!validPoint(path[0])||!validPoint(path.at(-1))){excluded.push({roadId:r.id,reason:'multipart or invalid endpoint geometry'});continue;}
  for(const [end,point,node] of [['from',path[0],r.nodes?.[0]],['to',path.at(-1),r.nodes?.[1]]]){
   const nodeKnown=(typeof node==='number'&&Number.isFinite(node))||(typeof node==='string'&&node.trim().length>0);
   endpoints.push({roadId:r.id,name:r.name??'',component:group.get(r.id)??null,end,point:[...point],node:nodeKnown?node:null,matched:nodeKnown&&matched.has(JSON.stringify([r.id,String(node)]))});
  }
 }
 endpoints.sort((a,b)=>a.roadId-b.roadId||a.end.localeCompare(b.end));
 excluded.sort((a,b)=>a.roadId-b.roadId);
 const cells=new Map(),key=(x,z)=>x+':'+z,cell=p=>p.map(v=>Math.floor(v/candidateRadius));
 const candidates=[];
 for(const a of endpoints){
  if(a.component===null)continue;
  const [x,z]=cell(a.point);
  for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++)for(const b of cells.get(key(i,j))??[]){
   if(a.component===b.component)continue;
   const meters=Math.hypot(a.point[0]-b.point[0],a.point[1]-b.point[1]);
   if(meters>candidateRadius)continue;
   candidates.push({a,b,meters:Math.round(meters*100)/100,reason:a.node===null||b.node===null?'missing source node':a.node===b.node?'same node, unresolved geometry or record':'different source node IDs',status:'review only; do not join'});
  }
  const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(a);
 }
 candidates.sort((a,b)=>a.meters-b.meters||a.a.roadId-b.a.roadId||a.b.roadId-b.b.roadId||a.a.end.localeCompare(b.a.end)||a.b.end.localeCompare(b.b.end));
 return {version:1,coordinateSpace:'corridor-local projected meters',candidateRadius,components:components.map((roadIds,i)=>({id:i+1,roadIds})),endpoints,excluded,discordantNodes:network.unresolved,missingRoadIds:network.missing,candidates,status:'MLK endpoint proximity review only; not surveyed road or pedestrian continuity; no geometry changed'};
}

// Trace excluded source centerlines by endpoint identity and geometry only.
// This is not evidence of a traversable grade transition; never generate a mesh from this report.
export function excludedGradeAudit(roads,network,{tolerance=.5}={}){
 const groups=new Map(network.networkMlkComponents.flatMap((ids,i)=>ids.map(id=>[id,i+1])));
 const nodes=new Map(), valid=n=>typeof n==='number'?Number.isFinite(n):typeof n==='string'&&n.trim().length>0;
 const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
 const entries=r=>{const p=r.paths?.length===1?r.paths[0]:null;if(!p||p.length<2||!point(p[0])||!point(p.at(-1)))return [];return [[r.nodes?.[0],p[0]],[r.nodes?.[1],p.at(-1)]].filter(([n])=>valid(n));};
 for(const r of roads.filter(r=>r.ground===true&&groups.has(r.id)))for(const [node,p] of entries(r)){
  if(!nodes.has(node))nodes.set(node,[]);nodes.get(node).push({roadId:r.id,group:groups.get(r.id),point:p});
 }
 const excluded=roads.filter(r=>r.ground!==true&&r.mlk).map(r=>{
  const contacts=[];for(const [node,p] of entries(r))for(const g of nodes.get(node)??[]){
   const gap=Math.hypot(p[0]-g.point[0],p[1]-g.point[1]);if(gap<=tolerance)contacts.push({node,roadId:g.roadId,group:g.group,point:p,gapMeters:gap});
  }
  const componentIds=[...new Set(contacts.map(c=>c.group))].sort((a,b)=>a-b);
  return {roadId:r.id,name:r.name??'',structure:r.structure??null,levels:r.levels??[null,null],contacts,componentIds,status:'excluded from flat model; elevation and access unverified'};
 }).sort((a,b)=>a.roadId-b.roadId);
 return {excluded,possibleMultiGroupRecords:excluded.filter(r=>r.componentIds.length>1).map(r=>r.roadId),status:'source endpoint contacts only; not a grade transition or pedestrian route'};
}
