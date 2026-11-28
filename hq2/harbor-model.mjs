// Original schematic public environments, not surveyed coordinates or casino floorplans.
export const harborSuites=Object.freeze({
 waterfront:Object.freeze({parent:'national-harbor',title:'National Harbor · Waterfront',address:'Prince George’s County, Maryland',type:'harbor-waterfront'}),
 arrival:Object.freeze({parent:'mgm-national-harbor',title:'1AGE Harbor Resort · Arrival',address:'National Harbor, Maryland',type:'harbor-arrival'}),
 resort:Object.freeze({parent:'mgm-national-harbor',title:'1AGE Harbor Resort · Concept',address:'National Harbor, Maryland',type:'harbor-resort'})
});
const freezeRows=rows=>Object.freeze(rows.map(Object.freeze));
export const layout=Object.freeze({
 waterfront:Object.freeze({bounds:Object.freeze([-14,14,-23,23]),spawn:20,blocks:freezeRows([[-13,-5,-19,-11],[-13,-5,-7,1],[-13,-5,5,13],[-2,2,-20,-17],[7,10,-17,-13],[7.5,13,-4,4]]),stations:freezeRows([
  {id:'resort-transfer',title:'Resort arrival preview',x:-3,z:-15,target:'arrival'},
  {id:'wheel',title:'Capital Wheel',x:6,z:-11,description:'Observation wheel landmark study. The ride is not implemented.'},
  {id:'marina',title:'Potomac waterfront',x:7,z:10,description:'Marina and future water-taxi connection. No boat service is active.'}
 ])}),
 arrival:Object.freeze({bounds:Object.freeze([-20,20,-15,20]),spawn:17,blocks:freezeRows([[-19,19,-15,-5],[-18,-13,2,9],[13,18,2,9],[-4.4,-4,-.5,-.1],[4,4.4,-.5,-.1]]),stations:freezeRows([
  {id:'resort-door',title:'Enter resort',x:0,z:-3,target:'resort'},
  {id:'waterfront-shuttle',title:'Waterfront preview',x:-9,z:12,target:'waterfront'}
 ])}),
 resort:Object.freeze({bounds:Object.freeze([-14,14,-19,19]),spawn:16,blocks:freezeRows([[-13,-7,-16,-8],[7,13,-16,-8],[-12,-7,-3,3],[7,12,-3,3],[-3,3,-14,-11],[-2.2,2.2,-3,0]]),stations:freezeRows([
  {id:'waterfront-transfer',title:'Return to arrival plaza',x:-5,z:12,target:'arrival'},
  {id:'dining',title:'Dining lounge',x:-5,z:-5,description:'Original resort lounge concept. No actual restaurant or booking service.'},
  {id:'theater',title:'Theater entrance',x:5,z:-5,description:'Future entertainment venue. No performance schedule or booking service.'},
  {id:'practice',title:'Free practice table',x:0,z:2,description:'Independent 21+ development review. Fictional chips only; no value or prizes.',practice:true}
 ])})
});
export function harborClear(zone,x,z){
 const l=layout[zone];if(!l||!Number.isFinite(x)||!Number.isFinite(z))return false;
 const [left,right,top,bottom]=l.bounds;
 return x>left+.35&&x<right-.35&&z>top+.35&&z<bottom-.35&&!l.blocks.some(([a,b,c,d])=>x>=a-.35&&x<=b+.35&&z>=c-.35&&z<=d+.35);
}
export function harborZone(suite){return suite===harborSuites.waterfront?'waterfront':suite===harborSuites.resort?'resort':suite===harborSuites.arrival?'arrival':null;}
