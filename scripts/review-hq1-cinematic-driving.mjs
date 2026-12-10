// Branch-only actual WebGL browser review, never a drawing or a mocked scene.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const root=process.env.PLAYWRIGHT_ROOT,out=process.env.HQ1_SCREENSHOTS,base=process.env.HQ1_REVIEW_URL??'http://127.0.0.1:8765';
if(!root||!out)throw Error('PLAYWRIGHT_ROOT and HQ1_SCREENSHOTS required');
const {chromium}=createRequire(join(root,'package.json'))('playwright');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const spec of [{name:'landscape',width:1280,height:720,touch:false,motion:'no-preference'},{name:'portrait',width:390,height:844,touch:true,motion:'no-preference'},{name:'reduced-motion',width:844,height:390,touch:true,motion:'reduce'}]){
  const context=await browser.newContext({viewport:{width:spec.width,height:spec.height},deviceScaleFactor:1,hasTouch:spec.touch,reducedMotion:spec.motion});
  const page=await context.newPage(),errors=[];page.on('pageerror',err=>errors.push(err.message));
  // No real traffic/weather request or credential required for visual test.
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
  try{
   await page.goto(base+'/hq1/?stop=javan&cinema=1',{waitUntil:'domcontentloaded'});
   await page.locator('#district canvas').waitFor({state:'visible',timeout:30000});
   const action=page.locator('.hq1-drive-pad > button').first();
   await action.waitFor({state:'visible',timeout:20000});
   const act=async locator=>{if(spec.touch)await locator.tap();else await locator.click();};
   await act(action);
   await page.waitForFunction(()=>document.body.classList.contains('hq1-driving')&&document.querySelector('[data-hq1-vehicle-transition]')?.hidden,{},{timeout:15000});
   const camera=page.getByRole('button',{name:/Change camera; current/});
   for(const view of ['chase','bonnet','cockpit','cinematic']){
    await page.getByRole('button',{name:'Change camera; current '+view,exact:true}).waitFor({state:'visible',timeout:15000});
    if(view==='cockpit'||view==='cinematic'){
     await page.waitForTimeout(view==='cinematic'?1800:400);
     await page.screenshot({path:join(out,spec.name+'-'+view+'.png')});
    }
    if(view!=='cinematic')await act(camera);
   }
   const exit=page.getByRole('button',{name:'Exit vehicle',exact:true});
   await act(exit);
   await page.waitForFunction(()=>!document.body.classList.contains('hq1-driving')&&document.querySelector('[data-hq1-vehicle-transition]')?.hidden,{},{timeout:15000});
   assert.deepEqual(errors,[],spec.name+' browser exceptions');
   console.log(spec.name+': actual HQ1 render, entry, four cameras and exit passed');
  }finally{await context.close();}
 }
}finally{await browser.close();}
