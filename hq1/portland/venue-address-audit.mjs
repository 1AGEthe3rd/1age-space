import {project} from './mlk-corridor-data.mjs';
const primary='https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer/1272/query';
const secondary='https://portlandmaps.com/arcgis/rest/services/Public/BDS_Address/FeatureServer/0/query';
export async function auditVenueAddresses(fetchImpl=fetch){
 async function query(url,where,fields){const p=new URLSearchParams({where,outFields:fields,outSR:'4326',returnGeometry:'true',f:'geojson'});const r=await fetchImpl(url+'?'+p);if(!r.ok)throw Error('Address query HTTP '+r.status);const j=await r.json();if(j.error||!Array.isArray(j.features)||j.exceededTransferLimit)throw Error('Incomplete address response');return j.features;}
 const result=[];
 for(const number of [5601,2021]){
 const a=await query(primary,"ADDRESS_NUMBER = "+number+" AND STREET_PREFIX_DIRECTION = 'NE' AND UPPER(STREET_NAME) LIKE 'MARTIN LUTHER KING%'","ADDRESS_ID,ADDRESS_FULL,BUILDING_ID,IS_MAIN_ADDRESS,UNIT");
 let b=[],secondaryError=null;try{b=await query(secondary,"ADDRESS_NUMBER = "+number+" AND PREFIX = 'NE' AND UPPER(STREETNAME) LIKE 'MARTIN LUTHER KING%'","ADDRESS_FULL,BLDG_ID,UNIT");}catch(e){secondaryError=String(e.message);}
 const matches=a.filter(f=>f.geometry?.type==='Point').map(f=>{const p=project(f.geometry.coordinates);const key=v=>String(v??'').toUpperCase().replace(/[^A-Z0-9]/g,'');const candidates=b.filter(g=>g.geometry?.type==='Point'&&key(g.properties.ADDRESS_FULL)===key(f.properties.ADDRESS_FULL)&&key(g.properties.UNIT)===key(f.properties.UNIT));const other=candidates.length===1?candidates[0]:null;const q=other?project(other.geometry.coordinates):null;return {address:f.properties,coordinates:f.geometry.coordinates,point:p,secondary:other?.properties??null,secondaryCandidates:candidates.length,differenceMeters:q?Math.hypot(p[0]-q[0],p[1]-q[1]):null};});
 result.push({number,primaryCount:a.length,secondaryCount:b.length,secondaryError,matches});
 }return {sources:[primary,secondary],venues:result};
}
