export const geographicVenues=Object.freeze({
 'hq1-northleftchef':{anchor:'nlc',number:5601,doors:['cafe','studio']},
 'hq1-nnb-gym':{anchor:'nnb',number:2021,doors:['main']}
});
// Address points alone are not entrance evidence. Require reviewed exterior poses.
export function geographicArrival(data,venueId,doorId,world){
 const venue=geographicVenues[venueId];if(!venue)return null;
 const door=doorId||venue.doors[0];if(!venue.doors.includes(door))return null;
 const anchor=data.venueAnchors?.find(a=>a.id===venue.anchor);
 if(!anchor?.addressId||!anchor.footprintIds?.length||!anchor.point?.every(Number.isFinite))return null;
 const pose=anchor.reviewedEntrances?.find(p=>p.id===door);
 if(!pose||pose.verified!==true||!pose.evidence||![pose.x,pose.z,pose.heading].every(Number.isFinite))return null;
 if(Math.hypot(pose.x-anchor.point[0],pose.z-anchor.point[1])>100||!world.clear(pose.x,pose.z))return null;
 return {x:pose.x,z:pose.z,heading:pose.heading,venueId,door};
}
