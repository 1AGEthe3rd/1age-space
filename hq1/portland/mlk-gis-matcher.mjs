// GIS-backed frontage matching for NE Martin Luther King Jr Blvd.
// Consumes City of Portland ArcGIS GeoJSON exports; never guesses a side from a name alone.
const ADDRESS_QUERY="STR_PREDIR = 'NE' AND STR_NAME LIKE '%MARTIN LUTHER KING%'";
const CENTERLINE_QUERY="PREFIX = 'NE' AND STREETNAME LIKE '%MARTIN LUTHER KING%'";
export const mlkGisSources=Object.freeze({
 addressPoints:'https://www.portlandmaps.com/od/rest/services/COP_OpenData_Property/MapServer/47',
 centerlines:'https://www.portlandmaps.com/od/rest/services/COP_OpenData_Transportation/MapServer/1412',
 addressLayer:'47',
 centerlineLayer:'1412',
 coordinateSystem:'EPSG:4326'
});
function props(feature){return feature?.properties??feature?.attributes??{};}
function clean(value){return String(value??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'');}
function parseRequestedAddress(value){
 const text=String(value??'').trim();
 const number=text.match(/^\s*(\d{1,6})\b/);
 const unit=text.match(/(?:#|\bUNIT\s*)([A-Z0-9-]+)\b/i);
 const isMlk=/\bNE\s+(?:MARTIN\s+LUTHER\s+KING(?:\s+JR)?|MLK)\s+(?:BLVD|BOULEVARD)\b/i.test(text);
 return {number:number?.[1]??null,unit:unit?.[1]??null,isMlk};
}
function exactAddressFeatureMatch(requested,feature){
 const p=props(feature), parsed=parseRequestedAddress(requested);
 if(!parsed.isMlk||!parsed.number)return false;
 const number=String(p.ADD_NUM_CH??p.ADD_NUM??'').replace(/\.0$/,'');
 const prefix=clean(p.STR_PREDIR??p.PREFIX);
 const street=clean(p.STR_NAME??p.STREETNAME??p.STR_NM_FUL??p.ADD_FULL);
 const type=clean(p.STR_TYPE_C??p.FTYPE??p.ADD_FULL);
 if(number!==parsed.number||prefix!=='NE'||!street.includes('MARTINLUTHERKING'))return false;
 if(type&&!type.includes('BLVD')&&!type.includes('BOULEVARD')&&!clean(p.ADD_FULL).includes('BLVD'))return false;
 const unit=String(p.UNIT_VALUE??'').trim();
 if(parsed.unit)return clean(unit)===clean(parsed.unit);
 return !unit;
}
function pointGeometry(feature){
 const g=feature?.geometry;
 if(g?.type==='Point'&&Array.isArray(g.coordinates))return {lon:Number(g.coordinates[0]),lat:Number(g.coordinates[1])};
 if(Number.isFinite(g?.x)&&Number.isFinite(g?.y)){
  // ArcGIS JSON geometries are only accepted when the caller has converted them to WGS84.
  return {lon:Number(g.x),lat:Number(g.y)};
 }
 return null;
}
function isMlkCenterline(feature){
 const p=props(feature), prefix=clean(p.PREFIX??p.STR_PREDIR);
 const name=clean(p.STREETNAME??p.FULL_NAME??p.NAME);
 const type=clean(p.FTYPE??p.TYPE_NAME);
 return (!prefix||prefix==='NE')&&(name.includes('MARTINLUTHERKING')||name==='MLK')&&(!type||type==='BLVD'||type==='BOULEVARD');
}
function linesFromGeometry(geometry){
 if(!geometry)return [];
 if(geometry.type==='LineString')return [geometry.coordinates];
 if(geometry.type==='MultiLineString')return geometry.coordinates;
 if(Array.isArray(geometry.paths))return geometry.paths;
 return [];
}
function rangeContains(number,low,high){
 const n=Number(number),a=Number(String(low??'').trim()),b=Number(String(high??'').trim());
 if(!Number.isFinite(n)||!Number.isFinite(a)||!Number.isFinite(b)||a===0&&b===0)return false;
 return n>=Math.min(a,b)&&n<=Math.max(a,b);
}
function segmentAddressRangeMatches(number,properties){
 const left=rangeContains(number,properties.LEFTADD1,properties.LEFTADD2);
 const right=rangeContains(number,properties.RGTADD1,properties.RGTADD2);
 if(!properties.LEFTADD1&&!properties.LEFTADD2&&!properties.RGTADD1&&!properties.RGTADD2)return true;
 return left||right;
}
function nearestMlkCenterlineSide(point,centerlines,addressNumber,maxDistanceMeters=75){
 const latRad=point.lat*Math.PI/180,cos=Math.cos(latRad);
 let best=null;
 for(const feature of centerlines??[]){
  const attributes=props(feature);
  if(!isMlkCenterline(feature)||!segmentAddressRangeMatches(addressNumber,attributes))continue;
  const id=attributes.OBJECTID??attributes.LOCALID??null;
  for(const line of linesFromGeometry(feature.geometry)){
   for(let i=1;i<line.length;i++){
    const a={x:(Number(line[i-1][0])-point.lon)*111320*cos,y:(Number(line[i-1][1])-point.lat)*110540};
    const b={x:(Number(line[i][0])-point.lon)*111320*cos,y:(Number(line[i][1])-point.lat)*110540};
    const vx=b.x-a.x,vy=b.y-a.y,len2=vx*vx+vy*vy;
    if(!len2)continue;
    const t=Math.max(0,Math.min(1,-(a.x*vx+a.y*vy)/len2));
    const nearest={x:a.x+t*vx,y:a.y+t*vy};
    const dx=-nearest.x,dy=-nearest.y,distance=Math.hypot(dx,dy);
    if(!best||distance<best.distance){
     const length=Math.sqrt(len2),northbound=vy>=0?{x:vx/length,y:vy/length}:{x:-vx/length,y:-vy/length};
     // MLK is a north/south corridor. Reject near-east/west geometry at junctions.
     if(Math.abs(northbound.y)<0.5)continue;
     const eastward=northbound.y*dx+(-northbound.x)*dy;
     best={distance,side:eastward>=0?'east':'west',centerlineId:id};
    }
   }
  }
 }
 if(!best||best.distance>maxDistanceMeters)return {frontageSide:'unknown',distanceMeters:best?.distance??null,centerlineId:best?.centerlineId??null};
 return {frontageSide:best.side,distanceMeters:Number(best.distance.toFixed(2)),centerlineId:best.centerlineId};
}
export function matchMlkAddressToGis(record,{addressPoints=[],centerlines=[]}={}){
 const requested=record?.address??record?.addressHint??'';
 const candidates=addressPoints.filter(feature=>exactAddressFeatureMatch(requested,feature));
 if(candidates.length!==1)return Object.freeze({
  matchStatus:candidates.length?'ambiguous-address-point':'address-point-not-found',
  frontageSide:'unknown',frontageConfidence:'unresolved',cornerPlacement:'unverified',
  matchedAddressPointCount:candidates.length
 });
 const feature=candidates[0],point=pointGeometry(feature);
 if(!point||!Number.isFinite(point.lon)||!Number.isFinite(point.lat))return Object.freeze({
  matchStatus:'address-point-has-no-wgs84-geometry',frontageSide:'unknown',
  frontageConfidence:'unresolved',cornerPlacement:'unverified',matchedAddressPointCount:1
 });
 const side=nearestMlkCenterlineSide(point,centerlines,parseRequestedAddress(requested).number);
 const p=props(feature);
 if(side.frontageSide==='unknown')return Object.freeze({
  matchStatus:'centerline-not-found-near-address-point',frontageSide:'unknown',
  frontageConfidence:'unresolved',cornerPlacement:'unverified',
  addressPointId:p.OBJECTID??p.ADDRESS_ID??null,taxlotId:p.TLID??null,
  coordinates:[point.lon,point.lat],centerlineDistanceMeters:side.distanceMeters
 });
 return Object.freeze({
  matchStatus:'gis-address-point-and-centerline-verified',
  frontageSide:side.frontageSide,
  frontageFacing:side.frontageSide==='east'?'west':'east',
  frontageBasis:'city-address-point-relative-to-city-mlk-centerline',
  frontageConfidence:'gis-verified-address-point-and-centerline',
  cornerPlacement:'parcel-footprint-and-entrance-still-require-verification',
  addressPointId:p.OBJECTID??p.ADDRESS_ID??null,
  taxlotId:p.TLID??null,
  coordinates:[point.lon,point.lat],
  centerlineId:side.centerlineId,
  centerlineDistanceMeters:side.distanceMeters
 });
}
async function fetchLayer(url,where,fetchImpl){
 const features=[];let offset=0;
 for(let page=0;page<20;page++){
  const query=new URL(url+'/query');
  for(const [key,value] of Object.entries({where,outFields:'*',returnGeometry:'true',outSR:'4326',f:'geojson',resultOffset:String(offset),resultRecordCount:'200',orderByFields:'OBJECTID'}))query.searchParams.set(key,value);
  const response=await fetchImpl(query);
  if(!response.ok)throw new Error('Portland GIS request failed: '+response.status+' '+url);
  const data=await response.json();
  if(data.error)throw new Error('Portland GIS query error: '+JSON.stringify(data.error));
  const pageFeatures=data.features??[];
  features.push(...pageFeatures);
  if(!data.exceededTransferLimit&&pageFeatures.length<200)break;
  if(!pageFeatures.length)break;
  offset+=pageFeatures.length;
 }
 return features;
}
export async function fetchMlkGisCollections(fetchImpl=globalThis.fetch){
 if(typeof fetchImpl!=='function')throw new Error('A fetch implementation is required to retrieve Portland GIS data.');
 const [addressPoints,centerlines]=await Promise.all([
  fetchLayer(mlkGisSources.addressPoints,ADDRESS_QUERY,fetchImpl),
  fetchLayer(mlkGisSources.centerlines,CENTERLINE_QUERY,fetchImpl)
 ]);
 return Object.freeze({
  retrievedAt:new Date().toISOString(),
  sources:mlkGisSources,
  addressPoints:Object.freeze(addressPoints),
  centerlines:Object.freeze(centerlines)
 });
}
