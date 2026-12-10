import {readFile,writeFile} from 'node:fs/promises';
import {fetchArchitectureParts,applyArchitecture} from '../hq1/portland/neighborhood-architecture.mjs';
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('Usage: node scripts/export-neighborhood-architecture.mjs INPUT_JSON OUTPUT_JSON');
const data=applyArchitecture(JSON.parse(await readFile(input,'utf8')),await fetchArchitectureParts());
await writeFile(output,JSON.stringify(data)+'\n',{flag:'wx'});
console.log(JSON.stringify(data.summary,null,2));
