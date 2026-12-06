const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const root=path.resolve(process.argv[2]??'docs/realms');
const origin='http://war-plan-ui.test';
const example={
 camp:{id:'camp',nearTable:true,x:15,y:18,radius:18,gates:{north:{x:15,y:0},east:{x:33,y:18},south:{x:15,y:36},west:{x:-3,y:18,hp:0}},
  map:{center:{x:15,y:18},radius:20,tiles:[{x:15,y:18,kind:'grass'},{x:0,y:0,kind:'water'}],
   marks:[{x:22,y:12,kind:'hostile',name:'<img src=x onerror=alert(1)>Goblin raiders'}]}},
 captains:[{id:'c1',name:'Captain Vela',kind:'melee',members:10,health:88},{id:'c2',name:'Captain Ash',kind:'ranged',members:12}],
 equipment:[{id:'e1',name:'Trebuchet',kind:'trebuchet',crew:3,requiredCrew:4}],
 plan:{revision:5,phase:'resting',gate:null,rows:[]}
};
async function test(browser,touch){
 const page=await browser.newPage({hasTouch:touch,viewport:touch?{width:390,height:780}:{width:920,height:890}});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route(origin+'/**',async route=>{
  const req=new URL(route.request().url());
  if(req.pathname==='/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/battle-plan-ui.css"><main id="body"></main>'});
  if(req.pathname==='/battle-plan-ui.mjs')return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(path.join(root,'battle-plan-ui.mjs'))});
  if(req.pathname==='/battle-plan-ui.css')return route.fulfill({contentType:'text/css',body:fs.readFileSync(path.join(root,'battle-plan-ui.css'))});
  return route.abort();
 });
 await page.goto(origin);
 await page.evaluate(async view=>{
  const mod=await import('/battle-plan-ui.mjs');window.logs=[];window.closeCount=0;window.token={};window.view=view;
  const ui=mod.createBattlePlanUI({submit:async a=>{window.logs.push(a);return window.fail?{ok:false,message:'The chosen gate was destroyed.'}:{ok:true};},close:()=>window.closeCount++});
  window.repaint=()=>ui.render(document.querySelector('main'),window.view,window.token);window.repaint();
 },example);
 const button=(name)=>page.getByRole('button',{name,exact:true});
 const click=loc=>touch?loc.tap():loc.click();
 const pick=(value)=>page.locator('[data-war-ui=pick][data-war-value='+value+']');
 assert(await pick('c1').isDisabled());
 assert(await button('Line').isDisabled());
 assert(await button('Finalize battle plan').isDisabled());
 assert.equal(await button('West').count(),0);
 assert.match(await page.locator('svg title').last().textContent(),/Goblin raiders/);
 assert.equal(await page.locator('img').count(),0);
 await click(button('Add battle row')); await click(button('Add battle row'));
 await click(button('Select battle row 1'));await click(pick('c1'));await click(pick('c2'));
 assert.match(await page.locator('.war-roster-summary').textContent(),/Captain Vela · Melee · 10 soldiers · Health 88/);
 await click(button('Wedge'));await click(button('Raze'));await click(button('Far'));await click(button('Charge'));
 await click(pick('c2'));await click(button('Tight'));
 await click(button('Select battle row 2'));assert(await pick('c1').isDisabled());await click(pick('e1'));await click(button('Hold'));
 await click(button('Select battle row 2'));assert(await button('Column').isDisabled());
 await click(button('Finalize battle plan'));await click(button('Deny'));
 assert.equal(await page.evaluate(()=>window.logs.length),0);
 await click(button('South'));await click(button('Finalize battle plan'));
 await page.evaluate(()=>{window.fail=true;});
 await click(button('Confirm'));
 assert.match(await page.locator('[role=alert]').textContent(),/destroyed/);
 assert.equal(await page.evaluate(()=>window.closeCount),0);
 await page.evaluate(()=>{window.fail=false;});
 await click(button('North'));await click(button('Confirm'));
 assert.equal(await page.evaluate(()=>window.closeCount),1);
 const payload=(await page.evaluate(()=>window.logs)).at(-1);
 assert.deepEqual(payload,{action:'warPlanSave',confirm:true,gate:'north',planRevision:5,rows:[
  {orders:[{id:'c1',formation:'wedge',tactic:'raze',spread:'tight',maneuver:'charge'},{id:'c2',formation:'wedge',tactic:'raze',spread:'far',maneuver:'charge'}]},
  {orders:[{id:'e1',formation:'line',tactic:'captain',spread:'normal',maneuver:'hold'}]}
 ]});
 await page.evaluate(p=>{
  Object.assign(window.view.plan,{rows:p.rows,gate:p.gate,revision:6});
  window.repaint();
 },payload);
 assert.match(await page.locator('[role=alert]').textContent(),/confirmed plan has changed/);
 assert(await button('Confirm').isDisabled());
 await click(button('Reload confirmed plan'));await click(button('Break War Party'));await click(button('Deny'));assert.equal(await page.evaluate(()=>window.logs.length),2);
 await click(button('Break War Party'));await click(button('Confirm'));
 assert.deepEqual((await page.evaluate(()=>window.logs)).at(-1),{action:'warPlanBreak',confirm:true,planRevision:6});
 await page.evaluate(()=>{window.token={};window.view.readOnly=true;window.view.plan.broken=true;window.repaint();});
 assert.equal(await page.getByText('Break War Party',{exact:true}).count(),1);
 assert.match(await page.locator('.war-editor').textContent(),/This copy is read-only/);
 assert.equal(await button('Add battle row').count(),0);
 assert.deepEqual(errors,[]);
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
 try{await test(browser,false);await test(browser,true);}
 finally{await browser.close();}
 console.log('PASS battle planner desktop/touch: tactical map, independent target and row toggles, ordered cards, gate, confirmation/denial, conflict, break stamp and read-only paper.');
})().catch(e=>{console.error(e);process.exitCode=1;});
