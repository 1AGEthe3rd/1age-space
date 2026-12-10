// Ambient local-only wildlife. Not an account, player, presence record or network agent.
export const wildlifeSpecies=Object.freeze(['pigeon','gray-squirrel']);
export function wildlifePose(animal,time,player,raining=false){
 const speed=animal.species==='pigeon'?.21:.36,phase=animal.phase+time*speed*(raining?.45:1);
 let x=animal.x+Math.cos(phase)*animal.radius,z=animal.z+Math.sin(phase)*animal.radius*.7;
 const dx=x-player.x,dz=z-player.z,d=Math.hypot(dx,dz);
 if(d<2.5&&d>.01){x+=dx/d*(2.5-d);z+=dz/d*(2.5-d);}
 const flight=animal.species==='pigeon'&&!raining&&Math.sin(phase*.8)>.88;
 return {x,z,y:flight?1.2+.8*Math.sin(phase)**2:0,heading:Math.atan2(-Math.sin(phase),Math.cos(phase)*.7),flight};
}
export function createWildlife(T,animals){
 const group=new T.Group();group.name='Ambient wildlife · local simulation';
 const sphere=new T.SphereGeometry(1,9,6);
 const colors=new Map();
 function paint(color){if(!colors.has(color))colors.set(color,new T.MeshLambertMaterial({color}));return colors.get(color);}
 function piece(parent,x,y,z,w,h,d,color){
  const mesh=new T.Mesh(sphere,paint(color));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
 }
 const agents=animals.map(animal=>{
  const body=new T.Group();body.name=animal.species;group.add(body);
  let wings=[];
  if(animal.species==='pigeon'){
   piece(body,0,.17,0,.105,.115,.19,'#727d88');
   piece(body,0,.30,.13,.065,.075,.07,'#536b70');
   piece(body,0,.29,.207,.023,.018,.055,'#95897b');
   piece(body,0,.13,-.18,.07,.035,.13,'#484e59');
   for(const s of [-1,1]){
    const wing=new T.Group();wing.position.set(s*.075,.19,0);body.add(wing);
    piece(wing,s*.055,0,-.02,.075,.035,.15,'#424b57');wings.push(wing);
    piece(body,s*.05,.31,.147,.013,.013,.013,'#23201e');
    piece(body,s*.045,.035,.035,.018,.035,.018,'#ac7770');
   }
  }else{
   piece(body,0,.13,0,.09,.105,.17,'#77716a');
   piece(body,0,.18,.14,.075,.08,.085,'#8c8377');
   piece(body,0,.125,.15,.06,.05,.045,'#c9c0af');
   for(const s of [-1,1]){
    piece(body,s*.045,.25,.11,.021,.045,.025,'#756b62');
    piece(body,s*.055,.19,.18,.014,.014,.014,'#25231f');
    piece(body,s*.06,.04,-.065,.045,.035,.06,'#746c64');
   }
   const tail=piece(body,0,.29,-.22,.088,.23,.09,'#8c8478');tail.rotation.x=-.55;
  }
  body.visible=false;return {animal,body,wings};
 });
 let time=0;
 return {group,update(dt,player,{active=true,raining=false,daylight=1,clear=()=>true}={}){
  time+=Math.max(0,Math.min(.05,Number.isFinite(dt)?dt:0));
  for(const {animal,body,wings} of agents){
   const near=Math.hypot(animal.x-player.x,animal.z-player.z)<85;
   const p=wildlifePose(animal,time,player,raining);
   body.visible=active&&near&&daylight>.23&&clear(p.x,p.z);
   if(!body.visible)continue;
   body.position.set(p.x,p.y+.07+Math.abs(Math.sin(time*8+animal.phase))*.025,p.z);
   body.rotation.y=p.heading;
   wings.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*(p.flight?Math.sin(time*19)*.9:0));
  }
 }};
}
