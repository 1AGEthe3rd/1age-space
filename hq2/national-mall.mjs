// Approximate central Mall landscape in HQ2's existing coordinate frame.
// Public NPS landscape reference, not a survey or complete monument reconstruction.
// https://www.nps.gov/nama/learn/management/turf-management-guide-chapter-1-section-1.htm
import {outsidePool,addPoolSurfaces} from './reflecting-pool.mjs';
export const mallBounds=Object.freeze([-5180,-2520,-2280,-2280]);
export const mallTiles=Object.freeze(Array.from({length:10},(_,i)=>(i-17)+'_-8'));
export const mallArrival=Object.freeze([-3000,-2441]);
export const mallLookAt=Object.freeze([-3600,-2400]);
const rect=(l,t,r,b)=>[[[l,t],[r,t],[r,b],[l,b],[l,t]]];
export const mallPaths=Object.freeze([
 ...[-2490,-2441,-2359,-2310].map(z=>Object.freeze([-5180,z-2.8,-2280,z+2.8])),
 ...[-5130,-4880,-4630,-4380,-4130,-3880,-3695,-3440,-3185,-2930,-2675,-2420,-2325].map(x=>Object.freeze([x-2.8,-2520,x+2.8,-2280]))
]);
export const mallTrees=Object.freeze([...Array.from({length:36},(_,i)=>-3718+i*40),...Array.from({length:36},(_,i)=>-5158+i*40)]
 .flatMap(x=>[-2470,-2457,-2343,-2330].map(z=>[x,z]))
 .filter(([x,z])=>!mallPaths.some(([l,t,r,b])=>x>=l-3&&x<=r+3&&z>=t-3&&z<=b+3))
 .map(Object.freeze));
export function inMall(x,z){const [l,t,r,b]=mallBounds;return x>=l&&x<=r&&z>=t&&z<=b;}
export function mallTile(key){
 if(!mallTiles.includes(key))return null;
 const [column]=key.split('_').map(Number);
 const [left,t,right,b]=mallBounds,l=Math.max(left,column*320),r=Math.min(right,(column+1)*320);
 const tile={previewGround:{left:l,right:r,top:t,bottom:b},dc:{buildings:[],surfaces:[]},osm:{roads:[],props:[],parks:[rect(l,t,r,b)]}};
 for(const [a,c,d,e] of mallPaths.flatMap(outsidePool)){
  const x0=Math.max(l,a),x1=Math.min(r,d);
  if(x1>x0)tile.dc.surfaces.push(['walkway',rect(x0,c,x1,e)]);
 }
 addPoolSurfaces(tile);
 for(const [x,z] of mallTrees)if(x>=l&&x<r)tile.osm.props.push(['tree',x,z]);
 return tile;
}
export function mallTreeBlocks(x,z){
 return mallTrees.some(([a,b])=>(x-a)**2+(z-b)**2<.55**2);
}
