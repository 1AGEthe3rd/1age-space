// Approximate, original review geometry; not official DDOT or OCTO features.
// Topology from public CFA/arena references; local positions/dimensions are estimates.
// Preserve real geographic tile totals and never use these IDs as real property records.
import {downtownCrosswalks} from './downtown-streetscape.mjs';
export const downtownBounds=Object.freeze([-2940,-3515,-2640,-3300]);
export const downtownTiles=Object.freeze(['-10_-11','-9_-11']);
export const downtownArrivals=Object.freeze({station:Object.freeze([-2861,-3487]),arena:Object.freeze([-2841,-3359])});
export const downtownSigns=Object.freeze([
 {text:'GALLERY PLACE · METRO',destinationId:'gallery-place-green',arrival:downtownArrivals.station,face:[-2864,-3487]},
 {text:'CAPITAL ONE ARENA',destinationId:'capital-one-arena',arrival:downtownArrivals.arena,face:[-2838,-3362]}
]);
const rect=(l,t,r,b)=>[[[l,t],[r,t],[r,b],[l,b],[l,t]]];
const roads=[
 ['7th Street NW','secondary',12,[-2850,-3515],[-2850,-3300]],
 ['6th Street NW','secondary',12,[-2730,-3515],[-2730,-3300]],
 ['5th Street NW','secondary',10,[-2648,-3515],[-2648,-3300]],
 ['H Street NW','secondary',12,[-2940,-3500],[-2640,-3500]],
 ['F Street NW','secondary',12,[-2940,-3350],[-2640,-3350]],
 ['Gallery Place Way','service',7,[-2850,-3465],[-2730,-3465]],
 ['G Street NW (west)','residential',8,[-2940,-3425],[-2850,-3425]]
];
export const streetNames=Object.freeze(roads.map(r=>r[0]));
const buildings=[
 ['dc0001-preview-arena',-2838,-3456,-2742,-3362],
 ['dc0002-preview-gallery-block',-2838,-3490,-2742,-3474],
 ['dc0003-preview-west-north',-2929,-3489,-2864,-3437],
 ['dc0004-preview-west-south',-2929,-3413,-2864,-3362],
 ['dc0005-preview-east',-2717,-3489,-2660,-3362],
 ['dc0006-preview-south-west',-2929,-3337,-2864,-3312],
 ['dc0007-preview-south-east',-2838,-3337,-2742,-3312]
];
export function inDowntown(x,z){const [l,t,r,b]=downtownBounds;return x>=l&&x<=r&&z>=t&&z<=b;}
export function downtownTile(key){
 if(!downtownTiles.includes(key))return null;
 const [column]=key.split('_').map(Number),l=Math.max(column*320,downtownBounds[0]),r=Math.min((column+1)*320,downtownBounds[2]);
 const t=downtownBounds[1],b=downtownBounds[3],tile={dc:{buildings:[],surfaces:[]},osm:{roads:[],props:[],parks:[]}};
 // Base plane is supplied below the road mesh by the scene adapter.
 tile.previewGround={left:l,right:r,top:t,bottom:b};
 for(const [name,kind,width,a,end] of roads){
  let p=a,q=end;
  if(a[0]===end[0]){if(a[0]<l||a[0]>=r)continue;}
  else{if(end[0]<=l||a[0]>=r)continue;p=[Math.max(l,a[0]),a[1]];q=[Math.min(r,end[0]),end[1]];}
  tile.osm.roads.push([kind,width,false,[p,q]]);
  // Sidewalk strips flank the road, without covering the road surface.
  const gap=width/2+.65,outer=gap+2.4;
  for(const side of [-1,1]){
   if(p[0]===q[0]){const x0=Math.max(l,Math.min(p[0]+side*gap,p[0]+side*outer)),x1=Math.min(r,Math.max(p[0]+side*gap,p[0]+side*outer));if(x1>x0)tile.dc.surfaces.push(['sidewalk',rect(x0,p[1],x1,q[1])]);}
   else{const z0=Math.max(t,Math.min(p[1]+side*gap,p[1]+side*outer)),z1=Math.min(b,Math.max(p[1]+side*gap,p[1]+side*outer));if(z1>z0)tile.dc.surfaces.push(['sidewalk',rect(p[0],z0,q[0],z1)]);}
  }
 }
 for(const [a,c,d,e] of downtownCrosswalks){
  const x0=Math.max(l,a),x1=Math.min(r,d);
  if(x1>x0&&c>=t&&e<=b)tile.dc.surfaces.push(['crosswalk',rect(x0,c,x1,e)]);
 }
 for(const [id,left,top,right,bottom] of buildings)if((left+right)/2>=l&&(left+right)/2<r)tile.dc.buildings.push([id,rect(left,top,right,bottom)]);
 for(const [x,z] of [[-2860,-3510],[-2840,-3490],[-2740,-3360],[-2860,-3360],[-2720,-3490]])if(x>=l&&x<r)tile.osm.props.push(['traffic_signals',x,z]);
 return tile;
}
