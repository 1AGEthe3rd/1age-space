import {writeFile} from 'node:fs/promises';
import {buildSignReview} from '../hq1/portland/highway-sign-review.mjs';
const output=process.argv[2];if(!output)throw Error('Usage: node scripts/export-hq1-signs.mjs OUTPUT_JSON');
const d=await buildSignReview();
await writeFile(output,JSON.stringify(d)+'\n',{flag:'wx'});
console.log(JSON.stringify(d.summary,null,2));
console.log('Exit descriptions (source inventory): '+JSON.stringify(d.layers.exits.filter(r=>r.number==='24'||r.number==='305A'||r.number==='307').map(r=>({id:r.id,number:r.number,destination:r.destination,highwayNumber:r.highwayNumber}))));
