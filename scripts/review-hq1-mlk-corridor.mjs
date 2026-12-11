import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {join} from 'node:path';import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(join(process.env.PLAYWRIGHT_ROOT,'package.json'))('playwright');
const out=process.env.HQ1_SCREENSHOTS,base='http://127.0.0.1:8765';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const spec of [{name:'desktop',width:1280,height:800,touch:false},{name:'portrait',width:390,height:844,touch:true},{name:'landscape',width:844,height:390,touch:true}]){
 const ctx=await browser.newContext({viewport:{width:spec.width,height:spec.height},hasTouch:spec.touch,deviceScaleFactor:1});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await page.goto(base+'/hq1/?return=hq1-nnb-gym&cinema=1&lookSensitivity=1.2',{waitUntil:'domcontentloaded'});
 const transfer=page.locator('#nnb-corridor-link');await transfer.waitFor({state:'visible',timeout:45000});await page.screenshot({path:join(out,spec.name+'-nnb-corridor-action.png')});await transfer.click();
 await page.waitForURL(u=>u.pathname.endsWith('/mlk-corridor.html')&&u.searchParams.get('from')==='nnb-neighborhood');assert.equal(new URL(page.url()).searchParams.get('lookSensitivity'),'1.2');
 const canvas=page.locator('#district canvas');try{await canvas.waitFor({state:'visible',timeout:60000});}catch(e){console.log('Corridor load status:',await page.locator('#corridor-status').textContent(),errors);throw e;}
 const select=page.getByLabel('Explore named place');await select.locator('option[value="javan-imports"]').waitFor({state:'attached',timeout:60000});
 assert.equal(await select.inputValue(),'openhaus');await page.waitForFunction(()=>document.querySelector('#district canvas')?.dataset.surface==='source sidewalk');assert.match(await page.locator('#corridor-status').innerText(),/not continuous geography/);
 await page.screenshot({path:join(out,spec.name+'-nnb-reference-arrival.png')});
 await page.locator('#corridor-coverage').click();await page.locator('#corridor-coverage-report').waitFor({state:'visible'});assert.match(await page.locator('#corridor-coverage-report').innerText(),/separate ground-level centerline components/);assert.match(await page.locator('#corridor-coverage-report').innerText(),/coincident same-node junctions/);assert.ok(Number(await canvas.getAttribute('data-junction-count'))>0);assert.match(await page.locator('#corridor-gap-summary').innerText(),/Review only; no speculative connections/);assert.ok(await page.locator('#corridor-gap-candidates li').count()<=5);assert.match(await page.locator('#corridor-grade-summary').innerText(),/Elevation and access unverified/);assert.match(await page.locator('#corridor-walk-summary').innerText(),/[1-9][0-9]* source crosswalk line records on map/);assert.ok(Math.abs(Number(await canvas.getAttribute('data-eye-height'))-1.875)<.01);await page.screenshot({path:join(out,spec.name+'-coverage.png')});await page.getByRole('button',{name:'Close coverage',exact:true}).click();
 assert.match(await page.locator('#corridor-infrastructure-summary').innerText(),/[1-9][0-9]* source signal locations · [1-9][0-9]* source curb ramp locations/);assert.ok(Number(await canvas.getAttribute('data-wayfinding-count'))>0);assert.ok(Number(await canvas.getAttribute('data-crossing-preview-count'))>0);
 assert.ok(Number(await canvas.getAttribute('data-signal-preview-count'))>0);assert.ok(Number(await canvas.getAttribute('data-ramp-preview-count'))>0);
 assert.ok(Number(await canvas.getAttribute('data-streetlight-count'))>0);
 await select.selectOption('activity-review-1');
 await page.waitForFunction(()=>{const d=document.querySelector('#district canvas').dataset;return d.surface==='source sidewalk'&&+d.ambientPedestrians>0&&+d.ambientPedestrians<=6&&+d.ambientVehicleRoutes>0;});
 const actorPose=await canvas.getAttribute('data-ambient-pedestrian-pose');
 await page.waitForFunction(p=>{const d=document.querySelector('#district canvas').dataset;return d.ambientPedestrianPose&&d.ambientPedestrianPose!==p;},actorPose);
 await page.waitForFunction(()=>{const d=document.querySelector('#district canvas').dataset;return +d.ambientVehicles>0&&+d.ambientVehicles<=4;},{},{timeout:35000});
 assert.ok(Number(await canvas.getAttribute('data-ambient-held'))>=0);assert.ok(Number(await canvas.getAttribute('data-ambient-signal-routes'))>=0);
 assert.match(await page.locator('#corridor-activity-summary').innerText(),/signal-associated vehicles pause/);
 await page.screenshot({path:join(out,spec.name+'-ambient-activity.png')});
 await page.getByRole('button',{name:'Switch to nighttime'}).click();
 await page.waitForFunction(()=>{const d=document.querySelector('#district canvas').dataset;return d.lighting==='night'&&+d.ambientPedestrians<=2&&+d.ambientVehicles<=2;});
 await page.screenshot({path:join(out,spec.name+'-ambient-night.png')});
 await page.getByRole('button',{name:'Switch to daytime'}).click();
 assert.match(await page.locator('#corridor-business-summary').innerText(),/source-supported sidewalk destination routines/);
 const businessCount=Number(await canvas.getAttribute('data-business-routes'));assert.ok(Number.isInteger(businessCount)&&businessCount>=0);
 if(await select.locator('option[value="business-walk-review-1"]').count()){
  assert.ok(businessCount>0);await select.selectOption('business-walk-review-1');
  await page.waitForFunction(()=>{const d=document.querySelector('#district canvas').dataset;return d.surface==='source sidewalk'&&+d.businessWalkers>0;});
  await page.screenshot({path:join(out,spec.name+'-business-routine.png')});
 }
 await select.selectOption('streetlight-review-1');await page.waitForFunction(()=>{const d=document.querySelector('#district canvas').dataset;return d.surface==='source sidewalk'&&+d.streetlightVisible>0&&d.lighting==='day';});
 await page.screenshot({path:join(out,spec.name+'-streetlight-day.png')});
 await page.getByRole('button',{name:'Switch to nighttime'}).click();await page.waitForFunction(()=>{const d=document.querySelector('#district canvas').dataset;return d.lighting==='night'&&+d.activeStreetlights>0&&+d.activeStreetlights<=4;});
 await page.screenshot({path:join(out,spec.name+'-streetlight-night.png')});
 await page.getByRole('button',{name:'Switch to daytime'}).click();await page.waitForFunction(()=>{const d=document.querySelector('#district canvas').dataset;return d.lighting==='day'&&+d.activeStreetlights===0;});
 await select.selectOption('signal-review-1');await page.waitForFunction(()=>{const d=document.querySelector('#district canvas').dataset;return d.surface==='source sidewalk'&&+d.signalVisible>0&&['green','amber','red'].includes(d.simVehicle);});
 const before=await canvas.getAttribute('data-sim-vehicle');await page.waitForFunction(before=>document.querySelector('#district canvas').dataset.simVehicle!==before,before,{timeout:35000});
 await page.screenshot({path:join(out,spec.name+'-simulated-signal.png')});
 await select.selectOption('crossing-review-1');await page.waitForFunction(()=>{const d=document.querySelector('#district canvas').dataset;return d.surface==='source sidewalk'&&+d.crossingVisible>0;});
 await page.screenshot({path:join(out,spec.name+'-crossing-review.png')});
 await select.selectOption('javan-imports');assert.equal(await select.inputValue(),'javan-imports');
 await page.waitForFunction(()=>document.querySelector('#district canvas')?.dataset.surface==='source sidewalk');
 await page.screenshot({path:join(out,spec.name+'-javan.png')});
 const pose=await canvas.evaluate(c=>[+c.dataset.x,+c.dataset.z]);await canvas.focus();await page.keyboard.down('w');
 try{await page.waitForFunction(([x,z])=>{const d=document.querySelector('#district canvas').dataset;return Math.hypot(+d.x-x,+d.z-z)>.4;},pose,{timeout:20000});}finally{await page.keyboard.up('w');}
 await page.locator('#corridor-map').click();await page.locator('#corridor-map-panel canvas').waitFor({state:'visible'});await page.screenshot({path:join(out,spec.name+'-map.png')});await page.locator('#corridor-map').click();
 for(const place of ['atelier-yaffe','natural-grocers','park-the-carts']){
  if(await select.locator('option[value="'+place+'"]').count()){await select.selectOption(place);await page.waitForFunction(()=>document.querySelector('#district canvas')?.dataset.surface==='source sidewalk');await page.screenshot({path:join(out,spec.name+'-'+place+'.png')});}
 }
 // Residential review arrivals are derived from nearby source sidewalk polygons, never a private interior.
 const residential=select.locator('option[value^="residential-review-"]');assert.ok(await residential.count()>0,'public residential review stop required');
 await select.selectOption('residential-review-1');await page.waitForFunction(()=>document.querySelector('#district canvas')?.dataset.surface==='source sidewalk'&&+document.querySelector('#district canvas')?.dataset.residentialVisible>0);
 await page.screenshot({path:join(out,spec.name+'-residential-frontage.png')});
 assert.match(await page.locator('#guidance').innerText(),/private homes exterior only/);
 if(await residential.count()>1){await select.selectOption('residential-review-2');await page.waitForFunction(()=>document.querySelector('#district canvas')?.dataset.surface==='source sidewalk'&&+document.querySelector('#district canvas')?.dataset.residentialVisible>0);await page.screenshot({path:join(out,spec.name+'-residential-neighborhood.png')});}
 for(const pod of ['kees-loaded','park-the-carts']){
  await select.selectOption(pod);await page.waitForFunction(id=>document.querySelector('#corridor-place-detail')?.getAttribute('href')?.endsWith('pod='+id),pod);
  const link=page.locator('#corridor-place-detail');await link.waitFor({state:'visible'});await page.screenshot({path:join(out,spec.name+'-'+pod+'-address.png')});
  await link.click();await page.waitForURL(u=>u.pathname.endsWith('/mlk-cart-pod.html')&&u.searchParams.get('pod')===pod);
  await page.waitForFunction(()=>document.querySelector('#district canvas')?.dataset.cartCount==='8');await page.screenshot({path:join(out,spec.name+'-'+pod+'-layout.png')});
  const initial=Number(await canvas.getAttribute('data-z'));
  if(spec.touch){const session=await ctx.newCDPSession(page),b=await page.getByRole('button',{name:'Left movement joystick'}).boundingBox();assert.ok(b);await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height*.09}]});
   try{await page.waitForFunction(z=>+document.querySelector('#district canvas').dataset.z<z-.5,initial,{timeout:20000});}finally{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();}
  }else{await canvas.focus();await page.keyboard.down('w');try{await page.waitForFunction(z=>+document.querySelector('#district canvas').dataset.z<z-.5,initial,{timeout:20000});}finally{await page.keyboard.up('w');}}
  await page.screenshot({path:join(out,spec.name+'-'+pod+'-walk.png')});
  await page.locator('#pod-source').click();await page.locator('#pod-info').waitFor({state:'visible'});assert.ok(await page.locator('#pod-sources a').count()>=2);await page.locator('#pod-close').click();
  await page.locator('#pod-return').click();await page.waitForURL(u=>u.pathname.endsWith('/mlk-corridor.html')&&u.searchParams.get('place')===pod);
  await page.waitForFunction(()=>document.querySelector('#district canvas')?.dataset.surface==='source sidewalk');assert.equal(await select.inputValue(),pod);
 }
 await page.getByRole('link',{name:'Return to NNB neighborhood'}).click();await page.locator('#venue-entry').waitFor({state:'visible',timeout:45000});
 assert.match(await page.locator('#venue-entry').getAttribute('href'),/venue=hq1-nnb-gym/);assert.deepEqual(errors,[]);
 console.log(spec.name+': actual corridor walk, map, residential public-sidewalk views, both food-cart pod layouts, public reference panels and existing NNB return passed');
 }finally{await ctx.close();}
}}finally{await browser.close();}
