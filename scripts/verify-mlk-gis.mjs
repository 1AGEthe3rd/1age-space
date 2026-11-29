import {classifyIntersectionCorner} from '../hq1/portland/mlk-intersections.mjs';
import {mlkBusinesses,mlkLeaseOpportunities} from '../hq1/portland/mlk-directory.mjs';
import {mlkFieldNotes} from '../hq1/portland/mlk-field-notes.mjs';
import {fetchMlkGisCollections,matchMlkAddressToGis} from '../hq1/portland/mlk-gis-matcher.mjs';
import {fetchMlkPropertyGeometry,matchMlkBuildingFootprint} from '../hq1/portland/mlk-property-geometry.mjs';

const [collections,propertyGeometry]=await Promise.all([fetchMlkGisCollections(),fetchMlkPropertyGeometry()]);
const records=[
 ...mlkBusinesses.map(record=>({...record,recordType:'business'})),
 ...mlkLeaseOpportunities.map(record=>({...record,recordType:'advertised-space'})),
 ...mlkFieldNotes.filter(record=>record.addressHint).map(record=>({...record,address:record.addressHint,recordType:'field-note'}))
];
const clean=value=>String(value??'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const props=feature=>feature?.properties??feature?.attributes??{};
const addressNumber=value=>String(value??'').match(/^\s*(\d{1,6})\b/)?.[1]??null;
const results=records.map(record=>{
 const addressMatch=matchMlkAddressToGis(record,collections);
 const footprintMatch=matchMlkBuildingFootprint(record,addressMatch,{
  ...propertyGeometry,centerlines:collections.centerlines
 });
 const number=addressNumber(record.address),taxlotId=addressMatch.taxlotId;
 const addressPointDiagnostics=addressMatch.matchStatus==='address-point-not-found'
  ?collections.addressPoints.filter(feature=>String(props(feature).ADD_NUM_CH??props(feature).ADD_NUM??'').replace(/\.0$/,'')===number).slice(0,5).map(feature=>{
    const p=props(feature);
    return {address:p.ADD_FULL,streetName:p.STR_NAME,prefix:p.STR_PREDIR,streetType:p.STR_TYPE_C,unit:p.UNIT_VALUE,taxlotId:p.TLID};
   }):[];
 const footprintDiagnostics=footprintMatch.matchStatus!=='building-footprint-correlated'
  ?propertyGeometry.buildingFootprints.filter(feature=>{
    const p=props(feature);
    return clean(p.STATE_ID)===clean(taxlotId)||(number&&addressNumber(p.BLDG_ADDR)===number);
   }).slice(0,5).map(feature=>{
    const p=props(feature);
    return {buildingId:p.BLDG_ID,address:p.BLDG_ADDR,stateId:p.STATE_ID,name:p.BLDG_NAME};
   }):[];
 const taxlotDiagnostics=taxlotId
  ?propertyGeometry.taxlots.filter(feature=>{
    const p=props(feature);
    return clean(p.STATE_ID)===clean(taxlotId)||clean(p.PROPERTYID)===clean(taxlotId);
   }).slice(0,3).map(feature=>({stateId:props(feature).STATE_ID,propertyId:props(feature).PROPERTYID,objectId:props(feature).OBJECTID}))
  :[];
 return {
  id:record.id,name:record.name??record.id,recordType:record.recordType,address:record.address,
  addressMatch,footprintMatch,
  addressCornerQuadrant:addressMatch.intersection?addressMatch.cornerQuadrant:'unknown',
  buildingCorner:addressMatch.intersection&&footprintMatch.buildingCentroid
   ?classifyIntersectionCorner({lon:footprintMatch.buildingCentroid[0],lat:footprintMatch.buildingCentroid[1]},{lon:addressMatch.intersection.coordinates[0],lat:addressMatch.intersection.coordinates[1]})
   :{quadrant:'unknown',confidence:'no-correlated-footprint-or-intersection'},
  diagnostics:{
   sameNumberAddressPoints:addressPointDiagnostics,
   relatedFootprints:footprintDiagnostics,
   relatedTaxlots:taxlotDiagnostics
  }
 };
});
const counts=results.reduce((acc,item)=>{
 const key=item.addressMatch.matchStatus;
 acc[key]=(acc[key]??0)+1;
 return acc;
},{});
const footprintCounts=results.reduce((acc,item)=>{
 const key=item.footprintMatch.matchStatus;
 acc[key]=(acc[key]??0)+1;
 return acc;
},{});
const report={
 generatedAt:new Date().toISOString(),
 sources:{...collections.sources,...propertyGeometry.sources},
 sourceFeatureCounts:{
  addressPoints:collections.addressPoints.length,
  centerlines:collections.centerlines.length,
  buildingFootprints:propertyGeometry.buildingFootprints.length,
  taxlots:propertyGeometry.taxlots.length
 },
 recordCounts:{total:results.length,businesses:mlkBusinesses.length,advertisedSpaces:mlkLeaseOpportunities.length,fieldNotesWithAddress:mlkFieldNotes.filter(record=>record.addressHint).length,fieldNotesWithoutAddress:mlkFieldNotes.filter(record=>!record.addressHint).length},
 addressMatchStatusCounts:counts,
 footprintMatchStatusCounts:footprintCounts,
 results
};
process.stdout.write(JSON.stringify(report,null,2)+'\n');
