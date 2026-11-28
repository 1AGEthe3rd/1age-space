import {javan} from './javan.mjs';
// Reviewed public fact overlay; never changes or creates physical/virtual occupancy.
export function withJavanProperty(catalog){
 if(catalog?.schemaVersion!==1||!Array.isArray(catalog.properties)||!Array.isArray(catalog.sources)||!Array.isArray(catalog.businessProfiles))throw Error('Unsupported catalog');
 if(catalog.properties.some(p=>p.id===javan.placeId))return catalog;
 const source={id:'src-javan-contact',title:'Javan Imports official visit information',url:javan.contact,kind:'operator',checkedAt:javan.checkedAt,publishedAt:null,scope:['address','use'],rights:'Public facts only; no media, affiliation or reuse rights.'};
 const business={id:javan.id,name:javan.name,propertyId:javan.placeId,sourceIds:[source.id],relationship:'operator_listed',checkedAt:javan.checkedAt};
 const property={id:javan.placeId,name:javan.name,address:{line1:'4545 NE Martin Luther King Jr. Blvd',city:'Portland',region:'Oregon',countryCode:'US',postalCode:'97211'},coordinates:null,categories:['commercial'],district:'Soul District · HQ1',description:'Japanese vehicle dealership identified on its official website. An independent World showroom preview is not a lease, property claim, merchant agreement or surveyed interior.',verification:{status:'source_checked',sourceIds:[source.id],checkedAt:javan.checkedAt,fields:['address','use']},physical:{status:'unknown',listingId:null,sourceIds:[],verifiedAt:null,expiresAt:null},virtual:{status:'not_offered',spaceIds:[]},buildingIds:[],businessIds:[business.id],worldDestination:null,updatedAt:javan.checkedAt};
 if(catalog.sources.some(s=>s.id===source.id)||catalog.businessProfiles.some(b=>b.id===business.id))throw Error('Unresolved Javan record conflict');
 return {...catalog,sources:[...catalog.sources,source],businessProfiles:[...catalog.businessProfiles,business],properties:[...catalog.properties,property]};
}
