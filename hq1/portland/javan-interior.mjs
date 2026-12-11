// Original demonstration, not a measured or merchant-approved floor plan.
import {buildWorkroom} from '../streetscape.mjs';
import * as T from '../../space/shared/three.module.js';
import {createWorldVehicle} from '../../world/gameplay/vehicle.mjs';
import {demoFleet} from './demo-fleet.mjs';
export function buildJavanInterior(builder,blockers){
  const {box,sign,scene}=builder;
  const exit=buildWorkroom(builder);
  const solid=(x,y,z,w,h,d,color)=>{
    box(x,y,z,w,h,d,color);
    blockers.push({x:x-w/2,z:z-d/2,w,d});
  };
  sign('JAVAN IMPORTS — INDEPENDENT VIRTUAL DEMO',scene,0,2.82,-6.96,8.8,{background:'#304f50'});
  sign('Japanese adventure vehicles',scene,0,2.05,-6.95,5.5,{background:'#304f50'});
  for(const [x,color,title] of [[-2.55,'#687780','TOURING VAN DEMO'],[2.55,'#536d57','ADVENTURE VAN DEMO']]){
    // Reuse the exact original vehicle visual family from the exterior fleet.
    // Static showroom exhibits are never registered as drivable or actual dealer inventory.
    solid(x,.16,-2.4,2.25,.32,4.65,'#424a48');
    const exhibit=new T.Group();exhibit.position.y=.32;scene.add(exhibit);
    const profile=demoFleet[x<0?0:1];
    createWorldVehicle(exhibit,x,-2.4,0,color,profile,()=>false);
    // Recessed display edging and floor-level identification; keep central aisle open.
    for(const side of [-1,1])box(x+side*1.08,.327,-2.4,.06,.018,4.52,'#b9b69a');
    box(x,.33,-.12,2.22,.025,.08,'#b9b69a');
    for(const side of [-1,1])box(x+side*.85,3.45,-2.4,.13,.06,3.65,'#e5e9e4',{glow:true});
    sign(title,scene,x,1.06,.12,2.3,{background:'#304f50'});
  }
  solid(-3.5,.48,3.6,2.0,.96,1.05,'#304f50');
  solid(3.5,.48,3.6,2.0,.96,1.05,'#304f50');
  sign('VEHICLES / SOURCING',scene,-3.5,1.35,4.18,2.15);
  sign('SERVICE / CONTACT',scene,3.5,1.35,4.18,2.15);
  // Original sales/service desks: detail objects remain within the existing solid counters.
  for(const x of [-3.5,3.5]){
    box(x,1.00,3.6,2.06,.08,1.08,'#9eaaa1');
    box(x+.33,1.29,3.76,.67,.48,.08,'#293b3e');
    box(x+.33,1.29,3.81,.59,.38,.02,'#7c9692');
    box(x+.33,1.09,3.64,.25,.14,.26,'#394342');
    box(x-.48,1.065,3.54,.43,.035,.30,'#e5dfcf');
  }
  // Information panels deliberately identify demo models rather than stock/VIN or sale offers.
  sign('ORIGINAL RHD DEMO MODELS',scene,0,3.12,-6.92,6.4,{background:'#293b38'});
  sign('Test drives: exterior demonstration lot',scene,0,2.92,6.77,5.6,{background:'#304f50'}).rotation.y=Math.PI;
  return exit;
}
