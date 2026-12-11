import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {mkdir} from 'node:fs/promises';import {join} from 'node:path';
const root=process.env.PLAYWRIGHT_ROOT,out=process.env.HQ1_SCREENSHOTS,base=process.env.HQ1_REVIEW_URL??'http://127.0.0.1:8765';
const {chromium}=createRequire(join(root,'package.json'))('playwright');await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const spec of [{name:'desktop',width:1280,height:720,touch:false,motion:'no-preference'},{name:'portrait',width:390,height:844,touch:true,motion:'no-preference'},{name:'landscape',width:844,height:390,touch:true,motion:'no-preference'},{name:'reduced-motion',width:844,height:390,touch:false,motion:'reduce'}]){
 const ctx=await browser.newContext({viewport:{width:spec.width,height:spec.height},deviceScaleFactor:1,hasTouch:spec.touch,reducedMotion:spec.motion});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
 const wait=fn=>page.waitForFunction(fn,undefined,{timeout:45000}),act=async l=>spec.touch?l.tap():l.click(),shot=name=>page.screenshot({path:join(out,spec.name+'-'+name+'.png')});
 try{
  const url=base+'/hq1/?return=hq1-openhaus-radio&cinema=1&traffic=off';await page.goto(url,{waitUntil:'domcontentloaded'});
  const canvas=page.locator('#district canvas'),entry=page.locator('#venue-entry');
  await canvas.waitFor({state:'visible'});await wait(()=>document.querySelector('[data-hq1-venue-transition]')?.hidden);
  await entry.waitFor({state:'visible'});await wait(()=>document.querySelector('#district canvas')?.dataset.openhausDoor==='closed');
  assert.match(await entry.innerText(),/Open openHAUS door/);await shot('closed');
  if(spec.touch)await act(entry);else await page.keyboard.press('e');
  await wait(()=>document.querySelector('#district canvas')?.dataset.openhausDoor==='open');assert.equal(page.url(),url);await shot('open');
  await act(entry);await page.waitForURL(u=>u.searchParams.get('inside')==='hq1-openhaus-radio',{timeout:45000});
  await page.locator('#district canvas').waitFor({state:'visible'});await wait(()=>document.querySelector('[data-hq1-venue-transition]')?.hidden);
  assert.equal(await page.locator('#openhaus-info').count(),1);
  await shot('radio-studio');
  // Walk toward the original mixing desk with real keyboard/touch input.
  if(spec.touch){const session=await ctx.newCDPSession(page),b=await page.getByRole('button',{name:'Left movement joystick'}).boundingBox();if(!b)throw Error('Joystick missing');await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height*.09}]});await page.waitForTimeout(850);await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();}
  else{await page.keyboard.down('w');await page.waitForTimeout(850);await page.keyboard.up('w');}
  await shot('studio-detail');
  await page.locator('header a').first().click();await page.waitForURL(u=>u.searchParams.get('return')==='hq1-openhaus-radio'&&!u.searchParams.has('inside'),{timeout:45000});
  await wait(()=>document.querySelector('[data-hq1-venue-transition]')?.hidden&&document.querySelector('#district canvas')?.dataset.openhausDoor==='closed');
  assert.ok(Math.abs(Number(await canvas.getAttribute('data-walk-x'))-15.05)<.1);assert.ok(Math.abs(Number(await canvas.getAttribute('data-walk-z'))-4.1)<.1);
  await act(page.locator('#hq1-map'));await page.locator('#hq1-map-panel canvas').waitFor({state:'visible'});await shot('plaza-return-map');await act(page.locator('#hq1-map'));
  // Walk the existing frontage approach rather than changing the player position.
  async function walkAcross(direction,target){
    let release;
    if(spec.touch){
      const session=await ctx.newCDPSession(page),b=await page.getByRole('button',{name:'Left movement joystick'}).boundingBox();if(!b)throw Error('Joystick missing');
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width*(direction<0?.09:.91),y:b.y+b.height/2}]});
      release=async()=>{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();};
    }else{const key=direction<0?'a':'d';await page.keyboard.down(key);release=()=>page.keyboard.up(key);}
    try{await page.waitForFunction(({direction,target})=>{const x=+document.querySelector('#district canvas').dataset.walkX;return direction<0?x<=target:x>=target;},{direction,target},{timeout:30000});}finally{await release();}
    assert.ok(Math.abs(Number(await canvas.getAttribute('data-walk-z'))-4.1)<.25,'frontage approach stays on existing clear strip');
  }
  await walkAcross(-1,9.6);await shot('plaza-sidewalk');
  await walkAcross(1,22.5);await shot('plaza-east-frontage');
  await walkAcross(-1,15.3);await page.locator('#venue-entry').waitFor({state:'visible'});await shot('plaza-walk-back-to-entry');
  for(const view of ['plaza-mlk','plaza-entry','plaza-open-area','plaza-intersection']){
    await page.goto(base+'/hq1/?preview=1&view='+view,{waitUntil:'domcontentloaded'});
    await page.locator('#district canvas').waitFor({state:'visible'});await page.waitForTimeout(400);await shot(view);
  }
  assert.deepEqual(errors,[]);console.log(spec.name+': openHAUS physical entrance, original studio, separate scene and plaza return passed');
 }finally{await ctx.close();}
}}finally{await browser.close();}
