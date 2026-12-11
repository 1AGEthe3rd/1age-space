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
 const doors=[box(-1.1,1.6,-1.8,2.2,3.2,.15,'#668e9c'),box(1.1,1.6,-1.8,2.2,3.2,.15,'#668e9c')];
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=160;const ctx=canvas.getContext('2d');ctx.fillStyle='#243a36';ctx.fillRect(0,0,1024,160);ctx.fillStyle='#fff';ctx.font='48px system-ui';ctx.textAlign='center';ctx.fillText(venue.name+' · 1AGE concept',512,95,990);const tex=new T.CanvasTexture(canvas);const sign=new T.Mesh(new T.PlaneGeometry(12,1.875),new T.MeshBasicMaterial({map:tex}));sign.position.set(0,6.9,6.1);scene.add(sign);
 scene.add(new T.HemisphereLight('#fff8ed','#738178',2));const sun=new T.DirectionalLight('#fff3d9',2);sun.position.set(12,20,10);scene.add(sun);
 let openness=0;
 return {scene,stations:[],spawn:22,arrival:true,clear:(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<30&&z>-1.4&&z<33&&!blocks.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d),tickResort(dt,position){const near=position&&Math.abs(position.x)<3&&position.z<5;openness=Math.max(0,Math.min(1,openness+dt*(near?1:-1)*1.8));doors[0].position.x=-1.1-2.2*openness;doors[1].position.x=1.1+2.2*openness;return {doorOpen:openness>.95};}};
}
