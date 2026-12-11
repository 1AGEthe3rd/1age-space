import {regionalVenue} from './regional-casino-directory.mjs';
// Broad geographic corridor references, not turn-by-turn routes or verified continuous geometry.
const corridors=Object.freeze({
 ilani:['Portland HQ1','I-5 north','Ridgefield','ilani'],
 'spirit-mountain':['Portland HQ1','Oregon Highway 18','Grand Ronde','Spirit Mountain'],
 'chinook-winds':['Portland HQ1','Oregon Highway 18','Lincoln City','Chinook Winds']
});
export function regionalJourney(id){const venue=regionalVenue(id);if(!venue)return null;return {id,stops:[...corridors[id]],address:venue.address,source:venue.source,mode:'separate-scene',continuous:false};}
export function regionalSelection(search){const id=new URLSearchParams(search).get('venue');return regionalVenue(id)?.id||'ilani';}
