import {javan} from './javan.mjs';
import {searchPlaces} from './search.mjs';
export const portlandPlaces=Object.freeze([
 {id:javan.placeId,name:javan.name,address:javan.address,category:javan.category,access:'interior',href:'./javan/',secondaryHref:'?stop=javan-showroom',secondaryLabel:'Visit exterior',description:'Independent virtual showroom; actual inventory on dealer website.'},
 {id:'hq1-javan-lot',name:'Javan Imports test-drive lot',address:javan.address,category:'Vehicle demonstration',access:'exterior',href:'?stop=javan-lot'},
 {id:'hq1-nnb-gym',name:'No Name Besuto',category:'Boxing gym',access:'external',href:'https://nonamebesuto.com/'},
 {id:'hq1-northleftchef',name:'NorthLeftChef',address:'5601 NE MLK Jr Boulevard',category:'Virtual café',access:'external',href:'https://northleftchef.com/'},
 {id:'hq1-alberta-workroom',name:'Alberta Workroom',category:'Original virtual space',access:'interior',href:'?inside=hq1-alberta-workroom'},
 ...[['openhaus','openHAUS','5020 NE MLK Jr Boulevard'],['church','Church frontage','NE MLK Jr Boulevard'],['killingsworth','NE Killingsworth','NE MLK Jr Boulevard'],['jarrett','NE Jarrett Street','NE MLK Jr Boulevard'],['webster','NE Webster Street','NE MLK Jr Boulevard'],['sumner','NE Sumner Street','NE MLK Jr Boulevard'],['roselawn','NE Roselawn Street','NE MLK Jr Boulevard'],['emerson','NE Emerson Street','NE MLK Jr Boulevard'],['jessup','NE Jessup Street','NE MLK Jr Boulevard'],['retro','Retro Game Bar exterior','NE MLK Jr Boulevard']].map(([id,name,address])=>({id:'hq1-'+id,name,address,category:'Street destination',access:'exterior',href:'?stop='+id})),
 {id:'hq1-max-yellow',name:'MAX Yellow Line',category:'Transit',access:'transit',href:'?rail=yellow'},
 {id:'hq1-max-red',name:'MAX Red Line',category:'Transit',access:'transit',href:'?rail=red'},
 {id:'hq1-pdx',name:'Portland International Airport (PDX)',category:'Airport',access:'transit',href:'?airport=pdx'},
 {id:'hq1-javan-verified-models',name:'Javan Imports exact vehicle models',category:'Future authorized merchant assets',access:'planned',description:'Subject to dealer approval and verified reference rights.'}
].map(Object.freeze));
export function portlandResults(properties=[],options={}){
 const known=new Set(portlandPlaces.map(p=>p.id));
 const catalog=properties.filter(p=>p.address?.city==='Portland'&&p.address?.region==='Oregon'&&!known.has(p.id)).map(p=>({id:p.id,name:p.name,address:p.address.line1,category:'Property record',description:p.description,access:'catalog',href:'../catalog.html?property='+encodeURIComponent(p.id)}));
 return searchPlaces([...portlandPlaces,...catalog],options);
}
