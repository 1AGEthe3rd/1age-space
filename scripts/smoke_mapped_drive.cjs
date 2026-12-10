const {chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
for(const route of ['woodbridge-a','woodbridge-b','dumfries-a','dumfries-b','college-park-a','college-park-b','laurel-a','laurel-b','baltimore-a','baltimore-b']){
 await page.goto('http://127.0.0.1:8765/hq2/drive-review/?route='+route);await page.locator('canvas[data-rendered="true"]').waitFor({timeout:45000});await page.bringToFront();
 if(await page.locator('body').getAttribute('data-route')!==route)throw Error('Wrong route');
 await page.keyboard.down('w');try{await page.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>2,{},{timeout:15000});}finally{await page.keyboard.up('w');}
 await page.screenshot({path:'drive-review-'+route+'.png'});
 console.log(route+': '+await page.locator('#route-info').innerText()+' · '+await page.locator('#status').innerText());
}
if(errors.length)throw Error(errors.join('; '));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
