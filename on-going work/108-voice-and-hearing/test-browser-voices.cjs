const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const {DatabaseSync}=require('node:sqlite');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const url=process.env.HOST_URL;
async function main(){
 const {unwrapLocalState}=await import(pathToFileURL(resolve(process.env.APP,'worker/local-transfer.mjs')));
 const {reveal}=await import(pathToFileURL(resolve(process.env.APP,'public/realms/sim.mjs')));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 let db;
 try{
  const enter=async page=>{
   await page.locator('#characterCreator button[type=submit]').click();
   await page.waitForSelector('body[data-playing=true]');
   if(await page.locator('#dialog').evaluate(d=>d.open))await page.locator('#close').click();
  };
  const h=await browser.newPage({viewport:{width:900,height:720}}),errors=[];
  h.on('pageerror',e=>errors.push(e.message));await h.goto(url);await h.locator('#live').click();await enter(h);
  const owner=async payload=>h.evaluate(payload=>{
   const key=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.endsWith('ember-realms-live-v1')))).key;
   return fetch('/api/realms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,key})}).then(r=>r.json());
  },payload);
  const inv=(await owner({action:'partyInvite',kind:'player'})).result;assert(inv.ok,inv.message);
  const g=await browser.newPage({viewport:{width:900,height:720}});g.on('pageerror',e=>errors.push(e.message));
  await g.goto(url+'#party='+inv.room+'.'+inv.token+'.player');await g.locator('#partyJoin input[name=name]').fill('Twig');await g.locator('#partyJoin button').click();await enter(g);
  db=new DatabaseSync(resolve(process.env.DATA,'worlds.sqlite'));
  const move=distance=>{
   const q=unwrapLocalState(db.prepare('SELECT state FROM rooms WHERE id=?').get(inv.room).state),s=q.world;
   s.buildings={};s.people={};s.foes={};
   const guest=Object.values(s.players).find(p=>p.role!==2);
   Object.assign(s.players[2],{x:10,y:10,inside:null,goal:null});Object.assign(guest,{x:10+distance,y:10,inside:null,goal:null});
   reveal(s,guest,30);reveal(s,s.players[2],30);
   db.prepare('UPDATE rooms SET revision=revision+1,state=? WHERE id=?').run(JSON.stringify(q),inv.room);
  };
  const openTalk=async p=>{await p.locator('#openMenu').click();await p.locator('#talk').click();await p.locator('#talkInput').waitFor();};
  await openTalk(h);await openTalk(g);
  const voice=h.locator('#talkForm [name=voice]');
  assert.equal(await voice.inputValue(),'talk');
  const phrase='The western watch changes after the third bell tonight.';
  const speak=async(v,txt,byEnter)=>{
   await voice.selectOption(v);
   await h.locator('#talkInput').fill(txt);
   if(byEnter)await h.locator('#talkInput').press('Enter');
   else await h.locator('#talkForm button[type=submit]').click();
   await h.waitForFunction(()=>document.querySelector('#talkStatus')?.textContent==='Sent.');
   assert.equal(await h.locator('#talkInput').inputValue(),'');
  };
  const row=g.locator('#heardNearby li').filter({has:g.locator('strong',{hasText:'Shout'})});
  move(22);
  await speak('whisper','Secret near the gate',true);
  await speak('shout',phrase,false);
  await row.waitFor({timeout:8000});
  assert.match(await row.locator('strong').textContent(),/Shout/);
  const partial=await row.locator('span').textContent();assert(/[A-Za-z]/.test(partial)&&/[#*&@!$%^]/.test(partial));
  assert.equal(await g.locator('#heardNearby li').count(),1);
  move(2);
  await g.waitForFunction(phrase=>[...document.querySelectorAll('#heardNearby li span')].some(line=>line.textContent===phrase),phrase,{timeout:6000});
  await h.locator('#close').click();await openTalk(h);
  assert.equal(await voice.inputValue(),'shout');
  assert.deepEqual(errors,[]);
  console.log('PASS Chromium co-op Talk selector and both send controls, whisper omitted at distance, shout muffled then clear, and volume kept on reopen.');
 }finally{db?.close();await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
