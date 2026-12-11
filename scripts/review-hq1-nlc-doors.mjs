import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {mkdir} from 'node:fs/promises';import {join} from 'node:path';
const root=process.env.PLAYWRIGHT_ROOT,out=process.env.HQ1_SCREENSHOTS,base=process.env.HQ1_REVIEW_URL??'http://127.0.0.1:8765';
const {chromium}=createRequire(join(root,'package.json'))('playwright');await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const spec of [{name:'desktop',width:1280,height:720,touch:false,motion:'no-preference'},{name:'portrait',width:390,height:844,touch:true,motion:'no-preference'},{name:'landscape',width:844,height:390,touch:true,motion:'no-preference'},{name:'reduced-motion',width:844,height:390,touch:false,motion:'reduce'}]){
 const ctx=await browser.newContext({viewport:{width:spec.width,height:spec.height},deviceScaleFactor:1,hasTouch:spec.touch,reducedMotion:spec.motion});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 // Test the real external navigation URL without claiming to load the independent NLC application.
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===new URL(base).origin)return r.continue();if(u.origin==='https://northleftchef.com'&&r.request().isNavigationRequest())return r.fulfill({contentType:'text/html',body:'<title>External venue navigation contract test</title>'});return r.abort();});
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:45000}),act=async l=>spec.touch?l.tap():l.click();
 try{for(const door of ['cafe','studio']){
  const url=base+'/hq1/?return=hq1-northleftchef&door='+door+'&cinema=1&traffic=off';
  await page.goto(url,{waitUntil:'domcontentloaded'});const canvas=page.locator('#district canvas'),entry=page.locator('#venue-entry');await canvas.waitFor({state:'visible'});await wait(()=>document.querySelector('[data-hq1-venue-transition]')?.hidden);
  const key=door==='cafe'?'nlcCafeDoor':'nlcStudioDoor',other=door==='cafe'?'nlcStudioDoor':'nlcCafeDoor';
  // Existing return pose faces the street (+Z); walk backwards toward the storefront.
  let release;
  if(spec.touch){const session=await ctx.newCDPSession(page),b=await page.getByRole('button',{name:'Left movement joystick'}).boundingBox();if(!b)throw Error('Movement joystick unavailable');await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height*.91}]});release=async()=>{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();};}
  else{await page.keyboard.down('s');release=()=>page.keyboard.up('s');}
  try{await entry.waitFor({state:'visible',timeout:45000});await wait(()=>+document.querySelector('#district canvas').dataset.walkZ<-93);}finally{await release();}
  await wait(k=>document.querySelector('#district canvas').dataset[k]==='closed',key);assert.match(await entry.innerText(),/Open NorthLeftChef/);
  // Face the entrance for actual visual evidence.
  const box=await canvas.boundingBox();const total=Math.round(Math.PI/.004),chunk=Math.floor(spec.width*.65);
  for(let n=total;n>0;){const dx=Math.min(chunk,n),x=box.x+box.width*.12,y=box.y+box.height*.45;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y,{steps:10});await page.mouse.up();n-=dx;}
  await page.screenshot({path:join(out,spec.name+'-'+door+'-closed.png')});
  await act(entry);await wait(k=>document.querySelector('#district canvas').dataset[k]==='open',key);assert.equal(page.url(),url);assert.equal(await canvas.evaluate((c,k)=>c.dataset[k],other),'closed');
  await page.screenshot({path:join(out,spec.name+'-'+door+'-open.png')});
  await act(entry);await page.waitForURL(u=>u.origin==='https://northleftchef.com'&&u.searchParams.get('door')===door,{timeout:45000});
  assert.equal(new URL(page.url()).searchParams.get('venue'),'hq1-northleftchef');
  await page.goto(url,{waitUntil:'domcontentloaded'});await wait(()=>Number.isFinite(+document.querySelector('#district canvas')?.dataset.walkX));
  const expected=door==='cafe'?-22.425:-11.73;assert.ok(Math.abs(+await canvas.getAttribute('data-walk-x')-expected)<.05);assert.equal(await canvas.getAttribute('data-nlc-'+door+'-door'),'closed');
 }
 assert.deepEqual(errors,[]);console.log(spec.name+': NLC cafe and studio physical door animations, distinct external URLs and HQ1 return poses passed');
 }finally{await ctx.close();}
}}finally{await browser.close();}
