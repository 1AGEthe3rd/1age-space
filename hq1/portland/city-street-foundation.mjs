import {PORTLAND_GIS_SOURCES} from '../roads/portland/source-registry.mjs';
import {lonLatToUtm10N} from '../roads/portland/coordinate-transform.mjs';
const origin=[-122.66,45.55],base=lonLatToUtm10N(...origin);
export function project(point){
 const [lon,lat]=point;
 if(!Number.isFinite(lon)||!Number.isFinite(lat)||lon< -126||lon> -120||lat<42||lat>49)throw Error('Outside regional UTM review extent: '+JSON.stringify(point));
 const p=lonLatToUtm10N(lon,lat);
 return [Math.round((p.x-base.x)*100)/100,Math.round((base.y-p.y)*100)/100];
}
import {acquireStreetInventory} from '../../world/geography/street-inventory.mjs';
export const source=PORTLAND_GIS_SOURCES.centerlines.queryUrl;
export function acquireCityStreets(fetchImpl=fetch){return acquireStreetInventory({source,project,fetchImpl,projection:'EPSG:32610',origin:[-122.66,45.55],scope:'Portland area geocoding layer; municipal boundary coverage not yet independently verified',normalize:p=>({name:p.FULL_NAME||[p.PREFIX,p.STREETNAME,p.FTYPE,p.SUFFIX].filter(Boolean).join(' '),nodes:[p.PDX_F_NODE??null,p.PDX_T_NODE??null],levels:[p.F_ZLEV??null,p.T_ZLEV??null],structure:p.STRUC_TYPE??null,direction:p.DIRECTION??null,type:p.TYPE??null,classification:p.CFCC??null})});}
