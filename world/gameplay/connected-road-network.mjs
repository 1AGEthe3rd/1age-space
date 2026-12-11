// Source node IDs, not proximity, establish junctions. No invented ramps.
export function buildRoadNetwork(ways){
 const edges=new Map(),out=new Map(),nodes=new Map();
 for(const w of ways){
  if(!w.id||!Array.isArray(w.nodes)||w.nodes.length<2||!['yes','no','-1'].includes(w.oneway))throw Error('Invalid directed source way');
  for(let i=1;i<w.nodes.length;i++){
   const a=w.nodes[i-1],b=w.nodes[i];
   if(!a.id||!b.id||a.id===b.id||![a.x,a.z,b.x,b.z].every(Number.isFinite))throw Error('Invalid source nodes');
   for(const n of [a,b]){const old=nodes.get(n.id);if(old&&(old.x!==n.x||old.z!==n.z))throw Error('Inconsistent source node coordinates');nodes.set(n.id,n);}
   const length=Math.hypot(b.x-a.x,b.z-a.z);if(!length)throw Error('Zero length');
   function add(from,to,reverse){const id=w.id+':'+i+':'+reverse;if(edges.has(id))throw Error('Duplicate edge');const e={id,from:from.id,to:to.id,length,way:w.id,bridge:!!w.bridge,layer:w.layer??null};edges.set(id,e);if(!out.has(e.from))out.set(e.from,[]);out.get(e.from).push(e);}
   if(w.oneway!=='-1')add(a,b,false);if(w.oneway!=='yes')add(b,a,true);
  }
 }
 function route(start,end){
  if(!nodes.has(start)||!nodes.has(end))return null;
  const distances=new Map([[start,0]]),prev=new Map(),pending=new Set([start]);
  while(pending.size){const u=[...pending].reduce((a,b)=>distances.get(a)<=distances.get(b)?a:b);pending.delete(u);if(u===end){const path=[];let v=end;while(v!==start){const e=prev.get(v);path.unshift(e);v=e.from;}return {edges:path,length:distances.get(end)};}
   for(const e of out.get(u)||[]){const d=distances.get(u)+e.length;if(d<(distances.get(e.to)??Infinity)){distances.set(e.to,d);prev.set(e.to,e);pending.add(e.to);}}
  }return null;
 }
 return {edges,route};
}
