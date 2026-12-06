const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const endpoint=process.env.LANTERNS_URL??'http://127.0.0.1:45996/';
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
  let fixture;
  p.pack.furn_standingTorch=1;
  for(let i=3;i<24&&!fixture;i++)for(let j=3;j<24&&!fixture;j++){
   Object.assign(p,{x:i+.5,y:j+.5});const a={x:p.x+1.26,y:p.y},b={x:p.x-1.35,y:p.y};
   if(!W.wetPlacementTile(s,p.x,p.y)&&M.inspectFurniturePlacement(s,p,'furn_standingTorch',a.x,a.y,0).ok)fixture={p:{x:p.x,y:p.y},a,b};
  }
  if(!fixture)throw Error('no suitable ground near the hero');
  delete p.pack.furn_standingTorch;
  M.reveal(s,p,20);localStorage.setItem(KEY,JSON.stringify(s));
  localStorage.setItem(KEY+'-view-style',JSON.stringify('flat'));return fixture;
 },KEY);
 await page.reload();await page.locator('#resume').click();
 const canvas=page.locator('#map');await canvas.waitFor();
 const bounds=await canvas.boundingBox(),lo=Math.min(1.05,bounds.width/800);
 const scale=lo*Math.exp(.64*Math.log(Math.max(36,Math.min(bounds.width/5.3,bounds.height/3.5))/lo));
 const coords=a=>[bounds.x+bounds.width/2+(a.x-fixture.p.x)*scale,bounds.y+bounds.height/2+(a.y-fixture.p.y)*scale];
 const mapClick=a=>touch?page.touchscreen.tap(...coords(a)):page.mouse.click(...coords(a));
 async function make(name,point){
  if(touch){await page.locator('#openMenu').tap();await page.locator('#build').tap();}
  else {await canvas.focus();await page.keyboard.press('b');}
  await page.getByRole('button',{name:'Craft lights',exact:true}).click();
  const row=page.locator('[data-craft-furniture] .row').filter({has:page.locator('strong',{hasText:new RegExp('^'+name+'$')})});
  await row.getByRole('button',{name:'Craft',exact:true}).click();
  await page.getByRole('button',{name:'Place',exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector('#dialog').open);
  await mapClick(point);
  await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('placed'));
 }
 await make('Standing torch',fixture.a);
 await mapClick(fixture.a);
 if(!touch&&!await page.locator('#dialog').evaluate(d=>d.open))await page.keyboard.press('e');
 const ignite=page.getByRole('button',{name:'Light with wood',exact:true});
 await ignite.waitFor();await ignite.click();
 const snuff=page.getByRole('button',{name:'Extinguish',exact:true});
 await snuff.waitFor();await snuff.click();await ignite.waitFor();
 await page.getByRole('button',{name:'Pack up',exact:true}).click();
 await page.waitForFunction(()=>!document.querySelector('#dialog').open);
 if(touch){await page.locator('#openMenu').tap();await page.locator('#build').tap();}
 else {await canvas.focus();await page.keyboard.press('b');}
 await page.getByRole('button',{name:'Craft lights',exact:true}).click();
 const row=page.locator('[data-craft-furniture] .row').filter({has:page.locator('strong',{hasText:/^Hand lantern$/})});
 await row.getByRole('button',{name:'Craft',exact:true}).click();
 assert.equal(await page.getByRole('button',{name:'Place',exact:true}).count(),0);
 await page.getByRole('button',{name:'Hold in hand',exact:true}).click();
 await page.getByRole('button',{name:'Keep in hand',exact:true}).waitFor();
 await page.getByRole('button',{name:'Attach to belt',exact:true}).click();
 await page.getByRole('button',{name:'Keep on belt',exact:true}).waitFor();
 await page.getByRole('button',{name:'Extinguish & stow',exact:true}).click();
 await page.getByRole('button',{name:'Hold in hand',exact:true}).waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS '+(touch?'touch':'desktop')+' Chrome: Build catalog, place and fuel a standing torch, then hold, belt-mount, and stow a crafted lantern.');
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{await run(browser,false);await run(browser,true);}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
