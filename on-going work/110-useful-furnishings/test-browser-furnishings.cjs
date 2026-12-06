const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const endpoint=process.env.FURNISHINGS_URL??'http://127.0.0.1:45993/';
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
  const p=s.players[2];Object.assign(p,{inside:null,goal:null,vision:{},pack:{wood:14,ore:5,fiber:7,stone:4}});
  for(let y=-6;y<38;y++)for(let x=-6;x<38;x++)s.nodes[W.cellKey(x,y)]={kind:'clear'};
  let fixture;
  p.pack.furn_chest=1;p.pack.furn_yard_handcart=1;
  for(let i=3;i<24&&!fixture;i++)for(let j=3;j<24&&!fixture;j++){
   Object.assign(p,{x:i+.5,y:j+.5});const a={x:p.x+1.26,y:p.y},b={x:p.x-1.35,y:p.y};
   if(W.gradeAllows(s,b.x,b.y,p.x,p.y)&&!W.wetPlacementTile(s,p.x,p.y)&&M.inspectFurniturePlacement(s,p,'furn_chest',a.x,a.y,0).ok&&M.inspectFurniturePlacement(s,p,'furn_yard_handcart',b.x,b.y,0).ok)fixture={p:{x:p.x,y:p.y},a,b};
  }
  if(!fixture)throw Error('no suitable ground near the hero');
  delete p.pack.furn_chest;delete p.pack.furn_yard_handcart;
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
  await page.getByRole('button',{name:'Craft furniture & town props'}).click();
  const row=page.locator('[data-craft-furniture] .row').filter({has:page.locator('strong',{hasText:new RegExp('^'+name+'$')})});
  await row.getByRole('button',{name:'Craft',exact:true}).click();
  await page.getByRole('button',{name:'Place',exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector('#dialog').open);
  await mapClick(point);
  await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('placed'));
 }
 await make('Wooden chest',fixture.a);
 await mapClick(fixture.a);
 if(!touch&&!await page.locator('#dialog').evaluate(d=>d.open))await page.keyboard.press('e');
 await page.getByText('Storage · 0/',{exact:false}).waitFor();
 await page.getByText('From your pack',{exact:true}).click();
 const row=page.locator('.row').filter({hasText:/Wood ×/}).first();
 await row.getByRole('button',{name:'Store 1',exact:true}).click();
 await page.getByText('Storage · 1/',{exact:false}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Pack up',exact:true}).count(),0);
 await page.getByRole('button',{name:'Take 1',exact:true}).click();
 await page.getByRole('button',{name:'Pack up',exact:true}).click();
 await page.waitForFunction(()=>!document.querySelector('#dialog').open);
 await make('Handcart',fixture.b);
 await mapClick(fixture.b);
 if(!touch&&!await page.locator('#dialog').evaluate(d=>d.open))await page.keyboard.press('e');
 await page.getByRole('button',{name:'Hitch cart',exact:true}).waitFor();
 await page.getByRole('button',{name:'Hitch cart',exact:true}).click();
 async function reopenCart(){
  await page.waitForFunction(()=>!document.querySelector('#dialog').open);
  await mapClick(fixture.b);
  if(!touch&&!await page.locator('#dialog').evaluate(d=>d.open))await page.keyboard.press('e');
 }
 await reopenCart();
 const unhitch=page.getByRole('button',{name:'Unhitch cart',exact:true});
 try{await unhitch.waitFor({timeout:6000});}catch(err){throw Error((await page.locator('#notice').textContent())+' · '+(await page.locator('#body').textContent())+' · '+err.message);}
 await unhitch.click();
 await reopenCart();
 await page.getByRole('button',{name:'Pack up empty handcart',exact:true}).click();
 await page.waitForFunction(()=>!document.querySelector('#dialog').open);
 assert.deepEqual(errors,[]);
 console.log('PASS '+(touch?'touch':'desktop')+' Chrome: Build catalog, craft outdoor furniture, store and take real items, pack chest, hitch and pack real cart.');
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{await run(browser,false);await run(browser,true);}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
