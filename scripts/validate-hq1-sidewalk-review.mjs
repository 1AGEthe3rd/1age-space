import {readFile} from 'node:fs/promises';
import {createSidewalkNetwork} from '../hq1/portland/sidewalk-network.mjs';
const data=JSON.parse(await readFile(process.argv[2],'utf8'));
const network=createSidewalkNetwork(data);
const stations=data.stations.map(s=>({id:s.id,seed:network.seedNear(s.point,30)}));
const mlk=data.layers.pedestrian.records.filter(r=>/\bMLK\b|\bKING\b/i.test(String(r.street??''))).map(r=>({id:r.id,seed:network.seedNear(r.paths[0][Math.floor(r.paths[0].length/2)],30)}));
if(!stations.some(r=>r.seed)||!mlk.some(r=>r.seed))throw Error('No usable station or MLK review seeds');
console.log(JSON.stringify({summary:network.summary,stationReviewSeeds:stations.filter(r=>r.seed).length,mlkReviewSeeds:mlk.filter(r=>r.seed).length,stations},null,2));
