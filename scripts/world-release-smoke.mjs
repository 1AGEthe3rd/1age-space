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
    await open('/hq1/');
    await page.getByRole('heading',{name:'Portland HQ1',exact:true}).waitFor();
    assert.equal(await page.getByLabel('Ambient traffic mode').count(),0);
    await shot('default-hq1');
    await open('/hq1/?return=hq1-nnb-gym');
    const entry=page.locator('#venue-entry');
    await entry.waitFor({state:'visible',timeout:30000});
    const destination=new URL(await entry.getAttribute('href'));
    assert.equal(destination.origin,'https://nonamebesuto.com');
    assert.equal(destination.searchParams.get('from'),'hq1');
    assert.equal(destination.searchParams.get('venue'),'hq1-nnb-gym');
    await shot('nnb-return-exterior');
    await page.getByRole('button',{name:'Places',exact:true}).click();
    await page.getByLabel('Search Portland places').fill('');
    await page.getByRole('heading',{name:/Residential · 1AGE Homes/}).waitFor({timeout:30000});
    await shot('places');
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
  await run('homes',{width:390,height:844},async(page,open,shot)=>{
    await open('/homes/');
    await page.getByRole('button',{name:'Discover homes',exact:true}).click();
    await page.getByLabel('City',{exact:true}).selectOption('us-or-portland');
    await page.locator('#results article').first().waitFor({state:'visible',timeout:30000});
    assert.match(await page.locator('#results').innerText(),/Availability unknown/);
    await shot('discovery-pilot');
  });
  await run('washington',{width:390,height:844},async(page,open,shot)=>{
    await open('/hq2/?weatherPreview=rain&drivePreview=1');
    await page.waitForFunction(()=>document.querySelector('#scene-status')?.hidden===true,{},{timeout:60000});
    await shot('rain-street');
    await page.getByRole('button',{name:'Show map',exact:true}).click();
    await page.locator('.world-map-canvas').waitFor({state:'visible'});
    await page.waitForFunction(()=>Number(document.querySelector('.world-map-canvas')?.dataset.layerCount)>1&&Number.isFinite(Number(document.querySelector('.world-map-canvas')?.dataset.playerX)));
    const scale=Number(await page.locator('.world-map-canvas').getAttribute('data-scale'));
    await page.getByRole('button',{name:'Zoom map in',exact:true}).click();
    assert.ok(Number(await page.locator('.world-map-canvas').getAttribute('data-scale'))>scale);
    await page.getByRole('button',{name:'Zoom map out',exact:true}).click();
    await page.getByRole('button',{name:'Center map on player',exact:true}).click();
    await shot('interactive-map');
    await page.getByRole('button',{name:'Hide map',exact:true}).click();
    await page.locator('.world-map-panel').waitFor({state:'hidden'});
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
    await page.getByRole('button',{name:'Places',exact:true}).click();
    await page.getByLabel('Find a place').fill('1AGE Traffic & Cinematic Lab');
    await page.locator('#place-list button').first().click();
    await page.getByRole('button',{name:'Test animated doorway'}).click();
    await page.getByRole('heading',{name:'1AGE Doorway Lab'}).waitFor();
    await page.waitForFunction(()=>document.querySelector('#cinema-veil')?.style.opacity==='0');
    const doorCanvas=page.locator('#district canvas');
    await doorCanvas.focus();await page.keyboard.down('w');
    try{await page.waitForFunction(()=>Number(document.querySelector('#district canvas')?.dataset.doorPlayerZ)<.7,{},{timeout:15000});}finally{await page.keyboard.up('w');}
    assert.equal(await doorCanvas.getAttribute('data-door-state'),'closed');
    assert.ok(Number(await doorCanvas.getAttribute('data-door-player-z'))>=0);
    await shot('doorway-closed');
    await page.getByRole('button',{name:'Open door',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#district canvas')?.dataset.doorState==='open');
    await shot('doorway-open');
    await doorCanvas.focus();await page.keyboard.down('w');
    try{await page.waitForFunction(()=>Number(document.querySelector('#district canvas')?.dataset.doorPlayerZ)<-1.8,{},{timeout:15000});}finally{await page.keyboard.up('w');}
    await shot('doorway-inside');
    await page.getByRole('button',{name:'Close door',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#district canvas')?.dataset.doorState==='closed');
    await page.getByRole('button',{name:'Return to street'}).click();
    await page.getByRole('button',{name:'Places',exact:true}).waitFor({state:'visible'});
    await page.waitForFunction(()=>document.querySelector('#cinema-veil')?.style.opacity==='0');
    await open('/hq2/?weatherPreview=clear');
    await page.getByRole('button',{name:'Places',exact:true}).click();
    await page.getByLabel('Find a place').fill('2nd Chance');
    await page.locator('#place-list button').first().click();
    await page.getByRole('button',{name:'Enter virtual corner store'}).click();
    await page.getByRole('heading',{name:/2nd Chance · corner store study/}).waitFor();
    await page.waitForFunction(()=>document.querySelector('#cinema-veil')?.style.opacity==='0');
    await page.locator('#district canvas').focus();await page.keyboard.down('w');
    try{await page.getByRole('button',{name:/Browse (Crackers|Cereal|Pasta|Tea)/}).waitFor({timeout:15000});}finally{await page.keyboard.up('w');}
    await page.getByRole('button',{name:/Browse (Crackers|Cereal|Pasta|Tea)/}).click();
    await page.getByRole('button',{name:'Add to demo basket'}).click();
    await page.getByText('Basket · 1 items',{exact:true}).waitFor();
    await shot('grocery-demo-basket');
    await open('/hq2/?weatherPreview=clear');
    await page.getByRole('button',{name:'Places',exact:true}).click();
    await page.getByLabel('Find a place').fill('Busboys and Poets');
    await page.locator('#place-list button').first().click();
    await page.getByRole('button',{name:/Enter Busboys and Poets/}).click();
    await page.getByRole('heading',{name:/Busboys and Poets · restaurant/}).waitFor();
    await page.waitForFunction(()=>document.querySelector('#cinema-veil')?.style.opacity==='0');
    await shot('restaurant-study');
    await page.locator('#district canvas').focus();await page.keyboard.down('w');
    try{await page.getByRole('button',{name:'Browse demo menu',exact:true}).waitFor({timeout:20000});}finally{await page.keyboard.up('w');}
    await page.getByRole('button',{name:'Browse demo menu',exact:true}).click();
    await page.getByRole('button',{name:'Add Sandwich',exact:true}).click();
    await page.getByRole('button',{name:'Serve virtual order',exact:true}).click();
    await page.getByText(/Served in this simulation: Sandwich/).waitFor();
    await shot('restaurant-demo-order');
    assert.equal(await page.locator('#district canvas').getAttribute('data-served-props'),'1');
    await page.getByRole('button',{name:'Close place details',exact:true}).click();
    await shot('restaurant-served-props');
    await open('/hq2/?weatherPreview=clear');
    await page.getByRole('button',{name:'Places',exact:true}).click();
    await page.getByLabel('Find a place').fill('MGM National Harbor');
    await page.locator('#place-list button').first().click();
    await page.getByRole('button',{name:'Enter independent resort concept'}).click();
    await page.getByRole('heading',{name:/Harbor Resort · Arrival/}).waitFor();
    await page.waitForFunction(()=>document.querySelector('#cinema-veil')?.style.opacity==='0');
    await page.locator('#district canvas').focus();await page.keyboard.down('w');
    try{await page.getByRole('button',{name:'Enter resort',exact:true}).waitFor({timeout:20000});}finally{await page.keyboard.up('w');}
    await page.getByRole('button',{name:'Enter resort',exact:true}).click();
    await page.getByRole('button',{name:/Visit 1AGE Harbor Resort/}).click();
    await page.getByRole('heading',{name:/Harbor Resort · Concept/}).waitFor();
    await shot('mgm-resort-concourse');
    await page.locator('#district canvas').focus();await page.keyboard.down('w');await page.waitForTimeout(2000);await page.keyboard.up('w');
    await shot('mgm-resort-interior');
    // Walk the concourse toward the original free-play lounge. Use player
    // coordinates exposed by renderer for deterministic movement at variable FPS.
    const canvas=page.locator('#district canvas');await canvas.focus();
    await page.keyboard.down('w');try{await page.waitForFunction(()=>Number(document.querySelector('#district canvas')?.dataset.resortZ)<=0.2,{},{timeout:20000});}finally{await page.keyboard.up('w');}
    await page.keyboard.down('a');try{await page.getByRole('button',{name:'Play Blackjack',exact:true}).waitFor({timeout:20000});}finally{await page.keyboard.up('a');}
    await page.getByRole('button',{name:'Play Blackjack',exact:true}).click();
    await page.getByRole('button',{name:'Deal',exact:true}).click();
    const stand=page.getByRole('button',{name:'Stand',exact:true});if(await stand.isEnabled())await stand.click();
    await page.locator('.resort-card').first().waitFor();
    await page.waitForFunction(()=>{const d=document.querySelector('#district canvas')?.dataset;return d?.resortSeated==='true'&&Number(d.resortBlackjackCards)>=4&&d.resortBlackjackDealing==='false';});
    await shot('mgm-blackjack-free-play');
    async function closeResort(){
      const old=Number(await canvas.getAttribute('data-resort-close')||0);
      await page.getByRole('button',{name:'Close place details',exact:true}).click();
      await page.waitForFunction(n=>Number(document.querySelector('#district canvas')?.dataset.resortClose||0)>n,old);
      await canvas.focus();
    }
    await closeResort();
    // Return to the main aisle, then approach poker from its unobstructed south side.
    await page.keyboard.down('d');try{await page.waitForFunction(()=>Number(document.querySelector('#district canvas')?.dataset.resortX)>=-.3,{},{timeout:20000});}finally{await page.keyboard.up('d');}
    // Walk to an independently animated free reel cabinet, then restore walking pose.
    await page.keyboard.down('s');try{await page.waitForFunction(()=>Number(document.querySelector('#district canvas')?.dataset.resortZ)>=2,{},{timeout:20000});}finally{await page.keyboard.up('s');}
    await page.keyboard.down('a');try{await page.getByRole('button',{name:'Play Reel match',exact:true}).waitFor({timeout:20000});}finally{await page.keyboard.up('a');}
    await page.getByRole('button',{name:'Play Reel match',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#district canvas')?.dataset.resortSeated==='true');
    await page.getByRole('button',{name:'Spin reels',exact:true}).click();
    const expectedSymbols=await page.locator('.resort-reels span').allTextContents();
    await page.waitForFunction(expected=>{const d=document.querySelector('#district canvas')?.dataset;const states=JSON.parse(d?.resortReelStates||'[]');return states.length===4&&states.filter(v=>v.symbols.length===3).length===1&&states.some(v=>!v.moving&&JSON.stringify(v.symbols)===JSON.stringify(expected));},expectedSymbols);
    await shot('mgm-reel-match-seated');
    await closeResort();
    await page.keyboard.down('d');try{await page.waitForFunction(()=>Number(document.querySelector('#district canvas')?.dataset.resortX)>=-.3,{},{timeout:20000});}finally{await page.keyboard.up('d');}
    await page.keyboard.down('s');try{await page.waitForFunction(()=>Number(document.querySelector('#district canvas')?.dataset.resortZ)>=5.8,{},{timeout:20000});}finally{await page.keyboard.up('s');}
    await page.keyboard.down('a');try{await page.getByRole('button',{name:'Play Roulette',exact:true}).waitFor({timeout:20000});}finally{await page.keyboard.up('a');}
    await page.getByRole('button',{name:'Play Roulette',exact:true}).click();
    await page.getByRole('button',{name:'Spin wheel',exact:true}).click();
    const result=await page.locator('.resort-wheel-result').textContent();
    await page.waitForFunction(n=>{const d=document.querySelector('#district canvas')?.dataset;return d?.resortRouletteMoving==='false'&&d.resortRouletteNumber===n;},result);
    await shot('mgm-roulette-physical-result');
    await closeResort();
    await page.keyboard.down('d');try{await page.waitForFunction(()=>Number(document.querySelector('#district canvas')?.dataset.resortX)>=-.3,{},{timeout:20000});}finally{await page.keyboard.up('d');}
    await page.keyboard.down('s');try{await page.waitForFunction(()=>Number(document.querySelector('#district canvas')?.dataset.resortZ)>=12.55,{},{timeout:20000});}finally{await page.keyboard.up('s');}
    await page.keyboard.down('a');try{await page.getByRole('button',{name:'Play Texas Hold’em',exact:true}).waitFor({timeout:20000});}finally{await page.keyboard.up('a');}
    const beforeSeat=await canvas.evaluate(c=>[Number(c.dataset.resortX),Number(c.dataset.resortZ)]);
    await page.getByRole('button',{name:'Play Texas Hold’em',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#district canvas')?.dataset.resortSeated==='true');
    await page.getByRole('button',{name:'Deal poker hand',exact:true}).click();
    if(await page.locator('.holdem-seat').count()!==3)throw Error('Expected three computer opponents');
    if(await page.locator('.holdem-seat .resort-card').count()!==6)throw Error('Expected six hidden opponent cards');
    for(const c of await page.locator('.holdem-seat .resort-card').allTextContents())if(c!=='▧')throw Error('Opponent card exposed before showdown');
    await page.waitForFunction(()=>{const d=document.querySelector('#district canvas')?.dataset;return d?.resortCards==='8'&&d.resortDealing==='false';});
    await shot('mgm-holdem-four-seat-preflop');
    for(const stage of ['Check · flop','Check · turn','Check · river','Showdown'])await page.getByRole('button',{name:stage,exact:true}).click();
    await page.getByText(/Your best five:/).waitFor();
    await page.waitForFunction(()=>{const d=document.querySelector('#district canvas')?.dataset;return d?.resortCards==='13'&&d.resortDealing==='false';});
    await shot('mgm-holdem-showdown');
    await closeResort();
    await page.waitForFunction(p=>{const d=document.querySelector('#district canvas')?.dataset;return d?.resortSeated==='false'&&Math.abs(Number(d.resortX)-p[0])<.01&&Math.abs(Number(d.resortZ)-p[1])<.01;},beforeSeat);
    await shot('mgm-poker-table');
    await canvas.focus();
    await page.keyboard.down('d');try{await page.waitForFunction(()=>Number(document.querySelector('#district canvas')?.dataset.resortX)>=-.3,{},{timeout:20000});}finally{await page.keyboard.up('d');}
    await page.keyboard.down('s');try{await page.waitForFunction(()=>Number(document.querySelector('#district canvas')?.dataset.resortZ)>=16.8,{},{timeout:20000});}finally{await page.keyboard.up('s');}
    await page.keyboard.down('a');try{await page.getByRole('button',{name:'Play Five-card Draw',exact:true}).waitFor({timeout:20000});}finally{await page.keyboard.up('a');}
    await page.getByRole('button',{name:'Play Five-card Draw',exact:true}).click();
    await page.getByRole('button',{name:'Deal poker hand',exact:true}).click();
    await page.getByRole('button',{name:/Select card 1 /}).click();
    await page.getByRole('button',{name:'Draw selected cards',exact:true}).click();
    await page.getByRole('button',{name:'Showdown',exact:true}).click();
    await page.getByText(/Your best five:/).waitFor();
    await shot('mgm-five-card-draw');
    // Each venue opens its own scene from the actual Places directory.
    for(const [name,id,title] of [['Live! Casino & Hotel Maryland','live-casino-arundel','Arundel Mills casino concept'],['Horseshoe Casino Baltimore','horseshoe-baltimore','Baltimore casino concept']]){
      await open('/hq2/?weatherPreview=clear');
      await page.getByRole('button',{name:'Places',exact:true}).click();
      await page.getByLabel('Find a place').fill(name);
      await page.locator('#place-list button').first().click();
      await page.getByRole('button',{name:'Enter independent casino concept',exact:true}).click();
      await page.getByRole('heading',{name:'1AGE · '+title,exact:true}).waitFor();
      await page.waitForFunction(v=>document.querySelector('#district canvas')?.dataset.resortVenue===v,id);
      await page.waitForFunction(()=>document.querySelector('#cinema-veil')?.style.opacity==='0');
      await shot(id+'-concourse');
      await page.locator('#district canvas').focus();
      await page.keyboard.down('w');try{await page.waitForFunction(()=>Number(document.querySelector('#district canvas')?.dataset.resortZ)<=.2,{},{timeout:20000});}finally{await page.keyboard.up('w');}
      await page.keyboard.down('a');try{await page.getByRole('button',{name:'Play Blackjack',exact:true}).waitFor({timeout:20000});}finally{await page.keyboard.up('a');}
      await page.getByRole('button',{name:'Play Blackjack',exact:true}).click();
      await page.getByRole('button',{name:'Deal',exact:true}).click();
      const stand=page.getByRole('button',{name:'Stand',exact:true});if(await stand.isEnabled())await stand.click();
      await page.waitForFunction(()=>{const d=document.querySelector('#district canvas')?.dataset;return Number(d?.resortBlackjackCards)>=4&&d.resortBlackjackDealing==='false';});
      await shot(id+'-blackjack');
      await closeResort();
      await page.getByRole('button',{name:'Return to street',exact:true}).click();
      await page.waitForFunction(()=>!document.querySelector('#district canvas')?.dataset.resortVenue);
    }
  });
  await run('world-generation',{width:1280,height:800},async(page,open,shot)=>{
    await open('/labs/city-generation/');
    await page.locator('#status').waitFor({state:'hidden'});
    await page.waitForFunction(()=>document.querySelector('#coverage').textContent.includes('23 source footprints'));
    await page.getByRole('button',{name:'Left movement joystick'}).waitFor();
    await shot('portland-overview');
    await page.getByRole('button',{name:'Toggle overview'}).click();
    assert.equal(await page.getByRole('button',{name:'Toggle overview'}).getAttribute('aria-pressed'),'false');
    await shot('portland-walk');
    await page.getByRole('button',{name:'1AGE menu'}).click();
    await page.getByLabel('Geographic test area').selectOption('vancouver');
    await page.waitForFunction(()=>document.querySelector('#coverage').textContent.includes('95 source footprints'));
    await page.locator('#status').waitFor({state:'hidden'});
    await shot('vancouver-overview');
  });
}finally{await browser.close();}
