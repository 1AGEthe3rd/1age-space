import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const root=process.env.PLAYWRIGHT_ROOT,out=process.env.HQ1_SCREENSHOTS,base=process.env.HQ1_REVIEW_URL??'http://127.0.0.1:8765';
if(!root||!out)throw Error('Browser test environment required');
const {chromium}=createRequire(join(root,'package.json'))('playwright');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const spec of [{name:'landscape',width:1280,height:720,touch:false,motion:'no-preference'},{name:'portrait',width:390,height:844,touch:true,motion:'no-preference'},{name:'reduced-motion',width:844,height:390,touch:false,motion:'reduce'}]){
  const context=await browser.newContext({viewport:{width:spec.width,height:spec.height},deviceScaleFactor:1,hasTouch:spec.touch,reducedMotion:spec.motion});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  const wait=fn=>page.waitForFunction(fn,undefined,{timeout:45000});
  try{
   await page.goto(base+'/hq1/portland/stair-walk.html',{waitUntil:'domcontentloaded'});
   await wait(()=>document.querySelector('#status')?.dataset.floor==='0.000');
   const move=async()=>{
    if(!spec.touch){await page.keyboard.down('w');return ()=>page.keyboard.up('w');}
    const session=await context.newCDPSession(page),box=await page.getByRole('button',{name:'Left movement joystick'}).boundingBox();
    if(!box)throw Error('Joystick not visible');
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height*.09}]});
    return async()=>{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();};
   };
   let release=await move();
   await wait(()=>{const d=document.querySelector('#status').dataset;return +d.floor>=.64&&+d.floor<=2.88;});
   if(spec.motion==='reduce')assert.equal(await page.locator('#status').getAttribute('data-pitch'),'0.0000');
   else await wait(()=>+document.querySelector('#status').dataset.pitch>.07);
   await page.screenshot({path:join(out,spec.name+'-ascending.png')});
   await wait(()=>+document.querySelector('#status').dataset.z<=-6.2);
   await release();await wait(()=>Math.abs(+document.querySelector('#status').dataset.pitch)<.01);
   assert.equal(await page.locator('#status').getAttribute('data-floor'),'3.200');
   await page.screenshot({path:join(out,spec.name+'-upper-landing.png')});
   // Turn through the real pointer-look handler, in increments fitting the viewport.
   const turn=Math.round(Math.PI/.004),chunk=Math.floor(spec.width*.65);
   for(let remaining=turn;remaining>0;){const dx=Math.min(chunk,remaining),x=spec.width*.12,y=spec.height*.48;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y,{steps:10});await page.mouse.up();remaining-=dx;}
   await page.waitForTimeout(1500);
   release=await move();
   await wait(()=>{const d=document.querySelector('#status').dataset;return +d.floor<=2.56&&+d.floor>=.32;});
   if(spec.motion!=='reduce')await wait(()=>+document.querySelector('#status').dataset.pitch<-.07);
   else assert.equal(await page.locator('#status').getAttribute('data-pitch'),'0.0000');
   await page.screenshot({path:join(out,spec.name+'-descending.png')});
   await wait(()=>+document.querySelector('#status').dataset.z>=3);
   await release();assert.equal(await page.locator('#status').getAttribute('data-floor'),'0.000');
   assert.deepEqual(errors,[],spec.name+' browser exceptions');
   console.log(spec.name+': real staircase render, ascent, upper landing, descent passed');
  }finally{await context.close();}
 }
}finally{await browser.close();}
