const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const endpoint=process.env.SNEAK_URL??'http://127.0.0.1:45996/';
const KEY='nan-browser-preview:ember-realms-v1';
async function run(browser,touch){
 const page=await browser.newPage({viewport:touch?{width:485,height:740}:{width:950,height:720},hasTouch:touch});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(endpoint);
 const fixture=await page.evaluate(async KEY=>{
  const M=await import('/realms/sim.mjs'),W=await import('/realms/world.mjs');
  const s=M.createRealm(20232,W.CURRENT_REALM_GEN);M.enableDirector(s,{combat:true});
  Object.assign(s,{foes:{},people:{},buildings:{},claims:{},drops:{},construction:{},roadJobs:{},walls:{},roads:{},roadTypes:{},nodes:{},footpaths:{},voxelWater:{}});
  for(const k of ['nextCampSeed','nextPioneers','nextEvent','nextWildSurvey','lastSurvey','nextEvolution'])s.director[k]=1e8;
  W.setRealmOptions(s,{visitorRate:0,hazards:0,weatherIntensity:0,voxelDynamics:0,foundationTilt:.6});
  const p=s.players[2];Object.assign(p,{inside:null,goal:null,vision:{},pack:{wood:14,ore:5,fiber:7,stone:4,glass:4,charcoal:4}});
  for(let y=-6;y<38;y++)for(let x=-6;x<38;x++)s.nodes[W.cellKey(x,y)]={kind:'clear'};
  const fixture={};
  Object.assign(p,{x:5.5,y:6.5});
  M.reveal(s,p,20);localStorage.setItem(KEY,JSON.stringify(s));
  localStorage.setItem(KEY+'-view-style',JSON.stringify('flat'));return fixture;
 },KEY);
 await page.reload();await page.locator('#resume').click();
 const canvas=page.locator('#map');await canvas.waitFor();
 const opt=page.locator('#toggleSneak');
 await canvas.focus();
 if(!touch){await page.keyboard.press('ControlLeft');await page.waitForFunction(()=>document.querySelector('#map').dataset.sneaking==='true');
  // The stance is a toggle, so subsequent WASD does not trigger browser Ctrl shortcuts.
  await page.keyboard.down('d');await page.waitForTimeout(230);await page.keyboard.up('d');
  await page.waitForFunction(()=>document.querySelector('#map').dataset.sneaking==='true');
  await page.keyboard.press('ControlLeft');await page.waitForFunction(()=>document.querySelector('#map').dataset.sneaking==='false');
 }else{
  await page.locator('#openMenu').tap();await opt.tap();
  await page.waitForFunction(()=>document.querySelector('#map').dataset.sneaking==='true');
  await page.locator('#openMenu').tap();await opt.tap();
  await page.waitForFunction(()=>document.querySelector('#map').dataset.sneaking==='false');
 }
 assert.deepEqual(errors,[]);
 console.log('PASS '+(touch?'touch Field Menu':'desktop Left Ctrl tap and WASD')+' actual stance changes.');
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{await run(browser,false);await run(browser,true);}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
