import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {join} from 'node:path';import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(join(process.env.PLAYWRIGHT_ROOT,'package.json'))('playwright');
const out=process.env.HQ1_SCREENSHOTS,base='http://127.0.0.1:8765';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const spec of [{name:'desktop',width:1280,height:800,touch:false},{name:'portrait',width:390,height:844,touch:true},{name:'landscape',width:844,height:390,touch:true}]){
 const ctx=await browser.newContext({viewport:{width:spec.width,height:spec.height},hasTouch:spec.touch,deviceScaleFactor:1});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await page.goto(base+'/hq1/?return=hq1-nnb-gym',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'Places',exact:true}).click();
 await page.getByRole('link',{name:'Explore source-coordinate corridor',exact:true}).click();
 const canvas=page.locator('#district canvas');await canvas.waitFor({state:'visible',timeout:60000});
 const select=page.getByLabel('Explore named place');await select.locator('option[value="javan-imports"]').waitFor({state:'attached',timeout:60000});
 assert.equal(await select.inputValue(),'javan-imports');
 await page.waitForFunction(()=>document.querySelector('#district canvas')?.dataset.surface==='source sidewalk');
 await page.screenshot({path:join(out,spec.name+'-javan.png')});
 const pose=await canvas.evaluate(c=>[+c.dataset.x,+c.dataset.z]);await canvas.focus();await page.keyboard.down('w');
 try{await page.waitForFunction(([x,z])=>{const d=document.querySelector('#district canvas').dataset;return Math.hypot(+d.x-x,+d.z-z)>.4;},pose,{timeout:20000});}finally{await page.keyboard.up('w');}
 await page.locator('#corridor-map').click();await page.locator('#corridor-map-panel canvas').waitFor({state:'visible'});await page.screenshot({path:join(out,spec.name+'-map.png')});await page.locator('#corridor-map').click();
 for(const place of ['atelier-yaffe','natural-grocers','park-the-carts']){
  if(await select.locator('option[value="'+place+'"]').count()){await select.selectOption(place);await page.waitForFunction(()=>document.querySelector('#district canvas')?.dataset.surface==='source sidewalk');await page.screenshot({path:join(out,spec.name+'-'+place+'.png')});}
 }
 await page.getByRole('link',{name:'Return to NNB neighborhood'}).click();await page.locator('#venue-entry').waitFor({state:'visible',timeout:45000});
 assert.match(await page.locator('#venue-entry').getAttribute('href'),/venue=hq1-nnb-gym/);assert.deepEqual(errors,[]);
 console.log(spec.name+': actual corridor walk, map, known-place arrivals and existing NNB return passed');
 }finally{await ctx.close();}
}}finally{await browser.close();}
