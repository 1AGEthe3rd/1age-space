// Living Cities finish pass. Reference observations: teal ceiling, wood-faced
// bench, reddish/dark brick bands, existing planter and open plaza.
// Finishes are original approximations within authored geometry, not a survey.
export function buildPlazaFinishes({box},{x,face,width}){
 const add=(dx,y,dz,w,h,d,c,opts={})=>box(x+dx,y,face+dz,w,h,d,c,opts);
 const palette=['#ab7764','#ae7d67','#a57563','#b18470','#aa7965'];
 const bands=[.72,2.12,3.55];
 // Subtle staggered brick units, no elevated trip edges, all within existing paved area.
 for(let row=0;row<21;row++){
  const dz=.20+row*.195;if(bands.some(b=>Math.abs(dz-b)<.25))continue;
  const start=-width/2+.18+(row%2)*.185;
  for(let i=0,dx=start;dx+.16<width/2-.15;dx+=.37,i++){
   add(dx+.16,.134,dz,.348,.003,.178,palette[(i*7+row*3)%palette.length]);
  }
 }
 // Recessed canopy seam and small inset luminaire trim, in existing covered area.
 for(const dx of [-8.65,-6.35,-4.05]){
  add(dx,3.514,.65,.28,.018,.28,'#344c49');
  add(dx,3.501,.65,.20,.012,.20,'#f2e5b7',{glow:true});
 }
 for(const dz of [.02,.56,1.10,1.64])add(-6.35,3.508,dz,6.45,.009,.022,'#3d817b');
 // Finish the already modeled low wood-faced bench without enlarging its footprint.
 for(let i=0;i<16;i++)add(1.9-1.36+i*.18,.34,1.918,.014,.32,.008,'#755b48');
 for(let i=0;i<5;i++)add(1.9,.654,1.42+i*.10,3.0,.004,.012,'#594d3b');
 // Only add low planting details inside the existing planter, not the memorial or walkways.
 for(let i=0;i<42;i++){
  const dx=-8.42+(i%14)*.305,dz=1.59+Math.floor(i/14)*.44;
  const h=.035+(i%3)*.018;
  add(dx,.235+h/2,dz,.13,h,.13,['#676e49','#7c8154','#817458'][i%3]);
 }
}
