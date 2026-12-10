import {readFile,writeFile} from 'node:fs/promises';
import {buildPedestrianReview} from '../hq1/portland/mlk-max-pedestrian.mjs';
import {peaks,mountainReferences} from '../world/geography/cascade-peaks.mjs';
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('Usage: node scripts/export-mlk-max-review.mjs STOPS_JSON OUTPUT_JSON');
const result=await buildPedestrianReview(JSON.parse(await readFile(input,'utf8')));
result.mountains={peaks,referenceFromPilot:mountainReferences({lon:result.origin[0],lat:result.origin[1]}),status:'terrain-and-visibility-unverified'};
await writeFile(output,JSON.stringify(result)+'\n',{flag:'wx'});
console.log(JSON.stringify(result.summary,null,2));
