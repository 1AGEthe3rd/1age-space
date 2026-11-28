// Venue metadata is not proof of affiliation or permission to use footage.
// Sources are empty until official publisher identity, embedding and applicable rights are reviewed.
export const venues=Object.freeze([
 {id:'portland-moda-center',cityId:'portland',name:'Moda Center',teams:['Portland Trail Blazers'],sports:['basketball'],approvedSourceIds:[]},
 {id:'washington-capital-one-arena',cityId:'washington-dc',name:'Capital One Arena',teams:['Washington Wizards','Washington Capitals'],sports:['basketball','ice-hockey'],approvedSourceIds:[]},
].map(v=>Object.freeze({...v,teams:Object.freeze(v.teams),sports:Object.freeze(v.sports),approvedSourceIds:Object.freeze(v.approvedSourceIds)})));
// Google documents this video ID as an IFrame example; isolated technical demo, not sports footage.
export const technicalDemo=Object.freeze({venueId:'technical-demo',sourceId:'youtube-documentation-demo',provider:'youtube',videoId:'M7lc1UVf-VE',title:'YouTube documentation playback example',label:'Replay',authorization:'reviewed',embeddingAllowed:true});
