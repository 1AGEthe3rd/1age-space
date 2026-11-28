// Official source references checked 2026-11-28. No live arrivals cached here.
export const roseQuarter=Object.freeze({id:'pdx-rose-quarter',name:'Rose Quarter Transit Center',address:'1091 N Williams Ave, Portland',source:'https://www.trimet.org/transitcenters/rosequarter.htm',verifiedFeatures:Object.freeze(['Mobility device accessibility','Bicycle racks and lockers','Ticket vending machine','MAX arrival countdown sign']),rail:Object.freeze(['Blue','Green','Red','Yellow (nearby Interstate station)']),directBus:Object.freeze(['4','8','44','77']),nearbyBus:Object.freeze(['17','35','40','C-TRAN']),stopIds:Object.freeze(['8340','8377','11507','11508']),geometryVerified:false,deviceReviewed:false});
export const line6=Object.freeze({id:'pdx-bus-6',number:'6',name:'Martin Luther King Jr Blvd',source:'https://trimet.org/schedules/r006.htm',routeSource:'https://trimet.org/home/route/6/',status:'simulation',scheduleStatus:'not-connected',fullRoute:false,directions:Object.freeze(['Jantzen Beach','Portland City Center']),stops:Object.freeze([
 {id:'broadway',name:'NE Grand & Broadway',street:'NE Broadway'},
 {id:'fremont',name:'NE M L King & Fremont',street:'NE Fremont St'},
 {id:'prescott',name:'NE M L King & Prescott',street:'NE Prescott St'},
 {id:'alberta',name:'NE M L King & Alberta',street:'NE Alberta St',northbound:'5890',southbound:'5889',hqLink:'../../?stop=alberta'},
 {id:'killingsworth',name:'NE M L King & Killingsworth',street:'NE Killingsworth St',hqLink:'../../?stop=killingsworth'},
 {id:'jarrett',name:'NE M L King & Jarrett',street:'NE Jarrett St',hqLink:'../../?stop=jarrett'},
 {id:'ainsworth',name:'NE M L King & Ainsworth',street:'NE Ainsworth St'},
 {id:'lombard',name:'NE M L King & Lombard St',street:'NE Lombard St'}
].map(Object.freeze))});
export function transitLinks(query=''){
 const q=String(query).toLowerCase().trim();return [
 {name:roseQuarter.name,description:'MAX transfers · official transit center details',url:'?rail=red&station=rose-quarter-tc',terms:'rose quarter max rail bus moda center'},
 {name:'Interstate/Rose Quarter',description:'Yellow Line station',url:'?rail=yellow&station=interstate-rose-quarter',terms:'rose quarter max yellow rail'},
 {name:'Line 6 — MLK bus',description:'Compressed passenger simulation · eight selected northbound stops',url:'./portland/bus/',terms:'bus trimet mlk martin luther king alberta killingsworth jarrett'}
 ].filter(r=>!q||q.split(/\s+/).every(t=>(r.name+' '+r.terms).toLowerCase().includes(t)));
}
