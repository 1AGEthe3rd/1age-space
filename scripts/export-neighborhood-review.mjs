import {readFile,writeFile} from 'node:fs/promises';
import {combineNeighborhood} from '../hq1/portland/neighborhood-integration.mjs';
const [buildingFile,roadFile,output]=process.argv.slice(2);
if(!output||!buildingFile||!roadFile)throw Error('Usage: node scripts/export-neighborhood-review.mjs BUILDINGS_JSON ROADS_JSON OUTPUT_JSON');
const read=async path=>JSON.parse(await readFile(path,'utf8'));
const data=combineNeighborhood(await read(buildingFile),await read(roadFile));
await writeFile(output,JSON.stringify(data)+'\n',{flag:'wx'});
console.log(JSON.stringify(data.summary,null,2));
