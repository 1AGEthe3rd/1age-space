import * as T from '../../space/shared/three.module.js';
// Original arrival study, not a surveyed reconstruction or actual entrance location.
export function createArrival(venue){
 const scene=new T.Scene();scene.background=new T.Color('#bacbd1');const blocks=[],cube=new T.BoxGeometry(1,1,1);
 function box(x,y,z,w,h,d,color,solid=false){const m=new T.Mesh(cube,new T.MeshStandardMaterial({color}));m.position.set(x,y,z);m.scale.set(w,h,d);scene.add(m);if(solid)blocks.push([x-w/2-.3,x+w/2+.3,z-d/2-.3,z+d/2+.3]);return m;}
 box(0,-.15,0,64,.3,70,'#747b76');box(0,.02,12,18,.04,40,'#c3beb0');
 box(-15,5,-12,24,10,20,venue.palette.wall,true);box(15,5,-12,24,10,20,venue.palette.wall,true);
 box(0,8,-12,6,4,20,'#8e7760',true);box(0,5.8,1,18,.6,10,'#a38c70');
 for(const x of [-8,8])box(x,2.7,4,.6,5.4,.6,'#88745d',true);
 for(const x of [-23,-18,-13,-8,8,13,18,23])box(x,5,-1.92,3.8,6,.1,'#688b98');
 if(venue.id==='ilani'){
 // Independent hotel massing and covered drop-off, not measured geometry.
 box(-16,19,-16,18,28,13,'#b5b4aa',true);
 for(let floor=0;floor<10;floor++)for(let col=0;col<6;col++)box(-23.5+col*2.9,7+floor*2.65,-9.45,1.9,1.65,.08,'#587a8a');
 box(-16,33.2,-16,19,.6,14,'#756b5e');
 box(0,.035,13,28,.025,7,'#4c5357');
 for(const x of [-13,13])box(x,.12,17,2,.24,8,'#c5bfb0');
 for(let x=-11;x<=11;x+=4)box(x,.055,13,2,.01,.12,'#e2d8ad');
 for(const x of [-26,26])for(let z=9;z<=29;z+=4)box(x,.06,z,5,.012,.09,'#ddd9cb');
 }
 if(venue.id==='spirit-mountain'){
 // Original low-rise lodge concept, not a reconstruction of the operator building.
 for(const x of [-15,15]){const roof=box(x,11,-12,25,.65,15,'#59483b');roof.rotation.x=.24;const rear=box(x,11,-24,25,.65,12,'#59483b');rear.rotation.x=-.24;}
 for(const x of [-10,-6,6,10])box(x,3,3,.85,6,.85,'#8a684c',true);
 box(0,6.2,2,24,.7,11,'#66503d');
 for(const x of [-22,22])box(x,.2,16,8,.4,12,'#6b8051',true);
 }
 if(venue.id==='ilani'){
 for(const x of [-24,24])for(const z of [6,18,29]){box(x,.25,z,3,.5,3,'#9c9a87',true);box(x,1.6,z,.22,2.8,.22,'#745b42');box(x,3,z,1.9,1.7,1.9,'#46644c');}
 }
 if(venue.id==='chinook-winds'){
 // Original coastal arrival concept; no surveyed shoreline or building placement.
 scene.background=new T.Color('#a5bbc8');
 box(0,-.25,-65,180,.2,60,'#527f98');
 box(0,-.12,-39,100,.18,12,'#c5b99a');
 for(const x of [-15,15]){
 box(x,8.5,-12,24,1,20,'#e1ddd0');
 box(x,11,-17,21,5,11,'#b9c9cc');
 for(let i=0;i<7;i++)box(x-9+i*3,11,-11.43,2.1,2.7,.08,'#476e85');
 }
 box(0,6.4,2,22,.5,12,'#d4dedc');
 for(const x of [-10,10])box(x,3.1,5,.45,6.2,.45,'#597c8b',true);
 for(const x of [-24,24])for(const z of [10,22]){box(x,.2,z,5,.4,3,'#b8ac94',true);for(let i=0;i<5;i++)box(x-1.6+i*.8,.65,z,.15,.9,.15,'#81945f');}
 }
 const doors=[box(-1.1,1.6,-1.8,2.2,3.2,.15,'#668e9c'),box(1.1,1.6,-1.8,2.2,3.2,.15,'#668e9c')];
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=160;const ctx=canvas.getContext('2d');ctx.fillStyle='#243a36';ctx.fillRect(0,0,1024,160);ctx.fillStyle='#fff';ctx.font='48px system-ui';ctx.textAlign='center';ctx.fillText(venue.name+' · 1AGE concept',512,95,990);const tex=new T.CanvasTexture(canvas);const sign=new T.Mesh(new T.PlaneGeometry(12,1.875),new T.MeshBasicMaterial({map:tex}));sign.position.set(0,6.9,6.1);scene.add(sign);
 scene.add(new T.HemisphereLight('#fff8ed','#738178',2));const sun=new T.DirectionalLight('#fff3d9',2);sun.position.set(12,20,10);scene.add(sun);
 let openness=0;
 return {scene,stations:[],spawn:22,arrival:true,clear:(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<30&&z>-1.4&&z<33&&!blocks.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d),tickResort(dt,position){const near=position&&Math.abs(position.x)<3&&position.z<5;openness=Math.max(0,Math.min(1,openness+dt*(near?1:-1)*1.8));doors[0].position.x=-1.1-2.2*openness;doors[1].position.x=1.1+2.2*openness;return {doorOpen:openness>.95};}};
}
