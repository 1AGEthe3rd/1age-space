const {chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
for(const route of ['woodbridge-a','woodbridge-b','dumfries-a','dumfries-b','college-park-a','college-park-b','laurel-a','laurel-b','baltimore-a','baltimore-b']){
 await page.goto('http://127.0.0.1:8765/hq2/drive-review/?route='+route);await page.locator('canvas[data-rendered="true"]').waitFor({timeout:45000});await page.bringToFront();
 if(await page.locator('body').getAttribute('data-route')!==route)throw Error('Wrong route');
 await page.keyboard.down('w');try{await page.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>2,{},{timeout:15000});}finally{await page.keyboard.up('w');}
 if(route==='woodbridge-a'){
  await page.getByRole('button',{name:'Show map',exact:true}).click();await page.locator('.world-map-canvas').waitFor({state:'visible'});
  const map=page.locator('.world-map-canvas'),before=Number(await map.getAttribute('data-scale'));await page.getByRole('button',{name:'Zoom map in'}).click();if(Number(await map.getAttribute('data-scale'))<=before)throw Error('Map zoom failed');
  await page.getByRole('button',{name:'Center map on player'}).click();const start=Number(await map.getAttribute('data-player-z'));await page.locator('#view canvas').focus();await page.keyboard.down('w');try{await page.waitForFunction(z=>Math.abs(Number(document.querySelector('.world-map-canvas').dataset.playerZ)-z)>1,start,{timeout:15000});}finally{await page.keyboard.up('w');}
  await page.screenshot({path:'drive-review-interactive-map.png'});await page.getByRole('button',{name:'Hide map',exact:true}).click();await page.locator('.world-map-panel').waitFor({state:'hidden'});
 }
 await page.screenshot({path:'drive-review-'+route+'.png'});
 console.log(route+': '+await page.locator('#route-info').innerText()+' · '+await page.locator('#status').innerText());
}
if(errors.length)throw Error(errors.join('; '));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
