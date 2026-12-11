import {chromium} from 'playwright';import assert from 'node:assert/strict';import {mkdir} from 'node:fs/promises';
const out='artifacts/regional-casino';await mkdir(out,{recursive:true});const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{for(const [name,width,height] of [['desktop',1280,800],['portrait',390,844],['landscape',844,390]]){
 const page=await browser.newPage({viewport:{width,height}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/hq1/regional-casino/');const canvas=page.locator('body > canvas');await canvas.waitFor();await page.waitForFunction(()=>document.querySelector('body > canvas')?.dataset.scene==='arrival');
 await page.screenshot({path:out+'/'+name+'-arrival.png'});
 await page.keyboard.down('w');try{await page.waitForFunction(()=>document.querySelector('body > canvas')?.dataset.doorOpen==='true',null,{timeout:25000});}finally{await page.keyboard.up('w');}
 await page.locator('#interact').click();await page.waitForFunction(()=>document.querySelector('body > canvas')?.dataset.scene==='interior');await page.screenshot({path:out+'/'+name+'-interior.png'});
 await page.keyboard.down('s');try{await page.waitForFunction(()=>Number(document.querySelector('body > canvas')?.dataset.position?.split(',')[1])>26.5);}finally{await page.keyboard.up('s');}
 await page.locator('#interact').click();await page.waitForFunction(()=>document.querySelector('body > canvas')?.dataset.scene==='arrival');
 await page.locator('#venue').selectOption('spirit-mountain');await page.locator('#enter').click();await page.waitForFunction(()=>document.querySelector('body > canvas')?.dataset.venue==='spirit-mountain');await page.screenshot({path:out+'/'+name+'-spirit-mountain-arrival.png'});
 await page.locator('#venue').selectOption('chinook-winds');await page.locator('#enter').click();await page.waitForFunction(()=>document.querySelector('body > canvas')?.dataset.venue==='chinook-winds');await page.screenshot({path:out+'/'+name+'-chinook-winds-arrival.png'});
 await page.keyboard.down('w');try{await page.waitForFunction(()=>document.querySelector('body > canvas')?.dataset.doorOpen==='true',null,{timeout:25000});}finally{await page.keyboard.up('w');}
 await page.locator('#interact').click();await page.waitForFunction(()=>document.querySelector('body > canvas')?.dataset.scene==='interior');await page.screenshot({path:out+'/'+name+'-chinook-winds-interior.png'});
 assert.deepEqual(errors,[]);await page.close();
}}finally{await browser.close();}
