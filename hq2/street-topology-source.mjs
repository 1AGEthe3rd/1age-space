import {acquireStreetInventory} from '../world/geography/street-inventory.mjs';
import {createGeographicFrame} from '../world/gameplay/geographic-frame.mjs';
const origin=[-76.98865,38.86735],frame=createGeographicFrame({longitude:origin[0],latitude:origin[1]});
export const source='https://ddotgis.dc.gov/arcgis/rest/services/RoadwayBlocks/RoadwayBlocks/MapServer/3/query';
export function acquireTopologyInventory(fetchImpl=fetch){return acquireStreetInventory({source,fetchImpl,origin,projection:'WGS84 local tangent plane horizontal reference',scope:'DDOT SubBlock intersection identifiers; separate source inventory, no automatic merge',project:([lon,lat])=>{const {x,z}=frame.project(lat,lon,0);return [x,z];},normalize:p=>({name:p.RouteName??null,routeId:p.RouteID??null,subblock:p.SubBlockID??null,type:p.RoadType??null,nodes:[p.FromIntersectionID??null,p.ToIntersectionID??null]})});}
