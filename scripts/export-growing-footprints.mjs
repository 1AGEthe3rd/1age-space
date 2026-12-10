import {writeFile} from 'node:fs/promises';
import {fetchGrowingFootprints} from '../hq1/portland/growing-footprints.mjs';
const output=process.argv[2];
if(!output)throw Error('Usage: node scripts/export-growing-footprints.mjs OUTPUT.json');
const result=await fetchGrowingFootprints();
await writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(result.entries.map(({venueId,status,reason})=>({venueId,status,reason})));
if(result.entries.some(e=>e.status!=='source-footprint'))process.exitCode=1;
