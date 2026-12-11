import * as T from '../../space/shared/three.module.js';
const status=document.querySelector('#status');
try{
 const response=await fetch('../data/i5-regional.json');if(!response.ok)throw Error('Source artifact unavailable');
 const data=await response.json();const segments=data.previewSegments;if(!Array.isArray(segments)||!segments.length)throw Error('No source segments');
 const scene=new T.Scene();scene.background=new T.Color('#15252e');
 const bounds=new T.Box3();const groups=[[],[],[]];
 for(const s of segments){if(![...s.a,...s.b].every(Number.isFinite))continue;const a=new T.Vector3(s.a[0],0,s.a[1]),b=new T.Vector3(s.b[0],0,s.b[1]);bounds.expandByPoint(a);bounds.expandByPoint(b);groups[s.bridge?2:s.ramp?1:0].push(a.x,a.y,a.z,b.x,b.y,b.z);}
 if(bounds.isEmpty())throw Error('No finite geometry');
 for(let i=0;i<3;i++){const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(groups[i],3));scene.add(new T.LineSegments(geometry,new T.LineBasicMaterial({color:[0xc4c8cb,0xe3b764,0x64c8ef][i]})));}
 const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()),span=Math.max(size.x,size.z,1)*1.15;
 const camera=new T.OrthographicCamera(-span,span,span,-span,1,span*4);camera.position.set(center.x,span,center.z);camera.up.set(0,0,-1);camera.lookAt(center);
 const renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.append(renderer.domElement);
 function draw(){const aspect=innerWidth/innerHeight;const h=Math.max(size.z,size.x/aspect,1)*.6;camera.left=-h*aspect;camera.right=h*aspect;camera.top=h;camera.bottom=-h;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.render(scene,camera);}addEventListener('resize',draw);draw();
 status.textContent=segments.length+' source segments · © OpenStreetMap contributors · elevation unknown';renderer.domElement.dataset.sourceSegments=String(segments.length);
}catch(e){status.textContent='Highway preview unavailable: '+e.message+'. No substitute roads generated.';}
