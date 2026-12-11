import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const out=process.env.HQ1_SCREENSHOTS,root=process.env.PLAYWRIGHT_ROOT,base=process.env.HQ1_REVIEW_URL??'http://127.0.0.1:8765';
const {chromium}=createRequire(join(root,'package.json'))('playwright');await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const spec of [{name:'desktop',width:1280,height:720,touch:false,motion:'no-preference'},{name:'portrait',width:390,height:844,touch:true,motion:'no-preference'},{name:'landscape',width:844,height:390,touch:true,motion:'no-preference'},{name:'reduced-motion',width:844,height:390,touch:false,motion:'reduce'}]){
 const ctx=await browser.newContext({viewport:{width:spec.width,height:spec.height},deviceScaleFactor:1,hasTouch:spec.touch,reducedMotion:spec.motion});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
 const wait=fn=>page.waitForFunction(fn,undefined,{timeout:45000});
 const act=async locator=>spec.touch?locator.tap():locator.click();
 const screenshot=name=>page.screenshot({path:join(out,spec.name+'-'+name+'.png')});
 async function move(direction){
  if(!spec.touch){const k=direction<0?'w':'s';await page.keyboard.down(k);return ()=>page.keyboard.up(k);}
  const session=await ctx.newCDPSession(page),box=await page.getByRole('button',{name:'Left movement joystick'}).boundingBox();if(!box)throw Error('Movement joystick unavailable');
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height*(direction<0?.09:.91)}]});
  return async()=>{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();};
 }
 try{
  await page.goto(base+'/hq1/?return=hq1-alberta-workroom&cinema=1&traffic=off',{waitUntil:'domcontentloaded'});
  const canvas=page.locator('#district canvas'),entry=page.locator('#venue-entry');
  await canvas.waitFor({state:'visible'});await wait(()=>document.querySelector('[data-hq1-venue-transition]')?.hidden);
  await wait(()=>document.querySelector('#district canvas')?.dataset.workroomState==='closed');const url=page.url();
  let release=await move(-1);
  try{await wait(()=>+document.querySelector('#district canvas').dataset.walkX<-12.8);await page.waitForTimeout(1200);}finally{await release();}
  assert.equal(await canvas.getAttribute('data-workroom-inside'),'false');assert.ok(Number(await canvas.getAttribute('data-walk-x'))>-13.53);
  await entry.waitFor({state:'visible'});assert.match(await entry.innerText(),/Open Alberta Workroom door/);await screenshot('closed-door');
  if(spec.touch)await act(entry);else await page.keyboard.press('e');
  await wait(()=>document.querySelector('#district canvas').dataset.workroomState==='open');await screenshot('open-door');
  release=await move(-1);try{await wait(()=>document.querySelector('#district canvas').dataset.workroomInside==='true'&&+document.querySelector('#district canvas').dataset.walkX<-14.3);}finally{await release();}
  assert.equal(page.url(),url,'continuous doorway must not navigate');await screenshot('furnished-interior');
  const toggle=page.locator('#hq1-map');await act(toggle);await page.locator('#hq1-map-panel canvas').waitFor({state:'visible'});
  assert.equal(await page.locator('#hq1-map-panel canvas').getAttribute('data-player-x')!==null,true);await screenshot('interior-map');await act(toggle);
  release=await move(1);try{await wait(()=>+document.querySelector('#district canvas').dataset.walkX>-12.5);}finally{await release();}
  assert.equal(await canvas.getAttribute('data-workroom-inside'),'false');assert.equal(page.url(),url);
  await entry.waitFor({state:'visible'});await act(entry);await wait(()=>document.querySelector('#district canvas').dataset.workroomState==='closed');await screenshot('returned-closed');
  assert.deepEqual(errors,[],spec.name+' browser exceptions');console.log(spec.name+': closed collision, animated open, continuous entry, map and exit passed');
 }finally{await ctx.close();}
}}finally{await browser.close();}
