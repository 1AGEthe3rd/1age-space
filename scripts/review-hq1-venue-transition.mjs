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
   await page.goto(base+'/hq1/?return=hq1-alberta-workroom&cinema=1&traffic=off',{waitUntil:'domcontentloaded'});
   await page.locator('#district canvas').waitFor({state:'visible',timeout:30000});
   const link=page.locator('#venue-entry');
   await link.waitFor({state:'visible',timeout:30000});
   await page.waitForFunction(()=>document.querySelector('[data-hq1-venue-transition]')?.hidden);
   assert.match(await link.getAttribute('href'),/inside=hq1-alberta-workroom/);
   if(spec.touch)await link.tap();else await page.keyboard.press('e');
   await page.waitForURL(u=>u.searchParams.get('inside')==='hq1-alberta-workroom',{timeout:30000});
   await page.locator('#district canvas').waitFor({state:'visible',timeout:30000});
   await page.waitForFunction(()=>document.querySelector('[data-hq1-venue-transition]')?.hidden);
   assert.equal(new URL(page.url()).searchParams.get('cinema'),'1');
   await page.screenshot({path:join(out,spec.name+'-workroom.png')});
   await page.locator('header a').first().click();
   await page.waitForURL(u=>u.searchParams.get('return')==='hq1-alberta-workroom'&&!u.searchParams.has('inside'),{timeout:30000});
   await page.locator('#venue-entry').waitFor({state:'visible',timeout:30000});
   await page.waitForFunction(()=>document.querySelector('[data-hq1-venue-transition]')?.hidden);
   assert.match(await page.locator('#venue-entry').getAttribute('href'),/inside=hq1-alberta-workroom/);
   await page.screenshot({path:join(out,spec.name+'-returned.png')});
   assert.deepEqual(errors,[],spec.name+' browser exceptions');console.log(spec.name+': actual HQ1 entrance, interior and exterior return passed');
  }finally{await context.close();}
 }
}finally{await browser.close();}
