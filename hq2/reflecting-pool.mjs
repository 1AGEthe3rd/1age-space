// Original schematic landscape; dimensions rounded from NPS Event Operations Guide §6.1.
// Pool and promenades share existing world-space tiles and water shader.
export const pool=Object.freeze({left:-4900,right:-4282,top:-2425.5,bottom:-2374.5,arrival:Object.freeze([-4870,-2431]),lookAt:Object.freeze([-4282,-2400])});
export function poolContains(x,z,margin=0){
 return x>pool.left+margin&&x<pool.right-margin&&z>pool.top+margin&&z<pool.bottom-margin;
}
export function poolBlocks(x,z){return poolContains(x,z,-.25);}
const rect=(l,t,r,b)=>[[[l,t],[r,t],[r,b],[l,b],[l,t]]];
export const poolWalks=Object.freeze([
 [pool.left-5,pool.top-6,pool.right+5,pool.top],
 [pool.left-5,pool.bottom,pool.right+5,pool.bottom+6],
 [pool.left-6,pool.top,pool.left,pool.bottom],
 [pool.right,pool.top,pool.right+6,pool.bottom]
].map(Object.freeze));
// Split intersecting paths so no paved strip hides the pool water.
export function outsidePool([l,t,r,b]){
 const a=Math.max(l,pool.left),c=Math.max(t,pool.top),d=Math.min(r,pool.right),e=Math.min(b,pool.bottom);
 if(a>=d||c>=e)return [[l,t,r,b]];
 return [[l,t,a,b],[d,t,r,b],[a,t,d,c],[a,e,d,b]].filter(([x,z,u,v])=>u>x&&v>z);
}
export function addPoolSurfaces(tile){
 const {left:l,right:r}=tile.previewGround;
 function push(kind,[a,t,b,d]){const x=Math.max(a,l),u=Math.min(b,r);if(u>x)tile.dc.surfaces.push([kind,rect(x,t,u,d)]);}
 push('water',[pool.left,pool.top,pool.right,pool.bottom]);
 for(const walk of poolWalks)push('walkway',walk);
}
