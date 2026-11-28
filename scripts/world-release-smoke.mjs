import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';
const require=createRequire(import.meta.url);
const {chromium}=require(path.join(process.env.PLAYWRIGHT_ROOT,'node_modules','playwright'));
const root=process.env.WORLD_SMOKE_URL||'http://127.0.0.1:8765';
await mkdir('world-release-screenshots',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function run(name,viewport,check){
  const context=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:viewport.width<600,hasTouch:viewport.width<600});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',route=>{const url=new URL(route.request().url());return url.origin===root||url.protocol==='data:'?route.continue():route.abort();});
  async function open(relative){
    const response=await page.goto(root+relative,{waitUntil:'domcontentloaded',timeout:60000});
    assert.ok(response?.ok(),relative);
    await page.locator('#district canvas').first().waitFor({state:'visible',timeout:60000});
    await page.waitForTimeout(1200);
  }
  async function shot(suffix){await page.screenshot({path:'world-release-screenshots/'+name+'-'+suffix+'.png'});}
  try{await check(page,open,shot);assert.deepEqual(errors,[],name+' uncaught page errors');console.log('PASS '+name);}
  finally{await context.close();}
}
try{
  await run('portland',{width:1280,height:800},async(page,open,shot)=>{
    await open('/hq1/?stop=javan-lot&weatherPreview=rain');
    await page.waitForFunction(()=>document.querySelector('#weather')?.textContent.includes('Weather test'),{},{timeout:30000});
    await shot('rain');
    await open('/hq1/?rail=yellow&station=interstate-rose-quarter&weatherPreview=clear');
    await page.getByRole('link',{name:'Transfer to Red Line'}).click();
    await page.getByRole('heading',{name:'MAX Red Line'}).waitFor();
    await page.getByRole('button',{name:'Board train',exact:true}).click();
    await page.getByRole('button',{name:'Leave train',exact:true}).waitFor();
    await shot('max-red');
    await open('/hq1/?rail=red&station=portland-international-airport&weatherPreview=clear');
    await page.getByRole('link',{name:'Enter PDX',exact:true}).click();
    await page.getByRole('heading',{name:'PDX · Virtual airport'}).waitFor();
    await shot('pdx');
    await page.getByRole('button',{name:'Travel services',exact:true}).click();
    await page.getByLabel('Destination airport code').fill('DCA');
    await page.getByRole('button',{name:'Prepare real flight search'}).click();
    const link=page.getByRole('link',{name:'Continue to external flight search'});
    assert.equal(await link.getAttribute('href'),'https://www.skyscanner.net/flights');
    await shot('travel-counter');
  });
  await run('washington',{width:390,height:844},async(page,open,shot)=>{
    await open('/hq2/?weatherPreview=rain&drivePreview=1');
    await page.waitForFunction(()=>document.querySelector('#scene-status')?.hidden===true,{},{timeout:60000});
    await shot('rain-street');
    await open('/hq2/?destination=lenfant-green&weatherPreview=clear');
    await page.getByRole('button',{name:'Transfer to Yellow Line'}).click();
    await page.waitForFunction(()=>document.querySelector('#current-street')?.textContent.includes('Yellow Line'));
    await shot('metro-transfer');
    await open('/hq2/?destination=dca-metro&weatherPreview=clear');
    await page.getByRole('button',{name:'Enter virtual airport'}).click();
    await page.getByRole('heading',{name:'DCA · Virtual airport'}).waitFor();
    await shot('dca');
    await page.getByRole('button',{name:'Travel services',exact:true}).click();
    await page.getByLabel('Destination airport code').fill('PDX');
    await page.getByRole('button',{name:'Prepare real flight search'}).click();
    await page.getByRole('link',{name:'Continue to external flight search'}).waitFor();
    await shot('travel-counter');
    await page.getByRole('button',{name:'Close',exact:true}).click();
    await page.getByRole('link',{name:'Yellow Line · Metro'}).click();
    await page.waitForFunction(()=>document.querySelector('h1')?.textContent.includes('Ronald Reagan Washington National Airport'));
    await shot('metro-return');
  });
  for(const [name,viewport] of [['driving-portrait',{width:390,height:844}],['driving-landscape',{width:693,height:320}]]){
    await run(name,viewport,async(page,open,shot)=>{
      await open('/hq1/?stop=javan-lot&weatherPreview=clear');
      const enter=page.getByRole('button',{name:/Enter .*virtual demo/});
      await page.keyboard.down('KeyW');
      try{await enter.waitFor({state:'visible',timeout:20000});}finally{await page.keyboard.up('KeyW');}
      // Activate while still within range; the body itself has no layout height.
      await page.keyboard.press('KeyE');
      await page.waitForFunction(()=>document.body.classList.contains('hq1-driving'));
      const gas=page.getByRole('button',{name:'Accelerator pedal'}),brake=page.getByRole('button',{name:'Brake / reverse'});
      await gas.waitFor();await brake.waitFor();
      assert.equal(await page.locator('#oneage-controller').isVisible(),false);
      const left=await page.getByRole('button',{name:'Steer left'}).boundingBox(),right=await gas.boundingBox(),bar=await page.locator('.world-drive-bar').boundingBox();
      assert.ok(left.width>=48&&right.width>=48&&bar.width>=viewport.width-2);
      assert.ok(left.x<20&&right.x+right.width>=viewport.width-20);
      await shot('full-deck');
      // Exercise actual city runtime, not just the laboratory and HUD.
      await page.keyboard.down('KeyW');
      try{
        await page.waitForFunction(()=>Number(document.querySelector('.world-drive-speed strong').textContent)>=3,{},{timeout:20000});
        await page.keyboard.down('KeyS');
        try{await page.waitForFunction(()=>document.querySelector('.world-drive-speed strong').textContent==='0',{},{timeout:10000});await page.waitForTimeout(350);}
        finally{await page.keyboard.up('KeyS');}
      }finally{await page.keyboard.up('KeyW');}
      await shot('city-driving-replacement');
      await page.getByRole('button',{name:/Change camera/}).click();
      await page.getByRole('button',{name:/Change camera; current bonnet/}).waitFor();
      await page.getByRole('button',{name:/Change camera/}).click();
      await page.getByRole('button',{name:/Change camera; current cockpit/}).waitFor();
      await shot('cockpit');
      await page.getByRole('button',{name:'Exit vehicle'}).click();
      await page.waitForFunction(()=>!document.body.classList.contains('hq1-driving'));
      await page.getByRole('button',{name:'Left movement joystick'}).waitFor();
    });
  }
  await run('reference-drive',{width:693,height:320},async(page,open,shot)=>{
    await open('/labs/reference-driving/');
    await page.locator('#status').waitFor({state:'hidden'});
    await page.getByRole('button',{name:'Enter Reference vehicle virtual demo'}).waitFor();
    await page.keyboard.press('KeyE');
    await page.waitForFunction(()=>document.body.classList.contains('hq1-driving'));
    await page.keyboard.down('KeyW');
    try{await page.waitForFunction(()=>Number(document.querySelector('.world-drive-speed strong').textContent)>=4,{},{timeout:20000});}
    finally{await page.keyboard.up('KeyW');}
    await page.getByRole('button',{name:'Performance diagnostics'}).click();
    await page.waitForFunction(()=>document.querySelector('#telemetry').textContent.includes('FPS'));
    console.log('Reference course software-rendered sample: '+await page.locator('#telemetry').textContent());
    await shot('chase-and-metrics');
    await page.getByRole('button',{name:'Toggle wet grip'}).click();
    await page.getByRole('button',{name:/Change camera/}).click();
    await page.getByRole('button',{name:/Change camera; current bonnet/}).waitFor();
    await page.getByRole('button',{name:/Change camera/}).click();
    await page.getByRole('button',{name:/Change camera; current cockpit/}).waitFor();
    await shot('wet-cockpit');
    await page.getByRole('button',{name:'Recover vehicle'}).click();
    await page.waitForFunction(()=>!document.body.classList.contains('hq1-driving'));
    await page.getByRole('button',{name:'Left movement joystick'}).waitFor();
  });
  await run('sedan-001-art',{width:1280,height:800},async(page,open,shot)=>{
    await open('/labs/vehicle-art/');
    await page.locator('#status').waitFor({state:'hidden'});
    await shot('day-front');
    await page.getByRole('button',{name:'Night',exact:true}).click();
    await shot('night-front');
    await page.getByRole('button',{name:'Wet',exact:true}).click();
    await shot('wet-front');
    await page.getByRole('button',{name:'Rear',exact:true}).click();
    await shot('wet-rear');
    await page.getByRole('button',{name:'Inside',exact:true}).click();
    await shot('wet-cockpit');
    await page.getByRole('button',{name:'Day',exact:true}).click();
    await shot('day-cockpit');
  });
}finally{await browser.close();}
