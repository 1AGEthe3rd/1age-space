import {createArrivalBoard} from './arrival-board.mjs';
import {stationById} from './rail-stations.mjs';
import {stagingLiveOrigin} from './world-clock.mjs';
const portland=Object.freeze({'N Killingsworth St':'pdx-killingsworth','Interstate/Rose Quarter':'pdx-interstate-rose-quarter','Rose Quarter TC':'pdx-rose-quarter','Portland International Airport':'pdx-airport'});
const washington=Object.freeze({'Anacostia':'dc-anacostia','Navy Yard–Ballpark':'dc-navy-yard','Ronald Reagan Washington National Airport':'dc-airport'});
export function stationBoardId(city,name){
  const map=city==='portland'?portland:city==='washington'?washington:null;
  return map&&Object.hasOwn(map,name)?map[name]:null;
}
export function stationBoardEndpoint(id,enabled){
  return enabled&&stationById(id)?.verified?stagingLiveOrigin+'/v1/rail/arrivals':null;
}
// One physical panel per current platform. No invisible background polling for other stations.
export function createPlatformArrivalDisplay(T,{city,clock,enabled,scene,x=-6.25,y=2.45,z=-3}){
  const geometry=new T.PlaneGeometry(3.2,1.6);
  let current=null,board=null,face=null,lastPaint=-Infinity,disposed=false;
  function clear(){
    if(face){scene.remove(face);face=null;}
    board?.dispose();board=null;current=null;lastPaint=-Infinity;
  }
  function tick(name,onPlatform,monotonic=performance.now()){
    if(disposed)return;
    const id=onPlatform?stationBoardId(city,name):null;
    if(id!==current){
      clear();
      if(id){
        current=id;
        board=createArrivalBoard(T,{stationId:id,endpoint:stationBoardEndpoint(id,enabled),clock:clock.now});
        face=new T.Mesh(geometry,board.material);
        face.position.set(x,y,z);face.rotation.y=Math.PI/2;scene.add(face);
      }
    }
    if(!board)return;
    if(monotonic-lastPaint>=1000){lastPaint=monotonic;board.paint(clock.now());void board.refresh();}
  }
  return {tick,clear,dispose(){if(disposed)return;disposed=true;clear();geometry.dispose();}};
}
