// Original virtual furnishings, not as-built PDX floor plan or retailer placement.
export const pdxReferences=Object.freeze({
 architecture:'https://www.zgf.com/work/5683-port-of-portland-pdx-airport-main-terminal-expansion',
 map:'https://www.flypdx.com/Map',
 concessions:'https://www.flypdx.com/Stories/main-terminal-concessions-opening?culture=en',
 shops:'https://www.flypdx.com/Map/search/Shop?culture=en',
 dining:'https://www.flypdx.com/Map/search/Breakfast'
});
export const pdxPublicDirectory=Object.freeze([
 {name:"Powell's City of Books",kind:'Books',source:'https://www.flypdx.com/stories/new-local-places-to-eat-and-shop-opening-at-pdx'},
 {name:'Portland Gear',kind:'Retail',source:pdxReferences.shops},
 {name:'Portland Coffee Roasters',kind:'Coffee',source:'https://www.flypdx.com/Map/search/Coffee'},
 {name:'Stumptown Coffee',kind:'Coffee',source:'https://www.flypdx.com/Map/search/Coffee'},
 {name:'The Country Cat',kind:'Food',source:pdxReferences.dining},
 {name:'Blue Star Donuts',kind:'Food',source:'https://www.pdx.com/Map/poi/BlueStar'}
]);
// These bays have no association with the listed merchants; they are authored demo displays.
export const pdxDisplayBays=Object.freeze([
 {x:-10.7,z:3,w:2.2,d:2.8,type:'books'},
 {x:10.7,z:3,w:2.2,d:2.8,type:'retail'},
 {x:-10.7,z:-4,w:2.2,d:2.8,type:'cafe'},
 {x:10.7,z:-4,w:2.2,d:2.8,type:'market'}
].map(Object.freeze));
export function pdxDetailBlocked(x,z,r=.3){
 return pdxDisplayBays.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
}
export function buildPdxDetail(terminal,box,sign){
 const add=(...args)=>box(terminal,...args);
 for(const side of [-1,1]){
  // Refined check-in counter equipment within the original counter collision envelope.
  for(let z=11;z<=16;z+=2.5){
   add(side*10.7,1.17,z+.5,1.1,.05,.32,'#434d4b');
   add(side*10.9,1.43,z-.052,.43,.42,.035,'#8da8ac');
   add(side*11.25,1.20,z-.45,.44,.14,.48,'#87918c');
  }
  // Seat arms and legs inside the original seating collision envelope.
  for(let z=-17;z<=-10;z+=2.3){
   for(const a of [-1.12,0,1.12]){add(side*10.4+a,.62,z,.055,.18,.52,'#b2b7ab');add(side*10.4+a,.24,z,.085,.43,.43,'#687773');}
  }
  // High-level wayfinding and pendant fixtures, outside player headroom.
  for(const z of [-15,-5,5,15]){
   add(side*7.9,4.98,z,.06,1.2,.06,'#5d625c');add(side*7.9,4.36,z,.68,.14,.68,'#f0dfb6');
  }
 }
 for(const b of pdxDisplayBays){
  const {x,z,w,d,type}=b,side=Math.sign(x);
  add(x,.46,z,w,.92,d,'#a08d73');add(x,.97,z,w,.10,d,'#d5c5aa');
  add(x+side*.85,1.65,z,.22,1.25,d,'#6d7770');
  if(type==='books'||type==='retail'||type==='market'){
   for(const level of [1.12,1.56,2]){
    add(x+side*.55,level,z,.65,.065,d-.12,'#b8a78c');
    for(let j=0;j<7;j++)add(x+side*.55,level+.18,z-1.08+j*.36,.32,.30,.23,['#607d7a','#bba17d','#7f6c64','#87999a'][(j+Math.round(level*10))%4]);
   }
  }else{
   add(x,1.19,z-.62,.68,.38,.62,'#526362');add(x,1.48,z-.62,.56,.18,.48,'#9aa8a5');
   for(let j=0;j<4;j++)add(x-side*.35,1.13,z+.1+j*.23,.14,.22,.14,'#e8dfce');
  }
  sign(terminal,({books:'Books · virtual display',retail:'Local goods · virtual display',cafe:'Coffee · virtual display',market:'Market · virtual display'})[type],x,2.65,z+1.32,2.8);
 }
 sign(terminal,'Local concessions · directory in menu',0,4.4,4,9);
 sign(terminal,'Demo gate · no real flight assignment',0,4.1,-18,8);
}
