// Shared street spatial index; retain every source segment, including unnamed roads.
export function streetTiles(roads,size=256){
 if(!Number.isFinite(size)||size<=0)throw Error('Invalid tile size');
 const tiles=new Map();
 for(const road of roads)for(const line of road.paths)for(let i=1;i<line.length;i++){
 const a=line[i-1],b=line[i];if(![...a,...b].every(Number.isFinite))throw Error('Invalid street point');
 const segment={id:road.id,name:road.name,a,b,levels:road.levels,structure:road.structure};
 for(let x=Math.floor(Math.min(a[0],b[0])/size);x<=Math.floor(Math.max(a[0],b[0])/size);x++)for(let z=Math.floor(Math.min(a[1],b[1])/size);z<=Math.floor(Math.max(a[1],b[1])/size);z++){
 const key=x+','+z;if(!tiles.has(key))tiles.set(key,[]);tiles.get(key).push(segment);
 }}
 return tiles;
}
export function streetTopology(roads){
 const nodes=new Map(),unresolved=[];
 for(const r of roads){const [a,b]=r.nodes??[],[la,lb]=r.levels??[];
 if(!a||!b||la==null||lb==null){unresolved.push(r.id);continue;}
 const from=a+':'+la,to=b+':'+lb;
 for(const [key,other] of [[from,to],[to,from]]){if(!nodes.has(key))nodes.set(key,[]);nodes.get(key).push({id:r.id,to:other});}
 }
 const seen=new Set(),components=[];
 for(const key of nodes.keys()){if(seen.has(key))continue;const queue=[key];seen.add(key);const ids=new Set();for(let i=0;i<queue.length;i++)for(const edge of nodes.get(queue[i])){ids.add(edge.id);if(!seen.has(edge.to)){seen.add(edge.to);queue.push(edge.to);}}components.push({nodes:queue.length,roads:ids.size});}
 return {components:components.sort((a,b)=>b.roads-a.roads),unresolved};
}
