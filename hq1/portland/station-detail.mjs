// Distinctive original finishes within the compressed playable rail scene.
// Station names and amenity references: TriMet. No surveyed dimensions, copied artwork or live arrival feed.
export const stationSource='https://trimet.org/max/stations.htm';
export const yellowArtSource='https://trimet.org/publicart/yellowline.htm';
const profiles={
 'Interstate/Rose Quarter':['#596d68','#a8b6ae','urban transfer'],
 'Albina/Mississippi':['#795f4d','#b4aa94','industrial neighborhood'],
 'Overlook Park':['#5e7257','#a6b39b','park neighborhood'],
 'N Prescott St':['#874d40','#778e90','rainwater / maritime reference'],
 'N Killingsworth St':['#914e43','#ad8b72','neighborhood station'],
 'Rosa Parks':['#746957','#a6aaa3','neighborhood station'],
 'N Lombard TC':['#536f73','#a4b3b2','bus transfer'],
 'Kenton/N Denver Ave':['#4f685e','#c3ab8a','historic commercial district'],
 'Delta Park/Vanport':['#65765a','#a6b09a','park and history'],
 'Expo Center':['#52666c','#b3b9ad','terminal'],
 'Rose Quarter TC':['#566d70','#a7b7b6','urban transfer'],
 'Convention Center':['#617b83','#b2c1c4','urban'],
 'NE 7th Ave':['#6b7278','#aeb4b5','urban'],
 'Lloyd Center/NE 11th Ave':['#74695e','#b4aea5','urban'],
 'Hollywood/NE 42nd Ave':['#5e6e72','#a3b3b7','transfer'],
 'NE 60th Ave':['#6d7766','#b0b7a6','neighborhood'],
 'NE 82nd Ave':['#716c60','#b3ada0','neighborhood'],
 'Gateway/NE 99th Ave TC':['#526d79','#a7b7bf','bus transfer'],
 'Parkrose/Sumner TC':['#566f73','#a2b8b5','bus transfer'],
 'Cascades':['#68766b','#afbaaa','commercial area'],
 'Mt Hood Ave':['#657780','#b2bdc3','commercial area'],
 'Portland International Airport':['#506e78','#aebfc6','airport terminal']
};
export function stationProfile(name){const row=profiles[name];return row?{frame:row[0],roof:row[1],context:row[2],source:stationSource,status:'original compressed model, exact placement unverified'}:null;}
export function stationDetailPlan(name){
 const p=stationProfile(name);if(!p)throw Error('Unknown station '+name);
 const items=[],add=(x,y,z,w,h,d,color)=>items.push({x,y,z,w,h,d,color});
 // Above walking headroom: fascia, canopy ribs and lights fit the existing shelter.
 for(const z of [-6.25,6.25])add(-4.3,3.48,z,4.42,.18,.12,p.frame);
 for(const z of [-5,-2.5,0,2.5,5]){add(-4.3,3.37,z,4.15,.10,.12,p.frame);add(-4.15,3.29,z,1.1,.065,.13,'#e4e5cf');}
 add(-6.45,3.49,0,.11,.16,13.0,p.frame);
 // At the back of the platform and outside the existing walkable strip.
 for(const z of [-13,13]){add(-6.48,.88,z,.16,1.76,.16,p.frame);add(-6.48,1.87,z,.16,.21,.55,p.roof);}
 if(!['Kenton/N Denver Ave','Expo Center','Portland International Airport'].includes(name))for(const z of [-5,0,5]){add(-6.32,.36,z,.30,.72,1.5,'#69776d');add(-6.32,.74,z,.34,.10,1.55,p.frame);}
 // Flush surface inlays. Not a new obstacle or measured tactile specification.
 for(const z of [-12,-8,-4,0,4,8,12])add(-3.8,.004,z,3.55,.005,.027,'#8f897c');
 return {profile:p,items};
}
export function buildStationDetail({box,sign,group,z,name}){
 const {profile,items}=stationDetailPlan(name);
 for(const o of items)box(group,o.x,o.y,z+o.z,o.w,o.h,o.d,o.color);
 const board=sign(group,name,-6.42,2.75,z+10.8);board.rotation.y=Math.PI/2;board.scale.setScalar(.64);
 // Names and direction signs are static. Do not present simulated countdowns as live data.
 const info=sign(group,'MAX · Station information',-6.42,2.02,z-10.8);info.rotation.y=Math.PI/2;info.scale.setScalar(.52);
 return profile;
}
