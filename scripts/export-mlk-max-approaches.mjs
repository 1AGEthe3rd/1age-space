import {readFile,writeFile} from 'node:fs/promises';
import {enrichStationApproaches} from '../hq1/portland/mlk-max-approaches.mjs';
const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('Usage: node scripts/export-mlk-max-approaches.mjs INPUT_JSON OUTPUT_JSON');
const d=await enrichStationApproaches(JSON.parse(await readFile(input,'utf8')));
await writeFile(output,JSON.stringify(d)+'\n',{flag:'wx'});
console.log(JSON.stringify({summary:d.summary,stations:d.scenes.map(s=>({id:s.id,nearby:Object.fromEntries(Object.entries(s.nearby).map(([k,v])=>[k,v.length])),approachRecords:s.approachIds.length,mlkReferenceRecords:s.mlkReferenceIds.length,stopEvidence:s.stopEvidence.map(e=>({stopId:e.stopId,sidewalkDistance:e.sidewalks[0]?.distanceMeters??null,crossingDistance:e.crossings[0]?.distanceMeters??null}))}))},null,2));
