// Shared World/Space employment discovery. No fabricated or expired openings.
export function nearbyEmployment({position,businesses,openings,now=Date.now(),radius=18}){
 if(!Number.isFinite(now)||!Number.isFinite(radius)||radius<=0||![position?.x,position?.z].every(Number.isFinite))return [];
 const active=new Map();
 for(const j of openings){if(!j.id||!j.businessId||j.status!=='open'||j.verified!==true||!j.sourceUrl||!j.title)continue;
 let url;try{url=new URL(j.sourceUrl);}catch{continue;}if(url.protocol!=='https:')continue;
 const expires=Date.parse(j.expiresAt),verified=Date.parse(j.verifiedAt);
 if(!Number.isFinite(expires)||!Number.isFinite(verified)||verified>now||expires<=now||now-verified>86400000)continue;
 if(!active.has(j.businessId))active.set(j.businessId,new Map());active.get(j.businessId).set(j.id,j);}
 return businesses.flatMap(b=>{if(!b.id||![b.x,b.z].every(Number.isFinite))return [];const distance=Math.hypot(b.x-position.x,b.z-position.z),jobs=active.get(b.id);return distance<=radius&&jobs?.size?[{businessId:b.id,distance,openings:[...jobs.values()],label:'NOW HIRING'}]:[];}).sort((a,b)=>a.distance-b.distance);
}
