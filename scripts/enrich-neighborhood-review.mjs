import {readFile,writeFile} from 'node:fs/promises';
import {enrichNeighborhood} from '../hq1/portland/neighborhood-enrichment.mjs';
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('Usage: node scripts/enrich-neighborhood-review.mjs INPUT_JSON OUTPUT_JSON');
const data=enrichNeighborhood(JSON.parse(await readFile(input,'utf8')));
await writeFile(output,JSON.stringify(data)+'\n',{flag:'wx'});
console.log(JSON.stringify({summary:data.summary,linkedVenues:data.venues.map(v=>({id:v.id,name:v.name,buildingId:v.buildingId})),unresolved:data.venueUnresolved},null,2));
