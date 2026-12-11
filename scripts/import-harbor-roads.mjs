// Explicit acquisition step; never replace checked-in geography on failure.
import {writeFile,mkdir} from 'node:fs/promises';
import {projectCoordinates} from '../hq2/geographic-anchors.mjs';
const bbox='38.765,-77.095,38.870,-76.965';
const query='[out:json][timeout:120];(way["highway"~"^(motorway|motorway_link|trunk|trunk_link|primary|primary_link|secondary|secondary_link|tertiary|tertiary_link|residential|service|unclassified)$"]('+bbox+'););out body;>;out skel qt;';
const endpoint='https://overpass-api.de/api/interpreter';
const response=await fetch(endpoint,{method:'POST',body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(180000)});
if(!response.ok)throw Error('Overpass HTTP '+response.status);
const raw=await response.json();if(raw.remark||!Array.isArray(raw.elements))throw Error('Incomplete source response');
const nodes=new Map(raw.elements.filter(e=>e.type==='node').map(n=>[n.id,n]));
const ways=[];
for(const w of raw.elements.filter(e=>e.type==='way')){
 const t=w.tags||{};if(['no','private'].includes(t.access)||['no','private'].includes(t.motor_vehicle)||['no','private'].includes(t.motorcar))continue;
 const direction=t.oneway??(t.highway==='motorway'||t.junction==='roundabout'?'yes':'no');if(!['yes','no','-1'].includes(direction))continue;
 if(!w.nodes.every(id=>nodes.has(id)))throw Error('Missing source node '+w.id);
 ways.push({id:w.id,oneway:direction,bridge:!!t.bridge&&t.bridge!=='no',layer:t.layer??null,tags:t,nodes:w.nodes.map(id=>{const n=nodes.get(id),[x,z]=projectCoordinates(n.lat,n.lon);return {id,x,z};})});
}
if(!ways.some(w=>w.bridge&&/I 495|I 95/.test(w.tags.ref||'')))throw Error('No source Beltway bridge ways');
await mkdir('harbor-road-review',{recursive:true});
await writeFile('harbor-road-review/source.json',JSON.stringify({source:endpoint,attribution:'© OpenStreetMap contributors, ODbL',bbox,sourceTimestamp:raw.osm3s?.timestamp_osm_base,ways},null,2));
console.log('Acquired '+ways.length+' source ways; turn restrictions and elevation not yet validated.');
