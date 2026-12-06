const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const publicDir=path.resolve(process.argv[2]??'docs'),origin='http://command-table.test';
const browserOptions={executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']};

async function run(browser,touch,pad=false){
 const page=await browser.newPage({hasTouch:touch,viewport:touch?{width:430,height:790}:{width:1100,height:850},serviceWorkers:'block'});
 if(pad)await page.addInitScript(()=>{
  const buttons=Array.from({length:16},()=>({pressed:false,value:0}));
  Object.defineProperty(navigator,'getGamepads',{value:()=>[{index:0,id:'Standard simulated controller',connected:true,mapping:'standard',axes:[0,0,0,0],buttons}]});
  window.pressTestPad=async i=>{
   const frames=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   buttons[i].pressed=true;buttons[i].value=1;await frames();buttons[i].pressed=false;buttons[i].value=0;await frames();
  };
 });
 const errors=[];page.on('pageerror',err=>errors.push(err.message));
 await page.route(origin+'/**',async route=>{
  const url=new URL(route.request().url());
  if(url.pathname==='/command-fixture.mjs')return route.fulfill({contentType:'text/javascript',path:path.join(__dirname,'war-command-fixture.mjs')});
  if(url.pathname==='/')return route.fulfill({contentType:'text/html',path:path.join(publicDir,'index.html')});
  const file=path.join(publicDir,url.pathname.slice(1));
  if(!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
  const ext=path.extname(file),mime={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png'}[ext];
  return route.fulfill({contentType:mime,path:file});
 });
 await page.goto(origin);
 const storage=await page.evaluate(async()=>{
  const S=await import('/realms/sim.mjs'),W=await import('/realms/world.mjs');
  const s=S.createRealm(153,W.CURRENT_REALM_GEN),d=S.enableDirector(s,{combat:true});
  const {seedCommandFixture}=await import('/command-fixture.mjs');
  seedCommandFixture(S,W,s);
  const key=(document.documentElement.dataset.edition==='local'?'nan-browser-preview:':'')+'ember-realms-v1';
  localStorage.setItem(key,JSON.stringify(s));localStorage.setItem(key+'-view-style',JSON.stringify('flat'));return key;
 });
 await page.reload();await page.locator('#resume').click();
 await page.waitForFunction(()=>document.body.dataset.playing==='true');
 const b=name=>page.getByRole('button',{name,exact:true});
 const padPress=n=>page.evaluate(n=>window.pressTestPad(n),n);
 const viaPad=async loc=>{
  for(let i=0;i<80;i++){
   if(await loc.evaluate(el=>el===el.ownerDocument.activeElement)){await padPress(0);return;}
   await padPress(13);
  }
  assert.fail('controller could not navigate to '+loc);
 };
 const click=loc=>pad?viaPad(loc):touch?loc.tap():loc.click();
 if(pad){
  await page.locator('#map').focus();
  await page.waitForFunction(()=>document.querySelector('#map').dataset.gamepad==='ready');
  await padPress(0);
 }else if(touch)await click(page.locator('#interact'));
 else{await page.locator('#map').focus();await page.keyboard.press('e');}
 try{await b('Add battle row').waitFor({timeout:8000});}catch(error){
  console.error({touch,pad,errors,title:await page.locator('#title').textContent(),text:await page.locator('#body').textContent(),notice:await page.locator('#notice').textContent()});throw error;
 }
 await click(b('Add battle row'));await click(b('Select battle row 1'));
 await click(page.locator('[data-war-ui=pick][data-war-value=regiment]'));
 await click(b('Wedge'));await click(b('Charge'));await click(b('North'));await click(b('Finalize battle plan'));await click(b('Confirm'));
 await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.battlePlans?.plans?.[2]?.rows?.[0]?.orders?.[0]?.maneuver==='charge',storage);
 await page.waitForFunction(()=>!document.querySelector('#dialog').open);
 if(pad){assert.deepEqual(errors,[]);return page.close();}
 await click(page.locator('#openMenu'));
 assert.equal(await page.locator('#gameMenu [data-kind],#gameMenu [data-order]').count(),0,'old instant army controls are removed from the field menu');
 if(touch){
  await click(page.locator('#warField summary'));
  await click(page.locator('[data-war-field=read]'));
 }else{
  await click(page.locator('#menuClose'));
  await page.locator('#map').focus();
  for(const legacy of ['1','2','3','c','f','g'])await page.keyboard.press(legacy);
  assert.equal(await page.locator('#dialog').evaluate(el=>el.open),false,'no legacy command opens the editor');
  await page.keyboard.press('Shift+g');
 }
 await b('Remove row').waitFor({timeout:8000});
 assert.match(await page.locator('.war-order-card').textContent(),/Captain Kett.*Wedge.*Charge/);
 await click(page.locator('#close'));await click(page.locator('#openMenu'));await click(page.locator('#pack'));
 await click(page.locator('[data-act=warOpenPlan][data-id=enemy-paper]'));
 await page.getByText('Break War Party',{exact:true}).waitFor({timeout:8000});
 assert.match(await page.locator('.war-editor').textContent(),/Rival captain.*Retreat/);
 assert.equal(await b('Add battle row').count(),0);
 assert.deepEqual(errors,[]);await page.close();
}
(async()=>{
 const browser=await chromium.launch(browserOptions);
 try{await run(browser,false);await run(browser,true);await run(browser,false,true);}
 finally{await browser.close();}
 console.log('PASS desktop, touch, and simulated controller: entered the Command Tent planner through the live interaction route and saved and reopened a regiment order using the new controls, and read a captured break dispatch.');
})().catch(error=>{console.error(error);process.exitCode=1;});
