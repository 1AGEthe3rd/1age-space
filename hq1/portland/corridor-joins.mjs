// Ground-level joins only: same source node AND coincident geometry.
// A connection through adjacent roads is not proof of a pedestrian route.
export function corridorJoins(roads,{tolerance=.50}={}){
 const usable=roads.filter(r=>r.ground===true),byNode=new Map(),parent=new Map();
 const valid=n=>typeof n==='number'?Number.isFinite(n):typeof n==='string'&&n.trim().length>0;
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function root(n){if(!parent.has(n))parent.set(n,n);while(parent.get(n)!==n){parent.set(n,parent.get(parent.get(n)));n=parent.get(n);}return n;}
 const union=(a,b)=>parent.set(root(a),root(b));
 const unresolved=[],joins=[],missing=[];
 for(const r of usable){
  root(r.id);
  // Multipart lines need endpoint-to-node evidence before physical joining.
  const [a,b]=r.nodes??[],path=r.paths?.length===1?r.paths[0]:null;
  if(!valid(a)||!valid(b)||!path||path.length<2||a===b){missing.push(r.id);continue;}
  for(const [node,point] of [[a,path[0]],[b,path.at(-1)]]){
   if(!byNode.has(node))byNode.set(node,[]);byNode.get(node).push({id:r.id,point,mlk:r.mlk===true,width:r.mlk?12:6});
  }
 }
 for(const [node,entries] of byNode){
  if(entries.length<2)continue;
  // Refuse the entire cluster if a source node has discordant endpoints.
  let maxGap=0;for(const a of entries)for(const b of entries)maxGap=Math.max(maxGap,distance(a.point,b.point));
  if(maxGap>tolerance){unresolved.push({node,roadIds:entries.map(e=>e.id),maxGap:Math.round(maxGap*100)/100});continue;}
  const ids=[...new Set(entries.map(e=>e.id))];if(ids.length<2)continue;
  for(const id of ids.slice(1))union(ids[0],id);
  const point=entries.reduce((p,e)=>[p[0]+e.point[0]/entries.length,p[1]+e.point[1]/entries.length],[0,0]);
  joins.push({id:'node-'+node,point,roadIds:ids,radius:Math.min(...entries.map(e=>e.width))/2,mlk:entries.some(e=>e.mlk),maxGap});
 }
 const mlkComponents=new Map();for(const r of usable.filter(r=>r.mlk)){const k=root(r.id);if(!mlkComponents.has(k))mlkComponents.set(k,[]);mlkComponents.get(k).push(r.id);}
 return {joins,unresolved,missing,networkMlkComponents:[...mlkComponents.values()],status:'at-grade centerline connectivity; no verified pedestrian routing'};
}
export function joinRing(join,steps=20){
 const [x,z]=join.point;return Array.from({length:steps+1},(_,i)=>{const angle=(i%steps)*2*Math.PI/steps;return [x+Math.cos(angle)*join.radius,z+Math.sin(angle)*join.radius];});
}

// Fill only the inside-record bend footprint implied by existing preview widths.
// No endpoint extensions or joins between independent source records.
export function roadBends(road,width){
 if(road.ground!==true||!Number.isFinite(width)||width<=0)return [];
 const result=[];
 for(const path of road.paths??[])for(let i=1;i<path.length-1;i++){
  const a=path[i-1],b=path[i],c=path[i+1],u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]];
  const l=Math.hypot(...u),m=Math.hypot(...v);if(l<.05||m<.05)continue;
  const cos=(u[0]*v[0]+u[1]*v[1])/(l*m);if(cos>.9999)continue;
  result.push({point:b,radius:width/2});
 }
 return result;
}
