// Flat review geometry only: widths are provisional, not surveyed; no bridge height claims.
export function streetSurface(segments,{width=7}={}){
 if(!Number.isFinite(width)||width<=0)throw Error('Invalid preview width');
 const vertices=[],signs=[],seen=new Set();
 for(const s of segments){const [x,z]=s.a,[u,v]=s.b,dx=u-x,dz=v-z,len=Math.hypot(dx,dz);if(!len)continue;
 const a=-dz/len*width/2,b=dx/len*width/2;
 vertices.push(x+a,0,z+b,x-a,0,z-b,u+a,0,v+b,u+a,0,v+b,x-a,0,z-b,u-a,0,v-b);
 if(s.name&&!seen.has(s.id)){seen.add(s.id);signs.push({id:s.id,name:s.name,x:(x+u)/2+a*1.3,z:(z+v)/2+b*1.3,y:2.5,yaw:Math.atan2(dx,dz)});}
 }
 return {positions:new Float32Array(vertices),signs,widthStatus:'provisional flat review'};
}
