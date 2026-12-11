// Source-confirmed public identity, not a tenant/doorway/site survey or merchant approval.
export const reviewed='2026-12-10';
export const commercialEvidence=Object.freeze({
 'portland-ca-phe':{source:'https://www.portlandcaphe.com/locations-hours',basis:'operator location page',streetNumber:2601,kind:'cafe'},
 'natural-grocers':{source:'https://www.naturalgrocers.com/store/portland-mlk',basis:'operator store page',streetNumber:5055,kind:'grocery'},
 'kees-loaded':{source:'https://www.travelportland.com/food-carts/mlk-street-food/',basis:'tourism directory and food-cart address',streetNumber:3625,kind:'cart-pod'},
 'park-the-carts':{source:'https://www.travelportland.com/food-carts/park-the-carts/',basis:'tourism directory and food-cart address',streetNumber:7339,kind:'cart-pod'}
});
export const cartPods=Object.freeze({
 'kees-loaded':Object.freeze({name:'MLK Street Food',address:'3625 NE Martin Luther King Jr Blvd',count:8,coveredSeating:null,source:commercialEvidence['kees-loaded'].source,vendors:[{name:"Kee's #Loaded Kitchen",source:'https://pdx.eater.com/venue/46130/kee-s-loaded-kitchen'}]}),
 'park-the-carts':Object.freeze({name:'Park the Carts',address:'7339 NE Martin Luther King Jr Blvd',count:8,coveredSeating:true,source:commercialEvidence['park-the-carts'].source,vendors:[{name:'Electric Rice Company',source:'https://www.electricricecompany.com/'},{name:'Bobablastic – MLK',source:commercialEvidence['park-the-carts'].source},{name:'Desperados Sandwiches',source:commercialEvidence['park-the-carts'].source}]})
});
export function commercialProfile(category=''){
 const c=String(category).toLowerCase();
 if(/grocery|health food/.test(c))return {kind:'grocery',trim:'#526349',base:'#b5aa92',glazing:'#637c7b',awning:true};
 if(/coffee|cafe|café/.test(c))return {kind:'cafe',trim:'#594c3e',base:'#ad8872',glazing:'#526f77',awning:true};
 if(/restaurant|catering|sports bar/.test(c))return {kind:'restaurant',trim:'#624c43',base:'#b4a18b',glazing:'#56727b',awning:true};
 if(/auto dealer|car dealership|imports/.test(c))return {kind:'auto',trim:'#4a5557',base:'#a7aeaa',glazing:'#698187',awning:false};
 if(/coworking|workspace|office|association/.test(c))return {kind:'office',trim:'#385c59',base:'#a0a69e',glazing:'#657f84',awning:false};
 if(/arcade|video game/.test(c))return {kind:'arcade',trim:'#4b3e56',base:'#9b899b',glazing:'#546471',awning:true};
 return {kind:'commercial',trim:'#555a52',base:'#afa89b',glazing:'#63747a',awning:false};
}
// Original review layout. The listed count is sourced, coordinates and finishes are not.
export function cartLayout(id){
 if(!Object.hasOwn(cartPods,id))return null;const pod=cartPods[id];
 return {pod,layoutStatus:'original-virtual-layout-not-surveyed',carts:Array.from({length:pod.count},(_,i)=>({x:i<4?-6.8:6.8,z:-7.5+(i%4)*5,w:2.6,d:4.1,facing:i<4?1:-1})),seats:[{x:0,z:-5},{x:0,z:0},{x:0,z:5}],bounds:{minX:-10,maxX:10,minZ:-11,maxZ:12}};
}
