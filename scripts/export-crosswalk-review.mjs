import {readFile,writeFile} from 'node:fs/promises';
import {fetchCrosswalkMarkings,crossingReview} from '../hq1/portland/crossing-review.mjs';
const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('Usage: node scripts/export-crosswalk-review.mjs INPUT_JSON OUTPUT_JSON');
const data=crossingReview(JSON.parse(await readFile(input,'utf8')),await fetchCrosswalkMarkings());
await writeFile(output,JSON.stringify(data)+'\n',{flag:'wx'});
console.log(JSON.stringify(data.summary,null,2));
