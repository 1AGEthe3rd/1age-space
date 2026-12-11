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
  const page=await context.newPage(),errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  try{
   await page.goto(base+'/hq1/?return=hq1-javan-imports&cinema=1&traffic=off',{waitUntil:'domcontentloaded'});
   await page.locator('#district canvas').waitFor({state:'visible',timeout:30000});
   const link=page.locator('#venue-entry');
   await link.waitFor({state:'visible',timeout:30000});
   await page.waitForFunction(()=>document.querySelector('[data-hq1-venue-transition]')?.hidden);
   assert.match(await link.getAttribute('href'),/inside=hq1-javan-imports/);
   await page.waitForFunction(()=>document.querySelector('#district canvas')?.dataset.javanDoor==='closed');
   await page.screenshot({path:join(out,spec.name+'-javan-closed.png')});
   await page.evaluate(()=>{const c=document.querySelector('#district canvas');sessionStorage.removeItem('javan-open');new MutationObserver(()=>{if(c.dataset.javanDoor==='open')sessionStorage.setItem('javan-open','1');}).observe(c,{attributes:true,attributeFilter:['data-javan-door']});});
   if(spec.touch)await link.tap();else await page.keyboard.press('e');
   await page.waitForURL(u=>u.searchParams.get('inside')==='hq1-javan-imports',{timeout:30000});
   await page.locator('#district canvas').waitFor({state:'visible',timeout:30000});
   await page.waitForFunction(()=>document.querySelector('[data-hq1-venue-transition]')?.hidden);
   assert.equal(new URL(page.url()).searchParams.get('cinema'),'1');
   assert.equal(await page.evaluate(()=>sessionStorage.getItem('javan-open')),'1','both sliding leaves opened before navigation');
   const catalog=page.locator('#javan-catalog');await catalog.waitFor({state:'visible'});await catalog.click();await page.getByRole('dialog',{name:'Javan vehicle references'}).waitFor({state:'visible'});await page.screenshot({path:join(out,spec.name+'-javan-catalog.png')});await page.getByRole('button',{name:'Close',exact:true}).click();
   await page.screenshot({path:join(out,spec.name+'-javan.png')});
   await page.locator('header a').first().click();
   await page.waitForURL(u=>u.searchParams.get('return')==='hq1-javan-imports'&&!u.searchParams.has('inside'),{timeout:30000});
   await page.locator('#venue-entry').waitFor({state:'visible',timeout:30000});
   await page.waitForFunction(()=>document.querySelector('[data-hq1-venue-transition]')?.hidden);
   assert.match(await page.locator('#venue-entry').getAttribute('href'),/inside=hq1-javan-imports/);
   await page.screenshot({path:join(out,spec.name+'-returned.png')});
   assert.deepEqual(errors,[],spec.name+' browser exceptions');console.log(spec.name+': actual HQ1 entrance, interior and exterior return passed');
  }finally{await context.close();}
 }
}finally{await browser.close();}
