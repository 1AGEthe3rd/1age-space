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
  const waitCover=()=>page.waitForFunction(()=>document.querySelector('[data-transit-cinema]')?.hidden,undefined,{timeout:30000});
  const act=async el=>{if(spec.touch)await el.tap();else await el.click();};
  try{
   await page.goto(base+'/hq1/?rail=red&station=portland-international-airport&cinema=1',{waitUntil:'domcontentloaded'});
   await page.locator('#district canvas').waitFor({state:'visible',timeout:30000});await waitCover();
   await act(page.getByRole('button',{name:'Board train',exact:true}));
   const leave=page.getByRole('button',{name:'Leave train',exact:true});await leave.waitFor({state:'visible',timeout:30000});await waitCover();
   await page.screenshot({path:join(out,spec.name+'-max-cabin.png')});
   await act(leave);await page.getByRole('button',{name:'Board train',exact:true}).waitFor({state:'visible'});await waitCover();
   await act(page.getByRole('link',{name:'Enter PDX',exact:true}));await page.waitForURL(u=>u.searchParams.get('airport')==='pdx',{timeout:30000});await waitCover();
   assert.equal(new URL(page.url()).searchParams.get('cinema'),'1');
   const board=page.getByRole('button',{name:'Board free demo',exact:true});await board.waitFor({state:'visible'});
   await page.screenshot({path:join(out,spec.name+'-pdx-terminal.png')});
   await act(page.getByRole('button',{name:'Shops & dining',exact:true}));
   const directory=page.locator('#pdx-concessions');await directory.waitFor({state:'visible'});
   assert.equal(await directory.locator('li').count(),6);assert.equal(await directory.getByRole('link',{name:'Official airport map',exact:true}).getAttribute('href'),'https://www.flypdx.com/Map');
   await page.screenshot({path:join(out,spec.name+'-pdx-concessions.png')});
   await act(directory.getByRole('button',{name:'Close directory',exact:true}));
   await directory.waitFor({state:'hidden'});
   // Clear focus from the modal close control before the existing keyboard traversal.
   await page.waitForFunction(()=>document.querySelector('#district canvas')?.dataset.directoryClosed==='true');
   await page.locator('#district canvas').focus();

   // Existing gate is 39.5m forward of spawn; traverse using the real keyboard handler.
   // Keyboard is also available in the emulated touch layout; touch boarding itself uses tap.
   let release;
   if(spec.touch){const session=await context.newCDPSession(page),b=await page.getByRole('button',{name:'Left movement joystick'}).boundingBox();assert.ok(b);await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height*.09}]});release=async()=>{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();};}
   else{await page.keyboard.down('w');release=()=>page.keyboard.up('w');}
   try{await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent==='Board free demo'&&!b.disabled),undefined,{timeout:60000});}catch(e){console.log('Gate walk pose',await page.locator('#district canvas').evaluate(c=>({x:c.dataset.walkX,z:c.dataset.walkZ,status:c.dataset.tripStatus})));throw e;}finally{await release();}
   await act(board);await page.getByRole('button',{name:'Depart',exact:true}).waitFor({state:'visible',timeout:30000});await waitCover();
   await page.screenshot({path:join(out,spec.name+'-aircraft-cabin.png')});
   assert.deepEqual(errors,[],spec.name+' browser exceptions');
   console.log(spec.name+': MAX boarding, exit, airport transfer and aircraft boarding passed');
  }finally{await context.close();}
 }
}finally{await browser.close();}
