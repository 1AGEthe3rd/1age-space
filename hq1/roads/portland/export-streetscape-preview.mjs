import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildStreetscapePreview} from './streetscape-preview.mjs';

const [assetDir,profileFile,lon,lat,output]=process.argv.slice(2);
if (!assetDir || !profileFile || !lon || !lat || !output) {
  throw new Error('Usage: node export-streetscape-preview.mjs ASSET_DIR PROFILES_JSON ORIGIN_LON ORIGIN_LAT OUTPUT_JSON');
}
const keys=['streetSurface','curbsShoulders','lineMarkings','sidewalks','curbRamps'];
const read=async path=>JSON.parse(await readFile(path,'utf8'));
const assets=Object.fromEntries(await Promise.all(keys.map(async key=>[key,await read(join(assetDir,key+'.geojson'))])));
const roadProfiles=await read(profileFile);
const result=buildStreetscapePreview({assets,roadProfiles,originLonLat:[Number(lon),Number(lat)]});
await writeFile(output,JSON.stringify(result)+'\n',{flag:'wx'});
console.log(JSON.stringify(result.summary,null,2));
