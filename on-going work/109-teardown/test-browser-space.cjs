const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const {DatabaseSync}=require('node:sqlite');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const url=process.env.HOST_URL;
(async()=>{
 const {unwrapLocalState}=await import(pathToFileURL(resolve(process.env.APP,'worker/local-transfer.mjs')));
 const {reveal}=await import(pathToFileURL(resolve(process.env.APP,'public/realms/sim.mjs')));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 let db;
 try{
  const h=await browser.newPage({viewport:{width:940,height:740},hasTouch:true}),errors=[],calls=[];
  h.on('pageerror',e=>errors.push(e.message));
  h.on('request',r=>{if(r.url().endsWith('/api/realms')&&r.method()==='POST')calls.push(r.postDataJSON());});
  await h.goto(url);
  await h.evaluate(()=>{const root=document.documentElement,p=root.dataset.previewStorage;localStorage.setItem((p?p+':':'')+'ember-realms-v1-view-style','"flat"');});
  await h.reload();
  await h.locator('#live').click();
  await h.locator('#characterCreator button[type=submit]').click();
  await h.waitForSelector('body[data-playing=true]');
  if(await h.locator('#dialog').evaluate(e=>e.open))await h.locator('#close').click();
  db=new DatabaseSync(resolve(process.env.DATA,'worlds.sqlite'));
  const write=change=>{
   const {id,state}=db.prepare('SELECT id,state FROM rooms WHERE substr(id,1,1)=\'r\'').get(),q=unwrapLocalState(state);
   change(q.world,q.world.players[2]);
   db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),id);
  };
  write((s,p)=>{
   s.buildings={};s.people={};s.foes={};s.drops={};
   Object.assign(p,{x:10.5,y:10.5,inside:null,goal:null});
   for(let y=4;y<=16;y++)for(let x=4;x<=16;x++)s.nodes[x+','+y]={kind:'clear'};
   s.nodes['11,10']={kind:'tree',amount:8,cap:8,offsetU:.5,offsetV:.5};
   reveal(s,p,20);
  });
  await h.waitForTimeout(900);
  const canvas=h.locator('#map'),r=await canvas.boundingBox(),midX=r.x+r.width*.5,midY=r.y+r.height*.5;
  const min=Math.min(1.05,r.width/800),max=Math.max(36,Math.min(r.width/5.3,r.height/3.5)),factor=min*Math.pow(max/min,.64);
  const actionIs=(r,action)=>r.url().endsWith('/api/realms')&&r.request().postDataJSON().action===action;
  // Host real browser: left press/release on empty ground has no attack path.
  await h.mouse.click(midX-factor*3,midY);
  await h.waitForTimeout(180);
  assert(!calls.some(a=>a.action==='attack'||a.action==='spell'));
  // Clicking the contextual menu's button on a desktop is also non-combat.
  await h.locator('#openMenu').click();
  await h.locator('details').filter({has:h.locator('#attack')}).locator('summary').click();
  await h.locator('#attack').click();
  assert.match(await h.locator('#notice').textContent(),/Press Space/);
  assert(!calls.some(a=>a.action==='attack'||a.action==='spell'));
  // Left click still gathers through the real browser and host endpoint.
  const gather=h.waitForResponse(q=>actionIs(q,'gather'),{timeout:6000});
  await h.mouse.click(midX+factor,midY);
  const gathered=await (await gather).json();
  assert(gathered.result?.ok,gathered.result?.message);
  // Space and only Space attacks in mouse-and-keyboard play.
  await h.mouse.move(midX-factor*3,midY);
  const strike=h.waitForResponse(q=>actionIs(q,'attack'),{timeout:6000});
  await h.keyboard.press('Space');
  const fought=await (await strike).json();
  assert(fought.result?.ok,fought.result?.message);
  // An offensive spell prepared ahead of time also has its desktop trigger.
  write((s,p)=>{p.weapon='wand';p.pack.wand=1;p.learnedSpells=['ember'];p.readySpell='ember';p.nextHit=0;delete p.combat;delete p.combatCue;});
  await h.waitForTimeout(2000);
  const spell=h.waitForResponse(q=>actionIs(q,'spell'),{timeout:7000});
  await h.keyboard.press('Space');
  const castResponse=await spell,cast=await castResponse.json();
  assert.equal(castResponse.request().postDataJSON().spell,'ember');
  assert(cast.result?.ok,cast.result?.message);
  assert.deepEqual(errors,[]);
  console.log('PASS Chromium desktop-to-host: no attack on mouse click (canvas or menu), resource hover/click still gathers, Space attacks and casts a readied spell.');
 }finally{db?.close();await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
