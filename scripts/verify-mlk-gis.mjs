import {mlkBusinesses,mlkLeaseOpportunities} from '../hq1/portland/mlk-directory.mjs';
import {fetchMlkGisCollections,matchMlkAddressToGis} from '../hq1/portland/mlk-gis-matcher.mjs';

const collections=await fetchMlkGisCollections();
const records=[
 ...mlkBusinesses.map(record=>({...record,recordType:'business'})),
 ...mlkLeaseOpportunities.map(record=>({...record,recordType:'advertised-space'}))
];
const results=records.map(record=>({
 id:record.id,
 name:record.name??record.id,
 recordType:record.recordType,
 address:record.address,
 ...matchMlkAddressToGis(record,collections)
}));
const counts=results.reduce((acc,item)=>{
 acc[item.matchStatus]=(acc[item.matchStatus]??0)+1;
 return acc;
},{});
const report={
 generatedAt:collections.retrievedAt,
 sources:collections.sources,
 sourceFeatureCounts:{
  addressPoints:collections.addressPoints.length,
  centerlines:collections.centerlines.length
 },
 recordCounts:{total:results.length,businesses:mlkBusinesses.length,advertisedSpaces:mlkLeaseOpportunities.length},
 matchStatusCounts:counts,
 results
};
process.stdout.write(JSON.stringify(report,null,2)+'\n');
