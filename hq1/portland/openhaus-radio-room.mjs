import {buildWorkroom} from '../streetscape.mjs';
// Original proposed workspace. Not a replica of openHAUS's private interior.
export function buildOpenhausRadioRoom(builder,blockers){
  const {box,sign,scene}=builder;
  const exit=buildWorkroom(builder);
  const solid=(x,y,z,w,h,d,color)=>{box(x,y,z,w,h,d,color);blockers.push({x:x-w/2,z:z-d/2,w,d});};
  sign('NORTHLEFTCHEF RADIO',scene,0,2.8,-6.96,6.2,{background:'#263532'});
  sign('ORIGINAL MUSIC / PROPOSED STUDIO',scene,0,2.04,-6.95,6.8,{background:'#263532'});
  solid(0,.52,-4.9,4.6,1.04,1.15,'#4d463e');
  box(0,1.08,-4.9,4.7,.12,1.25,'#aa8b68');
  for(const x of [-1.6,1.6]){
    box(x,1.53,-5.13,.72,.85,.55,'#303634');
    box(x,1.46,-4.84,.38,.38,.05,'#6f7872');
    box(x,1.84,-4.84,.15,.15,.05,'#68716c');
  }
  box(0,1.44,-5.04,1.45,.62,.10,'#212c31');
  box(0,1.44,-4.98,1.32,.48,.03,'#607e78');
  box(0,1.17,-4.57,1.6,.09,.48,'#343a37');
  for(let i=0;i<8;i++)box(-.63+i*.18,1.24,-4.53,.055,.02,.24,'#b9c1b6');
  for(const x of [-3.8,3.8])for(const z of [-5.4,-3.8,-2.2]){
    box(x,2.05,z,.11,1.65,1.05,'#4a524c');
  }
  solid(-3.5,.43,2.4,1.5,.86,2.1,'#5c665b');
  solid(3.5,.43,2.4,1.5,.86,2.1,'#5c665b');
  // Original studio furnishings, not a representation of the actual private coworking layout.
  const led='#79b6ae',dark='#263534',wood='#a58d72';
  // Mixing console on existing desk, with physical desk collision retained.
  box(0,1.19,-4.45,2.10,.13,.53,dark);
  for(let i=0;i<12;i++){const x=-.92+i*.167;box(x,1.27,-4.50,.024,.012,.24,'#73817b');box(x,1.30,-4.50+(i%4-1.5)*.041,.082,.04,.065,'#c3c9bd');box(x,1.28,-4.69,.065,.036,.075,led);}
  for(const x of [-1.6,1.6]){box(x,1.46,-4.805,.27,.27,.018,'#313e3a');box(x,1.84,-4.805,.10,.10,.016,'#222e2b');}
  // Acoustic absorption above the desk, with a visible center aisle.
  for(let i=0;i<9;i++){const x=-3.6+i*.90;box(x,2.35,-6.76,.70,1.08,.11,i%2?'#43544f':'#52635b');for(let n=0;n<5;n++)box(x-.26+n*.13,2.35,-6.69,.025,.98,.025,'#263a34');}
  // Low tables placed outside the central entrance/exit path, added to collision.
  for(const x of [-3.5,3.5]){solid(x,.33,.48,1.18,.66,.68,dark);box(x,.70,.48,1.23,.08,.74,wood);box(x,.765,.48,.32,.05,.23,'#bdbbae');}
  for(const x of [-3.7,3.7]){box(x,3.38,-1.2,1.65,.065,.10,led,{glow:true});box(x,3.38,3.2,1.65,.065,.10,led,{glow:true});}
  box(0,.018,-1.6,3.2,.025,3.6,'#68716b');
  sign('LISTENING ROOM',scene,0,2.95,6.79,2.5,{background:'#314e43'}).rotation.y=Math.PI;
  return exit;
}
