import {mlkBusinesses,mlkLeaseOpportunities} from '../hq1/portland/mlk-directory.mjs';
import {fetchMlkGisCollections,matchMlkAddressToGis} from '../hq1/portland/mlk-gis-matcher.mjs';
import {fetchMlkPropertyGeometry,matchMlkBuildingFootprint} from '../hq1/portland/mlk-property-geometry.mjs';

const [collections,propertyGeometry]=await Promise.all([fetchMlkGisCollections(),fetchMlkPropertyGeometry()]);
const records=[
 ...mlkBusinesses.map(record=>({...record,recordType:'business'})),
 ...mlkLeaseOpportunities.map(record=>({...record,recordType:'advertised-space'}))
];
const results=records.map(record=>{
 const addressMatch=matchMlkAddressToGis(record,collections);
 const footprintMatch=matchMlkBuildingFootprint(record,addressMatch,{
  ...propertyGeometry,centerlines:collections.centerlines
 });
 return {
  id:record.id,name:record.name??record.id,recordType:record.recordType,address:record.address,
  addressMatch,footprintMatch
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
 recordCounts:{total:results.length,businesses:mlkBusinesses.length,advertisedSpaces:mlkLeaseOpportunities.length},
 addressMatchStatusCounts:counts,
 footprintMatchStatusCounts:footprintCounts,
 results
};
process.stdout.write(JSON.stringify(report,null,2)+'\n');
