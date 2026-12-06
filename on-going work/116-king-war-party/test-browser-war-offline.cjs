const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createServer}=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const root=path.resolve(process.argv[2]??'docs');
const mimes={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'};
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://local').pathname,name=p==='/'?'index.html':p.slice(1);
 if(name==='command-fixture.mjs'){
  res.writeHead(200,{'Content-Type':'text/javascript'});
  return fs.createReadStream(path.join(__dirname,'war-command-fixture.mjs')).pipe(res);
 }
 const file=path.resolve(root,name);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
  res.writeHead(404);return res.end();
 }
 res.writeHead(200,{'Content-Type':mimes[path.extname(file)]??'application/octet-stream','Cache-Control':'no-cache'});
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const ctx=await browser.newContext(),page=await ctx.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(origin);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:45000});
  await page.evaluate(async()=>{
   const S=await import('/realms/sim.mjs'),W=await import('/realms/world.mjs');
   const {seedCommandFixture}=await import('/command-fixture.mjs');
   const s=S.createRealm(153,W.CURRENT_REALM_GEN);S.enableDirector(s,{combat:true});seedCommandFixture(S,W,s);
   const k='nan-browser-preview:ember-realms-v1';
   localStorage.setItem(k,JSON.stringify(s));localStorage.setItem(k+'-view-style',JSON.stringify('flat'));
  });
  await ctx.setOffline(true);await page.reload();
  assert(await page.evaluate(()=>!!navigator.serviceWorker.controller));
  await page.locator('#resume').click();await page.locator('#map').focus();await page.keyboard.press('e');
  await page.getByRole('button',{name:'Add battle row',exact:true}).waitFor({timeout:10000});
  assert.equal(await page.locator('.war-editor').evaluate(el=>getComputedStyle(el).display),'grid','the planner stylesheet is cached too');
  const assets=await page.evaluate(async()=>{
   const {WAR_PLAN_CHOICES}=await import('/realms/battle-plan.mjs');
   const {WAR_SIEGE_KITS}=await import('/realms/war-camp.mjs');
   const {WAR_POST_ORDERS}=await import('/realms/war-post.mjs');
   return [WAR_PLAN_CHOICES.formation.length,Object.keys(WAR_SIEGE_KITS).length,Object.keys(WAR_POST_ORDERS).length];
  });
  assert.deepEqual(assets,[5,4,4]);
  assert.deepEqual(errors,[]);
  console.log('PASS offline Chromium: cached game reopened at actual command table with tactical planner CSS and camp/Posthouse logic.');
 }finally{await browser.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;server.close();});
