import {writeFile} from 'node:fs/promises';
import {buildTerrainReview,terrainMesh} from '../hq1/portland/terrain-review.mjs';
const output=process.argv[2];if(!output)throw Error('Usage: node scripts/export-hq1-terrain.mjs OUTPUT_JSON');
const d=await buildTerrainReview();
for(const grid of d.grids)terrainMesh(grid);
await writeFile(output,JSON.stringify(d)+'\n',{flag:'wx'});
console.log('Unavailable terrain patches: '+JSON.stringify(d.unavailable));
console.log(JSON.stringify(d.grids.map(g=>({id:g.id,samples:g.samples.length,minimum:Math.min(...g.samples.map(s=>s.elevationMeters)),maximum:Math.max(...g.samples.map(s=>s.elevationMeters)),status:g.status})),null,2));
