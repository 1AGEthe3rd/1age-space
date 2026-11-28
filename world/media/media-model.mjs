// Shared media metadata contract. No schedules, discovery API, downloads or paid access.
// Explicit review is required before a record is supplied by the trusted venue catalogue.
export const labels=Object.freeze(['Live','Full Game','Replay','Highlights','Upcoming','External Viewing','Unavailable']);
const videoIdPattern=/^[A-Za-z0-9_-]{11}$/;
export function youtubeWatchUrl(id){return typeof id==='string'&&videoIdPattern.test(id)?'https://www.youtube.com/watch?v='+id:null;}
export function playbackDecision(asset){
 if(!asset||asset.provider!=='youtube'||!youtubeWatchUrl(asset.videoId)||asset.authorization!=='reviewed'||asset.revoked===true||!labels.includes(asset.label)||!asset.sourceId)return {kind:'unavailable',url:null};
 if(asset.label==='Upcoming'||asset.label==='Unavailable')return {kind:'unavailable',url:null};
 const watch=youtubeWatchUrl(asset.videoId);
 if(asset.label==='External Viewing'||asset.embeddingAllowed!==true)return {kind:'external',url:watch};
 return {kind:'embed',url:'https://www.youtube.com/embed/'+asset.videoId+'?autoplay=0&playsinline=1&controls=1',watch};
}
export function eligibleMedia(venue,assets){
 const sources=new Set(venue.approvedSourceIds||[]);
 return assets.filter(asset=>asset&&asset.venueId===venue.id&&sources.has(asset.sourceId)&&playbackDecision(asset).kind!=='unavailable');
}
export function presentationTitle(asset,spoilerFree=false){
 if(!spoilerFree)return asset.title||asset.label;
 return [asset.label,asset.eventDate||'Date unconfirmed'].join(' · ');
}
