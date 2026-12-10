// Original incremental streetscape within the existing schematic Gallery Place bounds.
// Coordinates and facade choices are provisional, not surveyed street furniture or businesses.
const junction=(x,z,avenue,street,side)=>Object.freeze({
 intersection:[x,z],post:[x-8.8,z+side*8.8],
 blades:[{label:avenue,angle:Math.PI/2},{label:street,angle:0}]
});
export const downtownJunctions=Object.freeze([
 junction(-2850,-3500,'7th St NW','H St NW',1),
 junction(-2730,-3500,'6th St NW','H St NW',1),
 junction(-2850,-3350,'7th St NW','F St NW',-1),
 junction(-2730,-3350,'6th St NW','F St NW',-1)
]);
export const downtownCrosswalks=Object.freeze(downtownJunctions.flatMap(({intersection:[x,z]})=>[
 [x-6,z-9.6,x+6,z-7],[x-6,z+7,x+6,z+9.6],
 [x-9.6,z-6,x-7,z+6],[x+7,z-6,x+9.6,z+6]
]));
export const downtownLamps=Object.freeze([
 [-2905,-3508.7],[-2905,-3358.7],[-2858.7,-3472],[-2858.7,-3451],
 [-2858.7,-3400],[-2858.7,-3378],[-2841.3,-3470],[-2841.3,-3410],
 [-2809,-3358.7],[-2770,-3358.7],[-2721.3,-3447],[-2721.3,-3390]
].map(Object.freeze));
export const downtownDesigns=Object.freeze({
 'dc0002-preview-gallery-block':{stories:5,wall:'#a7a29a',trim:'#c9c7ba',commercial:true,signs:[]},
 'dc0003-preview-west-north':{stories:4,wall:'#99664f',trim:'#d7c2a3',commercial:true,signs:[]},
 'dc0004-preview-west-south':{stories:5,wall:'#b09a83',trim:'#e2d4bf',commercial:true,signs:[]},
 'dc0005-preview-east':{stories:6,wall:'#9b9c97',trim:'#c8c9c1',commercial:true,signs:[]},
 'dc0006-preview-south-west':{stories:3,wall:'#a16a55',trim:'#e0c7a6',commercial:true,signs:[]},
 'dc0007-preview-south-east':{stories:5,wall:'#8b8075',trim:'#d4cec0',commercial:true,signs:[]}
});
export function downtownStreetName(x,z){
 let best=37**2,found=null;
 for(const j of downtownJunctions){const d=(j.intersection[0]-x)**2+(j.intersection[1]-z)**2;if(d<best){best=d;found=j;}}
 if(found)return found.blades.map(b=>b.label).join(' / ');
 // Label the existing primary pedestrian corridors between intersections.
 if(Math.abs(x+2850)<18)return '7th St NW';
 if(Math.abs(x+2730)<18)return '6th St NW';
 if(Math.abs(z+3500)<18)return 'H St NW';
 if(Math.abs(z+3350)<18)return 'F St NW';
 return 'Gallery Place';
}
export function createDowntownLighting(T){
 const group=new T.Group();group.name='Gallery Place · street lighting';
 const poleGeo=new T.CylinderGeometry(.055,.10,5.2,8),armGeo=new T.BoxGeometry(.8,.12,.12);
 const lampGeo=new T.BoxGeometry(.55,.17,.33);
 const metal=new T.MeshLambertMaterial({color:'#58615f'});
 const lamp=new T.MeshStandardMaterial({color:'#c4b998',emissive:'#ffe4a7',emissiveIntensity:0});
 for(const [x,z] of downtownLamps){
  const pole=new T.Mesh(poleGeo,metal);pole.position.set(x,2.6,z);group.add(pole);
  const arm=new T.Mesh(armGeo,metal);arm.position.set(x+.33,5.09,z);group.add(arm);
  const head=new T.Mesh(lampGeo,lamp);head.position.set(x+.66,5.05,z);group.add(head);
 }
 return {group,update(daylight){lamp.emissiveIntensity=daylight<.32?1.8:0;}};
}
