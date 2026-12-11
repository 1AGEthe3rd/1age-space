import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const {chromium}=createRequire(join(process.env.PLAYWRIGHT_ROOT,'package.json'))('playwright'),out=process.env.HQ1_SCREENSHOTS,base='http://127.0.0.1:8765';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const spec of [{name:'desktop',width:1280,height:720,touch:false},{name:'portrait',width:390,height:844,touch:true},{name:'landscape',width:844,height:390,touch:true}]){
 const ctx=await browser.newContext({viewport:{width:spec.width,height:spec.height},deviceScaleFactor:1,hasTouch:spec.touch});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 const canvas=page.locator('#district canvas'),act=async l=>spec.touch?l.tap():l.click();
 const wait=()=>page.waitForFunction(()=>document.querySelector('[data-transit-cinema]')?.hidden&&document.querySelector('#district canvas')?.dataset.station,undefined,{timeout:45000});
 const shot=name=>page.screenshot({path:join(out,spec.name+'-'+name+'.png')});
 try{
 for(const [line,id,name] of [['yellow','n-prescott-st','N Prescott St'],['yellow','n-killingsworth-st','N Killingsworth St'],['yellow','n-lombard-tc','N Lombard TC'],['red','portland-international-airport','Portland International Airport'],['yellow','kenton-n-denver-ave','Kenton/N Denver Ave']]){
  await page.goto(base+'/hq1/?rail='+line+'&station='+id+'&cinema=1',{waitUntil:'domcontentloaded'});await wait();
  assert.equal(await canvas.getAttribute('data-station'),name);assert.ok(await canvas.getAttribute('data-station-context'));
  await page.getByRole('link',{name:'Official transit information',exact:true}).waitFor({state:'visible'});
  await shot(id);
 }
 await page.getByRole('link',{name:'Kenton Library · 8226 N Denver',exact:true}).waitFor({state:'visible'});
 assert.equal(await page.getByRole('link',{name:'Kenton Library · 8226 N Denver',exact:true}).getAttribute('href'),'https://multcolib.org/hours-and-locations/kenton-library');
 await act(page.getByRole('button',{name:'Board train',exact:true}));await page.getByRole('button',{name:'Leave train',exact:true}).waitFor({state:'visible'});await wait();
 await act(page.getByRole('button',{name:'Leave train',exact:true}));await page.getByRole('button',{name:'Board train',exact:true}).waitFor({state:'visible'});await wait();
 // Exit faces downtown Kenton. Walk the existing public scene rather than teleport.
 let release;
 if(spec.touch){const session=await ctx.newCDPSession(page),b=await page.getByRole('button',{name:'Left movement joystick'}).boundingBox();assert.ok(b);await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height*.09}]});release=async()=>{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();};}
 else{await page.keyboard.down('w');release=()=>page.keyboard.up('w');}
 try{await page.waitForFunction(()=>+document.querySelector('#district canvas').dataset.walkX<-15,undefined,{timeout:45000});}finally{await release();}
 assert.equal(await canvas.getAttribute('data-station'),'Kenton/N Denver Ave');assert.equal(await canvas.getAttribute('data-rail-aboard'),'false');await shot('kenton-neighborhood-walk');
 assert.deepEqual(errors,[]);console.log(spec.name+': five actual station scenes, boarding and exit, Kenton walking and official source links passed');
 }finally{await ctx.close();}
 }
}finally{await browser.close();}
