import {readFile,writeFile} from 'node:fs/promises';
import {buildSignalSites,fetchSiteRoads} from '../hq1/portland/signal-sites.mjs';
const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('Usage: input output');
const d=buildSignalSites(JSON.parse(await readFile(input,'utf8')),await fetchSiteRoads());
if(!d.sites.length)throw Error('No associated sites');
await writeFile(output,JSON.stringify(d)+'\n',{flag:'wx'});console.log(JSON.stringify(d.summary,null,2));
console.log('MLK candidates: '+JSON.stringify(d.sites.filter(s=>s.priorities.includes('MLK')).map(s=>({id:s.id,streets:s.streetNames,distanceMeters:s.distanceMeters}))));
