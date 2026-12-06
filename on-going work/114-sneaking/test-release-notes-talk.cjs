// Chromium regression: node test-release-notes-talk.cjs <browser-preview-url> <running-host-url>
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const targets=process.argv.slice(2);
assert(targets.length,'Supply a running browser preview or native host URL.');

async function run(browser,url,touch,legacy){
 const context=await browser.newContext({
  viewport:touch?{width:460,height:825}:{width:1060,height:780},
  hasTouch:touch,isMobile:touch,serviceWorkers:'block',
 });
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.addInitScript(()=>{
   for(const prefix of ['','nan-browser-preview:'])localStorage.setItem(prefix+'ember-realms-v1-view-style',JSON.stringify('flat'));
  });
  if(legacy)await page.route('**/realms/ui.mjs',async route=>{
   const response=await route.fetch();
   const source=await response.text();
   assert.equal(source.split('delete h.dataset.rendered;').length,2);
   await route.fulfill({response,body:source.replace('delete h.dataset.rendered;','')});
  });
  await page.goto(url);
  const press=async selector=>{const button=page.locator(selector);await (touch?button.tap():button.click());};
  await press('#solo');
  await press('#characterCreator button[type=submit]');
  await page.waitForSelector('body[data-playing=true]');
  if(await page.locator('#dialog').evaluate(d=>d.open))await press('#close');
  async function openTalk(){
   if(touch){await press('#openMenu');await press('#talk');}
   else{await page.locator('#map').focus();await page.keyboard.press('Enter');}
   await page.locator('#dialog[data-sheet=talk][open]').waitFor();
  }
  const input=page.locator('#talkInput');
  async function send(message){
   await input.fill(message);
   if(touch)await press('#talkForm button[type=submit]');
   else await input.press('Enter');
   await page.waitForFunction(()=>document.querySelector('#talkStatus')?.textContent==='Sent.');
   assert.equal(await input.inputValue(),'');
   await page.locator('#speechLayer').getByText(message,{exact:true}).waitFor();
  }
  await openTalk();
  if(!legacy)await send('Before checking the patch notes.');
  await input.fill('Discard this draft.');
  await press('#close');
  await press('#openMenu');await press('#recentChanges');
  const notes=page.locator('.release-notes-panel');
  await notes.waitFor();
  await press('#close');
  await openTalk();
  if(legacy){
   assert.equal(await input.count(),0,'unpatched Talk composer should be missing');
   assert.equal(await notes.isVisible(),true,'unpatched Talk should still display the Recent Changes body');
  }else{
   assert.equal(await notes.count(),0);
   assert.equal(await input.inputValue(),'');
   assert.equal(await input.evaluate(el=>el===document.activeElement),true);
   await send('After checking the patch notes.');
  }
  assert.deepEqual(errors,[]);
  console.log((legacy?'REPRODUCED unpatched failure':'PASS Talk reopens empty, focused, and sends')+' · '+(touch?'touch menus and Send':'desktop Enter')+' · '+url);
 }finally{await context.close();}
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  for(const url of targets){
   await run(browser,url,false,true);
   await run(browser,url,false,false);
   await run(browser,url,true,false);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
