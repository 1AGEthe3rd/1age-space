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
    await open('/hq2/?destination=capital-one-arena&weatherPreview=clear');
    const arenaDetails=page.getByRole('button',{name:'Capital One Arena',exact:true});
    await arenaDetails.waitFor({state:'visible',timeout:30000});
    await arenaDetails.click();
    await page.getByRole('link',{name:'Enter virtual arena'}).click();
    await page.locator('#arena canvas').waitFor({state:'visible',timeout:60000});
    await page.waitForTimeout(1200);
    await shot('capital-one-arena');
    await open('/hq2/');
    await page.getByRole('button',{name:'Places',exact:true}).click();
    await page.getByLabel('Find a place').fill('1AGE Department of Treasury');
    await page.getByRole('button',{name:/1AGE Department of Treasury/}).click();
    await page.getByRole('button',{name:'Enter virtual Treasury'}).click();
    await page.locator('#exit-suite').waitFor({state:'visible',timeout:30000});
    await shot('treasury-hall');
    await open('/hq2/');
    await page.getByRole('button',{name:'Places',exact:true}).click();
    await page.getByLabel('Find a place').fill('Waterfront District');
    await page.locator('#place-list button').filter({hasText:'Waterfront District'}).first().click();
    await page.getByRole('button',{name:'Enter waterfront preview'}).click();
    await page.waitForFunction(()=>document.querySelector('h1')?.textContent.includes('National Harbor'),null,{timeout:30000});
    await shot('national-harbor');
    await open('/hq2/');
    await page.getByRole('button',{name:'Places',exact:true}).click();
    await page.getByLabel('Find a place').fill('Old Town Alexandria');
    await page.locator('#place-list button').filter({hasText:'Old Town Alexandria'}).first().click();
    await page.getByRole('button',{name:'Enter Old Town waterfront preview'}).click();
    await page.waitForFunction(()=>document.querySelector('h1')?.textContent.includes('Old Town'),null,{timeout:30000});
    await shot('alexandria-waterfront');
    await open('/hq2/?weatherPreview=clear');
    await page.getByRole('button',{name:'Places',exact:true}).click();
    await page.getByLabel('Find a place').fill('1AGE Traffic & Cinematic Lab');
    await page.locator('#place-list button').first().click();
    await page.getByRole('button',{name:'Observe coordinated traffic simulation'}).click();
    await page.getByRole('heading',{name:'1AGE Intersection Lab'}).waitFor();
    await shot('intersection-lab');
    await page.getByRole('button',{name:'Return to street'}).click();
    await page.getByRole('button',{name:'Places',exact:true}).click();
    await page.getByLabel('Find a place').fill('1AGE Traffic & Cinematic Lab');
    await page.locator('#place-list button').first().click();
    await page.getByRole('button',{name:'Walk cinematic staircase'}).click();
    await page.getByRole('heading',{name:'1AGE Staircase Lab'}).waitFor();
    await page.waitForTimeout(700);await shot('staircase-lab');
    await page.locator('#district canvas').focus();
    await page.keyboard.down('w');
    try{await page.waitForFunction(()=>{const d=document.querySelector('#district canvas')?.dataset;return Number(d?.stairFloor)>=.48&&Number(d?.cinemaPitch)>.02;},{},{timeout:20000});}finally{await page.keyboard.up('w');}
    await shot('staircase-ascending');
    await page.getByRole('button',{name:'Return to street'}).click();
    await page.getByRole('button',{name:'Places',exact:true}).waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelector('#cinema-veil')?.style.opacity==='0');
    await shot('staircase-return');
  });
}finally{await browser.close();}
