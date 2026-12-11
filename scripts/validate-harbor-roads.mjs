import {readFile,writeFile} from 'node:fs/promises';
import {buildRoadNetwork} from '../world/gameplay/connected-road-network.mjs';
import {anchorPoint} from '../hq2/geographic-anchors.mjs';
const source=JSON.parse(await readFile('harbor-road-review/source.json','utf8'));
const graph=buildRoadNetwork(source.ways);
const nodes=new Map(source.ways.flatMap(w=>w.nodes.map(n=>[n.id,n])));
const nearest=(point)=>[...nodes.values()].map(n=>({id:n.id,distance:Math.hypot(n.x-point[0],n.z-point[1])})).sort((a,b)=>a.distance-b.distance).slice(0,5);
const anchors=['old-town-alexandria','woodrow-wilson-bridge','mgm-national-harbor','national-harbor','harbor-tanger'];
const candidates=Object.fromEntries(anchors.map(id=>[id,nearest(anchorPoint(id))]));
// Select corridor endpoints from source tags, not fabricated coordinates.
for(const [id,pattern,axis,sign] of [['dc-i295',/I[ -]?295/i,'z',-1],['southern-md210',/MD[ -]?210/i,'z',1],['eastern-beltway',/I[ -]?(495|95)/i,'x',1],['western-beltway',/I[ -]?(495|95)/i,'x',-1]]){
 const matches=source.ways.filter(w=>pattern.test(w.tags?.ref||'')&&w.tags?.highway==='motorway'||id==='southern-md210'&&pattern.test(w.tags?.ref||''));
 const ns=[...new Map(matches.flatMap(w=>w.nodes.map(n=>[n.id,n]))).values()].sort((a,b)=>sign*(b[axis]-a[axis]));
 candidates[id]=ns.slice(0,5).map(n=>({id:n.id,distance:null}));
}
const pairs=[['old-town-alexandria','mgm-national-harbor'],['mgm-national-harbor','old-town-alexandria'],['mgm-national-harbor','national-harbor'],['national-harbor','mgm-national-harbor'],['mgm-national-harbor','harbor-tanger']];
for(const id of ['dc-i295','southern-md210','eastern-beltway','western-beltway'])pairs.push([id,'mgm-national-harbor'],['mgm-national-harbor',id]);
const routes=pairs.map(([from,to])=>{const a=candidates[from][0],b=candidates[to][0];if(!a||!b)return {from,to,connected:false,reason:'Source corridor missing'};const route=graph.route(a.id,b.id);return {from,to,anchorOffsets:[a.distance,b.distance],connected:!!route,length:route?.length??null,bridgeEdges:route?.edges.filter(e=>e.bridge).length??0,ways:route?[...new Set(route.edges.map(e=>e.way))]:[]};});
await writeFile('harbor-road-review/connectivity.json',JSON.stringify({sourceTimestamp:source.sourceTimestamp,edgeCount:graph.edges.size,candidates,routes,limitations:['Nearest source node is not a verified entrance','Turn restrictions and elevation not validated','No playable routes authorized']},null,2));
console.log(JSON.stringify(routes,null,2));
