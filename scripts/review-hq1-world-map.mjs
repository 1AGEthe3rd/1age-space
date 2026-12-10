import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const root=process.env.PLAYWRIGHT_ROOT,out=process.env.HQ1_SCREENSHOTS,base=process.env.HQ1_REVIEW_URL??'http://127.0.0.1:8765';
const {chromium}=createRequire(join(root,'package.json'))('playwright');await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const spec of [{name:'desktop',width:1280,height:720,touch:false},{name:'portrait',width:390,height:844,touch:true},{name:'landscape',width:844,height:390,touch:true}]){
  const context=await browser.newContext({viewport:{width:spec.width,height:spec.height},deviceScaleFactor:1,hasTouch:spec.touch});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  const act=async el=>spec.touch?el.tap():el.click();
  try{
   await page.goto(base+'/hq1/?stop=javan&cinema=1',{waitUntil:'domcontentloaded'});
   const toggle=page.locator('#hq1-map'),panel=page.locator('#hq1-map-panel'),canvas=panel.locator('canvas');
   await toggle.waitFor({state:'visible'});assert.equal(await panel.isVisible(),false);
   await act(toggle);await canvas.waitFor({state:'visible'});await page.waitForFunction(()=>document.querySelector('#hq1-map-panel canvas')?.dataset.layerCount==='1');
   const scale=()=>canvas.getAttribute('data-scale').then(Number),start=await scale();
   await act(panel.getByRole('button',{name:'Zoom map in'}));assert.ok(await scale()>start);
   const box=await canvas.boundingBox();assert.ok(box&&box.height>30);
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.wheel(0,-100);
   await page.waitForFunction(s=>+document.querySelector('#hq1-map-panel canvas').dataset.scale>s,start*1.5);
   const center=await canvas.getAttribute('data-center-x');
   await page.mouse.move(box.x+box.width*.4,box.y+box.height*.5);await page.mouse.down();await page.mouse.move(box.x+box.width*.65,box.y+box.height*.5,{steps:6});await page.mouse.up();
   assert.notEqual(await canvas.getAttribute('data-center-x'),center);
   if(spec.touch){
    const session=await context.newCDPSession(page),b=await canvas.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2,s=await scale();
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-15,y,id:1},{x:x+15,y,id:2}]});
    await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-40,y,id:1},{x:x+40,y,id:2}]});
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();
    assert.ok(await scale()>s||await scale()===5);
   }
   await act(canvas);await page.getByText(/Waypoint .* straight line/).waitFor();
   await act(panel.getByRole('button',{name:'Clear map waypoint'}));await act(panel.getByRole('button',{name:'Center map on player'}));
   // Verify actual walking motion through the existing keyboard handler.
   const beforeWalk=[Number(await canvas.getAttribute('data-player-x')),Number(await canvas.getAttribute('data-player-z'))];
   await page.keyboard.down('w');
   try{await page.waitForFunction(([x,z])=>{const d=document.querySelector('#hq1-map-panel canvas').dataset;return Math.hypot(+d.playerX-x,+d.playerZ-z)>.35;},beforeWalk,{timeout:10000});}finally{await page.keyboard.up('w');}
   await page.screenshot({path:join(out,spec.name+'-walking-map.png')});
   // Re-enter the existing Javan start so the driving test is independent of walking direction.
   await page.goto(base+'/hq1/?stop=javan&cinema=1',{waitUntil:'domcontentloaded'});
   await toggle.waitFor({state:'visible'});await act(toggle);await canvas.waitFor({state:'visible'});
   await page.keyboard.press('Escape');assert.equal(await panel.isVisible(),false);
   await page.keyboard.press('g');await canvas.waitFor({state:'visible'});await act(toggle);assert.equal(await panel.isVisible(),false);
   const action=page.locator('.hq1-drive-pad > button').first();await action.waitFor({state:'visible',timeout:20000});await act(action);
   await page.waitForFunction(()=>document.body.classList.contains('hq1-driving')&&document.querySelector('[data-hq1-vehicle-transition]')?.hidden);
   await act(toggle);await canvas.waitFor({state:'visible'});
   const pose=async()=>[await canvas.getAttribute('data-player-x'),await canvas.getAttribute('data-player-z'),await canvas.getAttribute('data-heading')];
   const p=await pose();
   for(const view of ['chase','bonnet','cockpit','cinematic']){
    const camera=page.getByRole('button',{name:'Change camera; current '+view,exact:true});await camera.waitFor({state:'visible'});
    await page.waitForTimeout(300);assert.deepEqual(await pose(),p);
    if(view!=='cinematic')await act(camera);
   }
   await page.screenshot({path:join(out,spec.name+'-cinematic-map.png')});
   // Vehicle movement is checked separately from the camera-only changes.
   const beforeDrive=(await pose()).slice(0,2).map(Number);
   await page.keyboard.down('w');
   try{await page.waitForFunction(([x,z])=>{const d=document.querySelector('#hq1-map-panel canvas').dataset;return Math.hypot(+d.playerX-x,+d.playerZ-z)>.2;},beforeDrive,{timeout:15000});}finally{await page.keyboard.up('w');}
   // Both pedals apply braking without engaging automatic reverse.
   await page.keyboard.down('w');await page.keyboard.down('s');
   try{await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.getAttribute('aria-label')==='Exit vehicle'&&!b.disabled),undefined,{timeout:15000});}finally{await page.keyboard.up('w');await page.keyboard.up('s');}
   await act(toggle);await act(page.getByRole('button',{name:'Exit vehicle',exact:true}));
   await page.waitForFunction(()=>!document.body.classList.contains('hq1-driving')&&document.querySelector('[data-hq1-vehicle-transition]')?.hidden);
   await page.goto(base+'/hq1/?inside=hq1-alberta-workroom',{waitUntil:'domcontentloaded'});await page.locator('#district canvas').waitFor({state:'visible'});assert.equal(await toggle.count(),0);
   await page.locator('header a').first().click();await toggle.waitFor({state:'visible'});assert.equal(await panel.isVisible(),false);
   assert.deepEqual(errors,[]);console.log(spec.name+': map gestures, vehicle camera invariance and interior return passed');
  }finally{await context.close();}
 }
}finally{await browser.close();}
