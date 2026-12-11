import {corridorFromNNB} from './portland/corridor-connection.mjs';
import {buildDoubleVenueDoor} from '../world/gameplay/double-venue-door.mjs';
import {workroomId,createWorkroomInteraction,buildWorkroomDoor} from './portland/workroom-interaction.mjs';
import {createWorldMap} from '../world/gameplay/world-map.mjs';
import {sceneRoad,portlandMapLayer,portlandPlayerPose} from './portland/world-map-adapter.mjs';
import {createVenueTransition,localVenueDestination} from '../world/gameplay/venue-transition.mjs';
import {createWalkCinema} from '../world/gameplay/cinematic-camera.mjs';
import {mountPortlandTraffic} from './portland/street-traffic.mjs';
import {createAnimalWildlife} from './portland/animal-wildlife.mjs';
import {javanReviewViews} from './portland/javan-visuals.mjs';
import {demoFleet} from './portland/demo-fleet.mjs';
import {createVan} from './portland/van.mjs';
import {plazaReviewViews} from './portland/plaza-survey.mjs';
import {mountUrbanKingdom} from './portland/urban-kingdom-ui.mjs';
import {buildUrbanKingdomRoom} from './portland/urban-kingdom-room.mjs';
import {mountOpenhausInfo} from './portland/openhaus-info-ui.mjs';
import {mountJavanCatalog} from './portland/javan-catalog-ui.mjs';
import {mountRadio} from './portland/nlc-radio-ui.mjs';
import {buildOpenhausRadioRoom} from './portland/openhaus-radio-room.mjs';
import {buildJavanInterior} from './portland/javan-interior.mjs';
import {mountMerchantPlaces} from './portland/merchant-places-ui.mjs';
import {mountMlkCorridorDirectory} from './portland/mlk-directory-ui.mjs';
import { buildOpenhaus } from './portland/openhaus.mjs';
import {portlandSky} from './portland/weather.mjs';
import {buildAlbertaBlocks} from './portland/alberta-blocks.mjs';
import {buildChurch,churchFrontages} from './portland/church.mjs';
import {buildKillingsworth} from './portland/killingsworth.mjs';
import {buildShowrooms,stops} from './portland/showrooms.mjs';
import {createActivities} from './portland/activities.mjs';
import { buildJarrettBlock, jarrettBlock } from './portland/jarrett.mjs';
import * as THREE from '../space/shared/three.module.js';
import { subscribeInput } from '../space/shared/gamepad.mjs';
import { PadReader } from '../space/shared/gamepad-model.mjs';
import { approachAt, arrivalFor, interiorFor, neighborhood, returnToVenue, venueUrl } from './venues.mjs';
import { buildFacade, buildStreet, buildWorkroom, buildingFootprint, districtBounds, neighboringBuildings, streetscapeMaterials } from './streetscape.mjs';

import { buildNorthLeftChefSite } from './northleftchef-site.mjs';
import { applyHQ1VisualQuality } from './visual-quality.mjs';
import { NNB_VENUE, besutoTravelState, besutoFromHQ1, isTravelReview } from './besuto-travel.mjs';

const host = document.querySelector('#district');
const hint = document.querySelector('#guidance');
const entry = document.querySelector('#venue-entry');
const defaultHint = hint.textContent;
const search = new URLSearchParams(location.search);
const preview = search.get('preview') === '1';
const interior = interiorFor(search);
const roomBounds = { minX:-4.76, maxX:4.76, minZ:-6.77, maxZ:6.68 };
if (preview) document.body.classList.add('project-preview');

function renderDistrict() {
  const cinematic=!preview&&search.get('cinema')==='1'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const walkCinema=cinematic?createWalkCinema():null;
  const visualProfile = preview && search.get('quality') === 'cinematic' ? 'cinematic' : 'balanced';
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: visualProfile === 'cinematic' ? 'high-performance' : 'low-power' });
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#b6c4ca');
  scene.fog = new THREE.Fog('#b6c4ca', 51, 117);
  const camera = new THREE.PerspectiveCamera(64, 1, .1, 130);
  const playingBesuto=search.get('avatar')==='besuto'&&!preview;
  const travelState=besutoTravelState(search);
  let besuto=null;
  let walkingRenderCamera=camera;
  const carryBesuto=value=>{
    if(!playingBesuto)return value;
    const url=new URL(value,location.href);
    if(url.origin!==location.origin||url.pathname!==location.pathname)return value;
    url.searchParams.set('avatar','besuto');
    url.searchParams.set('headwear',travelState.headwear);
    url.searchParams.set('lookSensitivity',travelState.lookSensitivity);
    if(isTravelReview(location))url.searchParams.set('travelReview','1');
    return url.pathname+url.search+url.hash;
  };
  const start = interior ? { x:0, z:4.9, heading:0 } : (Object.hasOwn(stops,search.get('stop')) && !search.has('return') ? stops[search.get('stop')] : arrivalFor(search));
  camera.position.set(start.x, 1.75, start.z);
  let yaw = start.heading, pitch = 0;
  const view = search.get('view');
  const previewCameras = {
    ...plazaReviewViews,
    ...javanReviewViews,
    sumner: {position:[-4,2.35,-17],target:[18,2.3,-24]},
    church: {position:[-4,2.25,-79],target:[18,2.2,-89]},
    killingsworth: {position:[-2,2.6,-49],target:[4,2.5,-70]},
    jarrett: { position:[-6.3,2.45,-162], target:[6,2.5,-132] },
    neighborhood: { position:[-8.5,3.2,-23], target:[-15,2.73,-32] },
    street: { position:[-4.6,2.14,6.35], target:[-1.4,2.05,-30] },
    nnb: { position:[-.8,2.65,-30.3], target:[-12.1,2.48,-31] },
    northleftchef: { position:[-6.8,2.8,-84.5], target:[-16.5,2.0,-95.2] },
    plaza: {position:[11.4,2.2,7.4],target:[20.0,1.5,3.5]},
    'plaza-frontage': {position:[29.6,2.4,8.1],target:[18.0,2.0,3.25]},
    alberta: { position:[10.7,2.20,15.3], target:[25.5,2.12,13.0] },
    workroom: { position:[-.8,2.61,-9.8], target:[-12.9,2.45,-14.1] },
  };
  const blockers = [];
  // Enable continuous interaction in the existing original demonstration storefront only.
  const workroomVenue=neighborhood.venues.find(v=>v.id===workroomId);
  const workroom=!preview&&!interior?createWorkroomInteraction(workroomVenue):null;
  let workroomDoor=null,nnbDoor=null,openhausDoor=null,javanDoor=null;
  const javanId='hq1-javan-imports';
  const openhausId='hq1-openhaus-radio';
  const animateNNB=!preview&&!interior;
  const doorTargets = new Map();
  const nlcDoorsAnimated=!preview&&!interior?new Map():null;
  const nlcId='hq1-northleftchef';
  const materials = new Map();
  const boxBatches = new Map();
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const surfaceMaterial = streetscapeMaterials();
  const roadMaterials = new Set(),mapRoadMaterials=new Set(),mapRoads=[],mapFootprints=[];
  const material = (kind,...args) => {
    const value=surfaceMaterial(kind,...args);
    if(kind==='asphalt'){roadMaterials.add(value);if(args[0]==='#494b48')mapRoadMaterials.add(value);}
    return value;
  };
  let interiorDoor, signals, activities;

  function box(x, y, z, w, h, d, color, { glow = false, parent = scene, unbatched = false } = {}) {
    const key = color + ':' + glow;
    if (typeof color === 'string' && !materials.has(key)) {
      materials.set(key, glow ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshStandardMaterial({ color, roughness:.87 }));
    }
    const paint = typeof color === 'string' ? materials.get(key) : color;
    const mesh = new THREE.Mesh(unit, paint);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    if(!preview&&!interior&&parent===scene&&mapRoadMaterials.has(paint)&&h<=.06&&w>=3&&d>=3)mapRoads.push(sceneRoad(x,z,w,d));
    if (!unbatched) {
      if (!boxBatches.has(paint)) boxBatches.set(paint, []);
      boxBatches.get(paint).push(mesh);
    }
    return mesh;
  }

  function flushBoxes() {
    scene.updateMatrixWorld(true);
    for (const [paint, meshes] of boxBatches) {
      const batch = new THREE.InstancedMesh(unit, paint, meshes.length);
      for (const [i, mesh] of meshes.entries()) {
        batch.setMatrixAt(i, mesh.matrixWorld);
        mesh.removeFromParent();
      }
      scene.add(batch);
    }
  }

  function sign(label, parent, x, y, z, width, { color='#f4f0e5', background='#24362d', weight='700' } = {}) {
    const canvas = Object.assign(document.createElement('canvas'), { width:1024, height:128 });
    const ctx = canvas.getContext('2d');
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, canvas.width-16, canvas.height-16);
    }
    ctx.fillStyle = color;
    ctx.font = weight + ' 67px system-ui';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(label, canvas.width/2, 63, canvas.width-80);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width/8), new THREE.MeshBasicMaterial({ map:texture, transparent:!background }));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  const builder = { box, sign, scene, material };
  if (interior) {
    interiorDoor = interior.destination.interior==='javan' ? buildJavanInterior(builder,blockers) : interior.destination.interior==='nlc-radio' ? buildOpenhausRadioRoom(builder,blockers) : interior.destination.interior==='urban-merch' ? buildUrbanKingdomRoom(builder,blockers) : buildWorkroom(builder);
    document.querySelector('h1').textContent = interior.name;
    document.querySelector('header a').href = returnToVenue(interior);
    document.querySelector('header a').textContent = 'Return to HQ1';
  } else {
    buildStreet(builder);
    buildChurch(builder);
    buildAlbertaBlocks(builder);
    buildJarrettBlock(builder);
    const albertaSignal=buildShowrooms(builder,blockers,{onJavanDoor:!preview&&!interior?built=>{javanDoor=built;doorTargets.set(javanId,[built.target]);}:null});
    const killingsworthSignal=buildKillingsworth(builder);
    signals=seconds=>{albertaSignal(seconds);killingsworthSignal(seconds);};
    if (!preview) activities=createActivities(scene,camera,clear,{cinematic});
    else if(Object.hasOwn(javanReviewViews,view))for(const p of demoFleet)createVan(scene,p.x,p.z,p.heading,p.color,p);
    for (const building of [...neighboringBuildings, ...jarrettBlock, ...churchFrontages, ...neighborhood.venues]) {
      if (building.appearance.style === 'nlc') {
        doorTargets.set(building.id, buildNorthLeftChefSite(builder,{doorInteractions:nlcDoorsAnimated}));
      } else if (building.appearance.style === 'openhaus') {
        doorTargets.set('hq1-openhaus-radio',[buildOpenhaus(builder, building, blockers,{onDoor:!preview&&!interior?built=>{openhausDoor=built;}:null})]);
      } else {
        const interactiveDoor=workroom&&building.id===workroomId?spec=>(workroomDoor=buildWorkroomDoor(THREE,spec,workroom)):
          animateNNB&&building.id===NNB_VENUE?spec=>(nnbDoor=buildDoubleVenueDoor(THREE,spec,building)):null;
        const door = buildFacade(builder, building,{interactiveDoor});
        if (building.id) doorTargets.set(building.id, [door]);
      }
      const footprint=buildingFootprint(building);if(!workroom||building.id!==workroomId)blockers.push(footprint);mapFootprints.push(footprint);
    }
    const loader = new THREE.TextureLoader();
    const logo = loader.load('../assets/1age-logo.svg', () => {
      if (preview) renderer.render(scene, camera);
    });
    logo.colorSpace = THREE.SRGBColorSpace;
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(.76,.76),
      new THREE.MeshBasicMaterial({map:logo,transparent:true}));
    plaque.position.set(-14.65,1.45,19.24);
    plaque.rotation.y = Math.PI/2;
    box(-14.83,1.45,19.24,.32,1.17,1.14,'#27332c');
    scene.add(plaque);
  }
  flushBoxes();
  const ambient=new THREE.HemisphereLight('#e4efff','#82715c',interior ? 2.6 : 2.05);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight('#fff0d9',2.35);
  sun.position.set(18,14,11);
  scene.add(sun);
  applyHQ1VisualQuality({renderer,scene,sun,profile:visualProfile,devicePixelRatio});
  if(playingBesuto){
    import('./besuto-player.mjs').then(({addBesutoPlayer})=>addBesutoPlayer(THREE,scene,travelState,start.heading))
      .then(player=>{besuto=player;})
      .catch(error=>{hint.textContent='Besuto outfit unavailable: '+error.message;hint.style.display='';});
  }
  const weather=!interior && !preview ? portlandSky(scene,sun,ambient,roadMaterials) : null;

  const streetTraffic=!interior&&!preview?mountPortlandTraffic(THREE,scene,search,document.querySelector('header > div')):null;
  const wildlife=!interior && !preview && search.get('animals')==='1' ? createAnimalWildlife(scene,{origin:{x:0,z:-24}}) : null;
  const keys = new Set();
  const canvas = renderer.domElement;
  let touch = null;
  let controls = { move:{x:0,y:0},look:{x:0,y:0} };
  let current, currentDoor, last = 0;
  const corridorLink=!interior&&!preview?document.createElement('a'):null;
  if(corridorLink){corridorLink.id='nnb-corridor-link';corridorLink.textContent='Explore NE MLK';corridorLink.href=corridorFromNNB(location.search);corridorLink.title='Separate geographic scene · openHAUS area reference, not surveyed NNB location';corridorLink.hidden=true;entry.parentElement.append(corridorLink);corridorLink.addEventListener('click',event=>{event.preventDefault();navigateVenue(corridorLink.href);});}

  const gamepad = new PadReader();
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const overlay=document.createElement('div');overlay.dataset.hq1VenueTransition='';
  overlay.setAttribute('aria-hidden','true');overlay.hidden=true;
  overlay.style.cssText='position:fixed;inset:0;background:#10191e;z-index:1100;pointer-events:none;opacity:0';
  document.body.append(overlay);
  const neutral=()=>({move:{x:0,y:0},look:{x:0,y:0}});
  function resetEntranceInput(){keys.clear();gamepad.reset();touch=null;controls=neutral();walkCinema?.reset();}
  const venueTransition=createVenueTransition({enabled:()=>cinematic,reducedMotion:()=>motion.matches,
    navigate:url=>location.assign(url),reset:resetEntranceInput,
    cover:opacity=>{overlay.hidden=opacity<=0;overlay.style.opacity=String(opacity);overlay.style.pointerEvents=opacity>0?'auto':'none';}});
  let worldMap=null;
  if(!interior&&!preview){
    const button=document.createElement('button');button.id='hq1-map';button.type='button';button.className='world-map-toggle';button.textContent='Map';document.body.append(button);
    worldMap=createWorldMap({button,title:'HQ1 · Soul District',credit:'Playable local scene · compressed, not surveyed geography',getStatus:()=> 'Scene distance only · no GPS routing',initialScale:1.15,onInput:()=>{keys.clear();touch=null;}});
    worldMap.setLayer('hq1-playable',portlandMapLayer(mapRoads,mapFootprints));
    const header=document.querySelector('header');const measure=()=>document.body.style.setProperty('--hq1-header-bottom',Math.ceil(header.getBoundingClientRect().bottom)+'px');
    new ResizeObserver(measure).observe(header);measure();
    worldMap.updatePose(portlandPlayerPose(null,camera.position,yaw));
  }
  function updateMap(now){worldMap?.updatePose(portlandPlayerPose(activities?.mapVehiclePose(),camera.position,yaw),now);}
  const localPrefs={cinematic:search.get('cinema')==='1',traffic:search.get('traffic'),animals:search.get('animals')==='1'};
  function localDestination(url){return carryBesuto(localVenueDestination(url,location.href,localPrefs));}
  function navigateVenue(url){worldMap?.setOpen(false);return venueTransition.begin(localDestination(url));}
  if(cinematic&&(interior||search.has('return')))venueTransition.reveal();
  // BFCache restoration must not leave the previous page covered or controls locked.
  addEventListener('pageshow',event=>{if(event.persisted)venueTransition.cancel();});
  addEventListener('pagehide',resetEntranceInput);
  motion.addEventListener?.('change',()=>{if(motion.matches)venueTransition.cancel();});
  function followLink(event){if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||!cinematic)return;
    if(event.currentTarget.hidden)return;event.preventDefault();navigateVenue(event.currentTarget.href);}
  entry.addEventListener('click',event=>{if((workroom&&current?.id===workroomId)||(nlcDoorsAnimated&&current?.id===nlcId)||(nnbDoor&&current?.id===NNB_VENUE)||(openhausDoor&&current?.id===openhausId)||(javanDoor&&current?.id===javanId)){event.preventDefault();useEntrance();return;}followLink(event);});
  const railLink=document.querySelector('#rail-link');railLink.href=localDestination(railLink.getAttribute('href'));railLink.addEventListener('click',followLink);
  if(interior){const back=document.querySelector('header a');back.href=localDestination(returnToVenue(interior));back.addEventListener('click',followLink);}
  function readGamepads() {
    try {
      return navigator.getGamepads?.() ?? [];
    } catch {
      return [];
    }
  }
  function destination(venue) {
    if(interior)return localDestination(returnToVenue(interior));
    if(venue.id===NNB_VENUE)return besutoFromHQ1(location,travelState);
    const url=new URL(venueUrl(venue,currentDoor?.id));
    return venue.destination.interior?localDestination(url.search):url.href;
  }
  subscribeInput(input => { controls = input; });
  function useEntrance() { if(venueTransition.active)return; if (activities?.interact()) return;
    if(workroom&&current?.id===workroomId){workroom.entry.interact(camera.position.x,camera.position.z);return;}
    if(nnbDoor&&current?.id===NNB_VENUE){nnbDoor.gate.activate(camera.position);return;}
    if(javanDoor&&current?.id===javanId){javanDoor.gate.activate(camera.position);return;}
    if(openhausDoor&&current?.id===openhausId){if(openhausDoor.gate.activate(camera.position.x,camera.position.z)==='enter')navigateVenue(destination(current));return;}
    if(nlcDoorsAnimated&&current?.id===nlcId){
      const built=nlcDoorsAnimated.get(currentDoor?.id);if(!built)return;
      if(built.gate.activate(camera.position.x,camera.position.z)==='enter')navigateVenue(destination(current));return;
    }
    if (current) navigateVenue(destination(current)); }
  addEventListener('keydown', event => {
    if (venueTransition.active || event.target.closest?.('#oneage-controller')) return;
    if(worldMap&&!event.repeat&&!document.querySelector('dialog[open]')&&!event.target.closest?.('input,textarea,select,[contenteditable=true]')){
      if(event.code==='KeyG'){event.preventDefault();worldMap.setOpen(!worldMap.open);return;}
      if(event.code==='Escape'&&worldMap.open){event.preventDefault();worldMap.setOpen(false);return;}
    }
    if(event.target.closest?.('.world-map-panel,.world-map-toggle')&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter'].includes(event.code))return;
    if (document.querySelector('dialog[open]')) return;
    keys.add(event.code);
    if (!event.repeat) activities?.toggle(event.code);
    if (event.code === 'KeyE' && !event.repeat) useEntrance();
  });
  addEventListener('keyup', event => keys.delete(event.code));
  addEventListener('gamepaddisconnected', () => gamepad.reset());
  addEventListener('blur', () => { keys.clear(); gamepad.reset(); touch = null; controls = { move:{x:0,y:0},look:{x:0,y:0} }; });
  const ray = new THREE.Raycaster();
  canvas.addEventListener('pointerdown', event => {
    if (preview || venueTransition.active || touch || event.button !== 0) return;
    touch = { id:event.pointerId, x:event.clientX, y:event.clientY, distance:0 };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (touch?.id !== event.pointerId) return;
    walkCinema?.manualLook();
    touch.distance += Math.hypot(event.clientX - touch.x, event.clientY - touch.y);
    if(!activities?.manualCameraLook(event.clientX-touch.x,event.clientY-touch.y)){
      yaw -= (event.clientX - touch.x) * .004*(playingBesuto?travelState.lookSensitivity:1);
      pitch -= (event.clientY - touch.y) * .004*(playingBesuto?travelState.lookSensitivity:1);
    }
    touch.x = event.clientX;
    touch.y = event.clientY;
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type, event => {
    if (touch?.id !== event.pointerId) return;
    const click = type === 'pointerup' && touch.distance < 6;
    touch = null;
    const targets = current && (interior ? [interiorDoor] : doorTargets.get(current.id));
    if (!click || !targets) return;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(2*(event.clientX-rect.left)/rect.width-1, 1-2*(event.clientY-rect.top)/rect.height),walkingRenderCamera);
    if (ray.intersectObjects(targets).length) useEntrance();
  });
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
  }
  addEventListener('resize', resize);
  resize();
  function clear(x,z) {
    const padding = .34;
    return !(workroom?.blocked(x,z))&&!blockers.some(b => x > b.x-padding && x < b.x+b.w+padding && z > b.z-padding && z < b.z+b.d+padding);
  }
  if (preview) {
    function renderPreview() {
      const framing = Object.hasOwn(previewCameras, view) ? previewCameras[view] : previewCameras.neighborhood;
      camera.position.fromArray(interior ? [0,2.14,5.48] : framing.position);
      camera.lookAt(...(interior ? [0,1.67,-3] : framing.target));
      camera.fov = camera.aspect < 1 ? 78 : 64;
      camera.updateProjectionMatrix();
      renderer.render(scene,camera);
    }
    renderPreview();
    addEventListener('resize', renderPreview);
    return;
  }
  // One-time, same-tab regional return; reject stale, blocked or out-of-bounds poses.
  const regionalKey='hq1-regional-return-v1';
  const regionalLink=document.querySelector('a[href="./regional-casino/"]');
  if(regionalLink){
    regionalLink.hidden=!!interior;
    regionalLink.addEventListener('click',event=>{
      if(interior||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      try{sessionStorage.setItem(regionalKey,JSON.stringify({x:camera.position.x,z:camera.position.z,yaw,pitch,at:Date.now()}));}catch{}
    });
  }
  if(!interior&&search.get('regionalReturn')==='1'){
    try{const raw=sessionStorage.getItem(regionalKey);sessionStorage.removeItem(regionalKey);const p=JSON.parse(raw);
      if(p&&[p.x,p.z,p.yaw,p.pitch,p.at].every(Number.isFinite)&&Date.now()-p.at>=0&&Date.now()-p.at<86400000&&p.x>=districtBounds.minX&&p.x<=districtBounds.maxX&&p.z>=districtBounds.minZ&&p.z<=districtBounds.maxZ&&clear(p.x,p.z)&&(activities?.clearWalk(p.x,p.z)??true)){
        camera.position.set(p.x,1.75,p.z);yaw=p.yaw;pitch=Math.max(-.85,Math.min(.85,p.pitch));canvas.dataset.regionalReturn='restored';
      }
    }catch{}
    const url=new URL(location.href);url.searchParams.delete('regionalReturn');history.replaceState(null,'',url);
  }
  mountMerchantPlaces();
  mountMlkCorridorDirectory();
  if(interior?.destination.interior==='javan')mountJavanCatalog();
  if(interior?.destination.interior==='nlc-radio')mountOpenhausInfo();
  if(interior?.destination.interior==='urban-merch')mountUrbanKingdom();
  const radio=mountRadio(interior?.id??neighborhood.id);
  for(const dialog of document.querySelectorAll('.merchant-places'))dialog.addEventListener('close',()=>{keys.clear();gamepad.reset();});
  renderer.setAnimationLoop(now => {
    const dt = Math.min(.05, (now - (last || now)) / 1000);
    last = now;
    if(venueTransition.active){venueTransition.tick(dt);renderer.render(scene,walkingRenderCamera);return;}
    const pads=readGamepads();
    const pad=gamepad.sample(pads,document.hasFocus() && !document.hidden);
    const updateWeather=()=>{
      const {x:wx,z:wz}=camera.position;
      radio?.tick(wx,wz);
      weather?.(dt,camera,(Math.abs(wx+17)<5 && Math.abs(wz-84)<9)||(Math.abs(wx-17)<5 && Math.abs(wz+228)<9),activities?.isCockpit()??false);
    };
    signals?.(now/1000);
    wildlife?.tick(now/1000);
    streetTraffic?.tick(dt);
    if(document.querySelector('.merchant-places[open]')){keys.clear();renderer.render(scene,walkingRenderCamera);return;}
    if (pad.edges.includes(0) && !document.activeElement?.matches('a,button') && !document.querySelector('dialog[open]')) useEntrance();
    const exitYaw=activities?.takeExitYaw();
    if (exitYaw!=null) {yaw=exitYaw;pitch=0;}
    if (activities?.frame(dt,keys,controls,gamepad.armed?Array.from(pads).find(p=>p?.connected&&p.mapping==='standard'&&p.index===gamepad.index):null,pad.edges,now/1000,weather?.isRaining()??false)) {
      nnbDoor?.gate.cancel();javanDoor?.gate.cancel();if(corridorLink)corridorLink.hidden=true;besuto?.hide();walkingRenderCamera=camera;current=null;entry.hidden=true;updateMap(now);updateWeather();renderer.render(scene,camera);return;
    }
    workroomDoor?.tick(dt,[{x:camera.position.x,z:camera.position.z,radius:.34}],motion.matches);
    if(openhausDoor){openhausDoor.tick(dt,{x:camera.position.x,z:camera.position.z,radius:.34},motion.matches);canvas.dataset.openhausDoor=openhausDoor.gate.state;}
    for(const [id,built] of nlcDoorsAnimated??[]){built.tick(dt,{x:camera.position.x,z:camera.position.z,radius:.34},motion.matches);canvas.dataset[id==='cafe'?'nlcCafeDoor':'nlcStudioDoor']=built.gate.state;}
    const x = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + controls.move.x;
    const z = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp')) + controls.move.y;
    const strength=Math.min(1,Math.hypot(x,z));
    const analog=THREE.MathUtils.clamp((strength-.62)/.38,0,1);
    const hasKey=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].some(key=>keys.has(key));
    const speed=playingBesuto?(hasKey?(keys.has('ShiftLeft')||keys.has('ShiftRight')?4.51:1.52)*strength:
      1.52*Math.min(1,strength/.62)+2.99*analog*analog*(3-2*analog)):5.8*strength;
    const d = speed*dt/Math.max(.0001,Math.hypot(x,z));
    const oldX=camera.position.x,oldZ=camera.position.z;
    const bounds = interior ? roomBounds : districtBounds;
    const nextX = THREE.MathUtils.clamp(camera.position.x+(Math.cos(yaw)*x + Math.sin(yaw)*z)*d,bounds.minX,bounds.maxX);
    const nextZ = THREE.MathUtils.clamp(camera.position.z+(-Math.sin(yaw)*x + Math.cos(yaw)*z)*d,bounds.minZ,bounds.maxZ);
    if (clear(nextX,camera.position.z)&&(activities?.clearWalk(nextX,camera.position.z)??true)) camera.position.x = nextX;
    if (clear(camera.position.x,nextZ)&&(activities?.clearWalk(camera.position.x,nextZ)??true)) camera.position.z = nextZ;
    yaw -= controls.look.x * dt * 1.65 * (playingBesuto?travelState.lookSensitivity:1);
    pitch = THREE.MathUtils.clamp(pitch - controls.look.y * dt * 1.3 * (playingBesuto?travelState.lookSensitivity:1), -.75,.75);
    // Current playable HQ1 is flat: no invented stair/floor elevation.
    const assist=walkCinema?.tick(dt,{moving:Math.hypot(x,z)>.01,manualLook:!!touch||Math.abs(controls.look.x)+Math.abs(controls.look.y)>.05});
    camera.rotation.set(pitch+(assist?.pitchOffset??0),yaw,0,'YXZ');
    const nearby = interior
      ? (Math.hypot(camera.position.x,camera.position.z-6.45) < 2.2 ? { venue:interior } : null)
      : workroom?.entry.withinReach(camera.position.x,camera.position.z)?{venue:workroomVenue}:approachAt(camera.position.x,camera.position.z);
    const near = workroom&&nearby?.venue?.id===workroomId&&!workroom.entry.withinReach(camera.position.x,camera.position.z)?null:nearby?.venue;
    const door = nearby?.door;
    if(corridorLink)corridorLink.hidden=near?.id!==NNB_VENUE||venueTransition.active;
    if(javanDoor){if(near?.id!==javanId)javanDoor.gate.cancel();const enter=javanDoor.tick(dt,{x:camera.position.x,z:camera.position.z,radius:.34},motion.matches);canvas.dataset.javanDoor=javanDoor.gate.state;canvas.dataset.javanDoorPending=String(javanDoor.gate.pending);if(enter&&near?.id===javanId)navigateVenue(destination(near));}
    if(nnbDoor){
      if(near?.id!==NNB_VENUE)nnbDoor.gate.cancel();
      const enter=nnbDoor.tick(dt,{x:camera.position.x,z:camera.position.z,radius:.34},motion.matches);
      canvas.dataset.nnbDoor=nnbDoor.gate.state;
      canvas.dataset.nnbDoorPending=String(nnbDoor.gate.pending);
      if(enter&&near?.id===NNB_VENUE){navigateVenue(destination(near));}
    }
    if (near !== current || door !== currentDoor) {
      current = near;
      currentDoor = door;
      entry.hidden = !near;
      if (near) {
        entry.href = workroom&&near.id===workroomId?'#workroom-door':destination(near);
        entry.textContent = interior ? 'Return to HQ1' : 'Enter ' + near.name;
      }
      hint.textContent = near
        ? near.status + ' · E, A, or select the door'
        : interior?.status ?? defaultHint;
    }
    if(workroom){const state=workroom.entry.door.state;canvas.dataset.workroomState=state;canvas.dataset.workroomInside=String(workroom.inside(camera.position.x,camera.position.z));canvas.dataset.walkX=String(camera.position.x);canvas.dataset.walkZ=String(camera.position.z);
      if(current?.id===workroomId){const label=workroom.entry.door.target?'Close Alberta Workroom door':'Open Alberta Workroom door';if(entry.textContent!==label)entry.textContent=label;hint.textContent='Original virtual workroom · '+state+' · walk through when open';}}
    if(javanDoor&&current?.id===javanId){const state=javanDoor.gate.state;const label=state==='opening'?'Opening Javan showroom…':'Enter Javan Imports';if(entry.textContent!==label)entry.textContent=label;hint.textContent='Independent virtual showroom · '+state+' · separate scene';}
    if(openhausDoor&&current?.id===openhausId){const state=openhausDoor.gate.state;const label=state==='open'?'Enter openHAUS radio demo':state==='opening'?'Opening openHAUS door…':'Open openHAUS door';if(entry.textContent!==label)entry.textContent=label;hint.textContent='Proposed radio workspace · '+state+' · independent virtual interior';}
    if(nnbDoor&&current?.id===NNB_VENUE){const state=nnbDoor.gate.state;const label=state==='opening'?'Opening NNB doors…':'Enter No Name Besuto';if(entry.textContent!==label)entry.textContent=label;hint.textContent='No Name Besuto · '+state+' · separate gym scene';}
    if(nlcDoorsAnimated&&current?.id===nlcId){const built=nlcDoorsAnimated.get(currentDoor?.id);if(built){const state=built.gate.state,label=currentDoor.id==='cafe'?'café':'studio';
      const text=state==='open'?'Enter NorthLeftChef '+label:state==='opening'?'Opening '+label+' door…':'Open NorthLeftChef '+label+' door';if(entry.textContent!==text)entry.textContent=text;
      hint.textContent='NorthLeftChef '+label+' · '+state+' · separate venue scene';}}
    besuto?.follow(camera,yaw,pitch+(assist?.pitchOffset??0),camera.position.x-oldX,camera.position.z-oldZ,dt,clear);
    walkingRenderCamera=besuto?.camera??camera;
    if(isTravelReview(location))window.hq1TravelReview={x:camera.position.x,z:camera.position.z,outfit:travelState.headwear,besuto:!!besuto,venue:current?.id};
    updateMap(now);updateWeather();renderer.render(scene,walkingRenderCamera);
  });
}

try {
  if(['pdx','dca'].includes(search.get('airport'))){const {enterAirport}=await import('./portland/airport-view.mjs');enterAirport(search.get('airport'));}
  else if(['yellow','red'].includes(search.get('rail'))){const {enterRail}=await import('./portland/rail-view.mjs');enterRail(search.get('rail'));}
  else renderDistrict();
} catch (error) {
  if (!(error instanceof Error) || !error.message.includes('WebGL')) throw error;
  document.body.classList.add('unavailable');
  hint.style.display = ''; hint.textContent = '3D graphics are unavailable on this device.';
  entry.href = interior ? returnToVenue(interior) : neighborhood.venues[0].destination.url;
  entry.textContent = interior ? 'Return to HQ1' : 'Open NNB directly';
  entry.hidden = false;
}
