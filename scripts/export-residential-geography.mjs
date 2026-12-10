import {writeFile} from 'node:fs/promises';
import {fetchResidentialGeography} from '../hq1/portland/residential-geography.mjs';
const output=process.argv[2];if(!output)throw Error('Usage: node scripts/export-residential-geography.mjs OUTPUT.json');
const data=await fetchResidentialGeography();
await writeFile(output,JSON.stringify(data)+'\n',{flag:'wx'});
console.log(JSON.stringify({sourceCount:data.sourceCount,renderable:data.buildings.length,unresolved:data.unresolved.length,counts:data.counts,withSourceHeight:data.buildings.filter(b=>b.heightMeters!==null).length},null,2));
