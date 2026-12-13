import {polygons} from './mlk-corridor-data.mjs';
export async function acquireVenueFootprints(anchors,fetchImpl=fetch){
 const source='https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer/48/query';
 const venues=[];
 for(const anchor of anchors.venues){
  const url=new URL(source);
  const where="BLDG_ID = '"+anchor.buildingId.replaceAll("'","''")+"'";
  for(const [k,v] of Object.entries({where,outFields:'OBJECTID,BLDG_ID,BLDG_STAT,AVG_HEIGHT',outSR:4326,returnGeometry:true,f:'geojson'}))url.searchParams.set(k,String(v));
  const response=await fetchImpl(url);if(!response.ok)throw Error('Footprint HTTP '+response.status);
  const data=await response.json();
  if(data.error||data.exceededTransferLimit||!Array.isArray(data.features)||!data.features.length)throw Error('Missing exact footprint for '+anchor.id);
  const footprints=data.features.map(f=>{if(f.properties.BLDG_ID!==anchor.buildingId)throw Error('Building ID mismatch');return {id:f.properties.OBJECTID,status:f.properties.BLDG_STAT,height:f.properties.AVG_HEIGHT,polygons:polygons(f.geometry)};});
  venues.push({...anchor,footprints});
 }
 return {source,projection:anchors.projection,origin:anchors.origin,venues,status:'Municipal footprints; door positions require review'};
}
