import {project,paths} from './mlk-corridor-data.mjs';
export const source='https://www.portlandmaps.com/od/rest/services/COP_OpenData_Transportation/MapServer/1412/query';
export async function acquireCityStreets(fetchImpl=fetch){
 async function query(params){const url=new URL(source);for(const [k,v] of Object.entries({where:'1=1',...params}))url.searchParams.set(k,String(v));const r=await fetchImpl(url);if(!r.ok)throw Error('Street source HTTP '+r.status);const d=await r.json();if(d.error)throw Error(JSON.stringify(d.error));return d;}
 const {objectIds}=await query({f:'json',returnIdsOnly:true});
 if(!Array.isArray(objectIds)||!objectIds.length||new Set(objectIds).size!==objectIds.length)throw Error('Invalid street inventory');
 const {count}=await query({f:'json',returnCountOnly:true});if(count!==objectIds.length)throw Error('Inventory count mismatch');
 const roads=[],seen=new Set();
 for(let i=0;i<objectIds.length;i+=200){
 const ids=objectIds.slice(i,i+200),expected=new Set(ids);
 const page=await query({f:'geojson',objectIds:ids.join(','),outFields:'*',outSR:4326,returnGeometry:true});
 if(page.type!=='FeatureCollection'||page.features.length!==ids.length)throw Error('Incomplete street page '+i);
 for(const f of page.features){const p=f.properties,id=p.OBJECTID;if(!expected.has(id)||seen.has(id))throw Error('Unexpected street ID '+id);seen.add(id);
 const lines=paths(f.geometry);if(!lines.length||lines.some(l=>l.length<2))throw Error('Invalid street geometry '+id);
 roads.push({id,name:p.FULL_NAME||[p.PREFIX,p.STREETNAME,p.FTYPE,p.SUFFIX].filter(Boolean).join(' '),paths:lines,nodes:[p.PDX_F_NODE??null,p.PDX_T_NODE??null],levels:[p.F_ZLEV??null,p.T_ZLEV??null],structure:p.STRUC_TYPE??null,direction:p.DIRECTION??null,type:p.TYPE??null,classification:p.CFCC??null});
 }}
 if(seen.size!==count)throw Error('Missing street records');
 return {version:1,source,projection:'EPSG:32610',origin:[-122.66,45.55],scope:'Portland area geocoding layer; municipal boundary coverage not yet independently verified',count,roads};
}
