// Metres, seconds and radians. Positive speed points down the vehicle's local -Z.
export function stepVehicle(car, input, dt, parked, fitsRoad) {
  if(typeof fitsRoad!=='function')throw new TypeError('City road predicate required');
  const approach = (value,target,step) => value + Math.sign(target-value)*Math.min(step,Math.abs(target-value));
  // Conservative wet-road grip approximation; preserve dry handling and collision geometry.
  dt=Math.max(0,Math.min(.05,Number.isFinite(dt)?dt:0));
  const gas=Math.max(0,Math.min(1,Number(input.gas)||0)),brake=Math.max(0,Math.min(1,Number(input.brake)||0)),steer=Math.max(-1,Math.min(1,Number(input.steer)||0));
  const grip=input.wet?.78:1;
  const steerLimit=.53/(1+Math.abs(car.speed)*.065)*(input.wet?.90:1);
  car.steer=approach(car.steer,-steer*steerLimit,2.6*dt);
  const acceleration=(car.reverse ? 1.65 : 3.4)*(input.wet?.90:1)*(1-.35*Math.min(1,Math.abs(car.speed)/13.4));
  const limit=car.reverse ? 3.2 : 13.4;
  const drag=.22+.013*car.speed**2;
  car.speed=approach(car.speed,0,(drag+brake*7.2*grip)*dt);
  if(brake===0) car.speed=approach(car.speed,(car.reverse?-1:1)*limit,gas*acceleration*dt);
  const heading=car.heading+car.speed*Math.tan(car.steer)/2.6*dt;
  const x=car.x-Math.sin(heading)*car.speed*dt;
  const z=car.z-Math.cos(heading)*car.speed*dt;
  if(!fitsRoad(x,z,heading)){car.speed=0;return;}
  for(const other of (Array.isArray(parked)?parked:[parked])){
    if(!other||Math.hypot(x-other.x,z-other.z)>=4.6)continue;
    // Separating axes of both oriented vehicle footprints.
    const axes=h=>[[Math.cos(h),-Math.sin(h)],[Math.sin(h),Math.cos(h)]];
    const a=axes(heading),b=axes(other.heading);
    const span=(basis,u,v)=>.92*Math.abs(basis[0][0]*u+basis[0][1]*v)+2.05*Math.abs(basis[1][0]*u+basis[1][1]*v);
    if([...a,...b].every(([u,v])=>Math.abs((x-other.x)*u+(z-other.z)*v)<span(a,u,v)+span(b,u,v))){
      car.speed=0;return;
    }
  }
  Object.assign(car,{x,z,heading});
}
