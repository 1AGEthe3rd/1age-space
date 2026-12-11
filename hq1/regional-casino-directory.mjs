// Independent virtual venue references; no affiliation or surveyed layout.
export const regionalVenues=Object.freeze([
 {id:'ilani',name:'ilani Casino Resort',title:'ilani · independent 1AGE concept',address:'1 Cowlitz Way, Ridgefield, WA',source:'https://ilaniresort.com/about-ilani/directions/',road:'I-5 Exit 16',amenities:['hotel','dining','retail','events'],palette:{wall:'#647b70',lounge:'#365b51',carpet:'#344e49',trim:'#c7a879'}},
 {id:'spirit-mountain',name:'Spirit Mountain Casino',title:'Spirit Mountain · independent 1AGE concept',address:'27100 SW Salmon River Hwy, Grand Ronde, OR',source:'https://spiritmountain.com/getting-here/',road:'Highway 18',amenities:['hotel','dining','events'],palette:{wall:'#997859',lounge:'#73523d',carpet:'#634d38',trim:'#c9ab79'}},
 {id:'chinook-winds',name:'Chinook Winds Casino Resort',title:'Chinook Winds · independent 1AGE concept',address:'1777 NW 44th Street, Lincoln City, OR',source:'https://www.chinookwindscasino.com/contact/',road:'NW 44th Street',amenities:['hotel','arcade','fitness','golf'],palette:{wall:'#64899b',lounge:'#436a80',carpet:'#354e70',trim:'#c4d0ce'}}
].map(Object.freeze));
export const regionalVenue=id=>regionalVenues.find(v=>v.id===id);
