// One regional observation and solar clock per metro area; no invented live readings.
export const weatherRegions=Object.freeze({
 dc:Object.freeze({station:'KDCA',latitude:38.86,longitude:-76.99,timeZone:'America/New_York'}),
 portland:Object.freeze({station:'KPDX',latitude:45.56,longitude:-122.67,timeZone:'America/Los_Angeles'})
});
export function weatherPreview(search=''){
 const value=new URLSearchParams(search).get('weatherPreview');
 return ['rain','clear','snow','cloud'].includes(value)?value:null;
}
export function isOutdoorHarbor(zone){return ['waterfront','arrival','alexandria','alexandriaStation'].includes(zone);}
export function withWeatherPreview(url,search=''){
 const preview=weatherPreview(search);
 if(!preview)return url;
 const [path,hash]=url.split('#'),sep=path.includes('?')?'&':'?';
 return path+sep+'weatherPreview='+encodeURIComponent(preview)+(hash?'#'+hash:'');
}
