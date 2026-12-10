import {writeFile} from 'node:fs/promises';
import {fetchHighwayReview} from '../hq1/roads/portland/highway-review.mjs';
const output=process.argv[2];if(!output)throw Error('Usage: node scripts/export-hq1-highways.mjs OUTPUT_JSON');
const d=await fetchHighwayReview();
await writeFile(output,JSON.stringify(d)+'\n',{flag:'wx'});
console.log(JSON.stringify(d.summary,null,2));
