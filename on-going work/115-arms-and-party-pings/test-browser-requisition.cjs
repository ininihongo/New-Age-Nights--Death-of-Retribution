const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const endpoint=process.env.REQUISITION_URL??'http://127.0.0.1:46016/';
async function run(browser,touch){
 const page=await browser.newPage({hasTouch:touch,viewport:touch?{width:470,height:760}:{width:980,height:740}});
 const errors=[];page.on('pageerror',err=>errors.push(err.message));
 await page.goto(endpoint);
 const key=await page.evaluate(async()=>{
  const sim=await import('/realms/sim.mjs'),w=await import('/realms/world.mjs');
  const s=sim.createRealm(123,w.CURRENT_REALM_GEN),d=sim.enableDirector(s,{combat:true});s.localDialogue=true;
  w.setRealmOptions(s,{visitorRate:0,hazards:0,worldEvents:0,weatherIntensity:0,hunger:0,thirst:0,townGrowth:0});
  for(const k of ['lastSurvey','nextWildSurvey','nextEvent','nextPioneers','nextCampSeed'])d[k]=1e8;
  const p=s.players[2];Object.assign(p,{x:.5,y:.5,face:1,aimX:1,aimY:0,nextRefresh:1e8});
  const lot=(id,type,x,y,more={})=>({id,type,x,y,hp:100,stock:{},qualities:{},queue:[],flag:'flag',radius:type==='flag'?.65:1.15,
   owner:p.role,angle:0,door:{hp:45,open:true,locked:false},...more});
  s.buildings.flag=lot('flag','flag',-.45,-2,{advisor:'guide'});
  s.buildings.store=lot('store','store',-2,3,{stock:{wood:10,ore:0,fiber:2,water:10,food:10}});
  const b=s.buildings.forge=lot('forge','smith',5,0,{civicForge:{next:1e8}});
  const person=(id,name,x,y,more={})=>({id,name,x,y,flag:'flag',hp:100,home:null,settled:true,pack:{},quality:{},mealUntil:8000,...more});
  s.people.guide=person('guide','Iona',1.45,.5,{advisor:{briefedDay:0,audienceUntil:1e8}});
  s.people.smith=person('smith','Orwin',b.x-sim.roomBounds(b).w*.37,b.y,{job:'forge',inside:'forge'});
  for(let y=-12;y<=12;y++)for(let x=-12;x<=12;x++){
   s.nodes[x+','+y]={kind:'clear'};(s.tileEarth??={})[x+','+y]=-10*w.groundHeight(s,x+.5,y+.5);
  }
  s.mapRevision++;sim.reveal(s,p,20);
  const key=(document.documentElement.dataset.edition==='local'?'nan-browser-preview:':'')+'ember-realms-v1';
  localStorage.setItem(key,JSON.stringify(s));localStorage.setItem(key+'-view-style',JSON.stringify('flat'));
  return key;
 });
 await page.reload();await page.locator('#resume').click();
 await page.waitForFunction(()=>document.body.dataset.playing==='true');
 if(touch)await page.locator('#interact').tap();
 else {await page.locator('#map').focus();await page.mouse.move(650,370);await page.keyboard.press('e');}
 const service=page.locator('[data-act=openRequisition]');
 try{await service.waitFor({timeout:8000});}catch(e){console.error({touch,errors,title:await page.locator('#title').textContent(),body:await page.locator('#body').textContent(),notice:await page.locator('#notice').textContent()});throw e;}await (touch?service.tap():service.click());
 const sword=page.getByRole('spinbutton',{name:'Longsword quantity'}),finalize=page.getByRole('button',{name:'Finalize requisition',exact:true});
 await sword.fill('2');assert.match(await page.locator('#armsQuote').textContent(),/2 Longsword.*Materials:.*Forge time/);
 await sword.fill('31');assert.equal(await finalize.isDisabled(),true);await sword.fill('2');
 await page.locator('[data-arms-group="Armor"] summary').click();
 await page.getByRole('spinbutton',{name:'Mail armor quantity'}).fill('1');
 assert.match(await page.locator('#armsQuote').textContent(),/1 Mail armor/);
 await (touch?finalize.tap():finalize.click());
 await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.buildings.flag.requisitions?.[0]?.status==='delivering',key);
 await page.getByText('Advisor carrying the request to the forge',{exact:true}).waitFor();
 assert.deepEqual(errors,[]);await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{await run(browser,false);await run(browser,true);}
 finally{await browser.close();}
 console.log('PASS desktop and touch: approach advisor, open requisition, preview material/time estimate, reject invalid quantity, and finalize into a saved order.');
})().catch(e=>{console.error(e);process.exitCode=1;});
