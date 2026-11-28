import {seats} from './arena-model.mjs';
// Independently created, stylized compact arena shell; not an exact replica.
export function buildArenaScenes(T,{accent='#9b2539'}={}){
 const plaza=new T.Scene(),hall=new T.Scene(),unit=new T.BoxGeometry(1,1,1),mats=new Map();
 function mat(color){if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.65}));return mats.get(color);}
 function box(parent,x,y,z,w,h,d,color){
  const m=new T.Mesh(unit,mat(color));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
 }
 function ellipse(parent,radius,height,xScale,zScale,y,color){
  const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,height,64),mat(color));mesh.scale.set(xScale,1,zScale);mesh.position.y=y;parent.add(mesh);return mesh;
 }
 function lighting(s,sky){
  s.background=new T.Color(sky);s.add(new T.HemisphereLight('#f1f5ff','#7e7772',2.2));
  const sun=new T.DirectionalLight('#fff1da',2.4);sun.position.set(-30,40,25);s.add(sun);
 }
 lighting(plaza,'#9ebacf');lighting(hall,'#131a23');
 box(plaza,0,-.15,30,52,.3,24,'#8c9393');
 box(plaza,0,-.12,41,54,.24,5,'#353b40');
 ellipse(plaza,1,11,24,21,5.5,'#a9afb0');
 ellipse(plaza,1,1.4,25,22,11.4,'#6b7782');
 ellipse(plaza,1,.65,25.4,22.5,10.6,accent);
 for(let i=0;i<40;i++){
  const a=i*Math.PI*2/40;
  const pillar=box(plaza,24*Math.sin(a),4.8,21*Math.cos(a),.30,9.3,.45,'#d9dad7');pillar.rotation.y=a;
 }
 box(plaza,0,2.6,22.1,10.2,5.2,.45,'#223d4c');
 for(const x of [-4,-2,0,2,4])box(plaza,x,2.6,22.4,.12,5.2,.14,'#d4d8d9');
 box(plaza,0,5.4,24,12,.38,4.2,accent);
 for(const x of [-6,6])box(plaza,x,2.65,24,.4,5.3,.4,'#a2a8a9');
 // Separate public interior: court, clear concourse and original lower/upper tiers.
 box(hall,0,-.16,0,40,.32,37,'#333c43');
 box(hall,0,.035,0,20,.07,23,'#be9968');
 box(hall,0,.077,0,.055,.012,23,'#f4eee3');
 for(const z of [-10.9,10.9])box(hall,0,.079,z,19.4,.014,.065,'#f4eee3');
 for(const x of [-9.65,9.65])box(hall,x,.079,0,.065,.014,21.8,'#f4eee3');
 const ring=new T.Mesh(new T.RingGeometry(1.72,1.78,48),new T.MeshBasicMaterial({color:'#f4eee3',side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.09;hall.add(ring);
 for(const side of [-1,1]){
  const z=side*10.8;box(hall,0,1.45,z,.16,2.9,.16,'#64717b');box(hall,0,2.75,z-side*.6,1.65,.92,.08,'#e2ebef');
  const hoop=new T.Mesh(new T.TorusGeometry(.24,.035,8,24),mat('#e36c2d'));hoop.rotation.x=Math.PI/2;hoop.position.set(0,2.55,z-side*.95);hall.add(hoop);
  for(let row=0;row<4;row++){
   const x=side*(12.6+row*.95),y=.18+row*.48;
   box(hall,x,y/2,0,1.0,y,21.8,'#666d73');
   for(let j=-10;j<=10;j++){
    box(hall,x,y+.29,j,.68,.15,.72,accent);box(hall,x+side*.32,y+.55,j,.11,.55,.72,accent);
   }
  }
  box(hall,side*19.8,5,0,.35,10,37,'#303843');
  box(hall,0,5,side*18.3,40,10,.35,'#303843');
  for(let z=-14;z<=14;z+=7)box(hall,side*19.35,6.5,z,.18,.20,3,'#eaf3ff');
 }
 // In-world screen is a physical placeholder. Video remains in the official player dialog.
 box(hall,0,8.7,0,5.8,2.9,5.8,'#161d26');
 for(const side of [-1,1]){
  box(hall,0,8.7,side*2.94,5.35,2.35,.08,'#314e62');
  box(hall,side*2.94,8.7,0,.08,2.35,5.35,'#314e62');
 }
 box(hall,0,10.8,0,.22,2.0,.22,'#8c9da8');
 for(const seat of seats){
  box(hall,seat.x,.12,seat.z,.75,.24,.85,'#76818c');
  box(hall,seat.x,.43,seat.z,.65,.15,.7,accent);
  box(hall,seat.x+Math.sign(seat.x)*.30,.73,seat.z,.11,.55,.70,accent);
 }
 return {plaza,hall};
}
