import {commercialEvidence,cartPods,reviewed} from './mlk-commercial.mjs';
// HQ1 geographic corridor: official local-metric geometry, independent of compressed HQ1.
import {lonLatToUtm10N} from '../roads/portland/coordinate-transform.mjs';
import {mlkBusinesses} from './mlk-directory.mjs';
import {sourceHeight,classifyUse} from './residential-geography.mjs';
import {PORTLAND_GIS_SOURCES} from '../roads/portland/source-registry.mjs';
export const origin=Object.freeze([-122.66,45.55]), seedEnvelope=Object.freeze([-122.69,45.51,-122.63,45.61]);
const o=lonLatToUtm10N(...origin), finite=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
export const project=p=>{if(!finite(p)||p[0]<-123||p[0]>-122||p[1]<45||p[1]>46)throw Error('Invalid Portland coordinates');const v=lonLatToUtm10N(...p);return [Math.round((v.x-o.x)*100)/100||0,Math.round(-(v.y-o.y)*100)/100||0];};
const clean=v=>String(v??'').toUpperCase().replace(/[^A-Z0-9]/g,'');
export function isMlk(p){const n=clean(p.STREETNAME??p.FULL_NAME);return clean(p.PREFIX)==='NE'&&(n.includes('MARTINLUTHERKING')||n==='MLK')&&['BLVD','BOULEVARD',''].includes(clean(p.FTYPE));}
const sources=Object.freeze({addresses:'https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer/1272/query',streetlights:'https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/207/query',signals:'https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/199/query',ramps:'https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/130/query',crosswalks:'https://www.portlandmaps.com/od/rest/services/COP_OpenData_Transportation/MapServer/201/query',roads:PORTLAND_GIS_SOURCES.centerlines.queryUrl,surfaces:'https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/140/query',sidewalks:'https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/145/query',buildings:'https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer/48/query'});
export async function sourceCollection(key,envelope,fields,{where='1=1',fetchImpl=globalThis.fetch,maxCount=45000}={}){
 const url=sources[key];if(!url||!Array.isArray(envelope)||envelope.length!==4||!envelope.every(Number.isFinite))throw Error('Invalid source query');
 async function read(params){const q=new URL(url);for(const [k,v] of Object.entries({where,geometry:envelope.join(','),geometryType:'esriGeometryEnvelope',inSR:'4326',spatialRel:'esriSpatialRelIntersects',...params}))q.searchParams.set(k,v);const r=await fetchImpl(q);if(!r.ok)throw Error(key+' HTTP '+r.status);const d=await r.json();if(d.error)throw Error(key+' '+JSON.stringify(d.error));return d;}
 const count=(await read({f:'json',returnCountOnly:'true'})).count;
 if(!Number.isInteger(count)||count<1||count>maxCount)throw Error(key+' invalid count '+count);
 const features=[],seen=new Set();
 while(features.length<count){const d=await read({f:'geojson',outFields:fields,returnGeometry:'true',outSR:'4326',orderByFields:'OBJECTID ASC',resultOffset:String(features.length),resultRecordCount:'500'});if(d.type!=='FeatureCollection'||!Array.isArray(d.features)||!d.features.length||features.length+d.features.length>count)throw Error(key+' incomplete page');
  for(const f of d.features){const id=f.properties?.OBJECTID;if(!Number.isInteger(id)||seen.has(id))throw Error(key+' duplicate/missing source ID');seen.add(id);features.push(f);}
 }
 return {source:url,count,features};
}
export function paths(g){if(g?.type==='LineString')return [g.coordinates.map(project)];if(g?.type==='MultiLineString')return g.coordinates.map(p=>p.map(project));throw Error('Invalid source line');}
export function polygons(g){const p=g?.type==='Polygon'?[g.coordinates]:g?.type==='MultiPolygon'?g.coordinates:null;if(!p||!p.length)throw Error('Missing source footprint');return p.map(poly=>poly.map(r=>{if(r.length<4||r[0][0]!==r.at(-1)[0]||r[0][1]!==r.at(-1)[1])throw Error('Open source ring');return r.map(project);}));}
export function distanceToSegment(p,a,b){const x=b[0]-a[0],z=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1)));return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*z);}
export function distanceToPaths(p,lines){let best=Infinity;for(const line of lines)for(let i=1;i<line.length;i++)best=Math.min(best,distanceToSegment(p,line[i-1],line[i]));return best;}
export function extent(seed){const all=seed.flatMap(f=>f.geometry.type==='LineString'?f.geometry.coordinates:f.geometry.coordinates.flat());if(!all.length)throw Error('No NE MLK seed geometry');return [Math.min(...all.map(p=>p[0]))-.003,Math.min(...all.map(p=>p[1]))-.002,Math.max(...all.map(p=>p[0]))+.003,Math.max(...all.map(p=>p[1]))+.002];}
const fields='OBJECTID,PREFIX,STREETNAME,FTYPE,FULL_NAME,F_ZLEV,T_ZLEV,PDX_F_NODE,PDX_T_NODE,STRUC_TYPE';
export function buildCorridor({seed,roads,surfaces,sidewalks,buildings,crosswalks,signals,ramps,streetlights}){
 const mlk=seed.features.filter(f=>isMlk(f.properties));if(!mlk.length)throw Error('No named NE MLK geometry');const trunk=mlk.flatMap(f=>paths(f.geometry));
 const near=pts=>pts.some(p=>distanceToPaths(p,trunk)<=175);
 const roadRows=[],walkRows=[],buildingRows=[],surfaceRows=[],crosswalkRows=[],signalRows=[],rampRows=[],lightRows=[],unresolved=[];
 function read(layer,fn){for(const f of layer.features){try{fn(f);}catch(e){unresolved.push({source:layer.source,id:f.properties.OBJECTID,reason:e.message});}}}
 read(roads,f=>{const p=f.properties,lines=paths(f.geometry);if(!isMlk(p)&&!lines.some(near))return;roadRows.push({id:p.OBJECTID,name:String(p.FULL_NAME??[p.PREFIX,p.STREETNAME,p.FTYPE].filter(Boolean).join(' ')),mlk:isMlk(p),ground:p.F_ZLEV===1&&p.T_ZLEV===1,paths:lines,nodes:[p.PDX_F_NODE??null,p.PDX_T_NODE??null],levels:[p.F_ZLEV??null,p.T_ZLEV??null],structure:p.STRUC_TYPE??null});});
 read(surfaces,f=>{const p=f.properties,lines=paths(f.geometry);if(!lines.some(near))return;const raw=p.PaveWidth??p.RoadWidth;const width=typeof raw==='number'&&raw>=8&&raw<=150?raw*0.3048:null;surfaceRows.push({id:p.OBJECTID,name:p.Streetname??'',paths:lines,widthMeters:width,widthStatus:width===null?'unknown':'source-width-feet-converted'});});
 read(sidewalks,f=>{const poly=polygons(f.geometry);if(poly.some(p=>near(p[0])))walkRows.push({id:f.properties.OBJECTID,polygons:poly});});
 if(crosswalks)read(crosswalks,f=>{const p=f.properties;if(p.LineType!==3621||!['CWP','CWC','CWLB'].includes(p.LineStyle))return;const lines=paths(f.geometry);if(!lines.some(near))return;crosswalkRows.push({id:p.OBJECTID,style:p.LineStyle,paths:lines,status:'source marking line; exact paint, grade and access unverified'});});
 // Asset points denote inventory locations, not pole positions or engineered ramp dimensions.
 if(signals)read(signals,f=>{if(f.geometry?.type!=='Point')throw Error('Invalid signal point');const point=project(f.geometry.coordinates),type=f.properties.SignalType;if(![2510,2530].includes(type)||!near([point]))return;signalRows.push({id:f.properties.OBJECTID,point,type:type===2510?'intersection':'pedestrian',status:'source asset location; signal head layout and timing unknown'});});
 if(ramps)read(ramps,f=>{if(f.geometry?.type!=='Point')throw Error('Invalid curb ramp point');const point=project(f.geometry.coordinates);if(!near([point]))return;rampRows.push({id:f.properties.OBJECTID,point,status:'source curb ramp location; slope and accessibility unverified'});});
 if(streetlights)read(streetlights,f=>{if(f.geometry?.type!=='Point')throw Error('Invalid streetlight point');const point=project(f.geometry.coordinates);if(!near([point]))return;lightRows.push({id:f.properties.OBJECTID,point,status:'source streetlight asset position; mounting, height and illumination unverified'});});
 const businessesById=new Map();for(const b of mlkBusinesses){if(b.footprintStatus!=='building-footprint-correlated'||!b.buildingId||!b.coordinates||/food cart/i.test(b.category))continue;const list=businessesById.get(b.buildingId)??[];list.push({id:b.id,name:b.name,address:b.address,category:b.category,source:commercialEvidence[b.id]?.source??b.source,lastChecked:commercialEvidence[b.id]?reviewed:b.lastChecked,status:commercialEvidence[b.id]?'public location source; doorway and occupancy unverified':'directory candidate; occupancy and doorway unverified'});businessesById.set(b.buildingId,list);}
 read(buildings,f=>{const p=f.properties,raw=String(p.BLDG_STAT??'').trim().toLowerCase();if(['proposed','demolished'].includes(raw))return;const poly=polygons(f.geometry);if(!poly.some(r=>near(r[0])))return;const names=businessesById.get(p.BLDG_ID)??[];buildingRows.push({id:p.OBJECTID,buildingId:p.BLDG_ID??null,use:p.BLDG_USE??null,status:raw||'unknown',height:sourceHeight(p.AVG_HEIGHT,p.HEIGHT_SRC),stories:Number.isInteger(p.NUM_STORY)&&p.NUM_STORY>0?p.NUM_STORY:null,polygons:poly,businesses:names});});
 const markers=mlkBusinesses.filter(b=>Array.isArray(b.coordinates)&&near([project(b.coordinates)])).map(b=>({id:b.id,point:project(b.coordinates),label:cartPods[b.id]?.name??b.name,address:b.address,category:b.category,source:commercialEvidence[b.id]?.source??b.source,reviewed:commercialEvidence[b.id]?reviewed:b.lastChecked,status:cartPods[b.id]?'published pod address; cart positions unknown':commercialEvidence[b.id]?'public location source; entrance unverified':'address-point candidate; entrance unverified'}));
 const ground=roadRows.filter(r=>r.mlk&&r.ground);if(!ground.length||!walkRows.length||!buildingRows.length)throw Error('Missing playable corridor context');
 const groundPoints=ground.flatMap(r=>r.paths.flat());const bounds={minX:Math.min(...groundPoints.map(p=>p[0]))-175,maxX:Math.max(...groundPoints.map(p=>p[0]))+175,minZ:Math.min(...groundPoints.map(p=>p[1]))-175,maxZ:Math.max(...groundPoints.map(p=>p[1]))+175};
 // Source topology components, no invented edge between different node IDs or elevated segments.
 const parent=new Map();function root(n){if(!parent.has(n))parent.set(n,n);while(parent.get(n)!==n)n=parent.get(n);return n;}
 for(const r of ground){const [a,b]=r.nodes;if(a!=null&&b!=null)parent.set(root(a),root(b));}
 const components=new Set([...parent.keys()].map(root)).size;
 return {type:'HQ1MLKGeographicCorridor',version:1,origin:[...origin],projection:'EPSG:32610',bounds,roads:roadRows,surfaces:surfaceRows,sidewalks:walkRows,crosswalks:crosswalkRows,signals:signalRows,ramps:rampRows,streetlights:lightRows,buildings:buildingRows,markers,unresolved,summary:{seedFeatures:mlk.length,groundMlk:ground.length,sourceComponents:components,roads:roadRows.length,surfaces:surfaceRows.length,sidewalks:walkRows.length,crosswalks:crosswalkRows.length,signals:signalRows.length,ramps:rampRows.length,streetlights:lightRows.length,buildings:buildingRows.length,singleFamily:buildingRows.filter(b=>classifyUse(b.use)==='single-family-category').length,multiFamily:buildingRows.filter(b=>classifyUse(b.use)==='multi-family-category').length,namedBuildingMatches:buildingRows.filter(b=>b.businesses.length).length,markers:markers.length,foodCartCandidates:markers.filter(m=>/food cart/i.test(m.category)).length,unresolved:unresolved.length},sources:Object.fromEntries(Object.entries({seed,roads,surfaces,sidewalks,buildings,...(crosswalks?{crosswalks}:{}),...(signals?{signals}:{}),...(ramps?{ramps}:{}),...(streetlights?{streetlights}:{})}).map(([k,v])=>[k,{url:v.source,count:v.count}]))};
}
export async function acquireCorridor(options={}){
 const seed=await sourceCollection('roads',seedEnvelope,fields,{...options,where:"PREFIX = 'NE' AND (UPPER(STREETNAME) LIKE '%MARTIN LUTHER KING%' OR UPPER(STREETNAME) = 'MLK')"});const area=extent(seed.features.filter(f=>isMlk(f.properties)));
 const roads=await sourceCollection('roads',area,fields,options);
 const surfaces=await sourceCollection('surfaces',area,'OBJECTID,Streetname,PaveWidth,RoadWidth',options);
 const sidewalks=await sourceCollection('sidewalks',area,'OBJECTID',options);
 const buildings=await sourceCollection('buildings',area,'OBJECTID,BLDG_ID,BLDG_USE,BLDG_STAT,NUM_STORY,AVG_HEIGHT,HEIGHT_SRC',options);
 const crosswalks=await sourceCollection('crosswalks',area,'OBJECTID,LineType,LineStyle',{...options,where:"LineType = 3621 AND LineStyle IN ('CWP','CWC','CWLB')"});
 const signals=await sourceCollection('signals',area,'OBJECTID,SignalType',{...options,where:'SignalType IN (2510,2530)'});
 const ramps=await sourceCollection('ramps',area,'OBJECTID',options);
 const streetlights=await sourceCollection('streetlights',area,'OBJECTID',options);
 const data=buildCorridor({seed,roads,surfaces,sidewalks,buildings,crosswalks,signals,ramps,streetlights});
 const known=mlkBusinesses.map(b=>({...b,number:Number(b.address.match(/^\d+/)?.[0])})).filter(b=>Number.isInteger(b.number));
 const numbers=[...new Set([5601,2021,...known.map(b=>b.number)])];
 const addresses=await sourceCollection('addresses',area,'OBJECTID,ADDRESS_ID,ADDRESS_NUMBER,ADDRESS_FULL,BUILDING_ID,IS_MAIN_ADDRESS,UNIT',{...options,where:"STREET_PREFIX_DIRECTION = 'NE' AND UPPER(STREET_NAME) LIKE 'MARTIN LUTHER KING%' AND ADDRESS_NUMBER IN ("+numbers.join(',')+")"});
 data.venueAnchors=[];
 for(const [number,id,label] of [[5601,'nlc','NorthLeftChef virtual location'],[2021,'nnb','No Name Besuto virtual location']]){
 const candidates=addresses.features.filter(f=>f.properties.ADDRESS_NUMBER===number&&f.geometry?.type==='Point');
 const main=candidates.filter(f=>f.properties.IS_MAIN_ADDRESS===1);const selected=main.length===1?main[0]:candidates.length===1?candidates[0]:null;
 if(!selected)throw Error('Ambiguous or missing official address '+number);
 const p=selected.properties,point=project(selected.geometry.coordinates);
 const footprints=data.buildings.filter(b=>p.BUILDING_ID&&String(b.buildingId)===String(p.BUILDING_ID));
 const anchor={id,label,address:p.ADDRESS_FULL,point,coordinates:selected.geometry.coordinates,addressId:p.ADDRESS_ID,sourceFeatureId:p.OBJECTID,buildingId:p.BUILDING_ID,footprintIds:footprints.map(b=>b.id),source:addresses.source,status:'Official address point; entrance and parking unverified'};
 data.venueAnchors.push(anchor);
 data.markers.push({...anchor,category:'Virtual venue address'});
 }
 data.businessAddressAudit=[];
 for(const b of known){
 const candidates=addresses.features.filter(f=>f.properties.ADDRESS_NUMBER===b.number&&f.geometry?.type==='Point');
 const unit=b.address.match(/#([\w-]+)/)?.[1];
 const matches=unit?candidates.filter(f=>String(f.properties.UNIT??'').toUpperCase()===unit.toUpperCase()):candidates.filter(f=>f.properties.IS_MAIN_ADDRESS===1);
 const selected=matches.length===1?matches[0]:!unit&&candidates.length===1?candidates[0]:null;
 if(!selected){data.businessAddressAudit.push({id:b.id,address:b.address,status:'unresolved',candidateCount:candidates.length});data.markers=data.markers.filter(m=>m.id!==b.id);continue;}
 const p=selected.properties,point=project(selected.geometry.coordinates);
 const anchor={id:b.id,label:b.name,address:b.address,point,coordinates:selected.geometry.coordinates,addressId:p.ADDRESS_ID,sourceFeatureId:p.OBJECTID,buildingId:p.BUILDING_ID,source:addresses.source,listingSource:b.source,category:b.category,status:'Official address matched; business occupancy and entrance unverified'};
 data.businessAddressAudit.push(anchor);data.markers=data.markers.filter(m=>m.id!==b.id);data.markers.push(anchor);
 }
 data.sources.addresses={url:addresses.source,count:addresses.count};
 data.summary.markers=data.markers.length;
 return data;
}
