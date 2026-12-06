const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const endpoint=process.env.TEARDOWN_URL??'http://127.0.0.1:45992/';
const EXE=process.env.CHROMIUM;
const KEY='nan-browser-preview:ember-realms-v1';
async function run(browser,touch,relief=false){
 const page=await browser.newPage({viewport:touch?{width:480,height:740}:{width:930,height:720},hasTouch:touch});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(endpoint);
 const fixture=await page.evaluate(async ({KEY,relief})=>{
  const sim=await import('/realms/sim.mjs'),world=await import('/realms/world.mjs'),R=await import('/realms/rules.mjs');
  const s=sim.createRealm(20232,world.CURRENT_REALM_GEN);sim.enableDirector(s,{combat:true});
  const p=s.players[2];if(!p)throw Error('missing seat');
  let pt=null;
  for(let i=1;i<32&&!pt;i++)for(let j=1;j<32&&!pt;j++){
   const x=i+.5,y=j+.5,road={x:i,y:j-1},near=[{x,y},{x:x+2,y},road];
   if(near.every(k=>!world.waterTile(world.terrain(s,Math.floor(k.x),Math.floor(k.y)))&&world.waterAt(s,Math.floor(k.x),Math.floor(k.y))===0&&world.gradeAllows(s,x,y,k.x,k.y)))pt={x,y,road};
  }
  if(!pt)throw Error('No dry fixture coordinates');
  Object.assign(p,{x:pt.x,y:pt.y,inside:null,goal:null,vision:{}});
  const f={id:'fort',type:'flag',owner:2,flag:'fort',x:pt.x-4,y:pt.y,radius:.72,hp:90,stock:{}};
  const b={id:'tent1',type:'tent',flag:f.id,x:pt.x+2,y:pt.y,radius:R.BUILD.tent[2],hp:75,stock:{},door:{hp:30,open:false,locked:false}};
  s.foes={};s.people={};s.buildings={[f.id]:f,[b.id]:b};s.drops={};s.construction={};s.roadJobs={};
  for(let y=Math.floor(pt.y)-9;y<pt.y+10;y++)for(let x=Math.floor(pt.x)-9;x<pt.x+10;x++){
   s.nodes[world.cellKey(x,y)]={kind:'clear'};
   s.claims[world.cellKey(...world.chunkAt(x,y))]=f.id;
  }
  const k=world.cellKey(pt.road.x,pt.road.y);
  s.roads[k]='wood';s.roadTypes[k]='home';s.roadOwners={[k]:f.id};sim.reveal(s,p,20);
  localStorage.setItem(KEY,JSON.stringify(s));localStorage.setItem(KEY+'-view-style',JSON.stringify(relief?'relief':'flat'));
  return {player:pt,b:{x:b.x,y:b.y},road:{x:pt.road.x+.5,y:pt.road.y+.5}};
 },{KEY,relief});
 await page.reload();await page.locator('#resume').click();
 const canvas=page.locator('#map');await canvas.waitFor();
 const click=(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
 const bounds=await canvas.boundingBox(),lo=Math.min(1.05,bounds.width/800);
 const scale=lo*Math.exp(.64*Math.log(Math.max(36,Math.min(bounds.width/5.3,bounds.height/3.5))/lo));
 const at=o=>[bounds.x+bounds.width/2+(o.x-fixture.player.x)*scale,bounds.y+bounds.height/2+(o.y-fixture.player.y)*scale];
 if(relief)await page.waitForFunction(()=>document.querySelector('#map').dataset.renderer==='3d');
 const projected=relief&&await page.evaluate(async ({KEY,fixture,bounds,scale})=>{
  const T=await import('/realms/terrain3d.mjs'),s=JSON.parse(localStorage.getItem(KEY));
  const cam={x:fixture.player.x,y:fixture.player.y,w:bounds.width,h:bounds.height,scale};
  cam.h3=T.reliefCenter(s,cam,s.players[2]);
  return ['b','road'].map((k,i)=>{
   const o=fixture[k],z=(i?T.reliefTravelHeight(s,o.x,o.y):T.reliefHeight(s,o.x,o.y)+1.27);
   const q=T.reliefProject(cam,o.x,o.y,z);return [bounds.x+q.x,bounds.y+q.y];
  });
 },{KEY,fixture,bounds,scale});
 const mapClick=async o=>click(...(relief?projected[o===fixture.b?0:1]:at(o)));
 const build=async()=>{
  if(touch){await page.locator('#openMenu').tap();await page.locator('#build').tap();}
  else{await canvas.focus();await page.keyboard.press('b');}
 };
 async function mark(kind,point){
  await build();
  const btn=page.locator('[data-act=teardownMode][data-kind='+kind+']');await btn.waitFor();
  if(touch)await btn.tap();else await btn.click();
  await page.waitForFunction(()=>!document.querySelector('#dialog').open&&document.querySelector('#focus').textContent.includes('Choose a'));
  await mapClick(point);
  await page.waitForFunction(kind=>document.querySelector('#notice').textContent.includes(kind==='building'?'Building marked':'Road tile marked'),kind);
 }
 await mark('building',fixture.b);
 const output=()=>page.evaluate(KEY=>{
  const s=JSON.parse(localStorage.getItem(KEY));return {jobs:Object.values(s.teardowns??{}).map(q=>({kind:q.kind,done:q.done,work:q.work})),hp:s.buildings.tent1?.hp,p:s.players[2].pack};
 },KEY);
 assert.equal((await output()).jobs[0]?.done,0);
 await mapClick(fixture.b);
 await page.waitForFunction(KEY=>Object.values(JSON.parse(localStorage.getItem(KEY)).teardowns??{}).some(j=>j.kind==='building'&&j.done===1),KEY);
 assert((await output()).hp>0);
 assert.match(await page.locator('#focus').textContent(),/\d+%/);
 if(await page.locator('#dialog').evaluate(d=>d.open))await page.locator('#close').click();
 await mark('road',fixture.road);
 const jobs=(await output()).jobs;assert.deepEqual(jobs.map(r=>r.kind),['building','road']);
 for(let i=0;i<20&&(await output()).jobs.some(q=>q.kind==='road');i++){
  await page.waitForTimeout(450);
  await mapClick(fixture.road);
 }
 assert(!(await output()).jobs.some(q=>q.kind==='road'),'road clicks complete labor');
 await build();await page.getByText('Nearby teardown orders',{exact:true}).click();await page.getByRole('button',{name:'Cancel order'}).click();
 await page.waitForFunction(()=>!document.querySelector('[data-act=cancelTeardown]'));
 assert.deepEqual(errors,[]);
 console.log('PASS static browser '+(touch?'touch':relief?'orthographic mouse':'desktop')+': Build → building or road target, click progress, road completion, and cancel work.');
 await page.close();
}
(async()=>{
 const b=await chromium.launch({executablePath:EXE,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{await run(b,false);await run(b,true);await run(b,false,true);}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
